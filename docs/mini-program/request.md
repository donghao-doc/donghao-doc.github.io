# 网络请求封装

封装要点：

- 用 Promise 接收请求结果
- 统一配置接口地址、请求头、超时时间等
- 提供 `get`、`post` 等方法（非必须）
- 请求拦截器统一添加 token，响应拦截器统一处理接口错误
- 处理并发请求、loading 和文件上传

## 封装 request 实例方法

:::code-group

```js [http/request.js]
class WxRequest {
  // 将 wx.request() 封装到 Promise
  request(options) {
    return new Promise((resolve, reject) => {
      wx.request({
        ...options,
        success: (res) => {
          resolve(res)
        },
        fail: (err) => {
          reject(err)
        },
      })
    })
  }
}

const instance = new WxRequest()
export default instance
```

```js [页面 JS 使用]
import instance from '../../http/request'

Page({
  async handler() {
    try {
      const res = await instance.request({
        url: 'https://example.com/api/list',
        method: 'GET',
      })
      console.log(res)
    } catch (err) {
      console.log(err)
    }
  },
})
```

:::

## 合并请求参数

请求参数可以在三个地方配置：

| 位置                   | 作用            |
|----------------------|---------------|
| 类中的 `defaults`       | 类的默认配置        |
| `new WxRequest()`    | 当前实例（项目）的基础配置 |
| `instance.request()` | 本次请求的自定义配置    |

:::code-group

```js [http/request.js]
class WxRequest {
  // 默认参数，统一设置接口基准地址、请求方式、超时时间等
  defaults = {
    baseURL: '',
    url: '',
    data: null,
    method: 'GET',
    header: {
      'Content-Type': 'application/json',
    },
    timeout: 60000, // 小程序默认超时时间是一分钟
  }

  // 将创建实例时传入的配置合并到类的默认配置
  constructor(params = {}) {
    this.defaults = Object.assign({}, this.defaults, params)
  }
  
  request(options) {
    // 合并默认参数与本次请求参数，以本次请求参数优先
    options = { ...this.defaults, ...options }
    // 拼接请求 url
    options.url = options.baseURL + options.url

    return new Promise((resolve, reject) => {
      wx.request({
        ...options,
        success: (res) => {
          resolve(res)
        },
        fail: (err) => {
          reject(err)
        },
      })
    })
  }
}

// 创建实例时传入请求配置
const instance = new WxRequest({
  baseURL: 'https://example.com/api',
  timeout: 15000,
})

export default instance
```

```js [页面 JS 使用]
import instance from '../../http/request'

Page({
  // 单个请求的配置
  async handler() {
    try {
      const res = await instance.request({
        url: '/index/findBanner',
        timeout: 20000,
      })
      console.log(res)
    } catch (err) {
      console.log(err)
    }
  },
})
```

:::

## success 不等于业务成功

`wx.request()` 接收到服务器响应时，即使 HTTP 状态码是 404，也可能执行 `success`。请求超时、网络异常等情况才会进入 `fail`。

| 字段               | 含义                     |
|------------------|------------------------|
| `res.statusCode` | HTTP 状态码，如 200、404、500 |
| `res.data.code`  | 后端返回的业务状态码             |

所以不能认为进入 `success` 就是成功，当 HTTP 状态码返回 200，还要进一步判断业务状态码，才能知道业务的成功与失败。

## 请求拦截器、响应拦截器

目录结构：

```text
http/
├── request.js   # WxRequest 类：负责通用请求功能
└── http.js      # 创建实例：配置接口地址、超时、token 和业务判断
```

:::code-group

```js [http/request.js]
class WxRequest {
  defaults = {
    baseURL: '',
    url: '',
    data: null,
    method: 'GET',
    header: {
      'Content-Type': 'application/json',
    },
    timeout: 60000,
  }
  
  constructor(params = {}) {
    this.defaults = Object.assign({}, this.defaults, params)
  }

  // 定义默认拦截器，默认什么也不改，原样返回
  interceptors = {
    request: (config) => config,
    response: (response) => response,
  }
  
  request(options) {
    options = { ...this.defaults, ...options }
    options.url = options.baseURL + options.url

    return new Promise((resolve, reject) => {
      // 发送请求前，让请求参数经过请求拦截器
      options = this.interceptors.request(options)

      wx.request({
        ...options,
        success: async (res) => {
          try {
            // 除了响应数据，还附带本次的请求参数，方便调试
            const response = Object.assign({}, res, {
              config: options,
              isSuccess: true, // true 表示走的 success 回调
            })
            // 收到结果后，让结果经过响应拦截器
            // 实例的响应拦截器现在是 async 函数，会返回 promise，所以要用 await
            // 等拦截器处理完，再把结果传给调用处，避免把 promise 对象传出去
            resolve(await this.interceptors.response(response))
          } catch (err) {
            reject(err)
          }
        },
        fail: async (err) => {
          const response = Object.assign({}, err, {
            config: options,
            isSuccess: false, // false 表示走的 fail 回调
          })
          try {
            reject(await this.interceptors.response(response))
          } catch (error) {
            reject(error)
          }
        },
      })
    })
  }
}

export default WxRequest
```

```js [http/http.js]
import WxRequest from './request'

const instance = new WxRequest({
  baseURL: 'https://example.com/api',
  timeout: 15000,
})

// 在实例上覆盖默认拦截器（请求拦截器）
instance.interceptors.request = (config) => {
  const token = wx.getStorageSync('token')

  // 在请求头中携带 token
  if (token) {
    config.header = { ...config.header, token }
  }

  return config
}

// 在实例上覆盖默认拦截器（响应拦截器）
instance.interceptors.response = async (response) => {
  const { isSuccess, data } = response

  // 进入了 wx.request 的 fail 回调，提示网络错误
  if (!isSuccess) {
    wx.showToast({ title: '网络异常，请稍后重试', icon: 'none' })
    return Promise.reject(response)
  }

  // 进入了 wx.request 的 success 回调，返回响应结果
  switch (data?.code) {
    // 业务成功
    case 0:
      return data // 结构形如：{ code: 0, data: [...], msg: '' }

    // 业务失败：token 失效
    case 401: {
      const result = await wx.showModal({
        title: '提示',
        content: '鉴权失败，请重新登录',
        showCancel: false,
      })

      if (result.confirm) {
        // 这里只清除了 token，实际项目还应清除其他登录信息、用户信息等
        wx.removeStorageSync('token')
        wx.navigateTo({ url: '/pages/login/login' })
      }

      return Promise.reject(response)
    }

    // 其他情况
    default:
      wx.showToast({ title: '程序出现异常，请稍后重试', icon: 'none' })
      return Promise.reject(response)
  }
}

export default instance
```

:::

### isSuccess 标识

`success` 与 `fail` 两个回调都会调用响应拦截器，在响应拦截器中怎么知道走了哪个回调？

可以在响应中增加 `isSuccess` 标识，来标记走的哪个回调。

:::warning
`isSuccess` 只表示进入了哪个回调，而不是请求成功。`isSuccess: true` 不代表 HTTP 状态正常，也不代表业务成功。
:::

## 添加 loading，处理并发与闪烁

存在的问题：

- 当两个请求同时发送，应该显示一个还是两个 loading？正常应该只显示一个。当一个请求结束，另一个请求未结束，这个 loading 是否需要关闭？正常应该不关闭。
- 当两个请求先后连续发送，第一个请求打开、关闭 loading，随后第二个请求打开、关闭 loading，造成 loading 闪烁。

:::tip 通过 showLoading 控制显示
并不是每个接口都需要显示 loading，可以在 `defaults` 中新增默认的 `showLoading` 配置，在创建实例或单个请求中，可覆盖默认配置。
:::

:::code-group

```js [http/request.js]
class WxRequest {
  defaults = {
    baseURL: '',
    url: '',
    data: null,
    method: 'GET',
    header: {
      'Content-Type': 'application/json',
    },
    timeout: 60000,
    showLoading: true, // 默认显示 loading
  }
  
  constructor(params = {}) {
    this.defaults = Object.assign({}, this.defaults, params)
  }

  interceptors = {
    request: (config) => config,
    response: (response) => response,
  }

  // 用队列记录未结束的请求，用定时器让 loading 晚一点关闭
  queue = []
  timerId = null
  
  request(options) {
    options = { ...this.defaults, ...options }
    options.url = options.baseURL + options.url

    return new Promise((resolve, reject) => {
      options = this.interceptors.request(options)

      const showLoading = options.showLoading

      // 需要显示 loading 的请求才进入队列
      if (showLoading) {
        // 有新的请求进入，要避免重复显示 loading
        // 只有在没有进行中的请求，也没有待关闭的 loading 时，才需要显示
        if (this.queue.length === 0 && this.timerId === null) {
          wx.showLoading({ title: '加载中', mask: true })
        }

        // 有新的请求进入，就要取消之前的待关闭定时器
        clearTimeout(this.timerId)
        this.timerId = null

        // 有新的请求进入，要往队列新增标记
        this.queue.push('request')
      }

      wx.request({
        ...options,
        success: async (res) => {
          try {
            const response = Object.assign({}, res, {
              config: options,
              isSuccess: true,
            })
            resolve(await this.interceptors.response(response))
          } catch (err) {
            reject(err)
          }
        },
        fail: async (err) => {
          const response = Object.assign({}, err, {
            config: options,
            isSuccess: false,
          })
          try {
            reject(await this.interceptors.response(response))
          } catch (error) {
            reject(error)
          }
        },
        complete: () => {
          // 不显示 loading 的请求，就不需要执行后续逻辑
          if (!showLoading) return

          // 请求结束后要从队列弹出
          this.queue.pop()

          if (this.queue.length === 0) {
            // 300ms 后才隐藏 loading，如果 300ms 内又开始了新请求
            // 就要在请求开始之前，取消 hideLoading 的定时器，沿用原来的 loading
            this.timerId = setTimeout(() => {
              wx.hideLoading()
              this.timerId = null
            }, 300)
          }
        },
      })
    })
  }
}

export default WxRequest
```

```js [http/http.js]
import WxRequest from './request'

const instance = new WxRequest({
  baseURL: 'https://example.com/api',
  timeout: 15000,
  showLoading: false, // 项目的请求默认不显示 loading
})

instance.interceptors.request = (config) => {
  const token = wx.getStorageSync('token')

  if (token) {
    config.header = { ...config.header, token }
  }

  return config
}

instance.interceptors.response = async (response) => {
  const { isSuccess, data } = response

  if (!isSuccess) {
    wx.showToast({ title: '网络异常，请稍后重试', icon: 'none' })
    return Promise.reject(response)
  }

  switch (data?.code) {
    case 0:
      return data

    case 401: {
      const result = await wx.showModal({
        title: '提示',
        content: '鉴权失败，请重新登录',
        showCancel: false,
      })

      if (result.confirm) {
        wx.removeStorageSync('token')
        wx.navigateTo({ url: '/pages/login/login' })
      }

      return Promise.reject(response)
    }

    default:
      wx.showToast({ title: '程序出现异常，请稍后重试', icon: 'none' })
      return Promise.reject(response)
  }
}

export default instance
```

```js [页面 JS 使用]
await instance.request({
  url: '/index/findBanner',
  method: 'GET',
  showLoading: true, // 单个请求可单独配置显示 loading
})
```

:::

## 封装 uploadFile

上传文件使用 `wx.uploadFile()`，其他请求使用 `wx.request()`。

`wx.uploadFile()` 用于把本地文件上传到服务器，比如把选择的微信头像临时文件上传，获取后端返回的长期地址。

| 参数         | 含义         |
|------------|------------|
| `url`      | 上传接口地址     |
| `filePath` | 本地文件路径     |
| `name`     | 后端接收文件的字段名 |

:::code-group

```js [http/request.js]
class WxRequest {
  defaults = {
    baseURL: '',
    url: '',
    data: null,
    method: 'GET',
    header: {
      'Content-Type': 'application/json',
    },
    timeout: 60000,
    showLoading: true,
  }
  
  constructor(params = {}) {
    this.defaults = Object.assign({}, this.defaults, params)
  }

  interceptors = {
    request: (config) => config,
    response: (response) => response,
  }

  queue = []
  timerId = null
  
  request(options) {
    options = { ...this.defaults, ...options }
    options.url = options.baseURL + options.url

    return new Promise((resolve, reject) => {
      options = this.interceptors.request(options)

      const showLoading = options.showLoading

      if (showLoading) {
        if (this.queue.length === 0 && this.timerId === null) {
          wx.showLoading({ title: '加载中', mask: true })
        }

        clearTimeout(this.timerId)
        this.timerId = null

        this.queue.push('request')
      }

      const callbacks = {
        success: async (res) => {
          try {
            if (options.method === 'UPLOAD') {
              res.data = JSON.parse(res.data)
            }

            const response = Object.assign({}, res, {
              config: options,
              isSuccess: true,
            })

            resolve(await this.interceptors.response(response))
          } catch (err) {
            reject(err)
          }
        },

        fail: async (err) => {
          const response = Object.assign({}, err, {
            config: options,
            isSuccess: false,
          })

          try {
            reject(await this.interceptors.response(response))
          } catch (error) {
            reject(error)
          }
        },

        complete: () => {
          if (!showLoading) return

          this.queue.pop()

          if (this.queue.length === 0) {
            this.timerId = setTimeout(() => {
              wx.hideLoading()
              this.timerId = null
            }, 300)
          }
        },
      }

      // UPLOAD 是请求参数中自定义的标记，不是 HTTP 请求方法
      if (options.method === 'UPLOAD') {
        wx.uploadFile({ ...options, ...callbacks })
      } else {
        wx.request({ ...options, ...callbacks })
      }
    })
  }
}

export default WxRequest
```

```js [http/http.js]
import WxRequest from './request'

const instance = new WxRequest({
  baseURL: 'https://example.com/api',
  timeout: 15000,
  showLoading: true,
})

instance.interceptors.request = (config) => {
  const token = wx.getStorageSync('token')

  if (token) {
    config.header = { ...config.header, token }
  }

  return config
}

instance.interceptors.response = async (response) => {
  const { isSuccess, data } = response

  if (!isSuccess) {
    wx.showToast({ title: '网络异常，请稍后重试', icon: 'none' })
    return Promise.reject(response)
  }

  switch (data?.code) {
    case 0:
      return data

    case 401: {
      const result = await wx.showModal({
        title: '提示',
        content: '鉴权失败，请重新登录',
        showCancel: false,
      })

      if (result.confirm) {
        wx.removeStorageSync('token')
        wx.navigateTo({ url: '/pages/login/login' })
      }

      return Promise.reject(response)
    }

    default:
      wx.showToast({ title: '程序出现异常，请稍后重试', icon: 'none' })
      return Promise.reject(response)
  }
}

export default instance
```

```js [页面 JS 使用]
import instance from '../../http/http'

Page({
  data: {
    avatarUrl: '',
  },
  
  async onChooseAvatar(event) {
    try {
      const { avatarUrl } = event.detail
      const res = await instance.request({
        url: '/fileUpload',
        method: 'UPLOAD',
        filePath: avatarUrl,
        name: 'file',
      })
      this.setData({ avatarUrl: res.data })
    } catch (err) {
      console.log(err)
    }
  },
})
```

:::

## 按环境设置接口地址

开发版、体验版、正式版可能使用不同地址的后端接口，可以通过 `wx.getAccountInfoSync()` 获取当前是什么环境。

| `miniProgram.envVersion` | 含义  |
|--------------------------|-----|
| `develop`                | 开发版 |
| `trial`                  | 体验版 |
| `release`                | 正式版 |

:::code-group

```js [http/env.js]
const { miniProgram } = wx.getAccountInfoSync()
const { envVersion } = miniProgram

const env = { baseURL: 'https://dev.example.com/api' }

switch (envVersion) {
  case 'develop':
    env.baseURL = 'https://dev.example.com/api'
    break
  case 'trial':
    env.baseURL = 'https://test.example.com/api'
    break
  case 'release':
    env.baseURL = 'https://example.com/api'
    break
}

export default env
```

```js [http/http.js]
import WxRequest from './request'
import env from './env'

const instance = new WxRequest({
  baseURL: env.baseURL, // 根据环境设置 baseURL
  timeout: 15000,
  showLoading: true,
})
```

:::

## 业务接口统一放到 api 目录

:::code-group

```js [api/index.js]
import instance from '../http/http'

export const reqSwiperData = () => instance.request({
  url: '/index/findBanner',
  method: 'GET',
})
```

```js [页面 JS 使用]
import { reqSwiperData } from '../../api/index'

Page({
  data: {
    bannerList: [],
  },
  
  async onLoad() {
    try {
      const res = await reqSwiperData()
      this.setData({ bannerList: res.data })
    } catch (err) {
      console.log(err)
    }
  },
})
```

:::

## 完整代码

目录结构：

```text
小程序源码目录/
├── http/
│   ├── request.js   # 封装的请求类
│   ├── env.js       # 环境配置，按环境使用不同的接口地址
│   └── http.js      # 项目实例配置与拦截器
├── api/
│   └── index.js     # 首页业务接口
└── pages/
    └── index/
        └── index.js
```

:::code-group

```js [http/request.js]
/**
 * 封装请求类
 */
class WxRequest {
  // 默认请求参数
  defaults = {
    baseURL: '',
    url: '',
    data: null,
    method: 'GET',
    header: {
      'Content-Type': 'application/json',
    },
    timeout: 60000,
    showLoading: true, // 默认显示 loading
  }

  // 将创建实例时传入的配置合并到类的默认配置
  constructor(params = {}) {
    this.defaults = Object.assign({}, this.defaults, params)
  }

  // 定义默认拦截器，默认什么也不改，原样返回
  interceptors = {
    request: (config) => config,
    response: (response) => response,
  }

  // 用队列记录未结束的请求，用定时器让 loading 晚一点关闭
  queue = []
  timerId = null
  
  // 将 wx.request() 封装到 Promise 并返回
  request(options) {
    // 合并默认参数与本次请求参数，以本次请求参数优先
    options = { ...this.defaults, ...options }
    // 拼接请求 url
    options.url = options.baseURL + options.url

    return new Promise((resolve, reject) => {
      // 发送请求前，让请求参数经过请求拦截器
      options = this.interceptors.request(options)

      const showLoading = options.showLoading

      // 需要显示 loading 的请求才进入队列
      if (showLoading) {
        // 有新的请求进入，要避免重复显示 loading
        // 只有在没有进行中的请求，也没有待关闭的 loading 时，才需要显示
        if (this.queue.length === 0 && this.timerId === null) {
          wx.showLoading({ title: '加载中', mask: true })
        }

        // 有新的请求进入，就要取消之前的待关闭定时器
        clearTimeout(this.timerId)
        this.timerId = null

        // 有新的请求进入，要往队列新增标记
        this.queue.push('request')
      }

      const callbacks = {
        success: async (res) => {
          try {
            if (options.method === 'UPLOAD') {
              res.data = JSON.parse(res.data)
            }

            // 除了响应数据，还附带本次的请求参数，方便调试
            const response = Object.assign({}, res, {
              config: options,
              isSuccess: true, // true 表示走的 success 回调
            })

            // 收到结果后，让结果经过响应拦截器
            // 实例的响应拦截器现在是 async 函数，会返回 promise，所以要用 await
            // 等拦截器处理完，再把结果传给调用处，避免把 promise 对象传出去
            resolve(await this.interceptors.response(response))
          } catch (err) {
            reject(err)
          }
        },

        fail: async (err) => {
          const response = Object.assign({}, err, {
            config: options,
            isSuccess: false, // false 表示走的 fail 回调
          })

          try {
            reject(await this.interceptors.response(response))
          } catch (error) {
            reject(error)
          }
        },

        complete: () => {
          // 不显示 loading 的请求，就不需要执行后续逻辑
          if (!showLoading) return

          // 请求结束后，要从队列弹出一个请求标记
          this.queue.pop()

          if (this.queue.length === 0) {
            // 300ms 后才隐藏 loading，如果 300ms 内又开始了新请求
            // 就要在请求开始之前，取消 hideLoading 的定时器，沿用原来的 loading
            this.timerId = setTimeout(() => {
              wx.hideLoading()
              this.timerId = null
            }, 300)
          }
        },
      }

      // UPLOAD 是请求参数中自定义的标记，不是 HTTP 请求方法
      if (options.method === 'UPLOAD') {
        wx.uploadFile({ ...options, ...callbacks })
      } else {
        wx.request({ ...options, ...callbacks })
      }
    })
  }
}

export default WxRequest
```

```js [http/http.js]
import WxRequest from './request'
import env from './env'

// 创建实例时传入请求配置
const instance = new WxRequest({
  baseURL: env.baseURL, // 根据环境设置 baseURL
  timeout: 15000,
  showLoading: false,   // 当前实例默认关闭 loading
})

// 在实例上覆盖默认拦截器（请求拦截器）
instance.interceptors.request = (config) => {
  const token = wx.getStorageSync('token')

  // 在请求头中携带 token
  if (token) {
    config.header = { ...config.header, token }
  }

  return config
}

// 在实例上覆盖默认拦截器（响应拦截器）
instance.interceptors.response = async (response) => {
  // 响应拦截器可以获取 isSuccess 标识
  const { isSuccess, data } = response

  // 进入 fail 回调，提示网络错误
  if (!isSuccess) {
    wx.showToast({ title: '网络异常，请稍后重试', icon: 'none' })
    return Promise.reject(response)
  }

  // 进入 success 回调，根据业务状态码返回结果
  switch (data?.code) {
    // 业务成功
    case 0:
      return data // 结构形如：{ code: 0, data: [...], msg: '' }

    // 业务失败：token 失效
    case 401: {
      const result = await wx.showModal({
        title: '提示',
        content: '鉴权失败，请重新登录',
        showCancel: false,
      })

      if (result.confirm) {
        // 这里只清除了 token，实际项目还应清除其他登录信息、用户信息等
        wx.removeStorageSync('token')
        wx.navigateTo({ url: '/pages/login/login' })
      }

      return Promise.reject(response)
    }

    // 其他情况
    default:
      wx.showToast({ title: '程序出现异常，请稍后重试', icon: 'none' })
      return Promise.reject(response)
  }
}

export default instance
```

```js [http/env.js]
const { miniProgram } = wx.getAccountInfoSync()
const { envVersion } = miniProgram

const env = { baseURL: 'https://dev.example.com/api' }

switch (envVersion) {
  case 'develop':
    env.baseURL = 'https://dev.example.com/api'
    break
  case 'trial':
    env.baseURL = 'https://test.example.com/api'
    break
  case 'release':
    env.baseURL = 'https://example.com/api'
    break
}

export default env
```

```js [api/index.js]
import instance from '../http/http'

/**
 * 获取首页轮播图数据
 */
export const reqSwiperData = () => instance.request({
  url: '/index/findBanner',
  method: 'GET',
  showLoading: true, // 某个请求单独开启 loading
})
```

```js [页面使用]
import { reqSwiperData } from '../../api/index'

Page({
  data: {
    bannerList: [],
  },

  /**
   * 加载首页轮播图
   */
  async onLoad() {
    try {
      const res = await reqSwiperData()
      this.setData({ bannerList: res.data })
    } catch (err) {
      console.log(err)
    }
  },
})
```

:::
