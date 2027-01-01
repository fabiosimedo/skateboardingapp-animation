# Usar um repositório pronto ou fazer do zero?

Pesquisa de 1º de janeiro de 2027. Li os READMEs e parte do código; só compilei o que este projeto usa.

## Recomendação

**Escrever as cenas aqui, sobre os pacotes oficiais `ui`, `ui.web` e `motion`.** Eles já resolvem desenho, molas, curvas e navegador. Falta só a animação em si, que costuma caber em um arquivo de 20 a 40 linhas.

Nenhum repositório da comunidade compensa como base hoje: a linguagem muda a cada poucos dias, e vários estão presos a versões anteriores. Valem como fonte de ideias e de trechos.

## O que existe

| Repositório | Para que serve | Blood | Uso aqui |
|---|---|---|---|
| [`motion`](https://github.com/anomalyco/blood/tree/dev/pkg/motion) (oficial) | Molas, curvas de aceleração, contadores | 0.0.30 | **Em uso** |
| [`ui` e `ui.web`](https://github.com/anomalyco/blood/tree/dev/pkg/ui) (oficial) | Desenho, botões e transições no navegador | 0.0.30 | **Em uso** |
| [`timeline`](https://github.com/anomalyco/blood/tree/dev/pkg/timeline) (oficial) | Sequências e intervalos com tempo exato | 0.0.30 | Adicionar quando houver cenas em etapas |
| [blood-spring](https://github.com/reality-tunnel/blood-spring) | Gera um HTML só com CSS, sem JavaScript, com molas | 0.0.30 | Melhor alternativa para efeitos em texto e cartões |
| [blood-web](https://github.com/anomalyco/blood-web) (oficial) | Sites em HTML com molas e partes interativas | 0.0.30 | Se a página virar um site com conteúdo; é experimental |
| [BloodMagic](https://github.com/voidfab/bloodmagic) | 501 bibliotecas visuais, mapas e 3D em WebGPU | 0.0.26 | Referência para efeitos avançados; repositório de cerca de 540 MB |
| [bloodcn](https://github.com/dazacode/bloodcn) | Componentes de interface no estilo shadcn | 0.0.23 | Referência para botões e painéis |
| [MotionBlood](https://github.com/sabine33/MotionBlood) | Gera vídeos MP4 a partir de YAML | 0.0.25+ | Não serve: produz vídeo, não página |
| [Bloodshot](https://github.com/anomalyco/bloodshot) (oficial) | Estúdio de filmes em código, com 3D e som | 0.0.30 | Não serve: produz vídeo, não página |

## Quando rever a decisão

- **Efeitos só em HTML e CSS:** blood-spring.
- **Site com páginas, textos e links:** blood-web.
- **3D, partículas aos milhares ou shaders próprios:** partir de um exemplo do BloodMagic. A área de desenho daqui aceita 256 traços por cena.
