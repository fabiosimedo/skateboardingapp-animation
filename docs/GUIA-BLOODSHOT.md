# Filmes 3D com o Bloodshot

Escrito em 1º de janeiro de 2027 e testado em Ubuntu 24.04 (x86-64), sem placa de vídeo. O [Bloodshot](https://github.com/anomalyco/bloodshot) está na versão 0.1.0 e muda rápido; por isso o script usa uma versão fixa.

## Como ele se encaixa aqui

- O **site** continua com o Blood e o navegador: `src/` e `web/`.
- O **Bloodshot** produz vídeos 3D. Os roteiros ficam em `filmes3d/`, e só o MP4 pronto entra em `web/videos/` e no menu.
- O código do Bloodshot vai para `.bloodshot/`, fora do git. Apagar essa pasta desinstala tudo, menos a wgpu (`~/.local/opt/wgpu-29`).
- `filmes3d/package.blood` existe só para o `blood test` do site ignorar os filmes. Não apague.

## Instalar

```sh
sudo apt update
sudo apt install clang-19 lld-19 git curl unzip pkg-config ffmpeg glslc \
  libavcodec-dev libavformat-dev libavutil-dev libavfilter-dev libswscale-dev libswresample-dev libavdevice-dev \
  mesa-vulkan-drivers libvulkan-dev libwayland-dev libxcb1-dev libxkbcommon-dev \
  libfontconfig-dev libfreetype-dev libharfbuzz-dev libfribidi-dev libicu-dev \
  libglu1-mesa-dev libcairo2-dev libpng-dev zlib1g-dev \
  fonts-noto-core fonts-dejavu-core fonts-liberation
scripts/bloodshot.sh instalar
```

O Clang 18, padrão do Ubuntu 24.04, **não serve** (falta `#embed`). O 19 é instalado ao lado dele, sem substituí-lo. A instalação ocupa cerca de 330 MB em `.bloodshot/`, e as compilações aumentam isso.

## Usar

```sh
scripts/bloodshot.sh quadro shape 6500    # um quadro, em teste/shape.png
scripts/bloodshot.sh gravar shape         # o filme inteiro, com som, capa e versão do site
```

Comece sempre pelo `quadro`, para saber quanto demora cada um. O filme tem 450. No processador do teste, com 6 amostras, cada um levou 7,5 segundos: cerca de uma hora no total.

A primeira compilação leva de 2 a 3 minutos sem mostrar nada na tela. Não está travada.

| Variável | Padrão | Para quê |
|---|---|---|
| `TAMANHO` | `720x1280` | Tamanho do render; o MP4 final sai em 1080 x 1920 |
| `AMOSTRAS` | `10` | Mais amostras, menos ruído e mais demora; `6` já basta para este filme |
| `QPS` | `30` | Quadros por segundo |
| `MOTOR` | `auto` | `auto` tenta a placa de vídeo e depois o processador; `cpu` força o processador |

Exemplo rápido: `TAMANHO=360x640 AMOSTRAS=6 scripts/bloodshot.sh gravar shape`. Ele substitui o vídeo atual do site.

O comando `quadro` mostra, nas linhas `trace:` e `compute:`, se a placa de vídeo foi usada.

## Mudar o filme

Tudo está em `filmes3d/shape.blood`: medidas do shape, giro (`pose`), câmera, luzes e cores (`cena`) e som (`som`). A arte de baixo é `filmes3d/shape.png`, e a madeira de cima, `filmes3d/madeira.png`. Para refazer as duas:

```sh
python3 ferramentas/textura_shape.py imagens filmes3d/shape.png
python3 ferramentas/textura_madeira.py filmes3d/madeira.png
```

## Novo filme no menu

1. Crie `filmes3d/NOME.blood` com `namespace bloodshot.NOME` (use `shape.blood` de modelo).
2. Rode `scripts/bloodshot.sh gravar NOME`. Ele cria `NOME-3d.mp4` e a capa.
3. Acrescente em `web/js/animacoes.js` um item com `id: 'NOME-3d'` e `arquivo: './video.js'`.
