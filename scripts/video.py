#!/usr/bin/env python3
"""Grava uma animação em MP4 (1080x1920, 30 quadros por segundo) para Reels e TikTok.

Uso:      python3 scripts/video.py [ID] [--capa]
          ID é o nome em web/js/animacoes.js, como bora-pro-role ou colagem.
          Cria video/ID.mp4 e a capa do menu; com --capa, só a capa.
Requer:   ffmpeg, e  pip install playwright && playwright install chromium
Antes:    scripts/build.sh
"""
import base64, functools, http.server, os, subprocess, sys, threading
from playwright.sync_api import sync_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARGS = [a for a in sys.argv[1:] if a != "--capa"]
ID = ARGS[0] if ARGS else "bora-pro-role"
SAIDA = os.path.join(RAIZ, "video", f"{ID}.mp4")
CAPA = os.path.join(RAIZ, "web", "imagens", "capas", f"{ID}.webp")
FPS = 30


class Quieto(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


for p in (SAIDA, CAPA): os.makedirs(os.path.dirname(p), exist_ok=True)
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quieto, directory=os.path.join(RAIZ, "web")))
threading.Thread(target=srv.serve_forever, daemon=True).start()
tmp = SAIDA[:-4] + ".parcial.mp4"
with sync_playwright() as p:
    nav = p.chromium.launch(args=["--no-proxy-server"])
    pag = nav.new_page(viewport={"width": 1080, "height": 1990})
    pag.goto(f"http://127.0.0.1:{srv.server_port}/?t=0#{ID}")
    pag.wait_for_selector("body.pronto")
    if pag.evaluate("location.hash.slice(1) !== document.querySelector('#lista a[aria-current]').hash.slice(1)"):
        sys.exit(f"Não existe animação com o id {ID}.")
    capa = pag.evaluate("""() => { filme.ir(filme.capa); const c = new OffscreenCanvas(405, 720)
        c.getContext('2d').drawImage(document.getElementById('tela'), 0, 0, 405, 720)
        return c.convertToBlob({ type: 'image/webp', quality: 0.85 }).then(b => new Promise(r => { const l = new FileReader(); l.onload = () => r(l.result); l.readAsDataURL(b) })) }""")
    with open(CAPA, "wb") as f: f.write(base64.b64decode(capa.split(",")[1]))
    print("Capa:", CAPA)
    if "--capa" in sys.argv: sys.exit()
    total = round(pag.evaluate("filme.duracao") * FPS)
    # Com som próprio em web/audio/ID.mp3, ele entra no vídeo. Sem ele, a faixa vai muda,
    # porque alguns aplicativos recusam vídeo sem nenhuma.
    som = os.path.join(RAIZ, "web", "audio", f"{ID}.mp3")
    audio = ["-i", som] if os.path.exists(som) else ["-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo"]
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-",
        *audio, "-t", str(total / FPS), "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
        "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
        "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", tmp], stdin=subprocess.PIPE)
    for i in range(total):
        url = pag.evaluate("t => { filme.ir(t); return document.getElementById('tela').toDataURL('image/jpeg', 0.95) }", i / FPS)
        ff.stdin.write(base64.b64decode(url.split(",")[1]))
        if i % 90 == 0: print(f"{i}/{total}", flush=True)
    ff.stdin.close()
    if ff.wait(): sys.exit("O ffmpeg falhou.")
    nav.close()
os.replace(tmp, SAIDA)
print("Pronto:", SAIDA)
