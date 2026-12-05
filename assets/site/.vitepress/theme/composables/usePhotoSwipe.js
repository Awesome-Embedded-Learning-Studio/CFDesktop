import { withBase } from "vitepress";
import manifest from "../../../../scripts/manifest.json";

// Shared, site-wide PhotoSwipe instance. Lives at module scope on the client;
// openLightbox is only ever called from a click handler, so SSR never touches it.
let pswp = null;

// Resolve a photographer slug to base-aware photo objects (full + thumb URLs).
export function getPhotos(slug) {
  return manifest
    .filter((m) => m.slug_dir === slug)
    .map((m) => ({ ...m, full: withBase(m.path), thumb: withBase(m.thumb) }));
}

export function openLightbox(items, index = 0) {
  if (pswp || !items || !items.length) return; // ignore re-entry while one is open
  // Dynamic import keeps PhotoSwipe (which uses window/document) out of the SSR bundle.
  import("photoswipe").then(({ default: PhotoSwipe }) => {
    const dataSource = items.map((p) => ({
      src: p.full,
      width: p.width,
      height: p.height,
      msrc: p.thumb, // blur-up placeholder during the open transition
      alt: p.display,
      photographer: p.photographer, // custom field for the caption
    }));
    const total = dataSource.length;

    pswp = new PhotoSwipe({
      dataSource,
      index,
      bgOpacity: 0.92,
      showHideAnimationType: "fade",
      loop: total >= 3,
      close: true,
      zoom: true,
      arrowPrev: true,
      arrowNext: true,
      counter: false, // custom caption below shows the count
      padding: { top: 24, bottom: 48, left: 24, right: 24 },
    });

    // Custom caption: "摄影师 · i / N", refreshed on every slide change.
    pswp.on("uiRegister", () => {
      pswp.ui.registerElement({
        name: "gg-caption",
        className: "gg-caption",
        order: 9,
        isButton: false,
        appendTo: "root",
        onInit: (el) => {
          const render = () => {
            const i = pswp.currIndex;
            const d = dataSource[i] || {};
            el.innerHTML =
              `<span class="gg-caption-who">${d.photographer || ""}</span>` +
              `<span class="gg-caption-num">${i + 1} / ${total}</span>`;
          };
          render();
          pswp.on("change", render);
        },
      });
    });

    pswp.on("destroy", () => {
      pswp = null;
    });

    pswp.init(); // required in v5 — constructor does not auto-init
  });
}

export function closeLightbox() {
  if (!pswp) return;
  try {
    pswp.close();
  } catch {
    /* noop */
  }
  pswp = null;
}
