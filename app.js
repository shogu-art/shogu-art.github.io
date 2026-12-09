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
      // coluna com 11 frases; a escolhida fica no meio (posição 5) e as outras se repetem em volta
      const resto = FRASES.filter(f => f !== frase).sort(() => Math.random() - .5);
      const lista = Array.from({ length: 11 }, (_, i) => i === 5 ? frase : resto[(i + (i > 5 ? -1 : 0)) % resto.length]);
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
})();
