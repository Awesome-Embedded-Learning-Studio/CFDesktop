<script setup>
import { withBase } from "vitepress";
import manifest from "../../../../scripts/manifest.json";

// Representative landscape shot for the full-bleed hero background.
// Swap this filter to feature a different photo.
const heroShot = manifest.find((m) => m.slug_dir === "hnhkhnh") || manifest[0];
const hero = withBase(heroShot.path);
const total = manifest.length;
</script>

<template>
  <section class="home-hero">
    <img
      class="home-hero-bg"
      :src="hero"
      alt=""
      aria-hidden="true"
      fetchpriority="high"
      decoding="async"
    />
    <div class="home-hero-scrim" />
    <div class="home-hero-content">
      <p class="home-hero-eyebrow">Photography · 风景静物收录</p>
      <h1 class="home-hero-title">CFGallery</h1>
      <p class="home-hero-tagline">HNHKHNH 与 BombaxCeiba 的摄影作品</p>
      <div class="home-hero-stats">
        <div class="home-hero-stat">
          <strong>{{ total }}</strong>
          <span>作品</span>
        </div>
        <div class="home-hero-stat">
          <strong>2</strong>
          <span>摄影师</span>
        </div>
        <div class="home-hero-stat">
          <strong>1600<span class="unit">px</span></strong>
          <span>展示</span>
        </div>
      </div>
    </div>
    <a class="home-hero-scroll" href="#featured" aria-label="浏览精选作品">
      <span class="home-hero-scroll-text">精选作品</span>
      <span class="home-hero-scroll-arrow" aria-hidden="true"></span>
    </a>
  </section>
</template>
