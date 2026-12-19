/* =========================================================
   GLOBAL SELLER — Área de membros (SPA em JS puro)
   ========================================================= */
(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const view = $("#view");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------------- STATE ---------------- */
  const STORE_KEY = "globalseller_state_v2";
  const defaults = () => ({
    done: { fundamentos: [0, 1, 2, 3, 4], estrutura: [0, 1, 2, 3, 4], moedas: [0, 1, 2] },
    notes: {}, likedPosts: [], posts: [], notifRead: false, reminders: [],
    market: STUDENT.market, calc: null,
    settings: { autoplay: true, emails: true, reminders: true },
  });
  let state;
  try { state = { ...defaults(), ...(JSON.parse(localStorage.getItem(STORE_KEY)) || {}) }; } catch { state = defaults(); }
  let _supaProgTimer = null;
  const save = () => {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
    if (window.NC_SUPA && state.currentEmail) {
      clearTimeout(_supaProgTimer);
      _supaProgTimer = setTimeout(() => window.NC_SUPA.saveProgress(state.currentEmail, state), 600);
    }
  };

  /* ---------------- ADMIN & OVERRIDES ---------------- */
  const ADMIN_EMAIL = "adm@gmail.com";
  const ADMIN_PASS = "nomadclass2026k";
  const ADMIN_STORE_KEY = "nomadclass_admin_v1";
  const DEFAULT_DATA = {
    modules: JSON.parse(JSON.stringify(MODULES)),
    products: JSON.parse(JSON.stringify(PRODUCTS)),
  };
  let adminData;
  try { adminData = JSON.parse(localStorage.getItem(ADMIN_STORE_KEY)) || {}; } catch { adminData = {}; }
  if (!Array.isArray(adminData.users)) {
    adminData.users = [
      { id: "u-mariana", name: "Mariana Alves", email: "mariana@email.com", pass: "nomadclass", role: "Aluna Nomad Class" },
    ];
  }
  if (!Array.isArray(adminData.prompts)) {
    adminData.prompts = [
      { id: "pr-1", title: "Review natural estilo amigo", target: "Roteiro Viral", text: "Crie um roteiro natural, sem parecer propaganda, mostrando o produto no dia a dia com gancho forte nos primeiros 2 segundos." },
      { id: "pr-2", title: "POV viral para UK/US", target: "Headline", text: "Gere headlines curtas em formato POV focadas em curiosidade e desejo imediato para o público nativo." },
    ];
  }
  const saveAdminData = (scope = "all") => {
    localStorage.setItem(ADMIN_STORE_KEY, JSON.stringify(adminData));
    const supa = window.NC_SUPA;
    if (!supa || supa.status !== "connected") return;
    if (scope === "all" || scope === "modules") supa.syncModules(MODULES).catch(() => {});
    if (scope === "all" || scope === "products") supa.syncProducts(PRODUCTS).catch(() => {});
    if (scope === "all" || scope === "prompts") supa.syncPrompts(adminData.prompts).catch(() => {});
    if (scope === "all" || scope === "users") supa.syncUsers(adminData.users).catch(() => {});
  };
  const applyAdminOverrides = () => {
    if (Array.isArray(adminData.modules) && adminData.modules.length) {
      MODULES.length = 0;
      MODULES.push(...JSON.parse(JSON.stringify(adminData.modules)));
    }
    if (Array.isArray(adminData.products) && adminData.products.length) {
      PRODUCTS.length = 0;
      PRODUCTS.push(...JSON.parse(JSON.stringify(adminData.products)));
    }
  };
  applyAdminOverrides();
  const isAdmin = () => (state.currentEmail || "").trim().toLowerCase() === ADMIN_EMAIL;

  async function hydrateFromSupabase() {
    const supa = window.NC_SUPA;
    if (!supa) return;
    const remote = await supa.fetchAll();
    if (!remote || supa.status !== "connected") {
      if (!$("#app").hidden && location.hash.startsWith("#/adm")) router();
      return;
    }

    if (remote.mods?.length) {
      adminData.modules = remote.mods.map((m) => ({
        id: m.id, num: m.num, title: m.title, subtitle: m.subtitle,
        mentor: m.mentor || "murilo", about: m.about || "",
        lessons: m.lessons || [], resources: m.resources || [],
      }));
    } else {
      await supa.syncModules(MODULES).catch(() => {});
    }

    if (remote.prods?.length) {
      adminData.products = remote.prods.map((p) => ({
        id: p.id, name: p.name, cat: p.cat, price: Number(p.price),
        img: p.img, creator: p.creator, sales: Number(p.sales),
        views: Number(p.views), likes: Number(p.likes), ad: Boolean(p.ad),
        hook: p.hook, angle: p.angle, why: p.why || [],
      }));
    } else {
      await supa.syncProducts(PRODUCTS).catch(() => {});
    }

    if (remote.prompts?.length) {
      adminData.prompts = remote.prompts.map((p) => ({
        id: p.id, title: p.title, target: p.target, text: p.text,
      }));
    } else if (adminData.prompts.length) {
      await supa.syncPrompts(adminData.prompts).catch(() => {});
    }

    if (remote.users?.length) {
      const nonAdm = remote.users.filter((u) => !u.is_admin);
      if (nonAdm.length) {
        adminData.users = nonAdm.map((u) => ({
          id: u.id, name: u.name, email: u.email, pass: u.password, role: u.role,
        }));
      }
    } else if (adminData.users.length) {
      await supa.syncUsers(adminData.users).catch(() => {});
    }

    localStorage.setItem(ADMIN_STORE_KEY, JSON.stringify(adminData));
    applyAdminOverrides();
    if (!$("#app").hidden) {
      syncStudent();
      renderSideCard();
      router();
    }
  }

  /* ---------------- HELPERS ---------------- */
  const getModule = (id) => MODULES.find((m) => m.id === id);
  const coverOf = (m) => COVERS[m.id] || HERO_IMAGE;
  const posterOf = (m) => (typeof POSTERS !== "undefined" && POSTERS[m.id]) || coverOf(m);
  const bg = (url) => `background-image:url('${url}')`;
  const isLocked = (m) => Boolean(LOCKED[m.id]);
  const isDone = (m, i) => (state.done[m.id] || []).includes(i);
  const modProgress = (m) => { const total = m.lessons.length, done = (state.done[m.id] || []).length; return { total, done, pct: Math.round((done / total) * 100) }; };
  const totals = () => {
    const total = MODULES.reduce((a, m) => a + m.lessons.length, 0);
    const done = MODULES.reduce((a, m) => a + (state.done[m.id] || []).length, 0);
    return { total, done, pct: Math.round((done / total) * 100) };
  };
  const pending = () => MODULES.filter((m) => !isLocked(m)).flatMap((m) => m.lessons.map((l, i) => ({ m, i, l })).filter((x) => !isDone(m, x.i)));
  const nextUp = () => pending()[0] || { m: MODULES[0], i: 0, l: MODULES[0].lessons[0] };
  const firstPending = (m) => Math.max(0, m.lessons.findIndex((_, k) => !isDone(m, k)));
  const toSec = (d) => { const p = String(d).split(":").map(Number); return p.length === 2 && !p.some(isNaN) ? p[0] * 60 + p[1] : 0; };
  const fmtDur = (s) => { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? `${h}h ${String(m).padStart(2, "0")}min` : `${m}min`; };
  const modDuration = (m) => fmtDur(m.lessons.reduce((a, l) => a + toSec(l.duration), 0));
  const watchedHours = () => MODULES.reduce((a, m) => a + m.lessons.reduce((b, l, i) => b + (isDone(m, i) ? toSec(l.duration) : 0), 0), 0) / 3600;
  const market = () => MARKETS.find((m) => m.code === state.market) || MARKETS[0];
  const upcoming = () => LIVES.filter((l) => new Date(l.date) > new Date());
  const dayMonth = (d) => ({ day: d.getDate(), mon: d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "") });
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const when = (d) => cap(`${d.toLocaleDateString("pt-BR", { weekday: "long" })}, ${d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`);
  const pad = (n) => String(n).padStart(2, "0");
  const portrait = (m, cls = "") => `<span class="portrait ${cls}">${m.initials}<img src="${m.photo}" alt="${esc(m.name)}" onerror="this.remove()"></span>`;
  const bar = (pct) => `<div class="bar"><span data-w="${pct}"></span></div>`;
  const ring = (pct, size = 56, stroke = 5) => {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r;
    return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}"><circle class="ring-bg" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}"/><circle class="ring-fg" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c}" data-off="${c * (1 - pct / 100)}"/></svg><div class="ring-label"><b>${pct}%</b></div></div>`;
  };
  const animate = (root = document) => requestAnimationFrame(() => setTimeout(() => {
    $$(".bar > span[data-w]", root).forEach((el) => (el.style.width = el.dataset.w + "%"));
    $$(".ring-fg[data-off]", root).forEach((el) => (el.style.strokeDashoffset = el.dataset.off));
  }, 50));
  const spark = (vals, id) => {
    const w = 160, h = 60, max = Math.max(...vals), min = Math.min(...vals);
    const pts = vals.map((v, i) => [(i / (vals.length - 1)) * w, h - 8 - ((v - min) / (max - min || 1)) * (h - 22)]);
    const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    return `<svg class="stat-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs><linearGradient id="sp${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8c979" stop-opacity=".45"/><stop offset="1" stop-color="#e8c979" stop-opacity="0"/></linearGradient></defs><path d="${d} L${w} ${h} L0 ${h}Z" fill="url(#sp${id})"/><path d="${d}" fill="none" stroke="#e8c979" stroke-width="2"/></svg>`;
  };
  const sectionHead = (title, ic, right = "") => `<div class="section-head"><h2>${ic ? icon(ic, 20) : ""}${title}</h2>${right}</div>`;
  const railNav = (id) => `<div class="rail-nav"><button data-rail="${id}" data-dir="-1" aria-label="Anterior">${icon("chevronLeft", 18)}</button><button data-rail="${id}" data-dir="1" aria-label="Próximo">${icon("chevronRight", 18)}</button></div>`;

  function toast(title, text = "", ic = "check") {
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = `<div class="t-ic">${icon(ic, 17)}</div><div><b>${title}</b>${text ? `<small>${text}</small>` : ""}</div>`;
    $("#toasts").appendChild(el);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 400); }, 3500);
  }

  /* ---------------- LOGO ---------------- */
  // Símbolo: o N de Nomad com a diagonal em forma de agulha de bússola apontando o Norte.
  const LOGO_MARK = `<img class="logo-mark" src="assets/logo-nc.png" alt="Nomad Class" />`;
  const brandHTML = () => `${LOGO_MARK}<span class="wordmark"><b>NOMAD</b><i>CLASS</i></span>`;

  /* ---------------- COMPONENTS ---------------- */
  function moduleCard(m) {
    const p = modProgress(m), locked = isLocked(m), mentor = MENTORS[m.mentor];
    return `<a class="mcard ${locked ? "locked" : ""}" href="${locked ? "#" : `#/aula/${m.id}/${firstPending(m)}`}" ${locked ? `data-locked="${m.id}"` : ""}>
      <div class="mc-cover">
        <div class="cover-img" style="${bg(coverOf(m))}"></div>
        <div class="mc-badges"><span class="badge">Módulo ${m.num}</span>${p.pct === 100 ? `<span class="badge badge-gold">${icon("check", 13)} Concluído</span>` : locked ? `<span class="badge">${LOCKED[m.id]}</span>` : p.done ? `<span class="badge badge-gold">Em andamento</span>` : ""}</div>
        ${locked ? `<div class="mc-lock"><span>${icon("lock", 20)}</span></div>` : `<div class="mc-play">${icon("play", 20)}</div>`}
        <span class="mc-num">${m.num}</span>
      </div>
      <div class="mc-body">
        <h3>${m.title}</h3>
        <div class="mc-meta"><span>${portrait(mentor, "")}${mentor.short}</span><span>${icon("play", 11)} ${m.lessons.length} aulas</span><span>${icon("clock", 13)} ${modDuration(m)}</span></div>
        <div class="mc-prog">${bar(p.pct)}<b class="${p.pct === 100 ? "done" : ""}">${p.pct}%</b></div>
      </div>
    </a>`;
  }

  function posterCard(m) {
    const p = modProgress(m), locked = isLocked(m), mentor = MENTORS[m.mentor];
    const statusBadge = locked
      ? `<span class="pc-badge pc-locked">${icon("lock", 12)} ${LOCKED[m.id]}</span>`
      : p.pct === 100
        ? `<span class="pc-badge pc-done">${icon("check", 12)} Concluído</span>`
        : p.done
          ? `<span class="pc-badge pc-active">${p.pct}%</span>`
          : `<span class="pc-badge">${m.lessons.length} aulas</span>`;

    return `<a class="pcard ${locked ? "locked" : ""}" href="${locked ? "#" : `#/aula/${m.id}/${firstPending(m)}`}" ${locked ? `data-locked="${m.id}"` : ""}>
      <div class="pc-img" style="${bg(posterOf(m))}"></div>
      <div class="pc-shade"></div>
      <div class="pc-top">
        <span class="pc-mod">MÓDULO ${m.num}</span>
        ${statusBadge}
      </div>
      <div class="pc-hover-play">${icon(locked ? "lock" : "play", 22)}</div>
      <div class="pc-bottom">
        <span class="pc-num">${m.num}</span>
        <h3>${m.title}</h3>
        <div class="pc-meta">
          <span>${portrait(mentor)} ${mentor.short}</span>
          <i>·</i>
          <span>${modDuration(m)}</span>
        </div>
        <div class="pc-bar"><span style="width:${p.pct}%"></span></div>
      </div>
    </a>`;
  }

  function liveItem(l) {
    const d = new Date(l.date), dm = dayMonth(d), on = state.reminders.includes(l.title);
    return `<div class="live-item">
      <div class="live-date"><b>${dm.day}</b><small>${dm.mon}</small></div>
      <div class="live-info"><h4>${l.title}</h4><p>${MENTORS[l.mentor].short} · ${when(d)}</p></div>
      <button class="icon-btn ${on ? "on" : ""}" data-remind="${esc(l.title)}" aria-label="Lembrar">${icon("bell", 17)}</button>
    </div>`;
  }

  /* ---------------- VIEWS ---------------- */
  let cleanup = [];
  const onCleanup = (fn) => cleanup.push(fn);

  /* ===== INÍCIO ===== */
  function viewHome() {
    const t = totals(), nx = nextUp(), mp = modProgress(nx.m), live = upcoming()[0];
    const h = new Date().getHours(), greet = (h >= 5 && h < 12) ? "Bom dia" : (h >= 12 && h < 18) ? "Boa tarde" : "Boa noite";
    const dateStr = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
    const nextLessons = pending().slice(0, 3);

    view.innerHTML = `
      <div class="page-head">
        <div>
          <span class="eyebrow">${dateStr}</span>
          <h1>${greet}, <span class="text-gold">${STUDENT.first}</span></h1>
          <p>Você já concluiu <b style="color:var(--text)">${t.pct}% do método</b>. Faltam ${t.total - t.done} aulas para o seu certificado.</p>
        </div>
        <a href="#/metodo" class="btn btn-ghost">${icon("layers", 18)} Ver todos os módulos</a>
      </div>

      <section class="hero hero-duo">
        <div class="duo-bg" aria-hidden="true"><span class="duo-word">NOMAD</span></div>
        <div class="hero-content">
          <div class="hero-kicker"><span class="hk-dot"></span><span>NOMAD CLASS</span><i>·</i><b>TIKTOK SHOP GLOBAL</b></div>
          <h1 class="hero-headline">Domine a operação.<br /><span class="text-gold">Receba em moeda forte.</span></h1>
          <p class="hero-sub">Do zero à escala internacional em dólar, libra e euro — aplicando o método validado na nossa própria operação.</p>
          <div class="hero-currencies">
            <span class="cur-pill"><b>US$</b> USD</span>
            <span class="cur-pill"><b>£</b> GBP</span>
            <span class="cur-pill"><b>€</b> EUR</span>
            ${live ? `<a href="#/mentorias" class="meta-live"><span class="pill-live">AO VIVO</span> ${when(new Date(live.date))}</a>` : ""}
          </div>
          <a class="hero-continue" href="#/aula/${nx.m.id}/${nx.i}">
            <span class="hc-thumb" style="${bg(coverOf(nx.m))}"><span class="hc-play">${icon("play", 16)}</span></span>
            <span class="hc-info"><small>Continue de onde parou · Módulo ${nx.m.num}</small><b>${nx.l.title}</b>${bar(mp.pct)}</span>
            <span class="hc-arrow">${icon("arrowRight", 18)}</span>
          </a>
        </div>
        <div class="duo" aria-label="Murilo Vaz e Ingrid">
          <span class="duo-glow"></span><span class="duo-ring"></span>
          <figure class="duo-card duo-m">
            <div class="duo-photo" style="${bg(DUO.murilo)}"></div>
            <figcaption><b>Murilo Vaz</b><small>Cofundador</small></figcaption>
          </figure>
          <figure class="duo-card duo-i">
            <div class="duo-photo" style="background-image:url('${DUO.ingrid}'), radial-gradient(90% 60% at 50% 32%, #2c2926 0%, #171513 50%, #0a0908 100%)"></div>
            <figcaption><b>Ingrid</b><small>Cofundadora</small></figcaption>
          </figure>
          <span class="duo-amp">&amp;</span>
        </div>
      </section>

      <div class="stats">
        ${[
          { ic: "trending", v: t.pct, u: "%", l: "Progresso do método", tag: `${t.done}/${t.total}`, s: [2, 4, 5, 8, 11, 12, 13] },
          { ic: "play", v: t.done, u: "aulas", l: "Aulas concluídas", tag: "+3 semana", s: [1, 3, 4, 6, 9, 11, 13] },
          { ic: "clock", v: watchedHours().toFixed(1).replace(".", ","), u: "h", l: "Horas de conteúdo", tag: "Assistidas", s: [0.5, 1, 1.4, 2, 2.6, 3.1, 3.6] },
          { ic: "radio", v: live ? `${dayMonth(new Date(live.date)).day}` : "—", u: live ? dayMonth(new Date(live.date)).mon : "", l: "Próxima mentoria", tag: live ? new Date(live.date).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "", s: [3, 3, 4, 4, 5, 5, 6] },
        ].map((s, i) => `<div class="card stat"><div class="stat-top"><div class="stat-icon">${icon(s.ic, 20)}</div>${s.tag ? `<span class="stat-tag">${s.tag}</span>` : ""}</div><div class="stat-value">${s.v}<small>${s.u}</small></div><div class="stat-label">${s.l}</div>${spark(s.s, i)}</div>`).join("")}
      </div>

      <section class="section">
        ${sectionHead("Suas próximas aulas", "play", `<a href="#/metodo" class="see-all">Ver o método ${icon("chevronRight", 16)}</a>`)}
        <div class="continue-grid">
          ${nextLessons.map((x) => `<a class="continue-card" href="#/aula/${x.m.id}/${x.i}">
            <div class="continue-thumb" style="${bg(coverOf(x.m))}">${icon(x.l.type === "file" ? "file" : "play", 24)}${bar(modProgress(x.m).pct)}</div>
            <div class="continue-info"><small>Módulo ${x.m.num}</small><h4>${x.l.title}</h4><p>${x.l.type === "file" ? `Material · ${x.l.duration}` : `${x.l.duration} min`} · ${MENTORS[x.m.mentor].short}</p></div>
          </a>`).join("")}
        </div>
      </section>

      <section class="section">
        ${sectionHead("O Método", "layers", railNav("r1"))}
        <div class="rail" id="r1">${MODULES.map(moduleCard).join("")}</div>
      </section>

      <section class="section home-grid">
        <div class="card card-pad">
          ${sectionHead("Próximas mentorias", "radio", `<a href="#/mentorias" class="see-all">Agenda ${icon("chevronRight", 16)}</a>`)}
          ${upcoming().slice(0, 3).map(liveItem).join("")}
        </div>
        <div class="card card-pad">
          ${sectionHead("Seus mentores", "users")}
          ${Object.values(MENTORS).map((m) => `<div class="mentor-row">${portrait(m, "lg")}<div><h4>${m.name}</h4><small>${m.role}</small><p>${m.bio}</p></div></div>`).join("")}
        </div>
      </section>

      <section class="section">
        ${sectionHead("Seu mercado principal", "globe", `<span class="muted small">Usado na calculadora e nas recomendações</span>`)}
        <div class="markets">${MARKETS.map((x) => `<button class="market ${x.code === state.market ? "active" : ""}" data-market="${x.code}"><span class="sym">${x.symbol}</span><span><b>${x.name}</b><small>${x.currency} · ${x.code}</small></span></button>`).join("")}</div>
      </section>`;

    $$("[data-market]", view).forEach((b) => b.addEventListener("click", () => {
      state.market = b.dataset.market; save();
      $$("[data-market]", view).forEach((x) => x.classList.toggle("active", x === b));
      renderMarketChip();
      toast("Mercado principal atualizado", `${market().name} · ${market().currency}`, "globe");
    }));
  }

  /* ===== O MÉTODO ===== */
  function viewMethod() {
    const t = totals(), nx = nextUp();
    const phases = [
      { tag: "FASE 01 · CONTA, VPN & BASE", title: "Estrutura Inicial & Espionagem", sub: "Crie sua conta na Ucrânia, configure a VPN, cresça o perfil e encontre produtos em alta.", ids: ["ucrania", "vpn", "crescimento", "espionagem"] },
      { tag: "FASE 02 · VENDAS, VÍDEOS & SHOP", title: "Produção, Fornecedores & Ativação", sub: "Gere vendas com IA, produza vídeos vendedores, selecione fornecedores e ative o TikTok Shop.", ids: ["vendas-ia", "videos-venda", "fornecedores", "ativar-shop"] },
      { tag: "FASE 03 · ESCALA, CLONE IA & BÔNUS", title: "Ferramenta Premium, Vitrine & Escala", sub: "Domine a edição avançada, otimize sua vitrine viral, organize documentos e escale com Clone IA.", ids: ["ferramenta-videos", "vitrine-viral", "documentacao", "clone-ia", "bonus"] },
    ];

    const totalSec = MODULES.reduce((a, m) => a + m.lessons.reduce((b, l) => b + toSec(l.duration), 0), 0);
    const phasePct = (ids) => {
      const ms = ids.map(getModule).filter(Boolean);
      const tot = ms.reduce((a, m) => a + m.lessons.length, 0);
      const dn = ms.reduce((a, m) => a + (state.done[m.id] || []).length, 0);
      return { tot, dn, pct: tot ? Math.round((dn / tot) * 100) : 0 };
    };

    view.innerHTML = `
      <section class="method-hero method-hero-split">
        <div class="mh-side mh-side-right" style="${bg("assets/murilo-wide.jpg")}" aria-hidden="true"></div>
        <div class="mh-side mh-side-left" style="${bg("assets/ingrid-metodo.jpg")}" aria-hidden="true"></div>
        <div class="mh-bridge" aria-hidden="true"></div>
        <div class="mh-grid" aria-hidden="true"></div>
        <div class="mh-vignette"></div>
        <div class="mh-main">
          <div class="mh-left">
            <span class="mh-kicker">O MÉTODO · NOMAD CLASS</span>
            <h1 class="mh-title">Do zero à escala <span class="text-gold">em moeda forte.</span></h1>
            <p class="mh-desc">O passo a passo oficial de Murilo &amp; Ingrid para vender todos os dias no TikTok Shop internacional.</p>
          </div>
        </div>
      </section>

      <section class="mh-progress-strip glass">
        <div class="mhc-header">
          ${ring(t.pct, 68, 6)}
          <div>
            <small>SEU PROGRESSO NA FORMAÇÃO</small>
            <b>${t.done} de ${t.total} aulas</b>
            <span>Faltam ${t.total - t.done} aulas para o certificado</span>
          </div>
        </div>
        ${phases.map((ph, idx) => {
          const st = phasePct(ph.ids);
          const stateCls = st.pct === 100 ? "done" : st.dn > 0 ? "active" : "";
          return `<div class="mhc-step ${stateCls}">
            <span class="mhcs-num">0${idx + 1}</span>
            <div class="mhcs-info">
              <div class="mhcs-row"><b>${ph.title}</b><span>${st.pct}%</span></div>
              <div class="mhcs-bar"><i style="width:${st.pct}%"></i></div>
            </div>
          </div>`;
        }).join("")}
      </section>

      ${phases.map((ph) => {
        const list = ph.ids.map(getModule).filter(Boolean);
        return `<section class="phase-block">
          <div class="phase-head">
            <div>
              <span class="ph-tag">${ph.tag}</span>
              <h2>${ph.title}</h2>
              <p>${ph.sub}</p>
            </div>
            <span class="ph-count">${list.length} módulos</span>
          </div>
          <div class="poster-grid poster-grid-phase">
            ${list.map(posterCard).join("")}
          </div>
        </section>`;
      }).join("")}`;
  }

  /* ===== AULA ===== */
  function viewLesson(id, idx) {
    const m = getModule(id);
    if (!m) return void (location.hash = "#/metodo");
    if (isLocked(m)) { toast("Módulo bloqueado", LOCKED[m.id], "lock"); return void (location.hash = "#/metodo"); }
    const i = Math.min(Math.max(+idx || 0, 0), m.lessons.length - 1);
    const lesson = m.lessons[i], mentor = MENTORS[m.mentor], p = modProgress(m);
    const mIdx = MODULES.indexOf(m), nextModule = MODULES[mIdx + 1];
    const prev = i > 0 ? { m, i: i - 1 } : (MODULES[mIdx - 1] ? { m: MODULES[mIdx - 1], i: MODULES[mIdx - 1].lessons.length - 1 } : null);
    const next = i < m.lessons.length - 1 ? { m, i: i + 1 } : (nextModule && !isLocked(nextModule) ? { m: nextModule, i: 0 } : null);
    const href = (x) => `#/aula/${x.m.id}/${x.i}`;
    const files = m.lessons.filter((l) => l.type === "file");
    const resources = m.resources || [];
    const totalFilesCount = files.length + resources.length;
    const isFile = lesson.type === "file";
    const isHls = typeof lesson.video === "string" && /\.m3u8(\?|$)/i.test(lesson.video);
    if (window._activeHls) { try { window._activeHls.destroy(); } catch {} window._activeHls = null; }

    view.innerHTML = `
      <div class="crumbs"><a href="#/home">Início</a>${icon("chevronRight", 14)}<a href="#/metodo">O Método</a>${icon("chevronRight", 14)}<span>Módulo ${m.num} · ${m.title}</span></div>
      <div class="player-layout">
        <div>
          <div class="player" id="player">
            ${lesson.video
              ? (isHls
                ? `<video id="lessonVideo" controls autoplay playsinline preload="auto"></video>`
                : `<iframe src="${esc(lesson.video)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${esc(lesson.title)}"></iframe>`)
              : `<div class="player-poster" style="${bg(coverOf(m))}"></div>
                 <div class="player-title"><small>Módulo ${m.num} · Aula ${pad(i + 1)}</small><h3>${lesson.title}</h3></div>
                 <div class="player-center">${isFile
                   ? `<div class="file-hero"><div class="file-icon">${lesson.duration}</div><h3>${lesson.title}</h3>${lesson.file ? `<a class="btn btn-gold" href="${esc(lesson.file)}" download="Vitrine-Produtos-Virais.pdf" target="_blank" rel="noopener">${icon("download", 17)} Baixar material</a>` : `<button class="btn btn-gold" data-dl="${esc(lesson.title)}">${icon("download", 17)} Baixar material</button>`}</div>`
                   : `<button class="big-play" id="bigPlay" aria-label="Assistir">${icon("play", 32)}</button>`}</div>
                 ${isFile ? "" : `<div class="player-foot">${portrait(mentor)}<span>com ${mentor.name}</span><span style="margin-left:auto">${icon("clock", 15)}</span><span>${lesson.duration}</span></div>`}`}
          </div>

          ${lesson.video && isHls ? `
          <div class="player-speed-bar" id="speedBar">
            <span class="psb-label">${icon("clock", 14)} Velocidade da aula</span>
            <div class="psb-pills">
              ${[0.75, 1, 1.25, 1.5, 2].map((spd) => `<button type="button" class="psb-btn ${(state.playbackRate || 1) === spd ? "active" : ""}" data-speed="${spd}">${spd}x</button>`).join("")}
            </div>
          </div>` : ""}

          <div class="lesson-bar">
            <div><small>Aula ${pad(i + 1)} de ${pad(m.lessons.length)}</small><h2>${lesson.title}</h2></div>
            <div class="lesson-actions">
              ${prev ? `<a class="btn btn-ghost" href="${href(prev)}">${icon("chevronLeft", 17)} Anterior</a>` : ""}
              <button class="btn btn-gold btn-complete ${isDone(m, i) ? "done" : ""}" id="completeBtn">${icon("check", 17)}<span>${isDone(m, i) ? "Concluída" : "Marcar como concluída"}</span></button>
              ${next ? `<a class="btn btn-ghost" href="${href(next)}">Próxima ${icon("chevronRight", 17)}</a>` : ""}
            </div>
          </div>

          <div class="tabs">
            <button class="tab active" data-tab="about">${icon("book", 16)} Sobre a aula</button>
            <button class="tab" data-tab="files">${icon("file", 16)} Materiais <span class="n">${totalFilesCount}</span></button>
            <button class="tab" data-tab="comments">${icon("message", 16)} Comentários</button>
            <button class="tab" data-tab="notes">${icon("edit", 16)} Anotações</button>
          </div>
          <div class="card card-pad" id="tabPanel"></div>
        </div>

        <aside class="card modules-side">
          <div class="ms-head"><div id="msRing">${ring(p.pct)}</div><div><small>Módulo ${m.num}</small><h3>${m.title}</h3><p id="msCount">${p.done} de ${p.total} aulas · ${modDuration(m)}</p></div></div>
          <div class="ms-list">
            ${m.lessons.map((l, k) => `<a class="ls-item ${k === i ? "current" : ""} ${isDone(m, k) ? "done" : ""}" href="#/aula/${m.id}/${k}" data-k="${k}">
              <span class="ls-idx">${isDone(m, k) ? icon("check", 13) : l.type === "file" ? icon("file", 12) : k + 1}</span><span class="t">${l.title}</span><span class="d">${l.duration}</span></a>`).join("")}
          </div>
          ${nextModule ? `<div class="ms-next"><a href="${isLocked(nextModule) ? "#" : `#/aula/${nextModule.id}/0`}" ${isLocked(nextModule) ? `data-locked="${nextModule.id}"` : ""}><span class="thumb" style="${bg(coverOf(nextModule))}"></span><span style="flex:1;min-width:0"><small>Próximo módulo</small><b>${nextModule.num} · ${nextModule.title}</b></span>${icon(isLocked(nextModule) ? "lock" : "chevronRight", 16)}</a></div>` : ""}
        </aside>
      </div>`;

    if (isHls) {
      const vid = $("#lessonVideo");
      const savedRate = state.playbackRate || 1;
      const applyRate = (r) => {
        if (vid) vid.playbackRate = r;
        state.playbackRate = r;
        save();
        $$("#speedBar .psb-btn").forEach((b) => b.classList.toggle("active", parseFloat(b.dataset.speed) === r));
      };
      $$("#speedBar .psb-btn").forEach((b) => b.addEventListener("click", () => applyRate(parseFloat(b.dataset.speed))));

      if (vid) {
        vid.playbackRate = savedRate;
        if (window.Hls && window.Hls.isSupported()) {
          const hls = new window.Hls({ enableWorker: true, startFragPrefetch: true, maxBufferLength: 10, maxMaxBufferLength: 20 });
          hls.loadSource(lesson.video);
          hls.attachMedia(vid);
          hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
            vid.playbackRate = state.playbackRate || 1;
            vid.play().catch(() => {});
          });
          window._activeHls = hls;
        } else if (vid.canPlayType("application/vnd.apple.mpegurl")) {
          vid.src = lesson.video;
          vid.addEventListener("loadedmetadata", () => {
            vid.playbackRate = state.playbackRate || 1;
            vid.play().catch(() => {});
          }, { once: true });
        }
      }
    }
    setTimeout(() => $(".ls-item.current", view)?.scrollIntoView({ block: "nearest" }), 60);
    $("#bigPlay")?.addEventListener("click", () => toast("Vídeo em breve", "O link desta aula será adicionado em breve.", "info"));

    const cmt = (c) => `<div class="comment"><span class="avatar ${c.mentor ? "" : "dark"} round">${c.i}</span><div class="comment-body"><b>${c.n}${c.mentor ? `<span class="role">MENTOR</span>` : ""}<small>${c.t}</small></b><p>${c.x}</p><div class="comment-actions"><button data-like>${icon("heart", 14)} <span>${c.l}</span></button><button>${icon("message", 14)} Responder</button></div></div></div>`;
    const tabs = {
      about: () => `<div class="prose"><p>${m.about}</p>
        <h4>Neste módulo</h4><ul class="check-list">${m.lessons.map((l) => `<li>${icon("check", 16)} ${l.title}</li>`).join("")}</ul>
        <h4>Quem conduz</h4><div class="mentor-chip">${portrait(mentor)}<div><b>${mentor.name}</b><small>${mentor.role}</small></div></div></div>`,
      files: () => totalFilesCount
        ? `${resources.map((r) => `<div class="file-row"><span class="f-badge">${esc(r.tag || "LINK")}</span><div><b>${esc(r.title)}</b><small>Módulo ${m.num} · ${m.title}</small></div><a class="btn btn-gold btn-sm" href="${esc(r.url)}" target="_blank" rel="noopener">${icon("chevronRight", 14)} Acessar</a></div>`).join("")}${files.map((f) => `<div class="file-row"><span class="f-badge">${f.duration}</span><div><b>${f.title}</b><small>Módulo ${m.num} · ${m.title}</small></div>${f.file ? `<a class="btn btn-gold btn-sm" href="${esc(f.file)}" download="Vitrine-Produtos-Virais.pdf" target="_blank" rel="noopener">${icon("download", 15)} Baixar</a>` : `<button class="btn btn-ghost btn-sm" data-dl="${esc(f.title)}">${icon("download", 15)} Baixar</button>`}</div>`).join("")}`
        : `<p class="muted">Este módulo não tem materiais extras. Veja a biblioteca completa em <a class="link" href="#/materiais">Materiais</a>.</p>`,
      comments: () => `
        <div class="composer"><span class="avatar dark round">${STUDENT.initials}</span><div class="composer-box"><textarea id="cmtInput" placeholder="Compartilhe uma dúvida ou insight sobre esta aula…"></textarea>
        <div class="composer-foot"><span>Os mentores respondem em até 48h úteis</span><button class="btn btn-gold btn-sm" id="cmtSend">${icon("send", 15)} Publicar</button></div></div></div>
        <div id="cmtList">${[
          { n: "Carolina Mendes", i: "CM", t: "há 2 h", x: "Apliquei esse passo a passo ontem e funcionou. A dica do final economizou uma semana de retrabalho.", l: 18 },
          { n: "Rafael Tavares", i: "RT", t: "há 5 h", x: "Isso muda se eu estiver vendendo para o Reino Unido em vez dos Estados Unidos?", l: 6 },
          { n: mentor.name, i: mentor.initials, t: "há 4 h", x: "Rafael, a lógica é a mesma. Mudam a documentação e a moeda do repasse — explico as diferenças no módulo 02.", l: 27, mentor: true },
        ].map(cmt).join("")}</div>`,
      notes: () => `<p class="muted small" style="margin-bottom:12px">Suas anotações ficam salvas automaticamente.</p><textarea class="input" id="notesInput" style="min-height:200px" placeholder="Anote os pontos principais de “${esc(lesson.title)}”…">${esc(state.notes[m.id + i] || "")}</textarea>`,
    };
    const showTab = (k) => {
      $$(".tab", view).forEach((b) => b.classList.toggle("active", b.dataset.tab === k));
      $("#tabPanel").innerHTML = `<div class="tab-panel">${tabs[k]()}</div>`;
      if (k === "notes") $("#notesInput").addEventListener("input", (e) => { state.notes[m.id + i] = e.target.value; save(); });
      if (k === "comments") $("#cmtSend").addEventListener("click", () => {
        const v = $("#cmtInput").value.trim(); if (!v) return;
        $("#cmtList").insertAdjacentHTML("afterbegin", cmt({ n: STUDENT.name, i: STUDENT.initials, t: "agora", x: esc(v), l: 0 }));
        $("#cmtInput").value = ""; toast("Comentário publicado", "Obrigado por contribuir!", "message");
      });
    };
    $$(".tab", view).forEach((b) => b.addEventListener("click", () => showTab(b.dataset.tab)));
    showTab("about");

    const btn = $("#completeBtn");
    btn.addEventListener("click", () => {
      const arr = state.done[m.id] || (state.done[m.id] = []);
      const val = !arr.includes(i);
      val ? arr.push(i) : arr.splice(arr.indexOf(i), 1);
      save();
      const np = modProgress(m);
      btn.classList.toggle("done", val);
      btn.querySelector("span").textContent = val ? "Concluída" : "Marcar como concluída";
      const it = $(`.ls-item[data-k="${i}"]`, view);
      it.classList.toggle("done", val);
      it.querySelector(".ls-idx").innerHTML = val ? icon("check", 13) : isFile ? icon("file", 12) : i + 1;
      $("#msRing").innerHTML = ring(np.pct);
      $("#msCount").textContent = `${np.done} de ${np.total} aulas · ${modDuration(m)}`;
      animate(view); renderSideCard();
      if (val) {
        if (np.pct === 100) toast(`Módulo ${m.num} concluído`, nextModule ? `Próximo: ${nextModule.title}` : "Você concluiu o método!", "award");
        else toast("Aula concluída", next ? `Próxima: ${next.m.lessons[next.i].title}` : "", "check");
      }
    });
  }

  /* ===== MENTORIAS ===== */
  function viewLives() {
    const next = upcoming()[0] || null;
    const mentor = MENTORS[next ? next.mentor : "murilo"];
    view.innerHTML = `
      <div class="page-head">
        <div>
          <span class="eyebrow">Mentorias mensais</span>
          <h1>Encontros mensais com <span class="text-gold">Murilo e Ingrid</span></h1>
          <p>Uma reunião mensal exclusiva para tirar dúvidas sobre a sua operação e alinhar próximos passos.</p>
        </div>
      </div>

      <section class="card live-feature">
        <div class="lf-media" style="${bg("assets/banner-mentorias.jpg")}"><span class="pill-live">ENCONTRO MENSAL</span></div>
        <div class="lf-body">
          <span class="eyebrow">AVISO IMPORTANTE</span>
          <h2>Sessão dos Alunos</h2>
          <p class="lf-desc">Quando for lançada uma nova reunião mensal, você será notificado automaticamente pela própria plataforma com o link e horário de acesso.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px">
            <button type="button" class="btn btn-gold" id="heroCheckCall">${icon("calendar", 17)} Ver próxima reunião</button>
            <button type="button" class="btn btn-ghost" id="notifyCallBtn">${icon("bell", 17)} Notificações ativas</button>
          </div>
        </div>
      </section>

      <section class="section" id="monthlySection">
        ${sectionHead("Encontros mensais", "calendar", `<span class="muted small">1 reunião por mês</span>`)}
        <div class="card monthly-call-card glass">
          <div class="mcc-top">
            <div>
              <h3>Quando será liberada a próxima reunião?</h3>
              <p>Clique para verificar a data, o dia e o horário da próxima call mensal.</p>
            </div>
            <button type="button" class="btn btn-gold" id="checkNextCallBtn">${icon("calendar", 16)} Consultar próxima reunião</button>
          </div>
          <div class="mcc-result" id="nextCallPanel" hidden></div>
        </div>
      </section>`;

    const showNextCall = () => {
      const panel = $("#nextCallPanel");
      panel.hidden = false;
      if (next) {
        const d = new Date(next.date);
        const dayStr = d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
        const timeStr = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
        panel.innerHTML = `
          <div class="mcc-found">
            <div class="mcc-badge">${icon("calendar", 18)}</div>
            <div>
              <small>PRÓXIMA REUNIÃO CONFIRMADA</small>
              <b>${dayStr.charAt(0).toUpperCase() + dayStr.slice(1)} às ${timeStr}</b>
              <span>${next.title} · com ${mentor.name}. Você será notificado pela plataforma antes de começar.</span>
            </div>
          </div>`;
      } else {
        panel.innerHTML = `
          <div class="mcc-empty">
            <div class="mcc-badge">${icon("clock", 18)}</div>
            <div>
              <small>STATUS DA AGENDA MENSAL</small>
              <b>Sem previsão para a próxima call</b>
              <span>Assim que uma nova reunião for marcada, você será notificado pela própria plataforma.</span>
            </div>
          </div>`;
      }
    };

    $("#checkNextCallBtn").addEventListener("click", showNextCall);
    $("#heroCheckCall").addEventListener("click", () => {
      showNextCall();
      $("#monthlySection").scrollIntoView({ behavior: "smooth", block: "center" });
    });
    $("#notifyCallBtn").addEventListener("click", () => toast("Notificações ativas", "Você será avisado na plataforma quando a próxima call for marcada.", "bell"));
  }

  /* ===== MATERIAIS ===== */
  function viewMaterials() {
    const groups = ["Todos", "Planilhas", "Guias", "Conteúdo"];
    const groupMeta = {
      Planilhas: { title: "Planilhas & Controle Financeiro", sub: "Ferramentas automatizadas para precificação, câmbio e fluxo de caixa.", ic: "calculator" },
      Guias: { title: "Guias & Checklists Operacionais", sub: "Mapas de mercados, documentação e procedimentos logísticos.", ic: "book" },
      Conteúdo: { title: "Roteiros, Lives & Afiliados", sub: "Modelos prontos de vídeo, condução de live e abordagem de criadores.", ic: "file" },
    };
    let g = "Todos", q = "";
    const countOf = (cat) => cat === "Todos" ? MATERIALS.length : MATERIALS.filter((x) => x.group === cat).length;
    const fmtClass = (f) => f === "XLSX" ? "fmt-xlsx" : f === "DOCX" ? "fmt-docx" : "fmt-pdf";

    view.innerHTML = `
      <div class="page-head">
        <div>
          <span class="eyebrow">Biblioteca operacional</span>
          <h1>Planilhas, guias e <span class="text-gold">modelos</span></h1>
          <p>Todos os arquivos, planilhas e documentos que usamos na nossa própria operação internacional.</p>
        </div>
        <button class="btn btn-gold" data-dl="Pacote completo Nomad Class (.zip)">${icon("download", 16)} Baixar pacote completo</button>
      </div>

      <div class="mat-toolbar">
        <div class="chips" id="matChips">
          ${groups.map((x) => `<button class="chip ${x === g ? "active" : ""}" data-g="${x}"><span>${x}</span><em class="chip-n">${countOf(x)}</em></button>`).join("")}
        </div>
        <div class="mat-search">
          ${icon("search", 16)}
          <input type="text" id="matSearch" placeholder="Filtrar material..." autocomplete="off" />
        </div>
      </div>

      <div id="matContent"></div>`;

    const renderRow = (x) => `
      <div class="mat-row">
        <div class="mat-doc ${fmtClass(x.format)}"><span>${x.format}</span></div>
        <div class="mat-info">
          <div class="mat-title-line">
            <b>${x.title}</b>
            <span class="mat-mod">Módulo ${x.module}</span>
          </div>
          <p>${x.desc}</p>
        </div>
        <div class="mat-meta">
          <span class="mat-size">${x.format} · ${x.size}</span>
          <button class="btn btn-ghost btn-sm mat-dl" data-dl="${esc(x.title)}">${icon("download", 15)} <span>Baixar</span></button>
        </div>
      </div>`;

    const render = () => {
      const term = norm(q.trim());
      const filtered = MATERIALS.filter((x) => (g === "Todos" || x.group === g) && (!term || norm(x.title + " " + x.desc + " " + x.format).includes(term)));
      if (!filtered.length) {
        $("#matContent").innerHTML = `<div class="card empty">Nenhum material encontrado para “${esc(q)}”.</div>`;
        return;
      }

      const showFeatured = g === "Todos" && !term;
      const featured = showFeatured ? MATERIALS.filter((x) => x.featured) : [];
      const catsToShow = g === "Todos" ? ["Planilhas", "Guias", "Conteúdo"] : [g];

      let html = "";
      if (featured.length) {
        html += `<div class="mat-featured">
          ${featured.map((x) => `
            <div class="card mat-hero-card">
              <div class="mhc-glow"></div>
              <div class="mhc-top">
                <div class="mat-doc lg ${fmtClass(x.format)}"><span>${x.format}</span></div>
                <span class="badge badge-gold">Essencial · Módulo ${x.module}</span>
              </div>
              <h3>${x.title}</h3>
              <p>${x.desc}</p>
              <div class="mhc-foot">
                <span>${x.format} · ${x.size}</span>
                <button class="btn btn-gold btn-sm" data-dl="${esc(x.title)}">${icon("download", 15)} Baixar planilha</button>
              </div>
            </div>`).join("")}
        </div>`;
      }

      html += catsToShow.map((cat) => {
        const items = filtered.filter((x) => x.group === cat && (!showFeatured || !x.featured));
        if (!items.length) return "";
        const meta = groupMeta[cat];
        return `
          <section class="mat-section">
            <div class="mat-sec-head">
              <div class="msh-left">
                <span class="msh-ic">${icon(meta.ic, 18)}</span>
                <div>
                  <h2>${meta.title}</h2>
                  <small>${meta.sub}</small>
                </div>
              </div>
              <span class="msh-count">${items.length} ${items.length === 1 ? "arquivo" : "arquivos"}</span>
            </div>
            <div class="card mat-list">
              ${items.map(renderRow).join("")}
            </div>
          </section>`;
      }).join("");

      $("#matContent").innerHTML = html;
    };

    $$("#matChips .chip").forEach((b) => b.addEventListener("click", () => {
      g = b.dataset.g;
      $$("#matChips .chip").forEach((x) => x.classList.toggle("active", x === b));
      render();
    }));
    $("#matSearch").addEventListener("input", (e) => { q = e.target.value; render(); });
    render();
  }

  /* ===== GERADOR DE HEADLINE ===== */
  function viewHeadline() {
    const admProds = PRODUCTS.filter((p) => p.admAdded).map((p) => ({
      id: p.id, name: p.name, cat: p.cat, creator: p.creator || "nomadfinds", revenue: "", sold: "", img: p.img || "assets/prod/serum.jpg",
    }));
    const realProds = (typeof REAL_PRODUCTS !== "undefined" && REAL_PRODUCTS.UK && REAL_PRODUCTS.UK.length)
      ? REAL_PRODUCTS.UK.map((p) => ({
          id: `hl-${p.rank}-${p.videoId}`,
          name: p.name,
          cat: p.cat,
          creator: p.creator,
          revenue: p.revenue,
          sold: p.sold,
          img: p.productThumb || p.thumb,
        }))
      : PRODUCTS.map((p) => ({ id: p.id, name: p.name, cat: p.cat, creator: p.creator, revenue: "", sold: "", img: p.img }));
    const allProds = [...admProds, ...realProds];

    const COUNTRIES_HL = [
      { code: "UK", name: "Reino Unido", sub: "Inglês britânico · Cultura UK" },
      { code: "ES", name: "Espanha", sub: "Espanhol · Cultura Espanha" },
      { code: "US", name: "Estados Unidos", sub: "Inglês americano · Cultura EUA" },
    ];

    let query = "";
    let page = 0;
    const perPage = 11; // + 1 card de upload = 12 cards (3 linhas de 4)
    let customProducts = state.customHlProducts || [];
    let activeResult = null; // { product, country, variant }

    const shortName = (name) => name.split(",")[0].trim();

    const translateSubject = (name, code) => {
      const low = (name || "").toLowerCase();
      const map = [
        [/dress|vestido/, { UK: "dress", US: "dress", ES: "vestido" }],
        [/knit.*set|outfit.*set|conjunto/, { UK: "two-piece set", US: "matching set", ES: "conjunto" }],
        [/coat|jacket|casaco|jaqueta/, { UK: "coat", US: "jacket", ES: "abrigo" }],
        [/cargo|jeans|trousers|pants|cal[cç]a/, { UK: "trousers", US: "pants", ES: "pantalones" }],
        [/bra|suti[aã]/, { UK: "backless bra", US: "plunge bra", ES: "sujetador" }],
        [/shapewear|body shaper|faja|cinta/, { UK: "shapewear", US: "bodysuit", ES: "faja moldeadora" }],
        [/pajama|sleepwear|robe|pijama/, { UK: "loungewear set", US: "pajama set", ES: "pijama" }],
        [/tights|leggings/, { UK: "fleece tights", US: "fleece leggings", ES: "medias térmicas" }],
        [/joggers/, { UK: "joggers", US: "sweatpants", ES: "joggers" }],
        [/top|blouse|blusa/, { UK: "lace top", US: "sheer top", ES: "blusa" }],
        [/t[eê]nis|sneaker/, { UK: "trainers", US: "sneakers", ES: "zapatillas" }],
        [/rel[oó]gio|watch/, { UK: "watch", US: "watch", ES: "reloj" }],
        [/mochila|backpack/, { UK: "backpack", US: "backpack", ES: "mochila" }],
      ];
      for (const [rx, tr] of map) {
        if (rx.test(low) && tr[code]) return tr[code];
      }
      return shortName(name).split(" ").slice(0, 3).join(" ");
    };

    const generateHeadlines = (prod, code, v = 0) => {
      const item = translateSubject(prod.name, code);
      const ptItem = shortName(prod.name).split(" ").slice(0, 4).join(" ");
      const sets = {
        UK: {
          pov: [
            { text: `POV: you finally found a ${item} that looks way dearer than it is`, pt: `POV: você finalmente achou um(a) ${ptItem} que parece muito mais caro(a) do que custa` },
            { text: `POV: ordering this ${item} off TikTok Shop and it actually fits like a glove`, pt: `POV: pedir esse(a) ${ptItem} no TikTok Shop e cair perfeitamente no corpo` },
            { text: `POV: your mate asks where your ${item} is from and you tell them the TikTok price`, pt: `POV: sua amiga pergunta de onde é esse(a) ${ptItem} e você conta o preço do TikTok` },
          ],
          culture: [
            { text: `High-street shops are charging triple for a ${item} like this`, pt: `Lojas de shopping estão cobrando o triplo por um(a) ${ptItem} assim` },
            { text: `Proper 10/10 find in the UK — arrived in 48h and zero regrets`, pt: `Achado nota 10 no Reino Unido — chegou rápido e zero arrependimento` },
            { text: `This ${item} is the reason everyone in London is ditching Zara`, pt: `Esse(a) ${ptItem} é o motivo de todo mundo em Londres estar largando a Zara` },
          ],
          desire: [
            { text: `Wait till you see how flattering this ${item} looks from the side`, pt: `Espera só para ver como esse(a) ${ptItem} valoriza o corpo de lado` },
            { text: `Not me wearing this ${item} three times in one week`, pt: `Eu usando esse(a) ${ptItem} três vezes na mesma semana` },
            { text: `Why is nobody talking about how comfy this ${item} actually is?`, pt: `Por que ninguém está falando do quanto esse(a) ${ptItem} realmente é confortável?` },
          ],
        },
        US: {
          pov: [
            { text: `POV: you stopped gatekeeping the ${item} everyone's been asking about`, pt: `POV: você parou de esconder o(a) ${ptItem} que todo mundo estava perguntando` },
            { text: `POV: it actually looks better in person than it did on your FYP`, pt: `POV: pessoalmente fica ainda melhor do que parecia na sua FYP` },
            { text: `POV: your ${item} from TikTok Shop beats every designer piece in your closet`, pt: `POV: seu/sua ${ptItem} do TikTok Shop ganha de todas as peças caras do armário` },
          ],
          culture: [
            { text: `Y'all, department stores would easily charge 4x for this ${item}`, pt: `Gente, lojas de departamento cobrariam facilmente 4x mais por esse(a) ${ptItem}` },
            { text: `Legit the best ${item} find on TikTok Shop US this week`, pt: `Sinceramente o melhor achado de ${ptItem} no TikTok Shop EUA esta semana` },
            { text: `I tested the viral ${item} so you don't have to — here's the truth`, pt: `Testei o(a) ${ptItem} viral para você não gastar à toa — aqui vai a verdade` },
          ],
          desire: [
            { text: `Wait until you see the fit on this ${item} in natural lighting`, pt: `Espera até ver o caimento desse(a) ${ptItem} na luz natural` },
            { text: `Tell me why this ${item} feels like it was tailored for me`, pt: `Me diz por que esse(a) ${ptItem} parece que foi feito sob medida` },
            { text: `The only ${item} I'm packing for every single trip from now on`, pt: `O(A) único(a) ${ptItem} que eu vou levar em todas as viagens daqui pra frente` },
          ],
        },
        ES: {
          pov: [
            { text: `POV: por fin encuentras un ${item} que sienta bien de verdad`, pt: `POV: você finalmente encontra um(a) ${ptItem} que veste bem de verdade` },
            { text: `POV: te llega el paquete de TikTok Shop y supera todas tus expectativas`, pt: `POV: chega o pacote do TikTok Shop e supera todas as suas expectativas` },
            { text: `POV: tus amigas te piden el enlace nada más verte con este ${item}`, pt: `POV: suas amigas pedem o link assim que te veem com esse(a) ${ptItem}` },
          ],
          culture: [
            { text: `En Inditex te cobran el triple por un ${item} con menos calidad que este`, pt: `Nas lojas de rede cobram o triplo por um(a) ${ptItem} com menos qualidade que esse` },
            { text: `Menudo chollo acabo de descubrir en TikTok Shop España`, pt: `Que achado absurdo acabei de descobrir no TikTok Shop Espanha` },
            { text: `El ${item} más buscado de esta semana en Madrid y por qué vuela`, pt: `O(A) ${ptItem} mais procurado(a) da semana em Madrid e por que esgota rápido` },
          ],
          desire: [
            { text: `Espera a ver cómo queda este ${item} puesto en movimiento`, pt: `Espera para ver como esse(a) ${ptItem} fica em movimento` },
            { text: `No me lo quito en toda la semana — comodísimo y favorece muchísimo`, pt: `Não tiro do corpo a semana inteira — super confortável e valoriza demais` },
            { text: `La prueba real de por qué todo el mundo está hablando de este ${item}`, pt: `A prova real do porquê todo mundo está falando desse(a) ${ptItem}` },
          ],
        },
      };
      const pack = sets[code] || sets.UK;
      const rot = (arr) => arr.map((_, i) => arr[(i + v) % arr.length]);
      return {
        pov: rot(pack.pov),
        culture: rot(pack.culture),
        desire: rot(pack.desire),
      };
    };

    let hlTimer = null;
    let hlStage = null;
    const clearHlTimers = () => { clearTimeout(hlTimer); clearTimeout(hlStage); };
    onCleanup(clearHlTimers);

    const startHlGeneration = (prod, code, variant = 0) => {
      clearHlTimers();
      activeResult = { product: prod, country: code, variant };
      const cObj = COUNTRIES_HL.find((c) => c.code === code) || COUNTRIES_HL[0];
      view.innerHTML = `
        <div class="card hl-loading glass">
          <div class="vso-spinner"></div>
          <b id="hlLoadTitle">Analisando "${shortName(prod.name).slice(0, 42)}"…</b>
          <small id="hlLoadSub">Mapeando gírias e cultura de consumo em ${cObj.name}</small>
          <div class="vso-skel-list"><span></span><span></span><span></span></div>
        </div>`;
      hlStage = setTimeout(() => {
        const t = $("#hlLoadTitle"), s = $("#hlLoadSub");
        if (t) t.textContent = `Gerando headlines POV para ${cObj.name}…`;
        if (s) s.textContent = "Traduzindo cada gancho para PT-BR para você validar";
      }, 1050);
      hlTimer = setTimeout(() => renderResults(), 2200 + Math.floor(Math.random() * 500));
    };

    const openCountryModal = (prod) => {
      const m = document.createElement("div");
      m.className = "pd-modal";
      m.innerHTML = `<div class="pdm-backdrop" data-close></div>
        <div class="pdm-panel">
          <button class="pdm-x" data-close aria-label="Fechar">${icon("x", 18)}</button>
          <div class="pdm-head">
            <span class="pd-thumb lg" style="${bg(prod.img)}"></span>
            <div><small>GERADOR DE HEADLINE</small><h3>${shortName(prod.name)}</h3></div>
          </div>
          <p class="hl-modal-sub">Para qual país você vai gerar as headlines? Escolha uma das 3 culturas abaixo:</p>
          <div class="hl-country-grid">
            ${COUNTRIES_HL.map((c) => `
              <button type="button" class="hl-c-opt" data-hlc="${c.code}">
                <span class="cf-code">${c.code}</span>
                <div><b>${c.name}</b><small>${c.sub}</small></div>
                ${icon("arrowRight", 16)}
              </button>`).join("")}
          </div>
        </div>`;
      document.body.appendChild(m);
      m.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) m.remove(); });
      $$("[data-hlc]", m).forEach((b) => b.addEventListener("click", () => {
        const code = b.dataset.hlc;
        m.remove();
        startHlGeneration(prod, code, 0);
      }));
    };

    const openUploadModal = () => {
      let chosenImg = "";
      let chosenCountry = "UK";
      const m = document.createElement("div");
      m.className = "pd-modal";
      m.innerHTML = `<div class="pdm-backdrop" data-close></div>
        <div class="pdm-panel">
          <button class="pdm-x" data-close aria-label="Fechar">${icon("x", 18)}</button>
          <div class="pdm-head"><div><small>PEÇA PERSONALIZADA</small><h3>Subir meu próprio produto</h3></div></div>
          <div class="hl-up-form">
            <label class="hl-drop" id="hlDrop">
              <input type="file" id="hlFile" accept="image/*" hidden />
              <div id="hlPreviewWrap">${icon("upload", 24)}<b>Clique para subir a foto do produto</b><small>PNG, JPG ou WEBP</small></div>
            </label>
            <div class="vs-field">
              <label for="hlProdName">Nome do produto</label>
              <input id="hlProdName" type="text" placeholder="Ex: Vestido midi canelado, Tênis esportivo..." />
            </div>
            <div class="vs-field">
              <label>País de destino</label>
              <div class="hl-c-pills">
                ${COUNTRIES_HL.map((c) => `<button type="button" class="vs-style ${c.code === chosenCountry ? "active" : ""}" data-upc="${c.code}">${c.name} (${c.code})</button>`).join("")}
              </div>
            </div>
            <button type="button" class="btn btn-gold btn-lg btn-block" id="hlUpGo">${icon("trending", 16)} Gerar Headline</button>
          </div>
        </div>`;
      document.body.appendChild(m);
      m.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) m.remove(); });
      $("#hlFile", m).addEventListener("change", (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          chosenImg = reader.result;
          $("#hlPreviewWrap", m).innerHTML = `<img src="${chosenImg}" alt="Preview" class="hl-up-prev" /><span>Imagem carregada</span>`;
        };
        reader.readAsDataURL(f);
      });
      $$("[data-upc]", m).forEach((b) => b.addEventListener("click", () => {
        $$("[data-upc]", m).forEach((x) => x.classList.toggle("active", x === b));
        chosenCountry = b.dataset.upc;
      }));
      $("#hlUpGo", m).addEventListener("click", () => {
        const name = ($("#hlProdName", m).value || "").trim() || "Produto Personalizado";
        const newProd = { id: "custom-" + Date.now(), name, cat: "Produto Próprio", creator: "Você", revenue: "", sold: "", img: chosenImg || allProds[0].img, isCustom: true };
        customProducts = [newProd, ...customProducts];
        state.customHlProducts = customProducts; save();
        m.remove();
        startHlGeneration(newProd, chosenCountry, 0);
      });
    };

    const renderResults = () => {
      const { product, country, variant } = activeResult;
      const cObj = COUNTRIES_HL.find((c) => c.code === country) || COUNTRIES_HL[0];
      const groups = generateHeadlines(product, country, variant);
      const sections = [
        { key: "pov", title: "Headlines POV (Texto na tela)", tag: "PONTO DE VISTA", items: groups.pov },
        { key: "culture", title: `Cultura local · ${cObj.name}`, tag: "REFERÊNCIA CULTURAL", items: groups.culture },
        { key: "desire", title: "Desejo & Prova orgânica", tag: "CONVERSÃO NATURAL", items: groups.desire },
      ];

      view.innerHTML = `
        <div class="page-head hl-res-head">
          <div>
            <button type="button" class="btn btn-ghost btn-sm hl-back" id="hlBack">${icon("chevronLeft", 15)} Voltar aos produtos</button>
            <h1>Headlines prontas para <span class="text-gold">${cObj.name}</span></h1>
          </div>
          <div class="hl-res-tools">
            <div class="hl-c-switch">
              ${COUNTRIES_HL.map((c) => `<button type="button" class="q-pill ${c.code === country ? "active" : ""}" data-swc="${c.code}">${c.name}</button>`).join("")}
            </div>
            <button type="button" class="btn btn-gold btn-sm" id="hlShuffle">${icon("trending", 14)} Novas variações</button>
          </div>
        </div>

        <div class="card hl-selected glass">
          <span class="pd-thumb lg" style="${bg(product.img)}"></span>
          <div class="hls-info">
            <small>${cObj.sub}</small>
            <h3>${product.name}</h3>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" id="hlCopyAll">${icon("file", 14)} Copiar todas</button>
        </div>

        <div class="hl-res-groups">
          ${sections.map((sec) => `
            <section class="hl-group">
              <div class="hlg-head"><span>${sec.tag}</span><h2>${sec.title}</h2></div>
              <div class="hl-res-grid">
                ${sec.items.map((it) => `
                  <article class="card hl-res-card">
                    <p class="hlr-text">"${it.text}"</p>
                    <p class="hlr-pt"><b>PT-BR:</b> ${it.pt}</p>
                    <button type="button" class="btn btn-ghost btn-sm hlr-copy" data-copy="${it.text.replace(/"/g, "&quot;")}">${icon("file", 13)} Copiar headline</button>
                  </article>`).join("")}
              </div>
            </section>`).join("")}
        </div>`;

      $("#hlBack").addEventListener("click", () => { clearHlTimers(); activeResult = null; renderCatalog(); });
      $("#hlShuffle").addEventListener("click", () => { startHlGeneration(product, country, variant + 1); });
      $$("[data-swc]", view).forEach((b) => b.addEventListener("click", () => {
        startHlGeneration(product, b.dataset.swc, 0);
      }));
      $$("[data-copy]", view).forEach((b) => b.addEventListener("click", () => {
        const txt = b.dataset.copy;
        (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject())
          .then(() => toast("Headline copiada", txt, "check"))
          .catch(() => toast("Copie manualmente", txt, "info"));
      }));
      $("#hlCopyAll").addEventListener("click", () => {
        const allTxt = [...groups.pov, ...groups.culture, ...groups.desire].map((x) => x.text).join("\n");
        (navigator.clipboard ? navigator.clipboard.writeText(allTxt) : Promise.reject())
          .then(() => toast("Todas as headlines copiadas", `${cObj.name} · 9 headlines prontas`, "check"))
          .catch(() => toast("Erro ao copiar", "Selecione manualmente", "info"));
      });
    };

    const renderCatalog = () => {
      const merged = [...customProducts, ...allProds];
      const filtered = merged.filter((p) => !query || p.name.toLowerCase().includes(query) || (p.creator || "").toLowerCase().includes(query));
      const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
      if (page >= totalPages) page = totalPages - 1;
      const slice = filtered.slice(page * perPage, (page + 1) * perPage);
      const featured = allProds[0];

      view.innerHTML = `
        <section class="hl-hero glass">
          <div class="hlh-left">
            <div class="tgh-badge">${icon("trending", 14)}<span>ESTÚDIO DE CRIAÇÃO · ENGENHARIA DE HEADLINES</span></div>
            <h1><span class="text-gold">Headline</span></h1>
            <p>Selecione seu produto vencedor da vitrine ou suba sua peça para gerar headlines POV e culturais de alta conversão para o TikTok Shop.</p>
          </div>
          ${featured ? `
            <div class="hlh-featured" id="hlFeaturedBtn" role="button" tabindex="0">
              <span class="pd-thumb" style="${bg(featured.img)}"></span>
              <div>
                <small>PEÇA EM DESTAQUE</small>
                <b>${shortName(featured.name)}</b>
                <span>${featured.cat}</span>
              </div>
            </div>` : ""}
        </section>

        <div class="hl-step-head">
          <div>
            <span class="tgh-badge" style="margin-bottom:10px">PASSO 1 · SELEÇÃO DO PRODUTO</span>
            <h2>Selecione o Produto para Gerar Headlines</h2>
            <p>Clique em qualquer produto da vitrine ou use o primeiro card para subir o seu próprio produto.</p>
          </div>
          <div class="hl-top-btns">
            <button type="button" class="btn btn-ghost" id="hlAddExt">+ ADICIONAR PRODUTO DE FORA</button>
            <button type="button" class="btn btn-gold" id="hlTopGenerate">${icon("trending", 16)} Gerar Headline</button>
          </div>
        </div>

        <div class="hl-toolbar">
          <div class="mat-search hl-search">
            ${icon("search", 16)}
            <input type="text" id="hlSearch" value="${query.replace(/"/g, "&quot;")}" placeholder="Buscar produto por nome ou criador..." autocomplete="off" />
          </div>
          <div class="hl-pager">
            <span>${filtered.length} produtos</span>
            <button type="button" class="btn btn-ghost btn-sm" id="hlPrev" ${page === 0 ? "disabled" : ""}>‹ Anterior</button>
            <b>${page + 1} / ${totalPages}</b>
            <button type="button" class="btn btn-ghost btn-sm" id="hlNext" ${page >= totalPages - 1 ? "disabled" : ""}>Próxima ›</button>
          </div>
        </div>

        <div class="hl-grid">
          <article class="hl-upload-card" id="hlUploadCard" role="button" tabindex="0">
            <div class="hlu-top">
              <span class="badge badge-gold">+ PEÇA PERSONALIZADA</span>
              <span class="hlu-ext">Externo</span>
            </div>
            <div class="hlu-body">
              <div class="hlu-ic">${icon("upload", 22)}</div>
              <b>SUBIR MEU PRÓPRIO PRODUTO</b>
              <p>Envie a foto, o nome do produto e escolha o país para gerar as headlines na hora.</p>
            </div>
            <span class="btn btn-ghost btn-sm btn-block">+ CADASTRAR PEÇA DE FORA</span>
          </article>

          ${slice.map((p) => {
            const isCust = p.isCustom || String(p.id).startsWith("custom-");
            return `<article class="hl-card">
              <div class="hlc-media" style="${bg(p.img)}">
                ${isCust ? `<button type="button" class="hlc-del" data-hl-del="${p.id}" aria-label="Excluir peça" title="Excluir produto">${icon("trash", 15)}</button>` : ""}
                ${p.revenue ? `<span class="hlc-price">${p.revenue}</span>` : `<span class="hlc-price">${p.cat}</span>`}
              </div>
              <div class="hlc-body">
                <b>${p.name}</b>
                <small>${p.creator ? `@${p.creator} · ${p.cat}` : p.cat}</small>
                <button type="button" class="btn btn-gold btn-sm btn-block" data-hl-pick="${p.id}">${icon("trending", 14)} GERAR HEADLINE</button>
              </div>
            </article>`;
          }).join("")}
        </div>`;

      $("#hlSearch").addEventListener("input", (e) => { query = e.target.value.trim().toLowerCase(); page = 0; renderCatalog(); $("#hlSearch")?.focus(); });
      $("#hlPrev").addEventListener("click", () => { if (page > 0) { page--; renderCatalog(); } });
      $("#hlNext").addEventListener("click", () => { if (page < totalPages - 1) { page++; renderCatalog(); } });
      $("#hlUploadCard").addEventListener("click", openUploadModal);
      $("#hlAddExt").addEventListener("click", openUploadModal);
      $("#hlTopGenerate").addEventListener("click", () => openCountryModal(featured || merged[0]));
      $("#hlFeaturedBtn")?.addEventListener("click", () => openCountryModal(featured));
      $$("[data-hl-pick]", view).forEach((b) => b.addEventListener("click", () => {
        const prod = merged.find((x) => x.id === b.dataset.hlPick);
        if (prod) openCountryModal(prod);
      }));
      $$("[data-hl-del]", view).forEach((b) => b.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = b.dataset.hlDel;
        const removed = customProducts.find((x) => x.id === id);
        customProducts = customProducts.filter((x) => x.id !== id);
        state.customHlProducts = customProducts; save();
        toast("Peça removida", removed ? removed.name : "", "trash");
        renderCatalog();
      }));
    };

    renderCatalog();
  }

  /* ===== ROTEIRO VIRAL (CHAT + ÁUDIO + RESULTADO AO VIVO) ===== */
  function viewViralScript() {
    const COUNTRIES = [
      { code: "UK", name: "Reino Unido", lang: "en-UK", native: "the UK" },
      { code: "US", name: "Estados Unidos", lang: "en-US", native: "the US" },
      { code: "ES", name: "Espanha", lang: "es", native: "España" },
      { code: "MX", name: "México", lang: "es-MX", native: "México" },
      { code: "FR", name: "França", lang: "fr", native: "France" },
      { code: "DE", name: "Alemanha", lang: "de", native: "Deutschland" },
      { code: "BR", name: "Brasil", lang: "pt", native: "Brasil" },
    ];
    const LANGS = [
      { id: "en-UK", label: "Inglês (UK)" },
      { id: "en-US", label: "Inglês (US)" },
      { id: "es", label: "Espanhol (ES)" },
      { id: "es-MX", label: "Espanhol (MX)" },
      { id: "pt", label: "Português (BR)" },
      { id: "fr", label: "Francês" },
      { id: "de", label: "Alemão" },
    ];
    const SUGGESTIONS = [
      "Vestido midi modelador para o Reino Unido, foco em caimento",
      "Conjunto tricô feminino para os EUA — estilo prova no espelho",
      "Shapewear modelador para a Espanha em espanhol",
      "Gerar uma ideia viral para produto de casa",
    ];

    const defaultChat = [
      {
        role: "assistant",
        text: "Me conte qual é o seu produto, o país de venda e a ideia do vídeo. Você pode escrever ou clicar no microfone para falar por áudio — eu gero a fala pronta ali na direita.",
      },
    ];

    const saved = state.viralScript || {
      product: "",
      country: "UK",
      lang: "en-UK",
      style: "tryon",
      idea: "",
      details: {},
      variant: 0,
      hasResult: false,
      messages: defaultChat,
    };
    if (!Array.isArray(saved.messages) || !saved.messages.length) saved.messages = defaultChat;

    const extractDetails = (raw) => {
      const low = raw.toLowerCase();
      let cat = "geral";
      if (/t[eê]nis|sapato|vestido|roupa|conjunto|jaqueta|casaco|blusa|cal[cç]a|cinta|shapewear|bolsa|[oó]culos/.test(low)) cat = "moda";
      else if (/s[eé]rum|creme|pele|cabelo|escova|perfume|maquiagem|base/.test(low)) cat = "beleza";
      else if (/fone|rel[oó]gio|mochila|carregador|c[aâ]mera|led|lumin[aá]ria|caneca/.test(low)) cat = "tech";
      else if (/garrafa|academia|treino|corrida|fitness|yoga/.test(low)) cat = "fitness";

      const traits = [];
      if (/confort|maci|leve|machuc/.test(low)) traits.push("conforto");
      if (/transparente|marca|cintura|caimento|modela|veste/.test(low)) traits.push("caimento");
      if (/barat|pre[cç]o|custo|conta|promo/.test(low)) traits.push("preco");
      if (/pr[aá]tic|r[aá]pid|f[aá]cil|dia a dia|trabalho|viagem/.test(low)) traits.push("praticidade");
      if (/bonit|estil|elegant|chique|combin/.test(low)) traits.push("estilo");
      if (/frio|inverno|quent|esquent/.test(low)) traits.push("inverno");
      if (/qualidade|dur|resistent|firme/.test(low)) traits.push("qualidade");

      const ctx = /trabalho|escrit[oó]rio/.test(low) ? "trabalho"
        : /academia|treino|corrida/.test(low) ? "treino"
        : /festa|noite|sair|jantar/.test(low) ? "sair"
        : /viagem|aeroporto|mala/.test(low) ? "viagem"
        : "rotina";

      const priceMatch = raw.match(/(?:R\$|US\$|£|€|\$)\s*\d+(?:[.,]\d+)?|\d+\s*(?:reais|libras|euros|d[oó]lares)/i);
      return { cat, traits, ctx, price: priceMatch ? priceMatch[0] : "" };
    };

    const parsePrompt = (raw) => {
      const low = raw.toLowerCase();
      if (/reino unido|\buk\b|inglaterra|londres|libra/.test(low)) { saved.country = "UK"; saved.lang = "en-UK"; }
      else if (/estados unidos|\beua\b|\busa\b|\bus\b|d[oó]lar|americano|nova york/.test(low)) { saved.country = "US"; saved.lang = "en-US"; }
      else if (/espanha|espanhol|madrid/.test(low)) { saved.country = "ES"; saved.lang = "es"; }
      else if (/m[eé]xico/.test(low)) { saved.country = "MX"; saved.lang = "es-MX"; }
      else if (/fran[cç]a|franc[eê]s|paris/.test(low)) { saved.country = "FR"; saved.lang = "fr"; }
      else if (/alemanha|alem[aã]o|berlim/.test(low)) { saved.country = "DE"; saved.lang = "de"; }
      else if (/brasil|portugu[eê]s/.test(low)) { saved.country = "BR"; saved.lang = "pt"; }

      if (/antes e depois|compar/.test(low)) saved.style = "compare";
      else if (/review|rea[cç][aã]o|opini/.test(low)) saved.style = "review";
      else if (/problema|dor|resolv/.test(low)) saved.style = "problem";
      else if (/corpo|caimento|espelho|prov/.test(low)) saved.style = "tryon";

      if (/ideia|sorte/.test(low) && raw.length < 55) {
        const samples = [
          { p: "Smart Mug Warmer", i: "Mantém o café quente na mesa de trabalho o dia todo" },
          { p: "Knit Two Piece Set", i: "Conjunto confortável com visual elegante para sair ou trabalhar" },
          { p: "Seamless Body Shaper", i: "Modela a cintura sem marcar por baixo da roupa" },
        ];
        const pick = samples[Math.floor(Math.random() * samples.length)];
        saved.product = pick.p;
        saved.idea = pick.i;
      } else {
        const cleaned = raw
          .replace(/^(?:me\s+ajuda\s+a|quero|vou|pode|faz|fa[cç]a|cria|crie|gera|gere|monta|monte|escreve|escreva)\s+/gi, "")
          .replace(/^(?:para\s+mim|pra\s+mim)\s+/gi, "")
          .replace(/^(?:um|uma)?\s*(?:roteiro|v[ií]deo|video)\s+/gi, "")
          .replace(/^(?:para\s+(?:mim|eu)|pra\s+(?:mim|eu))?\s*(?:vender|divulgar|anunciar|falar\s+(?:de|sobre)|sobre|de)?\s*/gi, "")
          .replace(/^(?:um|uma|uns|umas|o|a|os|as)\s+/i, "")
          .replace(/\s+(?:que|com|super|bem|muito|pra|para|no|na|nos|nas|em)\s+.*$/i, "")
          .split(/[,—\-–\.]/)[0]
          .trim();
        if (cleaned.length >= 2 && cleaned.length <= 50) {
          saved.product = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
        }
        saved.idea = raw.trim();
      }
      saved.details = extractDetails(raw);
      saved.hasResult = true;
      saved.variant = (saved.variant + 1) % 3;
    };

    const translateProduct = (name, lang) => {
      const low = (name || "").toLowerCase();
      const map = [
        [/t[eê]nis|sapato/, { en: "pair of sneakers", es: "par de zapatillas", "es-MX": "par de tenis", fr: "paire de baskets", de: "Paar Sneaker" }],
        [/vestido/, { en: "dress", es: "vestido", "es-MX": "vestido", fr: "robe", de: "Kleid" }],
        [/rel[oó]gio/, { en: "watch", es: "reloj", "es-MX": "reloj", fr: "montre", de: "Uhr" }],
        [/mochila/, { en: "backpack", es: "mochila", "es-MX": "mochila", fr: "sac à dos", de: "Rucksack" }],
        [/fone/, { en: "earbuds", es: "auriculares", "es-MX": "audífonos", fr: "écouteurs", de: "Kopfhörer" }],
        [/bolsa/, { en: "bag", es: "bolso", "es-MX": "bolsa", fr: "sac", de: "Tasche" }],
        [/jaqueta|casaco/, { en: "jacket", es: "chaqueta", "es-MX": "chamarra", fr: "veste", de: "Jacke" }],
        [/conjunto/, { en: "outfit set", es: "conjunto", "es-MX": "conjunto", fr: "ensemble", de: "Set" }],
        [/[oó]culos/, { en: "sunglasses", es: "gafas", "es-MX": "lentes", fr: "lunettes", de: "Sonnenbrille" }],
        [/cinta|shapewear/, { en: "shapewear", es: "faja moldeadora", "es-MX": "faja moldeadora", fr: "gaine sculptante", de: "Shapewear" }],
        [/garrafa/, { en: "bottle", es: "botella", "es-MX": "termo", fr: "bouteille", de: "Flasche" }],
        [/lumin[aá]ria/, { en: "lamp", es: "lámpara", "es-MX": "lámpara", fr: "lampe", de: "Lampe" }],
      ];
      const key = lang.startsWith("en") ? "en" : lang;
      if (key === "pt") return name;
      for (const [rx, tr] of map) {
        if (rx.test(low) && tr[key]) return tr[key];
      }
      return name;
    };

    const buildScript = (cfg) => {
      const prodRaw = (cfg.product || "produto").trim();
      const prodPt = prodRaw.toLowerCase();
      const prod = translateProduct(prodRaw, cfg.lang).toLowerCase();
      const v = cfg.variant || 0;
      const d = cfg.details || { cat: "geral", traits: [], ctx: "rotina", price: "" };
      const trait = d.traits?.[0] || "";
      const isPt = cfg.lang === "pt";

      // Hooks naturais por categoria/contexto (sem parecer propaganda forçada)
      const naturalHook = () => {
        if (cfg.lang === "en-UK" || cfg.lang === "en-US") {
          const map = {
            moda: [
              { l: `I threw this ${prod} on before heading out and honestly didn't expect it to look like this.`, pt: `Vesti esse(a) ${prodPt} antes de sair e sinceramente não esperava que ficasse assim.` },
              { l: `Someone asked me where I got this ${prod} today, so here's the honest verdict.`, pt: `Me perguntaram hoje de onde era esse(a) ${prodPt}, então vai aqui minha opinião sincera.` },
            ],
            beleza: [
              { l: `I've been testing this ${prod} all week and I finally get why people keep talking about it.`, pt: `Testei esse(a) ${prodPt} a semana inteira e finalmente entendi por que falam tanto dele.` },
              { l: `Not me finding a ${prod} that actually does what it says on the label.`, pt: `Eu achando um(a) ${prodPt} que realmente faz o que promete no rótulo.` },
            ],
            tech: [
              { l: `I keep this ${prod} in my bag every single day now — let me show you why.`, pt: `Eu levo esse(a) ${prodPt} comigo todo santo dia agora — deixa eu te mostrar o porquê.` },
              { l: `Got tired of overpaying for big brands, so I tried this ${prod} instead.`, pt: `Cansei de pagar caro em marca famosa, então resolvi testar esse(a) ${prodPt}.` },
            ],
            fitness: [
              { l: `Used this ${prod} for a full week of training and it genuinely surprised me.`, pt: `Usei esse(a) ${prodPt} uma semana inteira de treino e me surpreendeu de verdade.` },
              { l: `If you're picky about your ${prod}, watch this before you buy another one.`, pt: `Se você é exigente com ${prodPt}, olha isso antes de comprar outro.` },
            ],
            geral: [
              { l: `Okay, I wasn't going to film this, but this ${prod} actually surprised me.`, pt: `Olha, eu nem ia gravar isso, mas esse(a) ${prodPt} me surpreendeu de verdade.` },
              { l: `Used this ${prod} for a few days and here's what I noticed straight away.`, pt: `Usei esse(a) ${prodPt} por alguns dias e olha o que notei logo de cara.` },
            ],
          };
          const arr = map[d.cat] || map.geral;
          return arr[v % arr.length];
        }
        if (cfg.lang.startsWith("es")) {
          const arr = [
            { l: `La verdad no pensaba grabar esto, pero este ${prod} me sorprendió bastante.`, pt: `Na real nem ia gravar isso, mas esse(a) ${prodPt} me surpreendeu bastante.` },
            { l: `Hoy me preguntaron por este ${prod} y te cuento sin filtro qué tal va.`, pt: `Hoje me perguntaram desse(a) ${prodPt} e vou te contar sem filtro o que achei.` },
          ];
          return arr[v % arr.length];
        }
        if (cfg.lang === "fr") {
          return { l: `Franchement je ne comptais pas filmer ça, mais ce ${prod} m'a vraiment surpris.`, pt: `Sinceramente eu não ia gravar isso, mas esse(a) ${prodPt} me surpreendeu de verdade.` };
        }
        if (cfg.lang === "de") {
          return { l: `Ehrlich gesagt wollte ich das gar nicht filmen, aber dieses ${prod} hat mich positiv überrascht.`, pt: `Sinceramente eu nem ia gravar isso, mas esse(a) ${prodPt} me surpreendeu bastante.` };
        }
        return { l: `Olha, eu nem ia gravar vídeo disso, mas esse(a) ${prodPt} me surpreendeu no dia a dia.`, pt: `` };
      };

      const naturalContext = () => {
        if (cfg.lang === "en-UK" || cfg.lang === "en-US") {
          if (d.ctx === "trabalho") return { l: `I wear it for hours at work and it just blends into my routine effortlessly.`, pt: `Uso por horas no trabalho e encaixa na rotina sem esforço nenhum.` };
          if (d.ctx === "treino") return { l: `Even during a heavy session it stays put and feels super light.`, pt: `Mesmo em treino pesado ele fica firme no lugar e continua super leve.` };
          if (d.ctx === "sair") return { l: `It's one of those pieces you can dress up in two minutes without overthinking.`, pt: `É daquelas peças que você veste em dois minutos para sair sem pensar muito.` };
          return { l: `I kept seeing it everywhere, so I wanted to test how it actually feels in real life.`, pt: `Via em todo lugar, então quis testar como funciona na vida real mesmo.` };
        }
        if (cfg.lang.startsWith("es")) return { l: `Lo estuve usando en mi rutina diaria para ver si de verdad cumple en el día a día.`, pt: `Fui usando na rotina diária para ver se entrega mesmo no dia a dia.` };
        if (cfg.lang === "fr") return { l: `Je l'ai testé dans ma routine de tous les jours pour voir ce que ça donne en vrai.`, pt: `Testei na minha rotina de todo dia para ver como funciona de verdade.` };
        if (cfg.lang === "de") return { l: `Ich habe es im ganz normalen Alltag getestet, um zu sehen, ob es wirklich taugt.`, pt: `Testei no dia a dia normal para ver se realmente vale a pena.` };
        return { l: `Fui usando na rotina normal para ver se funciona de verdade sem filtro.`, pt: `` };
      };

      const naturalDetail = () => {
        if (cfg.lang === "en-UK" || cfg.lang === "en-US") {
          if (trait === "conforto") return { l: `The best bit is how soft and comfortable it feels — zero rubbing, even after hours.`, pt: `A melhor parte é o conforto — super macio e não incomoda mesmo depois de horas.` };
          if (trait === "caimento") return { l: `Look at how clean the fit is around the waist — no bunching and not see-through at all.`, pt: `Olha como o caimento fica certinho na cintura — não marca nada e não fica transparente.` };
          if (trait === "inverno") return { l: `It actually keeps you properly warm without feeling bulky or heavy.`, pt: `Esquenta de verdade sem ficar pesado ou volumoso.` };
          if (trait === "preco") return { l: `And considering what it costs compared to high-street shops, the finish is unreal.`, pt: `E pelo valor comparado às lojas tradicionais, o acabamento é surreal.` };
          if (trait === "praticidade") return { l: `It saves me so much time in the morning — super easy to use and straight to the point.`, pt: `Economiza muito tempo de manhã — super prático e direto ao ponto.` };
          return { l: `Up close you can really feel the material — sturdy, neat stitching and no weird smell.`, pt: `De perto dá para sentir bem o material — firme, bem acabado e sem cheiro estranho.` };
        }
        if (cfg.lang.startsWith("es")) {
          if (trait === "conforto") return { l: `Lo que más me gustó es lo cómodo y ligero que se siente incluso después de horas.`, pt: `O que mais gostei é como fica confortável e leve mesmo depois de horas.` };
          if (trait === "caimento") return { l: `Mira cómo queda el calce: no marca, no transparenta y estiliza muchísimo.`, pt: `Olha como veste bem: não marca, não fica transparente e valoriza muito.` };
          return { l: `De cerca se nota que el material está bien hecho y no parece para nada algo barato.`, pt: `De perto dá para ver que o material é bem feito e não tem cara de coisa barata.` };
        }
        if (cfg.lang === "fr") return { l: `De près, la matière est douce, bien finie et super agréable à porter toute la journée.`, pt: `De perto, o material é macio, bem acabado e ótimo para usar o dia todo.` };
        if (cfg.lang === "de") return { l: `Aus der Nähe merkt man direkt das angenehme Material und die saubere Verarbeitung.`, pt: `De perto você nota na hora o material agradável e o acabamento caprichado.` };
        return { l: `De perto dá para ver o acabamento bem feito e como facilita muito no uso real.`, pt: `` };
      };

      const naturalProof = () => {
        if (cfg.lang === "en-UK") return { l: `I've already reached for it three times this week and even my mate ordered one.`, pt: `Já usei três vezes essa semana e até um amigo meu já pediu um igual.` };
        if (cfg.lang === "en-US") return { l: `I've been using it non-stop all week and my friend literally ordered one after seeing mine.`, pt: `Estou usando direto a semana toda e uma amiga minha já pediu um depois de ver o meu.` };
        if (cfg.lang.startsWith("es")) return { l: `Llevo toda la semana usándolo sin parar y ya se lo recomendé a dos amigos.`, pt: `Estou usando a semana toda sem parar e já indiquei para dois amigos.` };
        if (cfg.lang === "fr") return { l: `Je l'utilise tout le temps cette semaine et deux proches l'ont déjà commandé aussi.`, pt: `Estou usando direto essa semana e duas pessoas próximas já pediram também.` };
        if (cfg.lang === "de") return { l: `Ich nutze es diese Woche fast täglich und zwei Freunde haben es sich direkt nachbestellt.`, pt: `Estou usando quase todo dia esta semana e dois amigos já pediram igual.` };
        return { l: `Já virou item fixo aqui na minha semana e todo mundo que vê pergunta onde comprei.`, pt: `` };
      };

      const naturalCta = () => {
        if (cfg.lang === "en-UK") return { l: `I've tagged it in the orange basket below if you want to have a look at the colours and sizes.`, pt: `Deixei marcado na cestinha laranja aqui embaixo se você quiser dar uma olhada nas cores e tamanhos.` };
        if (cfg.lang === "en-US") return { l: `I linked it right below in case you want to check the reviews or pick your size.`, pt: `Deixei o link aqui embaixo caso você queira ver as avaliações ou escolher seu tamanho.` };
        if (cfg.lang.startsWith("es")) return { l: `Te lo dejo etiquetado aquí abajo por si quieres ver los colores y tallas disponibles.`, pt: `Deixei marcado aqui embaixo caso você queira ver as cores e tamanhos disponíveis.` };
        if (cfg.lang === "fr") return { l: `Je te l'ai identifié juste en bas si tu veux voir les couleurs et les avis.`, pt: `Deixei marcado aqui embaixo se você quiser ver as cores e avaliações.` };
        if (cfg.lang === "de") return { l: `Ich hab's dir unten verlinkt, falls du dir die Farben und Größen anschauen willst.`, pt: `Deixei marcado aqui embaixo caso queira ver as cores e tamanhos.` };
        return { l: `Deixei o link marcado aqui embaixo se você quiser dar uma olhada nos detalhes.`, pt: `` };
      };

      const h = naturalHook(), c = naturalContext(), dt = naturalDetail(), pr = naturalProof(), ct = naturalCta();
      return [
        { time: "0–3s", title: "Abertura natural", line: h.l, pt: isPt ? "" : h.pt, cue: "Close espontâneo" },
        { time: "3–8s", title: "Contexto real", line: c.l, pt: isPt ? "" : c.pt, cue: "Uso na rotina" },
        { time: "8–20s", title: "Ponto forte", line: dt.l, pt: isPt ? "" : dt.pt, cue: "Mostre o detalhe" },
        { time: "20–26s", title: "Prova leve", line: pr.l, pt: isPt ? "" : pr.pt, cue: "Experiência real" },
        { time: "26–30s", title: "Fechamento", line: ct.l, pt: isPt ? "" : ct.pt, cue: "Sinalize o link" },
      ];
    };

    view.innerHTML = `
      <div class="page-head">
        <div>
          <span class="eyebrow">Roteiro Viral · TikTok Shop</span>
          <h1>Estúdio de <span class="text-gold">Roteiro Viral</span></h1>
          <p>Converse por texto ou áudio como no ChatGPT — os resultados do seu roteiro pronto saem ao vivo na direita.</p>
        </div>
      </div>

      <div class="vs-layout vs-chat-layout">
        <section class="vs-chat glass">
          <div class="vsc-topbar">
            <div class="vsc-brand-pill"><span class="hk-dot"></span><span>Assistente Nomad Class</span></div>
            <button type="button" class="vsc-clear" id="vsClear">Limpar chat</button>
          </div>

          <div class="vsc-messages" id="vsMessages"></div>

          ${adminData.prompts.length ? `<div class="vsc-admin-prompts" id="vsAdminPrompts">${adminData.prompts.map((p) => `<button type="button" class="vsc-prompt-chip" data-prompt="${esc(p.text)}" title="${esc(p.text)}">${esc(p.title)}</button>`).join("")}</div>` : ""}

          <div class="vsc-composer">
            <textarea id="vsInput" rows="1" placeholder="Produto, país e ideia..."></textarea>
            <button type="button" class="vsc-mic" id="vsMicBtn" aria-label="Gravar áudio" title="Falar por áudio">${icon("mic", 18)}</button>
            <button type="button" class="vsc-send" id="vsSendBtn" aria-label="Enviar" title="Gerar roteiro">${icon("send", 17)}</button>
          </div>
          <div class="vsc-voice-status" id="vsVoiceStatus" hidden><span class="vsc-pulse"></span>Ouvindo seu áudio… fale o produto, país e ideia</div>
        </section>

        <section class="vs-output glass" id="vsOutput"></section>
      </div>`;

    const renderMessages = () => {
      const box = $("#vsMessages");
      box.innerHTML = saved.messages.map((m) => `
        <div class="vsc-msg ${m.role}">
          <span class="vsc-av">${m.role === "user" ? "EU" : "NC"}</span>
          <div class="vsc-bubble">${m.text.replace(/\n/g, "<br>")}</div>
        </div>`).join("");
      box.scrollTop = box.scrollHeight;
    };

    const renderOutput = () => {
      if (!saved.hasResult) {
        $("#vsOutput").innerHTML = `
          <div class="vso-empty">
            <div class="vso-empty-ic">${icon("edit", 24)}</div>
            <h3>Seu roteiro aparece aqui</h3>
            <p>Envie uma mensagem ou fale por áudio no chat ao lado informando o produto, o país e a sua ideia — o plano de ação e a fala pronta serão montados aqui.</p>
          </div>`;
        return;
      }

      const beats = buildScript(saved);
      const langLabel = (LANGS.find((l) => l.id === saved.lang) || LANGS[0]).label;
      const countryLabel = (COUNTRIES.find((c) => c.code === saved.country) || COUNTRIES[0]).name;
      const speechOnly = beats.map((b) => b.line).join("\n\n");
      const fullText = `ROTEIRO VIRAL — ${saved.product} (${countryLabel} · ${langLabel})\n\n` + beats.map((b) => `[${b.time}] ${b.title} (${b.cue})\n"${b.line}"`).join("\n\n");

      $("#vsOutput").innerHTML = `
        <div class="vso-head">
          <div>
            <small>${countryLabel.toUpperCase()} · ${langLabel.toUpperCase()}</small>
            <h3>${saved.product || "Seu produto"}</h3>
          </div>
          <div class="vso-btns">
            <button type="button" class="btn btn-ghost btn-sm" id="vsVariant">${icon("trending", 14)} Outra variação</button>
            <button type="button" class="btn btn-gold btn-sm" id="vsCopySpeech">${icon("file", 14)} Copiar fala</button>
          </div>
        </div>

        <div class="vs-timeline">
          ${beats.map((b) => `
            <div class="vst-row">
              <div class="vst-meta">
                <span class="st-time">${b.time}</span>
                <b>${b.title}</b>
                <em>${b.cue}</em>
              </div>
              <p class="vst-line">"${b.line}"</p>
              ${b.pt ? `<p class="vst-pt"><b>PT-BR:</b> "${b.pt}"</p>` : ""}
            </div>`).join("")}
        </div>

        <div class="vs-checklist">
          <span><b>Gravação:</b> luz natural, sem introdução longa e produto visível nos primeiros 2s.</span>
          <button type="button" class="link-sm" id="vsCopyAll">Copiar com tempos</button>
        </div>`;

      $("#vsVariant").addEventListener("click", () => {
        clearTimers();
        renderLoading("Criando um novo ângulo de roteiro…");
        pendingTimer = setTimeout(() => {
          saved.variant = (saved.variant + 1) % 3;
          state.viralScript = saved; save();
          renderOutput();
        }, 1400);
      });
      $("#vsCopySpeech").addEventListener("click", () => {
        (navigator.clipboard ? navigator.clipboard.writeText(speechOnly) : Promise.reject())
          .then(() => toast("Fala copiada", `Roteiro em ${langLabel} pronto para gravar`, "check"))
          .catch(() => toast("Copie manualmente", "Selecione o texto da fala corrida", "info"));
      });
      $("#vsCopyAll").addEventListener("click", () => {
        (navigator.clipboard ? navigator.clipboard.writeText(fullText) : Promise.reject())
          .then(() => toast("Roteiro completo copiado", "Com tempos, falas e direção de cena", "check"))
          .catch(() => toast("Copie manualmente", "Selecione o texto do roteiro", "info"));
      });
    };

    let pendingTimer = null;
    let stageTimers = [];
    const clearTimers = () => {
      clearTimeout(pendingTimer);
      stageTimers.forEach(clearTimeout);
      stageTimers = [];
    };
    const renderLoading = (msg = "Analisando produto e contexto…") => {
      $("#vsOutput").innerHTML = `
        <div class="vso-loading">
          <div class="vso-spinner"></div>
          <b id="vsoLoadTitle">${msg}</b>
          <small id="vsoLoadSub">Ajustando tom natural para a cultura do país escolhido</small>
          <div class="vso-skel-list"><span></span><span></span><span></span><span></span></div>
        </div>`;
    };

    const sendUserMessage = (text) => {
      const msg = (text || "").trim();
      if (!msg) return;
      clearTimers();
      saved.messages.push({ role: "user", text: msg });
      renderMessages();
      const box = $("#vsMessages");
      const typing = document.createElement("div");
      typing.className = "vsc-msg assistant vsc-typing-row";
      typing.innerHTML = `<span class="vsc-av">NC</span><div class="vsc-bubble vsc-typing"><i></i><i></i><i></i><span id="vscThinkLabel">Lendo seu briefing…</span></div>`;
      box.appendChild(typing);
      box.scrollTop = box.scrollHeight;
      renderLoading("Lendo produto, contexto e país…");

      const delay = 2800 + Math.floor(Math.random() * 800);
      stageTimers.push(setTimeout(() => {
        const lbl = $("#vscThinkLabel"), t = $("#vsoLoadTitle"), s = $("#vsoLoadSub");
        if (lbl) lbl.textContent = "Adaptando à cultura local…";
        if (t) t.textContent = "Adaptando gírias e cultura local…";
        if (s) s.textContent = "Buscando uma abertura espontânea que prenda nos 2 primeiros segundos";
      }, 950));
      stageTimers.push(setTimeout(() => {
        const lbl = $("#vscThinkLabel"), t = $("#vsoLoadTitle"), s = $("#vsoLoadSub");
        if (lbl) lbl.textContent = "Refinando fala natural…";
        if (t) t.textContent = "Refinando fala natural sem parecer propaganda…";
        if (s) s.textContent = "Montando tradução PT-BR para você validar cada frase";
      }, 2000));

      pendingTimer = setTimeout(() => {
        parsePrompt(msg);
        const langLabel = (LANGS.find((l) => l.id === saved.lang) || LANGS[0]).label;
        const countryLabel = (COUNTRIES.find((c) => c.code === saved.country) || COUNTRIES[0]).name;
        saved.messages.push({
          role: "assistant",
          text: `Pronto! Criei um roteiro natural para **${saved.product}** em **${countryLabel}** (${langLabel}) com tradução para você validar cada fala ali na direita.`.replace(/\*\*(.*?)\*\*/g, "<b>$1</b>"),
        });
        state.viralScript = saved; save();
        renderMessages();
        renderOutput();
      }, delay);
    };
    onCleanup(clearTimers);

    const input = $("#vsInput");
    const autoSize = () => { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 120) + "px"; };
    input.addEventListener("input", autoSize);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        const val = input.value;
        input.value = ""; autoSize();
        sendUserMessage(val);
      }
    });
    $("#vsSendBtn").addEventListener("click", () => {
      const val = input.value;
      input.value = ""; autoSize();
      sendUserMessage(val);
    });
    $$("#vsAdminPrompts .vsc-prompt-chip").forEach((b) => b.addEventListener("click", () => {
      input.value = b.dataset.prompt + (input.value ? " — " + input.value : "");
      autoSize();
      input.focus();
    }));
    $("#vsClear").addEventListener("click", () => {
      saved.messages = [...defaultChat];
      saved.hasResult = false;
      saved.product = "";
      saved.idea = "";
      state.viralScript = saved; save();
      renderMessages();
      renderOutput();
    });

    // Ditado por áudio (Web Speech API)
    let recognition = null;
    let listening = false;
    const micBtn = $("#vsMicBtn");
    const voiceStatus = $("#vsVoiceStatus");
    const stopVoice = () => {
      listening = false;
      micBtn.classList.remove("recording");
      voiceStatus.hidden = true;
      if (recognition) { try { recognition.stop(); } catch (_) {} }
    };
    micBtn.addEventListener("click", () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        toast("Áudio indisponível neste navegador", "Use Chrome/Safari ou digite sua ideia no chat", "info");
        return;
      }
      if (listening) { stopVoice(); return; }
      recognition = new SR();
      recognition.lang = "pt-BR";
      recognition.interimResults = true;
      recognition.continuous = true;
      const base = input.value ? input.value + " " : "";
      recognition.onstart = () => {
        listening = true;
        micBtn.classList.add("recording");
        voiceStatus.hidden = false;
      };
      recognition.onresult = (ev) => {
        let transcript = "";
        for (let i = 0; i < ev.results.length; i++) transcript += ev.results[i][0].transcript;
        input.value = (base + transcript).trimStart();
        autoSize();
      };
      recognition.onerror = () => {
        stopVoice();
        toast("Não foi possível capturar áudio", "Verifique a permissão do microfone", "info");
      };
      recognition.onend = () => stopVoice();
      try { recognition.start(); } catch (_) { stopVoice(); }
    });
    onCleanup(stopVoice);

    renderMessages();
    renderOutput();
  }

  /* ===== PRODUTOS EM ALTA ===== */
  function viewProducts() {
    let country = PRODUCT_COUNTRIES.find((c) => c.code === (state.prodCountry || "UK")) || PRODUCT_COUNTRIES[0];
    const saved = () => state.savedProducts || (state.savedProducts = []);
    const hash = (s) => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
    const compact = (n) => n >= 1e6 ? (n / 1e6).toFixed(1).replace(".", ",") + "M" : n >= 1e3 ? (n / 1e3).toFixed(1).replace(".", ",") + "K" : String(Math.round(n));
    const money = (v, c) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: c, maximumFractionDigits: c === "JPY" ? 0 : 2, minimumFractionDigits: c === "JPY" ? 0 : 2 }).format(v);
    const localPrice = (usd, c) => c.currency === "JPY" ? Math.round((usd * c.rate) / 100) * 100 - 10 : c.currency === "MXN" ? Math.round(usd * c.rate / 10) * 10 - 1 : Math.ceil(usd * c.rate) - 0.01;

    const rank = () => {
      const admList = PRODUCTS.filter((p) => p.admAdded).map((p, idx) => {
        const price = localPrice(p.price, country);
        const sales = Math.round(p.sales || 1500);
        return {
          ...p, rank: idx + 1, priceL: price,
          viewsN: (p.views || 2.5) * 1e6, likesN: (p.likes || 0.25) * 1e6,
          salesN: sales, revenue: sales * price,
        };
      });
      const real = typeof REAL_PRODUCTS !== "undefined" && REAL_PRODUCTS[country.code];
      if (real && real.length) {
        const mapped = real.map((p) => {
          const id = `${country.code.toLowerCase()}-${p.rank}-${p.videoId}`;
          const shortTitle = p.name.split(",")[0].trim();
          const hook = `Mostre o caimento real de "${shortTitle}" nos primeiros 2 segundos, direto no corpo, sem introdução longa.`;
          const angle = `Prova visual de uso real + gatilho de estilo e urgência no TikTok Shop (${country.name}).`;
          const why = [
            `Faturamento de ${p.revenue} nos últimos 7 dias com ${p.sold} unidades vendidas`,
            `${p.views} visualizações e ${p.likes} curtidas no vídeo de @${p.creator}`,
            p.ad ? "Criativo rodando com tráfego pago ativo (AD) validando escala" : "Tração orgânica forte no formato de demonstração rápida"
          ];
          return {
            id,
            rank: p.rank,
            name: p.name,
            cat: p.cat,
            creator: p.creator,
            ad: p.ad,
            trend: p.trend,
            img: p.thumb,
            productThumb: p.productThumb || p.thumb,
            videoId: p.videoId,
            videoUrl: p.videoUrl,
            productUrl: p.productUrl,
            priceL: p.avgTicket || 0,
            viewsN: p.viewsN,
            likesN: p.likesN,
            salesN: p.soldN,
            revenue: p.revenueN,
            viewsStr: p.views,
            likesStr: p.likes,
            soldStr: p.sold,
            revenueStr: p.revenue,
            hook,
            angle,
            why,
            isReal: true
          };
        });
        return [...admList, ...mapped];
      }
      return PRODUCTS.map((p) => {
        const f = country.reach * (0.62 + (hash(p.id + country.code) % 70) / 100);
        const price = localPrice(p.price, country);
        const sales = Math.round(p.sales * f);
        return { ...p, priceL: price, viewsN: p.views * 1e6 * f, likesN: p.likes * 1e6 * f, salesN: sales, revenue: sales * price };
      }).sort((a, b) => b.revenue - a.revenue);
    };

    view.innerHTML = `
      <div class="page-head prod-head">
        <div>
          <span class="eyebrow">Ranking semanal · TikTok Shop</span>
          <h1>Produtos em <span class="text-gold">alta</span></h1>
          <p>Os produtos que mais estão faturando lá fora nos últimos 7 dias — com o gancho, o ângulo e o roteiro para você replicar.</p>
        </div>
        <div class="country-filter" id="countryFilter">
          <button class="cf-btn" id="cfBtn" type="button">
            <span class="cf-label">País</span>
            <span class="cf-code" id="cfCode">${country.code}</span>
            <b id="cfName">${country.name}</b>
            ${icon("chevronDown", 16)}
          </button>
          <div class="cf-menu" id="cfMenu">
            <div class="cf-menu-head"><span class="cf-ic">${icon("globe", 18)}</span><div><b>Mercado</b><small>De qual TikTok Shop vem o ranking</small></div></div>
            <div class="cf-grid">
              ${PRODUCT_COUNTRIES.map((c) => `<button type="button" class="cf-opt ${c.code === country.code ? "active" : ""}" data-c="${c.code}"><span class="cf-code">${c.code}</span><span>${c.name}</span><i class="cf-check">${icon("check", 13)}</i></button>`).join("")}
            </div>
          </div>
        </div>
      </div>
      <div class="prod-summary" id="prodSummary"></div>
      <div class="prod-grid" id="prodGrid"></div>`;

    const render = () => {
      const list = rank(), c = country.currency;
      const totalRev = list.reduce((a, p) => a + p.revenue, 0), totalSales = list.reduce((a, p) => a + p.salesN, 0);
      $("#prodSummary").innerHTML = `
        <div class="ps-item"><small>Faturamento do top ${list.length}</small><b class="text-gold">${money(totalRev, c)}</b></div>
        <div class="ps-item"><small>Vendas na semana</small><b>${compact(totalSales)}</b></div>
        <div class="ps-item"><small>Ticket médio</small><b>${money(totalRev / (totalSales || 1), c)}</b></div>
        <div class="ps-item"><small>Produto nº 1</small><b>${list[0].name.split(" ").slice(0, 3).join(" ")}</b></div>`;
      $("#prodGrid").innerHTML = list.map((p, i) => {
        const isSaved = saved().includes(p.id);
        const videoHref = p.videoUrl || `https://www.tiktok.com/search?q=${encodeURIComponent(p.name)}`;
        return `<article class="pd-card">
          <div class="pd-media" style="${bg(p.img)}" ${p.videoId ? `data-vid="${p.videoId}" data-title="${p.name.replace(/"/g, "&quot;")}" role="button" tabindex="0" aria-label="Reproduzir vídeo de ${p.name.replace(/"/g, "&quot;")}"` : ""}>
            ${p.videoId ? `<span class="pd-play-badge" aria-hidden="true">${icon("play", 18)}</span><button class="pd-close-vid" type="button" data-close-vid aria-label="Fechar vídeo">${icon("x", 14)}</button>` : ""}
            <span class="pd-rank ${i < 3 ? "top" : ""}">#${p.rank || i + 1}</span>
            <button class="pd-save ${isSaved ? "on" : ""}" data-save="${p.id}" aria-label="Salvar">${icon("bookmark", 16)}</button>
            <div class="pd-tags">${p.ad ? `<span class="pd-ad">AD</span>` : ""}${(p.trend || i < 3) ? `<span class="pd-trend">${icon("trending", 12)} ${p.trend ? "Trend" : "Em alta"}</span>` : ""}<span class="pd-cat">${p.cat}</span></div>
          </div>
          <div class="pd-body">
            <div class="pd-product">
              <span class="pd-thumb" style="${bg(p.productThumb || p.img)}"></span>
              <div>
                <b>${p.name}</b>
                <div class="pd-links">
                  <a href="${videoHref}" target="_blank" rel="noopener">${icon("play", 10)} Ver no TikTok</a>
                  ${p.productUrl ? `<a href="${p.productUrl}" target="_blank" rel="noopener">Ver produto</a>` : ""}
                </div>
              </div>
            </div>
            <div class="pd-creator"><span class="avatar dark round">${p.creator.slice(0, 2).toUpperCase()}</span><span class="pd-handle">@${p.creator}</span><em>${p.priceL ? (p.isReal ? "~" : "") + money(p.priceL, c) : ""}</em></div>
            <div class="pd-metrics">
              <span>${icon("eye", 14)} ${p.viewsStr || compact(p.viewsN)}</span>
              <span>${icon("heart", 14)} ${p.likesStr || compact(p.likesN)}</span>
              <span>${icon("creditCard", 14)} ${p.soldStr || compact(p.salesN)}</span>
              <span class="rev">${p.revenueStr || money(p.revenue, c)}</span>
            </div>
            <div class="pd-actions">
              <button class="btn btn-ghost btn-sm" data-why="${p.id}">${icon("trending", 15)} Por que viralizou</button>
              <button class="btn btn-ghost btn-sm gold" data-script="${p.id}">${icon("edit", 15)} Gerar roteiro viral</button>
            </div>
          </div>
        </article>`;
      }).join("");
    };

    // Filtro de país
    const filter = $("#countryFilter");
    $("#cfBtn").addEventListener("click", (e) => { e.stopPropagation(); filter.classList.toggle("open"); });
    const closeMenu = (e) => { if (!filter.contains(e.target)) filter.classList.remove("open"); };
    document.addEventListener("click", closeMenu);
    onCleanup(() => document.removeEventListener("click", closeMenu));
    $$(".cf-opt", filter).forEach((b) => b.addEventListener("click", () => {
      country = PRODUCT_COUNTRIES.find((c) => c.code === b.dataset.c);
      state.prodCountry = country.code; save();
      $$(".cf-opt", filter).forEach((x) => x.classList.toggle("active", x === b));
      $("#cfCode").textContent = country.code; $("#cfName").textContent = country.name;
      filter.classList.remove("open");
      render();
    }));

    // Ações dos cards
    const openModal = (html) => {
      const m = document.createElement("div");
      m.className = "pd-modal";
      m.innerHTML = `<div class="pdm-backdrop" data-close></div><div class="pdm-panel">${html}<button class="pdm-x" data-close aria-label="Fechar">${icon("x", 18)}</button></div>`;
      document.body.appendChild(m);
      m.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) m.remove(); });
      const esc = (e) => { if (e.key === "Escape") { m.remove(); document.removeEventListener("keydown", esc); } };
      document.addEventListener("keydown", esc);
      onCleanup(() => m.remove());
      return m;
    };
    const head = (p) => `<div class="pdm-head"><span class="pd-thumb lg" style="${bg(p.productThumb || p.img)}"></span><div><small>${country.name} · ${p.cat}</small><h3>${p.name}</h3></div></div>`;

    // Vídeo inline no card (hover = preview mudo, clique = player interativo)
    const grid = $("#prodGrid");
    let hoverTimer = null;
    const stopMedia = (media) => {
      if (!media) return;
      media.classList.remove("is-hovering", "is-playing");
      media.querySelector(".pd-player-frame")?.remove();
    };
    const mountPlayer = (media, pinned) => {
      const vid = media?.dataset.vid;
      if (!vid) return;
      if (pinned) {
        $$(".pd-media.is-playing", grid).forEach((m) => { if (m !== media) stopMedia(m); });
      }
      const existing = media.querySelector(".pd-player-frame");
      if (existing && ((pinned && media.classList.contains("is-playing")) || (!pinned && existing.dataset.mode === "hover"))) return;
      existing?.remove();
      const params = pinned
        ? "controls=1&progress_bar=1&play_button=1&fullscreen_button=1&volume_control=1&timestamp=0&loop=1&autoplay=1&music_info=0&description=0&rel=0&native_context_menu=0&closed_caption=0"
        : "controls=0&progress_bar=1&play_button=0&fullscreen_button=0&volume_control=0&timestamp=0&loop=1&autoplay=1&muted=1&music_info=0&description=0&rel=0&native_context_menu=0&closed_caption=0";
      const ifr = document.createElement("iframe");
      ifr.className = "pd-player-frame";
      ifr.dataset.mode = pinned ? "pinned" : "hover";
      ifr.src = `https://www.tiktok.com/player/v1/${vid}?${params}`;
      ifr.title = media.dataset.title || "TikTok video";
      ifr.allow = "autoplay; fullscreen; encrypted-media; picture-in-picture";
      ifr.allowFullscreen = true;
      ifr.addEventListener("load", () => ifr.classList.add("ready"));
      media.prepend(ifr);
      media.classList.toggle("is-playing", pinned);
      media.classList.toggle("is-hovering", !pinned);
    };
    grid.addEventListener("mouseover", (e) => {
      const media = e.target.closest(".pd-media[data-vid]");
      if (!media || media.classList.contains("is-playing")) return;
      if (e.relatedTarget && media.contains(e.relatedTarget)) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => {
        if (media.matches(":hover") && !media.classList.contains("is-playing")) mountPlayer(media, false);
      }, 160);
    });
    grid.addEventListener("mouseout", (e) => {
      const media = e.target.closest(".pd-media[data-vid]");
      if (!media) return;
      if (e.relatedTarget && media.contains(e.relatedTarget)) return;
      clearTimeout(hoverTimer);
      if (!media.classList.contains("is-playing")) stopMedia(media);
    });

    $("#prodGrid").addEventListener("click", (e) => {
      const closeVid = e.target.closest("[data-close-vid]");
      if (closeVid) { e.stopPropagation(); stopMedia(closeVid.closest(".pd-media")); return; }
      const sv = e.target.closest("[data-save]"), why = e.target.closest("[data-why]"), sc = e.target.closest("[data-script]");
      if (!sv && !why && !sc) {
        const media = e.target.closest(".pd-media[data-vid]");
        if (media) { mountPlayer(media, true); return; }
      }
      if (sv) {
        const id = sv.dataset.save, arr = saved(), i = arr.indexOf(id);
        i > -1 ? arr.splice(i, 1) : arr.push(id); save();
        sv.classList.toggle("on", i === -1);
        const item = rank().find((x) => x.id === id);
        toast(i === -1 ? "Produto salvo" : "Removido dos salvos", item ? item.name : "", "bookmark");
      }
      if (why) {
        const p = rank().find((x) => x.id === why.dataset.why);
        openModal(`${head(p)}
          <div class="pdm-stats"><div><small>Visualizações</small><b>${p.viewsStr || compact(p.viewsN)}</b></div><div><small>Vendas</small><b>${p.soldStr || compact(p.salesN)}</b></div><div><small>Faturamento</small><b class="text-gold">${p.revenueStr || money(p.revenue, country.currency)}</b></div></div>
          <div class="pdm-block"><span>Gancho que prendeu</span><p>${p.hook}</p></div>
          <div class="pdm-block"><span>Ângulo de venda</span><p>${p.angle}</p></div>
          <div class="pdm-block"><span>Por que viralizou</span><ul>${p.why.map((w) => `<li>${icon("check", 14)} ${w}</li>`).join("")}</ul></div>`);
      }
      if (sc) {
        const p = rank().find((x) => x.id === sc.dataset.script);
        const price = p.priceL ? money(p.priceL, country.currency) : "preço promocional";
        const steps = [
          ["0–3s", "Gancho", p.hook],
          ["3–8s", "Problema", `Mostre a dor que o produto resolve. Fale direto com quem sofre com isso: "Se você também passa por isso, assiste até o final."`],
          ["8–22s", "Demonstração", `Use o produto na câmera, sem cortes longos. ${p.angle} Destaque 2 benefícios visíveis.`],
          ["22–27s", "Prova", `Mostre resultado ou reação real. Cite que já são ${compact(p.salesN)} vendidos em ${country.name}.`],
          ["27–30s", "CTA", `"Tá saindo por ${price} no carrinho laranja aqui embaixo — corre que o estoque está acabando."`],
        ];
        const text = `ROTEIRO VIRAL — ${p.name} (${country.name})\n\n` + steps.map((s) => `[${s[0]}] ${s[1].toUpperCase()}: ${s[2]}`).join("\n\n");
        const m = openModal(`${head(p)}
          <div class="pdm-script">${steps.map((s) => `<div class="pdm-step"><span class="st-time">${s[0]}</span><div><b>${s[1]}</b><p>${s[2]}</p></div></div>`).join("")}</div>
          <button class="btn btn-gold btn-block" id="copyScript">${icon("file", 16)} Copiar roteiro</button>`);
        $("#copyScript", m).addEventListener("click", () => {
          (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast("Roteiro copiado", "Cole no seu bloco de notas", "check")).catch(() => toast("Não foi possível copiar", "Selecione o texto manualmente", "info"));
        });
      }
    });

    render();
  }

  /* ===== CALCULADORA ===== */
  const CURRENCIES = [
    { cur: "USD", symbol: "US$", label: "Dólar (EUA)", rate: 5.75, defaultPrice: 39.9 },
    { cur: "GBP", symbol: "£", label: "Libra (UK)", rate: 7.25, defaultPrice: 34.9 },
    { cur: "EUR", symbol: "€", label: "Euro (Europa)", rate: 6.1, defaultPrice: 36.9 },
    { cur: "MXN", symbol: "MX$", label: "Peso (México)", rate: 0.29, defaultPrice: 599 },
    { cur: "JPY", symbol: "¥", label: "Iene (Japão)", rate: 0.038, defaultPrice: 4900 },
  ];

  function viewCalculator() {
    const saved = state.calcV2 || {};
    const mktCur = (MARKETS.find((x) => x.code === state.market) || MARKETS[0]).currency;
    let curObj = CURRENCIES.find((c) => c.cur === (saved.cur || mktCur)) || CURRENCIES[0];
    let price = saved.price != null ? saved.price : curObj.defaultPrice;
    let comm = saved.comm != null ? saved.comm : 15;
    let salesPerDay = saved.sales != null ? saved.sales : 10;
    let dayTotal = saved.dayTotal != null ? saved.dayTotal : "";
    let rate = saved.rates?.[curObj.cur] || curObj.rate;

    const presets = [10, 15, 20, 25, 30];
    const volPresets = [1, 5, 10, 25, 50];

    view.innerHTML = `
      <div class="page-head">
        <div>
          <span class="eyebrow">Simulador de comissionamento</span>
          <h1>Calculadora de <span class="text-gold">ganhos em Real</span></h1>
          <p>Coloque o valor do produto no TikTok Shop e a sua % de comissão para ver na hora quanto cai no seu bolso em reais no saque.</p>
        </div>
      </div>

      <section class="calc calc-v2">
        <div class="card calc-panel">
          <div class="cp-block">
            <div class="cp-label-row">
              <span>Moeda da loja</span>
              <small id="rateStatus" class="rate-status">Cotação de referência</small>
            </div>
            <div class="cur-tabs" id="curTabs">
              ${CURRENCIES.map((c) => `
                <button type="button" class="cur-tab ${c.cur === curObj.cur ? "active" : ""}" data-cur="${c.cur}">
                  <b>${c.symbol}</b>
                  <span>${c.cur}</span>
                </button>`).join("")}
            </div>
          </div>

          <div class="cp-block">
            <div class="cp-label-row">
              <span>1. Valor do produto no TikTok Shop</span>
              <small class="muted" id="curNameLabel">${curObj.label}</small>
            </div>
            <div class="big-money-input">
              <span class="bmi-sym" id="bmiSym">${curObj.symbol}</span>
              <input type="number" id="inpPrice" step="${curObj.cur === "JPY" ? "10" : "0.1"}" min="0" value="${price}" />
            </div>
          </div>

          <div class="cp-block">
            <div class="cp-label-row">
              <span>2. Sua comissão por venda</span>
              <div class="comm-badge-wrap">
                <input type="number" id="inpComm" min="1" max="80" step="0.5" value="${comm}" />
                <span>%</span>
              </div>
            </div>
            <input type="range" class="gold-slider" id="rngComm" min="1" max="50" step="1" value="${Math.min(50, comm)}" />
            <div class="quick-pills" id="commPills">
              ${presets.map((p) => `<button type="button" class="q-pill ${p === comm ? "active" : ""}" data-p="${p}">${p}%</button>`).join("")}
            </div>
          </div>

          <div class="cp-divider"></div>

          <div class="cp-bottom-grid">
            <div class="cp-sub-field">
              <div class="cp-label-row">
                <span>3. Quantidade de vendas</span>
              </div>
              <div class="vol-pills" id="volPills">
                ${volPresets.map((v) => `<button type="button" class="q-pill ${v === salesPerDay ? "active" : ""}" data-v="${v}">${v}x</button>`).join("")}
              </div>
              <div class="sales-custom">
                <button type="button" class="sc-step" id="salesDec" aria-label="Diminuir vendas">−</button>
                <input type="number" id="inpSales" min="1" step="1" value="${salesPerDay}" aria-label="Quantidade personalizada de vendas" />
                <span class="sc-unit" id="salesUnit">${salesPerDay === 1 ? "venda" : "vendas"}</span>
                <button type="button" class="sc-step" id="salesInc" aria-label="Aumentar vendas">+</button>
              </div>
            </div>
            <div class="cp-sub-field">
              <div class="cp-label-row">
                <span>Câmbio no saque (1 <em id="rateCurCode" style="font-style:normal">${curObj.cur}</em>)</span>
              </div>
              <div class="rate-inline">
                <span>R$</span>
                <input type="number" id="inpRate" step="0.01" min="0.001" value="${rate}" />
              </div>
            </div>
          </div>

          <div class="cp-block cp-day-total">
            <div class="cp-label-row">
              <span>4. Valor total que fiz no dia (em <em id="dayTotalCurCode" style="font-style:normal">${curObj.cur}</em>)</span>
              <button type="button" class="link-sm" id="clearDayTotal" ${dayTotal ? "" : "hidden"}>Limpar</button>
            </div>
            <div class="rate-inline">
              <span id="dayTotalSym">${curObj.symbol}</span>
              <input type="number" id="inpDayTotal" min="0" step="0.01" value="${dayTotal}" placeholder="Ex: 1000 (opcional — se já souber o total do dia)" />
            </div>
          </div>

          <div class="cp-actions">
            <button type="button" class="btn btn-gold btn-lg calc-submit-btn" id="btnCalc">
              ${icon("calculator", 18)}
              <span>Calcular</span>
            </button>
            <small class="calc-dirty-hint" id="calcDirtyHint" hidden>Valores alterados — clique em <b>Calcular</b> para atualizar</small>
          </div>
        </div>

        <div class="card calc-result calc-payout" id="calcResult"></div>
      </section>`;

    const inpPrice = $("#inpPrice"), inpComm = $("#inpComm"), rngComm = $("#rngComm"), inpRate = $("#inpRate"), inpSales = $("#inpSales"), inpDayTotal = $("#inpDayTotal");
    const fmtCur = (val, c = curObj.cur) => new Intl.NumberFormat("pt-BR", {
      style: "currency", currency: c,
      minimumFractionDigits: c === "JPY" ? 0 : 2,
      maximumFractionDigits: c === "JPY" ? 0 : 2,
    }).format(val);
    const fmtBRL = (val) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(val);

    const updateSliderFill = () => {
      const min = +rngComm.min, max = +rngComm.max, val = Math.min(max, Math.max(min, +inpComm.value || 0));
      const pct = ((val - min) / (max - min)) * 100;
      rngComm.style.setProperty("--fill", pct + "%");
    };

    const updateControlsUI = () => {
      const sVal = Math.max(1, Math.round(parseFloat(inpSales.value) || 1));
      const cVal = Math.max(0, Math.min(100, parseFloat(inpComm.value) || 0));
      const rawDT = parseFloat(inpDayTotal.value);
      const hasDT = !isNaN(rawDT) && rawDT > 0;
      $("#clearDayTotal").hidden = !hasDT;
      $("#salesUnit").textContent = sVal === 1 ? "venda" : "vendas";
      updateSliderFill();
      $$("#commPills .q-pill").forEach((b) => b.classList.toggle("active", +b.dataset.p === cVal));
      $$("#volPills .q-pill").forEach((b) => b.classList.toggle("active", +b.dataset.v === sVal));
    };

    const markDirty = () => {
      updateControlsUI();
      const hint = $("#calcDirtyHint");
      const btn = $("#btnCalc");
      if (hint) hint.hidden = false;
      if (btn) btn.classList.add("pulse-ready");
    };

    const render = (animate = false) => {
      price = Math.max(0, parseFloat(inpPrice.value) || 0);
      comm = Math.max(0, Math.min(100, parseFloat(inpComm.value) || 0));
      rate = Math.max(0.0001, parseFloat(inpRate.value) || curObj.rate);
      salesPerDay = Math.max(1, Math.round(parseFloat(inpSales.value) || 1));
      inpSales.value = salesPerDay;
      const rawDayTotal = parseFloat(inpDayTotal.value);
      const hasDayTotal = !isNaN(rawDayTotal) && rawDayTotal > 0;
      dayTotal = hasDayTotal ? rawDayTotal : "";
      updateControlsUI();

      const hint = $("#calcDirtyHint");
      const btn = $("#btnCalc");
      if (hint) hint.hidden = true;
      if (btn) btn.classList.remove("pulse-ready");

      const commForeign = price * (comm / 100);
      const commBRL = commForeign * rate;
      const salesForeign = commForeign * salesPerDay;
      const salesBRL = salesForeign * rate;
      const dayForeign = hasDayTotal ? rawDayTotal : salesForeign;
      const dayBRL = dayForeign * rate;
      const monthForeign = dayForeign * 30;
      const monthBRL = dayBRL * 30;

      const resEl = $("#calcResult");
      resEl.innerHTML = hasDayTotal ? `
        <div class="cpay-top">
          <div class="cpay-head">
            <small class="lbl">Conversão real do seu dia (em Real)</small>
            <span class="badge badge-gold">${fmtCur(rawDayTotal)} em ${curObj.cur}</span>
          </div>
          <div class="cpay-hero text-gold">${fmtBRL(dayBRL)}</div>
          <div class="cpay-foreign">
            <span>Total no dia: <b>${fmtCur(rawDayTotal)}</b></span>
            <i>·</i>
            <span>1 ${curObj.cur} = ${fmtBRL(rate)}</span>
            <i>·</i>
            <span>1 venda: <b>${fmtBRL(commBRL)}</b></span>
          </div>
        </div>

        <div class="cpay-equation cpay-eq-direct">
          <div><small>Valor no dia</small><b>${fmtCur(rawDayTotal)}</b></div>
          <span class="eq-op">×</span>
          <div><small>Câmbio</small><b>${fmtBRL(rate)}</b></div>
          <span class="eq-op">=</span>
          <div class="eq-hl"><small>Total em Real</small><b>${fmtBRL(dayBRL)}</b></div>
        </div>

        <div class="cpay-metrics">
          <div class="cpay-mini">
            <small>Por 1 venda (${comm}%)</small>
            <b>${fmtBRL(commBRL)}</b>
            <span>${fmtCur(commForeign)}</span>
          </div>
          <div class="cpay-mini">
            <small>Por ${salesPerDay} ${salesPerDay === 1 ? "venda" : "vendas"}</small>
            <b>${fmtBRL(salesBRL)}</b>
            <span>${fmtCur(salesForeign)}</span>
          </div>
          <div class="cpay-mini">
            <small>Em 15 dias</small>
            <b>${fmtBRL(dayBRL * 15)}</b>
            <span>${fmtCur(dayForeign * 15)}</span>
          </div>
        </div>

        <div class="cpay-bottom">
          <div class="cpay-proj-title">
            <span>Projeção mantendo esse ritmo</span>
            <small>${fmtCur(rawDayTotal)}/dia</small>
          </div>
          <div class="cpay-grid">
            <div class="cpay-box">
              <small>Em 15 dias</small>
              <b>${fmtBRL(dayBRL * 15)}</b>
              <span>${fmtCur(dayForeign * 15)}</span>
            </div>
            <div class="cpay-box highlight">
              <small>Em 30 dias</small>
              <b class="text-gold">${fmtBRL(monthBRL)}</b>
              <span>${fmtCur(monthForeign)} acumulados</span>
            </div>
          </div>
          <div class="cpay-box cpay-rect-7d">
            <div class="cp7d-left">
              <small>Projeção em 7 dias</small>
              <span>Mantendo ${fmtCur(dayForeign)}/dia durante 7 dias</span>
            </div>
            <div class="cp7d-right">
              <b>${fmtBRL(dayBRL * 7)}</b>
              <span>${fmtCur(dayForeign * 7)}</span>
            </div>
          </div>
        </div>` : `
        <div class="cpay-top">
          <div class="cpay-head">
            <small class="lbl">Você recebe por ${salesPerDay} ${salesPerDay === 1 ? "venda" : "vendas"} (em Real)</small>
            <span class="badge badge-gold">${comm}% de comissão</span>
          </div>
          <div class="cpay-hero text-gold">${fmtBRL(dayBRL)}</div>
          <div class="cpay-foreign">
            <span>Na loja (${salesPerDay}x): <b>${fmtCur(dayForeign)}</b></span>
            <i>·</i>
            <span>1 venda: <b>${fmtBRL(commBRL)}</b></span>
            <i>·</i>
            <span>1 ${curObj.cur} = ${fmtBRL(rate)}</span>
          </div>
        </div>

        <div class="cpay-equation">
          <div><small>Produto</small><b>${fmtCur(price)}</b></div>
          <span class="eq-op">×</span>
          <div><small>Comissão</small><b>${comm}%</b></div>
          <span class="eq-op">×</span>
          <div><small>Vendas</small><b>${salesPerDay}x</b></div>
          <span class="eq-op">=</span>
          <div class="eq-hl"><small>Em ${curObj.cur}</small><b>${fmtCur(dayForeign)}</b></div>
        </div>

        <div class="cpay-metrics">
          <div class="cpay-mini">
            <small>Por 1 venda</small>
            <b>${fmtBRL(commBRL)}</b>
            <span>${fmtCur(commForeign)}</span>
          </div>
          <div class="cpay-mini">
            <small>Produto (${comm}%)</small>
            <b>${fmtCur(price)}</b>
            <span>Câmbio ${fmtBRL(rate)}</span>
          </div>
          <div class="cpay-mini">
            <small>Em 15 dias</small>
            <b>${fmtBRL(dayBRL * 15)}</b>
            <span>${salesPerDay * 15} vendas</span>
          </div>
        </div>

        <div class="cpay-bottom">
          <div class="cpay-proj-title">
            <span>Resumo &amp; projeção mantendo o ritmo</span>
            <small>${salesPerDay} ${salesPerDay === 1 ? "venda" : "vendas"}/dia</small>
          </div>
          <div class="cpay-grid">
            <div class="cpay-box">
              <small>Em 15 dias (${salesPerDay * 15} vendas)</small>
              <b>${fmtBRL(dayBRL * 15)}</b>
              <span>${fmtCur(dayForeign * 15)}</span>
            </div>
            <div class="cpay-box highlight">
              <small>Em 30 dias (${salesPerDay * 30} vendas)</small>
              <b class="text-gold">${fmtBRL(monthBRL)}</b>
              <span>${fmtCur(monthForeign)} acumulados</span>
            </div>
          </div>
          <div class="cpay-box cpay-rect-7d">
            <div class="cp7d-left">
              <small>Projeção em 7 dias (${salesPerDay * 7} ${salesPerDay * 7 === 1 ? "venda" : "vendas"})</small>
              <span>Mantendo ${fmtCur(dayForeign)}/dia durante 7 dias</span>
            </div>
            <div class="cp7d-right">
              <b>${fmtBRL(dayBRL * 7)}</b>
              <span>${fmtCur(dayForeign * 7)}</span>
            </div>
          </div>
        </div>`;

      if (animate) {
        resEl.classList.remove("calc-flash");
        void resEl.offsetWidth;
        resEl.classList.add("calc-flash");
      }

      state.calcV2 = {
        cur: curObj.cur, price, comm, sales: salesPerDay, dayTotal,
        rates: { ...(state.calcV2?.rates || {}), [curObj.cur]: rate },
      };
      save();
    };

    // Eventos interativos
    $$("#curTabs .cur-tab").forEach((b) => b.addEventListener("click", () => {
      const next = CURRENCIES.find((c) => c.cur === b.dataset.cur);
      if (!next || next.cur === curObj.cur) return;
      curObj = next;
      $$("#curTabs .cur-tab").forEach((x) => x.classList.toggle("active", x === b));
      $("#bmiSym").textContent = curObj.symbol;
      $("#dayTotalSym").textContent = curObj.symbol;
      $("#dayTotalCurCode").textContent = curObj.cur;
      $("#curNameLabel").textContent = curObj.label;
      $("#rateCurCode").textContent = curObj.cur;
      inpPrice.step = curObj.cur === "JPY" ? "10" : "0.1";
      inpPrice.value = curObj.defaultPrice;
      inpRate.value = state.calcV2?.rates?.[curObj.cur] || curObj.rate;
      markDirty();
    }));

    inpPrice.addEventListener("input", markDirty);
    inpRate.addEventListener("input", markDirty);
    inpSales.addEventListener("input", markDirty);
    inpDayTotal.addEventListener("input", markDirty);
    $("#clearDayTotal").addEventListener("click", () => { inpDayTotal.value = ""; render(true); });
    $("#salesDec").addEventListener("click", () => { inpSales.value = Math.max(1, (parseInt(inpSales.value, 10) || 1) - 1); markDirty(); });
    $("#salesInc").addEventListener("click", () => { inpSales.value = Math.max(1, (parseInt(inpSales.value, 10) || 1) + 1); markDirty(); });
    inpComm.addEventListener("input", () => { rngComm.value = Math.min(50, Math.max(1, parseFloat(inpComm.value) || 1)); markDirty(); });
    rngComm.addEventListener("input", () => { inpComm.value = rngComm.value; markDirty(); });
    $$("#commPills .q-pill").forEach((b) => b.addEventListener("click", () => { inpComm.value = b.dataset.p; rngComm.value = b.dataset.p; markDirty(); }));
    $$("#volPills .q-pill").forEach((b) => b.addEventListener("click", () => { inpSales.value = b.dataset.v; markDirty(); }));
    $("#btnCalc").addEventListener("click", () => render(true));
    [inpPrice, inpComm, inpSales, inpDayTotal, inpRate].forEach((el) => {
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); render(true); }
      });
    });

    // Tenta buscar câmbio comercial em tempo real (se disponível no navegador do aluno)
    fetch("https://open.er-api.com/v6/latest/BRL")
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (!data?.rates) return;
        CURRENCIES.forEach((c) => {
          if (data.rates[c.cur]) c.rate = +(1 / data.rates[c.cur]).toFixed(c.cur === "JPY" ? 4 : 2);
        });
        if (!state.calcV2?.rates?.[curObj.cur]) {
          inpRate.value = curObj.rate;
          render();
        }
        const st = $("#rateStatus");
        if (st) { st.textContent = "Câmbio comercial ao vivo"; st.classList.add("live"); }
      })
      .catch(() => {});

    render();
  }

  /* ===== COMUNIDADE (TELEGRAM) ===== */
  function viewCommunity() {
    const tgUrl = BRAND.telegram || "https://t.me/";
    view.innerHTML = `
      <div class="page-head">
        <div>
          <span class="eyebrow">Comunidade oficial</span>
          <h1>Grupo exclusivo no <span class="text-gold">Telegram</span></h1>
          <p>Todo o networking, bastidores da nossa operação e trocas diárias entre alunos acontecem dentro do nosso grupo privado.</p>
        </div>
      </div>

      <section class="card tg-hero glass">
        <div class="tgh-left">
          <div class="tgh-badge">${icon("send", 14)}<span>Acesso exclusivo para alunos</span></div>
          <h2>Conecte-se com quem está <span class="text-gold">vendendo lá fora.</span></h2>
          <p>Entre agora no grupo oficial da Nomad Class no Telegram para acompanhar produtos validados, tirar dúvidas de operação no dia a dia e receber os avisos das mentorias ao vivo.</p>
          <div class="tgh-actions">
            <a class="btn btn-gold btn-lg" href="${tgUrl}" target="_blank" rel="noopener">${icon("send", 17)} Entrar no grupo do Telegram</a>
            <button type="button" class="btn btn-glass btn-lg" id="copyTg">${icon("file", 16)} Copiar link do grupo</button>
          </div>
        </div>

        <div class="tg-preview">
          <div class="tgp-top">
            <img class="tgp-logo" src="assets/logo-nc.png" alt="Nomad Class" />
            <div>
              <b>Comunidade Nomad Class</b>
              <small><i class="hk-dot"></i> Grupo oficial · Telegram</small>
            </div>
          </div>
          <div class="tgp-topics">
            <div><span>01</span><b>Produtos em alta</b><small>Achados e criativos validados no UK, EUA e Europa</small></div>
            <div><span>02</span><b>Estrutura &amp; VPN</b><small>Trocas práticas sobre contas, aquecimento e Shop</small></div>
            <div><span>03</span><b>Resultados reais</b><small>Bastidores de vendas e comissões dos alunos</small></div>
          </div>
        </div>
      </section>

      <section class="tg-benefits">
        <div class="card tgb-card">
          <div class="tgb-ic">${icon("trending", 19)}</div>
          <h3>Networking diário</h3>
          <p>Converse diretamente com outros sellers que estão aplicando o método no mesmo mercado que você.</p>
        </div>
        <div class="card tgb-card">
          <div class="tgb-ic">${icon("bell", 19)}</div>
          <h3>Avisos em primeira mão</h3>
          <p>Links das mentorias ao vivo, novas aulas liberadas e atualizações importantes direto no celular.</p>
        </div>
        <div class="card tgb-card">
          <div class="tgb-ic">${icon("shield", 19)}</div>
          <h3>Regras do grupo</h3>
          <p>Ambiente focado em execução: proibido spam, divulgação de serviços externos ou desrespeito aos membros.</p>
        </div>
      </section>`;

    $("#copyTg").addEventListener("click", () => {
      (navigator.clipboard ? navigator.clipboard.writeText(tgUrl) : Promise.reject())
        .then(() => toast("Link copiado", "Cole no navegador ou no Telegram para entrar", "check"))
        .catch(() => toast("Link do Telegram", tgUrl, "info"));
    });
  }

  /* ===== CERTIFICADO ===== */
  function viewCertificate() {
    const t = totals(), ok = t.pct === 100, nx = nextUp();
    view.innerHTML = `
      <div class="page-head"><div><span class="eyebrow">Certificado</span><h1>Seu certificado de conclusão</h1><p>Conclua 100% do método para liberar o certificado assinado pelos mentores.</p></div></div>
      <div class="cert-wrap">
        <div class="certificate ${ok ? "" : "locked"}">
          <span class="brand">${brandHTML(false)}</span>
          <small class="k">Certificado de conclusão</small>
          <h2>${STUDENT.name}</h2>
          <p>Concluiu o treinamento ${BRAND.name} — vendas internacionais no TikTok Shop, com ${MODULES.length} módulos e ${t.total} aulas.</p>
          <div class="cert-sign">${Object.values(MENTORS).map((x) => `<div><span></span><b>${x.name}</b><small>Mentor${x.short === "Ingrid" ? "a" : ""}</small></div>`).join("")}</div>
          <div class="cert-seal">${icon("award", 36)}</div>
          ${ok ? "" : `<div class="cert-lock"><span>${icon("lock", 16)} Disponível ao concluir 100% do método</span></div>`}
        </div>
        <div class="card card-pad">
          <div style="display:flex;align-items:center;gap:18px;margin-bottom:22px">${ring(t.pct, 84, 7)}<div><b style="font-family:var(--font-display);font-size:20px;display:block">${ok ? "Certificado liberado" : "Quase lá"}</b><small class="muted">${t.done} de ${t.total} aulas concluídas</small></div></div>
          <p class="muted" style="margin-bottom:22px">${ok ? "Parabéns! Baixe seu certificado e compartilhe sua conquista." : `Faltam ${t.total - t.done} aulas para liberar seu certificado. Continue de onde parou.`}</p>
          ${ok ? `<button class="btn btn-gold btn-block" data-dl="Certificado ${BRAND.name}">${icon("download", 17)} Baixar PDF</button>` : `<a class="btn btn-gold btn-block" href="#/aula/${nx.m.id}/${nx.i}">${icon("play", 15)} Continuar o método</a>`}
        </div>
      </div>`;
  }

  /* ===== CONTA ===== */
  function viewAccount() {
    const t = totals(), s = state.settings;
    view.innerHTML = `
      <div class="page-head"><div><span class="eyebrow">Minha conta</span><h1>Perfil e preferências</h1></div></div>
      <div class="account">
        <div class="card profile-card"><div class="profile-cover"></div><span class="avatar xl">${STUDENT.initials}</span><h3>${STUDENT.name}</h3><p>${STUDENT.email}</p><span class="badge badge-gold">${icon("shield", 13)} Acesso ativo</span>
          <div class="profile-kpis"><div><b>${t.done}</b><small>Aulas</small></div><div><b>${t.pct}%</b><small>Progresso</small></div><div><b>${market().currency}</b><small>Mercado</small></div></div></div>
        <div style="display:grid;gap:20px">
          <div class="card card-pad">${sectionHead("Dados pessoais", "user")}
            <div class="form-grid">
              <label><span>Nome completo</span><input class="input" id="accName" value="${STUDENT.name}" /></label>
              <label><span>E-mail</span><input class="input" id="accEmail" type="email" value="${STUDENT.email}" /></label>
              <label><span>WhatsApp</span><input class="input" value="+55 (11) 98765-4321" /></label>
              <label><span>Mercado principal</span><select class="input" id="accMarket">${MARKETS.map((x) => `<option value="${x.code}" ${x.code === state.market ? "selected" : ""}>${x.name} — ${x.currency}</option>`).join("")}</select></label>
              <label class="full"><span>Alterar senha de acesso (opcional)</span><input class="input" id="accNewPass" type="password" placeholder="Deixe em branco para manter a atual" /></label>
            </div>
            <div style="display:flex;justify-content:flex-end;margin-top:18px"><button class="btn btn-gold" id="saveProfile">${icon("check", 17)} Salvar alterações</button></div></div>
          <div class="card card-pad">${sectionHead("Seu acesso", "creditCard")}<div class="access-box">${icon("shield", 28)}<div><b>${BRAND.name} — acesso completo</b><small>Ativo desde ${STUDENT.since} · inclui mentorias ao vivo e comunidade</small></div><a class="btn btn-ghost btn-sm" href="#" data-support>Suporte</a></div></div>
          <div class="card card-pad">${sectionHead("Preferências", "settings")}
            ${[["autoplay", "Reprodução automática", "Iniciar a próxima aula ao terminar a atual"], ["reminders", "Lembretes de mentoria", "Aviso por e-mail uma hora antes de cada encontro"], ["emails", "Novidades do treinamento", "Novas aulas, materiais e atualizações"]].map(([k, a, b]) => `<div class="setting-row"><div><b>${a}</b><small>${b}</small></div><label class="switch"><input type="checkbox" data-setting="${k}" ${s[k] ? "checked" : ""} /><span></span></label></div>`).join("")}</div>
        </div>
      </div>`;
    $$("[data-setting]", view).forEach((x) => x.addEventListener("change", () => { state.settings[x.dataset.setting] = x.checked; save(); toast("Preferência salva", "", "settings"); }));
    $("#saveProfile").addEventListener("click", async () => {
      const nextName = ($("#accName").value || "").trim();
      const nextEmail = ($("#accEmail").value || "").trim();
      const newPass = ($("#accNewPass")?.value || "").trim();
      if (nextName) state.studentName = nextName;
      if (nextEmail) state.studentEmail = nextEmail;
      state.market = $("#accMarket").value;
      save();
      if (newPass && state.currentEmail && !isAdmin()) {
        const u = adminData.users.find((x) => x.email.toLowerCase() === state.currentEmail.toLowerCase());
        if (u) { u.pass = newPass; localStorage.setItem(ADMIN_STORE_KEY, JSON.stringify(adminData)); }
        await window.NC_SUPA?.updateUserPassword(state.currentEmail, newPass);
      }
      syncStudent();
      renderMarketChip();
      viewAccount();
      toast("Dados atualizados", newPass ? "Perfil e nova senha salvos." : "Suas alterações foram salvas.", "check");
    });
  }

  /* ---------------- PAINEL ADM ---------------- */
  function viewAdmin() {
    if (!isAdmin()) return void (location.hash = "#/home");
    let tab = state.admTab || "aulas";
    let modId = state.admModId || MODULES[0]?.id || "";
    if (!MODULES.find((m) => m.id === modId)) modId = MODULES[0]?.id || "";

    const renderAdmin = () => {
      const m = MODULES.find((x) => x.id === modId) || MODULES[0];
      const modOpts = MODULES.map((x) => `<option value="${esc(x.id)}" ${x.id === modId ? "selected" : ""}>Módulo ${x.num} · ${esc(x.title)} (${x.lessons.length} aulas)</option>`).join("");

      const supaStatus = window.NC_SUPA?.status || "offline";
      const supaBadge = supaStatus === "connected"
        ? `<span class="badge badge-green">Supabase Conectado</span>`
        : supaStatus === "schema_missing"
          ? `<span class="badge badge-gold">Supabase: rode supabase-schema.sql</span>`
          : `<span class="badge">Modo Local</span>`;

      const totalLessons = MODULES.reduce((a, x) => a + x.lessons.length, 0);
      view.innerHTML = `
        <div class="page-head">
          <div>
            <span class="eyebrow">Painel do Administrador</span>
            <h1>Controle total <span class="text-gold">Nomad Class</span></h1>
            <p>Gerencie módulos, aulas, materiais, produtos, prompts e acessos de alunos em um só lugar.</p>
          </div>
          <div class="adm-head-badges">
            ${supaBadge}
            <span class="badge badge-gold">${icon("shield", 14)} ${ADMIN_EMAIL}</span>
          </div>
        </div>

        <div class="adm-kpis">
          <div class="adm-kpi"><small>Módulos &amp; Aulas</small><b>${MODULES.length}</b><span>${totalLessons} aulas publicadas</span></div>
          <div class="adm-kpi"><small>Produtos no catálogo</small><b>${PRODUCTS.length}</b><span>Sincronizados com a vitrine</span></div>
          <div class="adm-kpi"><small>Prompts de IA</small><b>${adminData.prompts.length}</b><span>Ativos no Roteiro Viral</span></div>
          <div class="adm-kpi"><small>Usuários liberados</small><b>${adminData.users.length + 1}</b><span>ADM + alunos cadastrados</span></div>
        </div>

        <div class="adm-tabs" id="admTabs">
          <button type="button" class="adm-tab ${tab === "aulas" ? "active" : ""}" data-tab="aulas">${icon("play", 15)} Aulas &amp; Materiais</button>
          <button type="button" class="adm-tab ${tab === "produtos" ? "active" : ""}" data-tab="produtos">${icon("trending", 15)} Produtos</button>
          <button type="button" class="adm-tab ${tab === "prompts" ? "active" : ""}" data-tab="prompts">${icon("edit", 15)} Prompts</button>
          <button type="button" class="adm-tab ${tab === "usuarios" ? "active" : ""}" data-tab="usuarios">${icon("users", 15)} Usuários</button>
          <button type="button" class="adm-tab ${tab === "publicar" ? "active" : ""}" data-tab="publicar">${icon("download", 15)} Publicar / Backup</button>
        </div>

        <div id="admBody"></div>`;

      const body = $("#admBody");

      if (tab === "aulas") {
        body.innerHTML = `
          <div class="card adm-mod-toolbar">
            <div class="amt-left">
              <label class="adm-lbl" style="flex:1;min-width:240px">
                <span>Módulo ativo</span>
                <select class="input adm-select" id="admModSelect">${modOpts}</select>
              </label>
            </div>
            <div class="amt-actions">
              <button type="button" class="btn btn-gold btn-sm" id="admToggleNewMod">+ Novo Módulo</button>
              <button type="button" class="btn btn-ghost btn-sm" id="admToggleEditMod">${icon("edit", 14)} Editar Módulo</button>
              <button type="button" class="btn btn-ghost btn-sm adm-danger" id="admDelMod">Excluir</button>
            </div>
          </div>

          <form id="admNewModForm" class="card adm-collapse" hidden>
            <div class="adm-box-head"><h4>Criar novo módulo</h4><button type="button" class="link-sm" id="admCloseNewMod">Fechar</button></div>
            <div class="adm-form-row">
              <label class="adm-lbl"><span>Nome do módulo</span><input class="input" id="nmTitle" placeholder="Ex: Escala Internacional" required /></label>
              <label class="adm-lbl"><span>Subtítulo</span><input class="input" id="nmSub" placeholder="Descrição curta do módulo" /></label>
            </div>
            <div><button type="submit" class="btn btn-gold btn-sm">Criar Módulo</button></div>
          </form>

          ${m ? `
          <div id="admEditModPanel" class="card adm-collapse" hidden>
            <div class="adm-box-head"><h4>Editar Módulo ${m.num}</h4><button type="button" class="link-sm" id="admCloseEditMod">Fechar</button></div>
            <div class="adm-form-row">
              <label class="adm-lbl"><span>Título do módulo</span><input class="input" id="emTitle" value="${esc(m.title)}" /></label>
              <label class="adm-lbl"><span>Subtítulo</span><input class="input" id="emSub" value="${esc(m.subtitle)}" /></label>
            </div>
            <div><button type="button" class="btn btn-gold btn-sm" id="admSaveMod">Salvar módulo</button></div>
          </div>` : ""}

          <div class="adm-grid">
            <div class="adm-col-stack">
              ${m ? `
              <div class="card card-pad adm-box">
                <div class="adm-box-head">
                  <h3>+ Adicionar Aula</h3>
                  <span class="badge badge-gold">Módulo ${m.num}</span>
                </div>
                <form id="admAddLesson" class="adm-form-col">
                  <label class="adm-lbl"><span>Título da aula</span><input class="input" id="alTitle" placeholder="Ex: Como validar produtos no UK" required /></label>
                  <div class="adm-form-row">
                    <label class="adm-lbl"><span>Duração</span><input class="input" id="alDur" placeholder="14:20" value="10:00" /></label>
                    <label class="adm-lbl"><span>Link do vídeo (.m3u8 ou embed)</span><input class="input" id="alVideo" placeholder="https://..." /></label>
                  </div>
                  <button type="submit" class="btn btn-gold">+ Publicar Aula no Módulo</button>
                </form>
              </div>

              <div class="card card-pad adm-box">
                <div class="adm-box-head">
                  <h3>+ Adicionar Material</h3>
                  <span class="badge">Link / Ferramenta</span>
                </div>
                <form id="admAddRes" class="adm-form-col">
                  <div class="adm-form-row">
                    <label class="adm-lbl"><span>Nome do material</span><input class="input" id="arTitle" placeholder="Ex: Planilha de Precificação" required /></label>
                    <label class="adm-lbl"><span>Tag</span><input class="input" id="arTag" placeholder="Ferramenta, PDF..." value="Ferramenta" /></label>
                  </div>
                  <label class="adm-lbl"><span>URL do material</span><input class="input" id="arUrl" type="url" placeholder="https://..." required /></label>
                  <button type="submit" class="btn btn-ghost">+ Adicionar Material</button>
                </form>
              </div>` : ""}
            </div>

            <div class="adm-col-stack">
              <div class="card card-pad adm-box">
                <div class="adm-box-head">
                  <h3>Aulas do Módulo ${m ? m.num : ""}</h3>
                  <span class="badge">${m ? m.lessons.length : 0} aulas</span>
                </div>
                <div class="adm-list">
                  ${m && m.lessons.length ? m.lessons.map((l, idx) => `
                    <div class="adm-row-card" data-lidx="${idx}">
                      <div class="adm-row-top">
                        <span class="adm-num">${String(idx + 1).padStart(2, "0")}</span>
                        <div class="adm-row-meta">
                          <b>${esc(l.title)}</b>
                          <div class="adm-row-sub">
                            <span>${icon("clock", 12)} ${esc(l.duration)}</span>
                            ${l.video ? `<span class="adm-pill-ok">Vídeo vinculado</span>` : `<span class="adm-pill-warn">Sem vídeo</span>`}
                          </div>
                        </div>
                        <div class="adm-row-btns">
                          <button type="button" class="btn btn-ghost btn-sm adm-toggle-edit" data-idx="${idx}">Editar</button>
                          <button type="button" class="btn btn-ghost btn-sm adm-danger adm-del-lesson" data-idx="${idx}">Excluir</button>
                        </div>
                      </div>
                      <div class="adm-row-edit" hidden>
                        <div class="adm-form-row">
                          <label class="adm-lbl"><span>Título</span><input class="input adm-l-title" value="${esc(l.title)}" /></label>
                          <label class="adm-lbl"><span>Duração</span><input class="input adm-l-dur" value="${esc(l.duration)}" /></label>
                        </div>
                        <label class="adm-lbl"><span>Link do vídeo (.m3u8 ou embed)</span><input class="input adm-l-video" value="${esc(l.video || "")}" placeholder="https://..." /></label>
                        <div style="display:flex;justify-content:flex-end">
                          <button type="button" class="btn btn-gold btn-sm adm-save-lesson" data-idx="${idx}">Salvar alterações</button>
                        </div>
                      </div>
                    </div>`).join("") : `<p class="muted small">Nenhuma aula neste módulo ainda.</p>`}
                </div>
              </div>

              ${m ? `
              <div class="card card-pad adm-box">
                <div class="adm-box-head">
                  <h3>Materiais do Módulo</h3>
                  <span class="badge">${(m.resources || []).length} links</span>
                </div>
                <div class="adm-list">
                  ${(m.resources || []).length ? (m.resources || []).map((r, ridx) => `
                    <div class="adm-row-card adm-row-inline">
                      <div class="adm-row-meta">
                        <b>${esc(r.title)} <span class="badge badge-gold">${esc(r.tag || "LINK")}</span></b>
                        <small class="muted adm-url-trim">${esc(r.url)}</small>
                      </div>
                      <button type="button" class="btn btn-ghost btn-sm adm-danger adm-del-res" data-ridx="${ridx}">Remover</button>
                    </div>`).join("") : `<p class="muted small">Nenhum material cadastrado neste módulo.</p>`}
                </div>
              </div>` : ""}
            </div>
          </div>`;

        $("#admModSelect").addEventListener("change", (e) => { modId = e.target.value; state.admModId = modId; save(); renderAdmin(); });
        $("#admToggleNewMod").addEventListener("click", () => { $("#admNewModForm").hidden = !$("#admNewModForm").hidden; if ($("#admEditModPanel")) $("#admEditModPanel").hidden = true; });
        $("#admCloseNewMod")?.addEventListener("click", () => { $("#admNewModForm").hidden = true; });
        $("#admToggleEditMod")?.addEventListener("click", () => { if ($("#admEditModPanel")) $("#admEditModPanel").hidden = !$("#admEditModPanel").hidden; $("#admNewModForm").hidden = true; });
        $("#admCloseEditMod")?.addEventListener("click", () => { if ($("#admEditModPanel")) $("#admEditModPanel").hidden = true; });
        $("#admNewModForm").addEventListener("submit", (e) => {
          e.preventDefault();
          const title = $("#nmTitle").value.trim(); if (!title) return;
          const sub = $("#nmSub").value.trim() || "Conteúdo exclusivo Nomad Class.";
          const num = String(MODULES.length + 1).padStart(2, "0");
          const id = "mod-" + Date.now();
          MODULES.push({ id, num, title, subtitle: sub, mentor: "murilo", about: sub, lessons: [], resources: [] });
          adminData.modules = JSON.parse(JSON.stringify(MODULES)); saveAdminData("modules");
          modId = id; state.admModId = id; save();
          toast("Módulo criado", title, "check"); renderAdmin();
        });
        $("#admSaveMod")?.addEventListener("click", () => {
          if (!m) return;
          m.title = $("#emTitle").value.trim() || m.title;
          m.subtitle = $("#emSub").value.trim();
          adminData.modules = JSON.parse(JSON.stringify(MODULES)); saveAdminData("modules");
          toast("Módulo atualizado", m.title, "check"); renderAdmin();
        });
        $("#admDelMod")?.addEventListener("click", () => {
          if (!m || MODULES.length <= 1) return toast("Atenção", "Mantenha pelo menos 1 módulo.", "info");
          const idx = MODULES.indexOf(m);
          MODULES.splice(idx, 1);
          adminData.modules = JSON.parse(JSON.stringify(MODULES)); saveAdminData("modules");
          modId = MODULES[0].id; state.admModId = modId; save();
          toast("Módulo removido", m.title, "check"); renderAdmin();
        });
        $("#admAddLesson")?.addEventListener("submit", (e) => {
          e.preventDefault();
          if (!m) return;
          const title = $("#alTitle").value.trim(); if (!title) return;
          const duration = $("#alDur").value.trim() || "10:00";
          const video = $("#alVideo").value.trim();
          m.lessons.push(L(title, duration, { video }));
          adminData.modules = JSON.parse(JSON.stringify(MODULES)); saveAdminData("modules");
          renderSideCard();
          toast("Aula adicionada", title, "check"); renderAdmin();
        });
        $("#admAddRes")?.addEventListener("submit", (e) => {
          e.preventDefault();
          if (!m) return;
          const title = $("#arTitle").value.trim(), url = $("#arUrl").value.trim();
          if (!title || !url) return;
          if (!Array.isArray(m.resources)) m.resources = [];
          m.resources.push({ title, tag: $("#arTag").value.trim() || "LINK", url });
          adminData.modules = JSON.parse(JSON.stringify(MODULES)); saveAdminData("modules");
          toast("Material adicionado", title, "check"); renderAdmin();
        });
        $$(".adm-toggle-edit").forEach((b) => b.addEventListener("click", () => {
          const card = b.closest(".adm-row-card"), box = $(".adm-row-edit", card);
          if (box) box.hidden = !box.hidden;
        }));
        $$(".adm-save-lesson").forEach((b) => b.addEventListener("click", () => {
          const idx = +b.dataset.idx, row = b.closest(".adm-row-card");
          if (!m || !m.lessons[idx]) return;
          m.lessons[idx].title = $(".adm-l-title", row).value.trim() || m.lessons[idx].title;
          m.lessons[idx].duration = $(".adm-l-dur", row).value.trim() || "10:00";
          m.lessons[idx].video = $(".adm-l-video", row).value.trim();
          adminData.modules = JSON.parse(JSON.stringify(MODULES)); saveAdminData("modules");
          toast("Aula salva", m.lessons[idx].title, "check"); renderAdmin();
        }));
        $$(".adm-del-lesson").forEach((b) => b.addEventListener("click", () => {
          const idx = +b.dataset.idx;
          if (!m || !m.lessons[idx]) return;
          const removed = m.lessons.splice(idx, 1)[0];
          adminData.modules = JSON.parse(JSON.stringify(MODULES)); saveAdminData("modules");
          renderSideCard();
          toast("Aula removida", removed.title, "check"); renderAdmin();
        }));
        $$(".adm-del-res").forEach((b) => b.addEventListener("click", () => {
          const ridx = +b.dataset.ridx;
          if (!m || !m.resources?.[ridx]) return;
          const removed = m.resources.splice(ridx, 1)[0];
          adminData.modules = JSON.parse(JSON.stringify(MODULES)); saveAdminData("modules");
          toast("Material removido", removed.title, "check"); renderAdmin();
        }));
      }

      if (tab === "produtos") {
        body.innerHTML = `
          <div class="adm-grid">
            <div class="card card-pad adm-box">
              <h3>+ Adicionar Produto</h3>
              <form id="admAddProd" class="adm-form-col">
                <label class="adm-lbl"><span>Nome do produto</span><input class="input" id="apName" placeholder="Ex: Sérum Vitamina C Glow" required /></label>
                <div class="adm-form-row">
                  <label class="adm-lbl"><span>Categoria</span><input class="input" id="apCat" placeholder="Beleza, Moda..." value="Moda" /></label>
                  <label class="adm-lbl"><span>Preço (USD)</span><input class="input" id="apPrice" type="number" step="0.01" value="29.90" /></label>
                </div>
                <div class="adm-form-row">
                  <label class="adm-lbl"><span>Vendas/mês</span><input class="input" id="apSales" type="number" value="3500" /></label>
                  <label class="adm-lbl"><span>Criador</span><input class="input" id="apCreator" value="nomadfinds" /></label>
                </div>
                <label class="adm-lbl"><span>URL da imagem</span><input class="input" id="apImg" value="assets/prod/serum.jpg" /></label>
                <label class="adm-lbl"><span>Gancho (Hook)</span><input class="input" id="apHook" placeholder="Ex: Mostre o resultado nos primeiros 2s" /></label>
                <button type="submit" class="btn btn-gold">+ Publicar Produto</button>
              </form>
            </div>
            <div class="card card-pad adm-box">
              <div class="adm-box-head">
                <h3>Produtos cadastrados</h3>
                <span class="badge">${PRODUCTS.length} itens</span>
              </div>
              <div class="adm-list">
                ${PRODUCTS.map((p, idx) => `
                  <div class="adm-row-card adm-row-inline">
                    <img class="adm-prod-thumb" src="${esc(p.img || "assets/prod/serum.jpg")}" alt="" />
                    <div class="adm-row-meta">
                      <b>${esc(p.name)}</b>
                      <small class="muted">${esc(p.cat)} · US$ ${Number(p.price).toFixed(2)} · ${p.sales || 0} vendas</small>
                    </div>
                    <button type="button" class="btn btn-ghost btn-sm adm-danger adm-del-prod" data-idx="${idx}">Excluir</button>
                  </div>`).join("")}
              </div>
            </div>
          </div>`;

        $("#admAddProd").addEventListener("submit", (e) => {
          e.preventDefault();
          const name = $("#apName").value.trim(); if (!name) return;
          PRODUCTS.unshift({
            id: "prod-" + Date.now(),
            admAdded: true,
            img: $("#apImg").value.trim() || "assets/prod/serum.jpg",
            cat: $("#apCat").value.trim() || "Geral",
            name,
            creator: $("#apCreator").value.trim() || "nomadfinds",
            price: parseFloat($("#apPrice").value) || 29.9,
            views: 2.5, likes: 0.25,
            sales: parseInt($("#apSales").value, 10) || 1500,
            ad: true,
            hook: $("#apHook").value.trim() || "Demonstração visual nos primeiros 2 segundos.",
            angle: "Prova de uso no dia a dia.",
            why: ["Produto adicionado pelo ADM"],
          });
          adminData.products = JSON.parse(JSON.stringify(PRODUCTS)); saveAdminData("products");
          toast("Produto adicionado", name, "check"); renderAdmin();
        });
        $$(".adm-del-prod").forEach((b) => b.addEventListener("click", () => {
          const idx = +b.dataset.idx;
          const removed = PRODUCTS.splice(idx, 1)[0];
          adminData.products = JSON.parse(JSON.stringify(PRODUCTS)); saveAdminData("products");
          toast("Produto removido", removed?.name || "", "check"); renderAdmin();
        }));
      }

      if (tab === "prompts") {
        body.innerHTML = `
          <div class="adm-grid">
            <div class="card card-pad adm-box">
              <h3>+ Novo Prompt</h3>
              <form id="admAddPrompt" class="adm-form-col">
                <label class="adm-lbl"><span>Título do atalho</span><input class="input" id="prTitle" placeholder="Ex: Hook estilo UGC" required /></label>
                <label class="adm-lbl"><span>Onde usar</span>
                  <select class="input" id="prTarget">
                    <option value="Roteiro Viral">Roteiro Viral</option>
                    <option value="Headline">Headline</option>
                    <option value="Geral">Geral</option>
                  </select>
                </label>
                <label class="adm-lbl"><span>Texto do prompt</span><textarea class="input" id="prText" rows="4" placeholder="Escreva o prompt completo..." required></textarea></label>
                <button type="submit" class="btn btn-gold">+ Salvar Prompt</button>
              </form>
            </div>
            <div class="card card-pad adm-box">
              <div class="adm-box-head">
                <h3>Prompts ativos</h3>
                <span class="badge">${adminData.prompts.length} prompts</span>
              </div>
              <p class="muted small">Os prompts salvos aqui aparecem como atalhos clicáveis no Roteiro Viral.</p>
              <div class="adm-list">
                ${adminData.prompts.length ? adminData.prompts.map((p, idx) => `
                  <div class="adm-row-card adm-row-inline">
                    <div class="adm-row-meta">
                      <b>${esc(p.title)} <span class="badge badge-gold">${esc(p.target)}</span></b>
                      <small class="muted" style="display:block;margin-top:4px">${esc(p.text)}</small>
                    </div>
                    <button type="button" class="btn btn-ghost btn-sm adm-danger adm-del-prompt" data-idx="${idx}">Excluir</button>
                  </div>`).join("") : `<p class="muted small">Nenhum prompt cadastrado.</p>`}
              </div>
            </div>
          </div>`;

        $("#admAddPrompt").addEventListener("submit", (e) => {
          e.preventDefault();
          const title = $("#prTitle").value.trim(), text = $("#prText").value.trim();
          if (!title || !text) return;
          adminData.prompts.unshift({ id: "pr-" + Date.now(), title, target: $("#prTarget").value, text });
          saveAdminData("prompts");
          toast("Prompt salvo", title, "check"); renderAdmin();
        });
        $$(".adm-del-prompt").forEach((b) => b.addEventListener("click", () => {
          const idx = +b.dataset.idx;
          const removed = adminData.prompts.splice(idx, 1)[0];
          saveAdminData("prompts");
          toast("Prompt removido", removed?.title || "", "check"); renderAdmin();
        }));
      }

      if (tab === "usuarios") {
        const webhookUrl = "https://yscsnfjrsslvpbhrimom.supabase.co/functions/v1/cakto-webhook";
        body.innerHTML = `
          <div class="card card-pad adm-box" style="margin-bottom:18px">
            <div class="adm-box-head">
              <h3>Webhook Automático da Cakto</h3>
              <span class="badge badge-green">Liberação automática</span>
            </div>
            <p class="muted small">Cole esta URL na <b>Cakto → Configurações → Webhooks</b> (marque <code>purchase_approved</code> e <code>refunded</code>). Quem comprar é liberado na hora para entrar com o e-mail da compra.</p>
            <div class="adm-form-row" style="grid-template-columns:1fr auto;align-items:center">
              <input class="input" id="caktoWebhookInp" readonly value="${esc(webhookUrl)}" />
              <button type="button" class="btn btn-gold btn-sm" id="copyWebhookBtn">${icon("file", 14)} Copiar URL</button>
            </div>
          </div>

          <div class="adm-grid">
            <div class="card card-pad adm-box">
              <h3>Adicionar novo usuário</h3>
              <form id="admAddUser" class="adm-form-col">
                <input class="input" id="auName" placeholder="Nome completo" required />
                <input class="input" id="auEmail" type="email" placeholder="E-mail de acesso" required />
                <input class="input" id="auPass" value="nomadclass2026k" placeholder="Senha padrão: nomadclass2026k" required />
                <input class="input" id="auRole" placeholder="Plano / Cargo" value="Aluna Nomad Class" />
                <button type="submit" class="btn btn-gold btn-sm">+ Adicionar Usuário</button>
              </form>
            </div>
            <div class="card card-pad adm-box">
              <h3>Usuários cadastrados (${adminData.users.length + 1})</h3>
              <div class="adm-list">
                <div class="adm-item adm-item-compact">
                  <div><b>Administrador</b> <span class="badge badge-gold">ADM</span><small class="muted" style="display:block">${ADMIN_EMAIL}</small></div>
                  <span class="muted small">Protegido</span>
                </div>
                ${adminData.users.map((u, idx) => `
                  <div class="adm-item adm-item-compact">
                    <div style="min-width:0;flex:1">
                      <b>${esc(u.name)}</b> <span class="badge">${esc(u.role || "Aluna")}</span>
                      <small class="muted" style="display:block">${esc(u.email)} · senha: <code>${esc(u.pass)}</code></small>
                    </div>
                    <button type="button" class="btn btn-ghost btn-sm adm-danger adm-del-user" data-idx="${idx}">Remover</button>
                  </div>`).join("")}
              </div>
            </div>
          </div>`;

        $("#copyWebhookBtn")?.addEventListener("click", () => {
          navigator.clipboard?.writeText($("#caktoWebhookInp").value).catch(() => {});
          toast("URL copiada!", "Cole em Webhooks no painel da Cakto.", "check");
        });
        $("#admAddUser").addEventListener("submit", (e) => {
          e.preventDefault();
          const name = $("#auName").value.trim(), email = $("#auEmail").value.trim().toLowerCase(), pass = $("#auPass").value;
          if (!name || !email || !pass) return;
          if (email === ADMIN_EMAIL || adminData.users.some((u) => u.email.toLowerCase() === email)) {
            return toast("E-mail já existe", "Escolha outro e-mail.", "info");
          }
          adminData.users.push({ id: "u-" + Date.now(), name, email, pass, role: $("#auRole").value.trim() || "Aluna Nomad Class" });
          saveAdminData();
          toast("Usuário adicionado", `${name} (${email})`, "check"); renderAdmin();
        });
        $$(".adm-del-user").forEach((b) => b.addEventListener("click", () => {
          const idx = +b.dataset.idx;
          const removed = adminData.users.splice(idx, 1)[0];
          saveAdminData();
          toast("Usuário removido", removed?.email || "", "check"); renderAdmin();
        }));
      }

      if (tab === "publicar") {
        body.innerHTML = `
          <div class="card card-pad adm-box">
            <h3>Salvar, exportar ou publicar alterações</h3>
            <p class="muted small" style="margin-bottom:16px">Suas alterações no ADM ficam salvas automaticamente neste navegador. Para levar todas as alterações para outro dispositivo ou publicar no seu domínio estático para todos os alunos, exporte o backup JSON ou baixe os dados atualizados.</p>
            <div class="adm-row-actions">
              <button type="button" class="btn btn-gold" id="admExportJson">${icon("download", 16)} Exportar Backup (.json)</button>
              <label class="btn btn-ghost" style="cursor:pointer">Importar Backup (.json)<input type="file" id="admImportJson" accept=".json" hidden /></label>
              <button type="button" class="btn btn-ghost adm-danger" id="admResetAll">Restaurar padrão original</button>
            </div>
          </div>`;

        $("#admExportJson").addEventListener("click", () => {
          const payload = { modules: MODULES, products: PRODUCTS, prompts: adminData.prompts, users: adminData.users };
          const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "nomad-class-adm-backup.json";
          a.click();
          toast("Backup exportado", "Arquivo JSON baixado.", "check");
        });
        $("#admImportJson").addEventListener("change", (e) => {
          const f = e.target.files?.[0]; if (!f) return;
          const reader = new FileReader();
          reader.onload = () => {
            try {
              const d = JSON.parse(String(reader.result));
              if (Array.isArray(d.modules)) adminData.modules = d.modules;
              if (Array.isArray(d.products)) adminData.products = d.products;
              if (Array.isArray(d.prompts)) adminData.prompts = d.prompts;
              if (Array.isArray(d.users)) adminData.users = d.users;
              saveAdminData(); applyAdminOverrides(); renderSideCard();
              toast("Backup importado", "Todos os dados foram aplicados!", "check");
              renderAdmin();
            } catch { toast("Erro no arquivo", "JSON inválido.", "lock"); }
          };
          reader.readAsText(f);
        });
        $("#admResetAll").addEventListener("click", () => {
          localStorage.removeItem(ADMIN_STORE_KEY);
          adminData = {
            users: [{ id: "u-mariana", name: "Mariana Alves", email: "mariana@email.com", pass: "nomadclass", role: "Aluna Nomad Class" }],
            prompts: [],
          };
          MODULES.length = 0; MODULES.push(...JSON.parse(JSON.stringify(DEFAULT_DATA.modules)));
          PRODUCTS.length = 0; PRODUCTS.push(...JSON.parse(JSON.stringify(DEFAULT_DATA.products)));
          saveAdminData(); renderSideCard();
          toast("Padrão restaurado", "Conteúdo original restaurado.", "check");
          renderAdmin();
        });
      }

      $$("#admTabs .adm-tab").forEach((b) => b.addEventListener("click", () => {
        tab = b.dataset.tab; state.admTab = tab; save(); renderAdmin();
      }));
    };

    renderAdmin();
  }

  /* ---------------- ROUTER ---------------- */
  const routes = { home: viewHome, metodo: viewMethod, aula: viewLesson, mentorias: viewLives, materiais: viewMaterials, calculadora: viewCalculator, produtos: viewProducts, roteiro: viewViralScript, headline: viewHeadline, comunidade: viewCommunity, certificado: viewCertificate, conta: viewAccount, adm: viewAdmin };
  function router() {
    if ($("#app").hidden) return;
    cleanup.forEach((f) => f()); cleanup = [];
    const [name = "home", ...params] = location.hash.replace(/^#\/?/, "").split("/");
    let key = routes[name] ? name : "home";
    if (key === "adm" && !isAdmin()) { key = "home"; location.hash = "#/home"; return; }
    $$("#nav a").forEach((a) => a.classList.toggle("active", a.dataset.route === (key === "aula" ? "metodo" : key)));
    routes[key](...params);
    if (key !== "aula") animate(view);
    window.scrollTo({ top: 0, behavior: "instant" });
    closeSidebar(); closeDropdowns();
  }
  window.addEventListener("hashchange", router);

  /* ---------------- GLOBAL EVENTS ---------------- */
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-rail],[data-remind],[data-dl],[data-post],[data-like],[data-locked],[data-support]");
    if (!t) return;
    if (t.dataset.rail) { const r = document.getElementById(t.dataset.rail); r.scrollBy({ left: r.clientWidth * 0.8 * +t.dataset.dir, behavior: "smooth" }); }
    else if (t.dataset.locked) { e.preventDefault(); toast("Módulo ainda bloqueado", LOCKED[t.dataset.locked], "lock"); }
    else if (t.dataset.remind) {
      e.preventDefault();
      const k = t.dataset.remind, i = state.reminders.indexOf(k);
      i > -1 ? state.reminders.splice(i, 1) : state.reminders.push(k); save();
      $$("[data-remind]").filter((b) => b.dataset.remind === k).forEach((b) => b.classList.toggle("on", i === -1));
      toast(i === -1 ? "Lembrete ativado" : "Lembrete removido", k, "bell");
    }
    else if (t.dataset.dl) { e.preventDefault(); toast("Download iniciado", t.dataset.dl, "download"); }
    else if (t.dataset.post) {
      const id = t.dataset.post, i = state.likedPosts.indexOf(id);
      i > -1 ? state.likedPosts.splice(i, 1) : state.likedPosts.push(id); save();
      t.classList.toggle("liked", i === -1);
      t.querySelector("span").textContent = +t.dataset.likes + (i === -1 ? 1 : 0);
    }
    else if (t.hasAttribute("data-like")) { const sp = t.querySelector("span"), on = t.classList.toggle("liked"); sp.textContent = +sp.textContent + (on ? 1 : -1); }
    else if (t.hasAttribute("data-support")) { e.preventDefault(); toast("Fale com o suporte", BRAND.support, "mail"); }
  });

  /* ---------------- CHROME ---------------- */
  document.body.insertAdjacentHTML("afterbegin", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbeab4"/><stop offset=".5" stop-color="#d9b04f"/><stop offset="1" stop-color="#a87b2a"/></linearGradient></defs></svg>`);
  $$(".brand").forEach((el) => (el.innerHTML = brandHTML(el.closest(".sidebar") !== null)));
  document.title = `${BRAND.name} — Área de Membros`;
  const sidebar = $("#sidebar"), backdrop = $("#sidebarBackdrop");
  const closeSidebar = () => { sidebar.classList.remove("open"); backdrop.classList.remove("show"); };
  $("#menuBtn").addEventListener("click", () => { sidebar.classList.add("open"); backdrop.classList.add("show"); });
  $("#mobileMoreBtn")?.addEventListener("click", () => { sidebar.classList.add("open"); backdrop.classList.add("show"); });
  backdrop.addEventListener("click", closeSidebar);
  window.addEventListener("scroll", () => $("#topbar").classList.toggle("scrolled", scrollY > 8), { passive: true });

  function renderSideCard() {
    const t = totals();
    $("#sideCard").innerHTML = `<div class="sc-top">${ring(t.pct, 52, 5)}<div><h4>Seu progresso</h4><p>${t.done} de ${t.total} aulas</p></div></div>${bar(t.pct)}<small>Faltam ${t.total - t.done} aulas para o certificado</small>`;
    animate($("#sideCard"));
  }
  function syncStudent() {
    const roleEl = $("#profileBtn .profile-meta small");
    const navAdm = $("#navAdm");
    const topAdm = $("#topbarAdmBtn");
    const menuAdm = $("#menuAdmBtn");
    if (isAdmin()) {
      STUDENT.name = "Administrador";
      STUDENT.first = "ADM";
      STUDENT.initials = "AD";
      STUDENT.email = ADMIN_EMAIL;
      if (roleEl) roleEl.textContent = "Administrador";
      if (navAdm) navAdm.hidden = false;
      if (topAdm) topAdm.hidden = false;
      if (menuAdm) menuAdm.hidden = false;
    } else {
      const matched = adminData.users.find((u) => u.email.toLowerCase() === (state.currentEmail || "").toLowerCase());
      const activeName = state.studentName || matched?.name || "Mariana Alves";
      const activeEmail = state.studentEmail || matched?.email || "mariana@email.com";
      STUDENT.name = activeName;
      STUDENT.first = activeName.split(/\s+/)[0];
      const parts = activeName.trim().split(/\s+/);
      STUDENT.initials = (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2)).toUpperCase();
      STUDENT.email = activeEmail;
      if (roleEl) roleEl.textContent = matched?.role || "Aluna Nomad Class";
      if (navAdm) navAdm.hidden = true;
      if (topAdm) topAdm.hidden = true;
      if (menuAdm) menuAdm.hidden = true;
    }
    $("#topAvatar").textContent = STUDENT.initials;
    $("#topName").textContent = STUDENT.first;
  }
  function renderMarketChip() { const el = $("#marketChip"); if (!el) return; const mk = market(); el.innerHTML = `${icon("globe", 16)}<span>${mk.name}</span><b>${mk.currency}</b>`; }
  syncStudent();

  const closeDropdowns = () => $$(".dropdown-menu").forEach((m) => m.classList.remove("open"));
  const toggleMenu = (b, menu) => b.addEventListener("click", (e) => { e.stopPropagation(); const o = menu.classList.contains("open"); closeDropdowns(); if (!o) menu.classList.add("open"); });
  toggleMenu($("#notifBtn"), $("#notifMenu"));
  toggleMenu($("#profileBtn"), $("#profileMenu"));
  document.addEventListener("click", (e) => { if (!e.target.closest(".dropdown-menu")) closeDropdowns(); });
  function renderNotifs() {
    $("#notifMenu").innerHTML = `<div class="notif-head"><h4>Notificações</h4><button id="markRead">Marcar todas como lidas</button></div>
      ${NOTIFICATIONS.map((n) => `<div class="notif-item ${n.unread && !state.notifRead ? "unread" : ""}"><div class="ni-icon">${icon(n.icon, 17)}</div><div><b>${n.title}</b><p>${n.text}</p></div><time>${n.time}</time></div>`).join("")}`;
    $("#notifBtn .dot").style.display = state.notifRead ? "none" : "";
    $("#markRead").addEventListener("click", (e) => { e.stopPropagation(); state.notifRead = true; save(); renderNotifs(); });
  }

  /* ---------------- BUSCA (⌘K) ---------------- */
  const cmdk = $("#cmdk"), cmdkInput = $("#cmdkInput"), cmdkResults = $("#cmdkResults");
  let cmdIdx = 0, cmdItems = [];
  const pages = [["Início", "home", "#/home"], ["O Método", "layers", "#/metodo"], ["Mentorias ao vivo", "radio", "#/mentorias"], ["Materiais", "folder", "#/materiais"], ["Produtos em alta", "trending", "#/produtos"], ["Calculadora de preço", "calculator", "#/calculadora"], ["Roteiro Viral", "edit", "#/roteiro"], ["Headline", "book", "#/headline"], ["Comunidade", "users", "#/comunidade"], ["Certificado", "award", "#/certificado"], ["Minha conta", "settings", "#/conta"]];
  const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  function renderCmd() {
    const q = norm(cmdkInput.value.trim());
    const mods = MODULES.filter((m) => norm(m.title + " " + m.subtitle).includes(q)).slice(0, q ? 4 : 5);
    const les = q ? MODULES.flatMap((m) => m.lessons.map((l, i) => ({ l, i, m }))).filter((x) => norm(x.l.title).includes(q)).slice(0, 6) : [];
    const mats = q ? MATERIALS.filter((x) => norm(x.title).includes(q)).slice(0, 4) : [];
    const pgs = pages.filter((p) => norm(p[0]).includes(q));
    cmdItems = []; let html = "";
    const item = (href, left, title, sub) => { cmdItems.push(href); return `<div class="cmdk-item" data-i="${cmdItems.length - 1}">${left}<div><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</div>${icon("chevronRight", 16)}</div>`; };
    if (mods.length) html += `<div class="cmdk-group">Módulos</div>` + mods.map((m) => item(isLocked(m) ? "#/metodo" : `#/aula/${m.id}/${firstPending(m)}`, `<span class="ci-thumb" style="${bg(coverOf(m))}"></span>`, `${m.num} · ${m.title}`, `${m.lessons.length} aulas · ${MENTORS[m.mentor].short}`)).join("");
    if (les.length) html += `<div class="cmdk-group">Aulas</div>` + les.map((x) => item(isLocked(x.m) ? "#/metodo" : `#/aula/${x.m.id}/${x.i}`, `<span class="ci-icon">${icon(x.l.type === "file" ? "file" : "play", 15)}</span>`, x.l.title, `Módulo ${x.m.num} · ${x.l.duration}`)).join("");
    if (mats.length) html += `<div class="cmdk-group">Materiais</div>` + mats.map((x) => item("#/materiais", `<span class="ci-icon">${icon("file", 16)}</span>`, x.title, `${x.format} · ${x.size}`)).join("");
    if (pgs.length) html += `<div class="cmdk-group">Navegação</div>` + pgs.map((p) => item(p[2], `<span class="ci-icon">${icon(p[1], 16)}</span>`, p[0])).join("");
    cmdkResults.innerHTML = html || `<div class="empty">Nada encontrado para “${esc(cmdkInput.value)}”.</div>`;
    cmdIdx = 0; highlight();
  }
  const highlight = () => $$(".cmdk-item", cmdkResults).forEach((el, i) => { el.classList.toggle("active", i === cmdIdx); if (i === cmdIdx) el.scrollIntoView({ block: "nearest" }); });
  const openCmd = () => { if ($("#app").hidden) return; cmdk.hidden = false; cmdkInput.value = ""; renderCmd(); setTimeout(() => cmdkInput.focus(), 20); };
  const closeCmd = () => (cmdk.hidden = true);
  const goCmd = (i) => { if (cmdItems[i]) { closeCmd(); location.hash = cmdItems[i]; } };
  $("#searchTrigger").addEventListener("click", openCmd);
  cmdk.addEventListener("click", (e) => { if (e.target.hasAttribute("data-close")) closeCmd(); const it = e.target.closest(".cmdk-item"); if (it) goCmd(+it.dataset.i); });
  cmdkResults.addEventListener("mousemove", (e) => { const it = e.target.closest(".cmdk-item"); if (it && +it.dataset.i !== cmdIdx) { cmdIdx = +it.dataset.i; highlight(); } });
  cmdkInput.addEventListener("input", renderCmd);
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); cmdk.hidden ? openCmd() : closeCmd(); return; }
    if (cmdk.hidden) return;
    if (e.key === "Escape") closeCmd();
    if (e.key === "ArrowDown") { e.preventDefault(); cmdIdx = Math.min(cmdIdx + 1, cmdItems.length - 1); highlight(); }
    if (e.key === "ArrowUp") { e.preventDefault(); cmdIdx = Math.max(cmdIdx - 1, 0); highlight(); }
    if (e.key === "Enter") goCmd(cmdIdx);
  });
  if (!/Mac|iPhone|iPad/i.test(navigator.platform)) $(".search-trigger kbd").textContent = "Ctrl K";

  /* ---------------- LOGIN ---------------- */
  $("#loginArt").style.backgroundImage = `url('assets/login-hero-v2.jpg')`;
  $("#currencyRow").innerHTML = MARKETS.filter((m, i, a) => a.findIndex((x) => x.currency === m.currency) === i).map((m) => `<span><b>${m.symbol}</b>${m.currency}</span>`).join("");
  const ms = Object.values(MENTORS);
  $("#loginProof").innerHTML = `<div class="faces">${ms.map((m) => portrait(m)).join("")}</div><small>Com <b>${ms.map((m) => m.name).join("</b> e <b>")}</b><br />Fundadores do ${BRAND.name}</small>`;

  const SESSION = "globalseller_session";
  const enterApp = () => {
    $("#login").hidden = true; $("#app").hidden = false;
    syncStudent(); renderSideCard(); renderMarketChip(); renderNotifs();
    if (!location.hash || location.hash === "#") {
      location.hash = isAdmin() ? "#/adm" : "#/home";
    } else if (isAdmin() && location.hash === "#/home" && !sessionStorage.getItem("adm_auto_done")) {
      sessionStorage.setItem("adm_auto_done", "1");
      location.hash = "#/adm";
    } else {
      router();
    }
  };
  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = ($("#loginEmail")?.value || "").trim().toLowerCase();
    const pwd = $("#pwd").value;
    const b = $("#loginBtn");

    b.disabled = true; b.innerHTML = `<span class="spinner"></span><span>Verificando…</span>`;

    let authUser = null;
    if (email === ADMIN_EMAIL) {
      if (pwd !== ADMIN_PASS) {
        b.disabled = false; b.innerHTML = `<span>Entrar na plataforma</span>${icon("arrowRight", 18)}`;
        return toast("Senha incorreta", "Verifique a senha da conta ADM.", "lock");
      }
      authUser = { email: ADMIN_EMAIL, name: "Administrador", isAdmin: true };
    } else {
      const remoteRes = await window.NC_SUPA?.authUser(email, pwd);
      if (remoteRes) {
        if (!remoteRes.ok) {
          b.disabled = false; b.innerHTML = `<span>Entrar na plataforma</span>${icon("arrowRight", 18)}`;
          return toast(
            remoteRes.reason === "not_found"
              ? "Acesso bloqueado"
              : remoteRes.reason === "short_password"
                ? "Senha muito curta"
                : "Senha incorreta",
            remoteRes.reason === "not_found"
              ? "Este e-mail não possui compra ativa na Cakto."
              : remoteRes.reason === "short_password"
                ? "Crie uma senha com pelo menos 6 caracteres ou use nomadclass2026k."
                : "Use a senha padrão nomadclass2026k ou sua senha cadastrada.",
            "lock"
          );
        }
        authUser = remoteRes.user;
      } else {
        const found = adminData.users.find((u) => u.email.toLowerCase() === email);
        if (!found) {
          b.disabled = false; b.innerHTML = `<span>Entrar na plataforma</span>${icon("arrowRight", 18)}`;
          return toast("Acesso bloqueado", "Este e-mail não possui compra ativa na plataforma.", "lock");
        }
        const expected = found.pass || "nomadclass2026k";
        if (pwd !== expected) {
          b.disabled = false; b.innerHTML = `<span>Entrar na plataforma</span>${icon("arrowRight", 18)}`;
          return toast("Senha incorreta", "Use a senha padrão nomadclass2026k ou sua senha cadastrada.", "lock");
        }
        authUser = { email: found.email, name: found.name, isAdmin: false };
      }
    }

    b.innerHTML = `<span class="spinner"></span><span>Entrando…</span>`;
    setTimeout(() => {
      state.currentEmail = authUser.email;
      if (!authUser.isAdmin) { state.studentName = authUser.name; state.studentEmail = authUser.email; }
      save();
      syncStudent();
      localStorage.setItem(SESSION, authUser.email);
      $("#login").classList.add("leaving");
      setTimeout(() => {
        $("#login").classList.remove("leaving"); enterApp();
        b.disabled = false; b.innerHTML = `<span>Entrar na plataforma</span>${icon("arrowRight", 18)}`;
        setTimeout(() => toast(authUser.isAdmin ? "Modo Administrador ativo" : `Bem-vindo(a), ${STUDENT.first}!`, authUser.isAdmin ? "Aba ADM liberada no menu lateral." : `Você já concluiu ${totals().pct}% do método.`, "check"), 400);
      }, 400);
    }, 350);
  });
  $("#pwdToggle").addEventListener("click", () => { const p = $("#pwd"); p.type = p.type === "password" ? "text" : "password"; });
  $("#supportLink").addEventListener("click", (e) => { e.preventDefault(); toast("Fale com o suporte", BRAND.support, "mail"); });
  $("#logoutBtn").addEventListener("click", () => {
    localStorage.removeItem(SESSION);
    sessionStorage.removeItem("adm_auto_done");
    delete state.currentEmail; save();
    $("#navAdm") && ($("#navAdm").hidden = true);
    $("#topbarAdmBtn") && ($("#topbarAdmBtn").hidden = true);
    $("#menuAdmBtn") && ($("#menuAdmBtn").hidden = true);
    cleanup.forEach((f) => f()); cleanup = [];
    $("#app").hidden = true; $("#login").hidden = false; closeDropdowns();
    history.replaceState(null, "", location.pathname);
  });

  hydrateIcons();
  hydrateFromSupabase();
  if (localStorage.getItem(SESSION)) enterApp();
})();
