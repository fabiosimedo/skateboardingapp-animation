#!/usr/bin/env python3
"""Cria as imagens do README em docs/img/. O GitHub nao aceita estilos no README, entao o visual vai em imagens.
Cada figura tem uma versao larga e uma estreita, para celular. Mude os textos aqui e rode de novo.

Uso:     python3 ferramentas/imagens_readme.py
Requer:  pip install pillow playwright && playwright install chromium
Antes:   scripts/build.sh
"""
import base64, functools, http.server, io, os, threading
from PIL import Image
from playwright.sync_api import sync_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAIDA = os.path.join(RAIZ, "docs", "img")
b64 = lambda p: base64.b64encode(open(os.path.join(RAIZ, p), "rb").read()).decode()

LUGARES = {1: "Claude, na nuvem", 2: "Seu computador", 3: "GitHub", 4: "Visitante"}
QUATRO = [
    (1, "Claude, na nuvem", "Máquina temporária, sem placa de vídeo. Nela o código é escrito e testado, e os arquivos prontos são copiados para o projeto."),
    (2, "Seu computador", "Guarda o projeto. Abre o site para testar e pode gravar os vídeos 3D com a ajuda da placa de vídeo."),
    (3, "GitHub", "Guarda o histórico do código. Quando algo entra na main, ele compila e publica o site."),
    (4, "Visitante", "Abre o endereço, baixa os arquivos e vê a animação. Não precisa instalar nada."),
]
FLUXOS = {
    "fluxo-ao-vivo": [(1, "Escrever o movimento", "Regras como “aos 14,2 s o Bot salta”.", "src/filme.blood"),
        (2, "Compilar", "O texto em Blood vira um arquivo que o navegador entende.", "scripts/build.sh"),
        (2, "Testar", "O site abre só no seu computador.", "scripts/serve.sh"),
        (4, "Calcular e desenhar", "A cada quadro, o navegador pede os números ao Blood e desenha.", "web/js/filme.js")],
    "fluxo-video-3d": [(1, "Escrever a cena", "Formato do shape, luzes, câmera e giro.", "filmes3d/shape.blood"),
        (2, "Gravar os quadros", "O Bloodshot calcula a luz de 450 imagens. Também pode rodar na nuvem.", "scripts/bloodshot.sh"),
        (2, "Finalizar", "Corrige a cor e cria o vídeo, a capa e a versão do site.", "scripts/finalizar-3d.sh"),
        (4, "Assistir", "O navegador só toca o vídeo pronto.", "web/videos/")],
    "fluxo-publicacao": [(2, "Enviar", "As mudanças vão para uma cópia separada, a branch.", "git push"),
        (3, "Aceitar o PR", "Revisar e juntar a branch à main.", "Merge pull request"),
        (3, "Montar o site", "O GitHub testa, compila o Blood e publica a pasta web/.", "pages.yml"),
        (4, "Abrir o endereço", "O menu mostra todas as animações.", "web/js/animacoes.js")],
}
TEMPOS = [("Na nuvem, sem placa de vídeo", 51, "#0b0b0c", "51 min"), ("Notebook com Radeon Vega 8 (estimado)", 20, "#f8cb15", "20 min")]

CSS = """
@font-face{font-family:SG;font-weight:700;src:url(data:font/woff2;base64,%s)}
@font-face{font-family:SG;font-weight:500;src:url(data:font/woff2;base64,%s)}
*{box-sizing:border-box;margin:0}body{background:transparent;font:500 19px/1.42 SG;color:#0b0b0c}
code{font:700 15px ui-monospace,"DejaVu Sans Mono",monospace;overflow-wrap:anywhere}b{font-weight:700}
.p1{background:#fff;color:#0b0b0c}.p2{background:#f8cb15;color:#0b0b0c}.p3{background:#1747d1;color:#fff}.p4{background:#2b2b30;color:#fff}
#f{width:1000px;border-radius:24px;overflow:hidden}.est #f{width:440px}
.q{display:grid;grid-template-columns:repeat(4,1fr);border:4px solid #0b0b0c}.q div{padding:22px 20px}.q b{display:block;font-size:23px;line-height:1.15;margin-bottom:10px}
.est .q{grid-template-columns:1fr}.est .q div+div{border-top:4px solid #0b0b0c}
.x{background:#f3f1ea;padding:26px;display:grid;grid-template-columns:repeat(4,1fr);gap:30px}.x div{position:relative;border:4px solid #0b0b0c;border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:7px}
.x small{font-size:15px;font-weight:700}.x b{font-size:21px;line-height:1.15}.x code{margin-top:auto;padding-top:8px;font-size:12.6px}
.x div:not(:last-child)::after{content:"";position:absolute;right:-26px;top:50%%;width:14px;height:14px;border:solid #0b0b0c;border-width:5px 5px 0 0;transform:translateY(-50%%) rotate(45deg)}
.est .x{grid-template-columns:1fr}.est .x div:not(:last-child)::after{right:auto;left:50%%;top:auto;bottom:-24px;transform:translateX(-50%%) rotate(135deg)}
.t{background:#f3f1ea;padding:28px;display:grid;gap:20px}.t p{display:flex;justify-content:space-between;gap:12px;font-weight:700}.t p span+span{white-space:nowrap}.t i{display:block;height:34px;border-radius:9px;margin-top:8px;border:3px solid #0b0b0c}
.h{background:#f8cb15;padding:34px;display:grid;grid-template-columns:1fr 390px;gap:38px;align-items:center}.h h1{font:700 43px/1.05 SG;margin-bottom:24px}.h img{width:100%%;display:block;border:5px solid #0b0b0c;border-radius:20px}
.h p{display:flex;justify-content:space-between;margin-top:11px}.h p b{font:700 20px ui-monospace,"DejaVu Sans Mono",monospace}.h i{display:block;height:11px;border-radius:9px;background:#0b0b0c26}.h i u{display:block;height:100%%;border-radius:9px;background:#0b0b0c}
.est .h{grid-template-columns:1fr;padding:24px;gap:22px}.est .h h1{font-size:33px;margin-bottom:12px}
""" % (b64("web/fontes/space-grotesk-700.woff2"), b64("ferramentas/fontes/space-grotesk-500.woff2"))

quatro = lambda: '<div id="f" class="q">' + "".join(f'<div class="p{c}"><b>{n}</b>{d}</div>' for c, n, d in QUATRO) + "</div>"
fluxo = lambda ps: '<div id="f" class="x">' + "".join(f'<div class="p{c}"><small>{LUGARES[c]}</small><b>{b}</b><span>{d}</span><code>{a}</code></div>' for c, b, d, a in ps) + "</div>"
tempos = lambda: '<div id="f" class="t">' + "".join(f'<div><p><span>{n}</span><span>{r}</span></p><i style="width:{v / 51 * 100:.0f}%;background:{c}"></i></div>' for n, v, c, r in TEMPOS) + "</div>"

def topo(foto, n):
    t, y, agachar, chapeu, giro = n
    alt, bucket = round(1418 - y), max(0, round(-chapeu * 2.8))
    linhas = [("Instante do filme", f"{t:.1f} s".replace(".", ","), (t - 13.6) / 2.9), ("Altura do Bot", f"{alt} px", alt / 430),
        ("Joelhos dobrados", f"{agachar * 100:.0f}%", agachar), ("Giro do shape", f"{giro:.0f}°", giro / 180), ("Bucket acima da cabeça", f"{bucket} px", bucket / 185)]
    return ('<div id="f" class="h"><div><h1>O Blood calcula números. O navegador desenha com eles.</h1>' +
        "".join(f'<p><span>{a}</span><b>{b}</b></p><i><u style="width:{max(0, min(1, k)) * 100:.0f}%"></u></i>' for a, b, k in linhas) + f'</div><img src="{foto}"></div>')

class Quieto(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

os.makedirs(SAIDA, exist_ok=True)
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quieto, directory=os.path.join(RAIZ, "web")))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    nav = p.chromium.launch(args=["--no-proxy-server"])
    filme = nav.new_page(viewport={"width": 1080, "height": 1990})
    filme.goto(f"http://127.0.0.1:{srv.server_port}/?t=0#bora-pro-role"); filme.wait_for_selector("body.pronto")
    # Quadros e numeros de verdade: os mesmos que o filme usa.
    cenas = filme.evaluate("""async () => {
        const { blood } = await import('/js/motor.js'); const { e, lista } = await blood(); const l = lista(64), r = []
        const c = document.createElement('canvas'); c.width = 540; c.height = 720
        for (let i = 0; i < 30; i++) {
            const t = 13.6 + i / 10; window.filme.ir(t)
            c.getContext('2d').drawImage(document.getElementById('tela'), 0, 130, 1080, 1440, 0, 0, 540, 720)
            e.filme_quadro(t, l.ptr, 64); const v = l.ler()
            r.push([c.toDataURL('image/jpeg', .92), [t, v[1], v[4], v[16], v[39] * 180 / Math.PI]])
        } return r }""")
    for sufixo, classe, escala in (("", "", 2), ("-celular", "est", 2)):
        pag = nav.new_context(device_scale_factor=escala, viewport={"width": 1020, "height": 900}).new_page()
        def foto(html, nome=None):
            pag.set_content(f'<style>{CSS}</style><body class="{classe}">{html}</body>'); pag.evaluate("document.fonts.ready")
            pag.wait_for_function("[...document.images].every(i => i.complete)")
            im = Image.open(io.BytesIO(pag.locator("#f").screenshot(omit_background=True)))
            if nome: im.save(f"{SAIDA}/{nome}{sufixo}.png", optimize=True)
            return im
        foto(quatro(), "lugares"); foto(tempos(), "tempo-3d")
        for nome, passos in FLUXOS.items(): foto(fluxo(passos), nome)
        qs = [foto(topo(*c)) for c in cenas]
        larg = 1200 if not classe else 760
        qs = [q.resize((larg, round(q.height * larg / q.width)), Image.LANCZOS) for q in qs]
        qs[0].save(f"{SAIDA}/topo{sufixo}.webp", save_all=True, append_images=qs[1:], duration=[500] + [110] * 28 + [900], loop=0, quality=72, method=4)
    nav.close()
for f in sorted(os.listdir(SAIDA)): print(f, os.path.getsize(f"{SAIDA}/{f}") // 1024, "KB")
