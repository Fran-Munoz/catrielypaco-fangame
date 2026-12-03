// Entrada al evento "Cumple de Ca7riel", en la pantalla de inicio (donde se elige personaje
// para entrar al Free Spirits Center).
//   · Antes del sábado: un aviso que dice que el evento empieza el sábado a las 00:00 (con cuenta regresiva).
//   · El sábado 5 de diciembre a las 00:00 (hora de Chile): el aviso pasa a ser un botón que abre el juego.
//   · Para PROBAR en tu computador (localhost): se ve la tira. Para ver el botón agrega ?cumple=abierto, o ?cumple=ambos para ver las dos.
//     En el sitio publicado solo se ve la tira hasta la hora indicada, y desde entonces solo el botón.
// No modifica game.js: solo lee state.scene / state.phase, igual que inicio.js.
//
// Pruebas:  ?cumple=cerrado (solo la tira) · ?cumple=abierto (solo el botón) · ?cumple=ambos · ?hoy=2026-12-05T00:00:00-03:00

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
    if (EN_LOCAL) return "cerrado"; // probando en tu computador: por ahora solo la tira (el botón: ?cumple=abierto)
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
    #evento-cumple a.led { cursor: pointer; text-align: center; color: #ffe27a; border-color: #ffd34d; background: #2a0f2f; background-image: none; padding: 4px 6px 5px;
      animation: evc-pulso 1.3s ease-in-out infinite; }
    #evento-cumple a.led:hover { filter: brightness(1.15); }
    #evento-cumple a.led:active { transform: translateY(1px); }
    @keyframes evc-pulso { 50% { box-shadow: inset 0 0 8px #000, 0 0 14px rgba(255, 211, 77, .9); } }
    @media (prefers-reduced-motion: reduce) { #evento-cumple .led .ent, #evento-cumple .led .run { animation: none; } #evento-cumple .led .run span + span { display: none; } #evento-cumple a.led { animation: none; } }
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
      const boton = '<a class="led" href="' + EVENTO.url + '">★ ¡EVENTO ABIERTO! · ' + EVENTO.nombre + " · JUGAR ›</a>";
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
