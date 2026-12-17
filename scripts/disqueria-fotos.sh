#!/usr/bin/env bash
# Prepara las fotos del local para Counter (src/scene/Counter.tsx).
#
# Entrada (las tomas elegidas, en alta, PNG o JPG):
#   design/disqueria/escritorio.{png,jpg}   16:9
#   design/disqueria/movil.{png,jpg}        9:16
# Salida en public/images/disqueria/: escritorio-{1280,1920,2560}.{avif,webp} y
# movil-{720,1080}.{avif,webp}.
#
# Necesita cwebp y ffmpeg con libsvtav1 (brew install webp ffmpeg).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ORIG="$ROOT/design/disqueria"
cd "$ROOT/public/images/disqueria"

find_original() {
  for ext in png jpg jpeg; do
    if [ -f "$ORIG/$1.$ext" ]; then echo "$ORIG/$1.$ext"; return; fi
  done
  echo "Falta $ORIG/$1.(png|jpg)" >&2
  exit 1
}

encode() { # origen nombre ancho calidad-webp crf-avif
  local src=$1 name=$2 width=$3 q=$4 crf=$5
  cwebp -quiet -q "$q" -resize "$width" 0 "$src" -o "$name-$width.webp"
  ffmpeg -hide_banner -loglevel error -y -i "$src" \
    -vf "scale=$width:-2:flags=lanczos,format=yuv420p" \
    -c:v libsvtav1 -crf "$crf" -svtav1-params "loglevel=1" -frames:v 1 "$name-$width.avif"
}

desk=$(find_original escritorio)
for w in 1280 1920 2560; do encode "$desk" escritorio "$w" 78 34; done

mobile=$(find_original movil)
for w in 720 1080; do encode "$mobile" movil "$w" 76 36; done

ls -la escritorio-* movil-*
