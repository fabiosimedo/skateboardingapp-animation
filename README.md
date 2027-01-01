# animation-test

Animações verticais (1080 x 1920) da skateboardingapp, com um menu para escolher entre elas. Os movimentos são escritos em [Blood](https://github.com/anomalyco/blood) e compilados para WebAssembly; a página está pronta para o GitHub Pages.

- **Instalar o Blood e começar do zero:** [docs/GUIA-BLOOD.md](docs/GUIA-BLOOD.md)
- **Filmes 3D com o Bloodshot:** [docs/GUIA-BLOODSHOT.md](docs/GUIA-BLOODSHOT.md)
- **Repositórios de animação avaliados:** [docs/PESQUISA-ANIMACOES.md](docs/PESQUISA-ANIMACOES.md)

## Rodar

```sh
scripts/build.sh    # compila para web/surface.wasm
scripts/serve.sh    # abre em http://localhost:8080
blood test          # testes
```

| Animação | Endereço |
|---|---|
| Bora pro rolê? (mini filme com o Bot e o ET) | `/#bora-pro-role` (é também a que abre em `/`) |
| Colagem (grid 2 x 3 que troca de lugar ao acaso, em loop) | `/#colagem` |
| Shape 3D (vídeo com som, feito no Bloodshot) | `/#shape-3d` |
| Cenas de teste originais, fora do menu | `/cenas.html` |

## Incluir uma animação no menu

1. Crie `web/js/NOME.js` com uma função `carregar()` que devolve `{ duracao, falas: [], desenhar(ctx, t) }`. Use `colagem.js` de modelo; `laco: true` faz repetir.
2. Ponha os movimentos em `src/NOME.blood` e libere as funções exportadas em `package.blood`, na lista `symbols`.
3. Acrescente um item em `web/js/animacoes.js`.
4. Rode `scripts/build.sh` e `scripts/video.py ID --capa`, que gera a capa do menu.

## Mudar as animações

| Quero mudar | Arquivo | Depois |
|---|---|---|
| Textos e tempos das falas | `src/filme_roteiro.blood` | `scripts/build.sh` |
| Movimentos e momentos da história | `src/filme.blood` | `scripts/build.sh` |
| Cores, cenário, balões, tamanho dos chapéus | `web/js/filme.js` | recarregar a página |
| Ritmo e sorteio da colagem | `src/colagem.blood` | `scripts/build.sh` |
| Ordem inicial e aparência da colagem | `web/js/colagem.js` | recarregar a página |
| Imagens dos personagens e acessórios | `imagens/` | `python3 ferramentas/preparar.py imagens web/imagens` |

Para ver um instante parado, abra `http://localhost:8080/?t=15`.

## Gravar o vídeo para Reels e TikTok

```sh
pip install playwright && playwright install chromium   # só na primeira vez; precisa também do ffmpeg
scripts/video.py bora-pro-role                          # cria video/bora-pro-role.mp4
scripts/video.py colagem                                # cria video/colagem.mp4
```

O vídeo sai com a faixa de áudio muda: escolha a música no aplicativo ao postar.

## Onde fica cada coisa

| Caminho | O que é |
|---|---|
| `src/filme*.blood` | O filme: roteiro e movimentos |
| `src/colagem.blood`, `web/js/colagem.js` | A colagem: movimento e desenho |
| `web/js/filme.js` | Desenho do filme |
| `web/js/animacoes.js`, `web/js/pagina.js` | Lista do menu e controles da página |
| `filmes3d/`, `scripts/bloodshot.sh` | Filmes 3D; os prontos ficam em `web/videos/` |
| `web/js/motor.js` | Base usada por todas as animações |
| `imagens/` | Originais; `web/imagens/` tem as versões recortadas que o site usa |
| `src/cena_*.blood` | Uma animação por arquivo |
| `src/app.blood` | Estado, botões e lista de cenas |
| `src/frame.blood` | Ponte com o navegador; raramente muda |
| `web/index.html`, `web/cenas.html` | A página com o menu e a das cenas de teste |
| `web/js/` (demais) | Arquivos do Blood 0.0.30 que desenham na tela (MIT) |
| `.github/workflows/pages.yml` | Compila e publica a cada push na `main` |

## Criar uma cena de teste

1. Copie `src/cena_orbitas.blood` para `src/cena_nova.blood` e renomeie a função para `cena_nova`.
2. Em `src/app.blood`, inclua `Nova` em `Cena`, `CENAS` (e no tamanho `[Cena; 3]`), `nome` e `pintar`.
3. Rode `scripts/build.sh` e recarregue a página.

A função recebe a área de desenho, a largura, a altura e o tempo `t` em segundos. Calcule tudo a partir de `t`: assim pausa e câmera lenta funcionam sem código extra.

Cada cena desenha no máximo 256 traços. O que passar disso não aparece.

## Publicar

1. Crie um repositório vazio no GitHub. No plano gratuito, ele precisa ser público.
2. Nesta pasta:
   ```sh
   git init -b main
   git add .
   git commit -m "Primeira versão"
   git remote add origin https://github.com/SEU-USUARIO/animation-test.git
   ```
3. No GitHub, em **Settings → Pages → Source**, escolha **GitHub Actions**.
4. Envie com `git push -u origin main`.

O endereço será `https://SEU-USUARIO.github.io/animation-test/`.
# skateboardingapp-animation
# skateboardingapp-animation
