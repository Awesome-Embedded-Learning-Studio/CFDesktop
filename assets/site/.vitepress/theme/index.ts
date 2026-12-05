import DefaultTheme from "vitepress/theme";
import "./custom.css";
import "photoswipe/dist/photoswipe.css";
import GalleryGrid from "./components/GalleryGrid.vue";
import HomeHero from "./components/HomeHero.vue";
import GalleryTeaser from "./components/GalleryTeaser.vue";
import FeaturedWall from "./components/FeaturedWall.vue";
import { closeLightbox } from "./composables/usePhotoSwipe";

export default {
  ...DefaultTheme,
  enhanceApp({ app, router }) {
    app.component("GalleryGrid", GalleryGrid);
    app.component("HomeHero", HomeHero);
    app.component("GalleryTeaser", GalleryTeaser);
    app.component("FeaturedWall", FeaturedWall);

    // Close any open lightbox when the user navigates to another page.
    if (router) {
      const prev = router.onBeforeRouteChange;
      router.onBeforeRouteChange = (to) => {
        closeLightbox();
        return prev ? prev(to) : undefined;
      };
    }
  },
};
