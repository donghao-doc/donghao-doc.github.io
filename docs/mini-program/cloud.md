# 小程序云开发

开发者无需搭建服务器，可免登录、免鉴权直接使用平台提供的 API 进行业务开发。

相比自己购买服务器，云开发费用更低。

云开发的默认环境 cloud1 能免费使用一个月，调用次数有上限，比如云数据库的调用每天上限 500 次。

## 云数据库

### 集合、文档和字段

云数据库用集合（Collection）组织文档（Document），一条文档可理解为一个 JSON 对象。

:::tip
集合相当于关系型数据库中的表，文档相当于表中的一条条数据。
:::

同一集合可以保存不同结构的文档，但业务上应统一字段名和类型。

数据库只保存图片的文件标识或地址，图片文件应放在云存储。

### 初始化

在 `app.js` 的 `onLaunch` 中通过 `env` 指定 `环境ID`，以确定使用哪个云环境（尤其是有多个云环境时）。

```js
App({
  onLaunch: function () {
    this.globalData = {
      env: "环境ID",
    };
    if (!wx.cloud) {
      console.error("请使用 2.2.3 或以上的基础库以使用云能力");
    } else {
      wx.cloud.init({
        env: this.globalData.env,
        traceUser: true,
      });
    }
  },
});
```

### 数据库引用

`database()`、`collection()` 和 `doc()` 用于获得数据库、集合、文档的引用。

```js
/** 查询指定文档，返回一条待办记录 */
export async function getTodo(id) {
  const db = wx.cloud.database()
  const res = await db.collection('todos').doc(id).get()
  return res.data
}
```

如需获取其他环境的数据库引用，可通过 `env` 指定要使用的环境。

```js
const testDB = wx.cloud.database({
  env: 'test'
})
```

### 查询：`get`

:::code-group

```js [按 _id 查询一条]
const res = await db.collection('todos').doc('文档ID').get()

console.log(res.data) // 一条文档对象
```

```js [按条件查询多条]
const res = await db.collection('todos')
  .where({ done: false })
  .limit(10)
  .get()

console.log(res.data) // 集合查询的 data 是数组，没有匹配结果时为空数组
```

:::

`doc()` 接收文档的 `_id`。自定义的普通 `id` 要用 `where({ id: ... })` 查询。

:::warning
也可以获取一个集合的所有数据，但小程序（前端）最多获取 20 条，云函数（后端）最多获取 1000 条。
不建议一次性获取集合所有数据，会影响性能。
:::

### 新增：`add`

```js
/** 新增一条待办，返回数据库生成的文档 ID */
export async function addTodo(title) {
  const db = wx.cloud.database()
  const res = await db.collection('todos').add({
    data: {
      title,
      done: false,
      createdAt: db.serverDate(),
    },
  })
  return res._id
}
```

`add()` 的数据放在 `data` 中，未传 `_id` 时由系统生成唯一标识。

### 删除：`remove`

```js
const res = await db.collection('todos').doc('文档ID').remove()

console.log(res.stats.removed) // 实际删除条数
```

:::tip
在小程序端（前端），通过代码向数据库中插入数据时，会自动生成 `_openid` 字段，表示用户标识，实现免鉴权。
手动往数据库中插入的数据，不会自动生成 `_openid` 字段，这样的数据无法在小程序端（前端）直接操作，即无法删除。
要删除这些没有 `_openid` 的数据，只能在云函数中进行操作。
:::

### 修改：`update` 与 `set`

- `update`：修改指定字段，其他字段不变；写入原本不存在的字段时，会新增该字段。
- `set`：整体替换，指定 ID 不存在时可创建新文档。

:::code-group

```js [update 局部修改]
const res = await db.collection('todos').doc('文档ID').update({
  data: {
    done: true
  },
})
console.log(res.stats.updated)
```

```js [set 整体替换]
await db.collection('todos').doc('文档ID').set({
  data: {
    title: '新的待办内容',
    done: true,
  },
})
```

:::

### 统计：`count`

```js
const res = await db.collection('todos')
  .where({ done: false })
  .count()

console.log(res.total) // 符合查询条件的数据量
```

### 实时监听：`watch`

```js
Page({
  data: {
    list: [],
    listenError: false
  },

  /** 页面进入时订阅待办变化，用最新快照直接更新列表 */
  onLoad() {
    const db = wx.cloud.database()
    this.watcher = db.collection('todos')
      .where({ done: false })
      .limit(10)
      .watch({
        onChange: (snapshot) => {
          this.setData({
            // docs：当前监听范围的所有数据
            // docChanges：本次变化的数据
            list: snapshot.docs,
            listenError: false
          })
        },
        onError: (error) => {
          console.error('待办监听失败', error)
          this.setData({
            listenError: true
          })
        },
      })
  },

  /** 页面退出时关闭订阅，避免重复监听和资源占用 */
  onUnload() {
    this.watcher?.close()
    this.watcher = null
  },
})
```

## 查询条件与操作符

```js
const db = wx.cloud.database()
// command 是属性，取得后再调用具体操作符
const _ = db.command

const res = await db.collection('goods')
  .where({ tag: '水果', price: _.lte(5000) }) // 查询条件，用于过滤数据
  .orderBy('price', 'asc') // 按字段排序，asc 升序，desc 降序
  .orderBy('_id', 'asc')
  .skip(0)   // 跳过前面多少条
  .limit(10) // 限定本次返回多少条
  .field({   // 需要返回的字段，可控制返回结果体积
    title: true,
    price: true,
    tag: true
  })
  .get() // 真正执行查询操作，以上都是在描述查询
```

### where

`where({ tag: '水果', price: 1990 })` 表示分类是水果，**且**价格是 1990。

需要“满足任意一个条件”时，使用 `_.or()`。

### field

当前端只展示标题、价格和图片时，不必返回所有字段。通过 `field` 可指定返回哪些字段。

```js
const res = await db.collection('goods')
  .field({ title: true, price: true, url: true })
  .limit(10)
  .get()
```

:::tip
`_id` 通常默认返回，需要排除时可显式指定 `_id: false`。
:::

### 比较操作符

| 操作符             | 含义   | 示例                                     |
|-----------------|------|----------------------------------------|
| `_.eq(value)`   | 等于   | `hits: _.eq(100)`                      |
| `_.neq(value)`  | 不等于  | `status: _.neq('disabled')`            |
| `_.lt(value)`   | 小于   | `price: _.lt(2000)`                    |
| `_.lte(value)`  | 小于等于 | `price: _.lte(2000)`                   |
| `_.gt(value)`   | 大于   | `hits: _.gt(100)`                      |
| `_.gte(value)`  | 大于等于 | `stock: _.gte(1)`                      |
| `_.in(values)`  | 包含   | `tag: _.in(['水果', '蔬菜'])`              |
| `_.nin(values)` | 不包含  | `status: _.nin(['hidden', 'deleted'])` |

### 逻辑操作符

且（`and`），或（`or`），非（`not`）。

:::code-group

```js [同一字段]
// 100 <= hits <= 1000
const between = {
  hits: _.gte(100).and(_.lte(1000))
}

// 也可以用数组形式组合多个条件
const betweenWithArray = {
  hits: _.and([_.gte(100), _.lte(1000)])
}

// hits < 100 或 hits > 1000
const outside = {
  hits: _.or([_.lt(100), _.gt(1000)])
}
```

```js [不同字段]
// 作者是李四，且阅读次数小于 300
const both = _.and([
  { author: '李四' },
  { hits: _.lt(300) },
])

// 作者是李四，或者阅读次数小于 300
const either = _.or([
  { author: '李四' },
  { hits: _.lt(300) },
])

const res = await db.collection('articles').where(either).limit(10).get()
```

:::

### 字段是否存在

| 操作符                      | 含义    | 示例                             |
|--------------------------|-------|--------------------------------|
| `_.exists(true)`         | 字段存在  | `publishedAt: _.exists(true)`  |
| `_.exists(false)`        | 字段不存在 | `publishedAt: _.exists(false)` |

### 模糊搜索：`db.RegExp`

用户可能会输入 `.`、`*`、`[`、`\` 等在正则中有特殊含义的字符，这些字符应转义为普通文本再搜索。

```js
/** 转义正则特殊字符，使搜索按普通文本匹配 */
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const keyword = String(event.keyword || '').trim()

const condition = {
  title: db.RegExp({
    regexp: escapeRegExp(keyword), // 正则表达式
    options: 'i' // i 表示大小写不敏感
  }),
}

const res = await db.collection('goods')
  .where(condition)
  .limit(10)
  .get()
```

### 数组查询

| 操作符                      | 含义            | 示例                             |
|--------------------------|---------------|--------------------------------|
| `_.size(2)`              | 数组长度是 2       | `tags: _.size(2)`              |
| `_.all(['数码', '科技'])`    | 数组同时包含给定元素    | 可以包含更多元素                       |
| `_.elemMatch(condition)` | 数组至少有一个元素满足条件 | 适合数组里的对象需同时满足多个字段条件            |

```js
// 一个商品文档的部分字段
const product = {
  variants: [
    { color: 'blue', stock: 0 },
    { color: 'red', stock: 5 },
  ],
}

// 需要同时满足“蓝色”和“有库存”，以上商品不满足条件
const condition = {
  variants: _.elemMatch({ color: 'blue', stock: _.gt(0) }),
}
```

### 原子更新与数组更新

#### 数值、字段和对象

```js
await db.collection('articles').doc('文档ID').update({
  data: {
    hits: _.inc(1), // 自增 1
    obsoleteField: _.remove(), // 删除指定字段
    style: _.set({ color: 'green' }), // 替换整个字段值
  },
})
```

#### 数组操作

| 操作     | 写法                        | 结果            |
|--------|---------------------------|---------------|
| 尾部追加   | `tags: _.push(['财经'])`    | 在末尾增加元素       |
| 删除尾部一个 | `tags: _.pop()`           | 移除最后一个元素      |
| 头部追加   | `tags: _.unshift(['推荐'])` | 在开头增加元素       |
| 删除头部一个 | `tags: _.shift()`         | 移除第一个元素       |
| 按条件移除  | `tags: _.pull('过期')`      | 移除匹配该值的元素     |
| 集合式追加  | `tags: _.addToSet('推荐')`  | 已存在相同元素时不重复追加 |

```js
// 在索引 1 的位置插入
await db.collection('articles').doc('文档ID').update({
  data: {
    tags: _.push({
      each: ['财经'], // 待插入元素数组
      position: 1 // 位置索引
    }),
  },
})
```

## 云函数

:::tip
- 确认 `project.config.json` 的 `cloudfunctionRoot` 指向真实目录。
- 云函数依赖 `wx-server-sdk`。
:::

### 创建与部署

在云函数根目录下新建 Node.js 云函数，名称如 `getSum`。

选择目标环境，上传并部署，需要时使用云端安装依赖的部署方式。

**云函数修改后要重新部署。**

### 调用方式和传参

小程序端（前端）调用云函数使用 `wx.cloud.callFunction`。

云函数可以接收两个参数：

- `event`：前端传过来的参数。
- `context`：运行上下文，可通过 `cloud.getWXContext()` 获得。

:::code-group

```js [前端调用并传参]
wx.cloud.callFunction({
  // 需调用的云函数名
  name: 'add',
  // 传给云函数的参数
  data: {
    a: 10,
    b: 20,
  },
  // 成功回调
  complete: console.log
})

// 也支持 promise 调用方式
wx.cloud.callFunction({
  name: 'add',
  data: {
    a: 10,
    b: 20
  }
}).then(console.log)
```

```js [后端云函数]
exports.main = async (event, context) => {
  const sum = event.a + event.b
  return sum
}
```

:::

### 云函数关联云数据库

`cloud.DYNAMIC_CURRENT_ENV` 让函数使用自身运行环境，便于同一份代码部署到不同环境。

:::code-group

```js [商品分页]
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

/** 校验分页参数，按固定顺序返回公开商品 */
exports.main = async (event) => {
  const page = event.page ?? 1
  const pageSize = event.pageSize ?? 10

  const offset = (page - 1) * pageSize

  const res = await db.collection('goods')
    .orderBy('createdAt', 'desc')
    .orderBy('_id', 'desc')
    .skip(offset)
    .limit(pageSize)
    .field({ title: true, price: true, url: true })
    .get()

  return { code: 0, data: { list: res.data } }
}
```

```js [阅读次数]
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

/** 为指定文章增加一次阅读 */
exports.main = async (event) => {
  const { id } = event

  const res = await db.collection('articles').doc(id).update({
    data: {
      // 不能依赖前端上传的“最新阅读数”，否则并发时容易覆盖
      hits: _.inc(1)
    },
  })

  return { code: 0, data: { id } }
}
```

:::

## 云存储

图片、视频、文档等文件保存到云存储中，数据库保存的是这些文件的 url 或文件 ID 等标识。

### 图片上传

前端调用 `wx.cloud.uploadFile`，可将本地资源上传至云存储，再将 API 返回的 `fileID` 调用云函数保存至数据库。

```js
function handleChooseImage() {
  wx.chooseMedia({
    count: 1,
    mediaType: ['image'],
    sourceType: ['album', 'camera'],
    success: async (res) => {
      const filePath = res.tempFiles[0]?.tempFilePath
      if (!filePath) return

      // 保留可识别的原扩展名；改变扩展名不会转换图片格式
      const extension = filePath.match(/\.[a-z0-9]+$/i)?.[0] || ''
      const suffix = Math.random().toString(36).slice(2, 10)
      const cloudPath = `uploads/${Date.now()}-${suffix}${extension}`

      wx.showLoading({ title: '上传中', mask: true })
      try {
        const { fileID } = await wx.cloud.uploadFile({
          filePath,
          cloudPath
        })
        console.log('上传完成，待与业务记录一起保存', fileID)
      } catch (error) {
        console.error('上传图片失败', error)
        wx.showToast({ title: '上传失败，请重试', icon: 'none' })
      } finally {
        wx.hideLoading()
      }
    },
    fail: (error) => {
      if (!error.errMsg?.includes('cancel')) {
        wx.showToast({ title: '选择图片失败', icon: 'none' })
      }
    },
  })
}
```

`wx.cloud.uploadFile()` 一次只能上传一张图片，如果要上传多张图片，可以对 `wx.cloud.uploadFile()` 进行封装。

需要注意的问题：

- 上传完成顺序不等于图片选择时的顺序，封装时可使用 `Promise.allSettled()`。
- 要限制最大上传数量，并提供上传进度、取消、重试等能力。
- 本地临时路径可用于前端展示，不能保存到数据库。
