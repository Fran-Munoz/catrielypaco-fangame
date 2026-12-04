// *** VERSIÓN DE PRUEBA (tira + botón siempre visibles). Para subir al repo usa evento-cumple.js ***
// Entrada al evento "Cumple de Ca7riel", en la pantalla de inicio (donde se elige personaje
// para entrar al Free Spirits Center).
//   · Antes del sábado: un aviso que dice que el evento empieza el sábado a las 00:00 (con cuenta regresiva).
//   · El sábado 5 de diciembre a las 00:00 (hora de Chile): el aviso pasa a ser un botón que abre el juego.
//   · Antes de esa hora se ve SOLO la tira (también en tu computador). Para PROBAR el botón antes de tiempo: agrega ?cumple=abierto
//     (o ?cumple=ambos para ver las dos).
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
  const falso = Date.parse(q.get("hoy") || "");
  const ajuste = isNaN(falso) ? 0 : falso - Date.now();
  const ahora = () => Date.now() + ajuste;
  // "cerrado" = solo la tira · "abierto" = solo el botón · "ambos" = las dos (para probar)
  function estadoEvento() {
    const f = q.get("cumple");
    if (f === "abierto" || f === "cerrado" || f === "ambos") return f;
    return "ambos"; // VERSIÓN DE PRUEBA: siempre muestra la tira y el botón (no subir al repo)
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
      color: #f6a6cf; border: 2px solid #7b5cb8; border-radius: 4px; box-shadow: inset 0 0 6px #000;
      /* los puntos de LED van DETRÁS de las letras (así el texto queda nítido) */
      background-color: #1d1823; background-image: radial-gradient(circle at center, #34293f 0, #34293f 1px, transparent 1.4px); background-size: 4px 4px; }
    /* el texto va dos veces seguido: cuando el primero sale, el segundo ya está entrando (sin espacio vacío) */
    /* el texto corre siempre a la misma velocidad, sin pausas ni aceleraciones */
    #evento-cumple .led .ent { padding-left: 60px; }
    #evento-cumple .led .run { display: inline-block; animation: evc-marquee var(--dur, 14s) linear infinite; }
    #evento-cumple .led .run span { display: inline-block; padding-right: 3.5em; }
    @keyframes evc-marquee { to { transform: translateX(-50%); } }
    /* BOTÓN del evento: estilo arcade, grueso, con sombra dura que se hunde al apretar (distinto de la tira) */
    /* el botón va siempre al costado, centrado en el muro derecho del edificio (al alcance del pulgar en el celular), para no tapar a los personajes */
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
    /* celular en vertical: el juego se gira, así que el botón se hace más chico */
    @media (orientation: portrait) and (max-width: 700px) {
      #evento-boton a.evb { gap: 6px; padding: 3px 8px 4px 6px; border-width: 2px; box-shadow: 0 0 0 2px #7b5cb8, 0 4px 0 2px #7b5cb8, 0 0 10px 2px rgba(217, 82, 156, .45); }
      #evento-boton .evb .ic { width: 18px; height: 18px; font-size: 10px; border-width: 1px; }
      #evento-boton .evb .t1 { font-size: 9px; }
      #evento-boton .evb .t2 { font-size: 14px; }
    }
    @media (prefers-reduced-motion: reduce) { #evento-cumple .led .run { animation: none; } #evento-cumple .led .run span + span { display: none; } #evento-boton a.evb, #evento-boton a.evb::after { animation: none; } }
  `;
  document.head.appendChild(css);

  const wrap = document.getElementById("wrap");
  if (!wrap) return;
  const cont = document.createElement("div");
  cont.id = "evento-cumple";
  cont.className = "hidden";
  wrap.appendChild(cont);
  const btnEl = document.createElement("div");
  btnEl.id = "evento-boton";
  btnEl.className = "hidden";
  btnEl.innerHTML = '<a class="evb" href="' + EVENTO.url + '"><span class="ic">▶</span><span class="tx"><span class="t1">★ CUMPLE DE CA7RIEL ★</span><span class="t2">¡JUGAR AHORA!</span></span></a>';
  wrap.appendChild(btnEl);

  function pintar() {
    if (!cont.firstChild) cont.innerHTML = '<div class="led" role="status"><div class="ent"><div class="run" id="evc-run"><span></span><span aria-hidden="true"></span></div></div></div>';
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
    const ver = enLaEntrada(), e = estadoEvento();
    cont.classList.toggle("hidden", !ver || e === "abierto"); // la tira se ve hasta que abre el evento
    btnEl.classList.toggle("hidden", !ver || e === "cerrado"); // el botón, desde que abre
    if (ver) pintar();
  }
  setInterval(revisar, 1000);
  setTimeout(revisar, 300);

  window.FSEventoCumple = { abierto };
})();
