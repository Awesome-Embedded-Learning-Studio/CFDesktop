#!/usr/bin/env bash
# Install CFGallery display images as a CFDesktop wallpaper resource pack.
#
# CFDesktop discovers wallpapers by recursively scanning
#   <desktop_active_root>/Wallpapers/
# (default: ~/desktop/Wallpapers/). This script copies the gallery's full
# display images (1600px) there under a cfgallery/ sub-directory, so the
# running desktop picks them up at runtime. No rebuild of CFDesktop is
# required and no images are baked into any binary (CC BY-NC-ND safe).
#
# Only the full display images are installed; the low-res thumb/ variants
# are skipped so they do not pollute the wallpaper pool.
#
# Override the destination root with CFDESKTOP_ROOT — it must match the
# CFDESKTOP_DEFAULT_ROOT that CFDesktop was built with (defaults to ~/desktop).

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC="$SCRIPT_DIR/../site/.vitepress/public/images"
ROOT="${CFDESKTOP_ROOT:-$HOME/desktop}"
DEST="$ROOT/Wallpapers/cfgallery"

if [ ! -d "$SRC" ]; then
    echo "error: image source not found: $SRC" >&2
    echo "       run 'npm run build' first to generate the display images." >&2
    exit 1
fi

echo "Installing CFGallery wallpapers -> $DEST"
rm -rf "$DEST"
mkdir -p "$DEST"

count=0
for slug_dir in "$SRC"/*/; do
    [ -d "$slug_dir" ] || continue
    slug="$(basename "$slug_dir")"
    mkdir -p "$DEST/$slug"
    # Copy top-level JPGs only — skip the thumb/ subdir.
    while IFS= read -r -d '' f; do
        cp "$f" "$DEST/$slug/"
        count=$((count + 1))
    done < <(find "$slug_dir" -maxdepth 1 -type f -name '*.jpg' -print0)
done

echo "Done. $count images installed under $DEST"
echo "CFDesktop will discover them on next launch (recursive scan of $ROOT/Wallpapers/)."
