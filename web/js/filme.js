// Desenha o filme. Os movimentos vêm prontos do Blood (src/filme.blood); aqui só há desenho.
import { W, H, AMARELO, AMARELO_ESCURO, PRETO, BRANCO, CREME, FONTE, pega, imagem, blood, reticula } from './motor.js'

const CHAO = 1480

// A ordem é a mesma das listas em src/filme.blood.
const ATOR = ['x', 'y', 'giro', 'escala', 'agachar', 'cabeca', 'cabecaY', 'ombroE', 'cotoveloE', 'maoE',
  'ombroD', 'cotoveloD', 'maoD', 'piscar', 'falar', 'chapeuX', 'chapeuY', 'chapeuGiro']
const CENA = ['skX', 'skY', 'skGiro', 'skFlip', 'skRoda', 'sk2X', 'sk2Y', 'sk2Giro', 'sk2Flip', 'sk2Roda',
  'naveX', 'naveY', 'feixe', 'zoom', 'tremor', 'pista', 'po1X', 'po1', 'po2X', 'po2', 'veloz',
  'cortina', 'shape', 'shapeGiro', 'bone', 'bucket', 'marca', 'chamada']

// Encaixe de cada chapéu, nas unidades do desenho original: centro, largura e inclinação.
export const CHAPEU = {
  bot: { img: 'bucket', x: 133.5, y: 15, larg: 88, giro: -0.03 },
  et: { img: 'bone', x: 117, y: 8, larg: 148, giro: 0.2 },
}
// Quanto cada um dobra o joelho.
const PERNA = { bot: 1, et: 0.9 }

const rad = Math.PI / 180

export async function carregar() {
  const [{ e, chama, lista }, bonecos, bone, bucket, shape, marca] = await Promise.all([
    blood(), pega('imagens/personagens.json').then(r => r.json()),
    imagem('bone'), imagem('bucket'), imagem('shape'), imagem('marca'),
    document.fonts.load(`700 60px ${FONTE}`, 'ãéç'),
  ])
  const N = 64, { ptr, ler: f32 } = lista(N), { ptr: txt } = lista(128)
  const falas = []
  for (let i = 0; chama(() => e.filme_fala(i, 0, ptr, N)); i++) {
    const [quem, inicio, fim] = f32(4)
    const n = chama(() => e.filme_texto(i, txt, 512)) >>> 0
    falas.push({ quem: quem ? 'et' : 'bot', inicio, fim, texto: new TextDecoder().decode(new Uint8Array(e.memory.buffer, txt, n)) })
  }
  const nomear = (nomes, v, o) => Object.fromEntries(nomes.map((n, i) => [n, v[o + i]]))
  return {
    duracao: chama(() => e.filme_duracao()), falas,
    desenhar(ctx, t) {
      chama(() => e.filme_quadro(t, ptr, N))
      const v = f32(N).slice()
      const q = { t, bot: nomear(ATOR, v, 0), et: nomear(ATOR, v, 18), c: nomear(CENA, v, 36) }
      q.baloes = falas.map((f, i) => { chama(() => e.filme_fala(i, t, ptr, N)); return { ...f, k: f32(4)[3] } }).filter(f => f.k > 0.01)
      pintar(ctx, q, bonecos, { bone, bucket, shape, marca })
    },
  }
}

// ---------- personagens ----------

function girar(p, c, a) {
  const s = Math.sin(a), k = Math.cos(a), x = p[0] - c[0], y = p[1] - c[1]
  p[0] = c[0] + x * k - y * s; p[1] = c[1] + x * s + y * k
}

// Dobra cada ponto pelas articulações, da ponta para o tronco. O peso faz a curva ser contínua.
function caminho(ctx, aneis, pivos, angulos) {
  ctx.beginPath()
  const p = [0, 0]
  for (const r of aneis) {
    for (let i = 0; i < r.length; i += 5) {
      p[0] = r[i]; p[1] = r[i + 1]
      for (let j = angulos.length - 1; j >= 0; j--) if (r[i + 2 + j]) girar(p, pivos[j], angulos[j] * r[i + 2 + j])
      i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])
    }
    ctx.closePath()
  }
}

export function peca(ctx, parte, angulos = []) {
  if (parte.fundo) { caminho(ctx, parte.fundo, parte.pivo, angulos); ctx.fillStyle = BRANCO; ctx.fill() }
  caminho(ctx, parte.tinta, parte.pivo, angulos)
  ctx.fillStyle = ctx.strokeStyle = PRETO; ctx.lineWidth = 0.7; ctx.lineJoin = 'round'
  ctx.fill('evenodd'); ctx.stroke()
}

// Sem `imgs`, desenha o personagem sem chapéu.
export function personagem(ctx, nome, a, boneco, imgs) {
  if (a.escala < 0.01) return
  const P = boneco.partes, pe = P.pernaE.pivo
  const th = Math.min(1.15, Math.max(0, a.agachar)) * 62 * rad * PERNA[nome]
  // Cada perna abre no quadril e fecha no joelho; o pé continua reto.
  const perna = nome === 'bot' ? [th, -th, 0] : [th, -2 * th, th]
  const ponta = [...pe[2]]
  for (let j = 2; j >= 0; j--) girar(ponta, pe[j], perna[j])
  const baixa = pe[2][1] - ponta[1]
  const sola = nome === 'bot' ? 259.5 : 319, meio = nome === 'bot' ? 133.5 : 121.7
  ctx.save()
  ctx.translate(a.x, a.y); ctx.rotate(a.giro); ctx.scale(a.escala, a.escala); ctx.translate(-meio, -sola + baixa)
  const neg = v => v.map(n => -n)
  peca(ctx, P.pernaE, perna); peca(ctx, P.pernaD, neg(perna))
  peca(ctx, P.tronco)
  const be = [a.ombroE, a.cotoveloE, a.maoE], bd = [a.ombroD, a.cotoveloD, a.maoD]
  peca(ctx, P.bracoE, be); peca(ctx, P.bracoD, neg(bd))
  // Cabeça, rosto e chapéu giram juntos no pescoço.
  const pc = P.cabeca.pivo[0]
  ctx.translate(pc[0], pc[1] + a.cabecaY); ctx.rotate(a.cabeca); ctx.translate(-pc[0], -pc[1])
  peca(ctx, P.cabeca)
  rosto(ctx, nome, a, P)
  if (!imgs) return ctx.restore()
  const h = CHAPEU[nome], im = imgs[h.img], alt = h.larg * im.height / im.width
  ctx.translate(h.x + a.chapeuX, h.y + a.chapeuY); ctx.rotate(h.giro + a.chapeuGiro)
  ctx.drawImage(im, -h.larg / 2, -alt / 2, h.larg, alt)
  ctx.restore()
}

export function rosto(ctx, nome, a, P) {
  const esticar = (p, kx, ky, dy = 0) => {
    ctx.save(); ctx.translate(p.pivo[0], p.pivo[1] + dy); ctx.scale(kx, ky); ctx.translate(-p.pivo[0], -p.pivo[1])
    peca(ctx, p); ctx.restore()
  }
  const abre = Math.min(1, a.falar)
  if (nome === 'bot') {
    esticar(P.visor, 1, 1 - 0.72 * a.piscar, -abre * 1.2)
    esticar(P.boca, 1 + abre * 0.18, 1 - abre * 0.45, 1)
    return
  }
  const ky = Math.max(0.08, 1 - 0.92 * a.piscar)
  esticar(P.olhoE, 1, ky); esticar(P.olhoD, 1, ky)
  if (abre < 0.05) return esticar(P.boca, 1, 1)
  ctx.beginPath(); ctx.ellipse(P.boca.pivo[0], P.boca.pivo[1], 6.5 - abre * 1.5, 1.6 + abre * 5, 0, 0, 7)
  ctx.fillStyle = PRETO; ctx.fill()
}

// ---------- cenário ----------

function linha(ctx, larg = 10) { ctx.strokeStyle = PRETO; ctx.lineWidth = larg; ctx.lineJoin = ctx.lineCap = 'round' }

function repetir(x, passo, f) { for (let i = Math.floor((x - 1500) / passo); i * passo < x + W + 400; i++) f(i * passo - x, i) }

function cenario(ctx, q) {
  const { c, t } = q
  // Sol com pontos de quadrinhos.
  ctx.fillStyle = '#ffe064'; ctx.beginPath(); ctx.arc(540, 980, 470, 0, 7); ctx.fill()
  reticula(ctx)
  // Nuvens e prédios passam mais devagar que a pista.
  repetir(c.pista * 0.12 + t * 9, 620, (x, i) => {
    const y = 700 + ((i * 37) % 3 + 3) % 3 * 60
    ctx.fillStyle = BRANCO; ctx.beginPath()
    for (const [dx, dy, r] of [[0, 0, 34], [44, -22, 46], [96, -8, 38], [134, 6, 26]]) { ctx.moveTo(x + dx + r, y + dy); ctx.arc(x + dx, y + dy, r, 0, 7) }
    ctx.fill()
  })
  ctx.fillStyle = AMARELO_ESCURO
  repetir(c.pista * 0.35, 210, (x, i) => {
    const a = 170 + (((i * 71) % 5 + 5) % 5) * 62
    ctx.fillRect(x, CHAO - a, 176, a)
  })
  ctx.fillStyle = AMARELO
  repetir(c.pista * 0.35, 210, (x, i) => {
    const a = 170 + (((i * 71) % 5 + 5) % 5) * 62
    for (let y = 30; y < a - 60; y += 52) for (let k = 0; k < 3; k++) if ((i * 3 + k + y) % 4) ctx.fillRect(x + 26 + k * 46, CHAO - a + y, 24, 26)
  })
  // Pista: rampa de um lado, caixote do outro.
  linha(ctx)
  repetir(c.pista, 2300, x => {
    ctx.fillStyle = CREME
    ctx.beginPath(); ctx.moveTo(x - 260, CHAO); ctx.lineTo(x - 260, CHAO - 330); ctx.lineTo(x - 130, CHAO - 330)
    ctx.quadraticCurveTo(x - 90, CHAO - 10, x + 210, CHAO); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.rect(x + 985, CHAO - 120, 420, 120); ctx.fill(); ctx.stroke()
    ctx.fillStyle = PRETO; ctx.fillRect(x + 985, CHAO - 122, 420, 22)
  })
  ctx.fillStyle = PRETO; ctx.fillRect(-300, CHAO, W + 600, 700)
  // Marcas no chão dão a sensação de velocidade.
  ctx.fillStyle = '#3a3a3e'
  repetir(c.pista, 260, (x, i) => {
    ctx.fillRect(x, CHAO + 70, 120, 9); ctx.fillRect(x + 130, CHAO + 170, 180, 11); ctx.fillRect(x + 20 + (i & 1) * 60, CHAO + 300, 240, 14)
  })
}

// `flip` gira o skate no eixo do comprimento: 0 de lado, meia volta (PI/2) com a madeira de frente.
function skate(ctx, x, y, giro, flip, roda, shape) {
  const k = Math.cos(flip), s = Math.abs(Math.sin(flip))
  ctx.save(); ctx.translate(x, y - 50); ctx.rotate(giro)
  ctx.strokeStyle = PRETO; ctx.lineWidth = 17; ctx.lineCap = ctx.lineJoin = 'round'
  ctx.beginPath(); ctx.moveTo(-212, -24 * k); ctx.quadraticCurveTo(-180, -2 * k, -140, -2 * k); ctx.lineTo(140, -2 * k); ctx.quadraticCurveTo(180, -2 * k, 212, -24 * k); ctx.stroke()
  if (s > 0.02) {
    // A foto do shape, deitada no comprimento do skate. Um contorno creme a destaca do fundo.
    const c = 440, l = c * shape.width / shape.height
    ctx.save(); ctx.scale(1, s); ctx.rotate(Math.PI / 2)
    ctx.beginPath(); ctx.roundRect(-l / 2 - 5, -c / 2 - 5, l + 10, c + 10, l / 2 + 5); ctx.fillStyle = CREME; ctx.fill()
    ctx.drawImage(shape, -l / 2, -c / 2, l, c); ctx.restore()
  }
  for (const dx of [-112, 112]) {
    const yc = 28 * k, aba = 46 * s
    ctx.fillStyle = PRETO; ctx.fillRect(dx - 9, Math.min(0, yc), 18, Math.abs(yc))
    if (s > 0.15) { ctx.fillStyle = '#b9b9bd'; ctx.fillRect(dx - 7, yc - aba, 14, aba * 2); ctx.fillRect(dx - 16, yc - 15 * s, 32, 30 * s) }
    // De lado se vê a roda redonda; de baixo, a largura dela.
    for (const lado of s > 0.05 ? [-1, 1] : [0]) {
      ctx.save(); ctx.translate(dx, yc + lado * aba)
      const a = 18 * Math.abs(k) + 12 * s
      ctx.beginPath(); ctx.ellipse(0, 0, 18, a, 0, 0, 7); ctx.fillStyle = BRANCO; ctx.fill(); ctx.lineWidth = 8 - 2 * s; ctx.stroke()
      if (s < 0.3) { ctx.rotate(roda); ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(9, 0); ctx.lineWidth = 5; ctx.stroke() }
      ctx.restore()
    }
  }
  ctx.restore()
}

function sombra(ctx, x, alt, larg) {
  const k = Math.max(0.35, 1 - alt / 700)
  ctx.fillStyle = '#4a4a50'; ctx.beginPath(); ctx.ellipse(x, CHAO + 20, larg * k, 12 * k, 0, 0, 7); ctx.fill()
}

function feixe(ctx, c, t) {
  if (c.feixe < 0.01) return
  ctx.save(); ctx.globalAlpha = Math.min(1, c.feixe) * (0.78 + 0.08 * Math.sin(t * 40))
  ctx.fillStyle = BRANCO; ctx.beginPath(); ctx.moveTo(c.naveX - 90, c.naveY + 50); ctx.lineTo(c.naveX + 90, c.naveY + 50)
  ctx.lineTo(c.naveX + 250, CHAO); ctx.lineTo(c.naveX - 250, CHAO); ctx.fill()
  ctx.strokeStyle = AMARELO; ctx.lineWidth = 7
  for (let i = 0; i < 6; i++) {
    const k = (i / 6 + t * 0.7) % 1, r = 90 + 160 * k, y = c.naveY + 50 + (CHAO - c.naveY - 50) * k
    ctx.beginPath(); ctx.ellipse(c.naveX, y, r * 0.95, r * 0.14, 0, 0, Math.PI); ctx.stroke()
  }
  ctx.restore()
}

function nave(ctx, c, t) {
  if (c.naveX < -400 || c.naveX > W + 400) return
  ctx.save(); ctx.translate(c.naveX, c.naveY); ctx.rotate(Math.sin(t * 3) * 0.05); linha(ctx, 11)
  ctx.fillStyle = CREME; ctx.beginPath(); ctx.ellipse(0, -28, 112, 108, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke()
  ctx.fillStyle = BRANCO; ctx.beginPath(); ctx.ellipse(0, 10, 250, 62, 0, 0, 7); ctx.fill(); ctx.stroke()
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.arc(i * 88, 16 - Math.abs(i) * 6, 17, 0, 7)
    ctx.fillStyle = (Math.floor(t * 7) + i + 10) % 2 ? AMARELO : PRETO; ctx.fill(); ctx.lineWidth = 7; ctx.stroke()
  }
  ctx.restore()
}

function poeira(ctx, x, k) {
  if (k <= 0 || k >= 1) return
  linha(ctx, 8 * (1 - k) + 1); ctx.fillStyle = BRANCO
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const d = 150 + (1 - (1 - k) ** 2) * (110 + i * 55), r = (34 - i * 7) * (1 - k * 0.8)
    ctx.beginPath(); ctx.arc(x + s * d, CHAO - 16 - i * 26 * k - r * 0.4, r, 0, 7); ctx.fill(); ctx.stroke()
  }
}

function velocidade(ctx, k, t) {
  if (k < 0.02) return
  ctx.save(); ctx.globalAlpha = Math.min(1, k); ctx.fillStyle = BRANCO
  for (let i = 0; i < 14; i++) {
    const y = 620 + (i * 263) % 800, l = 180 + (i * 97) % 260, x = W + 300 - ((t * (2600 + i * 90) + i * 431) % (W + 900))
    ctx.fillRect(x, y, l, 7 + i % 3 * 3)
  }
  ctx.restore()
}

// ---------- balões ----------

function balao(ctx, f, a) {
  const linhas = f.texto.split('\n'), tam = 66, alt = 78
  ctx.font = `700 ${tam}px ${FONTE}`
  const larg = Math.max(...linhas.map(l => ctx.measureText(l).width)) + 104, h = linhas.length * alt + 74
  const bot = f.quem === 'bot', alvoX = a.x + (bot ? 40 : -20), base = 570
  // Mantém o balão dentro da área que o Reels e o TikTok não cobrem.
  const x = Math.min(Math.max(a.x + (bot ? 90 : -110) - larg / 2, 64), W - 64 - larg), y = base - h
  const px = Math.min(Math.max(alvoX, x + 90), x + larg - 90)
  ctx.save(); ctx.translate(px, base); ctx.scale(f.k, f.k); ctx.rotate((1 - f.k) * (bot ? -0.2 : 0.2)); ctx.translate(-px, -base)
  const traca = () => {
    const r = 54, pe = bot ? 26 : -26
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + larg, y, x + larg, base, r); ctx.arcTo(x + larg, base, x, base, r)
    ctx.lineTo(px + 34, base); ctx.lineTo(px - pe, base + 62); ctx.lineTo(px - 30, base)
    ctx.arcTo(x, base, x, y, r); ctx.arcTo(x, y, x + larg, y, r); ctx.closePath()
  }
  ctx.translate(12, 14); traca(); ctx.fillStyle = PRETO; ctx.fill(); ctx.translate(-12, -14)
  traca(); ctx.fillStyle = BRANCO; ctx.fill(); linha(ctx, 10); ctx.stroke()
  ctx.fillStyle = PRETO; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  linhas.forEach((l, i) => ctx.fillText(l, x + larg / 2, y + 40 + alt * (i + 0.5)))
  ctx.restore()
}

// ---------- cartaz final ----------

function cartaz(ctx, c, imgs) {
  if (c.cortina <= 0) return
  const centro = (im, x, y, larg, giro = 0, k = 1) => {
    if (k <= 0.01) return
    const h = larg * im.height / im.width
    ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.scale(k, k); ctx.drawImage(im, -larg / 2, -h / 2, larg, h); ctx.restore()
  }
  // A cortina abre em círculo a partir do meio.
  ctx.save(); ctx.beginPath(); ctx.arc(540, 960, c.cortina * 1130, 0, 7); ctx.clip()
  ctx.fillStyle = AMARELO; ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#ffe064'; ctx.beginPath(); ctx.arc(540, 860, 430, 0, 7); ctx.fill()
  centro(imgs.shape, 540, 860, 250, c.shapeGiro, c.shape)
  centro(imgs.bone, 262 - (1 - c.bone) * 700, 1070, 410, -0.08)
  centro(imgs.bucket, 812 + (1 - c.bucket) * 700, 1080, 400, 0.08)
  centro(imgs.marca, 540, 1400, 820, 0, c.marca)
  if (c.chamada > 0.01) {
    ctx.save(); ctx.translate(540, 340); ctx.scale(c.chamada, c.chamada); ctx.fillStyle = PRETO
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `700 108px ${FONTE}`; ctx.fillText('Bora pro rolê?', 0, 0); ctx.restore()
  }
  ctx.restore()
}

function pintar(ctx, q, bonecos, imgs) {
  const { c, t } = q
  ctx.setTransform(ctx.canvas.width / W, 0, 0, ctx.canvas.height / H, 0, 0)
  ctx.fillStyle = AMARELO; ctx.fillRect(0, 0, W, H)
  if (c.cortina < 1) {
    ctx.save(); ctx.translate(540, 1200 + c.tremor); ctx.scale(c.zoom, c.zoom); ctx.translate(-540, -1200)
    cenario(ctx, q); velocidade(ctx, c.veloz, t); feixe(ctx, c, t)
    sombra(ctx, c.skX, CHAO - c.skY, 220); sombra(ctx, q.et.x, q.et.escala > 0.1 ? CHAO - q.et.y : 700, q.et.escala > 0.1 ? 150 : 0)
    if (c.sk2X < W + 300) sombra(ctx, c.sk2X, 0, 220)
    poeira(ctx, c.po1X, c.po1); poeira(ctx, c.po2X, c.po2)
    skate(ctx, c.sk2X, c.sk2Y, c.sk2Giro, c.sk2Flip, c.sk2Roda, imgs.shape); skate(ctx, c.skX, c.skY, c.skGiro, c.skFlip, c.skRoda, imgs.shape)
    // Enquanto desce, o ET só aparece da nave para baixo.
    ctx.save()
    if (c.feixe > 0.01) { ctx.beginPath(); ctx.rect(-400, c.naveY + 30, W + 800, H); ctx.clip() }
    personagem(ctx, 'et', q.et, bonecos.et, imgs)
    ctx.restore()
    personagem(ctx, 'bot', q.bot, bonecos.bot, imgs)
    nave(ctx, c, t)
    ctx.restore()
    for (const f of q.baloes) balao(ctx, f, q[f.quem])
  }
  cartaz(ctx, c, imgs)
}
