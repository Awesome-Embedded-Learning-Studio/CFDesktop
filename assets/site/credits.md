---
title: 署名与授权
---

<script setup>
import manifest from "../scripts/manifest.json";
const grouped = {};
for (const m of manifest) {
  (grouped[m.photographer] ||= []).push(m);
}
const photographers = Object.keys(grouped);
</script>

# 署名与授权

## 摄影师

- **HNHKHNH** — [@HNHKHNH](https://github.com/HNHKHNH)
- **BombaxCeiba**(0226)— [BombaxCeiba](https://github.com/BombaxCeiba)

## 授权条件

所有照片著作权归摄影师本人所有,本站以 **CC BY-NC-ND 4.0** 收录展示:

- 署名(标明摄影师)
- 非商业性使用
- 禁止衍生

商业使用须另行取得摄影师书面授权。

## 逐图清单

<div v-for="name in photographers" :key="name" style="margin-bottom: 24px;">
  <h3 :id="name">{{ name }}</h3>
  <p>共 {{ grouped[name].length }} 张</p>
  <details>
    <summary>展开文件清单(原名 → 展示名)</summary>
    <ul>
      <li v-for="m in grouped[name]" :key="m.display">
        <code>{{ m.original }}</code> → <code>{{ m.display }}</code>
      </li>
    </ul>
  </details>
</div>
