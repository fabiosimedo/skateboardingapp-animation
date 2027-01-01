// Animações já prontas em vídeo, como os filmes 3D do Bloodshot. O arquivo fica em web/videos/ID.mp4.
import { pega } from './motor.js'

export async function carregar(item) {
  const midia = document.createElement('video')
  midia.playsInline = true; midia.preload = 'auto'
  // Baixar inteiro permite arrastar o tempo em qualquer servidor, até no de teste.
  midia.src = URL.createObjectURL(await (await pega(`videos/${item.id}.mp4`)).blob())
  await new Promise((ok, falha) => {
    midia.onloadeddata = ok
    midia.onerror = () => falha(Error(`O navegador não conseguiu abrir o vídeo ${item.id}.mp4`))
  })
  return {
    midia, duracao: midia.duration, falas: [],
    desenhar(ctx) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(midia, 0, 0, ctx.canvas.width, ctx.canvas.height) },
  }
}
