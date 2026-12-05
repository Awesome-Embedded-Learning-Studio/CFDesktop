<script setup>
import { computed } from "vue";
import { withBase } from "vitepress";
import manifest from "../../../../scripts/manifest.json";

const props = defineProps({
  slug: { type: String, required: true },
});

const group = computed(() => manifest.filter((m) => m.slug_dir === props.slug));
const photographer = computed(() => group.value[0]?.photographer ?? props.slug);
const count = computed(() => group.value.length);
const cover = computed(() => withBase(group.value[0]?.thumb));
const href = computed(() => withBase(`/gallery/${props.slug}`));
</script>

<template>
  <a class="gallery-teaser" :href="href">
    <div class="gallery-teaser-cover">
      <img :src="cover" :alt="photographer" loading="lazy" decoding="async" />
      <span class="gallery-teaser-badge">{{ count }} 张</span>
    </div>
    <div class="gallery-teaser-meta">
      <span class="gallery-teaser-name">{{ photographer }}</span>
      <span class="gallery-teaser-cta">查看作品 →</span>
    </div>
  </a>
</template>
