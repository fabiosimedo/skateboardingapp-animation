// Lista do menu. Para incluir uma animação: crie web/js/NOME.js com `carregar()` e acrescente um item aqui.
// O `id` vira o endereço (#id) e o nome da capa em web/imagens/capas/ID.webp.
// `capa` é o instante, em segundos, usado por scripts/video.py para gerar a capa.
// Para um vídeo pronto, use `arquivo: './video.js'` e ponha o arquivo em web/videos/ID.mp4.
export const ANIMACOES = [
  {
    id: 'bora-pro-role', titulo: 'Bora pro rolê?', arquivo: './filme.js', capa: 6.3,
    descricao: 'O Bot, de bucket, e o ET, de boné, conversam na pista de skate e saem juntos para andar.',
  },
  {
    id: 'colagem', titulo: 'Colagem', arquivo: './colagem.js', capa: 0,
    descricao: 'Seis quadrados com o boné, os buckets, o ET, o Bot e o Desafio de primeira trocam de lugar ao acaso.',
  },
  {
    id: 'shape-3d', titulo: 'Shape 3D', arquivo: './video.js', capa: 14,
    descricao: 'O shape da skateboardingapp dá uma volta lenta em 3D num estúdio amarelo: a logo, a madeira clara da parte de cima e a logo de novo.',
  },
  {
    id: 'ollie', titulo: 'Ollie ao pôr do sol', arquivo: './ollie.js', capa: 2.6,
    descricao: 'O Bot manda um ollie em câmera lenta numa rua escura, com o sol se pondo atrás da montanha.',
  },
]
