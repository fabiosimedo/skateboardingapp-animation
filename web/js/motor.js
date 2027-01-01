// O que todas as animações compartilham: arquivos, imagens, cores e o código compilado do Blood.
import { formatTrap } from './trap.js'

export const W = 1080, H = 1920
export const AMARELO = '#f8cb15', AMARELO_ESCURO = '#e9b800', PRETO = '#0b0b0c', BRANCO = '#fff', CREME = '#f0ece0'
export const FONTE = '"Space Grotesk", system-ui, sans-serif'

const BASE = new URL('..', import.meta.url)

export async function pega(p) {
  const r = await fetch(new URL(p, BASE))
  if (!r.ok) throw Error(`Não foi possível carregar ${p} (${r.status})`)
  return r
}

export async function imagem(n) {
  const i = new Image()
  i.src = new URL(`imagens/${n}.webp`, BASE)
  await i.decode()
  return i
}

let pronto
// Abre o surface.wasm uma vez só. `chama` traduz erros do Blood; `lista` reserva espaço para n números.
export function blood() {
  return pronto ??= (async () => {
    const { instance: { exports: e } } = await WebAssembly.instantiate(await (await pega('surface.wasm')).arrayBuffer(), {})
    e.__wasm_call_ctors?.()
    const chama = f => { try { return f() } catch (err) { throw formatTrap(e, err) } }
    return {
      e, chama,
      lista(n) {
        const ptr = chama(() => e.blood_alloc(n * 4, 16)) >>> 0
        return { ptr, n, ler: (k = n) => new Float32Array(e.memory.buffer, ptr, k) }
      },
    }
  })().catch(err => { pronto = undefined; throw err })
}

// Pontos de quadrinhos que somem aos poucos, a partir do topo (ou da base, com `deBaixo`).
export function reticula(ctx, deBaixo = false) {
  ctx.fillStyle = AMARELO_ESCURO
  for (let l = 0; l < 15; l++) for (let k = 0; k < 32; k++) {
    const y = l * 32 + 8
    ctx.beginPath(); ctx.arc(k * 36 + (l % 2) * 18, deBaixo ? H - y : y, (1 - l / 15) * 9, 0, 7); ctx.fill()
  }
}
