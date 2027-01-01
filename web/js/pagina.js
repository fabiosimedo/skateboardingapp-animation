// A página: escolhe a animação pelo endereço (#id), toca, pausa, arrasta o tempo e abre o menu.
import { ANIMACOES } from './animacoes.js'

const el = id => document.getElementById(id)
const tela = el('tela'), ctx = tela.getContext('2d'), barra = el('tempo'), botao = el('tocar'), erro = el('erro'), menu = el('menu')
const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches
const pedidoT = new URLSearchParams(location.search).get('t')
const sorteada = () => 1 + Math.floor(Math.random() * 1e6)

let item = null, filme = null, t = 0, tocando = false, antes = 0, pedido = 0, vez = 0

const pintar = () => { filme.desenhar(ctx, t); barra.value = t }
// O navegador pode só aceitar vídeo mudo até a pessoa clicar em algo.
const semSom = () => tocando && !!filme?.midia?.muted
function rotulo() { botao.textContent = semSom() ? 'Ligar som' : tocando ? 'Pausar' : filme && t >= filme.duracao ? 'Ver de novo' : 'Tocar' }

function passo(agora) {
  if (filme.midia) {
    t = filme.midia.currentTime
    if (filme.midia.ended) { t = filme.duracao; tocando = false }
    pintar()
    if (tocando) pedido = requestAnimationFrame(passo); else rotulo()
    return
  }
  // O teto evita saltos ao voltar para a aba.
  t += Math.min(0.05, Math.max(0, agora - antes) / 1000); antes = agora
  if (t >= filme.duracao) {
    if (filme.laco) { t %= filme.duracao; filme.sortear?.(sorteada()) } else { t = filme.duracao; tocando = false }
  }
  pintar()
  if (tocando) pedido = requestAnimationFrame(passo); else rotulo()
}

function tocar(sim) {
  cancelAnimationFrame(pedido)
  tocando = sim && !!filme
  const m = filme?.midia
  if (m && !tocando) m.pause()
  if (m && tocando) {
    if (t >= filme.duracao) t = 0
    if (Math.abs(m.currentTime - t) > 0.05) m.currentTime = t
    m.play().catch(() => { m.muted = true; rotulo(); return m.play() }).catch(() => {})
    pedido = requestAnimationFrame(passo)
  } else if (tocando) { if (t >= filme.duracao) t = 0; antes = performance.now(); pedido = requestAnimationFrame(passo) }
  rotulo()
}

async function abrir(novo, primeira = false) {
  const minha = ++vez
  tocar(false)
  item = novo; filme = null; erro.hidden = true
  document.body.classList.remove('pronto')
  document.title = `${item.titulo} | skateboardingapp`
  el('titulo').textContent = item.titulo
  tela.setAttribute('aria-label', `Animação: ${item.descricao}`)
  for (const a of menu.querySelectorAll('a')) a.hash === `#${item.id}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')
  try {
    const f = await (await import(item.arquivo)).carregar(item)
    if (minha !== vez) return  // outra animação foi escolhida enquanto esta carregava
    filme = f; t = 0; barra.max = f.duracao
    f.sortear?.(pedidoT === null ? sorteada() : 1)
    const nomes = { bot: 'Bot', et: 'ET' }
    el('falas').replaceChildren(...f.falas.map(x => Object.assign(document.createElement('p'), { textContent: `${nomes[x.quem]}: ${x.texto.replace('\n', ' ')}` })))
    // Quem prefere menos movimento vê um quadro parado e decide se quer tocar.
    if (reduzido || (primeira && pedidoT !== null)) {
      t = Math.min(f.duracao, Math.max(0, Number(primeira && pedidoT !== null ? pedidoT : item.capa) || 0)); irPara(t); rotulo()
    } else if (menu.open) pintar()
    else tocar(true)
    document.body.classList.add('pronto')
  } catch (e) {
    if (minha !== vez) return
    console.error(e)
    erro.hidden = false
    erro.textContent = `A animação não abriu: ${e.message}`
  }
}

const doEndereco = () => ANIMACOES.find(a => `#${a.id}` === location.hash) ?? ANIMACOES[0]

// ---------- menu ----------

el('lista').replaceChildren(...ANIMACOES.map(a => {
  const li = document.createElement('li'), link = document.createElement('a'), capa = new Image(270, 480)
  link.href = `#${a.id}`
  capa.src = new URL(`../imagens/capas/${a.id}.webp`, import.meta.url); capa.alt = ''; capa.loading = 'lazy'
  link.append(capa, Object.assign(document.createElement('span'), { textContent: a.titulo }))
  li.append(link)
  return li
}))

let voltarATocar = false
el('abrir-menu').onclick = () => { voltarATocar = tocando; tocar(false); menu.showModal() }
el('fechar-menu').onclick = () => menu.close()
menu.onclick = e => {
  const link = e.target.closest('a')
  // Fora do painel, ou na animação que já está aberta: só fecha o menu.
  if (link && link.hash !== `#${item.id}`) { voltarATocar = false; menu.close() } else if (link || e.target === menu) { if (link) e.preventDefault(); menu.close() }
}
menu.onclose = () => { if (voltarATocar) tocar(true) }

// ---------- controles ----------

botao.onclick = tela.onclick = () => { if (semSom()) { filme.midia.muted = false; rotulo() } else tocar(!tocando) }
// Num vídeo, a imagem só existe depois que ele chega ao ponto pedido.
function irPara(s) { t = s; if (filme.midia && !filme.soSom) { filme.midia.onseeked = () => { if (!tocando) pintar() }; filme.midia.currentTime = s; barra.value = s } else { if (filme.soSom) filme.midia.currentTime = s; pintar() } }
el('inicio').onclick = () => { t = 0; tocar(true) }
barra.oninput = () => { if (!filme) return; tocar(false); irPara(+barra.value); rotulo() }
addEventListener('hashchange', () => { const a = doEndereco(); if (a !== item) abrir(a) })

// Usado por scripts/video.py para gravar quadro a quadro.
window.filme = { get duracao() { return filme.duracao }, get capa() { return item.capa }, ir(s) { tocar(false); irPara(s) } }
abrir(doEndereco(), true)
