// Desenha a colagem. O sorteio e o movimento dos quadrados vêm do Blood (src/colagem.blood).
import { W, H, AMARELO, PRETO, BRANCO, pega, imagem, blood, reticula } from './motor.js'
import { personagem } from './filme.js'

const LADO = 464, CANTO = 30

// Uma imagem por casa, na ordem da arrumação inicial: esquerda e direita, de cima para baixo.
const PARADO = { x: 0, y: 0, giro: 0, escala: 1, agachar: 0, cabeca: 0, cabecaY: 0, ombroE: 0, cotoveloE: 0, maoE: 0, ombroD: 0, cotoveloD: 0, maoD: 0, piscar: 0, falar: 0 }

export async function carregar() {
  const [{ e, chama, lista }, bonecos, bone, desafio, frente, angulo] = await Promise.all([
    blood(), pega('imagens/personagens.json').then(r => r.json()),
    imagem('colagem/bone'), imagem('colagem/desafio'), imagem('colagem/bucket-frente'), imagem('colagem/bucket-angulo'),
  ])
  const foto = im => ctx => ctx.drawImage(im, -LADO / 2, -LADO / 2, LADO, LADO)
  const boneco = (nome, y, escala, fase) => (ctx, t) => {
    ctx.fillStyle = BRANCO; ctx.fillRect(-LADO / 2, -LADO / 2, LADO, LADO)
    const r = (t + fase) % 3, pisca = r < 0.16 ? Math.sin(r / 0.16 * Math.PI) : 0
    personagem(ctx, nome, { ...PARADO, y, escala, piscar: pisca }, bonecos[nome])
  }
  const quadros = [
    foto(bone), boneco('et', 205, 1.28, 0.6),
    boneco('bot', 196, 1.52, 2.1), foto(frente),
    foto(angulo), foto(desafio),
  ]
  const saida = lista(30)
  let semente = 1
  return {
    duracao: chama(() => e.colagem_duracao()), laco: true, falas: [],
    // Cada volta pode ter outro sorteio; começo e fim são iguais, então a emenda não aparece.
    sortear(n) { semente = n },
    desenhar(ctx, t) {
      chama(() => e.colagem_quadro(t, semente, saida.ptr, saida.n))
      const v = saida.ler().slice()
      ctx.setTransform(ctx.canvas.width / W, 0, 0, ctx.canvas.height / H, 0, 0)
      ctx.fillStyle = AMARELO; ctx.fillRect(0, 0, W, H)
      reticula(ctx); reticula(ctx, true)
      const ordem = quadros.map((_, i) => i).sort((a, b) => v[a * 5 + 4] - v[b * 5 + 4] || a - b)
      for (const i of ordem) {
        const [x, y, escala, giro, voo] = v.subarray(i * 5, i * 5 + 5)
        ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.scale(escala, escala)
        const forma = () => { ctx.beginPath(); ctx.roundRect(-LADO / 2, -LADO / 2, LADO, LADO, CANTO) }
        // A sombra de quadrinho cresce quando a imagem levanta.
        const s = 8 + voo * 14
        ctx.fillStyle = PRETO; ctx.save(); ctx.translate(s, s); forma(); ctx.fill(); ctx.restore()
        ctx.save(); forma(); ctx.clip(); quadros[i](ctx, t); ctx.restore()
        forma(); ctx.strokeStyle = PRETO; ctx.lineWidth = 8; ctx.stroke()
        ctx.restore()
      }
    },
  }
}
