import { fileURLToPath } from "node:url";
import { defineConfig } from "vitepress";

// CFGallery VitePress config — aligned with CFDesktop's site stack (VitePress 1.6.4).
// Lives under CFDesktop's assets/ (imported from the CF-Gallery repository) and is
// deployed as one GitHub Pages site together with the docs site, so `base` is the
// docs site's base plus the cfgallery/ prefix. The docs site's own compiled JS/CSS
// already occupy /CFDesktop/assets/, hence the distinct URL segment.
export default defineConfig({
  title: "CFGallery",
  description: "风景静物摄影收录 — Manba & BombaxCeiba",
  lang: "zh-CN",
  base: "/CFDesktop/cfgallery/",
  cleanUrls: true,
  lastUpdated: true,
  // VitePress 默认 publicDir = <srcDir>/public（即 site/public，该目录不存在）。展示图实际
  // 放在 site/.vitepress/public，需显式指向它，否则 dev 找不到图（fallthrough 到 SPA 壳返回
  // 假 200 / 浏览器破图 404），build 也不会拷贝到 outDir。写法对齐 CFDesktop。
  vite: {
    publicDir: fileURLToPath(new URL("./public", import.meta.url)),
  },
  markdown: {
    lineNumbers: true,
    theme: {
      light: "github-light",
      dark: "github-dark"
    }
  },
  themeConfig: {
    nav: [
      { text: "首页", link: "/" },
      { text: "HNHKHNH", link: "/gallery/hnhkhnh" },
      { text: "BombaxCeiba", link: "/gallery/bombax" },
      { text: "署名", link: "/credits" },
      { text: "协议", link: "/license" }
    ],
    sidebar: {
      "/gallery/": [
        {
          text: "画廊",
          items: [
            { text: "HNHKHNH", link: "/gallery/hnhkhnh" },
            { text: "BombaxCeiba", link: "/gallery/bombax" }
          ]
        }
      ]
    },
    search: {
      provider: "local"
    },
    footer: {
      message: "Built with VitePress · 风景静物摄影收录",
      copyright: "Copyright © 2026 CFGallery · 图片版权归各摄影师所有"
    },
    socialLinks: [
      { icon: "github", link: "https://github.com/Awesome-Embedded-Learning-Studio/CF-Gallery" }
    ]
  }
});
