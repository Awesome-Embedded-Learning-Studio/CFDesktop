<script setup>
import { computed } from "vue";
import { getPhotos, openLightbox } from "../composables/usePhotoSwipe";

// A mixed showcase for the homepage: interleave N photos from each photographer
// so both sets are represented. Same masonry layout + lightbox as the gallery.
const PER = 6;
const featured = computed(() => {
  const h = getPhotos("hnhkhnh");
  const b = getPhotos("bombax");
  const out = [];
  for (let i = 0; i < PER; i++) {
    if (h[i]) out.push(h[i]);
    if (b[i]) out.push(b[i]);
  }
  return out;
});

function openAt(i) {
  openLightbox(featured.value, i);
}
</script>

<template>
  <div id="featured" class="gg-grid featured-wall">
    <button
      v-for="(p, i) in featured"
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
