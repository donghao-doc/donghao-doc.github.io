# 性能优化

## shouldComponentUpdate

`shouldComponentUpdate` 是类组件生命周期的一个钩子函数，在组件更新之前触发，返回一个布尔值，来决定组件是否需要更新。如果返回 `false`，组件就不会更新。

`shouldComponentUpdate` 接收两个参数：`nextProps` 和 `nextState`，分别表示组件即将接收到的新属性和新状态。可以在这个钩子函数中比较组件当前的属性和状态和即将接收的新的属性和状态，返回一个布尔值，来决定是否要更新组件。

```jsx
import { Component } from "react";

class Counter extends Component {
  state = {
    count: 0,
  };

  shouldComponentUpdate(nextProps, nextState) {
    // 比较新的 count 和当前的 count，发生变化时才重新渲染
    return nextState.count !== this.state.count;
  }

  handleIncrease = () => {
    this.setState({
      count: this.state.count + 1,
    });
  };

  render() {
    return (
      <button onClick={this.handleIncrease}>
        数量：{this.state.count}
      </button>
    );
  }
}
```

:::tip
现在一般不需要手动编写 `shouldComponentUpdate`：

- 类组件：可以使用 `PureComponent`。
- 函数组件：可以使用 `React.memo` 或 `useMemo`。
:::

## PureComponent

`React.PureComponent` 与 `React.Component` 基本类似，区别在于：

- `Component`：默认不会自动比较新旧 `props` 和 `state`，需要手动调用 `shouldComponentUpdate` 来控制组件是否更新。
- `PureComponent`：自动对新旧 `props` 和 `state` 进行**浅比较**，没有变化时组件不会重新渲染。

```jsx
import { PureComponent } from "react";

class User extends PureComponent {
  render() {
    // 当父组件重新渲染，但传进来的 name 没有变化，那么 User 组件不会重新渲染
    return <p>姓名：{this.props.name}</p>;
  }
}
```

:::tip
**浅比较**：基本类型的数据可以直接比较，但对象和数组，比较的是**引用地址是否发生变化**，所以不能直接修改原对象或原数组，而是要创建新对象或数组，`PureComponent` 才能正确检测到更新。
:::

### setState 两个不合理之处

1. `setState` ⽆论是否真的更新了 state，组件都会重新渲染。
2. 如果⽗组件更新了，⽆论⼦组件有没有⽤到⽗组件的数据，子组件也都会重新渲染。

解决方案：普通类组件可以使用 `shouldComponentUpdate` 来控制是否需要更新，而 `PureComponent` 会自动浅比较新旧 `props` 和 `state` 来决定是否需要更新。

## React.memo

函数组件本身没有识别 `props` 是否变化的能⼒，每次⽗组件更新都会给⼦组件传递⼀个新的 `props`，导致子组件跟着一起重新渲染。如果 `props` 没有发生变化，那么子组件的这种重新渲染是没有必要的。

`React.memo` 用于缓存函数组件，它可以检查 `props` 是否发生变化。如果传递给子组件的 `props` 没有变化，那么父组件重新渲染时，子组件不会重新渲染。

```jsx
import { memo, useState } from "react";

const Child = memo(function Child(props) {
  return <p>子组件：{props.name}</p>;
});

function App() {
  const [count, setCount] = useState(0);

  function handleIncrease() {
    setCount(count + 1);
  }

  return (
    <div>
      <p>父组件：{count}</p>
      <button onClick={handleIncrease}>+1</button>
      <Child name="小明" />
    </div>
  );
}
```

:::tip
`React.memo` 适合那些渲染开销大，并且经常因为父组件更新而导致无意义的重新渲染的组件，不需要给所有组件都加 `React.memo`。
:::

## useMemo

`useMemo` 用于**缓存函数的计算结果**或**缓存组件**。

```jsx
const value = useMemo(() => {
  return 计算结果/组件;
}, [依赖项]);
```

当组件重新渲染，若依赖项没有变化，就使用上一次缓存的结果，避免重复计算。

`useMemo` 是同步的，不能执行副作用操作，⽐如⽹络请求、操作 DOM、添加事件监听等。

:::code-group

```jsx [缓存计算结果]
import { useMemo, useState } from "react";

function App() {
  const [count, setCount] = useState(1);
  const [price, setPrice] = useState(100);
  const [color, setColor] = useState("红色");

  const total = useMemo(() => {
    return count * price;
  }, [count, price]); // 只有当 count 或 price 改变，才会重新计算 total

  function handleColor() {
    // color 改变，组件重新渲染，但不会重新计算 total
    setColor("蓝色");
  }

  return (
    <div>
      <p>总价：{total}</p>
      <p>颜色：{color}</p>
      <button onClick={handleColor}>修改颜色</button>
    </div>
  );
}
```

```jsx [缓存组件]
import { useMemo, useState } from "react";

function Child(props) {
  return <p>数量：{props.count}</p>;
}

function App() {
  const [count, setCount] = useState(0);
  const [color, setColor] = useState("红色");

  const child = useMemo(() => {
    return <Child count={count} />;
  }, [count]); // 只有依赖项变化时，才会重新创建 Child 组件

  function handleColor() {
    // color 改变，App 组件重新渲染，但 child 继续使用缓存的组件
    setColor("蓝色");
  }

  return (
    <div>
      <p>颜色：{color}</p>
      <button onClick={handleColor}>修改颜色</button>
      {child}
    </div>
  );
}
```

:::

### useMemo 与 memo 的区别

- `React.memo` 用于缓存组件，当 props 变化时，组件重新渲染。
- `useMemo` 用于缓存函数的计算结果或组件，当依赖项变化时，重新计算结果或重新渲染组件。

### 使用场景

`useMemo` 更主要用于缓存计算结果，缓存组件更推荐使用 `React.memo`。

:::tip
`useMemo` 主要适合缓存**计算开销较大的结果**，如果计算非常简单，通常没必要使用 `useMemo`。
:::

## useCallback

`useCallback` 用于**缓存函数**，避免组件在每次渲染时都创建新的函数。

```jsx
const handleClick = useCallback(() => {
  // 执行逻辑
}, [依赖项]);
```

只有依赖项发生变化时，React 才会重新创建函数。如果依赖项不变，即使组件重新渲染，回调函数的引⽤也会保持不变。

### 为什么需要 useCallback

函数组件每次重新渲染时，组件中的函数都会被重新创建，函数的引用地址发生变化。如果函数通过 `props` 传给了子组件，即使子组件使用了 `React.memo` 进行缓存，但由于传入的函数引用地址发生变化，导致子组件仍然会重新渲染。

:::tip
`useCallback` 需要配合 `React.memo` 使⽤，因为如果组件⾃身不缓存，就算把函数缓存了，组件也还是会重新渲染。
:::

```jsx
import { memo, useCallback, useState } from "react";

const Child = memo(function Child(props) {
  return <button onClick={props.onAdd}>+1</button>;
});

function App() {
  const [count, setCount] = useState(0);
  const [color, setColor] = useState("红色");

  const handleAdd = useCallback(() => {
    setCount((prevCount) => prevCount + 1);
  }, []);

  function handleColor() {
    setColor("蓝色");
  }

  return (
    <div>
      <p>数量：{count}</p>
      <p>颜色：{color}</p>
      <Child onAdd={handleAdd} />
      <button onClick={handleColor}>修改颜色</button>
    </div>
  );
}
```

### useCallback 与 useMemo

`useCallback` 用于缓存函数引用，`useMemo` 用于缓存计算结果。

```jsx
useCallback(fn, deps);

// 相当于
useMemo(() => fn, deps);
```

## 不要过度优化

`useMemo`、`useCallback` 缓存时会占用额外的内存，并且需要进行依赖项的比较，这些都会带来一定的性能开销，所以不能滥用。

建议在组件的渲染成本比较高、有复杂的计算逻辑等场景下才使用。对于简单的组件和逻辑，使用这些优化可能得不偿失。
