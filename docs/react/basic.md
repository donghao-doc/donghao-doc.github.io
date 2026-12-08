# React 基础

## JSX

JSX 是 JavaScript 的语法扩展，允许在 JS 中编写 HTML 而无需加引号。

```jsx
const element = <h1>Hello, World!</h1>;

// 这段 JSX 会被编译成以下 JavaScript
const element = React.createElement("h1", null, "Hello, World!");
```

JSX 核心规则：

- 使用 `{}` 插入变量，`{}` 提供了 JS 的执行环境，大括号内可以写任意的 JS 表达式，但不能写语句（如 `if`、`for` 等）。
- 最外层只能有一个根元素。
- `class` 要写成 `className`。
- `style` 要写成对象形式（双大括号），外层大括号表示提供了一个 JS 环境，内层大括号表示这是一个样式对象。

```jsx
function UserCard() {
  const name = "小明";
  const score = 95;
  const isPassed = score >= 60;

  return (
    <div
      className="user-card"
      style={{ padding: "16px", fontSize: "18px" }}
    >
      <h2>{name}</h2>
      <p>分数：{score}</p>
      <p>结果：{isPassed ? "通过" : "未通过"}</p>
    </div>
  );
}
```

## Fragment

```jsx
function UserInfo() {
  return (
    <>
      <h2>小明</h2>
      <p>年龄：10 岁</p>
    </>
  );
}
```

这个空标签（`<>...</>`）是 Fragment 的简写形式。它可以包裹多个元素，但不会在 HTML 结构中生成额外节点。

## 条件渲染

可以通过 `if` 语句、`&&` 和三元运算符来选择性地渲染 JSX。

如果要在条件不成⽴时什么都不展示，可以返回 `null`。

```jsx
function UserPanel(props) {
  // 使用 if...else
  if (props.isVisible) {
    return (
      <div>
        {/* 使用 && */}
        {props.hasMessage && <p>你有一条新消息</p>}

        {/* 使用三元运算符 */}
        <button>
          {props.isLoggedIn ? "退出登录" : "立即登录"}
        </button>
      </div>
    );
  } else {
    // 条件不成立时，不渲染任何内容
    return null;
  }
}
```

## 列表渲染

使用数组的 `map()` 方法，将数组中的每一项转换成 JSX。

```jsx
function Week() {
  const days = [
    { id: 1, name: "星期一" },
    { id: 2, name: "星期二" },
    { id: 3, name: "星期三" },
  ];
  
  const listItems = days.map((day) => (
    <li key={day.id}>{day.name}</li>
  ));

  return <ul>{listItems}</ul>;
}
```

### key 的作用

`key` 用于给列表中的每⼀项做标记，当列表发生新增、删除或排序时，React 会根据 `key` 只更新变化的部分，不变的部分就不更新。

:::tip
- `key` 要在列表中是唯一的，通常使用 `id` 作为 `key`，不要⽤数组索引、随机数作为 `key`。
- 如果列表内容固定，不会新增、删除或排序时，也可以使用索引作为 `key`。
- 不要使用 `Math.random()`、`new Date().getTime()` 作为 key，因为每次渲染 key 都会发生变化，React 会重新渲染每个元素，没有达到性能优化的目的。
:::

## StrictMode

`StrictMode` 用于辅助开发过程中发现组件中的一些问题。

`StrictMode` 的作⽤：

- **识别一些不安全的生命周期**，比如 `UNSAFE_componentWillMount`、`UNSAFE_componentWillReceiveProps`、`UNSAFE_componentWillUpdate` 等旧版本类组件生命周期。
- **检测意外的副作用**，比如修改了 `props` 数据、`useEffect` 缺少清理函数等。
- **检测过时的 API**，比如旧版本生命周期 API 等。

通常在项目入口 `main.tsx` 中包裹根组件：

```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

:::tip
- `StrictMode` 只在**开发环境**中执行额外检查，不会影响生产环境。
- 启用 `StrictMode` 后，开发环境中有的日志可能会打印两次，因为 React 会额外渲染一次组件，检查渲染过程是否包含副作用，但生产环境不会因此额外渲染。
:::

## 函数组件

类组件已经过时，现在推荐使用**函数组件 + Hooks**。

函数组件的组件名首字母必须⼤写，且必须返回 JSX。

```jsx
function Welcome() {
  return <h2>欢迎学习 React</h2>;
}
```
