#!/usr/bin/env bash
# Rebuild checked-in, local app icons from the vector mark. Requires Inkscape and ImageMagick.
set -euo pipefail
cd "$(dirname "$0")/.."
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
src=public/icons/mellow.svg
# Square, opaque background for OS-applied masks and Apple home screen.
sed 's/rx="112"/rx="0"/' "$src" > "$work/square.svg"
# Keep all foreground marks inside the mask safe zone.
sed '/id="tile-background"/d' "$src" > "$work/foreground.svg"
sed -e 's/#a9c1a7/#000000/g' -e 's/url(#moon)/#000000/g' -e 's/#f3dfab/#000000/g' "$work/foreground.svg" > "$work/monochrome.svg"
render() {
  inkscape "$1" --export-background-opacity=0 --export-width="$2" --export-height="$2" --export-filename="$3" >/dev/null
}
render "$src" 192 public/icons/mellow-192.png
render "$src" 512 public/icons/mellow-512.png
render "$work/square.svg" 512 public/icons/mellow-maskable-512.png
render "$work/square.svg" 180 public/icons/mellow-apple-180.png
render "$src" 144 assets/images/mellow-brand.png
render "$work/square.svg" 1024 assets/images/mellow-icon.png
render "$work/foreground.svg" 512 assets/images/mellow-adaptive.png
render "$work/monochrome.svg" 432 assets/images/mellow-monochrome.png
# These three files use a fully opaque background. Quantize the logo palette
# to keep them small without rasterizing a second version of the design.
for opaque in public/icons/mellow-maskable-512.png public/icons/mellow-apple-180.png assets/images/mellow-icon.png; do
  magick "$opaque" -alpha off -dither None -colors 160 -strip -define png:compression-level=9 "PNG8:$work/optimized.png"
  cp "$work/optimized.png" "$opaque"
done
