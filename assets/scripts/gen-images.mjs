#!/usr/bin/env node
/**
 * Generate display images for CFGallery.
 *
 * Reads originals from the two source directories and writes two JPEG variants
 * per photo to site/.vitepress/public/images/{slug}/:
 *   - full:  1600px / q70   (lightbox view)
 *   - thumb: 480px  / q58   (gallery grid + homepage teasers)
 * Also emits scripts/manifest.json — each entry now carries width/height (for
 * CLS-free grid slots and PhotoSwipe v5 slide dimensions) and a `thumb` path.
 *
 * Originals are NOT copied into the repo — only the compressed display images.
 */
import sharp from "sharp";
import { readdir, mkdir, writeFile, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname, basename, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(__dirname, "..");
const OUT_ROOT = join(REPO, "site", ".vitepress", "public", "images");
const MANIFEST = join(REPO, "scripts", "manifest.json");

const MAX_SIDE = 1600;
const QUALITY = 70;
const MAX_SIDE_THUMB = 480;
const QUALITY_THUMB = 58;

// (slug_dir, photographer label, source dir of originals)
// Originals live under cf-gallery/originals/ (git-ignored) so they survive
// cleanups and the generator stays reproducible.
const SOURCES = [
  { slug: "hnhkhnh", photographer: "HNHKHNH", dir: join(REPO, "originals", "hnhkhnh") },
  { slug: "bombax", photographer: "BombaxCeiba", dir: join(REPO, "originals", "bombax") },
];

function slugify(name) {
  let stem = basename(name, extname(name));
  stem = stem.replace(/-已增强.*$/, "");
  stem = stem.replace(/[-_]HDR$/i, "");
  stem = stem.replace(/^_+/, "");
  stem = stem.replace(/[^\w.-]/g, "");
  return stem || "photo";
}

async function processSource({ slug, photographer, dir }) {
  if (!existsSync(dir)) {
    console.warn(`WARN: source missing, skipping ${photographer}: ${dir}`);
    return [];
  }
  const outDir = join(OUT_ROOT, slug);
  const thumbDir = join(outDir, "thumb");
  await mkdir(outDir, { recursive: true });
  await mkdir(thumbDir, { recursive: true });
  const entries = await readdir(dir);
  const files = entries.filter((f) => /\.(jpe?g)$/i.test(f)).sort();
  const manifest = [];
  for (const f of files) {
    const stem = slugify(f);
    const outPath = join(outDir, `${stem}.jpg`);
    const thumbPath = join(thumbDir, `${stem}.jpg`);

    await sharp(join(dir, f))
      .rotate() // honor EXIF orientation
      .resize(MAX_SIDE, MAX_SIDE, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: QUALITY, mozjpeg: true, progressive: true })
      .toFile(outPath);

    // Read dims from the WRITTEN full image (post-rotate/resize) — PhotoSwipe
    // v5 needs accurate width/height per slide, and these reserve the grid slot
    // to prevent layout shift (CLS) as thumbnails stream in.
    const { width = 0, height = 0 } = await sharp(outPath).metadata();

    await sharp(outPath)
      .resize(MAX_SIDE_THUMB, MAX_SIDE_THUMB, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: QUALITY_THUMB, mozjpeg: true, progressive: true })
      .toFile(thumbPath);

    manifest.push({
      photographer,
      slug_dir: slug,
      original: f,
      display: `${stem}.jpg`,
      path: `/images/${slug}/${stem}.jpg`,
      thumb: `/images/${slug}/thumb/${stem}.jpg`,
      width,
      height,
    });
  }
  console.log(`${photographer}: ${files.length} -> ${slug}/ (+thumb)`);
  return manifest;
}

// remove the abandoned Python prototype if present
await rm(join(REPO, "scripts", "gen_images.py"), { force: true });

const all = [];
for (const src of SOURCES) {
  all.push(...(await processSource(src)));
}
await writeFile(MANIFEST, JSON.stringify(all, null, 2));
console.log(`total ${all.length} images, manifest -> ${MANIFEST}`);
