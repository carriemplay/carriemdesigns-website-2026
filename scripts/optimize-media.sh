#!/usr/bin/env bash
#
# Generate web-optimized derivatives of site media into assets/media/opt/.
#
#   Images -> responsive AVIF + WebP (640w + 1280w, capped at the source width)
#   Video  -> H.264 MP4 + VP9 WebM, max 1280px wide, no audio, faststart,
#             plus a WebP poster frame
#
# Originals are never modified or deleted. The generated manifest
# (assets/data/media-optimized.json) lets script.js upgrade media on small
# screens while desktop keeps the original files.
#
# Usage: ./scripts/optimize-media.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MEDIA="$ROOT/assets/media"
OUT="$MEDIA/opt"
MANIFEST="$ROOT/assets/data/media-optimized.json"

for bin in cwebp ffmpeg magick sips; do
  command -v "$bin" >/dev/null || { echo "$bin is required (brew install ffmpeg webp imagemagick)"; exit 1; }
done

mkdir -p "$OUT"
: > /tmp/media-manifest-images.tsv
: > /tmp/media-manifest-videos.tsv

# ---------------------------------------------------------------- images
while IFS= read -r -d '' src; do
  rel="${src#"$MEDIA"/}"
  case "$rel" in opt/*) continue ;; esac
  width=$(sips -g pixelWidth "$src" | awk '/pixelWidth/{print $2}')
  height=$(sips -g pixelHeight "$src" | awk '/pixelHeight/{print $2}')
  [ -n "$width" ] || continue
  [ "$width" -lt 320 ] && continue

  dir="$OUT/$(dirname "$rel")"
  mkdir -p "$dir"
  base="$(basename "${rel%.*}")"

  variants=()
  for target in 640 1280; do
    [ "$target" -gt "$width" ] && target="$width"
    webp="$dir/${base}-${target}.webp"
    avif="$dir/${base}-${target}.avif"

    if [ ! -s "$webp" ]; then
      cwebp -quiet -q 80 -resize "$target" 0 "$src" -o "$webp"
    fi
    if [ ! -s "$avif" ]; then
      magick "$src" -auto-orient -resize "${target}x" -strip -quality 78 "$avif"
    fi
    variants+=("$target:$webp:$avif")
  done

  printf '%s\t%s\t%s\t%s\n' "$rel" "$width" "$height" "$(IFS=,; echo "${variants[*]}")" >> /tmp/media-manifest-images.tsv
  echo "image  $rel -> ${base}-{640,1280}.{avif,webp}"
done < <(find "$MEDIA" -type f \( -name '*.png' -o -name '*.jpg' -o -name '*.jpeg' \) -not -path "$OUT/*" -print0)

# ---------------------------------------------------------------- video
while IFS= read -r -d '' src; do
  rel="${src#"$MEDIA"/}"
  dir="$OUT/$(dirname "$rel")"
  mkdir -p "$dir"
  base="$(basename "${rel%.*}")"
  mp4="$dir/${base}.mp4"
  webm="$dir/${base}.webm"
  poster="$dir/${base}-poster.webp"
  scale="scale='min(1280,iw)':-2:flags=lanczos"

  if [ ! -s "$mp4" ]; then
    echo "encoding mp4  $rel ..."
    ffmpeg -nostdin -hide_banner -loglevel error -y -i "$src" \
      -vf "$scale" -c:v libx264 -preset veryfast -crf 28 -pix_fmt yuv420p \
      -movflags +faststart -an "$mp4"
  fi

  if [ ! -s "$webm" ]; then
    echo "encoding webm $rel ..."
    ffmpeg -nostdin -hide_banner -loglevel error -y -i "$src" \
      -vf "$scale" -c:v libvpx-vp9 -b:v 0 -crf 36 -row-mt 1 -cpu-used 5 \
      -deadline good -an "$webm"
  fi

  if [ ! -s "$poster" ]; then
    ffmpeg -nostdin -hide_banner -loglevel error -y -i "$src" -frames:v 1 \
      -vf "$scale" -c:v libwebp -quality 78 "$poster"
  fi

  printf '%s\t%s\t%s\t%s\n' "$rel" "$mp4" "$webm" "$poster" >> /tmp/media-manifest-videos.tsv
  echo "video  $rel -> ${base}.{mp4,webm} + poster ($(du -h "$mp4" | cut -f1) mp4 / $(du -h "$webm" | cut -f1) webm)"
done < <(find "$MEDIA" -type f \( -name '*.mov' -o -name '*.mp4' \) -not -path "$OUT/*" -print0)

# ---------------------------------------------------------------- manifest
node - "$MANIFEST" "$MEDIA" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');

const [, , manifestPath, mediaRoot] = process.argv;
const rel = (abs) => path.relative(mediaRoot, abs).split(path.sep).join('/');
const read = (file) =>
  fs.existsSync(file)
    ? fs.readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map((line) => line.split('\t'))
    : [];

const images = {};
for (const [source, width, height, variants] of read('/tmp/media-manifest-images.tsv')) {
  const sources = variants.split(',').map((entry) => {
    const [w, webp, avif] = entry.split(':');
    return { w: Number(w), webp: rel(webp), avif: rel(avif) };
  });
  images[source] = { width: Number(width), height: Number(height), sources };
}

const videos = {};
for (const [source, mp4, webm, poster] of read('/tmp/media-manifest-videos.tsv')) {
  videos[source] = { mp4: rel(mp4), webm: rel(webm), poster: rel(poster) };
}

fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
fs.writeFileSync(manifestPath, `${JSON.stringify({ images, videos }, null, 2)}\n`);
console.log(`manifest ${path.relative(process.cwd(), manifestPath)}: ${Object.keys(images).length} images, ${Object.keys(videos).length} videos`);
NODE

echo "done. derivatives in assets/media/opt/"
