// Entrada al evento "Cumple de Ca7riel", en la pantalla de inicio (donde se elige personaje
// para entrar al Free Spirits Center).
//   · Antes del sábado: un aviso que dice que el evento empieza el sábado a las 00:00 (con cuenta regresiva).
//   · El sábado 5 de diciembre a las 00:00 (hora de Chile): el aviso pasa a ser un botón que abre el juego.
//   · Para PROBAR en tu computador (localhost): se ve el botón, como el día del evento. La tira: agrega ?cumple=cerrado (o ?cumple=ambos para ver las dos).
//     En el sitio publicado solo se ve la tira hasta la hora indicada, y desde entonces solo el botón.
// No modifica game.js: solo lee state.scene / state.phase, igual que inicio.js.
//
// Pruebas:  ?cumple=cerrado (solo la tira) · ?cumple=abierto (solo el botón) · ?cumple=ambos (las dos) · ?hoy=2026-12-05T00:00:00-03:00

(function () {
  "use strict";

  const EVENTO = {
    abreAt: "2026-12-05T00:00:00-03:00", // sábado 5 de diciembre, 00:00 hora de Chile
    url: "cumple/index.html",
    nombre: "CUMPLE DE CA7RIEL",
  };

  const q = new URLSearchParams(location.search);
  const EN_LOCAL = /^(localhost|127\.|192\.168\.|10\.|\[::1\])/.test(location.hostname);
  const falso = Date.parse(q.get("hoy") || "");
  const ajuste = isNaN(falso) ? 0 : falso - Date.now();
  const ahora = () => Date.now() + ajuste;
  // "cerrado" = solo la tira · "abierto" = solo el botón · "ambos" = las dos (para probar)
  function estadoEvento() {
    const f = q.get("cumple");
    if (f === "abierto" || f === "cerrado" || f === "ambos") return f;
    if (EN_LOCAL) return "abierto"; // probando en tu computador: como si fuera el día del evento (la tira: ?cumple=cerrado)
    return ahora() >= Date.parse(EVENTO.abreAt) ? "abierto" : "cerrado";
  }
  const abierto = () => estadoEvento() !== "cerrado";
  const p2 = (n) => String(n).padStart(2, "0");
  function falta() {
    const s = Math.max(0, Math.floor((Date.parse(EVENTO.abreAt) - ahora()) / 1000));
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
    return d + "D " + p2(h) + "H " + p2(m) + "M " + p2(s % 60) + "S";
  }

  const css = document.createElement("style");
  css.textContent = `
    #evento-cumple { position: absolute; top: calc(3% + 46px); left: 50%; transform: translateX(-50%); width: min(44%, 400px); z-index: 7; }
    #evento-cumple.hidden { display: none; }
    #evento-cumple .sep { height: 4px; }
    #evento-cumple .led, #evento-cumple a.led { position: relative; display: block; overflow: hidden; white-space: nowrap; text-decoration: none;
      padding: 3px 0 4px; font-family: 'VT323', monospace; font-size: clamp(16px, 2vw, 24px); line-height: 1; letter-spacing: .05em;
      color: #ffd25e; border: 2px solid #4a3420; border-radius: 4px; box-shadow: inset 0 0 6px #000;
      /* los puntos de LED van DETRÁS de las letras (así el texto queda nítido) */
      background-color: #130b06; background-image: radial-gradient(circle at center, #2e1c0c 0, #2e1c0c 1px, transparent 1.4px); background-size: 4px 4px; }
    /* el texto va dos veces seguido: cuando el primero sale, el segundo ya está entrando (sin espacio vacío) */
    /* al aparecer, el texto entra desde la derecha y se queda quieto un momento para poder leer el inicio; después corre en bucle */
    #evento-cumple .led .ent { padding-left: 12px; animation: evc-entra 2.4s ease-out both; }
    @keyframes evc-entra { from { transform: translateX(100%); } to { transform: none; } }
    #evento-cumple .led .run { display: inline-block; animation: evc-marquee var(--dur, 14s) linear 4.4s infinite; }
    #evento-cumple .led .run span { display: inline-block; padding-right: 3.5em; }
    @keyframes evc-marquee { to { transform: translateX(-50%); } }
    /* BOTÓN del evento: estilo arcade, grueso, con sombra dura que se hunde al apretar (distinto de la tira) */
    /* el botón va al costado (sobre el muro derecho: al alcance del pulgar en el celular), para no tapar a los personajes */
    #evento-cumple.btn { width: auto; left: auto; right: 5%; top: 40%; transform: none; }
    #evento-cumple a.evb { position: relative; display: flex; align-items: center; gap: 10px; text-decoration: none; cursor: pointer; overflow: hidden;
      padding: 4px 12px 5px 8px; font-family: 'VT323', monospace; line-height: 1; color: #fff;
      background: linear-gradient(#ff5fa8 0 50%, #e0267f 50% 100%); border: 3px solid #fff4c2; border-radius: 6px;
      box-shadow: 0 0 0 3px #2a0f2f, 0 6px 0 3px #2a0f2f, 0 0 18px 4px rgba(255, 90, 160, .75);
      animation: evb-salto 1.1s ease-in-out infinite; -webkit-tap-highlight-color: transparent; }
    #evento-cumple a.evb::after { content: ""; position: absolute; top: 0; bottom: 0; width: 22px; left: -40px; background: rgba(255, 255, 255, .45);
      transform: skewX(-20deg); animation: evb-brillo 2.6s ease-in-out infinite; }
    #evento-cumple .evb .ic { flex: none; width: 24px; height: 24px; display: grid; place-items: center; background: #ffd34d; color: #2a0f2f;
      border: 2px solid #2a0f2f; border-radius: 4px; font-size: 16px; padding-left: 2px; }
    #evento-cumple .evb .tx { display: flex; flex-direction: column; gap: 2px; text-align: left; text-shadow: 2px 2px 0 #2a0f2f; white-space: nowrap; }
    #evento-cumple .evb .t1 { font-size: clamp(13px, 1.4vw, 16px); letter-spacing: .08em; color: #ffe27a; }
    #evento-cumple .evb .t2 { font-size: clamp(20px, 2.3vw, 28px); letter-spacing: .04em; }
    #evento-cumple a.evb:hover { filter: brightness(1.12); }
    #evento-cumple a.evb:active { animation: none; transform: translateY(5px); box-shadow: 0 0 0 3px #2a0f2f, 0 1px 0 3px #2a0f2f, 0 0 12px 2px rgba(255, 90, 160, .75); }
    @keyframes evb-salto { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
    @keyframes evb-brillo { 0%, 60% { left: -40px; } 100% { left: 120%; } }
    /* celular en vertical: el juego se gira, así que el botón se hace más chico */
    @media (orientation: portrait) and (max-width: 700px) {
      #evento-cumple a.evb { gap: 6px; padding: 3px 8px 4px 6px; border-width: 2px; box-shadow: 0 0 0 2px #2a0f2f, 0 4px 0 2px #2a0f2f, 0 0 12px 2px rgba(255, 90, 160, .75); }
      #evento-cumple .evb .ic { width: 17px; height: 17px; font-size: 11px; border-width: 1px; }
      #evento-cumple .evb .t1 { font-size: 10px; }
      #evento-cumple .evb .t2 { font-size: 15px; }
      #evento-cumple.btn { right: 4%; top: 42%; }
    }
    @media (prefers-reduced-motion: reduce) { #evento-cumple .led .ent, #evento-cumple .led .run { animation: none; } #evento-cumple .led .run span + span { display: none; } #evento-cumple a.evb, #evento-cumple a.evb::after { animation: none; } }
  `;
  document.head.appendChild(css);

  const wrap = document.getElementById("wrap");
  if (!wrap) return;
  const cont = document.createElement("div");
  cont.id = "evento-cumple";
  cont.className = "hidden";
  wrap.appendChild(cont);

  let modo = "";
  function pintar() {
    const e = estadoEvento();
    if (modo !== e) {
      modo = e;
      const tira = '<div class="led" role="status"><div class="ent"><div class="run" id="evc-run"><span></span><span aria-hidden="true"></span></div></div></div>';
      const boton = '<a class="evb" href="' + EVENTO.url + '"><span class="ic">▶</span><span class="tx"><span class="t1">★ CUMPLE DE CA7RIEL ★</span><span class="t2">¡JUGAR AHORA!</span></span></a>';
      cont.classList.toggle("btn", e === "abierto");
      cont.innerHTML = e === "cerrado" ? tira : e === "abierto" ? boton : tira + '<div class="sep"></div>' + boton;
    }
    const run = document.getElementById("evc-run");
    if (!run) return;
    // mensaje corto; la cuenta regresiva se actualiza cada minuto (así el texto no "salta")
    const f = falta().replace(/ \d+S$/, "");
    const txt = "★ EVENTO ESPECIAL · " + EVENTO.nombre + " · EMPIEZA EL SÁBADO A LAS 00:00 · FALTAN " + f + " ★";
    if (run.dataset.v !== txt) {
      run.dataset.v = txt;
      run.children[0].textContent = txt;
      run.children[1].textContent = txt;
      // velocidad constante: unos 55 píxeles por segundo, sin importar el largo del texto
      requestAnimationFrame(() => run.style.setProperty("--dur", Math.max(8, run.children[0].offsetWidth / 55) + "s"));
    }
  }

  const enLaEntrada = () => typeof state !== "undefined" && state.scene === "exterior" && state.phase === "choose";
  function revisar() {
    const ver = enLaEntrada();
    cont.classList.toggle("hidden", !ver);
    if (ver) pintar();
  }
  setInterval(revisar, 1000);
  setTimeout(revisar, 300);

  window.FSEventoCumple = { abierto };
})();
