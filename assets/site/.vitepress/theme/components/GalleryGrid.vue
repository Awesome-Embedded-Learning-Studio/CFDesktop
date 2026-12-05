<script setup>
import { computed } from "vue";
import { getPhotos, openLightbox } from "../composables/usePhotoSwipe";

const props = defineProps({
  slug: { type: String, required: true },
});

// Base-aware photo list for this photographer. getPhotos is pure (withBase is a
// string fn), so this runs safely during SSR/SSG too.
const photos = computed(() => getPhotos(props.slug));

function openAt(index) {
  openLightbox(photos.value, index);
}
</script>

<template>
  <div class="gg-grid">
    <button
      v-for="(p, i) in photos"
      :key="p.display"
      type="button"
      class="gg-item"
      :aria-label="`查看大图:${p.display}`"
      @click="openAt(i)"
    >
      <img
        class="g-thumb"
        :src="p.thumb"
        :alt="p.display"
        :width="p.width"
        :height="p.height"
        loading="lazy"
        decoding="async"
      />
    </button>
  </div>
</template>
