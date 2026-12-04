// Portfólio Shogu: abertura, menu, relógio, entradas ao rolar, filtros, zoom das artes e formulários.
(() => {
  const raiz = document.documentElement;
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;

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
  const alvos = document.querySelectorAll(".peca, .cartao, .mosaico-item, .video, .arte-extra, .secao-cabeca, .shop-bloco, .redes li, .sobre > div, .contato .form");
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

  // ---------- filtros da página Design ----------
  const grade = document.querySelector("[data-grade]");
  document.querySelectorAll(".filtro").forEach(b => b.addEventListener("click", () => {
    document.querySelectorAll(".filtro").forEach(x => x.classList.toggle("ativo", x === b));
    const f = b.dataset.f;
    let n = 0;
    grade.querySelectorAll(".cartao").forEach(c => {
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
  const EN = raiz.lang === "en";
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
