# skateboardingapp-animation

<picture>
  <source media="(max-width: 600px)" srcset="docs/img/topo-celular.webp">
  <img src="docs/img/topo.webp" width="100%" alt="O Bot faz um hard flip ao lado do ET. Ao lado, os números que o Blood calcula a cada instante: altura, joelhos dobrados, giro do shape e altura do bucket.">
</picture>


Animações verticais (1080 x 1920) da skateboardingapp, com um menu para escolher entre elas. Os movimentos são escritos em [Blood](https://github.com/anomalyco/blood). Para cada instante, o código responde onde cada peça está, e o navegador desenha a tela com essa resposta.

**[Abrir o site](https://fabiosimedo.github.io/skateboardingapp-animation/)**

| Animação | Como é feita | Endereço |
|---|---|---|
| Bora pro rolê? | Ao vivo, no navegador | [#bora-pro-role](https://fabiosimedo.github.io/skateboardingapp-animation/#bora-pro-role) |
| Colagem | Ao vivo, no navegador, em loop | [#colagem](https://fabiosimedo.github.io/skateboardingapp-animation/#colagem) |
| Shape 3D | Vídeo com som, gravado no Bloodshot | [#shape-3d](https://fabiosimedo.github.io/skateboardingapp-animation/#shape-3d) |
| Ollie ao pôr do sol | Ao vivo, no navegador, com som, em loop | [#ollie](https://fabiosimedo.github.io/skateboardingapp-animation/#ollie) |

**Nesta página:** [Começar](#começar) · [Como funciona](#como-funciona) · [Onde está cada coisa](#onde-está-cada-coisa) · [Blood em seis trechos](#blood-em-seis-trechos) · [Mudar algo](#quero-mudar-algo-onde-mexo) · [Nova animação](#incluir-uma-animação-no-menu) · [Gravar vídeos](#gravar-os-vídeos-para-reels-e-tiktok) · [Publicar](#publicar) · [Glossário](#palavras-que-aparecem-muito)

## Começar

Instale o Blood 0.0.30 seguindo o [guia de instalação](docs/GUIA-BLOOD.md). Depois, nesta pasta:

```sh
scripts/build.sh    # compila o Blood para web/surface.wasm
scripts/serve.sh    # abre em http://localhost:8080
blood test          # roda os testes
```

## Como funciona

### Quatro lugares participam

<picture>
  <source media="(max-width: 600px)" srcset="docs/img/lugares-celular.png">
  <img src="docs/img/lugares.png" width="100%" alt="Claude, na nuvem: máquina temporária onde o código é escrito e testado. Seu computador: guarda o projeto, testa o site e pode gravar os vídeos 3D. GitHub: guarda o histórico, compila e publica. Visitante: abre o endereço e vê a animação, sem instalar nada.">
</picture>


Nas figuras abaixo, a cor de cada passo mostra onde ele acontece.

### Animação ao vivo: Bora pro rolê? e Colagem

<picture>
  <source media="(max-width: 600px)" srcset="docs/img/fluxo-ao-vivo-celular.png">
  <img src="docs/img/fluxo-ao-vivo.png" width="100%" alt="1. Escrever o movimento em src/filme.blood. 2. Compilar com scripts/build.sh. 3. Testar com scripts/serve.sh. 4. No aparelho do visitante, o navegador pede os números ao Blood e desenha com web/js/filme.js.">
</picture>


### Vídeo 3D: Shape 3D

<picture>
  <source media="(max-width: 600px)" srcset="docs/img/fluxo-video-3d-celular.png">
  <img src="docs/img/fluxo-video-3d.png" width="100%" alt="1. Escrever a cena em filmes3d/shape.blood. 2. Gravar os 450 quadros com scripts/bloodshot.sh. 3. Finalizar com scripts/finalizar-3d.sh. 4. O visitante assiste ao vídeo pronto de web/videos.">
</picture>


### Publicação: colocar no ar

<picture>
  <source media="(max-width: 600px)" srcset="docs/img/fluxo-publicacao-celular.png">
  <img src="docs/img/fluxo-publicacao.png" width="100%" alt="1. Enviar a branch com git push. 2. Aceitar o PR no GitHub. 3. O GitHub testa, compila e publica a pasta web. 4. O visitante abre o endereço e vê o menu.">
</picture>


### Por que o vídeo 3D demora e a animação ao vivo não

Na animação ao vivo, cada quadro é um desenho simples, feito na hora por quem assiste. No Shape 3D, cada quadro é uma imagem realista: o programa segue milhões de raios de luz para formar o brilho do verniz e as sombras. São 450 quadros em 15 segundos. Esse cálculo é feito uma vez só, e quem visita recebe o vídeo pronto.

<picture>
  <source media="(max-width: 600px)" srcset="docs/img/tempo-3d-celular.png">
  <img src="docs/img/tempo-3d.png" width="100%" alt="Tempo para gravar o Shape 3D: 51 minutos na nuvem, sem placa de vídeo; 20 minutos, estimados, em um notebook com Radeon Vega 8.">
</picture>


Com 6 amostras de luz por ponto. O tempo do notebook foi calculado a partir da medição de 30 quadros.

## Onde está cada coisa

**Os códigos mais importantes.** Comece por eles:

| Arquivo | O que faz |
|---|---|
| [`src/filme_roteiro.blood`](src/filme_roteiro.blood) | O que cada personagem diz e em que segundo. É o mais fácil para começar |
| [`src/filme.blood`](src/filme.blood) | Todos os movimentos do mini filme: salto, braços, nave, câmera |
| [`src/colagem.blood`](src/colagem.blood) | O sorteio das trocas e o caminho de cada quadrado |
| [`src/ollie.blood`](src/ollie.blood) | O ollie do Bot, com os tempos e ângulos medidos em um vídeo real |
| [`filmes3d/shape.blood`](filmes3d/shape.blood) | A cena 3D do shape, com luzes, câmera e som |
| [`web/js/filme.js`](web/js/filme.js) | Recebe os números do Blood e desenha os personagens e o cenário |
| [`web/js/animacoes.js`](web/js/animacoes.js) | A lista do menu. Cada animação é um item |

<details>
<summary><b>Ver o resto da pasta</b></summary>

| Caminho | O que é |
|---|---|
| `web/` | O site em si. Só esta pasta vai ao ar |
| `web/index.html`, `web/js/pagina.js` | A página, o menu e os controles |
| `web/js/motor.js`, `colagem.js`, `ollie.js`, `video.js` | A base comum, os desenhos da colagem e do ollie e o tocador de vídeos |
| `web/audio/` | O som do ollie, montado por `ferramentas/som_ollie.py` |
| `audio/` | A gravação real do skate usada no ollie, só com o trecho da manobra |
| `web/surface.wasm` | O Blood já compilado. É gerado, então não se edita nem vai para o git |
| `web/js/` (demais) | Arquivos do Blood 0.0.30 que desenham as cenas de teste (MIT) |
| `imagens/` | As imagens originais. As recortadas ficam em `web/imagens/` |
| `video/` | Os MP4 para postar. Ficam só no computador, fora do git |
| `filmes3d/` | Roteiros e texturas dos filmes 3D. Os vídeos prontos ficam em `web/videos/` |
| `scripts/` | Os comandos: compilar, abrir o site, gravar vídeos |
| `ferramentas/` | Recorte das imagens, texturas do shape e figuras deste README |
| `docs/` | Guias e a pesquisa de repositórios |
| `.bloodshot/` | O programa que grava em 3D. Fica fora do git |
| `.github/workflows/pages.yml` | Testa, compila e publica a cada mudança na `main` |
| `src/app.blood`, `src/frame.blood`, `src/cena_*.blood` | As cenas de teste do começo do projeto, em `/cenas.html` |

</details>

## Blood em seis trechos

Blood é uma linguagem compilada: você escreve o texto, e um programa o transforma em algo que o computador executa rápido. Ela está em pré-alfa e muda com frequência. Os trechos abaixo são deste projeto.

### 1. Valores fixos

`const` dá nome a um valor que não muda. `f32` quer dizer "número com casas decimais". Troque `14.2` e o salto acontece em outro momento.

```rust
// segundo em que o Bot salta
priv const OLLIE: f32 = 14.2

// quanto tempo fica no ar
priv const OLLIE_AR: f32 = 1.70
```

### 2. Tipos com nome

`enum` é uma lista fechada de opções, e `struct` é uma ficha com campos. Uma fala só pode ser do Bot ou do ET; se você escrever outro nome, o Blood recusa antes de rodar.

```rust
pub enum Quem { Bot, Et }

pub struct Fala { quem: Quem, inicio: f32, fim: f32 }
```

### 3. Escolher com `match`

`match` olha um valor e devolve a resposta certa para ele. O `_` significa "qualquer outro", e o `\n` no texto quebra a linha do balão.

```rust
match i {
    2 => "Boné novo, ET?"
    4 => "Não sai da cabeça\ncomo esse hard flip!"
    5 => "Saiu, sim."
    _ => "Bora pro rolê?"
}
```

### 4. Funções

`fn` recebe valores e devolve um resultado. Esta vai de 0 a 1 entre os instantes `a` e `b`, começando e terminando devagar. A última linha já é a resposta, sem `return`. Quase todo movimento do filme usa esta função.

```rust
fn faixa(t: f32, a: f32, b: f32) -> f32 {
    let u = if t <= a { 0.0 } else if t >= b { 1.0 } else { (t - a) / (b - a) }
    u * u * (3.0 - 2.0 * u)
}
```

### 5. A porta para o navegador

`@export` deixa o JavaScript chamar a função. Ela recebe o instante `t` e preenche uma lista de 64 números. `mut` avisa que a função vai alterar essa lista.

```rust
@export("filme_quadro")
pub fn filme_quadro(t: f32, mut out: [f32]) -> u32 {
    if out.len() < QUADRO_N { return 0u32 }
    quadro(t, mut out)
    QUADRO_N.to_u32()
}
```

### 6. Testes junto do código

`test` descreve algo que precisa ser verdade, e `assert` confere. Este garante que o bucket saiu e voltou para a cabeça.

```rust
test "o bucket volta para a cabeça depois do ollie" {
    assert bot(OLLIE + 0.7).chapeu_y < -40.0
    let depois = bot(19.0)
    assert abs32(depois.chapeu_y) < 0.5
    assert depois.chapeu_giro == 0.0
}
```

## Quero mudar algo. Onde mexo?

| O que mudar | Arquivo | Depois |
|---|---|---|
| Uma fala ou o tempo dela | `src/filme_roteiro.blood` | `scripts/build.sh` e recarregar a página |
| Um movimento do Bot ou do ET | `src/filme.blood` | `scripts/build.sh` e recarregar a página |
| Ritmo e sorteio da colagem | `src/colagem.blood` | `scripts/build.sh` e recarregar a página |
| Movimento ou tempo do ollie | `src/ollie.blood` | `python3 ferramentas/som_ollie.py`, `scripts/build.sh` e recarregar a página |
| Rua, sol, montanha e luzes do ollie | `web/js/ollie.js` | Recarregar a página |
| Som das rodas e das batidas | `ferramentas/som_ollie.py` | `python3 ferramentas/som_ollie.py` e recarregar a página |
| Cores, cenário, balões, tamanho dos chapéus | `web/js/filme.js` | Recarregar a página |
| Ordem inicial e aparência da colagem | `web/js/colagem.js` | Recarregar a página |
| Nome ou ordem no menu | `web/js/animacoes.js` | Recarregar a página |
| Giro, luz ou madeira do shape | `filmes3d/shape.blood` | `scripts/bloodshot.sh gravar shape` |
| Imagens dos personagens e acessórios | `imagens/` | `python3 ferramentas/preparar.py imagens web/imagens` |
| Figuras deste README | `ferramentas/imagens_readme.py` | `python3 ferramentas/imagens_readme.py` |

Para ver um instante parado, abra `http://localhost:8080/?t=15`. Se a página parecer antiga, recarregue com `Ctrl+Shift+R`.

## Incluir uma animação no menu

1. Crie `web/js/NOME.js` com uma função `carregar()` que devolve `{ duracao, falas: [], desenhar(ctx, t) }`. Use `colagem.js` de modelo; `laco: true` faz repetir.
2. Ponha os movimentos em `src/NOME.blood` e libere as funções exportadas em `package.blood`, na lista `symbols`.
3. Acrescente um item em `web/js/animacoes.js`.
4. Para ter som, ponha o arquivo em `web/audio/ID.mp3`, e o vídeo gravado sai com ele. `ollie.js` mostra como tocar na página.
5. Rode `scripts/build.sh` e `scripts/video.py ID --capa`, que gera a capa do menu.

Para um filme 3D, siga o [guia do Bloodshot](docs/GUIA-BLOODSHOT.md).

## Gravar os vídeos para Reels e TikTok

```sh
pip install playwright && playwright install chromium   # só na primeira vez; precisa também do ffmpeg
scripts/video.py bora-pro-role                          # cria video/bora-pro-role.mp4
scripts/video.py colagem                                # cria video/colagem.mp4
scripts/video.py ollie                                  # cria video/ollie.mp4, com som
scripts/bloodshot.sh gravar shape                       # cria video/shape-3d.mp4, com som
```

Os dois primeiros saem com a faixa de áudio muda: escolha a música no aplicativo ao postar. O último comando precisa da [instalação do Bloodshot](docs/GUIA-BLOODSHOT.md).

## Publicar

Uma vez só: no GitHub, em **Settings → Pages → Source**, escolha **GitHub Actions**. Com a opção "Deploy from a branch", o endereço mostra este README em vez das animações.

Para cada mudança:

```sh
git switch -c minha-mudanca
git add .
git commit -m "Descreva a mudança"
git push -u origin minha-mudanca
```

Abra o PR no GitHub e aceite. O site atualiza sozinho quando a execução em **Actions** ficar verde.

## Palavras que aparecem muito

| Palavra | O que quer dizer |
|---|---|
| Compilar | Transformar o texto do código em algo que a máquina executa |
| WebAssembly (`.wasm`) | O formato compilado que os navegadores sabem rodar |
| Renderizar | Calcular e desenhar as imagens de um vídeo |
| Quadro | Cada imagem parada. Trinta por segundo dão a sensação de movimento |
| Branch e PR | Uma cópia de trabalho do código e o pedido para juntá-la à versão principal |
| Bloodshot | Programa de filmes 3D, também escrito em Blood |

## Mais documentação

- [Instalar o Blood e começar do zero](docs/GUIA-BLOOD.md)
- [Filmes 3D com o Bloodshot](docs/GUIA-BLOODSHOT.md)
- [Repositórios de animação avaliados](docs/PESQUISA-ANIMACOES.md)

<details>
<summary><b>Criar uma cena de teste (em <code>/cenas.html</code>)</b></summary>

1. Copie `src/cena_orbitas.blood` para `src/cena_nova.blood` e renomeie a função para `cena_nova`.
2. Em `src/app.blood`, inclua `Nova` em `Cena`, `CENAS` (e no tamanho `[Cena; 3]`), `nome` e `pintar`.
3. Rode `scripts/build.sh` e recarregue a página.

A função recebe a área de desenho, a largura, a altura e o tempo `t` em segundos. Calcule tudo a partir de `t`: assim pausa e câmera lenta funcionam sem código extra. Cada cena desenha no máximo 256 traços; o que passar disso não aparece.

</details>
