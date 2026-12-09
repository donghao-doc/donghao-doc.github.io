# Ref

## createRef

`createRef` 用于创建一个 `ref` 对象，可以获取 DOM 元素或类组件实例，从而操作 DOM 元素或访问组件中的数据和方法。

:::code-group

```jsx [获取 DOM 元素]
import { Component, createRef } from "react";

class App extends Component {
  inputRef = createRef();

  handleFocus = () => {
    // this.inputRef.current 指向真实的 <input> DOM 元素
    this.inputRef.current.focus();
  };

  render() {
    return (
      <>
        <input ref={this.inputRef} />
        <button onClick={this.handleFocus}>获取焦点</button>
      </>
    );
  }
}
```

```jsx [获取类组件实例]
import { Component, createRef } from "react";

class Child extends Component {
  sayHello() {
    console.log("Hello");
  }

  render() {
    return <p>子组件</p>;
  }
}

class Parent extends Component {
  childRef = createRef();

  handleClick = () => {
    this.childRef.current.sayHello();
  };

  render() {
    return (
      <>
        <Child ref={this.childRef} />
        <button onClick={this.handleClick}>调用子组件方法</button>
      </>
    );
  }
}
```

:::

## useRef

**函数组件没有实例**，所以函数组件不能使⽤ ref，但可以使用 `useRef`。

`useRef` 用于在函数组件中创建⼀个引⽤（ref）对象。

### 常见用途

- **访问 DOM 元素**：⽐如获取输⼊框的值、输入框聚焦、测量 DOM 元素尺⼨等。
- **保存可变数据**：保存一个值，并且修改这个值时不会触发组件重新渲染。

:::code-group

```jsx [访问 DOM 元素]
import { useRef } from "react";

function App() {
  const inputRef = useRef(null);

  function handleFocus() {
    // inputRef.current 指向真实的 <input> DOM 元素
    inputRef.current.focus();
  }

  return (
    <div>
      <input ref={inputRef} />
      <button onClick={handleFocus}>获取焦点</button>
    </div>
  );
}
```

```jsx [保存可变数据]
import { useRef } from "react";

function Counter() {
  const countRef = useRef(0);

  function handleIncrease() {
    // 修改 countRef.current，不会触发组件重新渲染
    countRef.current += 1;
  }

  return (
    <>
      {/* 所以页面不会随着点击进行更新 */}
      <p>{countRef.current}</p>
      <button onClick={handleIncrease}>+1</button>
    </>
  )
}
```

:::

### useRef 特性

- **持久性**：`useRef` 创建的 ref 对象在组件的整个⽣命周期中都是持久的，React 会保留同一个 ref 对象直到组件卸载，也不会在组件每次渲染时创建新的 ref 对象。
- **不会触发重新渲染**：`useState` 的状态改变时，组件会重新渲染；⽽ `useRef` 的 `.current` 属性改变时，组件不会重新渲染。

## useRef 和 createRef 的区别

- `createRef` 在组件每次渲染时都会重新创建 ref 对象。
- `useRef` 只会在组件⾸次渲染时创建 ref 对象，后续多次更新渲染时会保持同一个 ref 对象。

:::tip
函数组件推荐使用 `useRef`，`createRef` 主要用于类组件。
:::

## useImperativeHandle

函数组件不⽀持 ref 属性，因为函数组件没有实例，所以不能通过获取组件实例的方式来访问子组件中的数据或方法。

`useImperativeHandle` 结合 `forwardRef` 使⽤，用于让函数组件可以**通过 `ref` 向外暴露数据或方法**。

:::info
常见场景：父组件要访问子组件中的数据或方法，如让子组件输入框获取焦点、打开弹窗、重置表单等。
:::

### 基本语法

```jsx
useImperativeHandle(ref, () => {
  return {
    // 暴露给父组件的方法或数据
  };
}, [依赖项]);
```

- `ref`：父组件传入的 `ref`。
- 第二个参数：返回一个对象，对象中是向外暴露的方法或数据。
- `[依赖项]`：依赖变化时，重新创建暴露的对象。

### forwardRef

函数组件接收 `ref` 通常需要使用 `forwardRef`，`forwardRef` ⽤于转发引⽤（refs）。

将子组件的 ref 传递（暴露）给父组件。

:::code-group

```jsx [App.jsx]
import { useRef } from "react";
import Child from "./Child";

function App() {
  const childRef = useRef(null);

  function handleClick() {
    childRef.current.focus();
  }

  return (
    <>
      <Child ref={childRef} />
      <button onClick={handleClick}>聚焦输入框</button>
    </>
  );
}
```

```jsx [Child.jsx]
import { forwardRef, useImperativeHandle, useRef } from "react";

// 函数组件默认只接收 props 参数，不接收 ref 参数
// 经过 forwardRef 处理的组件，可以额外接收 ref 参数
function Child(props, ref) {
  const inputRef = useRef(null);

  function focus() {
    inputRef.current.focus();
  }

  useImperativeHandle(ref, () => ({
    focus,
  }));

  return <input ref={inputRef} />;
}

export default forwardRef(Child);
```

:::

React 19 中，函数组件可以直接通过 `props.ref` 接收 `ref`，通常不再需要 `forwardRef`。

:::code-group

```jsx [App.jsx]
import { useRef } from "react";
import Child from "./Child";

function App() {
  const childRef = useRef(null);

  function handleFocus() {
    // childRef.current 得到的不是子组件实例，而是子组件主动暴露的对象
    childRef.current.focusInput();
  }

  return (
    <div>
      <Child ref={childRef} />
      <button onClick={handleFocus}>
        聚焦输入框
      </button>
    </div>
  );
}
```

```jsx [Child.jsx]
import { useImperativeHandle, useRef } from "react";

function Child(props) {
  const inputRef = useRef(null);

  function focusInput() {
    inputRef.current.focus();
  }

  useImperativeHandle(props.ref, () => ({
    focusInput,
  }));

  return <input ref={inputRef} />;
}
```

:::
