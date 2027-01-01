// Ollie ao pôr do sol. O movimento vem do Blood (src/ollie.blood); aqui ficam o desenho e o som.
import { W, H, PRETO, BRANCO, CREME, pega, imagem, blood } from './motor.js'
import { peca, rosto, CHAPEU } from './filme.js'

// A ordem é a mesma da lista em src/ollie.blood.
const NOMES = ['x', 'altura', 'angulo', 'mostra', 'perna', 'peFrente', 'peTras', 'giro', 'cabeca', 'olhar',
  'ombroE', 'cotoveloE', 'ombroD', 'cotoveloD', 'mao', 'piscar', 'chapeuY', 'pista', 'bate', 'pousa', 'poBate', 'poPousa', 'zoom', 'tremor', 'raspa']

const CHAO = 1500          // onde as rodas tocam
const ESCALA = 3.2         // tamanho do Bot
const SKATE = 1.5          // tamanho do skate
const ENTRE_EIXOS = 224 * SKATE
const VIDEO = ENTRE_EIXOS / 409   // no vídeo, a distância entre as rodas é de 409 pixels
const SOL = [640, 905]

export async function carregar() {
  const [{ e, chama, lista }, bonecos, bucket, shape, som] = await Promise.all([
    blood(), pega('imagens/personagens.json').then(r => r.json()), imagem('bucket'), imagem('shape'),
    pega('audio/ollie.mp3').then(r => r.blob()),
  ])
  // O áudio é o relógio da animação: assim as batidas caem sempre no quadro certo.
  const midia = new Audio(URL.createObjectURL(som))
  midia.loop = true; midia.preload = 'auto'
  const saida = lista(NOMES.length), fundo = pintarFundo()
  const folha = new OffscreenCanvas(W, H), contorno = new OffscreenCanvas(W, H)
  return {
    midia, soSom: true, laco: true, duracao: chama(() => e.ollie_duracao()), falas: [],
    desenhar(ctx, t) {
      chama(() => e.ollie_quadro(t, saida.ptr, saida.n))
      const v = saida.ler(), q = Object.fromEntries(NOMES.map((n, i) => [n, v[i]]))
      const k = ctx.canvas.width / W
      ctx.setTransform(k, 0, 0, k, 0, 0)
      ctx.drawImage(fundo, 0, 0)
      ctx.save(); ctx.translate(540, 1250 + q.tremor); ctx.scale(q.zoom, q.zoom); ctx.translate(-540, -1250)
      cenario(ctx, q, t)
      const s = situar(q)
      sombra(ctx, q, s)
      // O Bot e o skate são desenhados à parte para ganhar a luz do sol em volta.
      const f = folha.getContext('2d'); f.clearRect(0, 0, W, H)
      if (q.mostra > 0.12) { bot(f, q, s, bonecos.bot, bucket); skate(f, q, s, shape) } else { skate(f, q, s, shape); bot(f, q, s, bonecos.bot, bucket) }
      luzEmVolta(ctx, folha, contorno)
      poeira(ctx, q, s)
      ctx.restore()
    },
  }
}

// ---------- posição ----------

// Converte as medidas do vídeo em pontos da tela.
function situar(q) {
  const cx = 540 + q.x * VIDEO * 0.9, cy = CHAO - 46 * SKATE - q.altura * VIDEO
  const c = Math.cos(q.angulo), s = Math.sin(q.angulo)
  // Ponto do skate: `u` ao longo dele, em distâncias entre eixos; `v` para cima.
  const ponto = (u, v) => { const x = u * ENTRE_EIXOS; return [cx + x * c + v * s, cy + x * s - v * c] }
  const sobe = u => { const d = Math.abs(u * 224) - 140; return d > 0 ? Math.min(20, d * 0.28) * SKATE : 0 }
  const pe = (u, fator) => ({ p: ponto(u, 15 * Math.cos(q.mostra) + sobe(u)), a: q.angulo * fator })
  const frente = pe(q.peFrente, 0.82 - 0.20 * q.raspa), tras = pe(q.peTras, q.angulo > 0 ? 0.4 : 0.82)
  // O quadril fica sobre os pés; a perna medida no vídeo diz a que altura.
  const meio = (q.peFrente + q.peTras) / 2, base = ponto(meio * 0.9, 15)
  const quadril = [base[0], base[1] - 91.5 * ESCALA * (0.37 + 0.63 * q.perna)]
  return { cx, cy, ponto, frente, tras, quadril }
}

// ---------- Bot e skate ----------

function bot(ctx, q, s, boneco, bucket) {
  const P = boneco.partes, [qx, qy] = s.quadril
  ctx.save(); ctx.lineCap = 'round'
  const g = Math.cos(q.giro), h = Math.sin(q.giro)
  const noCorpo = (x, y) => { const a = (x - 133.5) * ESCALA, b = (y - 168) * ESCALA; return [qx + a * g - b * h, qy + a * h + b * g] }
  for (const [pe, lado, nome] of [[s.frente, -1, 'botaE'], [s.tras, 1, 'botaD']]) {
    const [hx, hy] = noCorpo(133.5 + lado * 14, 169)
    const c = Math.cos(pe.a), n = Math.sin(pe.a), tx = -lado * 7.5 * ESCALA, ty = -50 * ESCALA
    const jx = pe.p[0] + tx * c - ty * n, jy = pe.p[1] + tx * n + ty * c
    // Coxa e canela têm comprimento fixo: quanto mais perto o pé, mais o joelho abre para fora.
    const d = Math.max(1, Math.hypot(jx - hx, jy - hy)), osso = 24.5 * ESCALA
    const abre = Math.min(19 * ESCALA, Math.sqrt(Math.max(0, osso * osso - d * d / 4))) + 5
    // O joelho aponta para o lado, subindo quando o pé vai para fora. Os limites evitam trancos entre quadros.
    const ny = Math.max(-0.54, Math.min(0.15, -lado * (jx - hx) / Math.max(d, 22 * ESCALA))), nx = lado * Math.sqrt(1 - ny * ny)
    const kx = (hx + jx) / 2 + nx * abre, ky = (hy + jy) / 2 + ny * abre, r = 0.42
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx + (hx - kx) * r, ky + (hy - ky) * r)
    ctx.quadraticCurveTo(kx, ky, kx + (jx - kx) * r, ky + (jy - ky) * r); ctx.lineTo(jx, jy)
    ctx.lineJoin = 'round'
    ctx.strokeStyle = PRETO; ctx.lineWidth = 8.6 * ESCALA; ctx.stroke()
    ctx.save(); ctx.translate(...pe.p); ctx.rotate(pe.a); ctx.scale(ESCALA, ESCALA); ctx.translate(-(133.5 + lado * 40), -259.5)
    peca(ctx, P[nome]); ctx.restore()
  }
  ctx.translate(qx, qy); ctx.rotate(q.giro); ctx.scale(ESCALA, ESCALA); ctx.translate(-133.5, -168)
  peca(ctx, P.tronco)
  peca(ctx, P.bracoE, [q.ombroE, q.cotoveloE, q.mao]); peca(ctx, P.bracoD, [-q.ombroD, -q.cotoveloD, q.mao])
  const [px, py] = P.cabeca.pivo[0]
  ctx.translate(px, py); ctx.rotate(q.cabeca); ctx.translate(-px, -py)
  peca(ctx, P.cabeca)
  ctx.save(); ctx.translate(-q.olhar * 0.5, q.olhar); rosto(ctx, 'bot', { piscar: q.piscar, falar: 0 }, P); ctx.restore()
  const c = CHAPEU.bot
  ctx.translate(c.x, c.y + q.chapeuY); ctx.rotate(c.giro)
  const alt = c.larg * bucket.height / bucket.width
  ctx.drawImage(bucket, -c.larg / 2, -alt / 2, c.larg, alt)
  ctx.restore()
}

function skate(ctx, q, s, shape) {
  const k = Math.cos(q.mostra), n = Math.sin(q.mostra), a = Math.abs(n), roda = -q.pista / (18 * SKATE)
  ctx.save(); ctx.translate(s.cx, s.cy); ctx.rotate(q.angulo); ctx.scale(SKATE, SKATE)
  ctx.lineCap = ctx.lineJoin = 'round'
  const perfil = () => { ctx.beginPath(); ctx.moveTo(-212, -24 * k); ctx.quadraticCurveTo(-180, -2, -140, -2); ctx.lineTo(140, -2); ctx.quadraticCurveTo(180, -2, 212, -24 * k); ctx.stroke() }
  const rodas = () => {
    for (const dx of [-112, 112]) {
      const y = 28 * k, aba = 46 * a
      ctx.fillStyle = '#8d8d94'; ctx.fillRect(dx - 9, 0, 18, y)
      if (a > 0.15) { ctx.fillRect(dx - 7, y - aba, 14, aba * 2); ctx.fillRect(dx - 15, y - 15 * a, 30, 30 * a) }
      for (const lado of a > 0.08 ? [-1, 1] : [0]) {
        ctx.save(); ctx.translate(dx, y + lado * aba)
        ctx.beginPath(); ctx.ellipse(0, 0, 18, 18 * k + 12 * a, 0, 0, 7); ctx.fillStyle = CREME; ctx.fill(); ctx.strokeStyle = PRETO; ctx.lineWidth = 7; ctx.stroke()
        ctx.rotate(roda); ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.lineWidth = 4; ctx.stroke(); ctx.restore()
      }
    }
  }
  if (n <= 0) rodas()
  ctx.strokeStyle = PRETO; ctx.lineWidth = 17; perfil()
  ctx.strokeStyle = '#d9a566'; ctx.lineWidth = 5; ctx.save(); ctx.translate(0, 5); perfil(); ctx.restore()
  if (a > 0.03) {
    ctx.save(); ctx.scale(1, a); ctx.rotate(Math.PI / 2)
    const c = 440, l = c * shape.width / shape.height
    ctx.beginPath(); ctx.roundRect(-l / 2 - 4, -c / 2 - 4, l + 8, c + 8, l / 2 + 4); ctx.fillStyle = '#d9a566'; ctx.fill()
    // Por baixo aparece a arte do shape; por cima, a lixa.
    if (n > 0) ctx.drawImage(shape, -l / 2, -c / 2, l, c)
    else { ctx.beginPath(); ctx.roundRect(-l / 2, -c / 2, l, c, l / 2); ctx.fillStyle = '#2a2a30'; ctx.fill() }
    ctx.restore()
  }
  if (n > 0) rodas()
  ctx.restore()
}

// Recorta a silhueta, pinta de laranja e a espalha em volta: é o sol batendo por trás.
function luzEmVolta(ctx, folha, contorno) {
  const c = contorno.getContext('2d')
  c.globalCompositeOperation = 'copy'; c.drawImage(folha, 0, 0)
  c.globalCompositeOperation = 'source-in'
  const g = c.createLinearGradient(250, 1550, 800, 250)
  g.addColorStop(0, '#c2455a'); g.addColorStop(0.45, '#ff9a4d'); g.addColorStop(1, '#ffd38a')
  c.fillStyle = g; c.fillRect(0, 0, W, H)
  for (let i = 0; i < 12; i++) ctx.drawImage(contorno, Math.cos(i * Math.PI / 6) * 6, Math.sin(i * Math.PI / 6) * 6)
  // Tom de fim de tarde sobre o branco do Bot, mais escuro embaixo.
  const f = folha.getContext('2d')
  f.save(); f.globalCompositeOperation = 'source-atop'
  const s = f.createLinearGradient(0, 300, 0, 1550)
  s.addColorStop(0, 'rgba(255,170,100,.16)'); s.addColorStop(1, 'rgba(70,35,95,.42)')
  f.fillStyle = s; f.fillRect(0, 0, W, H); f.restore()
  ctx.drawImage(folha, 0, 0)
}

// ---------- cenário ----------

// O que não se move é pintado uma vez só: céu, sol, montanhas e asfalto.
function pintarFundo() {
  const tela = new OffscreenCanvas(W, H), c = tela.getContext('2d')
  let g = c.createLinearGradient(0, 0, 0, 1130)
  for (const [p, cor] of [[0, '#120d33'], [0.28, '#35184f'], [0.52, '#7d2a5d'], [0.72, '#d4503f'], [0.88, '#ff9440'], [1, '#ffc663']]) g.addColorStop(p, cor)
  c.fillStyle = g; c.fillRect(0, 0, W, H)
  for (let i = 0; i < 70; i++) {
    c.globalAlpha = 0.25 + (i * 37 % 50) / 90; c.fillStyle = BRANCO
    c.beginPath(); c.arc((i * 397) % W, (i * 211) % 430, 1.2 + (i % 3) * 0.7, 0, 7); c.fill()
  }
  c.globalAlpha = 1
  g = c.createRadialGradient(...SOL, 60, ...SOL, 640)
  g.addColorStop(0, 'rgba(255,226,150,.95)'); g.addColorStop(0.25, 'rgba(255,170,80,.55)'); g.addColorStop(1, 'rgba(255,120,60,0)')
  c.fillStyle = g; c.fillRect(0, 200, W, 1000)
  c.fillStyle = '#fff0b8'; c.beginPath(); c.arc(...SOL, 122, 0, 7); c.fill()
  // Nuvens finas, acesas por baixo.
  for (const [x, y, l, a, cor] of [[150, 560, 420, 20, '#a23a5f'], [700, 490, 520, 16, '#8a3160'], [380, 690, 560, 18, '#e8693f'], [930, 735, 380, 16, '#f07b40'], [60, 800, 330, 14, '#ffab55']]) {
    c.fillStyle = cor; c.globalAlpha = 0.75; c.beginPath(); c.ellipse(x, y, l / 2, a, 0, 0, 7); c.ellipse(x + l * 0.2, y - a * 0.8, l / 4, a * 0.8, 0, 0, 7); c.fill()
  }
  c.globalAlpha = 1
  const serra = (pontos, de, ate) => {
    const m = c.createLinearGradient(0, 780, 0, 1200); m.addColorStop(0, de); m.addColorStop(1, ate)
    c.fillStyle = m; c.beginPath(); c.moveTo(0, 1220); for (const p of pontos) c.lineTo(...p); c.lineTo(W, 1220); c.fill()
  }
  serra([[0, 965], [90, 925], [190, 950], [300, 885], [400, 930], [520, 960], [760, 985], [860, 930], [960, 890], [1080, 925]], '#8f3455', '#b3493f')
  // A montanha principal cobre a parte de baixo do sol.
  const pico = [[0, 1075], [110, 1040], [200, 1000], [290, 1012], [390, 952], [455, 966], [545, 898], [590, 912], [650, 872], [705, 905], [760, 895], [850, 962], [930, 985], [1010, 1040], [1080, 1052]]
  serra(pico, '#3a1740', '#2a1234')
  c.strokeStyle = '#ffb25c'; c.lineWidth = 5; c.lineJoin = 'round'; c.beginPath()
  pico.slice(5, 12).forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke()
  // Encostas: planos mais escuros no lado que não pega luz.
  c.fillStyle = 'rgba(20,8,32,.45)'
  for (const [x, y, l] of [[650, 872, 120], [545, 898, 90], [390, 952, 100], [200, 1000, 90], [850, 962, 80]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x - l * 0.25, y + 120); c.lineTo(x - l * 0.05, y + 150); c.lineTo(x - l, y + 330); c.lineTo(x - l * 1.9, y + 330); c.fill() }
  // Asfalto, com o reflexo do céu perto do horizonte.
  g = c.createLinearGradient(0, 1270, 0, H)
  g.addColorStop(0, '#3b2436'); g.addColorStop(0.2, '#251a2b'); g.addColorStop(1, '#0c0a12')
  c.fillStyle = g; c.fillRect(0, 1270, W, H - 1270)
  g = c.createRadialGradient(SOL[0], 1290, 10, SOL[0], 1290, 560)
  g.addColorStop(0, 'rgba(255,150,80,.34)'); g.addColorStop(1, 'rgba(255,120,60,0)')
  c.fillStyle = g; c.fillRect(0, 1270, W, 600)
  return tela
}

// Repete `f` a cada `passo`, com o chão correndo para a direita.
function repetir(dx, passo, f) { for (let i = Math.floor((-700 - dx) / passo); i * passo + dx < W + 700; i++) f(i * passo + dx, i) }
// `i` volta ao começo a cada ciclo, para o cenário se repetir sem emenda.
const volta = (i, n) => ((i % n) + n) % n

function cenario(ctx, q, t) {
  const p = q.pista  // 4800 pixels por ciclo; cada camada anda uma fração que fecha em um número inteiro de repetições
  // Casas distantes, só silhueta e janelas.
  repetir(p * 0.2, 240, (x, i) => {
    const n = volta(i, 4), a = [92, 128, 74, 110][n]
    ctx.fillStyle = '#1c0d27'; ctx.fillRect(x, 1190 - a, 196, a + 20)
    ctx.beginPath(); ctx.moveTo(x - 12, 1190 - a); ctx.lineTo(x + 98, 1190 - a - [46, 0, 40, 0][n]); ctx.lineTo(x + 208, 1190 - a); ctx.fill()
    ctx.fillStyle = '#ffbf5e'
    for (let k = 0; k < 4; k++) if ((k + n) % 3) ctx.fillRect(x + 24 + k * 42, 1190 - a + 24, 20, 24)
  })
  // Muro baixo e mato.
  ctx.fillStyle = '#150a1f'; ctx.fillRect(-100, 1180, W + 200, 96)
  repetir(p * 0.4, 120, (x, i) => { const r = 30 + volta(i, 4) * 7; ctx.beginPath(); ctx.ellipse(x, 1186, 74, r, 0, 0, 7); ctx.fill() })
  // Postes com fios e luz acesa.
  repetir(p * 0.5, 800, (x, i) => {
    ctx.strokeStyle = '#0e0716'; ctx.lineWidth = 4
    for (const y of [596, 622]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 400, y + 92, x + 800, y); ctx.stroke() }
    ctx.fillStyle = '#0e0716'; ctx.fillRect(x - 9, 560, 18, 716); ctx.fillRect(x - 62, 588, 124, 11); ctx.fillRect(x - 46, 615, 92, 10)
    ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(x, 760); ctx.quadraticCurveTo(x + 24, 716, x + 104, 720); ctx.stroke()
    const g = ctx.createRadialGradient(x + 112, 736, 4, x + 112, 736, 150)
    g.addColorStop(0, 'rgba(255,226,160,.85)'); g.addColorStop(0.2, 'rgba(255,190,100,.32)'); g.addColorStop(1, 'rgba(255,170,80,0)')
    ctx.fillStyle = g; ctx.fillRect(x - 50, 570, 324, 330)
    ctx.fillStyle = '#ffe9b5'; ctx.beginPath(); ctx.ellipse(x + 112, 730, 30, 10, 0, 0, 7); ctx.fill()
    // Mancha de luz na rua.
    ctx.fillStyle = 'rgba(255,190,110,.10)'; ctx.beginPath(); ctx.ellipse(x + 130, 1370, 300, 54, 0, 0, 7); ctx.fill()
  })
  // Meio-fio com juntas.
  ctx.fillStyle = '#6a4350'; ctx.fillRect(-100, 1268, W + 200, 12); ctx.fillStyle = '#31202f'; ctx.fillRect(-100, 1280, W + 200, 22)
  ctx.fillStyle = '#150d1a'; repetir(p * 0.75, 180, x => ctx.fillRect(x, 1268, 5, 34))
  // Pedrinhas do asfalto: quanto mais perto, maiores e mais rápidas.
  for (let l = 0; l < 9; l++) {
    const y = 1330 + l * l * 7.2, f = [0.8, 0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.2, 1.3][l]
    ctx.fillStyle = l % 2 ? 'rgba(255,180,130,.13)' : 'rgba(0,0,0,.30)'
    repetir(p * f, 240, (x, i) => { for (let k = 0; k < 7; k++) ctx.fillRect(x + (k * 89 + l * 53) % 240, y + (k * 31 + l * 17) % 40, 5 + l * 1.3, 2 + l * 0.35) })
  }
  // Faixa pintada, na frente do skate.
  ctx.fillStyle = 'rgba(226,170,70,.62)'
  repetir(p * 1.2, 480, x => { ctx.beginPath(); ctx.moveTo(x, 1668); ctx.lineTo(x + 250, 1668); ctx.lineTo(x + 236, 1694); ctx.lineTo(x - 18, 1694); ctx.fill() })
}

// O sol está atrás, então a sombra cai para a frente. Ela clareia e se afasta quando o Bot sobe.
function sombra(ctx, q, s) {
  const k = Math.max(0, 1 - q.altura / 620)
  ctx.save(); ctx.fillStyle = '#07050b'; ctx.globalAlpha = 0.25 + 0.5 * k
  const d = (1 - k) * 60
  ctx.beginPath(); ctx.ellipse(s.cx - 20, CHAO + 8 + d, 300 * (0.62 + 0.38 * k), 17 + (1 - k) * 8, 0, 0, 7); ctx.fill()
  // Mancha comprida e difusa do corpo.
  ctx.translate(s.cx - 30, CHAO + 70 + d); ctx.scale(1, 0.3)
  const g = ctx.createRadialGradient(0, 0, 20, 0, 0, 300); g.addColorStop(0, 'rgba(7,5,11,.8)'); g.addColorStop(1, 'rgba(7,5,11,0)')
  ctx.fillStyle = g; ctx.fillRect(-300, -300, 600, 600)
  ctx.restore()
}

function poeira(ctx, q, s) {
  const nuvem = (x, k, n, lado) => {
    if (k <= 0 || k >= 1) return
    for (let i = 0; i < n; i++) {
      const d = (1 - (1 - k) ** 2) * (60 + i * 34), sent = lado || (i % 2 ? 1 : -1)
      ctx.globalAlpha = (1 - k) * 0.5; ctx.fillStyle = '#ffb27a'
      ctx.beginPath(); ctx.arc(x + sent * d, CHAO - 8 - (i % 3) * 20 * k, (20 - i * 1.6) * (0.5 + k), 0, 7); ctx.fill()
    }
    // Faíscas de areia.
    ctx.globalAlpha = 1 - k; ctx.fillStyle = '#ffd9a0'
    for (let i = 0; i < n * 2; i++) { const a = -0.25 - (i * 0.37) % 1.1, v = 130 + (i * 53) % 150; ctx.fillRect(x + (lado || (i % 2 ? 1 : -1)) * (26 + Math.cos(a) * v * k), CHAO + Math.sin(a) * v * k + 190 * k * k, 6, 6) }
    ctx.globalAlpha = 1
  }
  nuvem(540 + 0.72 * ENTRE_EIXOS, q.poBate, 6, 1)
  nuvem(s.cx - ENTRE_EIXOS / 2, q.poPousa, 6, 0); nuvem(s.cx + ENTRE_EIXOS / 2, q.poPousa, 6, 0)
}
