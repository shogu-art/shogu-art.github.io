"""Baixa os últimos posts do Instagram (feed JSON do Behold, plano grátis) e salva no site.

Roda 1 vez por dia pelo GitHub Actions (.github/workflows/instagram.yml).
Gera insta.json e as imagens em assets/img/insta/. A home lê insta.json e monta os quadrados.
O endereço do feed fica no segredo BEHOLD_URL do repositório (não aparece no site).
"""
import json, os, pathlib, sys, urllib.request

RAIZ = pathlib.Path(__file__).resolve().parents[2]
PASTA = RAIZ / "assets" / "img" / "insta"
MAX = 6  # o plano grátis do Behold entrega até 6 posts
url = os.environ.get("BEHOLD_URL", "").strip()
if not url:
    print("BEHOLD_URL não configurado; nada a fazer.")
    sys.exit(0)


def baixar(u):
    req = urllib.request.Request(u, headers={"User-Agent": "site-portfolio-insta/1.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read(), r.headers.get("Content-Type", "")


dados = json.loads(baixar(url)[0])
posts = dados.get("posts", dados) if isinstance(dados, dict) else dados
PASTA.mkdir(parents=True, exist_ok=True)
saida = []
for n, p in enumerate(posts[:MAX], 1):
    tamanhos = p.get("sizes") or {}
    img = (tamanhos.get("medium") or tamanhos.get("large") or {}).get("mediaUrl")
    if not img:
        img = p.get("thumbnailUrl") if p.get("mediaType") == "VIDEO" else p.get("mediaUrl")
    if not img or not p.get("permalink"):
        continue
    conteudo, tipo = baixar(img)
    ext = ".webp" if "webp" in tipo else ".png" if "png" in tipo else ".jpg"
    nome = f"{n}{ext}"
    for velho in PASTA.glob(f"{n}.*"):
        velho.unlink()
    (PASTA / nome).write_bytes(conteudo)
    legenda = (p.get("prunedCaption") or p.get("caption") or "").strip().replace("\n", " ")
    saida.append({"link": p["permalink"], "img": f"/assets/img/insta/{nome}", "legenda": legenda[:140],
                  "video": p.get("mediaType") == "VIDEO", "data": p.get("timestamp", "")})

# apaga imagens que sobraram de posts antigos
for f in PASTA.iterdir():
    if f.stem.isdigit() and int(f.stem) > len(saida):
        f.unlink()
(RAIZ / "insta.json").write_text(json.dumps({"posts": saida}, ensure_ascii=False, indent=1), encoding="utf-8")
print(f"{len(saida)} posts salvos.")
