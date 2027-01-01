#!/usr/bin/env bash
# Corrige a cor de um filme do Bloodshot e cria o vídeo para postar, o do site e a capa do menu.
# Uso: scripts/finalizar-3d.sh BRUTO.mp4 ID [segundo da capa]
set -euo pipefail
cd "$(dirname "$0")/.."
COR="eq=saturation=1.7:brightness=0.02"
CORES="-colorspace bt709 -color_primaries bt709 -color_trc bt709 -pix_fmt yuv420p -movflags +faststart"
mkdir -p video web/videos web/imagens/capas
# shellcheck disable=SC2086
ffmpeg -v error -y -i "$1" -vf "$COR,scale=1080:1920:flags=lanczos" -c:v libx264 -crf 17 -preset medium $CORES -c:a aac -b:a 192k "video/$2.mp4"
# shellcheck disable=SC2086
ffmpeg -v error -y -i "$1" -vf "$COR,scale=720:1280:flags=lanczos" -c:v libx264 -crf 23 -preset medium $CORES -c:a aac -b:a 128k "web/videos/$2.mp4"
# Sem indicar o segundo, a capa sai perto do fim, quando a logo está de frente.
CAPA="${3:-$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$1" | LC_ALL=C awk '{printf "%.2f", $1 * 0.93}')}"
ffmpeg -v error -y -ss "$CAPA" -i "$1" -frames:v 1 -vf "$COR,scale=405:720:flags=lanczos" -quality 85 "web/imagens/capas/$2.webp"
echo "Pronto: video/$2.mp4, web/videos/$2.mp4 e a capa do menu"
