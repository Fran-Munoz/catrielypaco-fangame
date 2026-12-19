"use strict";
(function () {
  const CFG = {
    rules: { base: 10, win: 20, perfMax: 100, runsPerDay: 3, attemptsPerGame: 3, minPlaySec: 15 },
    top: 10,
    prize: "CARTAS ESPECIALES PARA LOS 3 PRIMEROS LUGARES",
    supabase: { url: "https://vzwqrclgsoyhscdmqesl.supabase.co", key: "sb_publishable_6lJECBVBpl800ABjBrmpig_r30ijlKF" },
  };

  const q = new URLSearchParams(location.search);
  const DEV = q.get("dev") === "1";
  const now = () => FSEventos.ahora();
  const abreMs = () => Date.parse(FSEventos.evento("toh").abreAt);
  const cierraMs = () => Date.parse(FSEventos.evento("toh").cierraRankingAt);
  const rankingAbierto = () => now() >= abreMs() && now() < cierraMs();
  const rankingCerrado = () => now() >= cierraMs();

  const KEY_DB = "fs_toth_local_db";
  const GAMES = { vegas: "Vegas Run", quema: "Quema Total", avion: "Salta en el Avión", dj: "Me caí en la mitad de la coreo" };

  const store = {
    get(k) {
      try {
        return JSON.parse(localStorage.getItem(k));
      } catch (e) {
        return null;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch (e) {}
    },
  };

  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const calc = (perf, won) => CFG.rules.base + clamp(Math.round(+perf || 0), 0, CFG.rules.perfMax) + (won ? CFG.rules.win : 0);
  const diaKey = () => {
    const d = new Date(Date.now() - 3 * 3600 * 1000);
    return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
  };
  const sortRows = (rows) => rows.sort((a, b) => b.points - a.points || a.at - b.at);

  let me = null;
  let guest = false;
  let mode = null;
  let api = null;

  const local = {
    db() {
      let d = store.get(KEY_DB);
      if (!d) {
        d = { players: {} };
        [["ratita_pro", 412], ["pacolover", 388], ["free_spirit", 305], ["pixel.gata", 260], ["topofthehills", 214], ["rehab.man", 150]].forEach(([u, p], i) => (d.players[u] = { username: u, points: p, plays: Math.round(p / 40), at: 1000 + i, att: {} }));
        store.set(KEY_DB, d);
      }
      return d;
    },
    player(d, u) {
      if (!d.players[u]) d.players[u] = { username: u, points: 0, plays: 0, at: 0, att: {} };
      return d.players[u];
    },
    fresh() {
      const o = {};
      Object.keys(GAMES).forEach((g) => (o[g] = { tries: 0, won: false, pts: 0 }));
      return o;
    },
    snap(p) {
      const day = diaKey();
      if (p.run && p.run.day !== day) p.run = null;
      const used = (p.runsDay && p.runsDay[day]) || 0;
      return { runsLeft: Math.max(CFG.rules.runsPerDay - used, 0), run: p.run ? { n: p.run.n, games: p.run.games } : null };
    },
    async state(u) {
      const d = this.db(),
        p = this.player(d, u);
      return this.snap(p);
    },
    async runstart(u) {
      const d = this.db(),
        p = this.player(d, u),
        day = diaKey();
      p.runsDay = p.runsDay || {};
      const used = p.runsDay[day] || 0;
      p.run = null;
      p.open = null;
      if (used >= CFG.rules.runsPerDay) {
        store.set(KEY_DB, d);
        return { error: "sin_partidas" };
      }
      p.runsDay[day] = used + 1;
      p.run = { day, n: used + 1, games: this.fresh() };
      store.set(KEY_DB, d);
      return this.snap(p);
    },
    async runend(u) {
      const d = this.db(),
        p = this.player(d, u);
      p.run = null;
      p.open = null;
      store.set(KEY_DB, d);
      return this.snap(p);
    },
    async start(u, game) {
      const d = this.db(),
        p = this.player(d, u);
      if (!p.run || p.run.day !== diaKey()) return { error: "sin_partida" };
      const g = p.run.games[game];
      if (g.won) return { error: "ya_ganado" };
      if (g.tries >= CFG.rules.attemptsPerGame) return { error: "sin_intentos", left: 0 };
      g.tries += 1;
      p.open = { game, t: Date.now() };
      store.set(KEY_DB, d);
      return { attempt: g.tries, left: CFG.rules.attemptsPerGame - g.tries };
    },
    async award(u, game, perf, won) {
      const d = this.db(),
        p = this.player(d, u);
      if (!p.run) return { error: "sin_partida" };
      if (!p.open || p.open.game !== game) return { error: "sin_intento_abierto" };
      if (Date.now() - p.open.t < CFG.rules.minPlaySec * 1000 && !DEV) return { error: "muy_rapido" };
      const pts = won ? calc(perf, true) : 0;
      const g = p.run.games[game];
      p.open = null;
      g.won = !!won;
      g.pts += pts;
      p.points += pts;
      p.plays += 1;
      if (pts > 0) p.at = Date.now();
      const games = p.run.games;
      const done = Object.keys(games).every((k) => games[k].won || games[k].tries >= CFG.rules.attemptsPerGame);
      if (done) p.run = null;
      store.set(KEY_DB, d);
      return { points: pts, total: p.points, games, done };
    },
    async top(n) {
      const rows = Object.values(this.db().players).map((v) => ({ username: v.username, points: v.points, plays: v.plays, at: v.at }));
      return sortRows(rows).slice(0, n);
    },
    async rank(u) {
      const rows = sortRows(Object.values(this.db().players).map((v) => ({ username: v.username, points: v.points, at: v.at })));
      const i = rows.findIndex((r) => r.username === u);
      return i < 0 ? { pos: null, points: 0 } : { pos: i + 1, points: rows[i].points };
    },
  };

  const sbHeaders = () => {
    const h = { apikey: CFG.supabase.key };
    if (!/^sb_/.test(CFG.supabase.key)) h.Authorization = "Bearer " + CFG.supabase.key;
    return h;
  };

  const online = {
    async call(body) {
      if (!window.firebase || !firebase.auth().currentUser) throw new Error("sin sesión");
      const token = await firebase.auth().currentUser.getIdToken();
      const r = await fetch(CFG.supabase.url + "/functions/v1/toth", {
        method: "POST",
        headers: Object.assign({ "Content-Type": "application/json" }, sbHeaders()),
        body: JSON.stringify(Object.assign({ token }, body)),
      });
      const j = await r.json().catch(() => null);
      if (!r.ok && !(j && j.error)) throw new Error("error de red");
      return j;
    },
    state: () => online.call({ action: "state" }),
    runstart: () => online.call({ action: "runstart" }),
    runend: () => online.call({ action: "runend" }),
    rank: () => online.call({ action: "rank" }),
    start: (u, game) => online.call({ action: "start", game }),
    award: (u, game, perf, won) => online.call({ action: "award", game, perf: Math.round(perf), won: !!won }),
    async top(n) {
      const r = await fetch(CFG.supabase.url + "/rest/v1/toth_ranking?select=username,points,plays,reached_at&order=points.desc,reached_at.asc&limit=" + n, {
        headers: sbHeaders(),
      });
      if (!r.ok) throw new Error("no se pudo leer el ranking");
      return (await r.json()).map((x) => ({ username: x.username, points: x.points, plays: x.plays, at: Date.parse(x.reached_at) || 0 }));
    },
  };

  const usuario = () => (window.FSCuenta && FSCuenta.usuario()) || "";
  const wrap = document.getElementById("wrap");
  const css = document.createElement("style");
  css.textContent = `
  .evr-chip { position: absolute; left: 2%; top: 3%; z-index: 7; display: flex; gap: 6px; }
  .evr-b { font-family: 'VT323', monospace; font-size: clamp(8px, 1.8cqw, 22px); color: #fff; cursor: pointer; padding: 2px 10px;
    background: rgba(18,6,36,.82); border: 2px solid #ffd34d; border-radius: 4px; }
  .evr-b:hover { background: rgba(60,20,100,.95); }
  .evr-b.pink { border-color: #ff4fa3; }
  .evr-modal { position: absolute; inset: 0; z-index: 30; display: grid; place-items: center; background: rgba(8,2,20,.72); padding: 10px; }
  .evr-panel { width: min(94%, 520px); max-height: 94%; overflow: auto; box-sizing: border-box; padding: 14px 16px; color: #fff;
    background: #170a2b; border: 4px solid #ff4fa3; border-radius: 6px; box-shadow: 0 0 24px rgba(255,79,163,.5);
    font-family: 'VT323', monospace; font-size: clamp(10px, 2cqw, 24px); line-height: 1.15; }
  .evr-panel h2 { font-family: 'Press Start 2P', monospace; font-size: .62em; margin: 0 0 10px; color: #ffd34d; font-weight: normal; line-height: 1.5; }
  .evr-panel label { display: block; margin: 8px 0 2px; color: #ffd9f0; }
  .evr-panel input[type=text], .evr-panel input[type=password] { width: 100%; box-sizing: border-box; font: inherit; padding: 4px 8px; color: #fff; background: #2a1450; border: 2px solid #ffd34d; border-radius: 4px; }
  .evr-panel .hint { color: #b9a3e0; font-size: .8em; margin-top: 8px; }
  .evr-panel .err { color: #ff6a7a; margin-top: 8px; min-height: 1.1em; }
  .evr-row { display: flex; gap: 8px; margin-top: 12px; justify-content: flex-end; flex-wrap: wrap; }
  .evr-list { display: grid; gap: 3px; margin: 6px 0; }
  .evr-r { display: grid; grid-template-columns: 2.2em 1fr auto; gap: 8px; padding: 2px 8px; background: #2a1450; border-radius: 3px; }
  .evr-r.me { background: #5a1f7a; outline: 2px solid #ffd34d; }
  .evr-r .pos { color: #ffd34d; font-family: 'Press Start 2P', monospace; font-size: .6em; align-self: center; }
  .evr-r .pt { color: #9dff6a; }
  .evr-prize { margin-top: 8px; padding: 4px 8px; background: #3a1a5a; border: 2px dashed #ff8ad0; border-radius: 4px; color: #ffd9f0; text-align: center; }
  .evr-toast { position: absolute; left: 50%; top: 10%; transform: translateX(-50%); z-index: 40; padding: 6px 14px; color: #170a2b; background: #ffd34d;
    border: 3px solid #fff; border-radius: 4px; font-family: 'Press Start 2P', monospace; font-size: clamp(6px, 1.4cqw, 14px); box-shadow: 0 0 20px rgba(255,211,77,.8); }
  .evr-opts { display: grid; gap: 8px; margin-top: 10px; }
  .evr-opt { text-align: left; font: inherit; color: #fff; cursor: pointer; padding: 8px 12px; background: #2a1450; border: 2px solid #ffd34d; border-radius: 4px; display: grid; gap: 2px; }
  .evr-opt b { font-family: 'Press Start 2P', monospace; font-size: .6em; color: #ffd34d; font-weight: normal; line-height: 1.5; }
  .evr-opt.rk { border-color: #ff4fa3; } .evr-opt.rk b { color: #ff8ad0; }
  .evr-opt:hover:not(:disabled) { background: #4a1f7a; } .evr-opt:disabled { opacity: .5; cursor: default; }
  `;
  document.head.appendChild(css);

  const el = (t, c, txt) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (txt != null) e.textContent = txt;
    return e;
  };
  const field = (type, ph, max) => {
    const i = el("input");
    i.type = type;
    i.placeholder = ph;
    i.maxLength = max;
    i.autocapitalize = "none";
    i.autocomplete = "off";
    i.spellcheck = false;
    return i;
  };

  const chip = el("div", "evr-chip");
  const meBtn = el("button", "evr-b");
  meBtn.type = "button";
  const rkBtn = el("button", "evr-b pink", "🏆 RANKING");
  rkBtn.type = "button";
  const modeBtn = el("button", "evr-b");
  modeBtn.type = "button";
  chip.append(meBtn, modeBtn, rkBtn);
  wrap.appendChild(chip);

  function paintChip() {
    meBtn.textContent = me ? me.username + " · " + (me.points || 0) + " PTS" : "INICIAR SESIÓN";
    modeBtn.style.display = me ? "" : "none";
    modeBtn.textContent = mode === "ranked" ? "🏆 CLASIFICATORIA" : mode === "practice" ? "🎮 NORMAL" : "MODO";
  }

  let modal = null;
  function closeModal() {
    if (modal) modal.remove();
    modal = null;
  }
  let escribiendo = false;
  const girado = () => window.matchMedia("(orientation: portrait) and (max-width: 900px)").matches;
  function openPanel(build) {
    closeModal();
    modal = el("div", "evr-modal");
    const panel = el("div", "evr-panel");
    modal.appendChild(panel);
    modal.addEventListener("click", (e) => e.target === modal && closeModal());
    build(panel);
    if (escribiendo && girado()) {
      modal.style.position = "fixed";
      modal.style.zIndex = "9999";
      panel.style.fontSize = "15px";
      panel.style.width = "min(86%, 340px)";
      panel.style.padding = "12px 14px";
      document.body.appendChild(modal);
    } else wrap.appendChild(modal);
  }

  let toastEl = null;
  function toast(msg) {
    if (toastEl) toastEl.remove();
    toastEl = el("div", "evr-toast", msg);
    wrap.appendChild(toastEl);
    const t = toastEl;
    setTimeout(() => t.remove(), 2600);
  }

  function refreshMe() {
    const u = usuario();
    if (!u) {
      me = null;
    } else if (!me || me.username !== u) {
      me = { username: u, points: 0 };
      api.rank(u)
        .then((k) => {
          if (me && me.username === u && k) {
            me.points = k.points || 0;
            paintChip();
          }
        })
        .catch(() => {});
    }
    paintChip();
  }

  function loginFlow(then, onCancel) {
    let user = "";
    escribiendo = true;
    const volver = () => {
      escribiendo = false;
      closeModal();
      if (onCancel) onCancel();
    };
    const hecho = () => {
      escribiendo = false;
      closeModal();
      guest = false;
      refreshMe();
      toast("¡SESIÓN INICIADA!");
      if (then) then();
    };
    const botones = (p, ok, okTxt, back, backTxt) => {
      const row = el("div", "evr-row");
      const b = el("button", "evr-b", backTxt);
      b.type = "button";
      b.addEventListener("click", back);
      const o = el("button", "evr-b pink", okTxt);
      o.type = "button";
      o.addEventListener("click", ok);
      row.append(b, o);
      p.appendChild(row);
      return o;
    };
    function pasoUsuario() {
      openPanel((p) => {
        p.appendChild(el("h2", "", "⛰️ INICIA SESIÓN"));
        p.appendChild(el("div", "", "Entra con tu usuario del juego. Es el mismo del álbum, y es el nombre que saldrá en el ranking."));
        p.appendChild(el("label", "", "Tu usuario"));
        const u = field("text", "tu usuario", 20);
        p.appendChild(u);
        const err = el("div", "err");
        p.appendChild(err);
        const ok = botones(p, seguir, "CONTINUAR", volver, "CANCELAR");
        async function seguir() {
          const t = u.value;
          if (!t.trim()) return (err.textContent = "Escribe tu usuario.");
          ok.disabled = true;
          err.textContent = "Buscando…";
          try {
            user = FSAlbum.handle(t);
            (await FSCuenta.existe(t)) ? pasoClave() : pasoNoExiste();
          } catch (e) {
            ok.disabled = false;
            err.textContent = e.message || "No se pudo comprobar. Inténtalo de nuevo.";
          }
        }
        u.addEventListener("keydown", (e) => e.key === "Enter" && seguir());
        setTimeout(() => u.focus(), 50);
      });
    }
    function pasoClave() {
      openPanel((p) => {
        p.appendChild(el("h2", "", "HOLA, @" + user.toUpperCase()));
        p.appendChild(el("label", "", "Tu contraseña"));
        const c = field("password", "contraseña", 60);
        c.autocomplete = "current-password";
        p.appendChild(c);
        const err = el("div", "err");
        p.appendChild(err);
        const ok = botones(p, entrar, "ENTRAR", pasoUsuario, "NO SOY @" + user.toUpperCase());
        async function entrar() {
          if (!c.value) return (err.textContent = "Escribe tu contraseña.");
          ok.disabled = true;
          err.textContent = "Entrando…";
          try {
            await FSCuenta.entrar(user, c.value);
            hecho();
          } catch (e) {
            ok.disabled = false;
            err.textContent = e.message || "No se pudo entrar.";
          }
        }
        c.addEventListener("keydown", (e) => e.key === "Enter" && entrar());
        setTimeout(() => c.focus(), 50);
      });
    }
    function pasoNoExiste() {
      openPanel((p) => {
        p.appendChild(el("h2", "", "@" + user.toUpperCase() + " NO EXISTE"));
        p.appendChild(el("div", "", "Ese usuario todavía no existe. ¿Quieres crearlo? Servirá también para tu álbum."));
        botones(p, pasoCrear, "CREAR USUARIO", pasoUsuario, "OTRO USUARIO");
      });
    }
    function pasoCrear() {
      openPanel((p) => {
        p.appendChild(el("h2", "", "CREAR @" + user.toUpperCase()));
        p.appendChild(el("label", "", "Tu nombre (saldrá en tus cartas)"));
        const n = field("text", "tu nombre", 21);
        p.appendChild(n);
        p.appendChild(el("label", "", "Elige una contraseña (mínimo 6 caracteres)"));
        const c = field("password", "contraseña", 60);
        c.autocomplete = "new-password";
        p.appendChild(c);
        p.appendChild(el("div", "hint", "Anótala: no hay forma de recuperarla."));
        const err = el("div", "err");
        p.appendChild(err);
        const ok = botones(p, crear, "CREAR Y ENTRAR", pasoNoExiste, "ATRÁS");
        async function crear() {
          if (!n.value.trim()) return (err.textContent = "Escribe tu nombre.");
          ok.disabled = true;
          err.textContent = "Creando…";
          try {
            await FSCuenta.crear(user, c.value, n.value);
            hecho();
          } catch (e) {
            ok.disabled = false;
            err.textContent = e.message || "No se pudo crear el usuario.";
          }
        }
        c.addEventListener("keydown", (e) => e.key === "Enter" && crear());
        setTimeout(() => n.focus(), 50);
      });
    }
    pasoUsuario();
  }

  async function openRanking() {
    openPanel((p) => {
      p.appendChild(el("h2", "", "🏆 RANKING DEL EVENTO"));
      const list = el("div", "evr-list");
      list.appendChild(el("div", "hint", "Cargando…"));
      p.appendChild(list);
      const mine = el("div", "hint");
      p.appendChild(mine);
      p.appendChild(el("div", "evr-prize", "PREMIO: " + CFG.prize));
      if (rankingCerrado()) p.appendChild(el("div", "hint", "El ranking ya cerró."));
      else if (!rankingAbierto()) p.appendChild(el("div", "hint", "El ranking abre el 19 de diciembre a las 00:00."));
      if (api === local) p.appendChild(el("div", "hint", "MODO PRUEBA: los puntos y los jugadores de ejemplo se guardan solo en este navegador."));
      const att = el("div", "hint");
      p.appendChild(att);
      if (me)
        api
          .state(me.username)
          .then((l) => {
            if (l) att.textContent = "Partidas clasificatorias que te quedan hoy: " + l.runsLeft + "/" + CFG.rules.runsPerDay;
          })
          .catch(() => {});
      if (DEV && me) {
        const dv = el("div", "evr-row");
        Object.keys(GAMES).forEach((id) => {
          const b = el("button", "evr-b", "＋ " + GAMES[id]);
          b.addEventListener("click", async () => {
            let st = await api.state(me.username).catch(() => null);
            if (st && !st.run) st = await api.runstart(me.username).catch(() => null);
            if (!st || st.error) return toast("NO SE PUDO EMPEZAR");
            ownRun = true;
            const s = await api.start(me.username, id).catch(() => null);
            if (!s || s.error) return toast(s && s.error === "sin_intentos" ? "SIN INTENTOS EN ESTE JUEGO" : "NO SE PUDO EMPEZAR");
            session = { mode: "ranked", game: id };
            toast("PARTIDA DE PRUEBA · ESPERA 17 SEG");
            await new Promise((r) => setTimeout(r, (CFG.rules.minPlaySec + 2) * 1000));
            const r = await finish({ perf: 40 + Math.random() * 60, won: Math.random() > 0.4 });
            if (r) paintList();
          });
          dv.appendChild(b);
        });
        p.appendChild(dv);
      }
      const row = el("div", "evr-row");
      if (!me) {
        const reg = el("button", "evr-b pink", "INICIAR SESIÓN");
        reg.addEventListener("click", () => loginFlow(openRanking, null));
        row.appendChild(reg);
      } else {
        const out = el("button", "evr-b", "CERRAR SESIÓN");
        out.addEventListener("click", async () => {
          await FSCuenta.salir();
          me = null;
          mode = guest ? mode : null;
          paintChip();
          closeModal();
          entryStep();
        });
        row.appendChild(out);
      }
      const close = el("button", "evr-b", "CERRAR");
      close.addEventListener("click", closeModal);
      row.appendChild(close);
      p.appendChild(row);

      async function paintList() {
        try {
          const rows = await api.top(CFG.top);
          list.textContent = "";
          if (!rows.length) list.appendChild(el("div", "hint", "Todavía no hay puntajes. ¡Sé el primero!"));
          rows.forEach((r, i) => {
            const line = el("div", "evr-r" + (me && r.username === me.username ? " me" : ""));
            line.append(el("span", "pos", String(i + 1)), el("span", "nm", r.username), el("span", "pt", r.points + " PTS"));
            list.appendChild(line);
          });
          if (me) {
            const k = await api.rank(me.username);
            if (k) {
              mine.textContent = k.pos ? "Tú: puesto " + k.pos + " · " + k.points + " puntos" : k.points ? "Tú: " + k.points + " puntos · fuera del top 50" : "";
              me.points = k.points || 0;
              paintChip();
            }
          }
        } catch (e) {
          list.textContent = "";
          list.appendChild(el("div", "err", "No se pudo cargar el ranking. Intenta de nuevo."));
        }
      }
      paintList();
    });
  }

  let session = null;

  function entryStep() {
    refreshMe();
    if (me) return modeStep();
    openPanel((p) => {
      p.appendChild(el("h2", "", "⛰️ TOP OF THE HILLS"));
      p.appendChild(el("div", "", "¿Cómo quieres entrar al evento?"));
      const row = el("div", "evr-opts");
      const reg = el("button", "evr-opt rk");
      reg.appendChild(el("b", "", "📝 INICIAR SESIÓN"));
      reg.appendChild(el("span", "", "Con tu usuario del juego · suma puntos, entra al ranking y compite por los premios"));
      const gu = el("button", "evr-opt");
      gu.appendChild(el("b", "", "👤 JUGAR COMO INVITADO"));
      gu.appendChild(el("span", "", "Solo modo normal · no suma puntos ni entra al ranking"));
      row.append(reg, gu);
      p.appendChild(row);
      const r2 = el("div", "evr-row");
      const out = el("a", "evr-b", "← SALIR DEL EVENTO");
      out.href = "../index.html";
      out.style.textDecoration = "none";
      r2.appendChild(out);
      p.appendChild(r2);
      reg.addEventListener("click", () => loginFlow(modeStep, entryStep));
      gu.addEventListener("click", () => {
        guest = true;
        mode = "practice";
        paintChip();
        closeModal();
      });
    });
  }

  const AVISO_FIN = "toth_aviso_oficial_";
  function avisoPrueba(then) {
    openPanel((p) => {
      p.appendChild(el("h2", "", "🏆 ¡YA EMPEZÓ LA COMPETENCIA!"));
      p.appendChild(el("div", "", "Top of the Hills es oficial. Los puntos de las partidas clasificatorias ya cuentan para el ranking."));
      p.appendChild(el("div", "", "• Tienes 3 partidas clasificatorias por día."));
      p.appendChild(el("div", "", "• Cada partida son los 4 juegos, con 3 intentos en cada uno."));
      p.appendChild(el("div", "", "• Ganas puntos al terminar cada juego."));
      p.appendChild(el("div", "", "• Si sales a la mitad, se suman solo los puntos que llevas."));
      p.appendChild(el("div", "", "• Si empatan, queda arriba quien llegó primero a ese puntaje."));
      p.appendChild(el("div", "", "• Los 3 primeros del ranking ganan cartas especiales."));
      p.appendChild(el("div", "", "El ranking cierra el sábado 26 de diciembre:"));
      p.appendChild(el("div", "", "18:00 hrs en Chile y Argentina"));
      p.appendChild(el("div", "", "15:00 hrs en México"));
      const r = el("div", "evr-row");
      const ok = el("button", "evr-b pink", "A JUGAR");
      ok.addEventListener("click", () => {
        store.set(AVISO_FIN + me.username, 1);
        then();
      });
      r.appendChild(ok);
      p.appendChild(r);
    });
  }

  function modeStep() {
    if (me && !store.get(AVISO_FIN + me.username)) return avisoPrueba(modeStep);
    openPanel((p) => {
      p.appendChild(el("h2", "", me ? "HOLA, " + me.username.toUpperCase() : "MODO DE JUEGO"));
      p.appendChild(el("div", "", "¿Qué modo quieres?"));
      const row = el("div", "evr-opts");
      const rk = el("button", "evr-opt rk");
      rk.appendChild(el("b", "", "🏆 CLASIFICATORIA"));
      const puede = !!me && rankingAbierto();
      rk.appendChild(
        el("span", "", !me ? "Solo para quienes inician sesión" : rankingCerrado() ? "El ranking ya cerró" : !rankingAbierto() ? "Abre el 19 de diciembre a las 00:00" : "Suma puntos al ranking · " + CFG.rules.runsPerDay + " partidas por día"),
      );
      if (!puede) rk.disabled = true;
      const pr = el("button", "evr-opt");
      pr.appendChild(el("b", "", "🎮 NORMAL"));
      pr.appendChild(el("span", "", "Juegas las veces que quieras · no suma puntos"));
      row.append(rk, pr);
      p.appendChild(row);
      p.appendChild(el("div", "hint", "Puedes cambiar de modo cuando quieras desde el botón de arriba."));
      rk.addEventListener("click", () => {
        if (mode !== "ranked") lastGames = null;
        mode = "ranked";
        paintChip();
        closeModal();
      });
      pr.addEventListener("click", () => {
        if (mode === "ranked") endRun();
        mode = "practice";
        paintChip();
        closeModal();
      });
      if (!me) {
        const r2 = el("div", "evr-row");
        const reg = el("button", "evr-b pink", "INICIAR SESIÓN");
        reg.addEventListener("click", () => loginFlow(modeStep, modeStep));
        r2.appendChild(reg);
        p.appendChild(r2);
      }
    });
  }

  async function enter() {
    try {
      if (window.FSCuenta) await FSCuenta.listo;
    } catch (e) {}
    entryStep();
  }

  let rs = { runsLeft: null, run: null };
  let ownRun = false;
  let lastGames = null;
  const resolvedG = (g) => !!g && (g.won || g.tries >= CFG.rules.attemptsPerGame);

  function endRun() {
    const done = me && ownRun ? api.runend(me.username).catch(() => {}) : Promise.resolve();
    ownRun = false;
    lastGames = null;
    rs = { runsLeft: rs.runsLeft, run: null };
    return done;
  }

  function toNormal(gameId, cb) {
    mode = "practice";
    session = { mode: "practice", game: gameId };
    paintChip();
    closeModal();
    cb("practice");
  }

  function newRunStep(gameId, cb) {
    openPanel((p) => {
      const noLeft = rs.runsLeft != null && rs.runsLeft <= 0;
      p.appendChild(el("h2", "", "🏆 PARTIDA CLASIFICATORIA"));
      p.appendChild(
        el(
          "div",
          "",
          noLeft
            ? "Hoy ya jugaste tus " + CFG.rules.runsPerDay + " partidas clasificatorias. Vuelve mañana o juega en modo normal."
            : "Te quedan " + (rs.runsLeft == null ? "?" : rs.runsLeft) + " de " + CFG.rules.runsPerDay + " partidas hoy. Una partida son los 4 juegos: cada uno tiene " + CFG.rules.attemptsPerGame + " intentos y, al ganarlo, queda tu puntaje. Si sales de la partida se da por terminada.",
        ),
      );
      const row = el("div", "evr-row");
      const cancel = el("button", "evr-b", "CANCELAR");
      cancel.addEventListener("click", closeModal);
      row.appendChild(cancel);
      if (noLeft) {
        const pr = el("button", "evr-b pink", "JUGAR EN NORMAL");
        pr.addEventListener("click", () => toNormal(gameId, cb));
        row.appendChild(pr);
      } else {
        const go = el("button", "evr-b pink", "EMPEZAR PARTIDA");
        go.addEventListener("click", async () => {
          go.disabled = true;
          try {
            const r = await api.runstart(me.username);
            if (!r || r.error) {
              toast(r && r.error === "sin_partidas" ? "SIN PARTIDAS HOY" : r && r.error === "cerrado" ? "RANKING NO DISPONIBLE" : "NO SE PUDO EMPEZAR");
              return closeModal();
            }
            rs = r;
            ownRun = true;
            lastGames = r.run.games;
            closeModal();
            gameStep(gameId, cb);
          } catch (e) {
            go.disabled = false;
            toast("SIN CONEXIÓN");
          }
        });
        row.appendChild(go);
      }
      p.appendChild(row);
    });
  }

  function gameStep(gameId, cb) {
    const g = rs.run && rs.run.games[gameId];
    if (!g) return;
    if (g.won) return toast("YA GANASTE ESTE JUEGO");
    if (g.tries >= CFG.rules.attemptsPerGame) return toast("SIN INTENTOS EN ESTE JUEGO");
    openPanel((p) => {
      p.appendChild(el("h2", "", GAMES[gameId].toUpperCase()));
      p.appendChild(el("div", "", "🏆 Intento " + (g.tries + 1) + " de " + CFG.rules.attemptsPerGame + ". Se gasta al empezar, aunque abandones. Si no lo ganas en los " + CFG.rules.attemptsPerGame + " intentos, este juego queda en 0 puntos."));
      const row = el("div", "evr-row");
      const cancel = el("button", "evr-b", "CANCELAR");
      cancel.addEventListener("click", closeModal);
      const go = el("button", "evr-b pink", "EMPEZAR");
      go.addEventListener("click", async () => {
        go.disabled = true;
        try {
          const s = await api.start(me.username, gameId);
          if (s && s.error) {
            toast(s.error === "sin_intentos" ? "SIN INTENTOS EN ESTE JUEGO" : s.error === "ya_ganado" ? "YA GANASTE ESTE JUEGO" : s.error === "cerrado" ? "RANKING NO DISPONIBLE" : "NO SE PUDO EMPEZAR");
            return closeModal();
          }
          g.tries += 1;
          session = { mode: "ranked", game: gameId };
          closeModal();
          cb("ranked");
        } catch (e) {
          go.disabled = false;
          toast("SIN CONEXIÓN");
        }
      });
      row.append(cancel, go);
      p.appendChild(row);
    });
  }

  async function play(gameId, cb) {
    if (!mode) return enter();
    if (mode !== "ranked" || !me || !rankingAbierto()) {
      session = { mode: "practice", game: gameId };
      return cb("practice");
    }
    let st = null;
    try {
      st = await api.state(me.username);
      if (st && st.run && !ownRun) st = await api.runend(me.username);
    } catch (e) {}
    if (!st) return toast("SIN CONEXIÓN");
    rs = st;
    if (!rs.run) return newRunStep(gameId, cb);
    gameStep(gameId, cb);
  }

  async function finish(res) {
    if (!me || !session) return null;
    const s = session;
    session = null;
    if (s.mode !== "ranked") {
      toast("MODO NORMAL · NO SUMA PUNTOS");
      return null;
    }
    try {
      const r = await api.award(me.username, s.game, (res && res.perf) || 0, !!(res && res.won));
      if (r && r.error) {
        toast(r.error === "muy_rapido" ? "PARTIDA MUY CORTA · NO SUMA" : "NO SE SUMARON PUNTOS");
        return null;
      }
      me.points = r.total;
      lastGames = r.games;
      if (rs.run) rs.run.games = r.games;
      if (r.done) {
        rs.run = null;
        ownRun = false;
      }
      paintChip();
      toast("+" + r.points + " PUNTOS");
      return r;
    } catch (e) {
      toast("SIN CONEXIÓN · NO SE SUMARON PUNTOS");
      return null;
    }
  }

  meBtn.addEventListener("click", () => (me ? openRanking() : loginFlow(modeStep, null)));
  modeBtn.addEventListener("click", () => (guest || me ? modeStep() : entryStep()));
  rkBtn.addEventListener("click", openRanking);

  api = window.FSCuenta && FSCuenta.modo === "firebase" && CFG.supabase && CFG.supabase.url && CFG.supabase.key ? online : local;
  if (window.FSCuenta) FSCuenta.onCambio(refreshMe);
  paintChip();

  window.FS_RANK = {
    online: api === online,
    player: () => me,
    enter,
    openRanking,
    play,
    finish,
    mode: () => (session ? session.mode : null),
    chosen: () => mode,
    games: () => lastGames,
    resolved: (g) => resolvedG(lastGames && lastGames[g]),
    points: () => (lastGames ? Object.keys(lastGames).reduce((a, k) => a + lastGames[k].pts, 0) : 0),
    clear() {
      lastGames = null;
    },
    active: () => !!(me && mode === "ranked" && lastGames && ownRun),
    leave: () => endRun(),
    setHub(on) {
      chip.style.display = on ? "" : "none";
    },
  };
})();
