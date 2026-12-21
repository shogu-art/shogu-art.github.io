// Portfólio Shogu: abertura, menu, relógio, entradas ao rolar, filtros, zoom das artes e formulários.
(() => {
  const raiz = document.documentElement;
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EN = raiz.lang === "en";

  // ---------- abertura com a animação do logo (1ª visita da sessão) ----------
  const intro = document.querySelector(".intro");
  if (raiz.classList.contains("com-intro") && intro) {
    const video = intro.querySelector("video");
    let fechou = false;
    const fechar = () => {
      if (fechou) return;
      fechou = true;
      sessionStorage.setItem("shogu-intro", "1");
      intro.classList.add("saindo");
      setTimeout(() => raiz.classList.remove("com-intro"), 380);
    };
    video.addEventListener("ended", () => setTimeout(fechar, 250));
    video.addEventListener("error", fechar);
    intro.querySelector(".intro-pular").addEventListener("click", fechar);
    intro.addEventListener("click", fechar);
    document.addEventListener("keydown", e => { if (e.key === "Escape") fechar(); }, { once: true });
    const p = video.play();
    if (p) p.catch(() => setTimeout(fechar, 500));   // sem autoplay: some logo
    setTimeout(fechar, 5000);                           // garantia
  }

  // ---------- menu do celular ----------
  const topo = document.querySelector(".topo");
  const menuBotao = document.querySelector(".menu-botao");
  const abrirMenu = aberto => {
    topo.classList.toggle("menu-aberto", aberto);
    menuBotao.setAttribute("aria-expanded", aberto);
    menuBotao.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
  };
  menuBotao.addEventListener("click", () => abrirMenu(!topo.classList.contains("menu-aberto")));
  document.querySelectorAll("#menu a").forEach(a => a.addEventListener("click", () => abrirMenu(false)));

  // ---------- relógio de São Paulo (como no portfólio do De Miranda) ----------
  const relogio = document.querySelector("[data-relogio]");
  const hora = () => {
    if (relogio) relogio.textContent = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date());
  };
  hora(); setInterval(hora, 20000);

  // ---------- entradas ao rolar (subir e aparecer, em cascata) ----------
  const alvos = document.querySelectorAll(".lista-trabalhos li, .mosaico-item, .video, .arte-extra, .secao-cabeca, .shop-bloco, .redes li, .sobre > div, .contato .form");
  if (!calmo && "IntersectionObserver" in window) {
    raiz.classList.add("js");
    const obs = new IntersectionObserver(itens => itens.forEach(it => {
      if (it.isIntersecting) { it.target.classList.add("visivel"); obs.unobserve(it.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    alvos.forEach((el, n) => {
      if (!el.style.getPropertyValue("--i")) el.style.setProperty("--i", n % 6);
      el.setAttribute("data-revela", "");
      obs.observe(el);
    });
  }

  // imagem principal da arte: sai do desfoque quando carrega
  document.querySelectorAll(".arte-principal img").forEach(img => {
    const ok = () => img.classList.add("carregou");
    img.complete ? setTimeout(ok, 30) : img.addEventListener("load", ok);
  });

  // ---------- troca de página: só entre as páginas do menu (início, works, design, ilustração, shop, sobre) ----------
  // O vermelho entra de lado, uma coluna de frases rola e para na do centro; a página nova recebe a mesma coluna e termina o efeito.
  // Entre trabalhos (lista -> arte, anterior/próxima) a troca é normal, sem efeito.
  const troca = document.querySelector(".troca");
  const FRASES = EN
    ? ["One more line.", "Paint on the wall.", "Hold the spray.", "Pencil in hand.", "Turning the page.", "Just one more sketch."]
    : ["Mais um traço.", "Tinta na parede.", "Segura o spray.", "Lápis na mão.", "Virando a página.", "Só mais um rabisco."];
  const MENU = ["/", "/works/", "/design/", "/ilustracao/", "/shop/", "/sobre/"];
  const doMenu = p => MENU.includes(p.replace(/^\/en(?=\/)/, "").replace(/index\.html$/, ""));
  if (raiz.classList.contains("com-troca")) setTimeout(() => raiz.classList.remove("com-troca"), 1250);
  if (troca && !calmo && window.shoguRolo) {
    document.addEventListener("click", ev => {
      const a = ev.target.closest("a[href]");
      if (!a || ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      if ((a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return;
      if (url.pathname === location.pathname && url.search === location.search) return;   // âncora na mesma página
      if (!doMenu(location.pathname) || !doMenu(url.pathname)) return;                     // fora do menu: troca normal
      ev.preventDefault();
      const ultima = sessionStorage.getItem("shogu-ultima");
      const opcoes = FRASES.filter(f => f !== ultima);
      const frase = opcoes[Math.floor(Math.random() * opcoes.length)];
      // coluna com 11 linhas da mesma frase; a do meio (posição 5) é a que fica e cresce
      const lista = Array(11).fill(frase);
      sessionStorage.setItem("shogu-troca", JSON.stringify({ l: lista, c: 5 }));
      sessionStorage.setItem("shogu-ultima", frase);
      window.shoguRolo(lista, 5);
      troca.querySelector(".troca-rolo").style.setProperty("--de", Math.random() < .5 ? "4.3em" : "-4.3em");   // de baixo ou de cima
      troca.classList.add("cobre");
      setTimeout(() => { location.href = url.href; }, 800);
    });
    // voltar pelo navegador pode reabrir a página como estava: tira a tela
    addEventListener("pageshow", ev => { if (ev.persisted) { troca.classList.remove("cobre"); raiz.classList.remove("com-troca"); } });
  }

  // ---------- listas de trabalhos: no hover a arte aparece em tela cheia atrás ----------
  const fundo = document.querySelector(".lista-fundo");
  if (fundo && matchMedia("(hover: hover) and (min-width: 861px)").matches) {
    const camadas = new Map();
    let atual = null;
    const mostra = link => {
      const src = link.dataset.fundo;
      let img = camadas.get(src);
      if (!img) { img = new Image(); img.alt = ""; img.decoding = "async"; img.src = src; fundo.append(img); camadas.set(src, img); void img.offsetWidth; }
      if (atual && atual !== img) atual.classList.remove("ativa");
      img.classList.add("ativa"); atual = img;
      fundo.classList.add("ligado");
    };
    const esconde = () => { fundo.classList.remove("ligado"); if (atual) atual.classList.remove("ativa"); atual = null; };
    document.querySelectorAll(".trabalho[data-fundo]").forEach(l => {
      l.addEventListener("pointerenter", () => mostra(l));
      l.addEventListener("focus", () => mostra(l));
      l.addEventListener("blur", esconde);
    });
    document.querySelector(".lista-trabalhos").addEventListener("pointerleave", esconde);
  }

  // ---------- últimos posts do Instagram (insta.json, atualizado 1 vez por dia pelo GitHub) ----------
  const insta = document.querySelector("[data-insta]");
  if (insta) {
    fetch("/insta.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null).then(d => {
      const posts = d && d.posts || [];
      if (!posts.length) return;
      const grade = insta.querySelector("[data-insta-grade]");
      posts.forEach((p, i) => {
        const a = document.createElement("a");
        a.className = "insta-post" + (p.video ? " insta-video" : "");
        a.href = p.link; a.target = "_blank"; a.rel = "noopener";
        a.style.setProperty("--i", i);
        a.setAttribute("aria-label", (EN ? "Instagram post: " : "Post no Instagram: ") + (p.legenda || ""));
        const img = new Image();
        img.src = p.img; img.alt = p.legenda || ""; img.loading = "lazy"; img.decoding = "async";
        a.append(img);
        grade.append(a);
      });
      insta.hidden = false;
    }).catch(() => {});
  }

  // ---------- filtros da página Design ----------
  const grade = document.querySelector("[data-grade]");
  document.querySelectorAll(".filtro").forEach(b => b.addEventListener("click", () => {
    document.querySelectorAll(".filtro").forEach(x => x.classList.toggle("ativo", x === b));
    const f = b.dataset.f;
    let n = 0;
    grade.querySelectorAll("[data-c]").forEach(c => {
      const mostra = f === "tudo" || c.dataset.c.split(" ").includes(f);
      c.hidden = !mostra;
      c.classList.remove("filtrando");
      if (mostra && !calmo) { void c.offsetWidth; c.style.setProperty("--n", n++); c.classList.add("filtrando"); }
    });
  }));

  // ---------- zoom em tela cheia: clique aproxima no ponto, mover o mouse passeia ----------
  const zoom = document.querySelector("dialog.zoom");
  if (zoom) {
    const palco = zoom.querySelector(".zoom-palco");
    const zimg = palco.querySelector("img");
    const origem = e => {
      const r = zimg.getBoundingClientRect();
      const x = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
      const y = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100));
      zimg.style.transformOrigin = `${x}% ${y}%`;
    };
    document.querySelectorAll("[data-zoom]").forEach(b => b.addEventListener("click", () => {
      zimg.src = b.dataset.zoom;
      zimg.alt = b.dataset.legenda || "";
      zoom.querySelector(".zoom-legenda").textContent = b.dataset.legenda || "";
      palco.classList.remove("perto");
      zoom.showModal();
    }));
    palco.addEventListener("click", e => {
      if (e.target !== zimg) { zoom.close(); return; }
      origem(e);
      palco.classList.toggle("perto");
    });
    palco.addEventListener("pointermove", e => { if (palco.classList.contains("perto") && e.pointerType === "mouse") origem(e); });
    zoom.querySelector(".zoom-fechar").addEventListener("click", () => zoom.close());
  }

  // ---------- formulários: enviam direto para o e-mail (FormSubmit, grátis) ----------
  const DESTINO = "https://formsubmit.co/ajax/gupose@gmail.com";
  const MSG = EN
    ? { campos: "Please check the highlighted fields.", enviando: "Sending…", ok: "Message sent! I’ll reply to your email.", spam: "Message sent!",
        erro: 'Couldn’t send it right now. Email me at <a href="mailto:gupose@gmail.com">gupose@gmail.com</a>.' }
    : { campos: "Confere os campos marcados.", enviando: "Enviando…", ok: "Mensagem enviada! Eu respondo no seu e-mail.", spam: "Mensagem enviada!",
        erro: 'Não deu para enviar agora. Me escreve em <a href="mailto:gupose@gmail.com">gupose@gmail.com</a>.' };
  document.querySelectorAll("form[data-form]").forEach(form => {
    const status = form.querySelector(".form-status");
    const botao = form.querySelector("button[type=submit]");
    form.addEventListener("submit", async ev => {
      ev.preventDefault();
      let valido = true;
      form.querySelectorAll("[required]").forEach(campo => {
        const ruim = !campo.value.trim() || (campo.type === "email" && !/^\S+@\S+\.\S+$/.test(campo.value));
        const rotulo = campo.closest(".campo");
        rotulo.classList.remove("erro");
        if (ruim) { void rotulo.offsetWidth; rotulo.classList.add("erro"); valido = false; }
      });
      status.className = "form-status";
      if (!valido) { status.textContent = MSG.campos; status.classList.add("falhou"); return; }
      const dados = Object.fromEntries(new FormData(form));
      if (dados._honey) { form.classList.add("enviado"); status.textContent = MSG.spam; return; }
      delete dados._honey;
      dados._subject = `${form.dataset.assunto}: ${dados.nome}`;
      dados._replyto = dados.email;
      dados._template = "table";
      dados._captcha = "false";
      botao.setAttribute("aria-busy", "true");
      status.textContent = MSG.enviando;
      try {
        const r = await fetch(DESTINO, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(dados) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.success === "false" || j.success === false) throw new Error(j.message || r.status);
        form.classList.add("enviado");
        status.classList.add("ok");
        status.textContent = MSG.ok;
      } catch (err) {
        status.classList.add("falhou");
        status.innerHTML = MSG.erro;
      } finally {
        botao.removeAttribute("aria-busy");
      }
    });
  });
  // ---------- mural de adesivos da home: espalha as artes em volta do nome; arrastar, jogar e clicar para abrir ----------
  const mural = document.querySelector("[data-mural]");
  if (mural) {
    const area = mural.querySelector(".mural-adesivos");
    // sorteio: de todos os adesivos da pasta, ficam "data-quantos" por visita; só os sorteados baixam a imagem
    const todos = [...area.querySelectorAll("[data-sorteio]")];
    for (let i = todos.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [todos[i], todos[j]] = [todos[j], todos[i]]; }
    const quantos = +area.dataset.quantos || 10;
    todos.forEach((el, i) => {
      if (i >= quantos) { el.remove(); return; }
      const im = el.querySelector("img"); im.src = im.dataset.src;
    });
    const nomeEl = mural.querySelector(".mural-nome");
    const els = [...area.querySelectorAll(".adesivo")].map(el => ({ el, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, s: 1 }));
    const celular = () => innerWidth <= 860;
    const escala = () => celular() ? Math.max(.38, Math.min(.5, innerWidth / 820)) : Math.max(.55, Math.min(1.1, innerWidth / 1500));
    // (x, y) = canto do adesivo já na escala; gira e escala em volta do centro (transform-origin 0 0 no CSS)
    const tf = (o, dy = 0, dr = 0, k = 1) => {
      const w0 = o.el.offsetWidth, h0 = o.el.offsetHeight, s = o.s * k, w = w0 * o.s, h = h0 * o.s;
      return `translate(${o.x + w / 2}px,${o.y + h / 2 + dy}px) rotate(${o.r + dr}deg) scale(${s}) translate(${-w0 / 2}px,${-h0 / 2}px)`;
    };
    const desenha = o => { o.el.style.transform = tf(o); };
    const tam = o => [o.el.offsetWidth * escala(), o.el.offsetHeight * escala()];

    // posições: no computador numa elipse em volta do nome; no celular em duas faixas, acima e abaixo do nome
    const alvos = () => {
      const W = mural.clientWidth, H = mural.clientHeight, n = els.length;
      const nm = nomeEl.getBoundingClientRect(), mr = mural.getBoundingClientRect();
      const topoNome = nm.top - mr.top, baseNome = nm.bottom - mr.top;
      return els.map((o, i) => {
        const [w, h] = tam(o);
        let x, y;
        if (celular()) {
          const cima = i % 2 === 0, k = Math.floor(i / 2), col = Math.ceil(n / 2);
          x = (k + .5) / col * W - w / 2 + (Math.random() - .5) * 20;
          y = cima ? Math.max(6, topoNome - h - 8 - Math.random() * 30 - (k % 2) * 34)
                   : Math.min(H - h - 66, baseNome + 40 + Math.random() * 30 + (k % 2) * 34);
        } else {
          const ang = (i / n) * Math.PI * 2 + Math.random() * .5 - .25;
          x = W / 2 + Math.cos(ang) * W * (.38 + Math.random() * .06) - w / 2;
          y = H / 2 + Math.sin(ang) * H * (.36 + Math.random() * .06) - h / 2;
        }
        // no computador, empurra para fora enquanto cobrir mais que a borda do nome
        if (!celular()) {
          const cx = W / 2, cy = (topoNome + baseNome) / 2, nl = nm.left - mr.left, nr = nm.right - mr.left;
          for (let k = 0; k < 30; k++) {
            const sx = Math.max(0, Math.min(x + w, nr) - Math.max(x, nl)), sy = Math.max(0, Math.min(y + h, baseNome) - Math.max(y, topoNome));
            if (sx * sy < w * h * .25) break;
            const dx = (x + w / 2 - cx) * 1.6, dy = y + h / 2 - cy, d = Math.hypot(dx, dy) || 1;
            x += dx / d * 14; y += dy / d * 14;
          }
        }
        return { x: Math.min(Math.max(x, 6), W - w - 6), y: Math.min(Math.max(y, 6), H - h - 66), r: (Math.random() - .5) * 26 };
      });
    };
    const espalha = animar => alvos().forEach((a, i) => {
      const o = els[i];
      if (animar && !calmo) { o.vx = (a.x - o.x) * .09; o.vy = (a.y - o.y) * .09; o.vr = (a.r - o.r) * .09; }
      else { o.x = a.x; o.y = a.y; o.r = a.r; desenha(o); }
    });

    // entrada: um adesivo colado por vez, depois da abertura e da troca de página
    let comecou = false;
    const comeca = () => {
      if (comecou) return; comecou = true;
      els.forEach((o, i) => { o.s = escala(); o.el.style.zIndex = i + 1; });
      espalha(false);
      mural.classList.add("pronto");
      if (calmo) return;
      els.forEach((o, i) => o.el.animate([
        { transform: tf(o, -40, -12, 1.25), opacity: 0 },
        { transform: tf(o, 0, 0, .97), opacity: 1, offset: .75 },
        { transform: tf(o), opacity: 1 }],
        { duration: 400, delay: 200 + i * 80, easing: "cubic-bezier(0.16,1,0.3,1)", fill: "backwards" }));
    };
    const tenta = () => {
      if (raiz.classList.contains("com-intro")) return;
      setTimeout(comeca, raiz.classList.contains("com-troca") ? 900 : 0);
    };
    new MutationObserver(tenta).observe(raiz, { attributes: true, attributeFilter: ["class"] });
    const imgs = [...area.querySelectorAll("img")].filter(im => !im.complete);
    // espera as imagens e a fonte do nome (com a fonte reserva o nome tem outro tamanho)
    Promise.all([...imgs.map(im => new Promise(ok => { im.onload = im.onerror = ok; })), document.fonts ? document.fonts.ready : 0]).then(tenta);

    // arrastar e jogar: inércia, atrito e quique nas bordas; clique sem arrastar abre a arte
    let pego = null, topoZ = 50, andou = 0, ult = null;
    area.addEventListener("pointerdown", ev => {
      const el = ev.target.closest(".adesivo"); if (!el || !comecou) return;
      ev.preventDefault();
      pego = els.find(o => o.el === el); andou = 0;
      pego.dx = ev.clientX - pego.x; pego.dy = ev.clientY - pego.y; pego.vx = pego.vy = pego.vr = 0;
      el.style.zIndex = ++topoZ; el.classList.add("pegando"); pego.s = escala() * 1.06; desenha(pego);
      ult = { x: ev.clientX, y: ev.clientY, t: performance.now() };
      el.setPointerCapture(ev.pointerId);
    });
    area.addEventListener("pointermove", ev => {
      if (!pego) return;
      const agora = performance.now(), dt = Math.max(8, agora - ult.t);
      pego.vx = (ev.clientX - ult.x) / dt * 16; pego.vy = (ev.clientY - ult.y) / dt * 16;
      andou += Math.abs(ev.clientX - ult.x) + Math.abs(ev.clientY - ult.y);
      pego.x = ev.clientX - pego.dx; pego.y = ev.clientY - pego.dy; pego.r += pego.vx * .08;
      ult = { x: ev.clientX, y: ev.clientY, t: agora }; desenha(pego); anda();
    });
    const solta = () => {
      if (!pego) return;
      pego.el.classList.remove("pegando"); pego.s = escala();
      if (calmo) { pego.vx = pego.vy = 0; } pego.vr = pego.vx * .3; desenha(pego); pego = null; anda();
    };
    area.addEventListener("pointerup", solta); area.addEventListener("pointercancel", solta);
    area.addEventListener("click", ev => { if (andou > 6) ev.preventDefault(); }, true);

    // física só roda enquanto algo se mexe
    let rodando = false;
    const anda = () => { if (!rodando) { rodando = true; requestAnimationFrame(passo); } };
    const passo = () => {
      const W = mural.clientWidth, H = mural.clientHeight; let vivo = false;
      for (const o of els) {
        if (o === pego || Math.abs(o.vx) + Math.abs(o.vy) + Math.abs(o.vr) < .05) continue;
        vivo = true;
        o.x += o.vx; o.y += o.vy; o.r += o.vr; o.vx *= .92; o.vy *= .92; o.vr *= .88;
        const [w, h] = tam(o);
        if (o.x < -w * .3 || o.x > W - w * .7) { o.vx *= -.6; o.x = Math.min(Math.max(o.x, -w * .3), W - w * .7); }
        if (o.y < -h * .3 || o.y > H - h * .7) { o.vy *= -.6; o.y = Math.min(Math.max(o.y, -h * .3), H - h * .7); }
        desenha(o);
      }
      if (vivo || pego) requestAnimationFrame(passo); else rodando = false;
    };
    mural.querySelector("[data-baguncar]").addEventListener("click", () => { if (comecou) { espalha(true); anda(); } });
    let largura = innerWidth;
    addEventListener("resize", () => {
      if (!comecou || innerWidth === largura) return;   // no celular a barra do navegador muda só a altura: não reespalha
      largura = innerWidth; els.forEach(o => { o.s = escala(); }); espalha(false);
    });
  }
  // ---------- estudos como sketchbook: monta um caderno de páginas a partir da grade do tema ----------
  const estudo = document.querySelector(".estudo[data-caderno]");
  if (estudo) {
    const T = EN ? { cad: "Sketchbook", grade: "Grid", abrir: "Open →", virar: "Turn →", voltar: "← Back", capa: "Cover", fim: "End",
                     pg: "Page", pgs: "Pages", de: "of", dica: "Click a drawing to zoom in", acabou: "End of the sketchbook." }
                 : { cad: "Caderno", grade: "Grade", abrir: "Abrir →", virar: "Virar →", voltar: "← Voltar", capa: "Capa", fim: "Fim",
                     pg: "Página", pgs: "Páginas", de: "de", dica: "Clique num desenho para ampliar", acabou: "Fim do caderno." };
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    // cada desenho da grade vira uma página; o rótulo é a legenda ou o título da seção
    const PAGS = [...estudo.querySelectorAll(".estudo-fig .arte-extra")].map(b => {
      const sec = b.closest(".estudo-secao").querySelector(".sub");
      const cap = b.closest(".estudo-fig").querySelector("figcaption");
      return { b, src: b.querySelector("img").getAttribute("src"), alt: b.querySelector("img").alt,
               sec: sec ? sec.textContent : "", leg: cap ? cap.textContent : "" };
    });
    const n = PAGS.length;
    const rotulo = (x, i) => {
      const [a, ...r] = x.sec.split(":");
      const txt = x.leg ? (x.sec ? `<b>${esc(x.sec)}</b> · ${esc(x.leg)}` : esc(x.leg)) : r.length ? `<b>${esc(a)}</b> · ${esc(r.join(":").trim())}` : `<b>${esc(x.sec)}</b>`;
      return `<span>${txt}</span><span>${String(i + 1).padStart(2, "0")}</span>`;
    };
    const pag = i => `<div class="cad-pagina cad-papel"><figure style="--g:${(i % 3 - 1) * 1.2}deg"><span class="cad-fita" style="--f:${i % 2 ? 4 : -3}deg"></span>`
      + `<img data-src="${PAGS[i].src}" alt="${esc(PAGS[i].alt)}" data-i="${i}"></figure><div class="cad-rotulo">${rotulo(PAGS[i], i)}</div></div>`;
    const texto = estudo.querySelector(".estudo-texto");
    const faces = [[`<div class="cad-capa"><img src="/assets/img/shg.png" alt=""><h2>${esc(estudo.dataset.capaTitulo)}</h2><p>Sketchbook · ${n} ${T.pgs.toLowerCase()}</p></div>`,
                    `<div class="cad-guarda"><p>${texto ? esc(texto.textContent) : ""}</p><small>${T.dica}</small></div>`]];
    for (let i = 0; i < n; i += 2) faces.push([pag(i), i + 1 < n ? pag(i + 1) : `<div class="cad-papel"></div>`]);
    faces.push([`<div class="cad-guarda"><p>${T.acabou}</p><small>${n} ${T.pgs.toLowerCase()}</small></div>`, `<div class="cad-contracapa"></div>`]);

    const caixa = document.createElement("div");
    caixa.className = "caderno";
    caixa.innerHTML = `<div class="caderno-janela"><div class="caderno-livro"></div></div>
      <div class="caderno-controles"><button type="button" data-ant>${T.voltar}</button><span class="caderno-pg" aria-live="polite"></span><button type="button" data-prox>${T.abrir}</button></div>`;
    const troca = document.createElement("div");
    troca.className = "caderno-troca";
    troca.innerHTML = `<button type="button" data-modo="caderno">${T.cad}</button><button type="button" data-modo="grade">${T.grade}</button>`;
    const cabeca = estudo.querySelector(".estudo-cabeca");
    cabeca.after(troca, caixa);

    const livro = caixa.querySelector(".caderno-livro");
    const folhas = faces.map(([f, v]) => {
      const el = document.createElement("div");
      el.className = "folha";
      el.innerHTML = `<div class="face frente">${f}</div><div class="face verso">${v}</div>`;
      livro.appendChild(el);
      el.addEventListener("transitionend", ev => { if (ev.target === el && ev.propertyName === "transform") { delete el.dataset.girando; pilha(); } });
      return el;
    });
    const total = folhas.length;
    let atual = 0, lado = "dir";
    const celular = () => matchMedia("(max-width: 700px)").matches;
    const calmo = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
    // viradas à esquerda (a última por cima), não viradas à direita (a próxima por cima); a que gira fica acima de todas
    function pilha() { folhas.forEach((f, i) => { if (!f.dataset.girando) f.style.zIndex = i < atual ? i + 1 : total - i; }); }
    // só carrega as imagens das folhas perto da aberta
    function carrega() {
      for (let i = Math.max(0, atual - 2); i <= Math.min(total - 1, atual + 2); i++)
        folhas[i].querySelectorAll("img[data-src]").forEach(im => { im.src = im.dataset.src; im.removeAttribute("data-src"); });
    }
    function vira(i, pra_frente) {
      const f = folhas[i];
      f.dataset.girando = "1";
      f.style.zIndex = 500;
      f.classList.toggle("virada", pra_frente);
      if (calmo()) { delete f.dataset.girando; pilha(); }
    }
    const ant = caixa.querySelector("[data-ant]"), prox = caixa.querySelector("[data-prox]"), pg = caixa.querySelector(".caderno-pg");
    function mostra() {
      if (atual === 0) livro.dataset.pos = "fechado"; else if (atual === total) livro.dataset.pos = "fim"; else delete livro.dataset.pos;
      livro.dataset.lado = lado;
      ant.disabled = atual === 0; prox.disabled = atual === total;
      prox.textContent = atual === 0 ? T.abrir : T.virar;
      const esq = 2 * (atual - 1), dir = 2 * atual - 1;
      if (atual === 0) pg.textContent = T.capa;
      else if (atual === total) pg.textContent = T.fim;
      else if (celular()) { const p = lado === "esq" ? esq : dir; pg.textContent = p >= 1 && p <= n ? `${T.pg} ${p} ${T.de} ${n}` : ""; }
      else pg.textContent = esq < 1 ? `${T.pg} 1 ${T.de} ${n}` : dir > n ? `${T.pg} ${n} ${T.de} ${n}` : `${T.pgs} ${esq}–${dir} ${T.de} ${n}`;
      carrega();
    }
    function frente() {
      if (celular() && lado === "esq" && atual > 0 && atual < total) { lado = "dir"; return mostra(); }
      if (atual >= total) return;
      vira(atual, true); atual++; lado = "esq"; mostra();
    }
    function tras() {
      if (celular() && lado === "dir" && atual > 0 && atual < total) { lado = "esq"; return mostra(); }
      if (atual <= 0) return;
      atual--; vira(atual, false); lado = "dir"; mostra();
    }
    prox.addEventListener("click", frente); ant.addEventListener("click", tras);
    // clique no desenho abre o zoom do site (o mesmo botão da grade); no resto da página, vira
    livro.addEventListener("click", ev => {
      const im = ev.target.closest("img[data-i]");
      if (im) return PAGS[+im.dataset.i].b.click();
      const face = ev.target.closest(".face"); if (!face) return;
      face.classList.contains("verso") ? tras() : frente();
    });
    addEventListener("keydown", ev => {
      if (!estudo.classList.contains("modo-caderno") || document.querySelector("dialog[open]") || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
      if (ev.key === "ArrowRight") frente();
      if (ev.key === "ArrowLeft") tras();
    });
    let x0 = null;
    livro.addEventListener("touchstart", ev => { x0 = ev.touches[0].clientX; }, { passive: true });
    livro.addEventListener("touchend", ev => {
      if (x0 === null) return;
      const dx = ev.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) (dx < 0 ? frente : tras)();
    });
    // caderno ou grade (a escolha fica guardada)
    const modo = m => {
      estudo.classList.toggle("modo-caderno", m === "caderno");
      troca.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.modo === m));
      try { localStorage.setItem("shogu-estudos", m); } catch (e) {}
    };
    troca.addEventListener("click", ev => { const b = ev.target.closest("button"); if (b) modo(b.dataset.modo); });
    let salvo = "caderno";
    try { salvo = localStorage.getItem("shogu-estudos") || "caderno"; } catch (e) {}
    modo(salvo);
    pilha(); mostra();
  }
})();
