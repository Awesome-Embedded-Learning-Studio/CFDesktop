---
title: BombaxCeiba 作品
---

<script setup>
import manifest from "../../scripts/manifest.json";
const count = manifest.filter((m) => m.slug_dir === "bombax").length;
</script>

# BombaxCeiba 作品

共 {{ count }} 张 · 摄影:BombaxCeiba(0226,[BombaxCeiba](https://github.com/BombaxCeiba))

点击图片可查看大图,支持 **← / →** 键翻页、**Esc** 关闭、移动端滑动。

<GalleryGrid slug="bombax" />
