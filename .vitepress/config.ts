import { defineConfig } from 'vitepress'

// https://vitepress.dev/reference/site-config
export default defineConfig({
  srcDir: "docs",
  
  title: "Barry's Docs",
  description: "A VitePress Site",
  themeConfig: {
    // https://vitepress.dev/reference/default-theme-config
    nav: [
      { text: 'Home', link: '/' },
      {
        text: '前端',
        items: [
          { text: 'React', link: '/react/basic', activeMatch: '/react/' },
          { text: '微信小程序', link: '/mini-program/basic', activeMatch: '/mini-program/' },
          { text: '第三方库', link: '/library/pixi', activeMatch: '/library/' },
        ]
      },
    ],

    sidebar: {
      '/react/': [
        { text: '基础', link: '/react/basic' },
        { text: '组件状态', link: '/react/state' },
        { text: '组件通信', link: '/react/communication' },
        { text: '样式模块化', link: '/react/style' },
        { text: '生命周期', link: '/react/lifecycle' },
        { text: '性能优化', link: '/react/performance' },
        { text: 'Ref', link: '/react/ref' },
        { text: '其他', link: '/react/other' },
        { text: 'Router', link: '/react/router' },
        { text: 'Redux', link: '/react/redux' },
      ],
      '/mini-program/': [
        { text: '小程序基础', link: '/mini-program/basic' },
        { text: '小程序配置', link: '/mini-program/config' },
        { text: '样式和组件', link: '/mini-program/style-component' },
        { text: '事件系统', link: '/mini-program/event' },
        { text: 'WXML 语法', link: '/mini-program/wxml' },
        { text: '生命周期', link: '/mini-program/lifecycle' },
        { text: '小程序 API', link: '/mini-program/api' },
        { text: '自定义组件', link: '/mini-program/component' },
        { text: 'npm 支持', link: '/mini-program/npm' },
        { text: '分包加载', link: '/mini-program/subpackage' },
        { text: '开放能力', link: '/mini-program/open-ability' },
        { text: '数据共享与通信', link: '/mini-program/communication' },
        { text: '网络请求封装', link: '/mini-program/request' },
        { text: '状态管理与计算属性', link: '/mini-program/state' },
        { text: '地图与位置服务', link: '/mini-program/location' },
        { text: '微信支付', link: '/mini-program/payment' },
        { text: '云开发', link: '/mini-program/cloud' },
      ],
      '/library/': [
        { text: 'PixiJS', link: '/library/pixi' },
        { text: 'Sass/SCSS', link: '/library/sass' },
      ]
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/donghao-doc/donghao-doc.github.io' }
    ],
    outline: [2, 3],
    search: {
      provider: 'local'
    },
    lastUpdated: {
      text: 'Updated at',
      formatOptions: {
        dateStyle: 'medium',
      }
    }
  },
  cleanUrls: true,
})
