#!/usr/bin/env bash
# Filmes em 3D com o Bloodshot (https://github.com/anomalyco/bloodshot). Fica separado do site:
# o código dele vai para .bloodshot/ (fora do git) e aqui entram só os vídeos prontos.
#
#   scripts/bloodshot.sh instalar            baixa a versão fixada, o compilador dela e a wgpu
#   scripts/bloodshot.sh quadro shape 3200   um quadro em teste/shape.png, no milissegundo 3200
#   scripts/bloodshot.sh gravar shape        o filme: video/shape-3d.mp4 e web/videos/shape-3d.mp4
#
# Opções: TAMANHO=720x1280 AMOSTRAS=10 QPS=30 (quadros por segundo) e MOTOR=auto|wgpu|cpu
set -euo pipefail
cd "$(dirname "$0")/.."
RAIZ="$PWD"; BS="$RAIZ/.bloodshot"
VERSAO=a4ad8321fb685638162e38f2cd6b572f6c2b6d7e
WGPU="${WGPU_HOME:-$HOME/.local/opt/wgpu-29}"

falta() { echo "Falta $1. Veja docs/GUIA-BLOODSHOT.md." >&2; exit 1; }

# O código do Bloodshot pede #embed, que só existe do Clang 19 em diante.
if [ -z "${BLOOD_CC:-}" ]; then
  for c in clang-21 clang-20 clang-19 clang; do
    if command -v "$c" >/dev/null && [ "$("$c" -dumpversion | cut -d. -f1)" -ge 19 ]; then BLOOD_CC="$c"; break; fi
  done
fi
[ -n "${BLOOD_CC:-}" ] || falta "o Clang 19 ou mais novo"
export BLOOD_CC BLOODSHOT_TRACE="${MOTOR:-auto}" BLOODSHOT_SPP="${AMOSTRAS:-10}" WGPU_HOME="$WGPU"
for p in git curl unzip ffmpeg glslc; do command -v "$p" >/dev/null || falta "$p"; done

instalar() {
  if [ ! -d "$BS/.git" ]; then
    git init -q "$BS"
    git -C "$BS" remote add origin https://github.com/anomalyco/bloodshot.git
  fi
  git -C "$BS" fetch -q --depth 1 origin "$VERSAO"
  git -C "$BS" checkout -q "$VERSAO"
  if [ ! -f "$WGPU/include/webgpu/webgpu.h" ]; then
    mkdir -p "$WGPU"
    curl -fsSL -o "$BS/wgpu.zip" https://github.com/gfx-rs/wgpu-native/releases/download/v29.0.1.1/wgpu-linux-x86_64-release.zip
    unzip -qo "$BS/wgpu.zip" -d "$WGPU"
  fi
  (cd "$BS" && ./scripts/bloodshot setup)
  echo "Bloodshot pronto em .bloodshot/"
}

compilar() {
  [ -d "$BS/.toolchain" ] || falta "instalar: rode scripts/bloodshot.sh instalar"
  [ -f "filmes3d/$1.blood" ] || falta "o filme filmes3d/$1.blood"
  mkdir -p "$BS/target/skateboardingapp"
  cp filmes3d/*.png "$BS/target/skateboardingapp/"
  cp "filmes3d/$1.blood" "$BS/src/examples/flagship/$1.blood"
  echo "Compilando $1... leva de 2 a 3 minutos e não mostra nada até acabar. Não está travado."
  (cd "$BS" && ./scripts/bloodshot build "$1")
  echo "Compilado em ${SECONDS}s."
}

# O Bloodshot revela como filme de cinema, com cores mais suaves; aqui voltam ao amarelo da marca.
COR="eq=saturation=1.7:brightness=0.02"
TAM="${TAMANHO:-720x1280}"

case "${1:-}" in
  instalar) instalar ;;
  quadro)
    f="${2:-shape}"; compilar "$f"; mkdir -p teste
    echo "Desenhando o quadro..."; SECONDS=0
    (cd "$BS" && BLOODSHOT_GPU_INFO=1 "./target/$f" --size "$TAM" --scale 1 --still target/quadro.png --at "${3:-3200}ms")
    ffmpeg -v error -y -i "$BS/target/quadro.png" -vf "$COR" "teste/$f.png"
    echo "Pronto em ${SECONDS}s: teste/$f.png" ;;
  gravar)
    f="${2:-shape}"; compilar "$f"; mkdir -p video web/videos web/imagens/capas
    echo "Gravando o filme. O andamento aparece abaixo, quadro a quadro."
    (cd "$BS" && "./target/$f" --render target/bruto.mp4 --size "$TAM" --scale 1 --fps "${QPS:-30}" --crf 10)
    scripts/finalizar-3d.sh "$BS/target/bruto.mp4" "$f-3d" ;;
  *) sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;;
esac
