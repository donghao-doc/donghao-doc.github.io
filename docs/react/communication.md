# 组件通信

- 父子组件：props。
- 后代组件：context。
- 兄弟/任意组件：redux。

## props

函数组件接收一个 `props` 对象，用于接收组件外部传入的数据。

:::warning
单向数据流：`props` 是只读的，组件内部不能直接修改。如果要修改，应调用父组件传入的函数，由父组件更新数据。
:::

```jsx
import { useState } from "react";

// 实际开发中通常会直接解构 props
function Counter({ count, onIncrease }) {
  return (
    <button onClick={onIncrease}>
      数量：{count}
    </button>
  );
}

function App() {
  const [count, setCount] = useState(0);

  function handleIncrease() {
    setCount(count + 1);
  }

  return <Counter count={count} onIncrease={handleIncrease} />;
}
```

### 传入 JSX 元素

函数组件可以通过 `props.children` 或具名 `props` 传入 JSX 元素。

:::code-group

```jsx [props.children]
function Card(props) {
  return (
    <div className="card">
      {props.children}
    </div>
  );
}

function App() {
  return (
    <Card>
      <h2>学习计划</h2>
      <p>每天学习 React 30 分钟。</p>
    </Card>
  );
}
```

```jsx [具名 props]
function Card(props) {
  return (
    <div className="card">
      <header>{props.title}</header>
      <main>{props.content}</main>
      <footer>{props.footer}</footer>
    </div>
  );
}

function App() {
  return (
    <Card
      title={<h2>学习计划</h2>}
      content={<p>每天学习 React 30 分钟。</p>}
      footer={<button>查看详情</button>}
    />
  );
}
```

:::

:::warning
不建议通过索引来使用 `props.children`，一是因为语义不明显，二是因为内容顺序变化后容易出错。
:::

## Context

`Context` 用于在组件树中共享数据，以避免数据在多层组件中使用 `props` 层层传递。

:::code-group

```jsx [1. 创建 Context]
import { createContext } from "react";

const UserContext = createContext("");

// 也可以设置默认值
// const UserContext = createContext("默认用户");

export default UserContext;
```

```jsx [2. 上层组件提供 Context 数据]
import UserContext from "./UserContext";
import Child from "./Child";

function App() {
  const name = "小明";

  return (
    <UserContext.Provider value={name}>
      <Child />
    </UserContext.Provider>
  );
}
```

```jsx [3. 使用 useContext 获取数据]
import { useContext } from "react";
import UserContext from "./UserContext";

function GrandChild() {
  const name = useContext(UserContext);

  return <p>当前用户：{name}</p>;
}
```

:::

`useContext` 可以读取 Context 的值以及订阅 Context 的变化，当 Context 中的值发生变化，读取该 Context 的组件也会重新渲染。

## Redux

[redux.md](redux.md)
