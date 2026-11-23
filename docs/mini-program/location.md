# 地图与位置服务

## 获取与选择位置

申请开通接口权限与配置：

1. 在微信公众平台的“开发管理 → 接口设置”中申请开通相应接口权限。
2. 在 `app.json` 声明使用到的接口。

```json
// app.json
{
  // 声明使用到的接口
  "requiredPrivateInfos": ["getLocation", "chooseLocation"],
  // 用途与隐私说明
  "permission": {
    "scope.userLocation": {
      "desc": "用于定位附近地点并辅助填写收货地址"
    }
  }
}
```

:::code-group

```js [获取当前位置]
const location = await wx.getLocation({
  type: 'gcj02',       // 默认坐标系类型为 wgs84（gps 坐标）
  altitude: true,      // 返回高度信息
  isHighAccuracy: true // 开启高精度定位
})
const { latitude, longitude, accuracy } = location

// 纬度、经度、定位精度
console.log(latitude, longitude, accuracy)
```

```js [打开地图选择位置]
const selected = await wx.chooseLocation()
const { name, address, latitude, longitude } = selected

// 返回用户在地图中选择的位置，如地点名称、地址、经纬度等
console.log(name, address, latitude, longitude)
```

:::

## 请求定位授权

调用 `wx.getLocation` 获取用户位置信息，会弹出授权弹窗，用户可拒绝授权。拒绝后，再次重复调用 API 请求位置信息，就不会再弹出授权弹窗。

用户拒绝授权后的解决方案：在每次请求位置信息时，先判断是否拒绝了授权，如果拒绝，就打开权限设置页面，引导用户授权。

```js
Page({
  /**
   * 在用户主动点击后检查位置权限并获取当前位置
   */
  async handleGetLocation() {
    try { 
      // 获取小程序之前请求过的权限设置
      const { authSetting } = await wx.getSetting()

      // authSetting['scope.userLocation']: undefined 无该权限的授权记录
      //                                    true      已允许
      //                                    false     已拒绝
      // 如果用户拒绝过授权，反复调用接口通常不会再次弹出授权窗口
      // 可以通过提示弹窗与 wx.openSetting() 引导用户更改设置

      if (authSetting['scope.userLocation'] === false) {
        const { confirm } = await wx.showModal({
          title: '位置权限提示',
          content: '是否前往设置，允许使用位置信息？',
        })
        if (!confirm) return

        // 设置页只会展示已经申请过的权限
        const setting = await wx.openSetting()
        
        // 打开设置页面、点击确认，都不等于用户已授权，返回后需重新检查结果
        if (setting.authSetting['scope.userLocation'] !== true) {
          wx.showToast({ title: '尚未开启位置权限', icon: 'none' })
          return
        }
      }

      // 如果 authSetting['scope.userLocation'] 是 undefined
      // 可直接调用位置接口，进入授权流程，弹出授权窗口
      // 如果是 true，可直接获取到位置信息
      const { latitude, longitude } = await wx.getLocation({
        type: 'gcj02'
      })
      this.setData({ latitude, longitude })
    } catch (error) {
      wx.showToast({ title: '无法获取位置，请检查授权或定位设置', icon: 'none' })
    }
  },
})
```

也可以提供设置按钮来打开小程序权限设置页面：

```js
<button open-type="openSetting" bind:opensetting="handleOpenSetting">
  打开授权设置
</button>

/**
 * 检查用户从设置页返回后的授权结果
 */
handleOpenSetting(event) {
  const allowed = event.detail.authSetting['scope.userLocation'] === true
  console.log('是否已允许位置权限', allowed)
}
```

:::warning
用户取消选点、系统定位关闭、接口未开通或网络异常等都可能导致接口失败，不能把所有 `catch` 都提示为“拒绝授权”。被拒绝时应保留手动填写地址等功能。
:::

## 腾讯位置服务

调用 `chooseLocation()` 可以在地图上选点，但不会返回省市区等数据。可以借助[腾讯位置服务](https://lbs.qq.com/)，使用逆地址解析，把所选坐标（经纬度）转换为实际的地址。

### Key、SDK 与合法域名

[腾讯位置服务-入门及使用限制](https://lbs.qq.com/miniProgram/jsSdk/jsSdkGuide/jsSdkOverview)

[行政区划代码（adcode）规则说明](https://lbs.qq.com/service/webService/webServiceGuide/search/webServiceDistrict#7)

引入 SDK 与实例化：

```js
import QQMapWX from '../../libs/qqmap-wx-jssdk'

Page({
  // 创建位置服务实例，供当前页面方法调用
  onLoad() {
    this.qqmap = new QQMapWX({ key: '替换为申请的 Key' })
  },
})
```

:::warning
注意设置“配额管理”中的“账户额度、Key额度”，避免相关 API 调用失败。
:::

### map 组件与 API

- `<map>` 用于绘制地图。
- LBS 逆地址解析：地址解析是“地址文字 → 坐标”，逆地址解析是“坐标 → 地址”。
- 地点搜索：`chooseLocation()` 提供了地图界面用于选点，如果要自定义“附近门店”、“地址搜索结果列表”时，可以调用 SDK 的 `search()`。
- 路线规划：计算的是沿道路或交通网络的出行方案，不是实时导航。

:::code-group

```js [地图组件]
<map
  id="addressMap"
  latitude="{{ latitude }}"
  longitude="{{ longitude }}"
  markers="{{ markers }}"
  polyline="{{ polyline }}"
  scale="16"
/>

Page({
  data: {
    latitude: 39.98406,
    longitude: 116.30752,
    markers: [{ // 在地图上显示标记点的位置
      id: 1,
      latitude: 39.98406,
      longitude: 116.30752,
      title: '示例地点',
      iconPath: '/assets/location.png',
    }],
    polyline: [],
  },
})
```

```js [逆地址解析]
/**
 * 选择地点，根据经纬度查询实际的地址信息
 */
async handleChooseLocation() {
  try {
    const { latitude, longitude, name } = await wx.chooseLocation()
    this.qqmap.reverseGeocoder({
      location: { latitude, longitude },
      success: (res) => {
        const result = res.result
        // result.ad_info：省市区等行政区划信息
        // result.address_component：街道、门牌等信息
        console.log(name, result.ad_info, result.address_component)
      },
      fail(error) {
        console.error('逆地址解析失败', error)
        wx.showToast({ title: '地址解析失败，请重试', icon: 'none' })
      },
    })
  } catch (error) {
    console.error('选择位置未完成', error)
  }
}
```

```js [地点搜索]
this.qqmap.search({
  keyword: '超市',
  location: { latitude: 39.98406, longitude: 116.30752 },
  page_size: 10,
  page_index: 1,
  success(res) {
    const places = res.data
    console.log(places) // 结果包含地点名称、地址和 location.lat/lng
  },
  fail(error) {
    console.error('地点搜索失败', error)
  },
})
```

```js [路线规划]
this.qqmap.direction({
  mode: 'walking', // 驾车 driving、步行 walking、骑行 bicycling、公交 transit
  from: '39.984060,116.307520',
  to: '39.980000,116.310000',
  success(res) {
    const route = res.result.routes[0]
    if (!route) return
    console.log(route.distance, route.duration, route.polyline)
  },
  fail(error) {
    console.error('路线规划失败', error)
  },
})
```

:::
