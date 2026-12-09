# 生命周期

组件的生命周期主要可以分为初始化阶段（初次挂载）、更新阶段、卸载阶段，每个阶段都有对应的钩子函数。

## 类组件

### 单个组件

:::code-group

```text [初始化阶段]
constructor() -> render() -> componentDidMount()
```

```text [更新阶段]
// 组件内部调用 setState() 触发
shouldComponentUpdate() -> render() -> componentDidUpdate()

// 组件内部调用 forceUpdate() 触发
render() -> componentDidUpdate()

// 父组件重新 render 触发
getDerivedStateFromProps ->
shouldComponentUpdate() -> render() -> componentDidUpdate()
```

```text [卸载阶段]
componentWillUnmount()
```

:::

### 父子组件嵌套

:::code-group

```text [父组件初始挂载阶段]
父 constructor -> 父 render ->
子 constructor -> 子 render -> 子 componentDidMount ->
父 componentDidMount
```

```text [父组件更新阶段]
父 render ->
子 render -> 子 componentDidUpdate ->
父 componentDidUpdate
```

```text [父组件中的子组件卸载]
父 render ->
子 componentWillUnMount ->
父 componentDidUpdate
```

:::

## 函数组件

函数组件没有生命周期，但可以使用 `useEffect` Hook 来代替。

### useEffect

`useEffect` 用于在组件渲染后执行一些副作用操作，比如请求数据、添加事件监听、启动定时器等。

#### 基本语法

`useEffect` 接收两个参数：

1. Effect 函数：需要执行的副作用代码。
2. 依赖项数组：决定 Effect 函数什么时候执行。

```jsx
import { useEffect } from "react";

useEffect(() => {
  // 要执行的 Effect 代码
  // 相当于 componentDidMount、componentDidUpdate
  console.log('hello')

  // return 是可选的，相当于 componentWillUnmount
  // 用于清理副作用，如清除定时器、移除事件监听
  return () => {
    console.log('componentWillUnmount')
  };
}, [依赖项]);
```

#### 执行时机

默认情况下，任何数据的变化都会导致 `useEffect` 重新执行（如果数据改变前后值⼀样，那么就不会执行）。

| 写法                             | 执行时机                                     |
|--------------------------------|------------------------------------------|
| 不传依赖数组：`useEffect(fn)`         | 组件每次渲染后都会执行                              |
| 传入空数组：`useEffect(fn, [])`      | 只在组件首次挂载后执行，常用于初始化操作，例如首次请求数据、添加全局事件监听等。 |
| 指定依赖项：`useEffect(fn, [count])` | 首次挂载后执行，并在 `count` 变化后重新执行               |

#### useEffect 中使用 async

React 会把 `useEffect` 的回调函数的返回值当作清理函数处理，所以：

- 回调函数只能返回 `undefined` 或一个清理函数；
- 回调函数不能写成 `async` 函数，因为 `async` 函数返回的是 promise 对象。

:::code-group

```jsx [错误写法]
useEffect(async () => {
  const data = await getMenu();
}, []);
```

```jsx [正确写法]
// 可以在 useEffect 内部定义一个异步函数，再调用它
useEffect(() => {
  async function getData() {
    const data = await getMenu();
    console.log(data);
  }
  getData();
}, []);
```

:::
