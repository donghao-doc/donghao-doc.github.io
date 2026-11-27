# 微信支付

:::tip
需要小程序在微信公众平台已接入微信支付、关联商户。
:::

## 支付流程

### 1. 创建订单

在订单结算页面，前端将商品、收货人、收货地址等信息提交给后端，后端创建自己业务平台的订单，并将订单编号返回给前端。

前端保存订单编号，后续调用获取支付参数、查询支付结果等接口都要用它。

### 2. 后端向微信支付下单

前端把订单编号提交给后端，后端找到对应的订单，并调用微信支付的下单接口。

微信支付生成预付单，并将预付单标识 `prepay_id` 返回给后端。

### 3. 后端生成支付参数

后端拿到 `prepay_id`，生成时间戳、随机字符串、支付签名等参数，将支付参数返回给前端。

| `pay.data`  | 含义                          |
|-------------|-----------------------------|
| `timeStamp` | 秒级时间戳字符串                    |
| `nonceStr`  | 随机字符串                       |
| `package`   | 包含预付单标识，格式为 `prepay_id=...` |
| `signType`  | 签名算法                        |
| `paySign`   | 支付签名                        |

### 4. 前端调起微信付款界面

前端拿到后端返回的支付参数，调用 `wx.requestPayment()`，打开微信支付界面。

```js
await wx.requestPayment(pay.data)
```

用户可能支付，也可能取消支付，或者支付过程中出现异常。

前端可以根据 `wx.requestPayment()` 的返回结果进行判断并提示用户，但最终订单是否支付成功，还是要查询后端的订单状态，以后端确认的状态为准。

:::tip
取消支付或发生异常，已创建的订单依然要保留，用户可以在订单页按订单号查看状态或继续支付，注意不要重复创建新订单。
:::

### 5. 微信通知后端支付成功

用户支付成功后，微信向后端发送支付成功通知。

后端验证通知的签名、解密通知内容，核对订单和金额等信息，再更新订单状态。

:::tip
后端和前端拿到的支付回调是两条独立的路径，前端不能以 `wx.requestPayment()` 的返回结果来判断支付成功。
:::

### 6. 前端查询后端状态

前端调用后端接口，传入订单编号，查询订单状态。若后端还未收到微信的通知或订单需要核实，就要再向微信支付查询订单状态，并更新自己的记录。

:::tip
订单是否支付成功要以后端确认的状态为准。
:::

- 后端确认已付款：提示“支付成功”，跳转到订单列表页面。
- 后端未确认状态或查询失败：不能直接认为是未付款，应提示用户稍后到订单页查看。

## 代码示例

```js [pages/order/order.js]
import { reqSubmitOrder, reqPrePayInfo, reqPayStatus } from '../api/order'

Page({
  data: {
    paying: false,
  },

  /**
   * 提交已校验的订单信息，调起微信支付并向后端查询付款状态
   * @param params 商品、收货人和收货地址等订单信息
   */
  async payOrder(params) {
    if (this.data.paying) return
    this.setData({ paying: true })

    try {
      // 1. 调后端接口创建订单，获取订单编号
      const order = await reqSubmitOrder(params)
      if (order.code !== 0 || !order.data) {
        throw new Error('创建订单失败')
      }
      this.orderNo = order.data

      // 2～3. 后端完成微信下单和签名，向前端返回支付参数
      const pay = await reqPrePayInfo(this.orderNo)
      if (pay.code !== 0 || !pay.data) {
        throw new Error('获取支付参数失败')
      }

      // 4. 调起微信付款界面，等待用户操作
      await wx.requestPayment(pay.data)

      // 5. 后端接收微信的异步通知
      // 6. 前端向后端查询订单状态
      const result = await reqPayStatus(this.orderNo)
      if (result.code !== 0 || result.data?.paid !== true) {
        wx.showToast({ title: '支付结果确认中，请稍后查看订单', icon: 'none' })
        return
      }

      wx.redirectTo({
        url: '/pages/order-list/order-list',
        success() {
          wx.showToast({ title: '支付成功', icon: 'success' })
        },
      })
    } catch (error) {
      const cancelled = error?.errMsg === 'requestPayment:fail cancel'
      wx.showToast({
        title: cancelled ? '已取消支付' : '操作未完成，请到订单页查看',
        icon: 'none',
      })
    } finally {
      this.setData({ paying: false })
    }
  },
})
```
