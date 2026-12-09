# 其他重要知识点

## 高阶组件（HOC）

高阶组件是 React 中用于**组件逻辑复用**的一种方式，它本质上是一个函数，接收一个组件，为组件增加公共逻辑（增强组件功能），返回处理后的新组件。

:::info
常见可复用的逻辑：权限判断、登录状态处理、公共行为封装等。
:::

HOC 基本规则：

- HOC 应当是纯函数，⽆副作⽤。
- 不要在 HOC 内部修改原组件，⽽是要返回⼀个新组件。
- HOC 的命名通常以 `with` 开头，表示它是为组件提供附加功能的，例如 `withAuth`、`withLoading`。
- HOC 主要负责增强组件功能，而不是直接负责 UI 渲染。

```jsx
function withPermission(Component) {
  return function NewComponent(props) {
    const canEdit = props.role === "admin";

    // HOC 只增强功能：注入 canEdit
    return <Component {...props} canEdit={canEdit} />;
  };
}

function UserPanel(props) {
  return (
    <div>
      <h2>{props.name}</h2>
      {props.canEdit && <button>编辑资料</button>}
    </div>
  );
}

const UserPanelWithPermission = withPermission(UserPanel);

function App() {
  return (
    <UserPanelWithPermission
      name="小明"
      role="admin"
    />
  );
}
```

## 跨域代理

如果前端直接请求其他域名的接口，浏览器可能会产生跨域问题。

解决方案：在项目根目录的 `vite.config.js` 中为本地开发服务器配置 `proxy`，将前端请求转发到目标服务器。

```js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],

  server: {
    proxy: {
      // /api：需要代理的请求前缀
      "/api": {
        // target：真正的后端服务器地址
        target: "https://api.example.com",
        // changeOrigin：是否把请求头中的 Host 修改为目标服务器的地址
        changeOrigin: true,
        // rewrite：重写请求路径，这里会删除开头的 /api
        rewrite: (path) => path.replace(/^\/api/, ""),
      },

      // 也可以配置多个代理
      "/user-api": {
        target: "https://user.example.com",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/user-api/, ""),
      },
    },
  },
});
```

这样一来，前端代码中的请求路径就可以写成 `/api/recipe/search` 形式。

前端的请求会发送到本地开发服务器，由本地开发服务器再转发到真正的后端服务器。

:::tip
Vite 的 `server.proxy` **只作用于本地开发环境**，项目部署后通常使用 Nginx 配置反向代理。
:::

## Hooks

### 自定义 Hook

自定义 Hook 用于把组件中的**状态、逻辑提取出来并复用**。

当多个组件需要使用相同的状态、Effect、事件处理等逻辑时，可以封装成自定义 Hook。

#### 基本规则

- 按照约定，自定义 Hook 的名称必须以 `use` 开头，如 `useFormInput`、`useUser`。
- 自定义 Hook 内部可以使用 `useState`、`useEffect` 等其他 Hook。
- 自定义 Hook 本身也是 Hook，所以同样要遵守 Hook 的调用规则：只能在组件或其他 Hook 的顶层调用，不能放在条件、循环等语句中。

:::tip
与普通函数的区别：普通函数不能调用 Hook，但自定义 Hook 可以。换句话说，如果一个普通函数里面调用了 Hook，那么它也就变成了自定义 Hook。
:::

#### 示例：封装输入框状态

:::code-group

```jsx [useFormInput.js]
import { useState } from "react";

function useFormInput(initialValue) {
  const [value, setValue] = useState(initialValue);

  function handleChange(event) {
    setValue(event.target.value);
  }

  // 可以返回任意类型的数据，如对象、数组或普通的值
  return {
    value,
    onChange: handleChange,
  };
}

export default useFormInput;
```

```jsx [App.jsx]
import useFormInput from "./useFormInput";

function App() {
  // 相当于创建了两套独立的输入框状态和修改逻辑，不需要重复写 useState 和 onChange
  const username = useFormInput("");
  const password = useFormInput("");

  return (
    <div>
      <input {...username} placeholder="用户名" />
      <input {...password} placeholder="密码" />

      <p>用户名：{username.value}</p>
    </div>
  );
}
```

:::
