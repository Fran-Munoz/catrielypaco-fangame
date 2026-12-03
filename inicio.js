// Inicio de sesión del juego. Todo ocurre ANTES de entrar al centro.
//
//  1. Al abrir el juego se pide el usuario:
//       · si existe       → pide la contraseña
//       · si no existe    → "¿Quieres crearlo?" o "Jugar de invitado"
//       · "Jugar de invitado" siempre está disponible, sin registrarse
//  2. Si juega de invitado, arriba aparece "Inicia sesión para guardar tu progreso",
//     solo mientras está en la entrada (eligiendo personaje).
// No modifica game.js: solo lee su estado (state.scene / state.phase) y cambia
// el botón "Salir del centro" para que no borre el progreso.
// También se usa desde album.html: FSInicio.abrir().

(function () {
  "use strict";

  // "← Salir del centro": antes reiniciaba todo el progreso. Ahora solo te lleva al exterior
  // y las terapias ya hechas se mantienen. ("Jugar de nuevo" sí reinicia, como antes.)
  // Se hace aquí para no tocar game.js; escucha el clic antes que el juego.
  document.addEventListener(
    "click",
    (e) => {
      const b = e.target.closest && e.target.closest("#btn-back");
      if (!b || typeof state === "undefined" || typeof transition !== "function" || typeof setupExterior !== "function") return;
      e.stopImmediatePropagation();
      if (!state.busy) transition(setupExterior);
    },
    true
  );

  // Si falta algún archivo (cuenta.js o album.js), el juego sigue normal, sin inicio de sesión
  if (!window.FSCuenta || !window.FSAlbum) {
    console.warn("inicio.js: faltan cuenta.js o album.js; el juego sigue sin inicio de sesión.");
    return;
  }

  const css = `
    #inicio-bar { position: absolute; top: 3%; left: 2%; right: 16%; z-index: 8; display: flex; flex-wrap: wrap; gap: 6px; pointer-events: none; }
    #inicio-bar.hidden, #inicio.hidden { display: none; }
    #inicio-bar .chip { pointer-events: auto; display: inline-flex; align-items: center; min-height: 30px; padding: 2px 10px;
      font-family: 'VT323', monospace; font-size: clamp(14px, 1.7vw, 20px); line-height: 1; color: #fff; text-decoration: none;
      background: rgba(27, 22, 36, .75); border: 2px solid #fff; border-radius: 4px; cursor: pointer; white-space: nowrap; }
    #inicio-bar .chip:hover { background: rgba(27, 22, 36, .95); }
    #inicio-bar .chip:active { transform: translateY(1px); }
    #inicio-bar .chip.oro { color: var(--gold, #ffd34d); border-color: var(--gold, #ffd34d); }
    #inicio-bar .quien { align-self: center; padding: 0 4px; font-family: 'VT323', monospace; font-size: clamp(16px, 2vw, 22px); line-height: 1;
      color: #fff; text-shadow: 0 2px 0 rgba(27, 22, 36, .85), 0 0 4px rgba(27, 22, 36, .6); white-space: nowrap; }
    #inicio { position: absolute; inset: 0; z-index: 9; display: flex; align-items: center; justify-content: center;
      padding: 8px; background: rgba(20,20,22,.72); font-family: Helvetica, Arial, sans-serif; color: #1b1b1d; }
    #inicio.fijo { position: fixed; z-index: 100; overflow-y: auto; padding: 14px; }
    #inicio .box { width: 100%; max-width: 420px; background: #ececec; border: 2px solid #1b1b1d; }
    #inicio .head { padding: 7px 12px; font-size: clamp(10px, 1.5vw, 12px); font-weight: 800; letter-spacing: .16em; text-transform: uppercase; color: #f4f4f4; background: #1b1b1d; }
    #inicio .body { padding: 10px 14px 12px; }
    #inicio p { margin: 0 0 8px; font-size: clamp(12px, 1.7vw, 14px); line-height: 1.35; }
    #inicio input { display: block; width: 100%; padding: 9px 10px; font: inherit; font-size: 16px; color: #1b1b1d; background: #fff; border: 2px solid #1b1b1d; border-radius: 0; }
    #inicio input:focus { outline: none; border-color: #c8372d; }
    #inicio .campo { position: relative; }
    #inicio .ver { position: absolute; right: 2px; top: 2px; bottom: 2px; width: auto; flex: none; padding: 0 10px; font-size: 10px; color: #1b1b1d; background: transparent; border: 0; }
    #inicio .err { min-height: 16px; margin: 4px 0; font-size: 12px; font-weight: 700; color: #c8372d; }
    #inicio .btns { display: flex; gap: 8px; }
    #inicio button { flex: 1; font: inherit; font-size: clamp(10px, 1.5vw, 12px); font-weight: 800; letter-spacing: .08em; text-transform: uppercase; padding: 11px 6px; cursor: pointer;
      color: #fff; background: #1b1b1d; border: 2px solid #1b1b1d; border-radius: 0; }
    #inicio button.ghost { color: #1b1b1d; background: transparent; }
    #inicio button[disabled] { opacity: .5; }
    #inicio .link { margin-top: 8px; width: 100%; padding: 6px; font-size: 11px; color: #7d8883; background: none; border: 0; text-decoration: underline; }
    #inicio .mute { margin: 8px 0 0; font-size: 11px; color: #7d8883; }
  `;

  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  const el = (html) => {
    const d = document.createElement("div");
    d.innerHTML = html.trim();
    return d.firstChild;
  };

  const bar = el('<div id="inicio-bar" class="hidden"></div>');
  const panel = el('<div id="inicio" class="hidden" role="dialog" aria-modal="true"><div class="box"></div></div>');
  const caja = panel.firstChild;
  // La barra de arriba va dentro de #wrap (gira con el juego en el celular).
  // El formulario NO: va fijo sobre toda la pantalla, así se escribe derecho (vertical) en el celular.
  const wrap = document.getElementById("wrap");
  if (wrap) wrap.appendChild(bar);
  panel.classList.add("fijo");
  document.body.appendChild(panel);

  const $ = (id) => document.getElementById(id);
  let usuario = ""; // el que se está escribiendo
  let alTerminar = null;

  function vista(titulo, html) {
    caja.innerHTML = '<div class="head">' + titulo + '</div><div class="body">' + html + "</div>";
  }
  function ocupado(on) {
    caja.querySelectorAll("button").forEach((b) => (b.disabled = on));
  }
  const err = (m) => {
    const e = $("i-err");
    if (e) e.textContent = m || "";
  };
  function enter(id, fn) {
    const i = $(id);
    if (i) i.addEventListener("keydown", (e) => e.key === "Enter" && fn());
  }
  function campoClave(id, placeholder) {
    return (
      '<div class="campo"><input id="' + id + '" type="password" maxlength="40" placeholder="' + placeholder +
      '" autocomplete="off" aria-label="Contraseña" /><button class="ver" id="i-ver" type="button">Ver</button></div>'
    );
  }
  function activarVer() {
    const v = $("i-ver");
    if (!v) return;
    v.onclick = () => {
      const i = v.previousElementSibling;
      i.type = i.type === "password" ? "text" : "password";
      v.textContent = i.type === "password" ? "Ver" : "Ocultar";
    };
  }

  function terminar() {
    panel.classList.add("hidden");
    pintarBarra();
    if (alTerminar) alTerminar();
  }
  const jugarInvitado = () => {
    if (!FSCuenta.usuario()) FSCuenta.invitado();
    terminar();
  };

  /* ---- pantallas ---- */
  function pantallaUsuario(primera) {
    const logueado = !!FSCuenta.usuario();
    vista(
      "Antes de entrar al centro",
      '<p>' + (primera ? "Escribe tu usuario para jugar." : "Escribe tu usuario para guardar tu progreso.") + "</p>" +
        '<input id="i-usr" maxlength="20" placeholder="tu usuario" autocapitalize="none" autocorrect="off" spellcheck="false" aria-label="Tu usuario" />' +
        '<div class="err" id="i-err" role="alert"></div>' +
        '<div class="btns"><button id="i-seguir" type="button">Continuar</button></div>' +
        '<button class="link" id="i-inv" type="button">' + (FSCuenta.esInvitado() && !primera ? "Cancelar" : "Jugar de invitado") + "</button>"
    );
    const seguir = async () => {
      const t = $("i-usr").value;
      if (!t.trim()) return err("Escribe tu usuario.");
      ocupado(true);
      try {
        usuario = FSAlbum.handle(t);
        const existe = await FSCuenta.existe(t);
        existe ? pantallaClave() : pantallaNoExiste();
      } catch (e) {
        pantallaUsuario(primera);
        err(e.message);
      }
    };
    $("i-seguir").onclick = seguir;
    $("i-inv").onclick = jugarInvitado;
    enter("i-usr", seguir);
    setTimeout(() => $("i-usr") && $("i-usr").focus(), 50);
    void logueado;
  }

  function pantallaClave() {
    vista(
      "Hola, @" + usuario,
      "<p>Escribe tu contraseña.</p>" + campoClave("i-clave", "contraseña") +
        '<div class="err" id="i-err" role="alert"></div>' +
        '<div class="btns"><button id="i-entrar" type="button">Entrar</button></div>' +
        '<button class="link" id="i-otro" type="button">No soy @' + usuario + "</button>"
    );
    activarVer();
    const entrar = async () => {
      if (!$("i-clave").value) return err("Escribe tu contraseña.");
      ocupado(true);
      try {
        await FSCuenta.entrar(usuario, $("i-clave").value);
        terminar();
      } catch (e) {
        const v = $("i-clave").value;
        pantallaClave();
        $("i-clave").value = v;
        err(e.message);
      }
    };
    $("i-entrar").onclick = entrar;
    $("i-otro").onclick = () => pantallaUsuario(false);
    enter("i-clave", entrar);
    setTimeout(() => $("i-clave").focus(), 50);
  }

  function pantallaNoExiste() {
    vista(
      "@" + usuario + " no existe",
      "<p>Ese usuario todavía no existe. ¿Quieres crearlo?</p>" +
        '<div class="btns"><button id="i-crear" type="button">Crear usuario</button>' +
        '<button id="i-inv2" type="button" class="ghost">Jugar de invitado</button></div>' +
        '<button class="link" id="i-otro" type="button">Probar con otro usuario</button>'
    );
    $("i-crear").onclick = pantallaCrear;
    $("i-inv2").onclick = jugarInvitado;
    $("i-otro").onclick = () => pantallaUsuario(false);
  }

  function pantallaCrear() {
    vista(
      "Crear @" + usuario,
      '<p>Tu nombre (saldrá en tu carta):</p>' +
        '<input id="i-nombre" maxlength="21" autocomplete="name" placeholder="tu nombre" aria-label="Tu nombre" />' +
        '<p style="margin-top:8px">Elige una contraseña (mínimo 6 caracteres):</p>' + campoClave("i-clave", "contraseña") +
        '<div class="err" id="i-err" role="alert"></div>' +
        '<div class="btns"><button id="i-listo" type="button">Crear y entrar</button></div>' +
        '<p class="mute">Anótala: no hay forma de recuperarla.</p>' +
        '<button class="link" id="i-atras" type="button">Atrás</button>'
    );
    activarVer();
    const crear = async () => {
      const nombre = $("i-nombre").value;
      if (!nombre.trim()) return err("Escribe tu nombre.");
      ocupado(true);
      try {
        await FSCuenta.crear(usuario, $("i-clave").value, nombre);
        terminar();
      } catch (e) {
        const v = $("i-clave").value;
        pantallaCrear();
        $("i-nombre").value = nombre;
        $("i-clave").value = v;
        err(e.message);
      }
    };
    $("i-listo").onclick = crear;
    $("i-atras").onclick = pantallaNoExiste;
    enter("i-clave", crear);
    enter("i-nombre", () => $("i-clave").focus());
    setTimeout(() => $("i-nombre").focus(), 50);
  }

  function abrir(primera, cb) {
    alTerminar = cb || null;
    pantallaUsuario(!!primera);
    panel.classList.remove("hidden");
  }

  /* ---- barra de arriba: solo en la entrada, mientras se elige personaje ---- */
  function pintarBarra() {
    const u = FSCuenta.usuario();
    if (u) {
      bar.innerHTML =
        '<span class="quien">Hola, @' + u + '</span><a class="chip" href="album.html">Mi álbum</a><button class="chip" id="inicio-salir" type="button">Salir</button>';
      bar.querySelector("#inicio-salir").onclick = async () => {
        await FSCuenta.salir();
        pintarBarra();
        abrir(true);
      };
    } else {
      bar.innerHTML =
        '<button class="chip oro" id="inicio-reg" type="button">Inicia sesión para guardar tu progreso</button><a class="chip" href="album.html">Mi álbum</a>';
      bar.querySelector("#inicio-reg").onclick = () => abrir(false);
    }
  }
  const enLaEntrada = () =>
    typeof state !== "undefined" && state.scene === "exterior" && state.phase === "choose";

  // Pantalla final: en vez de "Ca7riel y Paco Amoroso completaron…" dice quién ganó
  const win = document.getElementById("win");
  function textoFinal() {
    const p = win && win.querySelector("p");
    if (!p) return;
    const u = FSCuenta.usuario();
    p.textContent = u ? "¡Felicidades, @" + u + "! Completaste todas las terapias." : "¡Felicidades! Completaste todas las terapias.";
  }
  if (win && window.MutationObserver) {
    new MutationObserver(() => {
      if (!win.classList.contains("hidden")) textoFinal();
    }).observe(win, { attributes: true, attributeFilter: ["class"] });
  }

  window.FSInicio = { abrir: (cb) => abrir(false, cb) };

  FSCuenta.listo.then(() => {
    pintarBarra();
    setInterval(() => {
      bar.classList.toggle("hidden", !(wrap && enLaEntrada() && panel.classList.contains("hidden")));
    }, 200);
    // Al abrir el juego: si no hay sesión ni se eligió invitado, se pregunta
    if (wrap && !FSCuenta.usuario() && !FSCuenta.esInvitado()) abrir(true);
  });
})();
