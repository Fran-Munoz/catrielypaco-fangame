(function () {
  "use strict";

  const EVENTOS = {
    activo: "toh",
    lista: {
      cumple: {
        nombre: "CUMPLE DE CA7RIEL",
        abreAt: "2026-12-05T00:00:00-03:00",
        cierraAt: "",
        archivado: true,
        url: "cumple/index.html",
        textoCerrado: "★ EVENTO ESPECIAL · {nombre} · EMPIEZA EL SÁBADO A LAS 00:00 · FALTAN {falta} ★",
        textoAbierto: "★ EVENTO: FELIZ CUMPLEAÑOS CA7RIEL ★",
        boton: { arriba: "★ CUMPLE DE CA7RIEL ★", abajo: "¡JUGAR AHORA!" },
      },
      toh: {
        nombre: "TOP OF THE HILLS",
        abreAt: "2026-12-19T00:00:00-03:00",
        cierraAt: "",
        cierraRankingAt: "2026-12-27T00:00:00-03:00",
        archivado: false,
        url: "toth/index.html",
        textoCerrado: "★ EVENTO ESPECIAL · {nombre} · EMPIEZA EL {cuando} · FALTAN {falta} ★",
        textoAbierto: "★ EVENTO: {nombre} ★",
        boton: { arriba: "★ TOP OF THE HILLS ★", abajo: "¡JUGAR AHORA!" },
      },
    },
  };

  const q = new URLSearchParams(location.search);
  const falso = Date.parse(q.get("hoy") || "");
  const ajuste = isNaN(falso) ? 0 : falso - Date.now();
  const ahora = () => Date.now() + ajuste;
  const evento = (id) => EVENTOS.lista[id] || null;
  const abreAt = (id) => (evento(id) ? evento(id).abreAt : "");
  const archivado = (id) => !!(evento(id) && evento(id).archivado);

  const p2 = (n) => String(n).padStart(2, "0");
  function falta(ev) {
    const s = Math.max(0, Math.floor((Date.parse(ev.abreAt) - ahora()) / 1000));
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
    return d + "D " + p2(h) + "H " + p2(m) + "M";
  }
  function cuando(ev) {
    try {
      const partes = {};
      new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
        .formatToParts(new Date(ev.abreAt)).forEach((x) => { partes[x.type] = x.value; });
      return (partes.weekday + " " + partes.day + " DE " + partes.month + " A LAS " + partes.hour + ":" + partes.minute + " HORAS").toUpperCase();
    } catch (e) {
      return ev.abreAt;
    }
  }
  const llenar = (t, ev) => String(t || "").replace("{nombre}", ev.nombre).replace("{cuando}", cuando(ev)).replace("{falta}", falta(ev));

  window.FSEventos = { config: EVENTOS, evento, abreAt, archivado, ahora };

  if (!document.getElementById("tooltip") || !document.getElementById("wrap")) return;

  const forzado = q.get("evento");
  const id = forzado && evento(forzado) ? forzado : EVENTOS.activo;
  const ev = evento(id);

  function estadoEvento() {
    if (!ev || (ev.archivado && !forzado)) return "oculto";
    const f = q.get("estado") || q.get("cumple");
    if (f === "abierto" || f === "cerrado" || f === "ambos") return f;
    const t = ahora();
    if (ev.cierraAt && t >= Date.parse(ev.cierraAt)) return "oculto";
    return t >= Date.parse(ev.abreAt) ? "abierto" : "cerrado";
  }

  const css = document.createElement("style");
  css.textContent = `
    #evento-letrero { position: absolute; top: calc(3% + 46px); left: 50%; transform: translateX(-50%); width: min(44%, 400px); z-index: 7; }
    #evento-letrero.hidden { display: none; }
    #evento-letrero .sep { height: 4px; }
    #evento-letrero .led, #evento-letrero a.led { position: relative; display: block; overflow: hidden; white-space: nowrap; text-decoration: none;
      padding: 3px 0 4px; font-family: 'VT323', monospace; font-size: clamp(16px, 2vw, 24px); line-height: 1; letter-spacing: .05em;
      color: #ff9041; border: 2px solid #b36119; border-radius: 4px; box-shadow: inset 0 0 6px #000;
      background-color: #1d1823; background-image: radial-gradient(circle at center, #34293f 0, #34293f 1px, transparent 1.4px); background-size: 4px 4px; }
    #evento-letrero .led .ent { padding-left: 60px; }
    #evento-letrero .led .run { display: inline-block; animation: evc-marquee var(--dur, 14s) linear infinite; }
    #evento-letrero .led .run span { display: inline-block; padding-right: 3.5em; }
    @keyframes evc-marquee { to { transform: translateX(-50%); } }
    #tooltip { z-index: 9; }
    #evento-boton { position: absolute; left: 81.5%; top: 52.8%; transform: translate(-50%, -50%); z-index: 7; }
    #evento-boton.hidden { display: none; }
    #evento-boton a.evb { position: relative; display: flex; align-items: center; gap: 9px; text-decoration: none; cursor: pointer; overflow: hidden;
      width: max-content; max-width: 100%; margin: 0 auto; padding: 5px 12px 6px 8px; font-family: 'VT323', monospace; line-height: 1; color: #2b2433;
      background: linear-gradient(#f3f1f7 0 50%, #d9cdf2 50% 100%); border: 2px solid #2b2433; border-radius: 5px;
      box-shadow: 0 0 0 2px #7b5cb8, 0 4px 0 2px #7b5cb8, 0 0 12px 2px rgba(217, 82, 156, .4);
      animation: evb-salto 1.1s ease-in-out infinite; -webkit-tap-highlight-color: transparent; }
    #evento-boton a.evb::after { content: ""; position: absolute; top: 0; bottom: 0; width: 22px; left: -40px; background: rgba(255, 255, 255, .3);
      transform: skewX(-20deg); animation: evb-brillo 2.6s ease-in-out infinite; }
    #evento-boton .evb .ic { flex: none; width: 22px; height: 22px; display: grid; place-items: center; background: #d9529c; color: #fff;
      border: 2px solid #2b2433; border-radius: 4px; font-size: 13px; padding-left: 1px; }
    #evento-boton .evb .tx { display: flex; flex-direction: column; gap: 2px; text-align: left; white-space: nowrap; }
    #evento-boton .evb .t1 { font-size: clamp(10px, 1.15vw, 14px); letter-spacing: .08em; color: #7b5cb8; }
    #evento-boton .evb .t2 { font-size: clamp(17px, 2vw, 25px); letter-spacing: .04em; }
    #evento-boton a.evb:hover { filter: brightness(1.12); }
    #evento-boton a.evb:active { animation: none; transform: translateY(5px); box-shadow: 0 0 0 3px #7b5cb8, 0 1px 0 3px #7b5cb8, 0 0 10px 2px rgba(217, 82, 156, .45); }
    @keyframes evb-salto { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
    @keyframes evb-brillo { 0%, 60% { left: -40px; } 100% { left: 120%; } }
    @media (orientation: portrait) and (max-width: 700px) {
      #evento-boton a.evb { gap: 6px; padding: 3px 8px 4px 6px; border-width: 2px; box-shadow: 0 0 0 2px #7b5cb8, 0 4px 0 2px #7b5cb8, 0 0 10px 2px rgba(217, 82, 156, .45); }
      #evento-boton .evb .ic { width: 18px; height: 18px; font-size: 10px; border-width: 1px; }
      #evento-boton .evb .t1 { font-size: 9px; }
      #evento-boton .evb .t2 { font-size: 14px; }
    }
    @media (prefers-reduced-motion: reduce) { #evento-letrero .led .run { animation: none; } #evento-letrero .led .run span + span { display: none; } #evento-boton a.evb, #evento-boton a.evb::after { animation: none; } }
  `;
  document.head.appendChild(css);

  const wrap = document.getElementById("wrap");
  const cont = document.createElement("div");
  cont.id = "evento-letrero";
  cont.className = "hidden";
  wrap.appendChild(cont);
  const btnEl = document.createElement("div");
  btnEl.id = "evento-boton";
  btnEl.className = "hidden";
  wrap.appendChild(btnEl);
  if (ev && ev.url && ev.boton) {
    btnEl.innerHTML = '<a class="evb" href="' + ev.url + '"><span class="ic">▶</span><span class="tx"><span class="t1"></span><span class="t2"></span></span></a>';
    btnEl.querySelector(".t1").textContent = ev.boton.arriba;
    btnEl.querySelector(".t2").textContent = ev.boton.abajo;
  }

  function pintar() {
    if (!cont.firstChild) cont.innerHTML = '<div class="led" role="status"><div class="ent"><div class="run" id="evc-run"><span></span><span aria-hidden="true"></span></div></div></div>';
    const run = document.getElementById("evc-run");
    if (!run) return;
    const txt = llenar(estadoEvento() === "cerrado" ? ev.textoCerrado : ev.textoAbierto, ev);
    if (run.dataset.v !== txt) {
      run.dataset.v = txt;
      run.children[0].textContent = txt;
      run.children[1].textContent = txt;
      requestAnimationFrame(() => run.style.setProperty("--dur", Math.max(8, run.children[0].offsetWidth / 55) + "s"));
    }
  }

  const enLaEntrada = () => typeof state !== "undefined" && state.scene === "exterior" && state.phase === "choose";
  function revisar() {
    const e = estadoEvento(), ver = enLaEntrada() && e !== "oculto";
    cont.classList.toggle("hidden", !ver);
    btnEl.classList.toggle("hidden", !ver || e === "cerrado" || !btnEl.firstChild);
    if (ver) pintar();
  }
  setInterval(revisar, 1000);
  setTimeout(revisar, 300);
})();
