"use strict";
/* =========================================================
   EVENTO TOP OF THE HILLS · página independiente (otro mundo)
   Se abre desde toth/index.html. No usa game.js.
   Por ahora es SOLO LA VISUAL (nada se juega todavía).
   Pruebas por URL:  ?p=paco  ?vd=300&va=0.6&vf=1 (distancia, alcohol, congelar)
   ========================================================= */
(function () {
  const W = 320,
    H = 180;
  const { BASE_PAL, buildSprite, FEETS, CHARACTERS, BACK, CA_ROWS, PACO_ROWS } = FSPersonajes.gaming;
  const { FONT, DIG, HEART, GIRL, COP, PHOTO, BOTTLES, BOTTLE_KEYS } = FSElementos;
  const query = new URLSearchParams(location.search);
  const pad = (n) => String(n).padStart(2, "0");



  const GAMES = [
    { id: "vegas", icon: "🎰", name: "Vegas Run", desc: "Corre por el casino, toma todo y esquiva a todos", ready: true },
    { id: "quema", icon: "🔥", name: "Quema Total", desc: "Quema gorros, corazones y un Grammy", ready: true },
    { id: "avion", icon: "✈️", name: "Salta en el Avión", desc: "Salta cuando la azafata no mira (solo Ca7riel)", ready: true, char: "ca7riel" },
    { id: "dj", icon: "🎤", name: "Me caí en la mitad de la coreo", desc: "Canta en el escenario sin caerte (solo Paco)", ready: true, char: "paco" },
  ];


  const css = document.createElement("style");
  css.textContent = `
  .evt-hub { position: absolute; left: 50%; transform: translateX(-50%); width: min(90%, 760px); top: 53%; z-index: 5; padding: 8px 10px; display: grid; grid-template-columns: 1fr 1fr; gap: 8px 10px;
    background: rgba(18,6,36,.5); border: 3px solid rgba(255,79,163,.28); border-radius: 4px; box-shadow: 0 0 10px rgba(255,79,163,.15); }
  .evt-g { display: grid; grid-template-columns: auto 1fr auto; gap: 8px; align-items: center; width: 100%; text-align: left;
    padding: 12px 10px; color: #fff; background: rgba(42,20,80,.55); border: 2px solid rgba(255,211,77,.3); border-radius: 4px; cursor: pointer;
    font-family: 'VT323', monospace; font-size: clamp(10px, 2.2cqw, 26px); line-height: 1; }
  .evt-g:hover:not(.soon) { background: #4a1f7a; }
  .evt-g.soon { opacity: .55; cursor: default; border-color: #7a6a9a; }
  .evt-g .n { font-family: 'Press Start 2P', monospace; font-size: .74em; display: block; line-height: 1.4; color: #ffd34d; }
  .evt-g .d { display: none; }
  .evt-g .tag { font-family: 'Press Start 2P', monospace; font-size: .5em; color: #ff8ad0; }
  .evt-pick { position: absolute; inset: 0; z-index: 30; display: grid; place-items: center; background: rgba(8,2,20,.72); padding: 10px; }
  .evt-pickp { max-height: 94%; overflow: auto; width: min(94%, 460px); box-sizing: border-box; padding: 14px 16px; color: #fff; background: #170a2b; border: 4px solid #ff4fa3;
    border-radius: 6px; box-shadow: 0 0 24px rgba(255,79,163,.5); font-family: 'VT323', monospace; font-size: clamp(10px, 2cqw, 24px); text-align: center; }
  .evt-pickp h2 { font-family: 'Press Start 2P', monospace; font-size: .62em; margin: 0 0 12px; color: #ffd34d; font-weight: normal; line-height: 1.5; }
  .evt-pickrow { display: flex; gap: 12px; justify-content: center; }
  .evt-pickb { display: grid; justify-items: center; gap: 6px; padding: 10px 14px; color: #fff; cursor: pointer; font: inherit;
    background: rgba(42,20,80,.55); border: 2px solid rgba(255,211,77,.3); border-radius: 4px; }
  .evt-pickb:hover { background: #4a1f7a; }
  .evt-pickb canvas { width: 72px; height: 108px; image-rendering: pixelated; }
  .evt-pickc { margin-top: 12px; font: inherit; color: #fff; cursor: pointer; padding: 2px 10px; background: rgba(18,6,36,.82); border: 2px solid #ffd34d; border-radius: 4px; }
  .evt-back { position: absolute; right: 2%; top: 3%; z-index: 6; padding: 2px 10px; color: #fff; cursor: pointer;
    font-family: 'VT323', monospace; font-size: clamp(8px, 1.8cqw, 22px); background: rgba(18,6,36,.75);
    border: 2px solid #ff4fa3; border-radius: 4px; }
  .evt-back:hover { background: rgba(18,6,36,.95); }
  .evt-note { position: absolute; left: 50%; bottom: 3%; transform: translateX(-50%); z-index: 5; color: #ffd9f0;
    font-family: 'VT323', monospace; font-size: clamp(7px, 1.4cqw, 18px); background: rgba(18,6,36,.55); padding: 1px 8px; border-radius: 3px; white-space: nowrap; }
  .evt-prog { grid-column: 1 / -1; font-family: 'Press Start 2P', monospace; font-size: .5em; color: #ff8ad0; text-align: center; padding: 2px 0 4px; font-size: clamp(6px, 1cqw, 12px); }
  .evt-g.done { border-color: #9dff6a; }
  .evt-g.done .tag { color: #9dff6a; }
  .evt-intro { text-align: left; }
  .evt-intro h2 { text-align: center; }
  .evt-intro ul { margin: 0 0 10px; padding-left: 20px; line-height: 1.15; }
  .evt-intro li { margin-bottom: 4px; }
  .evt-intro .ctl { color: #5be3ff; margin: 6px 0 12px; line-height: 1.15; }
  .evt-go { display: block; margin: 0 auto; padding: 6px 18px; color: #fff; cursor: pointer; background: #ff4fa3; border: 2px solid #ffd34d; border-radius: 4px;
    font-family: 'Press Start 2P', monospace; font-size: .6em; }
  .evt-go:hover { background: #ff6fb6; }
  .evt-intro .k { text-align: center; color: #ffd9f0; font-size: .8em; margin-top: 6px; }
  .evt-final { position: absolute; left: 4%; right: 4%; bottom: 3%; z-index: 6; padding: 8px 12px; text-align: center; color: #fff;
    background: rgba(18,6,36,.9); border: 3px solid #ff4fa3; border-radius: 4px; box-shadow: 0 0 18px rgba(255,79,163,.55);
    font-family: 'VT323', monospace; font-size: clamp(9px, 1.9cqw, 24px); }
  .evt-final h2 { font-family: 'Press Start 2P', monospace; font-size: .62em; margin: 0 0 6px; color: #ffd34d; font-weight: normal; line-height: 1.5; }
  .evt-final p { margin: 0 0 4px; color: #ffd9f0; }
  .evt-final .big { font-family: 'Press Start 2P', monospace; font-size: .6em; color: #9dff6a; margin: 4px 0; }
  .evt-final .row { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; margin-top: 8px; }
  .evt-fb { padding: 4px 12px; color: #fff; cursor: pointer; background: rgba(42,20,80,.55); border: 2px solid rgba(255,211,77,.3); border-radius: 4px; font: inherit; }
  .evt-fb.pink { background: #ff4fa3; }
  .evt-fb:hover:not(:disabled) { filter: brightness(1.2); }
  .evt-fb:disabled { opacity: .6; cursor: default; }
  @container (max-width: 560px) { .evt-g { font-size: 12px; padding: 9px 8px; gap: 6px; } .evt-g .tag { display: none; } .evt-pickb canvas { width: 48px; height: 72px; } .evt-hub { padding: 7px 8px; gap: 6px 8px; } .evt-intro ul { margin-bottom: 6px; } }
  `;
  document.head.appendChild(css);





  /* ---------- Herramientas de dibujo sobre un lienzo ---------- */
  function tools(c, FONT) {
    const fr = (x, y, w, h, col) => {
      c.fillStyle = col;
      c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };
    const glyph = (rows, x, y, col, s) => {
      c.fillStyle = col;
      rows.forEach((row, r) => {
        for (let i = 0; i < row.length; i++) if (row[i] === "#") c.fillRect(Math.round(x + i * s), Math.round(y + r * s), s, s);
      });
    };
    const text = (str, x, y, col, s = 1) => {
      let cx = x;
      for (const ch of String(str).toUpperCase()) {
        const g = FONT[ch] || DIG[ch];
        if (g) glyph(g, cx, y, col, s);
        cx += 4 * s;
      }
    };
    const tw = (str, s = 1) => String(str).length * 4 * s;
    const disc = (cx, cy, r, col) => {
      c.fillStyle = col;
      for (let y = -r; y <= r; y++) {
        const hw = Math.floor(Math.sqrt(r * r - y * y));
        c.fillRect(Math.round(cx - hw), Math.round(cy + y), hw * 2 + 1, 1);
      }
    };
    return { c, fr, glyph, text, tw, disc };
  }
  const mixHex = (a, b, t) => {
    const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const A = p(a),
      B = p(b);
    return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("");
  };
  const rnd = (i, s) => Math.abs(Math.sin(i * 127.1 + s * 311.7) * 43758.5453) % 1;

  /* =========================================================
     JUEGO (hub del evento + demo visual de Vegas Run)
     ========================================================= */
  function start(api) {
    const { canvas, ctx, W, H } = api;
    const { FONT, buildSprite, BASE_PAL } = api.helpers;
    const M = tools(ctx, FONT); // pantalla
    const buf = document.createElement("canvas"); // lienzo aparte (aquí se arma la escena)
    buf.width = W;
    buf.height = H;
    const bctx = buf.getContext("2d");
    bctx.imageSmoothingEnabled = false;
    const B = tools(bctx, FONT);
    const blurOK = "filter" in CanvasRenderingContext2D.prototype;

    /* ----- sprites ----- */
    const build = (rows, pal, feet) =>
      (feet ? FEETS : [null]).map((f) => buildSprite(f ? rows.concat([f]) : rows, { ...BASE_PAL, ...pal }, false));
    // personaje del juego en curso (se elige al tocar un juego que no tiene jugador fijo)
    let who = api.character && api.character.id === "paco" ? "paco" : "ca7riel";
    let runner = build(BACK[who], api.character.pal, true);
    function setWho(id) {
      const d = CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
      who = d.id;
      runner = build(BACK[who], d.start.pal, true);
    }
    const girls = [
      { H: "#f0d27a", L: "#fff4bf", D: "#ff4fa3", d: "#c9327f", R: "#d9322b", F: "#ffd34d" },
      { H: "#ff7ac8", L: "#ffc2e6", D: "#5be3ff", d: "#2fa6c4", R: "#d9322b", F: "#ff4fa3" },
      { H: "#2a1a22", L: "#5a3a44", D: "#ffd34d", d: "#c99a1f", R: "#c8352b", F: "#2a1a22" },
    ].map((p) => build(GIRL, p, true));
    const cop = build(COP, { K: "#1d2a5c", Y: "#ffd34d", V: "#0e1330", M: "#4a3020", U: "#2f4fa8", u: "#243c80", B: "#14141a", F: "#111114" }, true);
    const photo = build(PHOTO, { H: "#5a3a22", C: "#2a2a30", c: "#4a4a55", L: "#6ab4e0", T: "#3fb59a", P: "#c9b98e", F: "#8a5a3c" }, true);
    const bottles = {};
    BOTTLE_KEYS.forEach((k) => (bottles[k] = build(BOTTLES[k].rows, BOTTLES[k].pal, false)[0]));

    /* ----- estado ----- */
    let f = 0,
      mode = "hub"; // hub | vegas
    const V = { D: 0, A: 0, lane: 0, tl: 0, fade: 0, phase: 0, rt: 0, st: "ready", t: 0, n: 0, lives: 5, inv: 0, jf: 0, jy: 0, hitf: 0 };

    const run = { won: {}, pts: 0 };
    const rkOn = () => !!(window.FS_RANK && FS_RANK.chosen && FS_RANK.chosen() === "ranked" && FS_RANK.player());
    const resolved = (id, won) => (rkOn() ? FS_RANK.resolved(id) : !!won);
    const rt = (id, w) => (resolved(id, w) ? "TOCA PARA CONTINUAR" : "TOCA PARA REINTENTAR");
    function resultBox(won, sub, ln, pl, hint, top) {
      const c = M.c;
      const title = won ? "GANASTE" : "PERDISTE";
      const wd = Math.min(W - 24, Math.max(M.tw(title, 2), M.tw(sub, 1), M.tw(ln, 1), M.tw(pl, 1)) + 20);
      const x0 = Math.round((W - wd) / 2),
        y0 = top ? 34 : 130;
      const cx2 = (t, sc) => Math.round((W - M.tw(t, sc)) / 2);
      c.fillStyle = "rgba(10,4,24,.84)";
      c.fillRect(x0, y0, wd, 36);
      c.fillStyle = won ? "#ffd34d" : "#ff4a4a";
      c.fillRect(x0, y0, wd, 1);
      M.text(title, cx2(title, 2) + 1, y0 + 3, won ? "#7a1020" : "#3a0a10", 2);
      M.text(title, cx2(title, 2), y0 + 2, won ? "#ffd34d" : "#ff4a4a", 2);
      M.text(sub, cx2(sub, 1), y0 + 14, "#ffffff", 1);
      M.text(ln, cx2(ln, 1), y0 + 21, "#ffd9f0", 1);
      M.text(pl, cx2(pl, 1), y0 + 28, "#9dff6a", 1);
      if (hint) {
        const hw = M.tw(hint, 1) + 10;
        c.fillStyle = "rgba(10,4,24,.84)";
        const hy = top ? y0 + 37 : y0 - 9;
        c.fillRect(Math.round((W - hw) / 2), hy, hw, 8);
        M.text(hint, cx2(hint, 1), hy + 1, "#ffe45c", 1);
      }
    }
    let introWait = false;
    const introSeen = {};

    /* ----- elementos HTML ----- */
    const parent = canvas.parentElement;
    const hub = document.createElement("div");
    hub.className = "evt-hub";
    function pickChar(g, next) {
      if (g.char) {
        setWho(g.char);
        return next();
      }
      const m = document.createElement("div");
      m.className = "evt-pick";
      const pn = document.createElement("div");
      pn.className = "evt-pickp";
      pn.innerHTML = `<h2>¿CON QUIÉN JUEGAS?</h2><div class="evt-pickrow"></div><button type="button" class="evt-pickc">CANCELAR</button>`;
      const row = pn.querySelector(".evt-pickrow");
      [["ca7riel", "CA7RIEL", caImg[0]], ["paco", "PACO", pacoImg]].forEach(([id, name, img]) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "evt-pickb";
        const cv = document.createElement("canvas");
        cv.width = 12 * 6;
        cv.height = 18 * 6;
        const c2 = cv.getContext("2d");
        c2.imageSmoothingEnabled = false;
        c2.drawImage(img, 0, 0, cv.width, cv.height);
        b.append(cv, document.createTextNode(name));
        b.addEventListener("click", () => {
          m.remove();
          setWho(id);
          next();
        });
        row.appendChild(b);
      });
      pn.querySelector(".evt-pickc").addEventListener("click", () => m.remove());
      m.addEventListener("click", (e) => e.target === m && m.remove());
      m.appendChild(pn);
      parent.appendChild(m);
    }
    const prog = document.createElement("div");
    prog.className = "evt-prog";
    hub.appendChild(prog);
    const hubBtns = {};
    GAMES.forEach((g) => {
      const b = document.createElement("button");
      hubBtns[g.id] = b;
      b.type = "button";
      b.className = "evt-g" + (g.ready ? "" : " soon");
      b.innerHTML =
        `<span>${g.icon}</span><span><span class="n">${g.name.toUpperCase()}</span><span class="d">${g.desc}</span></span>` +
        `<span class="tag">JUGAR</span>`;
      if (g.ready)
        b.addEventListener("click", () => {
          // 5) los juegos sin jugador fijo preguntan con quién juegas; luego 6) se juega
          pickChar(g, () => {
            if (window.FS_RANK) FS_RANK.play(g.id, () => setMode(g.id));
            else setMode(g.id);
          });
        });
      hub.appendChild(b);
    });
    const back = document.createElement("button");
    back.type = "button";
    back.className = "evt-back";
    back.textContent = "◀ Menú del evento";
    const gameRef = () => ({ vegas: V, quema: Q, avion: Z, dj: Dj })[mode];
    back.addEventListener("click", () => {
      const g = gameRef();
      const live = window.FS_RANK && FS_RANK.mode() === "ranked" && g && g.st !== "over";
      if (!live) return setMode("hub");
      const m = document.createElement("div");
      m.className = "evt-pick";
      const pn = document.createElement("div");
      pn.className = "evt-pickp";
      pn.innerHTML = `<h2>¿SALIR AL MENÚ?</h2><div>Estás en clasificatoria. Si sales ahora, pierdes este intento.</div><div class="evt-pickrow" style="margin-top:12px"><button type="button" class="evt-pickc stay">SEGUIR JUGANDO</button><button type="button" class="evt-pickc leave">SALIR</button></div>`;
      m.appendChild(pn);
      parent.appendChild(m);
      introWait = true;
      const close = () => {
        m.remove();
        introWait = false;
      };
      pn.querySelector(".stay").addEventListener("click", close);
      pn.querySelector(".leave").addEventListener("click", () => {
        m.remove();
        setMode("hub");
      });
    });
    const exitLink = document.querySelector(".evt-exit");
    if (exitLink)
      exitLink.addEventListener("click", (ev) => {
        if (!(window.FS_RANK && FS_RANK.active && FS_RANK.active())) return;
        ev.preventDefault();
        const pts = FS_RANK.points();
        const m = document.createElement("div");
        m.className = "evt-pick";
        const pn = document.createElement("div");
        pn.className = "evt-pickp";
        pn.innerHTML = `<h2>¿SALIR DEL EVENTO?</h2><div>Estás en una partida clasificatoria. Si sales, pierdes el resto de esta partida y se te suman solo los puntos que llevas: <b>${pts}</b>.</div><div class="evt-pickrow" style="margin-top:12px"><button type="button" class="evt-pickc stay">SEGUIR JUGANDO</button><button type="button" class="evt-pickc leave">SALIR</button></div>`;
        m.appendChild(pn);
        parent.appendChild(m);
        pn.querySelector(".stay").addEventListener("click", () => m.remove());
        pn.querySelector(".leave").addEventListener("click", async (e) => {
          e.target.disabled = true;
          await FS_RANK.leave();
          location.href = exitLink.href;
        });
      });
    const note = document.createElement("div");
    note.className = "evt-note";
    note.textContent = "DEMO VISUAL · aún no se juega";
    parent.append(hub, back, note);

    const final = document.createElement("div");
    final.className = "evt-final";
    final.style.display = "none";
    final.innerHTML =
      '<h2>¡COMPLETASTE TOP OF THE HILLS!</h2><p class="f-sub"></p><div class="big f-pts"></div><p class="f-info"></p>' +
      '<div class="row"><button type="button" class="evt-fb pink f-card">RECIBIR MI CARTA</button>' +
      '<button type="button" class="evt-fb f-rank">VER RANKING</button>' +
      '<button type="button" class="evt-fb f-again">JUGAR DE NUEVO</button></div>';
    parent.appendChild(final);
    const isRanked = rkOn;
    function paintFinal() {
      const rk = isRanked();
      final.querySelector(".f-sub").textContent = rk ? "Modo clasificatoria" : "Modo normal";
      final.querySelector(".f-pts").textContent = rk ? "PUNTAJE TOTAL: " + FS_RANK.points() + " PUNTOS" : "";
      final.querySelector(".f-info").textContent = rk
        ? "Tu carta tiene más posibilidades de salir shiny, holográfica o animada."
        : "Ganaste los 4 juegos. ¡Recibe tu carta!";
      if (rk) final.querySelector(".f-sub").textContent = "Partida clasificatoria terminada";
      final.querySelector(".f-rank").style.display = rk ? "" : "none";
    }
    let cardTaken = false;
    const cardBtn = final.querySelector(".f-card");
    cardBtn.addEventListener("click", () => {
      window.FS_CARD_LUCK = isRanked() ? 0.6 : 0;
      window.FS_CARD_REUSE = cardTaken;
      cardTaken = true;
      cardBtn.textContent = "VER MI CARTA";
      const b = document.getElementById("btn-card");
      if (b) b.click();
    });
    final.querySelector(".f-rank").addEventListener("click", () => window.FS_RANK && FS_RANK.openRanking());
    function resetRun() {
      run.won = {};
      run.pts = 0;
      if (window.FS_RANK && FS_RANK.clear) FS_RANK.clear();
      cardTaken = false;
      cardBtn.textContent = "RECIBIR MI CARTA";
      setMode("hub");
    }
    final.querySelector(".f-again").addEventListener("click", resetRun);
    const againBtnEl = document.getElementById("btn-again");
    if (againBtnEl) againBtnEl.addEventListener("click", resetRun);
    function paintHub() {
      const rk = rkOn();
      const gs = rk ? FS_RANK.games() : null;
      const isDone = (g) => (rk ? FS_RANK.resolved(g.id) : !!run.won[g.id]);
      const n = GAMES.filter(isDone).length;
      prog.textContent = (rk ? "PARTIDA CLASIFICATORIA · " : "") + "COMPLETADOS " + n + "/" + GAMES.length;
      GAMES.forEach((g) => {
        const done = isDone(g);
        hubBtns[g.id].classList.toggle("done", done);
        const st = gs && gs[g.id];
        hubBtns[g.id].querySelector(".tag").textContent = !done ? (st && st.tries ? "JUGAR " + st.tries + "/3" : "JUGAR") : st && !st.won ? "✗ 0 PTS" : st ? "✓ +" + st.pts : "✓ GANADO";
      });
    }
    function afterWin() {
      const all = rkOn() ? GAMES.every((g) => FS_RANK.resolved(g.id)) : GAMES.every((g) => run.won[g.id]);
      setMode(all ? "final" : "hub");
    }
    const NOM = () => (who === "paco" ? "Paco" : "Ca7riel");
    const INTROS = {
      vegas: {
        icon: "🎰",
        name: "VEGAS RUN",
        lines: () => [
          "Emborracha a " + NOM() + " bebiendo todo el alcohol de las Vegas.",
          "Esquiva a las personas y salta los obstáculos.",
          "Cada choque te quita 1 de tus 5 vidas.",
          "Llena la barra de alcohol para ganar.",
        ],
        ctl: "CELULAR: desliza a los lados para cambiar de carril y toca para saltar.\nPC: flechas ← → para moverte, espacio o ↑ para saltar.",
      },
      quema: {
        icon: "🔥",
        name: "QUEMA TOTAL",
        lines: () => [
          "Ayuda a " + NOM() + " a quemar los gorritos y corazones del Tiny Desk correctos.",
          "Quema los verdaderos y suelta los falsos antes de que lleguen al fuego.",
          "Con 5 errores pierdes.",
          "Llena la barra de quema. Si quemas el Grammy correcto obtienes puntos extras.",
        ],
        ctl: "CELULAR: toca la mitad izquierda para SOLTAR y la derecha para QUEMAR.\nPC: ← o A para soltar, → o D para quemar.",
      },
      avion: {
        icon: "✈️",
        name: "SALTA EN EL AVIÓN",
        lines: () => [
          "Haz que Ca7riel salte cuando la azafata no esté mirando.",
          "Si te ve en el aire, pierdes 1 vida de 3.",
          "Para ganar haz 10 saltos antes de que se acabe el tiempo, o te atraparán.",
        ],
        ctl: "CELULAR: toca la pantalla para saltar.\nPC: espacio o ↑ para saltar.",
      },
      dj: {
        icon: "🎤",
        name: "ME CAÍ EN LA MITAD DE LA COREO",
        lines: () => [
          "Haz que Paco cante toda la canción sin caerse.",
          "Las manos del público, el bass y los flashes hacen que pierdas el equilibrio.",
          "Mantén apretado el lado hacia donde quieres inclinarte para recuperar el equilibrio. Si la barra llega al extremo, te caes.",
        ],
        ctl: "CELULAR: mantén apretada la mitad izquierda o derecha.\nPC: mantén ← → (o A D).",
      },
    };
    let introEl = null,
      introKey = null;
    function closeIntro() {
      if (introEl) introEl.remove();
      introEl = null;
      if (introKey) window.removeEventListener("keydown", introKey, true);
      introKey = null;
      introWait = false;
    }
    function showIntro(m) {
      const d = INTROS[m];
      if (!d) return;
      introWait = true;
      const el = document.createElement("div");
      el.className = "evt-pick";
      const pn = document.createElement("div");
      pn.className = "evt-pickp evt-intro";
      pn.innerHTML =
        "<h2>" + d.icon + " " + d.name + "</h2><ul>" + d.lines().map((l) => "<li>" + l + "</li>").join("") + "</ul><div class=\"ctl\">" +
        d.ctl.split("\n").join("<br>") + "</div>";
      const go = document.createElement("button");
      go.type = "button";
      go.className = "evt-go";
      go.textContent = "¡ENTENDIDO!";
      const k = document.createElement("div");
      k.className = "k";
      k.textContent = "Presiona ENTER o toca el botón para empezar";
      pn.append(go, k);
      el.appendChild(pn);
      parent.appendChild(el);
      introEl = el;
      const done = () => {
        introSeen[m] = true;
        closeIntro();
      };
      go.addEventListener("click", done);
      introKey = (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          e.stopPropagation();
          done();
        }
      };
      window.addEventListener("keydown", introKey, true);
    }

    let gStart = 0;
    const rankDone = (res) => new Promise((ok) => setTimeout(ok, Math.max(0, 16500 - (performance.now() - gStart)))).then(() => FS_RANK.finish(res));
    const MUSICA = { vegas: "vegas.wav", quema: "quema.wav", avion: "avion.wav", dj: "betos.wav", hub: "toth.wav", final: "toth.wav" };
    const CARPETAS = ["musica/", "sounds/", "sound/", "../sounds/", "../sound/", "../musica/"];
    let musEl = null, musKey = null, musWait = false, musDir = null;
    function musicaCargar(src, i) {
      const el = new Audio((musDir !== null ? musDir : CARPETAS[i]) + src);
      el.loop = true;
      el.volume = 0.6;
      el.addEventListener("error", () => {
        if (musEl !== el || musDir !== null) return;
        if (i + 1 < CARPETAS.length) musicaCargar(src, i + 1);
      });
      el.addEventListener("canplay", () => { if (musDir === null) musDir = CARPETAS[i]; });
      musEl = el;
      el.play().catch((e) => { if (e && e.name === "NotAllowedError") musWait = true; });
    }
    function musica(m) {
      const src = MUSICA[m] || null;
      if (musKey === src) return;
      if (musEl) { musEl.pause(); musEl = null; }
      musKey = null; musWait = false;
      if (!src) return;
      musKey = src;
      musicaCargar(src, 0);
    }
    const musRetry = () => {
      if (musWait && musEl && !document.hidden) { musWait = false; musEl.play().catch(() => { musWait = true; }); }
    };
    document.addEventListener("pointerdown", musRetry, true);
    document.addEventListener("keydown", musRetry, true);
    document.addEventListener("visibilitychange", () => {
      if (!musEl) return;
      if (document.hidden) musEl.pause();
      else musEl.play().catch(() => { musWait = true; });
    });
    function setMode(m) {
      musica(m);
      closeIntro();
      mode = m;
      gStart = performance.now();
      const isGame = m === "vegas" || m === "quema" || m === "avion" || m === "dj";
      hub.style.display = m === "hub" ? "" : "none";
      final.style.display = m === "final" ? "" : "none";
      if (window.FS_RANK) FS_RANK.setHub(m === "hub");
      back.style.display = isGame ? "" : "none";
      const ex = document.querySelector(".evt-exit");
      if (ex) ex.style.display = isGame ? "none" : "";
      note.style.display = isGame ? "" : "none";
      note.textContent = window.FS_RANK && FS_RANK.mode() === "ranked" ? "CLASIFICATORIA" : "NORMAL";
      if (m === "hub") paintHub();
      if (m === "final") paintFinal();
      if (m === "dj") resetDj();
      if (m === "avion") resetAvion();
      if (m === "quema") resetQuema();
      if (m === "vegas") {
        resetVegas();
        V.D = +(query.get("vd") || 0);
      }
      if (isGame && !introSeen[m]) showIntro(m);
    }
    setMode("hub");
    if (window.FS_RANK) FS_RANK.enter(); // 1) registro o invitado  2) modo

    /* =====================  HUB: la cima  ===================== */
    function drawHub() {
      const HZ = 112;
      // fondo: noche en la helipista, con el skyline de Las Vegas y un helicóptero (sin gente)
      const HG = 98; // donde empieza la pista
      const night = ["#02030a", "#04061a", "#070b28", "#0b1236", "#141a48", "#241f50", "#3a2a52"];
      const bh = Math.ceil(HG / night.length);
      night.forEach((c, k) => B.fr(0, k * bh, W, bh + 1, c));
      for (let k = 0; k < 34; k++) {
        const sx = Math.floor(rnd(k, 1) * W),
          sy = Math.floor(rnd(k, 2) * 56);
        if ((f + k * 17) % 90 < 70) B.fr(sx, sy, 1, 1, k % 6 === 0 ? "#ffffff" : "#8a94c8");
      }
      // rayo de luz que sube al cielo (como el de la pirámide)
      const bx = 22 + Math.sin(f / 240) * 3;
      for (let y = 0; y < HG; y++) {
        bctx.globalAlpha = 0.16 * (1 - y / HG) + 0.04;
        B.fr(Math.round(bx - 2 - y * 0.02), y, 5, 1, "#bfe6ff");
      }
      bctx.globalAlpha = 1;
      // edificios con ventanas
      const tower = (x, w, top, col, edge, seed, win) => {
        B.fr(x, top, w, HG - top, col);
        B.fr(x, top, 1, HG - top, edge);
        for (let yy = top + 3; yy < HG - 2; yy += 4)
          for (let xx = x + 2; xx < x + w - 1; xx += 3) {
            const r = rnd(xx * 7 + yy, seed);
            if (r > 0.45) B.fr(xx, yy, 1, 2, r > 0.93 && (f >> 5) % 2 ? "#ffffff" : win);
          }
      };
      // fondo lejano
      tower(0, 14, 88, "#0d1030", "#1a2050", 11, "#d8a84a");
      tower(70, 12, 90, "#0f1234", "#1c2252", 12, "#d8a84a");
      tower(84, 10, 80, "#0b0e2c", "#1a2050", 13, "#e8c070");
      tower(196, 14, 84, "#0d1030", "#1a2050", 14, "#d8a84a");
      tower(292, 16, 78, "#0b0e2c", "#1a2050", 15, "#e8c070");
      tower(306, 14, 90, "#0f1234", "#1c2252", 16, "#d8a84a");
      // torre alta con pod (tipo Stratosphere)
      B.fr(14, 50, 4, HG - 50, "#262c5a");
      B.fr(14, 50, 1, HG - 50, "#4a5490");
      B.fr(9, 56, 14, 4, "#2e3568");
      B.fr(9, 56, 14, 1, "#6a74b8");
      B.fr(15, 40, 2, 10, "#262c5a");
      if (f % 70 < 40) B.fr(15, 38, 2, 2, "#ff3a3a");
      // ciudad en miniatura con punta escalonada (tipo Nueva York)
      tower(28, 12, 74, "#10133a", "#232a60", 21, "#f0c060");
      tower(40, 10, 62, "#12163f", "#2a3270", 22, "#f0c060");
      B.fr(43, 54, 4, 8, "#12163f");
      B.fr(44, 46, 2, 8, "#12163f");
      tower(50, 14, 80, "#0f1236", "#1f265a", 23, "#e8b858");
      tower(62, 8, 86, "#0f1236", "#1f265a", 24, "#e8b858");
      // torre verde brillante (tipo hotel verde) y su bloque ancho
      B.fr(222, 46, 30, HG - 46, "#1a8a46");
      B.fr(222, 46, 2, HG - 46, "#7dffa8");
      B.fr(250, 46, 2, HG - 46, "#0f5a2e");
      for (let yy = 50; yy < HG - 2; yy += 5) B.fr(224, yy, 26, 1, "#3fe07e");
      B.fr(222, 44, 30, 2, "#bfffd6");
      B.fr(252, 70, 68, HG - 70, "#136a38");
      B.fr(252, 70, 68, 2, "#5dff9a");
      for (let yy = 76; yy < HG - 2; yy += 5) B.fr(254, yy, 64, 1, "#2fc866");
      bctx.globalAlpha = 0.16;
      B.disc(237, 90, 40, "#3dff7a"); // resplandor verde
      bctx.globalAlpha = 1;
      // bruma de ciudad en el horizonte
      for (let k = 0; k < 6; k++) {
        bctx.globalAlpha = 0.07;
        B.fr(0, HG - 6 - k * 4, W, 4 + k * 2, "#ff9a4a");
      }
      bctx.globalAlpha = 1;
      // pista de la helipista
      for (let y = HG; y < H; y++) {
        const q = (y - HG) / (H - HG);
        B.fr(0, y, W, 1, mixHex("#2e313c", "#14151c", q));
      }
      B.fr(0, HG, W, 1, "#4a4f60");
      for (let k = -6; k < 12; k++) B.fr(k * 40 - 6 + ((f * 0) | 0), HG + 1, 1, H, "#232630"); // juntas del concreto
      for (let y = HG + 8; y < H; y += 12) B.fr(0, y, W, 1, "#252832");
      // círculo pintado de la helipista
      bctx.globalAlpha = 0.5;
      for (let a = 0; a < 64; a++) {
        const an = (a / 64) * Math.PI * 2;
        B.fr(Math.round(150 + Math.cos(an) * 84), Math.round(HG + 7 + Math.sin(an) * 7), 2, 1, "#e8d048");
      }
      bctx.globalAlpha = 1;
      // helicóptero (de lado, mirando a la izquierda)
      bctx.globalAlpha = 0.4;
      for (let k = -4; k <= 4; k++) {
        const hw = Math.round(Math.sqrt(1 - (k / 5) ** 2) * 62);
        B.fr(150 - hw, HG + 8 + k, hw * 2, 1, "#000");
      }
      bctx.globalAlpha = 1;
      bctx.save();
      bctx.translate(0, -3);
      B.fr(168, 78, 66, 6, "#9aa3b0"); // cola
      B.fr(168, 78, 66, 1, "#d8dee8");
      B.fr(168, 83, 66, 1, "#6a7280");
      B.fr(226, 66, 10, 18, "#9aa3b0"); // aleta
      B.fr(226, 66, 10, 1, "#d8dee8");
      B.fr(236, 68, 2, 3, "#ff4fa3");
      B.text("TOP OF THE HILLS", 170, 79, "#3a3f4c", 1);
      B.disc(142, 86, 19, "#aab3c0"); // cuerpo
      B.fr(124, 72, 48, 26, "#aab3c0");
      B.fr(124, 72, 48, 2, "#e0e6ee");
      B.fr(124, 96, 48, 2, "#7a8290");
      B.fr(142, 64, 30, 9, "#8d96a4"); // motor
      B.fr(142, 64, 30, 1, "#c8d0dc");
      B.disc(124, 86, 12, "#aab3c0"); // nariz
      B.fr(108, 76, 28, 16, "#12222a"); // cabina de vidrio
      B.disc(110, 88, 6, "#12222a");
      B.fr(110, 79, 22, 6, "#1f9a54");
      B.fr(112, 85, 18, 4, "#157a40");
      B.fr(110, 77, 22, 1, "#bfe6d0");
      B.fr(137, 74, 1, 22, "#7a8290");
      B.fr(150, 74, 1, 22, "#7a8290");
      B.fr(120, 98, 62, 2, "#2a2e38"); // patines
      B.fr(130, 92, 2, 8, "#3a3f4c");
      B.fr(162, 92, 2, 8, "#3a3f4c");
      B.fr(152, 54, 3, 11, "#2a2e38"); // mástil
      // palas del rotor girando despacio
      const ra = f * 0.1;
      bctx.strokeStyle = "#5a6272";
      bctx.lineWidth = 1.5;
      bctx.beginPath();
      bctx.moveTo(153 + Math.cos(ra) * 66, 55 + Math.sin(ra) * 4);
      bctx.lineTo(153 - Math.cos(ra) * 66, 55 - Math.sin(ra) * 4);
      bctx.moveTo(153 + Math.cos(ra + Math.PI / 2) * 66, 55 + Math.sin(ra + Math.PI / 2) * 4);
      bctx.lineTo(153 - Math.cos(ra + Math.PI / 2) * 66, 55 - Math.sin(ra + Math.PI / 2) * 4);
      bctx.stroke();
      B.fr(150, 53, 7, 3, "#3a3f4c");
      if (f % 80 < 14) B.fr(236, 80, 2, 2, "#ff3a3a"); // luz de la cola
      bctx.globalAlpha = 0.14;
      B.disc(110, 84, 14, "#3dff7a"); // reflejo verde en el vidrio
      bctx.globalAlpha = 1;
      bctx.restore();
      // título neón
      const title = "TOP OF THE HILLS",
        s = 3,
        x0 = Math.round((W - B.tw(title, s)) / 2) + 1,
        y0 = 22;
      B.text(title, x0 + 2, y0 + 2, "#ff4fa3", s);
      B.text(title, x0 - 1, y0 - 1, "#5be3ff", s);
      B.text(title, x0, y0, "#ffffff", s);
    }

    /* =====================  VEGAS  ===================== */
    const HZ = 66, // horizonte
      GY = 170, // pies del corredor
      LW = 56, // ancho de un carril al frente
      Z0 = 60; // qué tan "profunda" es la calle
    const SLOT0 = 200,
      SP = 90; // primera botella y separación
    const BL = [1, 0, 0, 2, 1, 2, 0, 1, 2, 2, 0, 1]; // carril de cada botella (0 izq · 1 centro · 2 der)
    const NEON = ["#ff4fa3", "#5be3ff", "#ffd34d", "#9dff6a"];
    const WORDS = ["CASINO", "HOTEL", "BAR", "VEGAS", "SHOW", "LUCKY", "24H", "WIN"];

    const proj = (zr, lane) => {
      const p = 1 / (1 + Math.max(zr, -8) / Z0);
      return { p, x: 160 + lane * LW * p, y: HZ + (GY - HZ) * p };
    };
    const spr = (img, x, y, s, shadow = true, sy = y) => {
      const w = img.width * s,
        h = img.height * s;
      if (shadow) {
        bctx.globalAlpha = 0.35;
        B.disc(Math.round(x), Math.round(sy), Math.max(2, Math.round(w * 0.35)), "#000");
        bctx.globalAlpha = 1;
      }
      bctx.drawImage(img, Math.round(x - w / 2), Math.round(y - h + s), Math.round(w), Math.round(h));
    };

    /* ---------- Pasillo de casino (todo el rato igual, como la referencia) ---------- */
    const ZL = 230,
      ZT = ZL * 3,
      WX = 2.5,
      CH = 1.1;
    const ZNAME = ["CASINO"];
    const zoneOf = () => 0;
    const shade = (c, p) => mixHex(c, "#000000", Math.min(0.75, Math.max(0, (1 - Math.min(1, p)) * 0.8)));
    const TOWER_WORDS = ["BUFFALO", "LUCKY", "JACKPOT", "777"];

    function interior(D) {
      const FH = GY - HZ;
      // techo oscuro con óvalo dorado luminoso
      for (let y = 0; y < HZ; y++) {
        const p = (HZ - y - 0.5) / (FH * CH),
          pp = Math.max(p, 0.004);
        B.fr(0, y, W, 1, shade("#1a0b12", pp * 1.4));
        const half = LW * 2.2 * pp;
        B.fr(160 - half, y, half * 2, 1, shade("#b8601c", pp * 1.5));
        B.fr(160 - half * 0.82, y, half * 1.64, 1, shade("#e8932a", pp * 1.5));
        B.fr(160 - half * 0.5, y, half, 1, shade("#ffd072", pp * 1.5));
        B.fr(160 - half, y, 1, 1, "#ffe9a8");
        B.fr(160 + half, y, 1, 1, "#ffe9a8");
      }
      // piso: pasillo de baldosa clara + alfombra roja con borde dorado
      for (let y = HZ; y < H; y++) {
        const p = (y - HZ + 0.5) / FH,
          z = Z0 * (1 / p - 1) + D,
          q = p * 1.5;
        B.fr(0, y, W, 1, shade("#7a1420", q));
        for (let k = -7; k < 7; k++) {
          const x0 = 160 + k * 0.5 * LW * p,
            w = 0.5 * LW * p;
          if (x0 > W || x0 + w < 0) continue;
          const cell = (k + Math.floor(z / 14)) & 1;
          if (cell) B.fr(x0, y, w + 1, 1, shade("#5c0f1a", q));
          else if (z % 14 > 5 && z % 14 < 8) B.fr(x0 + w * 0.4, y, Math.max(1, w * 0.2), 1, shade("#d9a13a", q));
        }
        const half = 1.65 * LW * p,
          bw = Math.max(1, 0.12 * LW * p);
        B.fr(160 - half - bw * 2, y, bw, 1, shade("#d9b13a", q));
        B.fr(160 + half + bw, y, bw, 1, shade("#d9b13a", q));
        B.fr(160 - half, y, half * 2, 1, shade("#d8c9a8", q));
        if (Math.floor(z / 24) % 2) B.fr(160 - half, y, half * 2, 1, shade("#cdbd98", q));
        if (z % 24 < 1.6) B.fr(160 - half, y, half * 2, 1, shade("#a8987a", q));
        for (let k = -2; k <= 2; k++) B.fr(160 + (k * 0.8 + 0.4) * LW * p, y, 1, 1, shade("#a8987a", q));
        bctx.globalAlpha = 0.28;
        B.fr(160 - 0.35 * LW * p, y, 0.7 * LW * p, 1, "#fff6dc");
        bctx.globalAlpha = 1;
      }
      // paredes oscuras con cortinas rojas y tubos de neón
      for (let x = 0; x < W; x++) {
        const dx = x - 160;
        if (Math.abs(dx) < 1) continue;
        const p = Math.max(0.02, Math.abs(dx) / (WX * LW)),
          z = Z0 * (1 / p - 1) + D,
          top = HZ - FH * CH * p,
          bot = HZ + FH * p,
          h = bot - top,
          at = (t) => bot - t * h,
          col = (c) => shade(c, p * 1.3);
        B.fr(x, top, 1, h, col("#1b0e22"));
        if (z % 64 < 22) B.fr(x, at(0.78), 1, h * 0.5, col(z % 4 < 2 ? "#8a1424" : "#6e0f1c"));
        B.fr(x, at(0.84), 1, Math.max(1, h * 0.025), NEON[Math.floor(z / 64) % 4]);
        B.fr(x, at(0.3), 1, Math.max(1, h * 0.02), "#7a4dff");
        B.fr(x, bot - Math.max(1, h * 0.05), 1, Math.max(1, h * 0.05), col("#0c0612"));
      }
    }

    // máquinas a ambos lados, torres de neón, sillas, lámparas rojas y arañas
    function props(D) {
      const list = [];
      for (let i = 0; i < 49; i++) {
        const zw = i * 14 + 4,
          zr = (((zw - D) % ZT) + ZT) % ZT;
        [-1, 1].forEach((side) => {
          const tower = (i + (side > 0 ? 2 : 0)) % 4 === 0;
          list.push({ i, zr, side, kind: tower ? "tower" : "slot" });
          if (!tower && (i + (side > 0 ? 1 : 0)) % 2 === 0) list.push({ i, zr: zr - 4, side, kind: "chair" });
        });
        if (i % 3 === 0) list.push({ i, zr, side: i % 2 ? 1 : -1, kind: "pendant" });
      }
      for (let k = 0; k < 6; k++) {
        const zw = k * 115 + 60;
        list.push({ i: k, zr: (((zw - D) % ZT) + ZT) % ZT, side: 0, kind: "chandelier" });
      }
      list.sort((a, b) => b.zr - a.zr);
      list.forEach((o) => {
        if (o.zr > 520 || o.zr < -6) return;
        const lat = o.kind === "chair" ? 1.88 : o.kind === "pendant" ? 1.95 : 2.18;
        const { p, x, y } = proj(o.zr, o.side * lat);
        const a = (c) => shade(c, p * 1.2),
          m = (n) => Math.max(1, Math.round(n * p));
        if (o.kind === "slot" || o.kind === "tower") {
          const tall = o.kind === "tower",
            w = (tall ? 26 : 30) * p,
            h = (tall ? 92 : 58) * p,
            ncol = NEON[o.i % 4],
            on = (f + o.i * 7) % 20 < 10;
          B.fr(x - w / 2, y - h, w, h, a("#2a1a4a"));
          B.fr(x - w / 2, y - h, m(2), h, a("#5b6bff")); // canto de neón azul
          B.fr(x + w / 2 - m(2), y - h, m(2), h, a("#b04dff"));
          if (tall) {
            B.fr(x - w * 0.46, y - h * 0.98, w * 0.92, h * 0.2, "#0e0820");
            B.fr(x - w * 0.46, y - h * 0.98, w * 0.92, Math.max(1, p), ncol);
            if (p > 0.22) {
              const wd = TOWER_WORDS[(o.i >> 2) % 4],
                sc = Math.max(1, Math.round(p * 1.4));
              if ((f + o.i * 5) % 80 < 66) B.text(wd, x - B.tw(wd, sc) / 2, y - h * 0.93, ncol, sc);
            }
            B.fr(x - w * 0.4, y - h * 0.74, w * 0.8, h * 0.5, "#1a1030");
            for (let r = 0; r < 3; r++) B.fr(x - w * 0.36, y - h * 0.72 + r * h * 0.16, w * 0.72, h * 0.12, a(["#ff9a2a", "#ffe45c", "#ff4f8a"][(r + Math.floor(f / 6 + o.i)) % 3]));
          } else {
            B.fr(x - w / 2, y - h, w, Math.max(1, h * 0.14), on ? ncol : a(mixHex(ncol, "#000", 0.6)));
            B.fr(x - w * 0.4, y - h * 0.8, w * 0.8, h * 0.28, "#0b1a2a");
            for (let r = 0; r < 3; r++) {
              const spin = Math.floor((f / 5 + r * 3 + o.i) % 3);
              B.fr(x - w * 0.36 + r * w * 0.26, y - h * 0.77, Math.max(1, w * 0.22), h * 0.22, a(["#ffe45c", "#ff4f4f", "#ffffff"][spin]));
            }
            B.fr(x - w * 0.4, y - h * 0.42, w * 0.8, Math.max(1, h * 0.07), a("#cfcfe0"));
          }
          B.fr(x - w / 2, y - h * 0.1, w, h * 0.1, a("#150b28"));
          if (on && p > 0.25) {
            bctx.globalAlpha = 0.22;
            B.disc(Math.round(x), Math.round(y - h * 0.8), Math.max(2, Math.round((tall ? 18 : 14) * p)), ncol);
            bctx.globalAlpha = 1;
          }
        } else if (o.kind === "chair") {
          B.fr(x - 7 * p, y - 14 * p, 14 * p, m(5), a("#c8352b"));
          B.fr(x - 1 * p, y - 10 * p, m(3), 10 * p, a("#4a4a5a"));
          B.fr(x - 6 * p, y - 24 * p, 12 * p, 10 * p, a("#a82a22"));
        } else if (o.kind === "pendant") {
          const top = HZ - (GY - HZ) * CH * p * 0.95;
          const yy = HZ - (GY - HZ) * 0.7 * p;
          B.fr(x, top, m(1), yy - top, a("#d9b13a"));
          bctx.globalAlpha = 0.3;
          B.disc(Math.round(x), Math.round(yy + 2 * p), Math.max(3, Math.round(14 * p)), "#ff6a4a");
          bctx.globalAlpha = 1;
          B.fr(x - 7 * p, yy - 6 * p, 14 * p, 8 * p, "#c8201f");
          B.fr(x - 7 * p, yy + 1 * p, 14 * p, m(2), "#ffd9a0");
        } else if (o.kind === "chandelier") {
          const P2 = proj(o.zr, 0),
            cy = HZ - (GY - HZ) * P2.p * 0.62,
            tp = HZ - (GY - HZ) * CH * P2.p,
            w = 78 * P2.p;
          if (cy < 4) return;
          bctx.globalAlpha = 0.2;
          B.disc(Math.round(P2.x), Math.round(cy), Math.max(4, Math.round(40 * P2.p)), "#ffd9a0");
          bctx.globalAlpha = 1;
          B.fr(P2.x, tp, Math.max(1, P2.p), cy - tp, "#d9b13a");
          B.fr(P2.x - w / 2, cy, w, Math.max(1, 3 * P2.p), "#d9b13a");
          const n = 7;
          for (let b = 0; b < n; b++) {
            const bx = P2.x - w / 2 + (b * w) / (n - 1),
              hh = (b % 2 ? 14 : 18) * P2.p;
            B.fr(bx - 3 * P2.p, cy - hh, Math.max(2, 6 * P2.p), hh, "#d91f26");
            B.fr(bx - 3 * P2.p, cy - hh, Math.max(1, 2 * P2.p), hh, "#ff6a5a");
            B.fr(bx - 2 * P2.p, cy - hh - Math.max(1, 2 * P2.p), Math.max(1, 4 * P2.p), Math.max(1, 2 * P2.p), "#ffe9a8");
          }
          B.fr(P2.x - w * 0.2, cy + 2 * P2.p, w * 0.4, Math.max(1, 4 * P2.p), "#e8c060");
        }
      });
    }

    // preparo qué hay en cada tramo: una botella en un carril y alguien a esquivar en otro
    const slots = Array.from({ length: 80 }, (_, k) => BL[k % BL.length]).map((bl, k) => {
      const others = [0, 1, 2].filter((l) => l !== BL[(k + 1) % BL.length]);
      const threats = k < 2 ? [] : [{ type: ["girl", "cop", "photo"][k % 3], lane: others[k % 2], v: k % 3 }];
      if (k >= 2 && k % 4 === 3) threats.push({ type: ["cop", "photo", "girl"][k % 3], lane: others[(k + 1) % 2], v: (k + 1) % 3 });
      const zw = SLOT0 + k * SP,
        hz = zoneOf(zw);
      const hurdle = k % 2 === 1 ? { zw: zw - 30, lane: bl, type: [["chips", "rope"], ["keg", "keg"], ["case", "cart"]][hz][(k >> 1) % 2] } : null;
      return { zw, bl, bottle: BOTTLE_KEYS[(k * 3) % 4], threats, hurdle };
    });

    function resetVegas() {
      Object.assign(V, { D: 0, A: 0, lane: 0, tl: 0, fade: 0, phase: 0, rt: 0, st: "ready", t: 0, n: 0, lives: 5, inv: 0, jf: 0, jy: 0, hitf: 0, jb: 0, flash: false, won: false, perf: 0, pts: null, rk: null, ptsDone: false });
      slots.forEach((s) => {
        s.t0 = null;
        s.got = false;
        s.gotD = 0;
        s.threats.forEach((t) => (t.hit = false));
        if (s.hurdle) s.hurdle.hit = false;
      });
    }
    const NEED = 25,
      JF = 26;
    let actx = null;
    function sfx(kind) {
      try {
        actx = actx || new (window.AudioContext || window.webkitAudioContext)();
        const seq = {
          jump: [[330, 0.07], [520, 0.08]],
          bottle: [[660, 0.06], [880, 0.09]],
          hit: [[180, 0.12], [110, 0.18]],
          win: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.25]],
          lose: [[330, 0.15], [262, 0.15], [196, 0.3]],
          go: [[880, 0.2]],
          tick: [[440, 0.08]],
        }[kind];
        let t = actx.currentTime;
        seq.forEach(([fr, d]) => {
          const o = actx.createOscillator(),
            g = actx.createGain();
          o.type = kind === "hit" || kind === "lose" ? "sawtooth" : "square";
          o.frequency.value = fr;
          g.gain.setValueAtTime(0.05, t);
          g.gain.exponentialRampToValueAtTime(0.0001, t + d);
          o.connect(g);
          g.connect(actx.destination);
          o.start(t);
          o.stop(t + d);
          t += d;
        });
      } catch (e) {}
    }
    function endVegas(won) {
      V.st = "over";
      V.t = 0;
      V.won = won;
      if (won) run.won.vegas = true;
      const bot = Math.min(1, V.n / NEED) * 100,
        liv = (V.lives / 5) * 100;
      V.perf = V.lives <= 0 ? 0 : Math.round((bot + liv) / 2);
      V.rk = window.FS_RANK ? FS_RANK.mode() : null;
      sfx(won ? "win" : "lose");
      if (window.FS_RANK)
        rankDone({ perf: V.perf, won }).then(
          (r) => {
            V.pts = r ? r.points : null;
            if (r) run.pts += r.points;
            V.ptsDone = true;
          },
          () => (V.ptsDone = true),
        );
      else V.ptsDone = true;
    }
    function laneMove(d) {
      if (mode !== "vegas" || V.st !== "run") return;
      V.tl = Math.max(-1, Math.min(1, V.tl + d));
    }
    function jumpV() {
      if (mode !== "vegas") return;
      if (V.st === "run") {
        if (V.jf === 0) {
          V.jf = 1;
          sfx("jump");
        } else V.jb = 10;
      } else if (V.st === "over" && V.t > 50 && (V.rk !== "ranked" || V.ptsDone)) again();
    }
    function again() {
      if (resolved("vegas", V.won)) return afterWin();
      if (window.FS_RANK) FS_RANK.play("vegas", () => {
        resetVegas();
        setMode("vegas");
      });
      else resetVegas();
    }
    const onKey = (e) => {
      if (introWait) return;
      if (mode === "dj") {
        const k = e.key;
        if (k === "ArrowLeft" || k === "a" || k === "A") djk.kl = true;
        else if (k === "ArrowRight" || k === "d" || k === "D") djk.kr = true;
        else if ((k === " " || k === "Enter") && Dj.st === "over" && Dj.tt > (Dj.outcome === "lose" ? 90 : 60) && (Dj.rk !== "ranked" || Dj.ptsDone)) againDj();
        else return;
        e.preventDefault();
        return;
      }
      if (mode === "avion") {
        const k = e.key;
        if (k === " " || k === "ArrowUp" || k === "w" || k === "W" || k === "Enter") jumpA();
        else return;
        e.preventDefault();
        return;
      }
      if (mode === "quema") {
        const k = e.key;
        if (Q.st === "over") {
          if ((k === " " || k === "Enter") && Q.t > 50 && (Q.rk !== "ranked" || Q.ptsDone)) againQ();
          else return;
        } else if (k === "ArrowLeft" || k === "a" || k === "A" || k === "z" || k === "Z") qAct(false);
        else if (k === "ArrowRight" || k === "d" || k === "D" || k === "x" || k === "X") qAct(true);
        else return;
        e.preventDefault();
        return;
      }
      if (mode !== "vegas") return;
      const k = e.key;
      if (k === "ArrowLeft" || k === "a" || k === "A") laneMove(-1);
      else if (k === "ArrowRight" || k === "d" || k === "D") laneMove(1);
      else if (k === "ArrowUp" || k === "w" || k === "W" || k === " " || k === "Enter") jumpV();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    const onKeyUp = (e) => {
      const k = e.key;
      if (k === "ArrowLeft" || k === "a" || k === "A") djk.kl = false;
      else if (k === "ArrowRight" || k === "d" || k === "D") djk.kr = false;
    };
    window.addEventListener("keyup", onKeyUp);
    const girado = () => window.matchMedia("(orientation: portrait) and (max-width: 900px)").matches;
    const lx = (e) => (girado() ? e.clientY : e.clientX);
    const ly = (e) => (girado() ? -e.clientX : e.clientY);
    const derecha = (e) => {
      const r = canvas.getBoundingClientRect();
      return girado() ? e.clientY - r.top > r.height / 2 : e.clientX - r.left > r.width / 2;
    };
    let ptr = null;
    canvas.style.touchAction = "none";
    canvas.addEventListener("pointerdown", (e) => {
      if (introWait) return;
      if (mode === "dj") {
        if (Dj.st === "over") {
          if (Dj.tt > (Dj.outcome === "lose" ? 90 : 60) && (Dj.rk !== "ranked" || Dj.ptsDone)) againDj();
        } else {
          djp.set(e.pointerId, derecha(e) ? 1 : -1);
          djCount();
          try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
        }
        return;
      }
      if (mode === "avion") {
        jumpA();
        return;
      }
      if (mode === "quema") {
        if (Q.st === "over") {
          if (Q.t > 50 && (Q.rk !== "ranked" || Q.ptsDone)) againQ();
        } else {
          qAct(derecha(e));
        }
        return;
      }
      if (mode !== "vegas") return;
      ptr = { x: lx(e), y: ly(e), moved: false };
      try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!ptr || ptr.moved || mode !== "vegas") return;
      const dx = lx(e) - ptr.x,
        dy = ly(e) - ptr.y;
      if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy)) {
        laneMove(dx > 0 ? 1 : -1);
        ptr.x = lx(e);
        ptr.y = ly(e);
        ptr.moved = true;
      } else if (dy < -34 && Math.abs(dy) > Math.abs(dx)) {
        jumpV();
        ptr.x = lx(e);
        ptr.y = ly(e);
        ptr.moved = true;
      }
    });
    const ptrEnd = () => {
      if (ptr && !ptr.moved && mode === "vegas") jumpV();
      ptr = null;
    };
    canvas.addEventListener("pointerup", ptrEnd);
    canvas.addEventListener("pointercancel", () => (ptr = null));
    const djUp = (e) => {
      djp.delete(e.pointerId);
      djCount();
    };
    canvas.addEventListener("pointerup", djUp);
    canvas.addEventListener("pointercancel", djUp);
    window.addEventListener("blur", () => {
      djk.kl = djk.kr = false;
      djp.clear();
      djCount();
    });
    const threatZ = (s) => s.zw + 45 - V.D;

    function updateVegas() {
      V.phase += 1;
      V.t += 1;
      V.lane += (V.tl - V.lane) * 0.28;
      if (V.hitf > 0) V.hitf -= 1;
      if (V.inv > 0) V.inv -= 1;
      if (V.st === "ready") {
        const c = 3 - Math.floor(V.t / 50);
        if (V.t % 50 === 1 && c > 0) sfx("tick");
        if (V.t >= 150) {
          V.st = "run";
          V.t = 0;
          sfx("go");
        }
        return;
      }
      if (V.st === "over") return;
      V.rt += 1;
      V.A += (Math.min(1, V.n / NEED) - V.A) * 0.05;
      const speed = query.get("vf") ? 0 : 1.2 * (1 + 0.9 * V.A) * (1 - 0.3 * V.A);
      V.sp = speed;
      V.D += speed;
      if (V.jb > 0) {
        V.jb -= 1;
        if (V.jf === 0) {
          V.jf = 1;
          V.jb = 0;
          sfx("jump");
        }
      }
      if (V.jf > 0) {
        V.jy = Math.sin(Math.PI * (V.jf / JF)) * 26;
        V.jf = V.jf >= JF ? 0 : V.jf + 1;
        if (V.jf === 0) V.jy = 0;
      }
      slots.forEach((s) => {
        if (s.t0 == null && s.zw - V.D < 430) s.t0 = V.rt;
      });
      const hurt = () => {
        if (V.inv > 0) return;
        V.lives -= 1;
        V.inv = 90;
        V.hitf = 14;
        sfx("hit");
        if (V.lives <= 0) endVegas(false);
      };
      slots.forEach((s) => {
        if (!s.got && V.D >= s.zw - 3 && V.D < s.zw + 8 && Math.abs(V.lane - (s.bl - 1)) < 0.6 && V.jy < 30) {
          s.got = true;
          s.gotD = V.D;
          V.n += 1;
          sfx("bottle");
          if (V.n >= NEED && V.st === "run") {
            V.st = "filling";
            V.t = 0;
          }
        }
        s.threats.forEach((t) => {
          const tz = threatZ(s);
          if (!t.hit && tz < 4 && tz > -6 && Math.abs(V.lane - (t.lane - 1)) < 0.45) {
            t.hit = true;
            hurt();
          }
        });
        if (s.hurdle && !s.hurdle.hit) {
          const zr = s.hurdle.zw - V.D;
          if (zr < 3 && zr > -3 && Math.abs(V.lane - (s.hurdle.lane - 1)) < 0.45 && V.jy < 10) {
            s.hurdle.hit = true;
            hurt();
          }
        }
      });
      if (V.st === "filling" && V.t > 50) endVegas(true);
      if (V.st === "run" && V.D > slots[slots.length - 1].zw + 60) endVegas(false);
    }

    function drawVegas() {
      interior(V.D);
      props(V.D);

      // todo lo que viene corriendo hacia ti, del fondo hacia adelante
      const list = [];
      slots.forEach((s, k) => {
        const zr = s.zw - V.D;
        if (zr > -80 && zr < 520) {
          if (zr > -3 && !s.got) list.push({ zr, kind: "bottle", s });
          {
            const tz = threatZ(s);
            if (tz > -10) s.threats.forEach((t, ti) => list.push({ zr: tz, kind: t.type, t, k, ti }));
          }
        }
      });
      slots.forEach((s) => {
        if (!s.hurdle) return;
        const zr = s.hurdle.zw - V.D;
        if (zr > -10 && zr < 520) list.push({ zr, kind: "hurdle", h: s.hurdle });
      });
      list.sort((a, b) => b.zr - a.zr);
      let flash = false;
      const runnerLane = V.lane;
      const runnerSway = Math.sin(V.phase / 17) * V.A * 9;
      let runnerDone = false;
      const drawRunner = () => {
        runnerDone = true;
        if (V.inv > 0 && Math.floor(V.inv / 4) % 2) return;
        const x = 160 + runnerLane * LW + runnerSway,
          air = (V.jy || 0) > 2,
          step = air ? 1 : Math.floor((V.D * 0.55) % 2),
          bob = air ? 0 : step ? -2 : 0;
        spr(runner[step], x, GY + bob - (V.jy || 0), 3, true, GY);
        // hace tropezar un poquito cuando va muy tomado
      };
      list.forEach((o) => {
        if (!runnerDone && o.zr < 0) drawRunner();
        if (o.kind === "hurdle") {
          const P = proj(o.zr, o.h.lane - 1),
            p = P.p,
            x = P.x,
            y = P.y,
            m = (n) => Math.max(1, Math.round(n * p));
          if (o.h.type === "chips") {
            const cols = ["#c8352b", "#f3efe0", "#1d6bd9", "#111114", "#2fb35e", "#c8352b"];
            for (let c = 0; c < 6; c++) {
              B.fr(x - 11 * p, y - (c + 1) * 4.2 * p, 22 * p, m(4), cols[c]);
              B.fr(x - 11 * p, y - (c + 1) * 4.2 * p, 22 * p, 1, "#ffffff55".slice(0, 7));
              B.fr(x - 3 * p, y - (c + 1) * 4.2 * p, m(6), m(4), "#f3efe0");
            }
          } else if (o.h.type === "rope") {
            B.fr(x - 20 * p, y - 24 * p, m(3), 24 * p, "#d9b13a");
            B.fr(x + 18 * p, y - 24 * p, m(3), 24 * p, "#d9b13a");
            B.disc(Math.round(x - 19 * p), Math.round(y - 25 * p), m(3), "#ffd34d");
            B.disc(Math.round(x + 19 * p), Math.round(y - 25 * p), m(3), "#ffd34d");
            for (let q = 0; q <= 10; q++) B.fr(x - 19 * p + q * 3.8 * p, y - (22 - Math.sin((q / 10) * Math.PI) * 5) * p, m(4), m(3), "#c8352b");
          } else if (o.h.type === "keg") {
            B.fr(x - 12 * p, y - 22 * p, 24 * p, 22 * p, "#7a4318");
            B.fr(x - 12 * p, y - 17 * p, 24 * p, m(2), "#d9b13a");
            B.fr(x - 12 * p, y - 6 * p, 24 * p, m(2), "#d9b13a");
            B.fr(x - 10 * p, y - 24 * p, 20 * p, m(3), "#a8743a");
            B.fr(x - 3 * p, y - 14 * p, 6 * p, m(5), "#f3e3b0");
          } else if (o.h.type === "case") {
            B.fr(x - 16 * p, y - 20 * p, 32 * p, 20 * p, "#8a1f3a");
            B.fr(x - 16 * p, y - 20 * p, 32 * p, m(2), "#c9a96a");
            B.fr(x - 6 * p, y - 25 * p, 12 * p, m(3), "#2a2a30");
            B.fr(x - 12 * p, y - 12 * p, m(4), m(4), "#ffd34d");
            B.fr(x + 6 * p, y - 14 * p, m(5), m(4), "#5be3ff");
            B.fr(x - 14 * p, y, m(3), m(2), "#111");
            B.fr(x + 12 * p, y, m(3), m(2), "#111");
          } else {
            B.fr(x - 17 * p, y - 22 * p, 34 * p, 14 * p, "#aab0c0");
            B.fr(x - 14 * p, y - 30 * p, 14 * p, 9 * p, "#2f6fb8");
            B.fr(x + 3 * p, y - 28 * p, 12 * p, m(6), "#ffd34d");
            B.fr(x - 17 * p, y - 8 * p, 34 * p, m(2), "#5a6070");
            B.disc(Math.round(x - 12 * p), Math.round(y - 3 * p), m(3), "#222");
            B.disc(Math.round(x + 12 * p), Math.round(y - 3 * p), m(3), "#222");
          }
        } else if (o.kind === "bottle") {
          const P = proj(o.zr, o.s.bl - 1),
            sc = 4 * P.p,
            img = bottles[o.s.bottle],
            bobY = Math.sin((f + o.s.zw) / 9) * 2 * P.p;
          spr(img, P.x, P.y + bobY, sc);
          if (P.p > 0.2) {
            const tw = (f + o.s.zw) % 30;
            if (tw < 8) B.fr(P.x + img.width * sc * 0.4, P.y - img.height * sc + bobY, Math.max(1, 2 * P.p), Math.max(1, 2 * P.p), "#fff");
          }
        } else {
          const lane = o.t.lane - 1,
            drift = 0;
          const P = proj(o.zr, lane + drift),
            sc = 3 * P.p,
            step = Math.floor((f / 4 + o.k) % 2);
          if (o.kind === "girl") {
            spr(girls[o.t.v % 3][step], P.x, P.y + (step ? -1 : 0), sc);
            if (P.p > 0.2) {
              const hy = P.y - 54 * P.p - 6 - ((f / 5 + o.k * 3) % 12);
              B.glyph(HEART, P.x - 8 * P.p, hy, "#ff4fa3", Math.max(1, Math.round(P.p * 1.5)));
              B.glyph(HEART, P.x + 6 * P.p, hy - 7, "#ff9ad0", Math.max(1, Math.round(P.p * 1.2)));
            }
          } else if (o.kind === "cop") {
            spr(cop[step], P.x, P.y, sc);
            const red = (f + o.k * 7) % 24 < 12;
            bctx.globalAlpha = 0.35;
            B.disc(Math.round(P.x), Math.round(P.y - 56 * P.p), Math.max(3, Math.round(11 * P.p)), red ? "#ff3b3b" : "#3b7bff");
            bctx.globalAlpha = 1;
            B.fr(P.x - 3 * P.p, P.y - 56 * P.p, Math.max(2, 6 * P.p), Math.max(1, 3 * P.p), red ? "#ff3b3b" : "#3b7bff");
          } else {
            spr(photo[step], P.x, P.y, sc);
            const lensY = P.y - 36 * P.p,
              burst = (f + o.k * 11) % 54 < 5;
            if (burst && o.zr < 330) {
              const r = Math.max(4, Math.round(12 * P.p));
              B.disc(Math.round(P.x), Math.round(lensY), r, "#ffffff");
              B.fr(P.x - r * 1.8, lensY, r * 3.6, Math.max(1, P.p), "#ffffff");
              B.fr(P.x, lensY - r * 1.8, Math.max(1, P.p), r * 3.6, "#ffffff");
              if (o.zr < 180) flash = true;
            }
          }
        }
      });
      if (!runnerDone) drawRunner();

      // chispa al agarrar una botella
      slots.forEach((s) => {
        const t = s.got ? V.D - s.gotD : -1;
        if (t >= 0 && t < 20) {
          const x = 160 + V.lane * LW + runnerSway,
            y = GY - 60 - t * 1.6;
          const img = bottles[s.bottle],
            k = 1 - t / 20;
          bctx.globalAlpha = Math.min(1, k * 1.4);
          spr(img, x + 12 + t * 0.8, y + 30, 1.6 * k + 0.6, false);
          B.text("+1", x - 6, y - 6, "#ffe45c", 2);
          bctx.globalAlpha = 1;
          for (let a = 0; a < 6; a++) {
            const an = (a / 6) * Math.PI * 2 + t * 0.2;
            B.fr(x + Math.cos(an) * (6 + t), GY - 28 + Math.sin(an) * (6 + t), 2, 2, a % 2 ? "#ffe45c" : "#fff");
          }
        }
      });
      V.flash = flash;
    }

    // lo que va encima de todo (nítido, sin borrón)
    function hud() {
      const n = V.n;
      // botellas
      M.c.fillStyle = "rgba(10,4,24,.6)";
      M.c.fillRect(4, 4, 58, 20);
      M.c.drawImage(bottles.champagne, 8, 6, bottles.champagne.width * 1.5, bottles.champagne.height * 1.5);
      M.text("X", 24, 9, "#ffd9f0", 2);
      M.text(pad(n), 34, 8, "#ffe45c", 2);
      // vidas
      for (let i = 0; i < 5; i++) M.glyph(HEART, 8 + i * 9, 16, i < V.lives ? "#ff4fa3" : "#3a2a4a", 1);
      // medidor de borrachera
      const bw = 78,
        bx = Math.round((W - bw) / 2);
      M.c.fillStyle = "rgba(10,4,24,.6)";
      M.c.fillRect(bx - 4, 4, bw + 8, 17);
      M.text("ALCOHOL", bx, 6, "#ffd9f0", 1);
      M.fr(bx, 14, bw, 5, "#2a1a4a");
      M.fr(bx, 14, Math.round(bw * Math.min(1, V.A)), 5, mixHex("#9dff6a", "#ff4f4f", V.A));
      M.fr(bx, 14, bw, 1, "#ffffff22".slice(0, 7));
      // velocidad
      const sp = Math.round((100 * (V.sp || 1.2)) / 1.2);
      M.c.fillStyle = "rgba(10,4,24,.6)";
      M.c.fillRect(W - 4 - 0, 150, 0, 0);
      M.text("VELOCIDAD " + sp, W - 8 - M.tw("VELOCIDAD " + sp), H - 12, "#cfe8ff", 1);
      const zt = ZNAME[zoneOf(V.D + 25)];
      M.c.fillStyle = "rgba(10,4,24,.6)";
      M.c.fillRect(W - 4 - M.tw(zt) - 6, 4, M.tw(zt) + 6, 11);
      M.text(zt, W - 4 - M.tw(zt) - 3, 7, "#ffd34d", 1);
      const cx = (t, s) => Math.round((W - M.tw(t, s)) / 2);
      if (V.st === "ready") {
        const c = 3 - Math.floor(V.t / 50),
          t = c > 0 ? String(c) : "YA";
        M.c.fillStyle = "rgba(10,4,24,.6)";
        M.c.fillRect(40, 44, W - 80, 70);
        M.text(t, cx(t, 5), 52, "#ffe45c", 5);
        const l1 = "DESLIZA PARA MOVERTE - TOCA PARA SALTAR",
          l2 = "JUNTA " + NEED + " BOTELLAS Y ESQUIVA A TODOS";
        M.text(l1, cx(l1, 1), 90, "#ffffff", 1);
        M.text(l2, cx(l2, 1), 102, "#ffd9f0", 1);
      }
      if (V.st === "over" && V.t > 20) {
        const sub = V.won ? "LLENASTE LA BARRA DE ALCOHOL" : "TE QUEDASTE SIN VIDAS",
          ln = "BOTELLAS " + V.n + " - VIDAS " + V.lives + " - RENDIMIENTO " + V.perf;
        let pl = "";
        if (V.rk === "ranked") pl = !V.ptsDone ? "..." : V.pts != null ? "+" + V.pts + " PUNTOS" : "SIN PUNTOS";
        else pl = "MODO NORMAL - NO SUMA PUNTOS";
        resultBox(V.won, sub, ln, pl, V.t > 50 && (V.rk !== "ranked" || V.ptsDone) && f % 60 < 40 ? rt("vegas", V.won) : "", true);
      }
    }

    // pasa la escena a la pantalla con el efecto de borrachera
    function present() {
      const c = ctx;
      c.save();
      c.fillStyle = "#07041a";
      c.fillRect(0, 0, W, H);
      const A = mode === "vegas" ? V.A : 0;
      if (A < 0.03) c.drawImage(buf, 0, 0);
      else {
        const sway = Math.sin(V.phase / 22) * A * 7,
          rot = Math.sin(V.phase / 31) * A * 0.04,
          zoom = 1 + 0.06 * A;
        c.translate(W / 2, H / 2);
        c.rotate(rot);
        c.scale(zoom, zoom);
        c.translate(-W / 2 + sway, -H / 2);
        if (blurOK) c.filter = `blur(${(A * 1.7).toFixed(2)}px)`;
        c.drawImage(buf, 0, 0);
        c.filter = "none";
        // visión doble
        c.globalAlpha = 0.4 * A;
        c.drawImage(buf, Math.sin(V.phase / 9) * 5 * A + 3 * A, Math.cos(V.phase / 13) * 2 * A);
        c.globalAlpha = 0.22 * A;
        c.drawImage(buf, -Math.sin(V.phase / 11) * 8 * A, 1 + Math.sin(V.phase / 7) * 3 * A);
        c.globalAlpha = 1;
      }
      c.restore();
      if (A >= 0.03) {
        c.fillStyle = `rgba(255,70,160,${0.1 * A})`;
        c.fillRect(0, 0, W, H);
        const g = c.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.9);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(1, `rgba(12,0,24,${0.78 * A})`);
        c.fillStyle = g;
        c.fillRect(0, 0, W, H);
      }
      if (mode === "vegas" && V.flash && f % 54 < 5) {
        c.fillStyle = "rgba(255,255,255,.22)";
        c.fillRect(0, 0, W, H);
      }
      if (mode === "vegas" && V.hitf > 0) {
        c.fillStyle = `rgba(255,30,30,${0.28 * (V.hitf / 14)})`;
        c.fillRect(0, 0, W, H);
      }
      if (mode === "vegas" && V.fade > 0) {
        c.fillStyle = `rgba(0,0,0,${Math.min(1, V.fade)})`;
        c.fillRect(0, 0, W, H);
      }
    }

    /* =====================  QUEMA TOTAL  ===================== */
    const HEARTP = [
      "..rr.rr..", ".rRRrRRr.", "rRRRRRRRr", "rRwRwwRRr", "rRRRRRRRr", ".rRRRRRr.", "..rRRRr..", "...rRr...",
    ];
    const HATP = [
      "..tttttt..", ".tTTtTTTt.", "tTtTTTtTTt", "tTTTTTTTTt", "tTTbbbbTTt", "tTTTTTTTTt", "tTt....tTt", "tTt....tTt", ".tt....tt.",
    ];
    const GRAMP = [
      "...gGG...", "..gGGGG..", ".gGGGGGG.", ".gGGggGG.", "..gGGGg..", "...gGg...", "..gGGGg..", "...gGg...", "...gGg...", "..gGGGg..", ".gGGGGGg.", "gGGGGGGGg", "kKKKKKKKk", "kKKKKKKKk",
    ];
    const heartSp = build(HEARTP, { r: "#7a0f1c", R: "#e0262e", w: "#ffd9d9" }, false)[0];
    const hatSp = build(HATP, { t: "#2aa6a8", T: "#6fece0", b: "#1d7a86" }, false)[0];
    const gramSp = build(GRAMP, { g: "#a8741a", G: "#ffd34d", k: "#2a2030", K: "#5a4a60" }, false)[0];
    const dGramSp = build(GRAMP, { g: "#5a6272", G: "#c4ccd8", k: "#2a2030", K: "#5a4a60" }, false)[0];
    const dHeartSp = build(HEARTP.map((r) => r.replace(/w/g, "R")), { r: "#a8486f", R: "#ffa6c8" }, false)[0];
    const dHatSp = build(HATP, { t: "#5a3f24", T: "#a8825a", b: "#3a2814" }, false)[0];
    const FX = 160,
      FY = 124;
    const QN = 12;
    const Q = { st: "ready", t: 0, k: 0, n: 0, bad: 0, fuel: 0.6, cur: null, seq: [], taken: { heart: 0, hat: 0 }, cnt: { heart: 0, hat: 0 }, prev: [160, 168, 2.6], sparks: [], msg: "", msgT: 0, msgBad: false, flash: 0, hitf: 0, bonusOk: 0, bonusI: 0, sp: 1, press: null, won: false, perf: 0, rk: null, pts: null, ptsDone: false, sTaken: false, gTaken: false };
    const PILE_POS = { heart: [96, 164], hat: [224, 164], grammy: [162, 174] };
    const pileOf = (sg) => (sg.kind === "grammy" && sg.dec ? [100, 174] : PILE_POS[sg.kind]);
    const THROW_POS = { heart: [132, 140], hat: [188, 140], grammy: [132, 142] };
    function pile(cx, base, cols, rowsN, w, h, seed) {
      const arr = [];
      for (let r = 0; r < rowsN; r++) {
        const n = cols - r;
        for (let i = 0; i < n; i++) arr.push({ x: cx + (i - (n - 1) / 2) * w + (rnd(i + r * 7, seed) - 0.5) * 4, y: base - r * h * 0.78 + (rnd(i * 3 + r, seed + 1) - 0.5) * 3 });
      }
      return arr.sort((a, b) => a.y - b.y || a.x - b.x);
    }
    const heartPile = pile(52, 176, 7, 6, 16, 15, 3),
      hatPile = pile(268, 176, 7, 6, 17, 16, 9);
    const ease = (u) => u * u * (3 - 2 * u);
    const lerp = (a, b, u) => a + (b - a) * u;
    const clamp01 = (u) => Math.max(0, Math.min(1, u));

    function fire(F) {
      const wMax = 26 + 22 * F,
        hMax = 30 + 48 * F;
      // brasas / escombros rojos en la base
      B.fr(FX - wMax * 1.3, FY - 2, wMax * 2.6, 8, "#3a0a0e");
      for (let i = 0; i < 22; i++) {
        const bx = FX + (i - 11) * wMax * 0.11,
          by = FY + 1 - Math.floor(rnd(i, 31) * 7);
        B.fr(bx, by, 7, 4, (f + i * 3) % 14 < 7 ? "#c01a1a" : "#8a1010");
      }
      // llamas
      for (let pass = 0; pass < 2; pass++) {
        const k0 = pass ? 1 : 1.25;
        for (let x = -wMax * k0; x <= wMax * k0; x += 2) {
          const k = 1 - Math.abs(x) / (wMax * k0);
          if (k <= 0) continue;
          const n = 0.55 + 0.45 * Math.sin(x * 0.35 + f * 0.28 + Math.sin(f * 0.11 + x) * 2);
          const h = hMax * (pass ? 0.86 : 1) * Math.pow(k, 0.9) * n,
            nseg = Math.floor(h / 3);
          for (let s = 0; s < nseg; s++) {
            const t = s / Math.max(1, nseg);
            const c = pass ? (t < 0.3 ? "#fff7c2" : t < 0.65 ? "#ffd34d" : "#ff9a2a") : t < 0.5 ? "#ff7a1f" : t < 0.8 ? "#e03a1a" : "#8a1a14";
            B.fr(FX + x, FY - s * 3 - 3, 2, 3, c);
          }
        }
      }
      // humo
      for (let i = 0; i < 9; i++) {
        const life = ((f * 0.45 + i * 19) % 90) / 90;
        bctx.globalAlpha = 0.32 * (1 - life);
        B.disc(Math.round(FX + Math.sin(f / 34 + i) * 14 + (i - 4) * 5 * (1 + life)), Math.round(FY - hMax * 0.8 - life * 70), Math.round(8 + life * 16), "#3a3238");
      }
      bctx.globalAlpha = 1;
      // chispas
      for (let i = 0; i < 26; i++) {
        const life = ((f * 0.9 + i * 13) % 80) / 80;
        const ex = FX + (rnd(i, 41) - 0.5) * wMax * 1.6 + Math.sin(f / 20 + i) * 6 * life,
          ey = FY - 10 - life * (hMax + 50);
        B.fr(ex, ey, 2, 2, life < 0.5 ? "#ffd34d" : "#ff7a1f");
      }
    }

    function resetQuema() {
      const seq = [];
      let run = 0;
      for (let i = 0; i < 80; i++) {
        const fake = i >= 2 && run < 2 && Math.random() < Math.min(0.42, 0.22 + i * 0.012);
        run = fake ? run + 1 : 0;
        seq.push({ kind: Math.random() < 0.5 ? "heart" : "hat", fake });
      }
      Object.assign(Q, { st: "ready", t: 0, k: 0, n: 0, bad: 0, fuel: 0.6, cur: null, seq, taken: { heart: 0, hat: 0 }, cnt: { heart: 0, hat: 0 }, prev: [160, 168, 2.6], sparks: [], msg: "", msgT: 0, flash: 0, hitf: 0, bonusOk: 0, bonusI: 0, sp: 1, press: null, won: false, perf: 0, rk: null, pts: null, ptsDone: false, sTaken: false, gTaken: false });
    }
    function qNext() {
      const sq = Q.seq[Q.k],
        k = Q.k;
      Q.cur = { kind: sq.kind, fake: sq.fake, ph: "go", u: 0, walk: Math.max(20, 50 - k * 3), w1: Math.max(18, 30 - k * 1.5), grace: Math.max(10, 20 - k), pile: PILE_POS[sq.kind], tp: THROW_POS[sq.kind], bonus: false };
      Q.sp = Math.min(6, 1 + Math.floor(k / 1.8));
      Q.k++;
    }
    function qBonusItem() {
      const fake = Q.bonusI === 0;
      Q.cur = { kind: "grammy", fake, ph: "go", u: 0, walk: 24, w1: 28, grace: 12, pile: fake ? [100, 174] : [162, 174], tp: THROW_POS.grammy, bonus: true };
      Q.sp = 6;
    }
    function qPos(c) {
      if (c.ph === "go") {
        const e = ease(clamp01(c.u / c.w1));
        return { x: lerp(Q.prev[0], c.pile[0], e), y: lerp(Q.prev[1], c.pile[1], e), s: lerp(Q.prev[2], 2.6, e), walk: true };
      }
      if (c.ph === "pick") return { x: c.pile[0], y: c.pile[1], s: 2.6, arms: true };
      if (c.ph === "carry") {
        const e = ease(clamp01(c.u / c.walk));
        return { x: lerp(c.pile[0], c.tp[0], e), y: lerp(c.pile[1], c.tp[1], e), s: lerp(2.6, 1.8, e), walk: true, arms: true };
      }
      if (c.ph === "wait") return { x: c.tp[0], y: c.tp[1], s: 1.8, arms: true };
      return c.at;
    }
    function qMsg(t, bad) {
      Q.msg = t;
      Q.msgBad = bad;
      Q.msgT = 50;
    }
    function qJudge(c, burned) {
      const good = burned ? !c.fake : c.fake;
      if (c.bonus) {
        if (good) Q.bonusOk++;
        qMsg(good ? "BIEN" : burned ? "NO ERA" : "ERA EL BUENO", !good);
        return;
      }
      if (good) {
        if (burned) {
          Q.n++;
          Q.cnt[c.kind]++;
          Q.fuel = Math.min(1, Q.fuel + 0.18);
          Q.flash = 1;
          sfx("bottle");
        } else qMsg("BIEN", false);
      } else {
        Q.bad++;
        Q.hitf = 14;
        if (burned) Q.fuel = Math.max(0, Q.fuel - 0.2);
        qMsg(burned ? "NO ERA" : "ERA BUENO", true);
        sfx("hit");
      }
    }
    function qAct(burn) {
      Q.press = { burn, n: 8 };
      const c = Q.cur;
      if (!c || (Q.st !== "run" && Q.st !== "bonus") || (c.ph !== "carry" && c.ph !== "wait")) return;
      c.at = Object.assign({}, qPos(c), { walk: false, arms: true });
      c.u = 0;
      if (burn) {
        c.ph = "fly";
        sfx("jump");
      } else {
        c.ph = "drop";
        qJudge(c, false);
      }
    }
    function qEnd(won) {
      Q.st = "over";
      Q.t = 0;
      Q.won = won;
      if (won) run.won.quema = true;
      const base = (100 + ((5 - Q.bad) / 5) * 100) / 2;
      Q.bonus = Q.bonusOk >= 2;
      Q.perf = won ? Math.min(100, Math.round(0.8 * base + (Q.bonus ? 20 : 0))) : 0;
      Q.rk = window.FS_RANK ? FS_RANK.mode() : null;
      sfx(won ? "win" : "lose");
      if (window.FS_RANK)
        rankDone({ perf: Q.perf, won }).then(
          (r) => {
            Q.pts = r ? r.points : null;
            if (r) run.pts += r.points;
            Q.ptsDone = true;
          },
          () => (Q.ptsDone = true),
        );
      else Q.ptsDone = true;
    }
    function qAfter() {
      const c = Q.cur;
      Q.prev = [c.at.x, c.at.y, c.at.s];
      Q.cur = null;
      if (Q.bad >= 5 || Q.fuel <= 0) return qEnd(false);
      if (Q.st === "run" && Q.n >= QN) {
        Q.st = "bonus";
        Q.bonusI = 0;
        qBonusItem();
      } else if (Q.st === "bonus") {
        Q.bonusI++;
        if (Q.bonusI >= 2) qEnd(true);
        else qBonusItem();
      } else qNext();
    }
    function againQ() {
      if (resolved("quema", Q.won)) return afterWin();
      if (window.FS_RANK) FS_RANK.play("quema", () => {
        resetQuema();
        setMode("quema");
      });
      else resetQuema();
    }
    function updateQuema() {
      Q.t++;
      if (Q.flash > 0) Q.flash = Math.max(0, Q.flash - 0.07);
      if (Q.hitf > 0) Q.hitf--;
      if (Q.msgT > 0) Q.msgT--;
      if (Q.press) {
        Q.press.n--;
        if (Q.press.n <= 0) Q.press = null;
      }
      Q.sparks = Q.sparks.filter((p) => ++p.age < 44);
      if (Q.st === "ready") {
        if (Q.t % 50 === 1 && 3 - Math.floor(Q.t / 50) > 0) sfx("tick");
        if (Q.t >= 150) {
          Q.st = "run";
          Q.t = 0;
          sfx("go");
          qNext();
        }
        return;
      }
      if (Q.st === "over") return;
      if (Q.st === "run") {
        Q.fuel = Math.max(0, Q.fuel - 0.0006);
        if (Q.fuel <= 0) return qEnd(false);
      }
      const c = Q.cur;
      if (!c) return;
      c.u++;
      if (c.ph === "go" && c.u >= c.w1) {
        c.ph = "pick";
        c.u = 0;
      } else if (c.ph === "pick" && c.u >= 8) {
        c.ph = "carry";
        c.u = 0;
        if (c.kind !== "grammy") Q.taken[c.kind]++;
        else if (c.fake) Q.sTaken = true;
        else Q.gTaken = true;
      } else if (c.ph === "carry" && c.u >= c.walk) {
        c.ph = "wait";
        c.u = 0;
      } else if (c.ph === "wait" && c.u >= c.grace) {
        c.at = Object.assign({}, qPos(c), { walk: false, arms: true });
        c.ph = "drop";
        c.u = 0;
        if (!c.bonus) {
          Q.bad++;
          Q.hitf = 14;
          sfx("hit");
        }
        qMsg("TARDE", true);
      } else if (c.ph === "fly" && c.u >= 20) {
        qJudge(c, true);
        Q.sparks.push({ age: 0, dec: c.fake, big: c.kind === "grammy", seed: Q.k });
        c.ph = "rest";
        c.u = 0;
      } else if (c.ph === "rest" && c.u >= 8) qAfter();
      else if (c.ph === "drop" && c.u >= 24) qAfter();
    }

    function drawQuema() {
      const c = Q.cur,
        t = Q.t;
      const bar = clamp01(Q.n / QN);
      let chr = c ? qPos(c) : { x: Q.prev[0], y: Q.prev[1], s: Q.prev[2] };
      const over = Q.st === "over";
      if (over && Q.won) chr = { x: 132, y: 140, s: 1.8, walk: false, jump: Math.abs(Math.sin(t / 9)) * 8 };
      if (over && !Q.won) chr = { x: Q.prev[0], y: Q.prev[1], s: Q.prev[2] };
      let F = Math.max(0.25, 0.3 + 0.7 * Q.fuel + 0.8 * bar + 0.5 * Q.flash - (Q.hitf > 0 ? 0.3 : 0));
      if (over && !Q.won) F = Math.max(0.08, F * (1 - clamp01(t / 90) * 0.95));
      Q.bar = bar;

      B.fr(0, 0, W, H, "#06030d");
      for (let i = 0; i < 50; i++) if ((f + i * 11) % 90 < 70) B.fr(rnd(i, 51) * W, rnd(i, 52) * 70, 1, 1, "#c9b8ff");
      B.fr(0, 126, W, H - 126, "#140a0c");
      B.fr(0, 126, W, 2, "#2a1410");
      const gl = bctx.createRadialGradient(FX, FY - 20, 6, FX, FY - 20, 150 + 60 * F);
      gl.addColorStop(0, `rgba(255,150,50,${0.38 + 0.2 * F})`);
      gl.addColorStop(1, "rgba(255,90,20,0)");
      bctx.fillStyle = gl;
      bctx.fillRect(0, 0, W, H);

      const order = { heart: Q.seq.filter((g) => g.kind === "heart").map((g) => g.fake), hat: Q.seq.filter((g) => g.kind === "hat").map((g) => g.fake) };
      const isDec = (kind, i) => (i < order[kind].length ? order[kind][i] : false);
      heartPile.forEach((o, i) => i >= Q.taken.heart && spr(isDec("heart", i) ? dHeartSp : heartSp, o.x, o.y, 1.5, false));
      hatPile.forEach((o, i) => i >= Q.taken.hat && spr(isDec("hat", i) ? dHatSp : hatSp, o.x, o.y, 1.5, false));

      if (Q.st === "bonus" && !Q.gTaken) {
        bctx.globalAlpha = 0.16;
        for (let y = 40; y < 168; y += 2) B.fr(131 - (8 + (y - 40) * 0.25), y, (8 + (y - 40) * 0.25) * 2, 2, "#fff1b8");
        bctx.globalAlpha = 1;
        B.fr(102, 168, 58, 8, "#3a2a40");
        B.fr(100, 166, 62, 3, "#6a4a70");
        if (!Q.sTaken) spr(dGramSp, 118, 168 - Math.sin(f / 10 + 2) * 1.5, 2.2, false);
        spr(gramSp, 144, 168 - Math.sin(f / 10) * 1.5, 2.2, false);
        if (f % 20 < 10) B.fr(148, 134, 2, 2, "#fff");
      }

      fire(F);

      const step = chr.walk ? Math.floor(f / 6) % 2 : chr.jump ? 1 : 0;
      spr(runner[step], chr.x, chr.y - (chr.jump || 0), chr.s, true, chr.y);

      if (c) {
        const sp = c.kind === "heart" ? (c.fake ? dHeartSp : heartSp) : c.kind === "hat" ? (c.fake ? dHatSp : hatSp) : c.fake ? dGramSp : gramSp;
        const base = c.kind === "grammy" ? 1.4 : 1.5;
        if (c.ph === "carry" || c.ph === "wait") {
          const k = chr.s / 2.6;
          spr(sp, chr.x, chr.y - 17 * chr.s - 1, base * k + 0.4, false);
        } else if (c.ph === "fly") {
          const p = c.u / 20,
            fx = lerp(chr.x, FX, ease(p)),
            fy = lerp(chr.y - 20 * chr.s, FY - 18, p) - Math.sin(Math.PI * p) * 40;
          spr(sp, fx, fy + 8, base * (1 - 0.35 * p), false);
        } else if (c.ph === "drop") {
          const p = c.u / 24,
            hx = chr.x,
            hy = chr.y - 17 * chr.s;
          if (p < 0.45) {
            bctx.globalAlpha = 1 - p / 0.45;
            spr(sp, hx, hy, 1.5, false);
            bctx.globalAlpha = 1;
          }
          for (let q = 0; q < 7; q++) {
            const an = (q / 7) * Math.PI * 2 + 0.5;
            bctx.globalAlpha = 0.55 * (1 - p);
            B.disc(Math.round(hx + Math.cos(an) * (4 + p * 14)), Math.round(hy - 4 - p * 16 + Math.sin(an) * (3 + p * 8)), Math.round(4 + p * 7), q % 2 ? "#6a6068" : "#4a4248");
          }
          bctx.globalAlpha = 1;
          if (c.u < 14 && f % 12 < 9) B.glyph(["##.", "..#", ".#.", "...", ".#."], chr.x - 3, chr.y - 17 * chr.s - 18, "#ffe45c", 2);
        }
      }

      Q.sparks.forEach((p) => {
        const u = p.age,
          n = p.big ? 40 : p.dec ? 10 : 14;
        for (let i = 0; i < n; i++) {
          const an = (i / n) * Math.PI * 2 + p.seed,
            sp2 = 1.4 + rnd(i, p.seed) * 2.2;
          B.fr(FX + Math.cos(an) * sp2 * u, FY - 20 + Math.sin(an) * sp2 * u * 0.9 + u * u * 0.03, 2, 2, p.dec ? (i % 2 ? "#6a6068" : "#3a3238") : i % 2 ? "#ffd34d" : "#ff7a1f");
        }
      });

      if (over && !Q.won) {
        bctx.globalAlpha = Math.min(0.5, t / 120);
        B.fr(0, 0, W, H, "#000");
        bctx.globalAlpha = 1;
      }
      if (over && Q.won) {
        for (let i = 0; i < 70; i++) {
          const cx = rnd(i, 61) * W,
            cy = ((t * (0.8 + rnd(i, 62)) + rnd(i, 63) * 200) % 200) - 15;
          B.fr(cx + Math.sin(t / 12 + i) * 6, cy, 3, 3, ["#ffd34d", "#ff4fa3", "#5be3ff", "#9dff6a"][i % 4]);
        }
      }
    }

    function hudQ() {
      const c = M.c,
        cx = (t, s) => Math.round((W - M.tw(t, s)) / 2);
      c.fillStyle = "rgba(10,4,24,.6)";
      c.fillRect(4, 4, 80, 54);
      c.drawImage(heartSp, 8, 6, heartSp.width, heartSp.height);
      M.text("X" + Q.cnt.heart, 24, 9, "#ffd9d9", 1);
      c.drawImage(hatSp, 8, 20, hatSp.width, hatSp.height);
      M.text("X" + Q.cnt.hat, 24, 23, "#bffcf5", 1);
      M.text("FALLOS", 8, 35, "#ffb3b3", 1);
      for (let i = 0; i < 5; i++) {
        M.fr(40 + i * 8, 34, 7, 7, i < Q.bad ? "#ff3b3b" : "#3a2a2a");
        if (i < Q.bad) M.text("X", 41 + i * 8, 35, "#fff", 1);
      }
      M.text("RAPIDO", 8, 47, Q.sp >= 6 ? "#ff6a6a" : "#ffe9a8", 1);
      for (let i = 0; i < 6; i++) M.fr(40 + i * 7, 47, 6, 5, i < Q.sp ? mixHex("#ffd34d", "#ff3b1a", i / 5) : "#3a2a2a");
      const bw = 96,
        bx = Math.round((W - bw) / 2);
      c.fillStyle = "rgba(10,4,24,.6)";
      c.fillRect(bx - 4, 4, bw + 8, 17);
      M.text("QUEMA", bx, 6, "#ffd9f0", 1);
      M.fr(bx, 14, bw, 5, "#2a1a1a");
      M.fr(bx, 14, Math.round(bw * Q.bar), 5, mixHex("#ffd34d", "#ff3b1a", Q.bar));
      c.drawImage(gramSp, bx + bw - 10, 4, gramSp.width * 0.7, gramSp.height * 0.7);
      const fw = 90,
        fx = Math.round((W - fw) / 2),
        low = Q.fuel < 0.25 && f % 16 < 8;
      c.fillStyle = "rgba(10,4,24,.6)";
      c.fillRect(fx - 4, 25, fw + 8, 17);
      M.text("FUEGO", fx, 27, low ? "#ff6a6a" : "#ffd9f0", 1);
      M.fr(fx, 35, fw, 5, "#2a1a1a");
      M.fr(fx, 35, Math.round(fw * Q.fuel), 5, mixHex("#ff3b1a", "#ffd34d", Q.fuel));
      if (Q.flash > 0) {
        c.fillStyle = `rgba(255,220,150,${Q.flash * 0.3})`;
        c.fillRect(0, 0, W, H);
      }
      if (Q.hitf > 0) {
        c.fillStyle = `rgba(255,30,30,${0.28 * (Q.hitf / 14)})`;
        c.fillRect(0, 0, W, H);
      }
      if (Q.msgT > 0 && Q.st !== "over") {
        M.text(Q.msg, cx(Q.msg, 3) + 1, 61, "#000", 3);
        M.text(Q.msg, cx(Q.msg, 3), 60, Q.msgBad ? "#ff4a4a" : "#9dff6a", 3);
      }
      if (Q.st === "bonus" && f % 40 < 28 && Q.cur && (Q.cur.ph === "go" || Q.cur.ph === "pick")) {
        const b = "BONUS - QUEMA EL GRAMMY";
        M.text(b, cx(b, 2) + 1, 41, "#000", 2);
        M.text(b, cx(b, 2), 40, "#ffd34d", 2);
      }
      if (Q.st === "run" || Q.st === "bonus") {
        const pr = (burn) => Q.press && Q.press.burn === burn;
        c.fillStyle = pr(false) ? "rgba(190,200,220,.8)" : "rgba(10,4,24,.55)";
        c.fillRect(6, 84, 64, 24);
        c.fillStyle = pr(true) ? "rgba(255,170,60,.9)" : "rgba(10,4,24,.55)";
        c.fillRect(W - 70, 84, 64, 24);
        M.text("SOLTAR", 38 - Math.round(M.tw("SOLTAR", 1) / 2), 93, "#dfe6f5", 1);
        M.text("QUEMAR", W - 38 - Math.round(M.tw("QUEMAR", 1) / 2), 93, "#ffd34d", 1);
      }
      if (Q.st === "ready") {
        const n = 3 - Math.floor(Q.t / 50),
          tt = n > 0 ? String(n) : "YA";
        c.fillStyle = "rgba(10,4,24,.6)";
        c.fillRect(40, 44, W - 80, 70);
        M.text(tt, cx(tt, 5), 52, "#ffe45c", 5);
        const l1 = "QUEMA LO BUENO - SUELTA LO FALSO",
          l2 = "TOCA EL LADO IZQUIERDO O DERECHO";
        M.text(l1, cx(l1, 1), 90, "#ffffff", 1);
        M.text(l2, cx(l2, 1), 102, "#ffd9f0", 1);
      }
      if (Q.st === "over" && Q.t > 20) {
        const sub = Q.won ? (Q.bonus ? "FUEGO ENCENDIDO Y GRAMMY QUEMADO" : "LLENASTE LA BARRA DE FUEGO") : Q.bad >= 5 ? "5 FALLOS" : "SE APAGO EL FUEGO",
          ln = "QUEMADOS " + Q.n + " - FALLOS " + Q.bad + " - RENDIMIENTO " + Q.perf;
        let pl = "";
        if (Q.rk === "ranked") pl = !Q.ptsDone ? "..." : Q.pts != null ? "+" + Q.pts + " PUNTOS" : "SIN PUNTOS";
        else pl = "MODO NORMAL - NO SUMA PUNTOS";
        resultBox(Q.won, sub, ln, pl, Q.t > 50 && (Q.rk !== "ranked" || Q.ptsDone) && f % 60 < 40 ? rt("quema", Q.won) : "", true);
      }
    }

    /* =====================  SALTA EN EL AVIÓN (solo Ca7riel)  ===================== */
    const caDef = CHARACTERS.find((c) => c.id === "ca7riel");
    const caImg = FEETS.map((ft) => buildSprite(CA_ROWS.concat([ft]), { ...BASE_PAL, ...caDef.start.pal }, false));
    const pacoDef = CHARACTERS.find((c) => c.id === "paco");
    const pacoImg = buildSprite(PACO_ROWS.concat([FEETS[0]]), { ...BASE_PAL, ...pacoDef.start.pal }, false);
    const pacoFull = pacoImg;
    const ATTF = [
      "...HHHH...", "..HHHHHH..", ".HHHHHHHH.", ".HHSSSSHH.", ".HSESSESH.", ".HSSSSSSH.", "..HSMMSH..", "...SSSS...",
      "..NNRRNN..", ".NNNRRNNN.", ".NNNNNNNN.", ".NNNNNNNN.", "..NN..NN..", "..SS..SS..", "..KK..KK..",
    ];
    const ATTB = [
      "...HHHH...", "..HHHHHH..", ".HHHHHHHH.", ".HHHHHHHH.", ".HHHHHHHH.", "..HHHHHH..", "...SSSS...", "..NNNNNN..",
      ".NNNNNNNN.", ".NNNNNNNN.", ".NNNNNNNN.", "..NNNNNN..", "..NN..NN..", "..SS..SS..", "..KK..KK..",
    ];
    const attPal = { ...BASE_PAL, H: "#4a2a1a", M: "#c8352b", N: "#1d2a5c", R: "#d9322b", K: "#111114" };
    const attLook = buildSprite(ATTF, attPal, false); // de frente: te ve
    const attAway = buildSprite(ATTB, attPal, false); // de espaldas: no te ve
    const JL = 24,
      GOAL = 10,
      AV_TIME = 45 * 50;
    const AZ0 = 80,
      AHZ = 70,
      AGY = 172,
      ALW = 56,
      AWX = 2.5,
      AEND = 262;
    const Z = { st: "ready", t: 0, ph: "away", pt: 0, pl: 90, cyc: 0, n: 0, lives: 3, jt: 0, hit: -1, cd: 0, win: false, lose: false, to: false, tt: 0, air: 0, perf: 0, rk: null, pts: null, ptsDone: false };
    function resetAvion() {
      Object.assign(Z, { st: "ready", t: 0, ph: "away", pt: 0, pl: 90, cyc: 0, n: 0, lives: 3, jt: 0, hit: -1, cd: 0, win: false, lose: false, to: false, tt: 0, air: 0, perf: 0, rk: null, pts: null, ptsDone: false });
    }
    function endAvion(won) {
      Z.st = "over";
      Z.win = won;
      if (won) run.won.avion = true;
      Z.lose = !won;
      Z.tEnd = Z.t;
      Z.tt = 0;
      Z.jt = 0;
      Z.perf = won ? Math.round((100 + (Z.lives / 3) * 100) / 2) : 0;
      Z.rk = window.FS_RANK ? FS_RANK.mode() : null;
      sfx(won ? "win" : "lose");
      if (window.FS_RANK)
        rankDone({ perf: Z.perf, won }).then(
          (r) => {
            Z.pts = r ? r.points : null;
            if (r) run.pts += r.points;
            Z.ptsDone = true;
          },
          () => (Z.ptsDone = true),
        );
      else Z.ptsDone = true;
    }
    function jumpA() {
      if (Z.st === "over") {
        if (Z.tt > (Z.lose || Z.to ? 90 : 60) && (Z.rk !== "ranked" || Z.ptsDone)) againA();
        return;
      }
      if (Z.st !== "run" || Z.jt > 0 || Z.cd > 0) return;
      Z.jt = 1;
      sfx("jump");
      if (Z.ph === "look") caughtA();
    }
    function caughtA() {
      Z.jt = 0;
      Z.lives--;
      Z.hit = 0;
      Z.cd = 40;
      sfx("hit");
      if (Z.lives <= 0) endAvion(false);
    }
    function againA() {
      if (resolved("avion", Z.win)) return afterWin();
      if (window.FS_RANK) FS_RANK.play("avion", () => {
        resetAvion();
        setMode("avion");
      });
      else resetAvion();
    }
    function updateAvion() {
      Z.t++;
      if (Z.hit >= 0) Z.hit = Z.hit < 60 ? Z.hit + 1 : -1;
      if (Z.cd > 0) Z.cd--;
      if (Z.st === "ready") {
        if (Z.t % 50 === 1 && 3 - Math.floor(Z.t / 50) > 0) sfx("tick");
        if (Z.t >= 150) {
          Z.st = "run";
          Z.t = 0;
          Z.ph = "away";
          Z.pt = 0;
          Z.pl = 100;
          sfx("go");
        }
        return;
      }
      if (Z.st === "over") {
        Z.tt++;
        return;
      }
      if (Z.t >= AV_TIME) {
        Z.to = true;
        endAvion(false);
        return;
      }
      Z.pt++;
      if (Z.pt >= Z.pl) {
        if (Z.ph === "away") {
          Z.ph = "warn";
          Z.pl = Math.max(12, Math.round(8 + Math.random() * 18 - Z.cyc * 0.6));
          Z.fake = Math.random() < 0.2;
        } else if (Z.ph === "warn") {
          if (Z.fake) {
            Z.fake = false;
            Z.ph = "away";
            Z.pl = 26 + Math.floor(Math.random() * 70);
          } else {
            Z.ph = "look";
            Z.pl = 30 + Math.floor(Math.random() * (40 + Z.cyc * 6));
            if (Z.jt > 0) {
              caughtA();
              if (Z.st === "over") return;
            }
          }
        } else {
          Z.ph = "away";
          Z.cyc++;
          Z.pl = 28 + Math.floor(Math.random() * Math.max(40, 150 - Z.cyc * 10));
        }
        Z.pt = 0;
      }
      if (Z.jt > 0) {
        Z.jt++;
        if (Z.jt > JL) {
          Z.jt = 0;
          Z.cd = 14;
          Z.n++;
          sfx("bottle");
          if (Z.n >= GOAL) endAvion(true);
        }
      }
    }

    const aproj = (zr, lat) => {
      const p = 1 / (1 + zr / AZ0);
      return { p, x: 160 + lat * ALW * p, y: AHZ + (AGY - AHZ) * p };
    };
    const ashade = (c, p) => mixHex(c, "#000000", Math.min(0.55, Math.max(0, (1 - Math.min(1, p)) * 0.6)));
    const SKIN = ["#f2c9a0", "#d9a074", "#a8744e", "#f6d6b8"],
      SHIRT = ["#c8352b", "#2fb35e", "#e8c23a", "#5be3ff", "#ff7ac8", "#8a6ae0"],
      HAIRC = ["#2a1a12", "#d9b13a", "#6a3a22", "#9a9aa8"];

    // Paco en un asiento, mirando a Ca7riel: se ríe si ganas y se enoja si pierdes
    function drawPaco(x, by, p) {
      const sp = Math.max(2, Math.round(4.4 * p)),
        laugh = Z.win,
        angry = Z.lose || Z.to;
      const dx = x - 6 * sp,
        dy = by - 13 * sp;
      const cx = (c) => dx + (c + 1) * sp,
        cy = (r) => dy + (r + 1) * sp;
      const OUT = "#3a3146";
      if (laugh) {
        // gana: levanta los brazos (sin tocar su cara) y mira hacia adelante
        const line = (x1, y1, x2, y2, wd, col) => {
          for (let i = 0; i <= 24; i++) {
            const t2 = i / 24;
            B.fr(lerp(x1, x2, t2) - wd / 2, lerp(y1, y2, t2) - wd / 2, wd, wd, col);
          }
        };
        const arm = (sx, ex) => {
          const x1 = cx(sx),
            y1 = cy(8.4),
            x2 = cx(ex),
            y2 = cy(1.6);
          line(x1, y1, x2, y2, 1.8 * sp + 2, OUT);
          line(x1, y1, x2, y2, 1.8 * sp, "#5a2a18");
          B.fr(x2 - 1.1 * sp - 1, y2 - 1.9 * sp - 1, 2.2 * sp + 2, 2.2 * sp + 2, OUT);
          B.fr(x2 - 1.1 * sp, y2 - 1.9 * sp, 2.2 * sp, 2.2 * sp, "#f2c9a0"); // mano
        };
        arm(2.2, -0.6);
        arm(7.8, 10.6);
        bctx.drawImage(pacoImg, 0, 0, 12, 8, Math.round(dx), Math.round(dy), 12 * sp, 8 * sp); // cabeza
        bctx.drawImage(pacoImg, 3, 8, 6, 5, Math.round(dx + 3 * sp), Math.round(dy + 8 * sp), 6 * sp, 5 * sp); // torso
      } else {
        bctx.drawImage(pacoImg, 0, 0, 12, 13, Math.round(dx), Math.round(dy), 12 * sp, 13 * sp);
      }
      // ojos con blanco, en la fila de los lentes. Pupilas: a Ca7riel (derecha) o hacia adelante (centradas)
      const px = angry ? 1 : laugh ? 0 : Z.air > 2 ? 1 : 0; // 1 = mira de lado (a Ca7riel) · 0 = mira hacia adelante
      for (const e of [2, 5]) {
        B.fr(cx(e), cy(4), 3 * sp, sp, "#ffffff");
        B.fr(cx(e + 1 + px), cy(4), sp, sp, "#2d2430");
      }
      // boca chiquita: sonrisa leve si ganas, hacia abajo si pierdes
      if (laugh || angry) {
        const hh = Math.max(1, 0.5 * sp),
          up = laugh ? 5.0 : 5.5,
          mid = laugh ? 5.5 : 5.0,
          mc = laugh ? "#9a5a48" : "#2a0a12";
        B.fr(cx(3.5), cy(up), sp, hh, mc);
        B.fr(cx(5.5), cy(up), sp, hh, mc);
        B.fr(cx(4.5), cy(mid), sp, hh, mc);
      }
    }

    function cabin() {
      const FH = AGY - AHZ,
        pe = 1 / (1 + AEND / AZ0);
      B.fr(0, 0, W, H, "#0e0c1a");
      // techo y piso (en perspectiva, hasta el fondo de la cabina)
      for (let y = 0; y < AHZ; y++) {
        const p = (AHZ - y - 0.5) / FH;
        if (p < pe) continue;
        const z = AZ0 * (1 / p - 1);
        B.fr(0, y, W, 1, ashade("#e8e2d4", p * 1.3));
        const half = ALW * 0.55 * p;
        if (z % 36 < 10) B.fr(160 - half, y, half * 2, 1, "#fffbe8");
        B.fr(160 - ALW * AWX * p, y, 1, 1, "#bdb5a2");
      }
      for (let y = AHZ; y < H; y++) {
        const p = (y - AHZ + 0.5) / FH;
        if (p < pe) continue;
        const z = AZ0 * (1 / p - 1),
          q = p * 1.3;
        B.fr(0, y, W, 1, ashade("#26346a", q));
        const cell = Math.floor(z / 14) & 1;
        const half = ALW * 0.55 * p;
        B.fr(160 - half, y, half * 2, 1, ashade(cell ? "#4a5a8e" : "#425286", q));
        for (const sd of [-1, 1]) if (z % 24 < 4) B.fr(160 + sd * (half + 2 * p), y, Math.max(1, 2 * p), 1, "#ffd34d"); // luces del piso
      }
      // paredes: ventanas arriba abajo, compartimentos de equipaje arriba
      for (let x = 0; x < W; x++) {
        const dx = x - 160,
          p = Math.abs(dx) / (AWX * ALW);
        if (p < pe) continue;
        const z = AZ0 * (1 / p - 1),
          top = AHZ - FH * p,
          bot = AHZ + FH * p,
          h = bot - top,
          at = (tt) => bot - tt * h,
          col = (c) => ashade(c, p * 1.3);
        B.fr(x, top, 1, h, col("#d9d1bd"));
        B.fr(x, at(0.3), 1, h * 0.3, col("#b8af9a"));
        B.fr(x, at(1), 1, h * 0.24, col("#f4efe6"));
        if (z % 32 < 1.5) B.fr(x, at(1), 1, h * 0.24, col("#cfc8b8"));
        B.fr(x, at(0.76), 1, Math.max(1, h * 0.03), col("#9a927e"));
        const w = z % 32;
        if (w > 8 && w < 24) {
          const edge = w < 10 || w > 22;
          B.fr(x, at(0.68), 1, h * 0.26, col(edge ? "#9a927e" : "#7ab6f0"));
          if (!edge && Math.sin(z * 0.35 + f * 0.04) > 0.4) B.fr(x, at(0.6), 1, h * 0.1, "#ffffff");
        }
      }
      // fondo: la cocinita (galley) con cortina
      const xe = ALW * AWX * pe,
        ye = AHZ - FH * pe,
        ye2 = AHZ + FH * pe;
      B.fr(160 - xe, ye, xe * 2, ye2 - ye, "#8a8f9c");
      B.fr(160 - xe, ye, xe * 2, 3, "#cfd3dc");
      B.fr(160 - xe * 0.8, ye + 6, xe * 0.8 * 2, ye2 - ye - 8, "#5a2a6a");
      for (let k = -4; k <= 4; k++) B.fr(160 + k * 6.5, ye + 6, 2, ye2 - ye - 8, "#6e3a80");
      B.fr(150, ye + 2, 20, 3, f % 60 < 40 ? "#ffe45c" : "#8a7a2a");
      // asientos (los vemos por detrás), con pasajeros
      const items = [];
      for (let i = 0; i < 8; i++) for (const sd of [-1, 1]) for (const k of [0, 1]) items.push({ zr: 14 + i * 31, lat: sd * (0.92 + k * 0.62), i, k, sd });
      items.forEach((o) => (o.paco = o.i === 0 && o.sd < 0 && o.k === 1)); // primer asiento, lado izquierdo, junto a la ventana
      items.sort((a1, b1) => b1.zr - a1.zr);
      items.forEach((o) => {
        const { p, x, y } = aproj(o.zr, o.lat);
        const w = 0.56 * ALW * p,
          h = 30 * p,
          sh = (c) => ashade(c, p * 1.2);
        if (o.paco) drawPaco(x, y - h + 5 * p, p);
        B.fr(x - w / 2, y - h, w, h, sh("#2a4a8a"));
        B.fr(x - w / 2, y - h, w, Math.max(1, 2 * p), sh("#3a5aa0"));
        B.fr(x - w * 0.42, y - h - 6 * p, w * 0.84, 8 * p, sh("#f4f0e6"));
        const has = !o.paco && rnd(o.i * 5 + o.k + (o.sd > 0 ? 7 : 0), 91) > 0.35;
        if (has) {
          const hc = HAIRC[(o.i + o.k + (o.sd > 0 ? 1 : 0)) % 4];
          B.disc(Math.round(x), Math.round(y - h - 11 * p), Math.max(2, Math.round(6 * p)), sh(hc));
          B.fr(x - w * 0.5, y - h - 4 * p, w, 4 * p, sh(SHIRT[(o.i * 2 + o.k) % 6]));
        }
      });
    }

    /* ---- Final de PERDER en el avion: escena del aeropuerto (Paco, el de la gorra, Ca7riel, y policias de espaldas) ---- */
    const CAPGUY_ROWS = [
      "...MMMMM..", "..MMMMMMM.", "mmmMMMMMMM", "..SSSSSHH.", ".SSESSSSH.", "..SSSSSS..", "...KKKK...", ".KKKKKKKK.",
      "KKKKwKKKKK", "KKKKwwKKKK", "SKKKKKKKKS", ".KKKKKKKK.", ".KKKKKKKK.", "..jj..jj..", "..jj..jj..",
    ];
    const capGuyImg = buildSprite(CAPGUY_ROWS.concat([FEETS[0]]), { ...BASE_PAL, M: "#b04a58", m: "#7a2a38", H: "#3a2a22", K: "#16161c", w: "#e8e8f0", j: "#3a4a6a", E: "#1d1d24" }, false);
    const CA_AERO = [
      CA_ROWS[0], CA_ROWS[1], CA_ROWS[2], CA_ROWS[3], CA_ROWS[4], CA_ROWS[5],
      "..QQSSQQ..", ".QqQSSQqQ.", "QQqQSSQqQQ", "QQQqQQqQQQ", "QQQbQQbQQQ", "QQQQQQQQQQ", ".QQQQQQQQ.", ".QQqQQqQQ.", "..kk..kk..",
    ];
    const caAeroImg = buildSprite(CA_AERO.concat([FEETS[0]]), { ...BASE_PAL, ...caDef.start.pal, C: "#2a1c16", c: "#1a110d", H: "#2a1c16", Q: "#f1ead8", q: "#cfc5a6", b: "#7a6a52", k: "#2a2a34", F: "#2a2a34" }, false);

    function copBack(cx, top, k, skin, blink) {
      const X = (u) => Math.round(cx + u * k),
        Y = (u) => Math.round(top + u * k);
      const R = (x0, y0, x1, y1, c) => B.fr(X(x0), Y(y0), Math.max(1, X(x1) - X(x0)), Math.max(1, Y(y1) - Y(y0)), c);
      R(-14, 10.5, -10.5, 40, "#1a2540"); // mangas
      R(10.5, 10.5, 14, 40, "#16203a");
      R(-13.6, 40, -10.8, 43.4, skin); // manos
      R(10.8, 40, 13.6, 43.4, skin);
      R(-11, 9.5, 11, 70, "#1e2a4a"); // torso / pantalon
      R(6, 10, 11, 70, "#18223d");
      R(-11.5, 9, -5.5, 11, "#34467a"); // hombreras
      R(5.5, 9, 11.5, 11, "#34467a");
      R(-11.5, 10.6, -5.5, 11.1, "#d8b24a");
      R(5.5, 10.6, 11.5, 11.1, "#d8b24a");
      R(-4.2, 8.6, 4.2, 10, "#10182c"); // cuello de la camisa
      R(-2.6, 7, 2.6, 9, skin); // cuello
      R(-4.3, 3.8, 4.3, 8, skin); // cabeza
      R(-5, 5, -4.3, 7, skin);
      R(4.3, 5, 5, 7, skin);
      R(-4.3, 3.8, 4.3, 5.2, "#241812"); // pelo corto
      R(-6, 0, 6, 3.6, "#141c30"); // gorra de policia
      R(-6, 0, 6, 0.7, "#2a3a74");
      for (let i = 0; i < 13; i++) R(-6.5 + i, 3.6, -5.5 + i, 4.8, i % 2 ? "#ffffff" : "#1f3f9a"); // franja a cuadros
      R(-11, 13, 11, 14, "#aab4c6"); // franja reflectante
      R(-9, 15, 9, 21.4, "#0e1526");
      const sc = k >= 3 ? 2 : 1,
        tw = B.tw("POLICIA", sc);
      B.text("POLICIA", Math.round(cx - tw / 2), Y(15) + Math.round((6.4 * k - 5 * sc) / 2), "#ffe45c", sc);
      R(-11, 22.4, 11, 23.2, "#aab4c6");
      R(7, 10.5, 10, 14.8, "#08080c"); // radio en el hombro
      R(9, 3, 9.7, 10.5, "#08080c");
      if (blink) R(7.4, 11, 8.6, 12, "#ff3a3a");
      R(-13.6, 12.6, -11, 15.4, "#ffd34d"); // parche
      R(-13.1, 13.1, -11.5, 14.9, "#2a3a8a");
      R(-11, 41, 11, 43.6, "#08080c"); // cinturon
      R(-2.4, 43.6, 2.4, 47, "#c0c6d0"); // esposas
      R(-1, 44.4, 1, 46, "#6a7080");
      R(-9, 43.6, -5, 50, "#0c0c12");
      R(7, 43.6, 12, 54, "#0c0c12"); // pistolera
    }

    function drawAero(u) {
      const sway = (a, b) => Math.round(Math.sin(u / 50 + b) * a);
      // camara en mano: temblor muy leve
      const camx = Math.sin(u / 37) * 1.2,
        camy = Math.sin(u / 29) * 0.8;
      B.fr(0, 0, W, H, "#dfe8f0");
      bctx.save();
      bctx.translate(camx, camy);
      // vidrios de la puerta (afuera, muy luminoso)
      B.fr(-4, 0, 196, 140, "#eef4f8");
      for (let i = 0; i < 6; i++) {
        bctx.globalAlpha = 0.5;
        B.fr(8 + i * 34 + Math.sin(u / 90 + i) * 2, 12, 9, 126, "#ffffff");
        bctx.globalAlpha = 1;
      }
      B.fr(84, 12, 3, 128, "#6a5a4a"); // divisor de las hojas
      B.fr(-4, 0, 196, 12, "#3a2a1e"); // dintel
      B.fr(-4, 11, 196, 1, "#6a5240");
      B.fr(188, 0, 22, 150, "#4a3828"); // pilar
      B.fr(188, 0, 2, 150, "#6a5240");
      // pared de la derecha con pantalla
      B.fr(210, 0, 114, 140, "#e4ecf2");
      B.fr(224, 66, 34, 26, "#2a3a50");
      B.fr(226, 68, 30, 22, "#4a7ab0");
      B.fr(228, 72, 14, 2, "#cfe2f4");
      B.fr(228, 77, 20, 2, "#cfe2f4");
      B.fr(210, 120, 114, 2, "#b8c2cc");
      // luz lenta de patrulla reflejada en el vidrio (muy suave)
      const pul = Math.sin(u / 45);
      bctx.globalAlpha = 0.07 * Math.abs(pul);
      B.fr(0, 12, 188, 128, pul > 0 ? "#3a5aff" : "#ff3a3a");
      bctx.globalAlpha = 1;
      // piso
      B.fr(0, 136, W, 48, "#c9d2dc");
      for (let x = -10; x < W + 40; x += 36) B.fr(x, 136, 1, 48, "#b4bfcc");
      B.fr(0, 136, W, 1, "#a9b4c2");
      // sombras en el piso
      bctx.globalAlpha = 0.22;
      for (const sx of [36, 160, 250]) B.disc(sx, 136, 24, "#4a5a70");
      bctx.globalAlpha = 1;
      // los tres: Paco (izq.), el de la gorra (centro), Ca7riel (der.)
      const s = 5,
        top = 44;
      const put = (img, cx, ph) => bctx.drawImage(img, Math.round(cx - 6 * s), top + Math.round(Math.sin(u / 40 + ph) * 0.8), 12 * s, 18 * s);
      put(pacoImg, 36, 0);
      put(capGuyImg, 160, 1.7);
      put(caImg[0], 250, 3.1); // Ca7riel con su ropa del juego
      // Ca7riel sostiene un barbijo celeste con las dos manos
      const my = top + 12 * s + 6;
      B.fr(250 - 13, my, 26, 11, "#8fd0ee");
      B.fr(250 - 13, my, 26, 2, "#c4e6f6");
      for (let i = 0; i < 4; i++) B.fr(250 - 11 + i * 6, my + 3, 4, 1, "#6aaed0");
      B.fr(250 - 17, my - 1, 5, 6, "#f2c9a0");
      B.fr(250 + 12, my - 1, 5, 6, "#f2c9a0");
      // policias de espaldas (primer plano)
      copBack(318, 44, 2.7, "#d9a982", u % 60 < 30);
      copBack(92, 37, 3.1, "#b07a55", u % 90 < 45);
      bctx.restore();
    }

    function drawAvion() {
      const t = Z.t,
        ph = Z.ph,
        aj = Z.jt > 0;
      const air = aj ? Math.sin(Math.PI * (Z.jt / JL)) * 32 : 0;
      Z.air = air;

      if (Z.lose && Z.tt >= 25) {
        drawAero(Z.tt - 25);
        bctx.globalAlpha = Math.max(0, 1 - (Z.tt - 25) / 12);
        B.fr(0, 0, W, H, "#000");
        bctx.globalAlpha = 1;
        return;
      }
      cabin();

      // azafata al fondo: de frente = te ve · de espaldas = no te ve
      const A2 = aproj(AEND - 24, 0),
        looking = ph === "look" || (ph === "warn" && t % 10 < 5),
        attImg = looking ? attLook : attAway,
        sa = 6.4 * A2.p,
        attBob = ph === "warn" ? (t % 6 < 3 ? -1 : 1) : 0;
      bctx.globalAlpha = 0.35;
      B.disc(Math.round(A2.x), Math.round(A2.y), Math.round(7 * A2.p * 2), "#000");
      bctx.globalAlpha = 1;
      bctx.drawImage(attImg, Math.round(A2.x - (attImg.width * sa) / 2), Math.round(A2.y - attImg.height * sa + sa + attBob), Math.round(attImg.width * sa), Math.round(attImg.height * sa));
      if (ph === "look") {
        bctx.fillStyle = "rgba(255,70,70,0.17)";
        bctx.beginPath();
        bctx.moveTo(A2.x, A2.y - 12 * sa * 0.5);
        bctx.lineTo(70, AGY + 8);
        bctx.lineTo(250, AGY + 8);
        bctx.closePath();
        bctx.fill();
      }
      if (ph === "warn") B.glyph(["#", "#", "#", ".", "#"], A2.x - 1, A2.y - 17 * sa - 8, "#ffe45c", 2);

      // Ca7riel (siempre, aunque hayas elegido a Paco): de frente, en medio del pasillo
      const shake = Z.hit >= 0 && Z.hit < 24 ? (Z.hit % 4 < 2 ? -2 : 2) : 0;
      const px = 160 + shake,
        s = 2.9;
      bctx.globalAlpha = 0.35;
      B.disc(px, AGY, Math.max(5, Math.round(18 - air * 0.18)), "#000");
      bctx.globalAlpha = 1;
      bctx.drawImage(caImg[air > 2 ? 1 : 0], Math.round(px - 6 * s), Math.round(AGY - air - 18 * s + 2), Math.round(12 * s), Math.round(18 * s));
      if (aj && Z.jt > JL - 6) {
        B.disc(px - 16, AGY - 1, 3, "#d8d0c0");
        B.disc(px + 16, AGY - 1, 3, "#d8d0c0");
      }
      if (ph === "look" && !aj && Z.hit < 0 && Z.st === "run") {
        const dy = (f / 3) % 10;
        B.fr(px + 19, AGY - 44 + dy, 2, 3, "#5be3ff"); // gotita de sudor
      }
      if (Z.hit >= 0 && Z.hit < 40 && f % 8 < 6) B.glyph(["#", "#", "#", ".", "#"], px - 2, AGY - 18 * s - air - 14, "#ff4a4a", 3);
      if (Z.win) {
        for (let i = 0; i < 70; i++) {
          const cx = rnd(i, 61) * W,
            cy = ((Z.tt * (0.8 + rnd(i, 62)) + rnd(i, 63) * 200) % 200) - 15;
          B.fr(cx + Math.sin(Z.tt / 12 + i) * 6, cy, 3, 3, ["#ffd34d", "#ff4fa3", "#5be3ff", "#9dff6a"][i % 4]);
        }
      }
      if (Z.lose) {
        bctx.globalAlpha = Math.min(1, Z.tt / 22);
        B.fr(0, 0, W, H, "#000");
        bctx.globalAlpha = 1;
      }
    }

    function avResults(sub) {
      const ln = "SALTOS " + Z.n + " - VIDAS " + Z.lives + " - RENDIMIENTO " + Z.perf;
      let pl = "";
      if (Z.rk === "ranked") pl = !Z.ptsDone ? "..." : Z.pts != null ? "+" + Z.pts + " PUNTOS" : "SIN PUNTOS";
      else pl = "MODO NORMAL - NO SUMA PUNTOS";
      const hint = Z.tt > (Z.lose || Z.to ? 90 : 60) && (Z.rk !== "ranked" || Z.ptsDone) && f % 60 < 40 ? rt("avion", Z.win) : "";
      resultBox(!!Z.win, sub, ln, pl, hint, !!Z.win);
    }

    function hudA() {
      const c = M.c;
      if (Z.st === "ready") {
        const n = 3 - Math.floor(Z.t / 50),
          tt = n > 0 ? String(n) : "YA",
          cx = (t2, sc) => Math.round((W - M.tw(t2, sc)) / 2);
        c.fillStyle = "rgba(10,4,24,.6)";
        c.fillRect(30, 44, W - 60, 70);
        M.text(tt, cx(tt, 5), 52, "#ffe45c", 5);
        const l1 = "SALTA CUANDO LA AZAFATA NO MIRA",
          l2 = "TOCA PARA SALTAR - " + GOAL + " SALTOS";
        M.text(l1, cx(l1, 1), 90, "#ffffff", 1);
        M.text(l2, cx(l2, 1), 102, "#ffd9f0", 1);
      }
      if (Z.lose && Z.tt >= 25) {
        avResults(Z.to ? "SE ACABO EL TIEMPO - TE ATRAPARON" : "TE ATRAPARON EN EL AEROPUERTO");
        return;
      }
      c.fillStyle = "rgba(10,4,24,.62)";
      c.fillRect(4, 28, 78, 40);
      if (Z.st === "run" || Z.st === "over") {
        const sl = Math.max(0, Math.ceil((AV_TIME - (Z.st === "over" ? Z.tEnd : Z.t)) / 50)),
          tl = "TIEMPO " + pad(sl);
        M.text(tl, 8, 60, sl <= 10 && f % 30 < 20 ? "#ff4a4a" : "#ffffff", 1);
      }
      for (let i = 0; i < 3; i++) M.glyph(HEART, 8 + i * 9, 32, i < Z.lives ? "#ff4fa3" : "#4a2a3a", 1);
      M.text("SALTOS " + pad(Z.n), 8, 41, "#ffe9a8", 1);
      for (let i = 0; i < GOAL; i++) M.fr(8 + i * 7, 50, 6, 5, i < Z.n ? "#9dff6a" : "#2a3a2a");
      // semáforo de la azafata
      const col = Z.ph === "look" ? "#ff3b3b" : Z.ph === "warn" ? "#ffd34d" : "#4be36a",
        txt = Z.ph === "look" ? "TE MIRA" : Z.ph === "warn" ? "CUIDADO" : "NO MIRA";
      const bw = 52,
        bx = Math.round((W - bw) / 2);
      if (!Z.win && !Z.lose && !Z.to) {
        c.fillStyle = "rgba(10,4,24,.7)";
        c.fillRect(bx - 4, 30, bw + 8, 17);
        M.disc(bx + 6, 38, 4, col);
        M.text(txt, bx + 14, 35, col, 1);
      }
      if (Z.hit >= 0 && Z.hit < 45) {
        c.fillStyle = `rgba(200,0,0,${0.25 * (1 - Z.hit / 45)})`;
        c.fillRect(0, 0, W, H);
        if (f % 10 < 7) {
          const w = "TE VIO";
          M.text(w, Math.round((W - M.tw(w, 3)) / 2) + 1, 71, "#000", 3);
          M.text(w, Math.round((W - M.tw(w, 3)) / 2), 70, "#ff4a4a", 3);
        }
      }
      if (Z.win || Z.lose || Z.to) {
        avResults(Z.win ? "SALTASTE SIN QUE TE VEAN" : Z.to ? "SE ACABO EL TIEMPO - TE ATRAPARON" : "TE ATRAPARON");
      }
    }

    /* =====================  CANTA SIN CAERTE (solo Paco)  ===================== */
    const NOTE = ["..##", "..#.", "..#.", "##..", "##.."];
    const ST_Y = 146, // borde del escenario (adelante cae al público)
      ST_BACK = 128,
      PY = 140; // pies de Paco
    const DJ_END = 960;
    function genDj() {
      const ev = [],
        kinds = ["hands", "drop", "strobe"];
      let t = 140,
        i = 0;
      while (t < DJ_END - 120) {
        const k = kinds[i % 3],
          d = k === "hands" ? 70 : k === "drop" ? 85 : 150,
          dir = Math.random() < 0.5 ? -1 : 1,
          mag = Math.min(1.35, 0.6 + 0.1 * i);
        ev.push({ k, t, d, dir, mag });
        t += d + Math.max(40, 90 - i * 6);
        i++;
      }
      return ev;
    }
    const Dj = { st: "ready", t: 0, rt: 0, a: 0, v: 0, events: [], fall: null, end: DJ_END, outcome: "win", sumA: 0, perf: 0, rk: null, pts: null, ptsDone: false };
    const djk = { kl: false, kr: false, pl: 0, pr: 0 };
    const djp = new Map();
    function djCount() {
      djk.pl = 0;
      djk.pr = 0;
      djp.forEach((sd) => (sd < 0 ? djk.pl++ : djk.pr++));
    }
    const djInput = () => (djk.kr || djk.pr > 0 ? 1 : 0) - (djk.kl || djk.pl > 0 ? 1 : 0);
    function resetDj() {
      Object.assign(Dj, { st: "ready", t: 0, rt: 0, a: 0, v: 0, events: genDj(), fall: null, end: DJ_END, outcome: "win", sumA: 0, perf: 0, rk: null, pts: null, ptsDone: false });
      djk.kl = djk.kr = false;
      djp.clear();
      djCount();
    }
    function endDj(won) {
      Dj.st = "over";
      Dj.outcome = won ? "win" : "lose";
      if (won) run.won.dj = true;
      Dj.perf = won ? Math.max(40, Math.round(100 - 120 * (Dj.sumA / DJ_END))) : 0;
      Dj.rk = window.FS_RANK ? FS_RANK.mode() : null;
      sfx(won ? "win" : "lose");
      if (window.FS_RANK)
        rankDone({ perf: Dj.perf, won }).then(
          (r) => {
            Dj.pts = r ? r.points : null;
            if (r) run.pts += r.points;
            Dj.ptsDone = true;
          },
          () => (Dj.ptsDone = true),
        );
      else Dj.ptsDone = true;
    }
    function againDj() {
      if (resolved("dj", Dj.outcome === "win")) return afterWin();
      if (window.FS_RANK) FS_RANK.play("dj", () => {
        resetDj();
        setMode("dj");
      });
      else resetDj();
    }
    function updateDj() {
      if (Dj.st === "ready") {
        Dj.rt++;
        if (Dj.rt % 50 === 1 && 3 - Math.floor(Dj.rt / 50) > 0) sfx("tick");
        if (Dj.rt >= 150) {
          Dj.st = "run";
          Dj.t = 0;
          sfx("go");
        }
        return;
      }
      Dj.t++;
      if (Dj.st === "over") {
        if (Dj.outcome === "win") Dj.a *= 0.9;
        return;
      }
      const t = Dj.t;
      let F = 0.0003 * Math.sin(t / 22);
      Dj.events.forEach((e) => {
        const u = t - e.t;
        if (u >= 0 && u < e.d) F += e.k === "strobe" ? 0.0005 * Math.sin(t / 9) : e.dir * e.mag * 0.0018 * Math.sin((Math.PI * u) / e.d);
      });
      Dj.v = Dj.v * 0.85 + F + djInput() * 0.0024 + Dj.a * 0.001;
      Dj.a += Dj.v;
      Dj.sumA += Math.abs(Dj.a);
      if (Math.abs(Dj.a) > 1) {
        Dj.fall = { t, dir: Math.sign(Dj.a) };
        Dj.end = t + 70;
        sfx("hit");
        endDj(false);
      } else if (t >= DJ_END) endDj(true);
    }

    // Intensidad maxima de los flashes del evento FLASHE (0 = sin flashes, 0.3 = marcados). Maximo 2 flashes por segundo.
    const FLASH_MAX = 0.1;
    const DJ_COL = ["#ff4a5a", "#ff2a8a", "#ff8a3a", "#ff3a3a"];

    function crowd(shake, hands) {
      // publico = solo siluetas oscuras (sin detalle), con contraluz rojizo detras
      const rows = [
        { base: 152, n: 32, sp: 10, off: 3, r: 6, col: "#240812", arms: 0.25 },
        { base: 164, n: 24, sp: 14, off: 7, r: 8, col: "#12040a", arms: 0.45 },
        { base: 177, n: 18, sp: 19, off: 2, r: 11, col: "#050103", arms: 0.5 },
      ];
      rows.forEach((R, row) => {
        for (let i = 0; i < R.n; i++) {
          const x = ((i * R.sp + R.off) % 340) - 10 + Math.sin(f / (14 + row * 4) + i) * 2,
            y = R.base + Math.sin(f / (11 + (i % 3)) + i * 1.7) * 3 - (rnd(i + row * 5, 81) > 0.7 && (f / 20 + i) % 2 < 1 ? 2 : 0);
          B.disc(Math.round(x), Math.round(y), R.r, R.col);
          B.fr(x - R.r - 2, y + R.r - 3, R.r * 2 + 4, 40, R.col);
          if (rnd(i + row * 9, 82) < R.arms) {
            const wv = Math.sin(f / 9 + i) * 3;
            B.fr(x + R.r - 2 + wv, y - R.r - 12, 3, 17, R.col);
            B.fr(x + R.r - 3 + wv, y - R.r - 15, 5, 4, R.col);
          }
        }
      });
      // celulares encendidos y luces blancas (solo brillos, siguen siendo siluetas)
      for (let k = 0; k < 9; k++) {
        const x = 18 + k * 36 + rnd(k, 71) * 16 + Math.sin(f / 15 + k) * 2,
          y = 146 + rnd(k, 72) * 12 + Math.sin(f / 11 + k * 2) * 2;
        B.fr(x - 1, y + 10, 5, 22, "#050103");
        B.fr(x - 2, y, 8, 12, "#150406");
        B.fr(x - 1, y + 1, 6, 10, k % 3 ? "#ff6a30" : "#ff3a3a");
        B.fr(x, y + 2, 4, 3, "#ffb070");
      }
      for (const [fx, fy, ph] of [[24, 150, 0], [292, 146, 9], [250, 160, 17], [70, 158, 5]]) {
        bctx.globalAlpha = 0.35 + 0.2 * Math.sin(f / 9 + ph);
        B.disc(fx, fy, 6, "#ffffff");
        bctx.globalAlpha = 1;
        B.fr(fx - 1, fy - 1, 3, 3, "#ffffff");
      }
    }

    // plano central: Paco caido junto al escenario, de espalda, con X en los ojos
    function drawDjDown(u) {
      for (let y = 0; y < H; y += 4) B.fr(0, y, W, 4, mixHex("#1a0308", "#5a0a12", Math.sin((y / H) * Math.PI) * 0.7));
      // frente del escenario (arriba)
      B.fr(0, 0, W, 66, "#2a0a12");
      for (let x = 0; x < W; x += 20) B.fr(x, 0, 1, 66, "#3a1420");
      B.fr(0, 60, W, 6, "#c82a3a");
      B.fr(0, 60, W, 1, "#ff8a9a");
      for (let x = 4; x < W; x += 12) B.fr(x, 63, 6, 1, (f / 6 + x) % 3 < 1.5 ? "#ffd34d" : "#6a1a24");
      B.fr(0, 66, W, 5, "#14040a");
      // piso
      B.fr(0, 71, W, H - 71, "#240810");
      for (let y = 80; y < H; y += 14) B.fr(0, y, W, 1, "#34101a");
      // luz de reflector sobre Paco
      bctx.globalAlpha = 0.22;
      bctx.fillStyle = "#ff8a7a";
      bctx.beginPath();
      bctx.moveTo(140, 0);
      bctx.lineTo(180, 0);
      bctx.lineTo(250, 150);
      bctx.lineTo(70, 150);
      bctx.closePath();
      bctx.fill();
      bctx.globalAlpha = 1;
      // gente alrededor (siluetas)
      for (const [x0, dir] of [[-6, 1], [326, -1]])
        for (let k = 0; k < 3; k++) {
          const x = x0 + dir * k * 22,
            y = 96 + k * 14;
          B.disc(x, y, 13, "#070204");
          B.fr(x - 17, y + 8, 34, 90, "#070204");
        }
      const sc = 6,
        bounce = u < 10 ? -(10 - u) * 3 : u < 16 ? -Math.sin(((u - 10) / 6) * Math.PI) * 6 : 0;
      const cx = 160,
        cy = 124 + bounce;
      bctx.globalAlpha = 0.45;
      B.fr(cx - 62, 154, 124, 6, "#000"); // sombra en el piso
      bctx.globalAlpha = 1;
      bctx.save();
      bctx.translate(cx, cy);
      bctx.rotate(-Math.PI / 2); // cabeza a la izquierda, boca arriba
      const bx = -6 * sc,
        by = -9 * sc;
      bctx.drawImage(pacoFull, bx, by, 12 * sc, 18 * sc);
      const cell = (c, r) => [bx + (c + 1) * sc, by + (r + 1) * sc];
      for (const e of [2, 5]) {
        const [ex, ey] = cell(e, 4);
        B.fr(ex, ey, 3 * sc, sc, "#ffffff");
        bctx.strokeStyle = "#2d2430";
        bctx.lineWidth = sc * 0.55;
        bctx.beginPath();
        bctx.moveTo(ex + 0.4 * sc, ey - 0.45 * sc);
        bctx.lineTo(ex + 2.6 * sc, ey + 1.45 * sc);
        bctx.moveTo(ex + 2.6 * sc, ey - 0.45 * sc);
        bctx.lineTo(ex + 0.4 * sc, ey + 1.45 * sc);
        bctx.stroke();
      }
      const [mx, my] = cell(4.2, 5.4);
      B.fr(mx, my, 1.6 * sc, 0.9 * sc, "#2a0a12"); // boca entreabierta
      bctx.restore();
      // microfono tirado
      bctx.save();
      bctx.translate(cx + 78, 148);
      bctx.rotate(0.25);
      B.fr(-14, -2, 24, 4, "#2a2a32");
      B.disc(-16, 0, 5, "#cfcfd8");
      bctx.restore();
      // estrellitas mareadas sobre la cabeza
      for (let k = 0; k < 4; k++) {
        const a = f / 14 + (k * Math.PI) / 2;
        B.glyph(NOTE, cx - 62 + Math.cos(a) * 20, cy - 4 + Math.sin(a) * 9, k % 2 ? "#ffd34d" : "#ffffff", 2);
      }
    }

    function drawDj() {
      const t = Dj.t;
      const done = Dj.st === "over" && t >= Dj.end;
      const falling = Dj.fall && t >= Dj.fall.t;
      const ev = (k) => Dj.events.find((e) => e.k === k && t >= e.t - 45 && t < e.t + e.d);
      const evNow = (k) => Dj.events.find((e) => e.k === k && t >= e.t && t < e.t + e.d);
      const warn = (k) => Dj.events.find((e) => e.k === k && t >= e.t - 45 && t < e.t);
      const ang = falling ? Dj.fall.dir : Dj.a;
      const drop = evNow("drop"),
        strobe = evNow("strobe"),
        hands = evNow("hands");
      const fper = f % 30; // 2 flashes por segundo como maximo (limite seguro: menos de 3)
      const fenv = strobe ? (fper < 2 ? (fper + 1) / 3 : Math.max(0, 1 - (fper - 2) / 11)) : 0;
      Dj.ang = ang;
      Dj.strobe = !!strobe;
      Dj.warn = warn("drop") ? "BASS" : warn("hands") ? "MANOS" : warn("strobe") ? "FLASHE" : drop ? "BASS" : hands ? "MANOS" : strobe ? "FLASHE" : "";
      Dj.song = done && Dj.outcome === "win" ? 1 : Math.min(1, t / DJ_END);
      Dj.win = done && Dj.outcome === "win";
      Dj.lose = done && Dj.outcome === "lose";
      Dj.tt = t - Dj.end;
      Dj.fell = !!falling;
      if (Dj.lose && Dj.tt >= 30) {
        drawDjDown(Dj.tt - 30);
        bctx.globalAlpha = Math.max(0, 1 - (Dj.tt - 30) / 14);
        B.fr(0, 0, W, H, "#000");
        bctx.globalAlpha = 1;
        return;
      }
      const bass = f % 30 < 6;
      const sh = drop ? (f % 4 < 2 ? -1 : 1) : 0; // Paco tiembla con el bass
      // el bass tambien sacude toda la camara (movimiento, no luz)
      B.fr(0, 0, W, H, "#12040a");
      bctx.save();
      if (drop) bctx.translate(f % 4 < 2 ? -1 : 1, 0);

      // ambiente rojizo
      for (let y = 0; y < H; y += 4) B.fr(0, y, W, 4, mixHex("#2a0206", "#8a0a10", Math.sin((y / H) * Math.PI) * 0.8 + 0.1));
      // pantalla LED con ecualizador
      B.fr(60, 28, 200, 62, "#12040a");
      for (let i = 0; i < 25; i++) {
        const h = 6 + Math.abs(Math.sin(f / 7 + i * 0.9) * 22) * (bass ? 1.2 : 1) + (drop ? 10 : 0);
        for (let k = 0; k < h; k += 3) B.fr(64 + i * 8, 88 - k, 6, 2, k > 36 ? "#ffd34d" : k > 22 ? "#ff8a3a" : "#ff3a5a");
      }
      B.fr(60, 26, 200, 2, "#ff5a6a");
      // parlantes a los lados
      for (const sx of [0, 262]) {
        B.fr(sx, 40, 58, 106, "#0c0206");
        for (let r = 0; r < 3; r++) {
          const cy = 62 + r * 34,
            rr = (bass ? 13 : 12) + (r === 1 ? 1 : 0);
          B.disc(sx + 29, cy, rr, "#1c0a10");
          B.disc(sx + 29, cy, rr - 5, "#2c1018");
          B.disc(sx + 29, cy, 3, bass ? "#ff5a6a" : "#5a1a24");
        }
      }
      // rayos de luz
      for (let i = 0; i < 5; i++) {
        const sw = Math.sin(f / 40 + i * 1.3) * 60,
          x0 = 40 + i * 60;
        bctx.fillStyle = `rgba(${i % 2 ? "255,60,110" : "255,130,60"},${0.1 + (bass ? 0.04 : 0) + 0.3 * fenv})`;
        bctx.beginPath();
        bctx.moveTo(x0, 0);
        bctx.lineTo(x0 + 14, 0);
        bctx.lineTo(x0 + sw + 60, 146);
        bctx.lineTo(x0 + sw - 40, 146);
        bctx.closePath();
        bctx.fill();
      }

      // techo: gran tela roja tendida en ondas (como carpa), por delante de pantalla y rayos
      const canopy = (n, sag, y0, cols, shift, ph) => {
        const wd = W / n;
        for (let x = 0; x < W; x += 2) {
          const xs = (x + shift + W) % W,
            k = Math.floor(xs / wd),
            u = (xs - k * wd) / wd;
          const yb = y0 + sag * Math.sin(Math.PI * u) ** 0.85 + Math.sin(f / 80 + k * 2 + ph) * 1.5;
          const fo = Math.sin(x * 0.11 + k * 1.7 + ph + u * 3);
          B.fr(x, 0, 2, yb * 0.45, cols[2]);
          B.fr(x, yb * 0.45, 2, yb * 0.55, fo > 0.2 ? cols[1] : cols[0]);
          B.fr(x, Math.round(yb) - 2, 2, 2, "#ff5a4a"); // luz sobre el borde
          bctx.globalAlpha = 0.35;
          B.fr(x, Math.round(yb), 2, 4, "#000"); // sombra bajo la tela
          bctx.globalAlpha = 1;
        }
      };
      canopy(3, 26, 12, ["#8a0e14", "#a8161c", "#5a070c"], 30, 1.3); // tela de atras
      canopy(2, 34, 2, ["#c0181c", "#e02a28", "#7a0c12"], -40, 0); // tela de adelante
      // escenario angosto
      B.fr(14, ST_BACK, 292, ST_Y - ST_BACK, "#2a0c14");
      for (let x = 14; x < 306; x += 16) B.fr(x, ST_BACK + 2, 1, ST_Y - ST_BACK - 2, "#3a1420");
      B.fr(14, ST_BACK, 292, 2, "#ff5a6a");
      B.fr(10, ST_Y, 300, 6, "#c82a3a"); // borde / labio del escenario
      B.fr(10, ST_Y, 300, 1, "#ff8a9a");
      for (let x = 14; x < 306; x += 12) B.fr(x, ST_Y + 3, 6, 1, (f / 6 + x) % 3 < 1.5 ? "#ffd34d" : "#6a1a24");
      B.fr(14, ST_Y + 6, 292, 5, "#14040a");

      // gente detras del escenario (siluetas)
      for (let i = 0; i < 26; i++) {
        const x = i * 12 + 6;
        if (x > 104 && x < 216) continue;
        const y = ST_BACK - 2 + Math.sin(f / 13 + i) * 2;
        B.disc(x, Math.round(y - 6), 5, "#3a0710");
        B.fr(x - 6, y - 2, 12, 12, "#3a0710");
        if (rnd(i, 91) > 0.5) B.fr(x + 4 + Math.sin(f / 8 + i) * 2, y - 20, 3, 14, "#3a0710");
      }
      // cabina del DJ (al medio) y el DJ
      const dj = (arm) => {
        // estilo Fred again..: pelo castano corto con algo de volumen arriba, barba de pocos dias, polera blanca suelta
        B.fr(147, 76, 26, 24, "#ececf2"); // polera blanca holgada
        B.fr(147, 76, 26, 2, "#cfcfd8");
        B.fr(155, 76, 10, 2, "#c9a074"); // cuello de la polera
        B.fr(154, 73, 12, 4, "#d9ae88"); // cuello
        B.disc(160, 65, 8, "#d9ae88"); // cabeza
        B.fr(153, 57, 14, 3, "#2e1c14"); // pelo muy corto, pegado a la cabeza
        B.fr(156, 56, 9, 1, "#2e1c14"); // un poco de textura arriba
        B.fr(153, 60, 1, 2, "#2e1c14"); // patillas apenas
        B.fr(166, 60, 1, 2, "#2e1c14");
        B.fr(154, 71, 12, 3, "#a8806a"); // barba de pocos dias
        B.fr(153, 68, 2, 3, "#b88e76");
        B.fr(165, 68, 2, 3, "#b88e76");
        B.fr(155, 64, 3, 2, "#2a1a14"); // ojos
        B.fr(162, 64, 3, 2, "#2a1a14");
        B.fr(155, 62, 4, 1, "#3a2418"); // cejas
        B.fr(161, 62, 4, 1, "#3a2418");
        B.fr(156, 69, 8, 1, "#f4f0ea"); // sonrisa con dientes
        B.fr(155, 68, 1, 1, "#7a4a3a");
        B.fr(164, 68, 1, 1, "#7a4a3a");
        B.fr(143, 80 + arm, 8, 15, "#ececf2"); // brazos
        B.fr(169, 80 - arm, 8, 15, "#ececf2");
        B.fr(144, 93 + arm, 7, 3, "#d9ae88");
        B.fr(169, 93 - arm, 7, 3, "#d9ae88");
      };
      dj(drop ? (f % 6 < 3 ? -8 : 0) : Math.round(Math.sin(f / 8) * 3));
      // mesa: laptop al medio, teclado/controlador y pads con luces
      B.fr(118, 94, 84, 34, "#0e0409");
      B.fr(118, 94, 84, 3, "#ff4a5a");
      B.fr(146, 97, 28, 14, "#1a1a22"); // laptop
      B.fr(148, 99, 24, 10, f % 20 < 10 ? "#5ab0ff" : "#8a6aff");
      B.fr(150, 103, 8, 1, "#ffffff");
      B.fr(120, 100, 24, 12, "#1a1a22"); // teclado
      for (let k = 0; k < 8; k++) B.fr(121 + k * 3, 102, 2, 8, k % 2 ? "#3a3a46" : "#d8d8de");
      B.fr(176, 100, 24, 12, "#1a1a22"); // pads
      for (let r = 0; r < 2; r++)
        for (let c = 0; c < 4; c++) B.fr(178 + c * 5, 102 + r * 5, 4, 4, (f / 6 + r * 2 + c) % 5 < 1 ? "#ffffff" : DJ_COL[(r * 4 + c) % 4]);
      B.fr(118, 116, 84, 12, DJ_COL[(f >> 4) % 4]);
      bctx.globalAlpha = 0.5;
      B.fr(118, 116, 84, 12, "#000");
      bctx.globalAlpha = 1;

      // Paco: canta, equilibra y no se cae
      const px0 = 160 + Math.sin(t / 60) * 62;
      // las manos del publico lo empujan visiblemente hacia un lado
      const push = hands ? hands.dir * Math.sin((Math.PI * (t - hands.t)) / hands.d) * 16 : 0;
      let px = px0 + sh + push,
        py = PY + (drop ? (f % 4 < 2 ? 2 : -2) : 0),
        rot = ang * (drop || hands ? 0.8 : 0.55),
        sc = 1;
      if (falling) {
        const u = t - Dj.fall.t;
        px = px0 + Dj.fall.dir * u * 1.2;
        py = PY + u * u * 0.1;
        rot = Dj.fall.dir * (0.5 + u * 0.03);
        sc = 1 + u * 0.01;
      }
      const s = 2.7 * sc;
      const hop = falling ? 0 : Math.abs(Math.sin(t / 8)) * 7;
      py -= hop;
      Dj.px = px;
      Dj.py = py;
      if (py < 200 && !(Dj.lose && Dj.tt > 20)) {
        bctx.globalAlpha = 0.35;
        if (!falling) B.disc(Math.round(px), PY, Math.round(16 - hop * 0.6), "#000");
        bctx.globalAlpha = 1;
        bctx.save();
        bctx.translate(px, py);
        bctx.rotate(rot);
        const bx = -6 * s,
          by = -18 * s;
        // saltando en un solo pie: la pierna derecha apoya, la izquierda va doblada hacia arriba
        bctx.drawImage(pacoFull, 0, 0, 12, 14, bx, by, 12 * s, 14 * s);
        bctx.drawImage(pacoFull, 6, 14, 6, 4, bx + 6 * s, by + 14 * s, 6 * s, 4 * s);
        bctx.drawImage(pacoFull, 0, 14, 6, 4, bx + 1.2 * s, by + 11.6 * s, 6 * s, 4 * s);
        const cell = (c, r) => [bx + (c + 1) * s, by + (r + 1) * s];
        // ojos con blanco, mirando al público
        for (const e of [2, 5]) {
          const [ex, ey] = cell(e, 4);
          B.fr(ex, ey, 3 * s, s, "#ffffff");
          B.fr(ex + s, ey, s, s, "#2d2430");
        }
        const singing = !falling && !done ? f % 18 < 11 : false;
        const [mx, my] = cell(4.4, 5);
        if (falling) B.fr(mx - 0.3 * s, my - 0.2 * s, 1.8 * s, 1.1 * s, "#2a0a12");
        else if (Dj.win) {
          B.fr(mx - 0.4 * s, my, 0.8 * s, 0.4 * s, "#9a5a48");
          B.fr(mx + 1.2 * s, my, 0.8 * s, 0.4 * s, "#9a5a48");
          B.fr(mx + 0.4 * s, my + 0.4 * s, 0.8 * s, 0.4 * s, "#9a5a48");
        } else if (singing) B.fr(mx, my, 1.2 * s, 0.9 * s, "#2a0a12");
        else B.fr(mx, my + 0.3 * s, 1.2 * s, 0.4 * s, "#2a0a12");
        // micrófono
        const [hx, hy] = cell(9, 9);
        B.fr(hx - 0.6 * s, hy - 1.5 * s, 0.8 * s, 3.6 * s, "#2a2a32");
        B.disc(Math.round(hx - 0.2 * s), Math.round(hy - 2 * s), Math.max(2, Math.round(1.1 * s)), "#cfcfd8");
        bctx.restore();
        // notas musicales mientras canta
        if (singing || Dj.win) {
          for (let k = 0; k < 4; k++) {
            const ph = ((f * 0.7 + k * 25) % 100) / 100;
            bctx.globalAlpha = 1 - ph;
            B.glyph(NOTE, px + 14 + ph * 26 + Math.sin(f / 6 + k) * 4, py - 40 - ph * 34, k % 2 ? "#ffd34d" : "#ff8ad0", 2);
          }
          bctx.globalAlpha = 1;
        }
      }
      // manos del público
      if (hands || warn("hands")) {
        const e = Dj.events.find((e2) => e2.k === "hands" && t >= e2.t - 45 && t < e2.t + e2.d);
        const side = -e.dir; // las manos empujan hacia el lado contrario
        const hxp = Math.round(px0 + side * 26);
        const rise = hands ? Math.min(1, (t - e.t) / 10) : 0.25;
        for (let k = -1; k <= 1; k++) {
          const x = hxp + k * 11;
          B.fr(x - 3, ST_Y + 6 - rise * 28, 6, 30 + rise * 28, "#7a2a2a");
          B.fr(x - 4, ST_Y + 4 - rise * 28 - 5, 8, 7, "#a84a4a");
          for (let fi = -1; fi <= 1; fi++) B.fr(x + fi * 3 - 1, ST_Y - 4 - rise * 28 - 5, 2, 6, "#a84a4a");
        }
      }
      crowd(sh, hands);

      // humo y brillo
      for (let i = 0; i < 5; i++) {
        bctx.globalAlpha = 0.1;
        B.disc(Math.round(((f * 0.3 + i * 70) % 380) - 30), 142 + Math.sin(f / 30 + i) * 5, 40, "#ff6a7a");
      }
      bctx.globalAlpha = 0.17;
      B.fr(0, 0, W, H, "#ff1010");
      bctx.globalAlpha = 1;
      if (drop) {
        bctx.globalAlpha = 0.04 + 0.04 * Math.sin(f / 10);
        B.fr(0, 0, W, H, "#ffd8d0");
        bctx.globalAlpha = 1;
      }
      if (strobe) {
        // flashes de las luces del lugar (2 por segundo, intensidad limitada por FLASH_MAX)
        bctx.globalAlpha = FLASH_MAX * fenv;
        B.fr(0, 0, W, H, "#ffe6dc");
        bctx.globalAlpha = 0.15 * fenv;
        B.fr(60, 28, 200, 62, "#ffffff"); // la pantalla LED destella
        bctx.globalAlpha = 1;
        // flashes de camaras del publico (puntos pequenos, no toda la pantalla)
        for (let k = 0; k < 12; k++) {
          if ((f + k * 11) % 40 < 3) {
            const fx = rnd(k, 51) * W,
              fy = 150 + rnd(k, 52) * 28;
            bctx.globalAlpha = 0.5;
            B.disc(Math.round(fx), Math.round(fy), 5, "#ffffff");
            bctx.globalAlpha = 1;
            B.fr(Math.round(fx) - 1, Math.round(fy) - 1, 3, 3, "#ffffff");
          }
        }
      }
      if (Dj.lose) {
        bctx.globalAlpha = Math.min(1, Math.max(0, (Dj.tt - 12) / 18));
        B.fr(0, 0, W, H, "#000");
        bctx.globalAlpha = 1;
      }
      if (Dj.win) {
        for (let i = 0; i < 70; i++) {
          const cx = rnd(i, 61) * W,
            cy = ((Dj.tt * (0.8 + rnd(i, 62)) + rnd(i, 63) * 200) % 200) - 15;
          B.fr(cx + Math.sin(Dj.tt / 12 + i) * 6, cy, 3, 3, ["#ffd34d", "#ff4fa3", "#ff8a3a", "#ffffff"][i % 4]);
        }
      }
      bctx.restore();
    }

    function hudDj() {
      const c = M.c;
      const cxx = (t2, sc) => Math.round((W - M.tw(t2, sc)) / 2);
      if (Dj.st === "ready") {
        const n = 3 - Math.floor(Dj.rt / 50),
          tt = n > 0 ? String(n) : "YA";
        c.fillStyle = "rgba(10,4,24,.6)";
        c.fillRect(30, 44, W - 60, 70);
        M.text(tt, cxx(tt, 5), 52, "#ffe45c", 5);
        const l1 = "MANTEN IZQUIERDA O DERECHA PARA EQUILIBRARTE",
          l2 = "CANTA TODA LA CANCION SIN CAERTE";
        M.text(l1, cxx(l1, 1), 90, "#ffffff", 1);
        M.text(l2, cxx(l2, 1), 102, "#ffd9f0", 1);
      }
      c.fillStyle = "rgba(10,4,24,.66)";
      c.fillRect(4, 4, 92, 24);
      M.text("CANCION", 8, 7, "#ffd9f0", 1);
      M.fr(8, 14, 84, 5, "#2a1018");
      M.fr(8, 14, Math.round(84 * Dj.song), 5, "#ff8ad0");
      if (Dj.st === "run" || (Dj.st === "over" && Dj.outcome === "win" && Dj.tt < 30)) {
        const bw = 72,
          bx = Math.round(Math.max(bw / 2 + 4, Math.min(W - bw / 2 - 4, Dj.px || 160))),
          by = 62,
          h = bw / 2;
        c.fillStyle = "rgba(10,4,24,.78)";
        c.fillRect(bx - h - 3, by - 3, bw + 6, 14);
        M.fr(bx - h, by, bw, 8, "#2a1a22");
        M.fr(bx - h, by, Math.round(h * 0.3), 8, "#7a1a24");
        M.fr(bx + h - Math.round(h * 0.3), by, Math.round(h * 0.3), 8, "#7a1a24");
        M.fr(bx - 1, by - 2, 2, 12, "#ffffff");
        const nx = Math.round(bx + Math.max(-1, Math.min(1, Dj.ang)) * h);
        M.fr(nx - 2, by - 3, 5, 14, Math.abs(Dj.ang) > 0.7 ? "#ff4a4a" : "#9dff6a");
      }
      if (Dj.warn && !Dj.win && !Dj.lose && f % 40 < 28) {
        const w = Dj.warn;
        M.text(w, Math.round((W - M.tw(w, 3)) / 2) + 1, 31, "#000", 3);
        M.text(w, Math.round((W - M.tw(w, 3)) / 2), 30, "#ffe45c", 3);
      }
      if (Dj.win || (Dj.lose && Dj.tt >= 45)) {
        const sub = Dj.win ? "CANTASTE TODA LA CANCION" : "TE CAISTE DEL ESCENARIO";
        const ln = "RENDIMIENTO " + Dj.perf;
        let pl = "";
        if (Dj.rk === "ranked") pl = !Dj.ptsDone ? "..." : Dj.pts != null ? "+" + Dj.pts + " PUNTOS" : "SIN PUNTOS";
        else pl = "MODO NORMAL - NO SUMA PUNTOS";
        const hint = Dj.tt > (Dj.lose ? 90 : 60) && (Dj.rk !== "ranked" || Dj.ptsDone) && f % 60 < 40 ? rt("dj", Dj.outcome === "win") : "";
        resultBox(!!Dj.win, sub, ln, pl, hint, true);
      }
    }

    function drawFinal() {
      drawHub();
      for (let i = 0; i < 40; i++) {
        const cx = rnd(i, 71) * W,
          cy = ((f * (0.5 + rnd(i, 72)) + rnd(i, 73) * 180) % 190) - 8;
        B.fr(cx + Math.sin(f / 14 + i) * 5, cy, 2, 2, ["#ffd34d", "#ff4fa3", "#5be3ff", "#9dff6a"][i % 4]);
      }
      const bob = (a) => Math.abs(Math.sin(f / 12 + a)) * 3;
      spr(caImg[0], 92, 128 - bob(0), 3.5, true, 128);
      spr(pacoImg, 228, 128 - bob(2), 3.5, true, 128);
    }

    return {
      update() {
        f++;
        if (introWait) return;
        if (mode === "vegas") updateVegas();
        if (mode === "quema") updateQuema();
        if (mode === "avion") updateAvion();
        if (mode === "dj") updateDj();
      },
      draw() {
        if (mode === "hub") drawHub();
        else if (mode === "quema") drawQuema();
        else if (mode === "avion") drawAvion();
        else if (mode === "dj") drawDj();
        else if (mode === "final") drawFinal();
        else drawVegas();
        present();
        if (mode === "vegas") hud();
        if (mode === "quema") hudQ();
        if (mode === "avion") hudA();
        if (mode === "dj") hudDj();
        const gs = { vegas: V, quema: Q, avion: Z, dj: Dj }[mode];
        note.style.visibility = gs && gs.st === "over" ? "hidden" : "visible";
      },
      destroy() {
        window.removeEventListener("keydown", onKey);
        window.removeEventListener("keyup", onKeyUp);
        hub.remove();
        final.remove();
        back.remove();
        note.remove();
      },
    };
  }


  /* ---------- arranque ---------- */
  const wrap = document.getElementById("wrap");
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  canvas.width = W;
  canvas.height = H;
  const def = CHARACTERS.find((c) => c.id === query.get("p")) || CHARACTERS[0];
  const character = { id: def.id, name: def.name, ...def.start };

  const abreMs = Date.parse(FSEventos.abreAt("toh"));
  const estado = () => (query.get("evento") === "abierto" || FSEventos.ahora() >= abreMs ? { s: "open" } : { s: "locked", ms: abreMs - FSEventos.ahora() });
  const cuenta = (ms) => {
    const t = Math.floor(ms / 1000);
    return `${Math.floor(t / 86400)}D ${pad(Math.floor((t % 86400) / 3600))}H ${pad(Math.floor((t % 3600) / 60))}M ${pad(t % 60)}S`;
  };
  if (estado().s !== "open") {
    canvas.style.display = "none";
    const box = document.createElement("div");
    box.className = "evt-lock";
    wrap.appendChild(box);
    const paint = () => {
      const s = estado();
      if (s.s === "open") return location.reload();
      box.innerHTML = "<b>⛰️ TOP OF THE HILLS</b><br>Se abre en " + cuenta(s.ms);
    };
    paint();
    setInterval(paint, 1000);
    return;
  }

  const game = start({
    canvas, ctx, W, H, character,
    helpers: { FONT, buildSprite, BASE_PAL },
  });
  let last = performance.now(), acc = 0;
  const STEP = 1000 / 60;
  function frame(t) {
    acc += Math.min(100, t - last);
    last = t;
    while (acc >= STEP) { game.update(); acc -= STEP; }
    game.draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
