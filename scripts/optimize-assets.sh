#!/usr/bin/env bash
# Optimize raw AI-generated GLB assets for the web.
#
# Source assets live outside the repo (~750MB total): each is low-poly or
# photogrammetry-dense geometry wrapped in 4096x4096 PNG PBR textures.
# The textures are the real weight, so the pipeline is: cap resolution,
# recompress to WebP, then meshopt the geometry. Dense scans get simplified
# first via an explicit per-asset ratio.
#
# Usage: ./scripts/optimize-assets.sh            # everything
#        ./scripts/optimize-assets.sh tiang-totem gapura   # just these slugs
#
# Runs up to four conversions at once; each one holds a 4K texture set in
# memory, so more than that trades speed for swapping.
set -euo pipefail

export SRC="${ASSET_SRC:-/Users/ahmadzaky/Documents/Projects/Assets 3d}"
OUT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/public/models"
export OUT
export GT="${GLTF_TRANSFORM:-npx --yes @gltf-transform/cli@4.4.2}"
JOBS=4

mkdir -p "$OUT"

# "<source name>|<output slug>|<simplify ratio, 0 = skip simplify>|<texture px>"
#
# The marble bust (patung-setengah.glb) is not listed: its source is not the
# "Patung setengah jadi" in the asset folder, which is a different, wooden one.
ASSETS=(
  # The four places, and what each is built around.
  "Tiang totem|tiang-totem|0|1024"
  "Kabin bengkel|kabin-bengkel|0|1024"
  "Meja kerja|meja-kerja|0|1024"
  "Gapura|gapura|0|1024"
  # The door.
  "Gerbang ranting|gerbang-ranting|0.016|1024"
  # What stands around them. Small in the frame, so small on disk.
  "Batu rune|batu-rune|0.03|768"
  "Tiang penunjuk|tiang-penunjuk|0.014|768"
  "Sumur batu|sumur-batu|0.02|512"
  "Jembatan|jembatan|0|512"
  "Pagar kayu|pagar-kayu|0|512"
  "Harebell|harebell|0.14|512"
  "Daisy|daisy|0.14|512"
  "Cornflower|cornflower|0.14|384"
  "Buttercup|buttercup|0.14|384"
  "Forget-me-not|forget-me-not|0.14|384"
  # Off the map: only the Craft page shows it.
  "Dinding perkakas|dinding-perkakas|0|1024"
)

convert() {
  IFS='|' read -r name slug ratio tex <<< "$1"
  local src="$SRC/$name.glb" dst="$OUT/$slug.glb"
  if [[ ! -f "$src" ]]; then
    echo "!! missing: $src" >&2
    return 1
  fi

  local args=(--compress meshopt --texture-compress webp --texture-size "$tex")
  if [[ "$ratio" == "0" ]]; then
    # Already decimated upstream; simplifying again only loses silhouette.
    args+=(--simplify false)
  else
    args+=(--simplify true --simplify-ratio "$ratio" --simplify-error 0.01)
  fi

  $GT optimize "$src" "$dst" "${args[@]}" >/dev/null 2>&1 || {
    echo "!! failed: $name" >&2
    return 1
  }
  echo "$name -> $slug.glb ($(du -k "$dst" | cut -f1)KB)"
}
export -f convert

for entry in "${ASSETS[@]}"; do
  slug="$(cut -d'|' -f2 <<< "$entry")"
  if [[ $# -eq 0 || " $* " == *" $slug "* ]]; then printf '%s\0' "$entry"; fi
done | xargs -0 -n1 -P"$JOBS" bash -c 'convert "$0"'
