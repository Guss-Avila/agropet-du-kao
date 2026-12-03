/* Agro Pet Du Kão · main.js
   Só desenha a página a partir do data.js. Sem biblioteca, sem build. */
(function () {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const reais = (n) => BRL.format(n).replace(/ /g, " ");
  const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  const icone = (id, cls = "") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const km = (n) => (n < 1 ? `${Math.round(n * 1000)} m` : `${n.toFixed(1).replace(".", ",")} km`);

  const guardar = {
    ler(k, padrao) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : padrao; } catch (e) { return padrao; } },
    gravar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* modo privado */ } },
  };

  let toastTimer;
  function toast(txt) {
    const t = $("[data-toast]");
    t.textContent = txt;
    t.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("on"), 2600);
  }

  function grupoUnico(el, cb) {
    el.addEventListener("click", (e) => {
      const b = e.target.closest(".chip"); if (!b || !el.contains(b) || b.disabled) return;
      $$(".chip", el).forEach((c) => c.setAttribute("aria-pressed", String(c === b)));
      cb(b.dataset.valor);
    });
  }
  function marcar(el, valor) { $$(".chip", el).forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.valor === valor))); }

  /* ---------- Lojas: a escolhida recebe o pedido e o WhatsApp ---------- */
  const LOJAS = CONFIG.lojas;
  const loja = (id) => LOJAS.find((l) => l.id === id) || LOJAS[0];
  let lojaAtual = guardar.ler("dukao:loja:v1", CONFIG.lojaPadrao);
  if (!LOJAS.some((l) => l.id === lojaAtual)) lojaAtual = CONFIG.lojaPadrao;
  let distancias = null; // { matriz: km, filial: km } depois da localização

  /* WhatsApp: api.whatsapp.com (o wa.me estraga emoji de 4 bytes) */
  const waUrl = (msg, id = lojaAtual) => `https://api.whatsapp.com/send?phone=${loja(id).whatsapp}&text=${encodeURIComponent(msg)}`;
  function abrirWa(msg, id) {
    const url = waUrl(msg, id);
    const w = window.open(url, "_blank");
    if (w) w.opener = null; else location.href = url;
  }
  function ligarLinksWa(raiz = document) {
    $$("[data-wa]", raiz).forEach((a) => {
      a.href = waUrl(a.dataset.wa || "Olá! Vim pelo site da Du Kão.", a.dataset.waLoja || lojaAtual);
      a.target = "_blank";
      a.rel = "noopener";
    });
  }

  const ouvintesLoja = [];
  function escolherLoja(id, avisar = true) {
    lojaAtual = loja(id).id;
    guardar.gravar("dukao:loja:v1", lojaAtual);
    const l = loja(lojaAtual);
    $("[data-loja-nome]").textContent = l.curto;
    $("[data-loja-fone]").textContent = l.whatsappDisplay;
    ligarLinksWa();
    ouvintesLoja.forEach((f) => f(l));
    if (avisar) toast(`Pedidos e WhatsApp vão pra ${l.nome}`);
  }

  function distancia(a, b) {
    const r = (x) => (x * Math.PI) / 180;
    const dLat = r(b.lat - a.lat), dLon = r(b.lon - a.lon);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.asin(Math.sqrt(h));
  }
  function maisPerto() {
    const msg = (txt) => $$("[data-perto-res]").forEach((p) => { p.hidden = false; p.innerHTML = txt; });
    if (!("geolocation" in navigator)) { msg("Esse navegador não passa a localização. Escolhe pela lista: Canudos ou São Jorge."); return; }
    msg("Procurando a loja mais perto...");
    navigator.geolocation.getCurrentPosition((pos) => {
      const eu = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      distancias = {};
      LOJAS.forEach((l) => (distancias[l.id] = distancia(eu, l)));
      const ordem = LOJAS.slice().sort((a, b) => distancias[a.id] - distancias[b.id]);
      const [perto, outra] = ordem;
      escolherLoja(perto.id, false);
      msg(`${icone("check")} A <b>${esc(perto.nome)}</b> fica a ${km(distancias[perto.id])} de você (a ${esc(outra.curto)}, a ${km(distancias[outra.id])}). Seus pedidos vão pra ela.`);
    }, () => {
      msg("Sem a localização, escolhe pela lista: as duas atendem igual.");
    }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 });
  }

  /* Modal "Escolha a sua loja" */
  function iniciarModalLojas() {
    const modal = $("[data-modal]"), fundo = $("[data-modal-fundo]");
    const lista = $("[data-modal-lojas]");
    function desenhar() {
      lista.innerHTML = LOJAS.map((l) => `<button type="button" class="opcao-loja" data-escolher="${l.id}" aria-pressed="${l.id === lojaAtual}">
        <img src="${l.foto}" alt="" width="96" height="60">
        <span><b>${esc(l.nome)}</b>${esc(l.endereco)}<small>${distancias ? km(distancias[l.id]) + " de você · " : ""}WhatsApp ${esc(l.whatsappDisplay)}</small></span>
        ${icone("check", "ok")}
      </button>`).join("");
    }
    const abrir = () => { desenhar(); modal.classList.add("on"); fundo.classList.add("on"); modal.setAttribute("aria-hidden", "false"); setTimeout(() => $("[data-fechar-lojas]").focus(), 50); };
    const fechar = () => { modal.classList.remove("on"); fundo.classList.remove("on"); modal.setAttribute("aria-hidden", "true"); };
    $$("[data-abrir-lojas]").forEach((b) => b.addEventListener("click", abrir));
    $("[data-fechar-lojas]").addEventListener("click", fechar);
    fundo.addEventListener("click", fechar);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") fechar(); });
    lista.addEventListener("click", (e) => { const b = e.target.closest("[data-escolher]"); if (b) { escolherLoja(b.dataset.escolher); fechar(); } });
    ouvintesLoja.push(() => { if (modal.classList.contains("on")) desenhar(); });
    $$("[data-perto]").forEach((b) => b.addEventListener("click", maisPerto));
  }

  /* ---------- Horários (as duas lojas abrem igual) ---------- */
  const minutos = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
  const hhmmTxt = (hhmm) => hhmm.endsWith(":00") ? hhmm.slice(0, 2).replace(/^0/, "") + "h" : hhmm.replace(":", "h").replace(/^0/, "");
  const agoraMin = (d) => d.getHours() * 60 + d.getMinutes();

  function statusAgora(d = new Date()) {
    const hoje = CONFIG.horarios[d.getDay()] || [];
    const agora = agoraMin(d);
    for (const [a, f] of hoje) {
      if (agora >= minutos(a) && agora < minutos(f)) return { aberto: true, txt: `Aberto agora · fecha às ${hhmmTxt(f)}`, curto: `Aberto até ${hhmmTxt(f)}` };
    }
    for (const [a] of hoje) if (agora < minutos(a)) return { aberto: false, txt: `Fechado agora · abre às ${hhmmTxt(a)}`, curto: `Abre às ${hhmmTxt(a)}` };
    for (let i = 1; i <= 7; i++) {
      const dia = (d.getDay() + i) % 7;
      const h = CONFIG.horarios[dia] || [];
      if (h.length) {
        const quando = i === 1 ? "amanhã" : DIAS[dia].toLowerCase();
        return { aberto: false, txt: `Fechado agora · abre ${quando} às ${hhmmTxt(h[0][0])}`, curto: `Abre ${quando} às ${hhmmTxt(h[0][0])}` };
      }
    }
    return { aberto: false, txt: "Fechado agora", curto: "Fechado" };
  }

  function tabelaHorario(el, horarios) {
    const hoje = new Date().getDay();
    const ordem = [1, 2, 3, 4, 5, 6, 0];
    el.insertAdjacentHTML("beforeend", "<tbody>" + ordem.map((d) => {
      const h = horarios[d] || [];
      const txt = h.length ? h.map(([a, f]) => `${hhmmTxt(a)} às ${hhmmTxt(f)}`).join(" e ") : "Fechado";
      return `<tr class="${d === hoje ? "hoje" : ""}"><td>${DIAS[d]}</td><td>${txt}</td></tr>`;
    }).join("") + "</tbody>");
  }

  function iniciarStatus() {
    function atualizar() {
      const s = statusAgora();
      $("[data-status]").textContent = `As duas lojas: ${s.txt.toLowerCase()}`;
      $("[data-status-dot]").classList.toggle("on", s.aberto);
      const h = $("[data-aberto-hero]");
      h.classList.toggle("on", s.aberto);
      $("[data-aberto-hero-txt]").textContent = s.aberto ? `${s.curto} hoje` : s.curto;
      const ab = $("[data-aberto]");
      ab.innerHTML = `<span class="dot ${s.aberto ? "on" : ""}"></span>${s.txt}`;
      ab.classList.toggle("on", s.aberto);
      $$("[data-status-loja]").forEach((el) => { el.innerHTML = `<span class="dot ${s.aberto ? "on" : ""}"></span>${s.curto}`; el.classList.toggle("on", s.aberto); });
      carrinho.avisoEntrega();
    }
    tabelaHorario($("[data-horario]"), CONFIG.horarios);
    atualizar();
    setInterval(atualizar, 30000);
  }

  /* ---------- Topo e menu ---------- */
  function iniciarTopo() {
    const btn = $(".menu-btn");
    const nav = $("#menu");
    const fechar = () => { nav.classList.remove("aberto"); btn.setAttribute("aria-expanded", "false"); };
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const abre = !nav.classList.contains("aberto");
      nav.classList.toggle("aberto", abre);
      btn.setAttribute("aria-expanded", String(abre));
    });
    $$("a", nav).forEach((a) => a.addEventListener("click", fechar));
    document.addEventListener("click", (e) => { if (!nav.contains(e.target)) fechar(); });
  }

  /* ---------- Faixa da promoção ---------- */
  function iniciarPromo() {
    const p = CONFIG.promo;
    const el = $("[data-promo]");
    if (!p || !p.ativa) { el.hidden = true; return; }
    $("[data-promo-titulo]").textContent = p.titulo;
    $("[data-promo-texto]").textContent = `Compras acima de ${reais(p.minimo)} concorrem.`;
  }

  /* ---------- Embalagens ilustradas (produto ainda sem foto) ---------- */
  function linhas(t, max = 15, n = 2) {
    const out = [];
    let atual = "";
    for (const p of t.split(" ")) {
      if ((atual + " " + p).trim().length > max && atual) { out.push(atual); atual = p; } else atual = (atual + " " + p).trim();
      if (out.length === n) break;
    }
    if (out.length < n && atual) out.push(atual);
    return out.slice(0, n);
  }
  const fonteMarca = (m, larg = 96, max = 16) => Math.min(max, larg / (m.length * 0.62)).toFixed(1);
  const txt = (x, y, s, cor, peso, conteudo, fam = "Nunito, sans-serif") =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-family="${fam}" font-weight="${peso}" font-size="${s}" fill="${cor}">${esc(conteudo)}</text>`;
  const DISPLAY = "Fredoka, Nunito, sans-serif";

  function pack(p) {
    const c = p.pack || { tipo: "saco", bg: "#069649", accent: "#D1E8CB", txt: "#fff" };
    const nome = linhas(p.nome, 16, 2);
    if (c.tipo === "rafia" || c.tipo === "terra") {
      const terra = c.tipo === "terra";
      const trama = Array.from({ length: 22 }, (_, i) => `<path d="M14 ${22 + i * 5.4}h92" stroke="${terra ? "rgba(255,255,255,.08)" : "#D9D3C3"}" stroke-width="1"/>`).join("");
      return `<svg class="pack" viewBox="0 0 120 150" aria-hidden="true">
        <path d="M14 16h92l4 122a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6Z" fill="${c.bg}"/>${trama}
        <path d="M12 12h96v10H12Z" fill="${terra ? "rgba(0,0,0,.25)" : "#E4DECF"}"/><path d="M14 17h92" stroke="${terra ? "rgba(255,255,255,.35)" : "#B9B09C"}" stroke-width="1.4" stroke-dasharray="3 2.5"/>
        <rect x="20" y="40" width="80" height="62" rx="6" fill="${c.accent}"/>
        ${txt(60, 58, 9.5, terra ? c.bg : "#fff", 700, "DU KÃO", DISPLAY)}
        ${nome.map((l, i) => txt(60, 74 + i * 11, 9.2, terra ? c.bg : "#fff", 900, l)).join("")}
        <rect x="36" y="110" width="48" height="18" rx="9" fill="${terra ? "#fff" : c.txt}"/>
        ${txt(60, 122.5, 10, terra ? c.bg : "#fff", 900, p.peso)}
      </svg>`;
    }
    if (c.tipo === "caixa") {
      return `<svg class="pack" viewBox="0 0 120 150" aria-hidden="true">
        <path d="M18 34 34 20h72l-16 14Z" fill="${c.bg}" opacity=".75"/>
        <path d="M90 34l16-14v96l-16 14Z" fill="${c.bg}" opacity=".55"/>
        <rect x="14" y="34" width="76" height="96" rx="2" fill="${c.bg}"/>
        <rect x="14" y="58" width="76" height="26" fill="${c.accent}"/>
        ${txt(52, 76, fonteMarca(p.marca, 68, 15), c.bg, 900, p.marca)}
        ${nome.map((l, i) => txt(52, 98 + i * 10, 7.6, c.txt, 800, l)).join("")}
        <circle cx="30" cy="46" r="5" fill="rgba(255,255,255,.35)"/>
        ${txt(52, 125, 7, c.txt, 900, p.peso)}
      </svg>`;
    }
    if (c.tipo === "pacote") {
      const cores = p.sub === "areia" ? ["#B9B4A8", "#D8D3C6", "#9C978B", "#E8E4D8"]
        : p.sub === "passaros" ? ["#C9A64B", "#8C6B2E", "#E6CF8A", "#6B8E3A"]
        : p.sub === "terra" ? ["#B26137", "#8E4A28", "#C9774A", "#A0552F"] : ["#7A5A3A", "#9B7650", "#5E4329", "#B08A60"];
      const sem = Array.from({ length: 26 }, (_, i) => `<ellipse cx="${36 + ((i * 37) % 48)}" cy="${96 + ((i * 23) % 26)}" rx="2.6" ry="1.8" fill="${cores[i % 4]}"/>`).join("");
      return `<svg class="pack" viewBox="0 0 120 150" aria-hidden="true">
        <path d="M22 18h76l6 118a6 6 0 0 1-6 6H22a6 6 0 0 1-6-6Z" fill="${c.bg}"/>
        <path d="M22 18h76v10H22Z" fill="rgba(0,0,0,.15)"/><path d="M24 23h72" stroke="rgba(255,255,255,.5)" stroke-width="1.5" stroke-dasharray="2 2"/>
        ${txt(60, 48, fonteMarca(p.marca, 74, 14), c.txt, 700, p.marca, DISPLAY)}
        ${nome.map((l, i) => txt(60, 62 + i * 10, 8, c.txt, 800, l)).join("")}
        <rect x="30" y="88" width="60" height="38" rx="8" fill="rgba(255,255,255,.75)"/>${sem}
        ${txt(60, 138, 8, c.txt, 900, p.peso)}
      </svg>`;
    }
    if (c.tipo === "pote") {
      return `<svg class="pack" viewBox="0 0 120 150" aria-hidden="true">
        <ellipse cx="60" cy="110" rx="48" ry="12" fill="rgba(0,0,0,.1)"/>
        <path d="M14 70h92l-10 36a8 8 0 0 1-7.7 6H31.7a8 8 0 0 1-7.7-6Z" fill="#C9CFD3"/>
        <path d="M14 70h92l-2 7H16Z" fill="#E9EDEF"/>
        <ellipse cx="60" cy="70" rx="46" ry="9" fill="#F4F6F7"/><ellipse cx="60" cy="71" rx="36" ry="6" fill="#9AA3A8"/>
        <path d="M24 106h72l-3 6H27Z" fill="${c.accent}"/>
        ${txt(60, 46, 11, c.accent, 900, p.peso)}
      </svg>`;
    }
    if (c.tipo === "coleira") {
      return `<svg class="pack" viewBox="0 0 120 150" aria-hidden="true">
        <circle cx="52" cy="62" r="30" fill="none" stroke="${c.accent}" stroke-width="9"/>
        <rect x="74" y="54" width="12" height="16" rx="3" fill="#B9B9B9"/>
        <path d="M84 62c14 6 18 26 10 44s-6 26 6 34" fill="none" stroke="${c.accent}" stroke-width="6" stroke-linecap="round"/>
        <circle cx="52" cy="96" r="6" fill="#B26137"/>
      </svg>`;
    }
    if (c.tipo === "cama") {
      return `<svg class="pack" viewBox="0 0 120 150" aria-hidden="true">
        <ellipse cx="60" cy="96" rx="54" ry="26" fill="${c.accent}"/>
        <ellipse cx="60" cy="92" rx="38" ry="16" fill="#F1E6CF"/>
        <path d="M30 92c10 6 50 6 60 0" stroke="#D9C7A2" stroke-width="2" fill="none" stroke-dasharray="4 4"/>
        <ellipse cx="60" cy="124" rx="50" ry="6" fill="rgba(0,0,0,.12)"/>
      </svg>`;
    }
    if (c.tipo === "muda") {
      return `<svg class="pack" viewBox="0 0 120 150" aria-hidden="true">
        <path d="M60 92C60 70 44 56 26 56c0 20 14 34 34 36Z" fill="${c.accent}"/>
        <path d="M60 92c0-26 16-44 38-44 0 24-16 42-38 44Z" fill="#069649"/>
        <path d="M60 92c-2-18 2-34 10-46" stroke="#05793B" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M34 92h52l-6 40a6 6 0 0 1-6 5H46a6 6 0 0 1-6-5Z" fill="#B26137"/>
        <rect x="30" y="88" width="60" height="10" rx="4" fill="#C9774A"/>
      </svg>`;
    }
    if (c.tipo === "torre") {
      const cores = ["#E07A2E", "#069649", "#2C6FB7"];
      return `<svg class="pack" viewBox="0 0 120 150" aria-hidden="true">
        ${[0, 1, 2].map((i) => `<ellipse cx="60" cy="${118 - i * 30}" rx="${44 - i * 8}" ry="12" fill="${c.bg === "#E7E2D6" ? "#F4EFE4" : c.bg}" stroke="#CFC6B3" stroke-width="3"/>
          <circle cx="${60 + (i % 2 ? -1 : 1) * (26 - i * 6)}" cy="${116 - i * 30}" r="6.5" fill="${cores[i]}"/>`).join("")}
        <rect x="56" y="40" width="8" height="78" rx="3" fill="#CFC6B3"/>
        <circle cx="60" cy="38" r="9" fill="${c.accent}"/>
      </svg>`;
    }
    if (c.tipo === "arranhador") {
      return `<svg class="pack" viewBox="0 0 120 150" aria-hidden="true">
        <rect x="20" y="126" width="80" height="12" rx="4" fill="${c.accent}"/>
        <rect x="48" y="44" width="24" height="84" fill="#D9C08F"/>
        ${Array.from({ length: 11 }, (_, i) => `<path d="M48 ${50 + i * 7.5}h24" stroke="#B89A62" stroke-width="2"/>`).join("")}
        <rect x="28" y="34" width="64" height="12" rx="4" fill="${c.accent}"/>
        <circle cx="86" cy="62" r="6" fill="#E07A2E"/><path d="M86 46v10" stroke="#8A8A8A" stroke-width="1.5"/>
      </svg>`;
    }
    // saco de ração
    return `<svg class="pack" viewBox="0 0 120 150" aria-hidden="true">
      <path d="M18 14h84l8 120a8 8 0 0 1-8 9H18a8 8 0 0 1-8-9Z" fill="${c.bg}"/>
      <path d="M18 14h84l1 12H17Z" fill="rgba(0,0,0,.18)"/>
      <rect x="20" y="40" width="80" height="26" rx="6" fill="${c.accent}"/>
      ${txt(60, 58.5, fonteMarca(p.marca, 72, 15), c.bg === "#FFFFFF" ? "#FFFFFF" : c.bg, 700, p.marca, DISPLAY)}
      ${nome.map((l, i) => txt(60, 84 + i * 10.5, 8.2, c.txt, 800, l)).join("")}
      <circle cx="60" cy="120" r="14" fill="${c.bg === "#FFFFFF" ? "rgba(14,110,92,.12)" : "rgba(255,255,255,.18)"}"/>
      ${txt(60, 123.5, p.peso.length > 5 ? 8 : 9.5, c.txt, 900, p.peso)}
    </svg>`;
  }
  const imagemProduto = (p, foto = true) => p.imagem && foto
    ? `<img class="foto" src="${p.imagem}" alt="${esc(p.nome)}" loading="lazy" width="600" height="600">`
    : pack(p);

  /* ---------- Departamentos ---------- */
  function iniciarDeps() {
    const el = $("[data-deps]");
    el.innerHTML = DEPARTAMENTOS.map((d) => `<button class="dep" type="button" data-dep="${d.cat}">
      <span class="dep__ico">${icone(d.icone)}</span><b>${esc(d.nome)}</b><span>${esc(d.texto)}</span></button>`).join("");
    el.addEventListener("click", (e) => { const b = e.target.closest("[data-dep]"); if (b) loja_.filtrar(b.dataset.dep, null); });
    $$("[data-ir-cat]").forEach((b) => b.addEventListener("click", () => loja_.filtrar(b.dataset.irCat, null)));
  }

  /* ---------- Loja ---------- */
  const loja_ = (function () {
    const est = { cat: null, sub: null, busca: "", ordem: "destaque", tudo: false };
    const VITRINE = 8;
    const lista = () => $("[data-cats]");
    const conta = (fn) => PRODUCTS.filter(fn).length;
    const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

    function desenharCats() {
      lista().innerHTML = `<li class="cat"><button class="cat__btn" type="button" data-todos><span class="ico">${icone("paw")}</span>Todos os produtos<span class="n">${PRODUCTS.length}</span></button></li>` +
        CATEGORIAS.map((c) => `<li class="cat">
            <button class="cat__btn" type="button" aria-expanded="false" data-cat="${c.id}">
              <span class="ico">${icone(c.icone)}</span>${esc(c.nome)}<span class="n">${conta((p) => p.cat === c.id)}</span>${icone("chev", "seta")}
            </button>
            <div class="cat__subs"><ul>${c.subs.map((s) => `<li><button class="sub__btn" type="button" data-sub="${s.id}" data-de="${c.id}" tabindex="-1">${esc(s.nome)}<span>${conta((p) => p.sub === s.id)}</span></button></li>`).join("")}</ul></div>
          </li>`).join("");
    }

    function atualizarCats() {
      $("[data-todos]").classList.toggle("ativo", !est.cat && !est.busca);
      $$(".cat", lista()).forEach((li) => {
        const b = $("[data-cat]", li); if (!b) return;
        const aberta = est.cat === b.dataset.cat;
        li.classList.toggle("aberta", aberta);
        b.setAttribute("aria-expanded", String(aberta));
        b.classList.toggle("ativo", aberta && !est.sub);
        $$("[data-sub]", li).forEach((sb) => {
          sb.classList.toggle("ativo", est.sub === sb.dataset.sub);
          if (aberta) sb.removeAttribute("tabindex"); else sb.setAttribute("tabindex", "-1");
        });
      });
    }

    function rolar() { document.getElementById("produtos").scrollIntoView({ behavior: "smooth" }); }
    function filtrar(cat, sub, ir = true) {
      est.cat = cat; est.sub = sub; est.busca = "";
      $("#busca-produto").value = "";
      desenhar();
      if (ir) rolar();
    }

    let primeira = true;
    function desenhar() {
      atualizarCats();
      let itens = PRODUCTS.slice();
      let trilha = "Todos os produtos";
      if (est.busca) {
        const q = norm(est.busca);
        itens = itens.filter((p) => norm(`${p.marca} ${p.nome} ${p.peso} ${p.cat} ${p.sub}`).includes(q));
        trilha = `Busca: “${esc(est.busca)}”`;
      } else if (est.cat) {
        const c = CATEGORIAS.find((x) => x.id === est.cat);
        itens = itens.filter((p) => p.cat === est.cat && (!est.sub || p.sub === est.sub));
        trilha = esc(c.nome) + (est.sub ? ` › ${esc(c.subs.find((s) => s.id === est.sub).nome)}` : "");
      }
      const preco = (p) => (p.preco == null ? Infinity : p.preco);
      if (est.ordem === "menor") itens.sort((a, b) => preco(a) - preco(b));
      if (est.ordem === "maior") itens.sort((a, b) => (b.preco || 0) - (a.preco || 0));
      if (est.ordem === "az") itens.sort((a, b) => (a.marca + a.nome).localeCompare(b.marca + b.nome, "pt-BR"));
      if (est.ordem === "destaque") itens.sort((a, b) => (b.destaque ? 1 : 0) - (a.destaque ? 1 : 0));
      const resumo = !est.busca && !est.cat && !est.tudo && itens.length > VITRINE;
      $("[data-ver-mais]").hidden = !resumo;
      if (resumo) { trilha = "Destaques da semana"; $("[data-ver-mais] b").textContent = itens.length; }
      $("[data-trilha]").innerHTML = trilha;
      $("[data-cats-atual]").innerHTML = resumo ? "Todos os produtos" : trilha;
      $("[data-qtd]").textContent = resumo ? `${VITRINE} de ${itens.length} produtos` : `${itens.length} ${itens.length === 1 ? "produto" : "produtos"}`;
      if (resumo) itens = itens.slice(0, VITRINE);
      $("[data-vazio]").hidden = itens.length > 0;
      const grade = $("[data-produtos]");
      grade.innerHTML = itens.map(cartao).join("");
      if (!primeira) $$(".card", grade).forEach((c, i) => { c.style.setProperty("--i", i); c.classList.add("entra"); });
      primeira = false;
    }

    function cartao(p) {
      const off = p.precoDe && p.preco ? Math.round((1 - p.preco / p.precoDe) * 100) : 0;
      return `<article class="card" data-id="${p.id}">
        <div class="card__img${p.imagem ? " card__img--foto" : ""}">${imagemProduto(p)}${off ? `<span class="card__off">-${off}%</span>` : ""}${p.brinde ? `<span class="card__brinde">${icone("presente")} ${esc(p.brinde)}</span>` : ""}</div>
        <div class="card__corpo">
          <span class="card__marca">${esc(p.marca)}</span>
          <h3 class="card__nome">${esc(p.nome)}</h3>
          <span class="card__peso">${esc(p.peso)}</span>
          <div class="card__preco">${p.preco != null
            ? `${p.precoDe ? `<s>de ${reais(p.precoDe)}</s>` : ""}<b>${reais(p.preco)}</b>`
            : `<span class="consulta">Preço no WhatsApp</span>`}</div>
          <div class="card__acao">
            <div class="qtd"><button type="button" data-menos aria-label="Diminuir">${icone("minus")}</button><span data-n>1</span><button type="button" data-mais aria-label="Aumentar">${icone("plus")}</button></div>
            <button class="card__add" type="button" data-add>${icone("cart")} Adicionar</button>
          </div>
        </div>
      </article>`;
    }

    function iniciar() {
      desenharCats();
      desenhar();
      const cats = $(".cats");
      const abrirBtn = $("[data-cats-abrir]");
      const fecharMobile = () => { cats.classList.remove("aberto"); abrirBtn.setAttribute("aria-expanded", "false"); };
      lista().addEventListener("click", (e) => {
        const todos = e.target.closest("[data-todos]");
        const cat = e.target.closest("[data-cat]");
        const sub = e.target.closest("[data-sub]");
        if (todos) { est.tudo = true; filtrar(null, null, false); fecharMobile(); }
        if (cat) {
          const id = cat.dataset.cat;
          if (est.cat === id && !est.sub) { est.cat = null; desenhar(); }
          else filtrar(id, null, false);
        }
        if (sub) { filtrar(sub.dataset.de, sub.dataset.sub, false); fecharMobile(); }
      });
      abrirBtn.addEventListener("click", () => {
        const abre = !cats.classList.contains("aberto");
        cats.classList.toggle("aberto", abre);
        abrirBtn.setAttribute("aria-expanded", String(abre));
      });
      $("[data-ver-mais] button").addEventListener("click", () => { est.tudo = true; desenhar(); });
      $("[data-ordem]").addEventListener("change", (e) => { est.ordem = e.target.value; desenhar(); });
      const inp = $("#busca-produto");
      let t;
      const buscar = () => { est.busca = inp.value.trim(); est.cat = null; est.sub = null; desenhar(); };
      inp.addEventListener("input", () => { clearTimeout(t); t = setTimeout(buscar, 220); });
      $("[data-busca]").addEventListener("submit", (e) => { e.preventDefault(); buscar(); rolar(); });
      $("[data-produtos]").addEventListener("click", (e) => {
        const card = e.target.closest(".card"); if (!card) return;
        const n = $("[data-n]", card);
        if (e.target.closest("[data-mais]")) n.textContent = Math.min(99, +n.textContent + 1);
        if (e.target.closest("[data-menos]")) n.textContent = Math.max(1, +n.textContent - 1);
        const add = e.target.closest("[data-add]");
        if (add) {
          carrinho.add(card.dataset.id, +n.textContent);
          n.textContent = "1";
          add.classList.add("ok"); add.innerHTML = `${icone("check")} No carrinho`;
          setTimeout(() => { add.classList.remove("ok"); add.innerHTML = `${icone("cart")} Adicionar`; }, 1400);
        }
      });
    }
    return { iniciar, filtrar };
  })();

  /* ---------- Entrega: cidades e CEP ---------- */
  function iniciarEntrega() {
    const E = CONFIG.entrega;
    $("[data-cidades]").innerHTML = E.cidades.map((c) => `<li>${icone("check")} ${esc(c)}</li>`).join("");
    const form = $("[data-cep]");
    const inp = $("[data-cep-input]");
    const res = $("[data-cep-res]");
    const salvo = guardar.ler("dukao:cep:v1", null);
    if (salvo && salvo.cep) inp.value = salvo.cep;
    inp.addEventListener("input", () => {
      const d = inp.value.replace(/\D/g, "").slice(0, 8);
      inp.value = d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
    });
    const porFaixa = (n) => { const f = E.faixasCep.find((x) => n >= x.de && n <= x.ate); return f ? f.cidade : null; };
    const normal = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    const atende = (cidade) => E.cidades.some((c) => normal(c) === normal(cidade || ""));

    function mostrar(info) {
      const cidade = info.cidade;
      guardar.gravar("dukao:cep:v1", { cep: inp.value, cidade });
      carrinho.sugerirCidade(cidade);
      if (cidade && atende(cidade)) {
        const onde = [info.rua, info.bairro].filter(Boolean).join(", ");
        res.className = "cep__res ok";
        res.innerHTML = `<p class="cep__ok">${icone("check")} A Du Kão entrega aí!</p>
          <p>${onde ? `${esc(onde)} · ` : ""}${esc(cidade)}</p>
          <p class="cep__regra">Pedido acima de <b>${reais(E.gratisAcima)}</b> vai sem taxa de entrega.</p>`;
      } else {
        res.className = "cep__res fora";
        res.innerHTML = `<p class="cep__ok">${cidade ? `${esc(cidade)} fica fora da entrega fixa.` : "Não achamos esse CEP."}</p>
          <p>A entrega vai até ${E.cidades.slice(0, -1).join(", ")} e ${E.cidades.slice(-1)}. Chama no WhatsApp que a loja vê o que dá pra fazer.</p>
          <a class="btn btn--wa" data-wa="Olá! Vim pelo site da Du Kão. Vocês entregam no CEP ${esc(inp.value)}${cidade ? ` (${esc(cidade)})` : ""}?">${icone("wa")} Perguntar no WhatsApp</a>`;
        ligarLinksWa(res);
      }
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const d = inp.value.replace(/\D/g, "");
      if (d.length !== 8) { res.className = "cep__res fora"; res.innerHTML = `<p class="cep__ok">O CEP tem 8 números.</p><p>Exemplo: 93537-170.</p>`; return; }
      res.className = "cep__res"; res.innerHTML = `<p class="cep__dica">Procurando o CEP...</p>`;
      let info = null;
      try {
        const ctl = new AbortController();
        const t = setTimeout(() => ctl.abort(), 4500);
        const r = await fetch(`https://viacep.com.br/ws/${d}/json/`, { signal: ctl.signal });
        clearTimeout(t);
        const j = await r.json();
        if (!j.erro) info = { cidade: j.localidade, bairro: j.bairro, rua: j.logradouro };
        else info = { cidade: porFaixa(+d) };
      } catch (err) {
        info = { cidade: porFaixa(+d) };
      }
      mostrar(info);
    });
  }

  /* ---------- Ração certa ---------- */
  function iniciarCalc() {
    const est = { especie: "cao", idade: "adulto", peso: RACAO.pesoPadrao.cao, foco: "nenhum", linha: "premium" };
    const peso = $("[data-calc-peso]");
    const linhaEl = $("[data-calc-linha]");
    const nomeEspecie = () => (est.especie === "gato" ? "gato" : "cachorro");
    const FOCO_TXT = { nenhum: "", castrado: "é castrado", pele: "tem pele e pelo sensíveis", energia: "tem muita energia", clinica: "tem dieta passada pelo veterinário" };
    const LINHA_TXT = { economica: "custo-benefício", premium: "premium", superpremium: "super premium", clinica: "clínica" };

    function gramas(linha = est.linha) {
      const fator = RACAO.fatores[est.especie][est.idade] * (RACAO.ajusteFoco[est.foco] || 1);
      const kcal = 70 * Math.pow(est.peso, 0.75) * fator;
      const k = RACAO.kcalPorGrama[est.foco === "clinica" ? "clinica" : linha] || 3.6;
      return Math.max(10, Math.round(kcal / k / 5) * 5);
    }
    function sugerir() {
      const porte = est.especie === "cao" ? RACAO.porte(est.peso) : "todos";
      const lista = PRODUCTS.filter((p) => p.especie === est.especie && p.kg).map((p) => {
        if (est.foco === "clinica") return { p, s: p.linha === "clinica" ? 10 : -99 };
        if (p.linha === "clinica") return { p, s: -99 };
        let s = 0;
        if (p.fase && p.fase !== "todas") { if (p.fase === est.idade) s += 4; else if (est.idade === "idoso" && p.fase === "adulto") s -= 1; else return { p, s: -99 }; }
        if (p.porte && p.porte !== "todos") { if (est.especie === "cao" && p.porte === porte) s += 3; else return { p, s: -99 }; }
        if (p.linha === est.linha) s += 4; else s -= 1;
        if (est.foco !== "nenhum") s += (p.foco || []).includes(est.foco) ? 5 : -2;
        if (p.destaque) s += 0.5;
        return { p, s };
      }).filter((x) => x.s > -50).sort((a, b) => b.s - a.s || (a.p.preco || 999) - (b.p.preco || 999));
      return lista.slice(0, 3).map((x) => x.p);
    }
    function dura(kg, g) { return Math.floor((kg * 1000) / g); }

    function atualizar() {
      $("[data-calc-peso-txt]").textContent = `${est.peso} kg`;
      const clin = est.foco === "clinica";
      $$(".chip", linhaEl).forEach((c) => (c.disabled = clin));
      linhaEl.classList.toggle("off", clin);
      const sug = sugerir();
      const g = gramas();
      const saco = sug[0] ? sug[0].kg : est.especie === "gato" ? 10 : 15;
      const dias = dura(saco, g);
      const fim = new Date(Date.now() + dias * 864e5);
      $("[data-calc-dia]").textContent = g >= 1000 ? `${(g / 1000).toFixed(1).replace(".", ",")} kg` : `${g} g`;
      $("[data-calc-saco-rot]").textContent = `Saco de ${String(saco).replace(".", ",")} kg dura`;
      $("[data-calc-dura]").textContent = dias > 365 ? "+ de 1 ano" : `${dias} ${dias === 1 ? "dia" : "dias"}`;
      $("[data-calc-fim]").textContent = fim.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
      $("[data-sug-tit]").textContent = clin ? "Ração clínica: a equipe confirma pela receita" : `Combinam com o seu ${nomeEspecie()}`;
      $("[data-calc-nota]").textContent = clin
        ? "Ração clínica é a do veterinário: manda a foto da receita no WhatsApp que a equipe separa a certa."
        : "Estimativa pela energia que o pet gasta. Cada marca tem a tabela dela na embalagem; na dúvida, pergunta pra gente.";
      const ul = $("[data-sugestoes]");
      ul.innerHTML = sug.length ? sug.map((p) => `<li data-id="${p.id}">
          <div class="sug__img">${imagemProduto(p, false)}</div>
          <div class="sug__txt"><b>${esc(p.marca)} ${esc(p.nome)}</b><span>${esc(p.peso)} · dura uns ${dura(p.kg, gramas(p.linha))} dias · ${p.preco != null ? reais(p.preco) : "preço no WhatsApp"}</span></div>
          <button type="button" class="sug__add" data-sug-add aria-label="Adicionar ${esc(p.marca)} ao carrinho">${icone("plus")}</button>
        </li>`).join("")
        : `<li class="sug__vazio">Pra esse perfil, a equipe indica pelo WhatsApp.</li>`;
      atualizar.ultimo = { g, saco, fim, sug };
    }
    grupoUnico($("[data-calc-especie]"), (v) => {
      est.especie = v;
      peso.max = RACAO.pesoMax[v];
      est.peso = RACAO.pesoPadrao[v];
      peso.value = est.peso;
      atualizar();
    });
    grupoUnico($("[data-calc-idade]"), (v) => { est.idade = v; atualizar(); });
    grupoUnico($("[data-calc-foco]"), (v) => { est.foco = v; atualizar(); });
    grupoUnico(linhaEl, (v) => { est.linha = v; atualizar(); });
    peso.addEventListener("input", () => { est.peso = +peso.value; atualizar(); });
    $("[data-sugestoes]").addEventListener("click", (e) => {
      const b = e.target.closest("[data-sug-add]"); if (!b) return;
      carrinho.add(b.closest("li").dataset.id, 1);
      b.classList.add("ok"); b.innerHTML = icone("check");
      setTimeout(() => { b.classList.remove("ok"); b.innerHTML = icone("plus"); }, 1400);
    });
    $("[data-calc-orientar]").addEventListener("click", () => {
      const { g, sug } = atualizar.ultimo;
      const idade = { filhote: "filhote", adulto: "adulto", idoso: "idoso" }[est.idade];
      abrirWa([
        "Olá! Queria uma orientação de ração 🐾", "",
        `Meu ${nomeEspecie()} ${idade} tem ${est.peso} kg${FOCO_TXT[est.foco] ? ` e ${FOCO_TXT[est.foco]}` : ""}.`,
        est.foco === "clinica" ? "Vou mandar a foto da receita do veterinário." : `Pensei numa ração ${LINHA_TXT[est.linha]}. O site calculou uns ${g} g por dia.`,
        sug.length && est.foco !== "clinica" ? `Vi no site: ${sug.map((p) => `${p.marca} ${p.peso}`).join(", ")}.` : null, "",
        "Qual vocês indicam?",
      ].filter((l) => l !== null).join("\n"));
    });
    $("[data-calc-lembrar]").addEventListener("click", () => {
      const { g, saco, fim } = atualizar.ultimo;
      abrirWa([
        "Olá! Quero o lembrete de ração da Du Kão 🐾", "",
        `Meu ${nomeEspecie()} tem ${est.peso} kg e come mais ou menos ${g} g por dia.`,
        `O saco de ${String(saco).replace(".", ",")} kg deve acabar perto de ${fim.toLocaleDateString("pt-BR")}.`, "",
        "Me avisa uns dias antes pra eu pedir de novo?",
      ].join("\n"));
    });
    atualizar();
  }

  /* ---------- Avaliações ---------- */
  function iniciarAvaliacoes() {
    const total = Object.values(CONFIG.estrelas).reduce((s, n) => s + n, 0);
    $("[data-barras]").innerHTML = [5, 4, 3, 2, 1].map((n) => {
      const q = CONFIG.estrelas[n] || 0;
      return `<div class="barra"><b>${n}</b><i><em style="width:${((q / total) * 100).toFixed(1)}%"></em></i><span>${q}</span></div>`;
    }).join("");
    $("[data-notas-lojas]").innerHTML = LOJAS.map((l) => `<p><span>${esc(l.curto)}</span><b>${l.nota}</b><small>${l.avaliacoes} avaliações</small></p>`).join("");
    const d = AVALIACAO_DESTAQUE;
    $("[data-destaque]").innerHTML = `<blockquote>“${esc(d.texto)}”</blockquote><figcaption><span class="estrelas" aria-label="5 estrelas">${icone("star").repeat(5)}</span> ${esc(d.nome)}, cliente da filial ${esc(d.loja)} · ${esc(d.quando)}</figcaption>`;
    $("[data-depo]").innerHTML = AVALIACOES.map((a) => `<article>
      <span class="estrelas" aria-label="5 estrelas">${icone("star").repeat(5)}</span>
      <p>“${esc(a.texto)}”</p>
      <footer><span class="av" aria-hidden="true">${esc(a.nome.charAt(0))}</span><div><b>${esc(a.nome)}</b>No Google · ${esc(a.loja)} · ${esc(a.quando)}</div></footer>
    </article>`).join("");
    const perfil = (l) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Agropecuária Agro Pet Du Kão" + (l.id === "filial" ? " Filial" : ""))}&query_place_id=${l.placeId}`;
    $("[data-av-acoes]").innerHTML = LOJAS.map((l) => `<a class="btn ${l.id === "matriz" ? "btn--verde" : "btn--linha"}" href="${perfil(l)}" target="_blank" rel="noopener">Avaliações de ${esc(l.curto)}</a>`).join("") +
      `<a class="btn btn--linha" data-avaliar href="#" target="_blank" rel="noopener">${icone("star")} Avaliar a Du Kão</a>`;
    const avaliar = () => { $("[data-avaliar]").href = `https://search.google.com/local/writereview?placeid=${loja(lojaAtual).placeId}`; };
    avaliar();
    ouvintesLoja.push(avaliar);
  }

  /* ---------- Nossas lojas ---------- */
  function iniciarLojas() {
    const rota = (l) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent("Agro Pet Du Kão, " + l.endereco + ", " + l.bairro + ", Novo Hamburgo - RS")}&destination_place_id=${l.placeId}`;
    const embed = (l) => `https://www.google.com/maps?q=${encodeURIComponent("Agro Pet Du Kão, " + l.endereco + ", " + l.bairro + ", Novo Hamburgo - RS")}&z=16&output=embed`;
    const cards = $("[data-lojas-cards]");
    cards.innerHTML = LOJAS.map((l) => `<article class="loja-card" data-loja-card="${l.id}">
        <img src="${l.foto}" alt="${esc(l.fotoAlt)}" loading="lazy" width="960" height="600">
        <div class="loja-card__corpo">
          <p class="loja-card__tag">${esc(l.destaque)}</p>
          <h3>${esc(l.nome)}</h3>
          <p class="loja-card__end">${icone("pin")}<span>${esc(l.endereco)} · ${esc(l.bairro)}<br>${esc(l.cidade)} · ${esc(l.cep)}</span></p>
          <p class="loja-card__achar">${esc(l.comoAchar)}</p>
          <p class="loja-card__meta"><span class="agora" data-status-loja></span><span class="loja-card__nota">${icone("star")} ${l.nota} · ${l.avaliacoes} avaliações</span></p>
          <div class="loja-card__btns">
            <a class="btn btn--wa" data-wa="Olá! Vim pelo site da Du Kão." data-wa-loja="${l.id}">${icone("wa")} ${esc(l.whatsappDisplay)}</a>
            <a class="btn btn--linha" href="${rota(l)}" target="_blank" rel="noopener">${icone("pin")} Rota</a>
            <a class="btn btn--linha" href="tel:${l.fone2}">${icone("phone")} ${esc(l.fone2Display)}</a>
          </div>
          <button class="loja-card__escolher" type="button" data-escolher-card="${l.id}"></button>
        </div>
      </article>`).join("");
    const abas = $("[data-mapa-abas]");
    const mapa = $("[data-mapa]");
    abas.innerHTML = LOJAS.map((l) => `<button type="button" role="tab" data-aba="${l.id}">${icone("pin")} ${esc(l.curto)}</button>`).join("");
    function mostrarMapa(id) {
      const l = loja(id);
      if (mapa.dataset.atual !== id) { mapa.src = embed(l); mapa.dataset.atual = id; }
      $$("[data-aba]", abas).forEach((b) => b.setAttribute("aria-selected", String(b.dataset.aba === id)));
    }
    abas.addEventListener("click", (e) => { const b = e.target.closest("[data-aba]"); if (b) mostrarMapa(b.dataset.aba); });
    cards.addEventListener("click", (e) => { const b = e.target.closest("[data-escolher-card]"); if (b) escolherLoja(b.dataset.escolherCard); });
    function marcarCards(l) {
      $$("[data-loja-card]").forEach((c) => {
        const sua = c.dataset.lojaCard === l.id;
        c.classList.toggle("sua", sua);
        $("[data-escolher-card]", c).innerHTML = sua ? `${icone("check")} Sua loja: os pedidos vão pra cá` : "Escolher esta loja pros pedidos";
      });
      mostrarMapa(l.id);
    }
    marcarCards(loja(lojaAtual));
    ouvintesLoja.push(marcarCards);
  }

  /* ---------- Carrinho ---------- */
  const carrinho = (function () {
    const CHAVE = "dukao:carrinho:v1";
    const E = CONFIG.entrega, P = CONFIG.promo;
    let itens = guardar.ler(CHAVE, []).filter((i) => PRODUCTS.some((p) => p.id === i.id));
    let receber = "entrega";
    const prod = (id) => PRODUCTS.find((p) => p.id === id);
    const salvar = () => { guardar.gravar(CHAVE, itens); desenhar(); };
    const subtotal = () => itens.reduce((s, i) => s + (prod(i.id).preco || 0) * i.qtd, 0);

    function faltaTxt(sub) {
      if (sub >= E.gratisAcima) return null;
      return `faltam ${reais(E.gratisAcima - sub)} pra entrega sem taxa`;
    }
    function add(id, qtd) {
      const it = itens.find((i) => i.id === id);
      if (it) it.qtd = Math.min(99, it.qtd + qtd); else itens.push({ id, qtd });
      salvar();
      $$("[data-contador]").forEach((c) => { c.classList.remove("pula"); void c.offsetWidth; c.classList.add("pula"); });
      const p = prod(id);
      const f = faltaTxt(subtotal());
      toast(`${qtd}x ${p.curto || `${p.marca} ${p.peso}`} no carrinho${f ? ` · ${f}` : " · entrega sem taxa"}`);
    }
    function metas() {
      const el = $("[data-metas]");
      if (!itens.length) { el.innerHTML = ""; return; }
      const sub = subtotal();
      const topo = E.gratisAcima;
      const promo = P && P.ativa;
      const pct = Math.min(100, (sub / topo) * 100);
      let msg;
      if (sub >= topo) msg = `${icone("check")} <b>Entrega sem taxa</b>${promo ? " e concorrendo à bike" : ""}!`;
      else if (promo && sub >= P.minimo) msg = `${icone("bike")} <b>Já concorre à bike!</b> Faltam ${reais(topo - sub)} pra entrega sem taxa.`;
      else if (promo) msg = `${icone("bike")} Faltam <b>${reais(P.minimo - sub)}</b> pra concorrer à bike.`;
      else msg = `${icone("truck")} Faltam <b>${reais(topo - sub)}</b> pra entrega sem taxa.`;
      el.innerHTML = `<p class="metas__txt">${msg}</p>
        <div class="metas__barra"><i style="width:${pct.toFixed(1)}%"></i>
          ${promo ? `<span class="marco ${sub >= P.minimo ? "ok" : ""}" style="left:${((P.minimo / topo) * 100).toFixed(1)}%">${icone("bike")}</span>` : ""}
          <span class="marco marco--fim ${sub >= topo ? "ok" : ""}">${icone("truck")}</span>
        </div>
        <p class="metas__leg">${promo ? `<span>${reais(P.minimo)}: sorteio da bike</span>` : ""}<span>${reais(topo)}: entrega sem taxa</span></p>`;
    }
    function avisoEntrega() {
      const el = $("[data-aviso-entrega]"); if (!el) return;
      const l = loja(lojaAtual);
      if (receber === "retirada") {
        const s = statusAgora();
        el.className = "aviso-entrega";
        el.textContent = `Retira na ${l.nome}, ${l.endereco}. ${s.txt}.`;
        return;
      }
      const sub = subtotal();
      const cidade = $("[data-cidade]") ? $("[data-cidade]").value : "";
      if (cidade === "Outra cidade") { el.className = "aviso-entrega depois"; el.textContent = "Fora das 4 cidades da entrega fixa, a loja confirma pelo WhatsApp se consegue levar."; return; }
      el.className = "aviso-entrega" + (sub >= E.gratisAcima ? "" : " depois");
      el.textContent = sub >= E.gratisAcima
        ? `Entrega sem taxa: o pedido passou de ${reais(E.gratisAcima)}. Sai da ${l.nome}.`
        : `Faltam ${reais(E.gratisAcima - sub)} pra entrega sem taxa. Abaixo disso, a loja confirma a taxa.`;
    }
    function desenharLojas() {
      $("[data-carrinho-loja]").innerHTML = LOJAS.map((l) => `<button type="button" class="chip" aria-pressed="${l.id === lojaAtual}" data-valor="${l.id}">${icone("loja")} ${esc(l.curto)}${distancias ? `<small>${km(distancias[l.id])}</small>` : ""}</button>`).join("");
    }
    function desenhar() {
      const total = itens.reduce((s, i) => s + i.qtd, 0);
      $$("[data-contador]").forEach((c) => (c.textContent = total));
      $("[data-gaveta-vazio]").hidden = itens.length > 0;
      $("[data-checkout]").hidden = itens.length === 0;
      $("[data-itens]").innerHTML = itens.map((i) => {
        const p = prod(i.id);
        return `<li class="item" data-id="${p.id}">
          <div class="item__img">${imagemProduto(p)}</div>
          <div><p class="item__nome">${esc(p.marca)} ${esc(p.nome)} · ${esc(p.peso)}</p>
            <p class="item__preco">${p.preco != null ? reais(p.preco * i.qtd) : "Preço no WhatsApp"}</p></div>
          <div class="item__acoes">
            <div class="qtd"><button type="button" data-menos aria-label="Diminuir">${icone("minus")}</button><span>${i.qtd}</span><button type="button" data-mais aria-label="Aumentar">${icone("plus")}</button></div>
            <button type="button" class="item__rem" data-rem>Remover</button>
          </div>
        </li>`;
      }).join("");
      const sub = subtotal();
      const semPreco = itens.filter((i) => prod(i.id).preco == null).length;
      $("[data-totais]").innerHTML = `<div><span>Subtotal</span><b>${reais(sub)}</b></div>` +
        (semPreco ? `<small>+ ${semPreco} ${semPreco === 1 ? "item" : "itens"} com preço confirmado no WhatsApp</small>` : "") +
        `<small>Valor final e entrega confirmados pela loja.</small>`;
      metas();
      avisoEntrega();
    }
    function mensagem(f) {
      const l = loja(lojaAtual);
      const linhasPedido = itens.map((i) => {
        const p = prod(i.id);
        return `• ${i.qtd}x ${p.marca} ${p.nome} (${p.peso})${p.preco != null ? `: ${reais(p.preco * i.qtd)}` : ": preço a confirmar"}`;
      });
      const sub = subtotal();
      const promo = CONFIG.promo && CONFIG.promo.ativa && sub >= CONFIG.promo.minimo;
      return [
        `*Pedido pelo site · Agro Pet Du Kão ${l.curto}* 🐾`, "", ...linhasPedido, "",
        `*Subtotal:* ${reais(sub)}${itens.some((i) => prod(i.id).preco == null) ? " + itens a confirmar" : ""}`,
        `*Nome:* ${f.nome}`,
        f.receber === "entrega" ? `*Recebimento:* Entrega${sub >= E.gratisAcima ? " (acima de R$ 80, sem taxa)" : ""}` : `*Recebimento:* Retiro na ${l.nome}`,
        f.receber === "entrega" ? `*Endereço:* ${f.endereco}, ${f.cidade}` : null,
        `*Pagamento:* ${f.pagamento}`,
        f.obs ? `*Obs.:* ${f.obs}` : null,
        promo ? `*Sorteio:* passou de ${reais(CONFIG.promo.minimo)}, quero concorrer à bike!` : null, "",
        "Pode confirmar o estoque e o valor final? Obrigado!",
      ].filter((x) => x !== null).join("\n");
    }
    function abrir() {
      desenharLojas();
      $("[data-gaveta]").classList.add("on");
      $("[data-gaveta-fundo]").classList.add("on");
      $("[data-gaveta]").setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      setTimeout(() => $(".gaveta [data-fechar-carrinho]").focus(), 50);
    }
    function fechar() {
      $("[data-gaveta]").classList.remove("on");
      $("[data-gaveta-fundo]").classList.remove("on");
      $("[data-gaveta]").setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }
    function sugerirCidade(cidade) {
      const sel = $("[data-cidade]"); if (!sel || !cidade) return;
      const op = Array.from(sel.options).find((o) => o.value.toLowerCase() === cidade.toLowerCase());
      sel.value = op ? op.value : "Outra cidade";
      avisoEntrega();
    }
    function iniciar() {
      $("[data-cidade]").innerHTML = E.cidades.concat("Outra cidade").map((c) => `<option>${esc(c)}</option>`).join("");
      $("[data-pagamento]").innerHTML = CONFIG.pagamentos.map((p) => `<option>${esc(p)}</option>`).join("");
      desenhar();
      $$("[data-abrir-carrinho]").forEach((b) => b.addEventListener("click", abrir));
      $$("[data-fechar-carrinho]").forEach((b) => b.addEventListener("click", fechar));
      $("[data-gaveta-fundo]").addEventListener("click", fechar);
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") fechar(); });
      $("[data-itens]").addEventListener("click", (e) => {
        const li = e.target.closest(".item"); if (!li) return;
        const it = itens.find((i) => i.id === li.dataset.id);
        if (e.target.closest("[data-mais]")) it.qtd = Math.min(99, it.qtd + 1);
        if (e.target.closest("[data-menos]")) it.qtd = Math.max(1, it.qtd - 1);
        if (e.target.closest("[data-rem]")) itens = itens.filter((i) => i !== it);
        salvar();
      });
      const form = $("[data-checkout]");
      const cliente = guardar.ler("dukao:cliente:v1", {});
      if (cliente.nome) form.nome.value = cliente.nome;
      if (cliente.endereco) form.endereco.value = cliente.endereco;
      const cep = guardar.ler("dukao:cep:v1", null);
      if (cliente.cidade) sugerirCidade(cliente.cidade); else if (cep && cep.cidade) sugerirCidade(cep.cidade);
      $("[data-cidade]").addEventListener("change", avisoEntrega);
      grupoUnico($("[data-carrinho-loja]"), (v) => escolherLoja(v, false));
      grupoUnico($("[data-receber]"), (v) => { receber = v; $("[data-entrega]").hidden = v !== "entrega"; avisoEntrega(); });
      ouvintesLoja.push(() => { desenharLojas(); avisoEntrega(); });
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const f = { nome: form.nome.value.trim(), endereco: form.endereco.value.trim(), cidade: form.cidade.value, pagamento: form.pagamento.value, obs: form.obs.value.trim(), receber };
        const erro = $("[data-erro]");
        const falta = !f.nome ? "Coloca o seu nome pra loja saber quem é." : (receber === "entrega" && !f.endereco ? "Coloca o endereço pra entrega." : "");
        erro.hidden = !falta; erro.textContent = falta;
        if (falta) return;
        guardar.gravar("dukao:cliente:v1", { nome: f.nome, endereco: f.endereco, cidade: f.cidade });
        abrirWa(mensagem(f));
      });
    }
    return { iniciar, add, avisoEntrega, sugerirCidade };
  })();

  /* ---------- Revelar ao rolar ---------- */
  function iniciarRevela() {
    const alvos = $$(".deps__grade, .cep, .calc, .horta__fotos, .depo, .destaque, .faq__lista, .lojas__grid, .historia__fotos");
    if (!("IntersectionObserver" in window)) return;
    alvos.forEach((el) => el.classList.add("revela"));
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    alvos.forEach((el) => io.observe(el));
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("[data-ano]").textContent = new Date().getFullYear();
    iniciarTopo();
    iniciarPromo();
    iniciarDeps();
    loja_.iniciar();
    carrinho.iniciar();
    iniciarLojas();
    iniciarStatus();
    iniciarEntrega();
    iniciarCalc();
    iniciarAvaliacoes();
    iniciarModalLojas();
    iniciarRevela();
    escolherLoja(lojaAtual, false);
  });
})();
