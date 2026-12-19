// Cartas coleccionables de Free Spirits.
// Todo se dibuja con canvas en una cuadrícula de 136 x 240 "píxeles" y se amplía
// sin suavizar, igual que el juego. No usa game.js ni librerías.
//
// Uso:
//   const card = FSCards.roll({ username: "fran", name: "Francisca" });
//   FSCards.render(canvas, card, { side: "front" });
//   FSCards.download(card); // PNG de 1080x1920 (formato historia)
//   FSCards.share(card); // menú de compartir del celular

(function (global) {
  "use strict";

  /* ---------------- Medidas ---------------- */
  const CW = 136,
    CH = 240; // carta (px lógicos)
  const AX = 8,
    AY = 28,
    AW = 120,
    AH = 120; // ventana del arte

  /* ---------------- Utilidades ---------------- */
  function mk(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  function hash32(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // ruido determinista por celda (para estampados)
  function cellRand(x, y, s) {
    return (hash32(x + "," + y + "," + s) % 1000) / 1000;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;

  function hex(c) {
    if (c[0] !== "#") return null;
    const h =
      c.length === 4 ? c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c.slice(1);
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mixHex(a, b, k) {
    const A = hex(a),
      B = hex(b);
    return (
      "rgb(" +
      Math.round(lerp(A[0], B[0], k)) +
      "," +
      Math.round(lerp(A[1], B[1], k)) +
      "," +
      Math.round(lerp(A[2], B[2], k)) +
      ")"
    );
  }

  /* ---------------- "Pincel" de píxeles ---------------- */
  function Pen(ctx) {
    const g = {
      ctx,
      r(x, y, w, h, c) {
        ctx.fillStyle = c;
        ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
        return g;
      },
      p(x, y, c) {
        ctx.fillStyle = c;
        ctx.fillRect(x | 0, y | 0, 1, 1);
        return g;
      },
      // elipse rellena exacta a píxel
      e(cx, cy, rx, ry, c) {
        ctx.fillStyle = c;
        for (let y = Math.ceil(cy - ry); y <= Math.floor(cy + ry); y++) {
          const k = 1 - ((y - cy) / ry) * ((y - cy) / ry);
          if (k < 0) continue;
          const w = Math.sqrt(k) * rx;
          const x0 = Math.round(cx - w),
            x1 = Math.round(cx + w);
          ctx.fillRect(x0, y, Math.max(1, x1 - x0 + 1), 1);
        }
        return g;
      },
      // línea de Bresenham con grosor
      l(x0, y0, x1, y1, c, w = 1) {
        ctx.fillStyle = c;
        x0 |= 0;
        y0 |= 0;
        x1 |= 0;
        y1 |= 0;
        const dx = Math.abs(x1 - x0),
          dy = -Math.abs(y1 - y0);
        const sx = x0 < x1 ? 1 : -1,
          sy = y0 < y1 ? 1 : -1;
        let err = dx + dy;
        for (;;) {
          ctx.fillRect(x0 - ((w - 1) >> 1), y0 - ((w - 1) >> 1), w, w);
          if (x0 === x1 && y0 === y1) break;
          const e2 = 2 * err;
          if (e2 >= dy) {
            err += dy;
            x0 += sx;
          }
          if (e2 <= dx) {
            err += dx;
            y0 += sy;
          }
        }
        return g;
      },
      // polígono relleno (scanline)
      poly(pts, c) {
        ctx.fillStyle = c;
        let minY = 1e9,
          maxY = -1e9;
        pts.forEach((p) => {
          minY = Math.min(minY, p[1]);
          maxY = Math.max(maxY, p[1]);
        });
        for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
          const xs = [];
          for (let i = 0; i < pts.length; i++) {
            const a = pts[i],
              b = pts[(i + 1) % pts.length];
            if (
              (a[1] <= y + 0.5 && b[1] > y + 0.5) ||
              (b[1] <= y + 0.5 && a[1] > y + 0.5)
            ) {
              xs.push(
                a[0] + ((y + 0.5 - a[1]) / (b[1] - a[1])) * (b[0] - a[0]),
              );
            }
          }
          xs.sort((u, v) => u - v);
          for (let i = 0; i + 1 < xs.length; i += 2) {
            const x0 = Math.round(xs[i]),
              x1 = Math.round(xs[i + 1]);
            ctx.fillRect(x0, y, Math.max(1, x1 - x0), 1);
          }
        }
        return g;
      },
      // sprite a partir de filas de texto
      spr(rows, x, y, pal, flip) {
        for (let j = 0; j < rows.length; j++) {
          const row = rows[j];
          for (let i = 0; i < row.length; i++) {
            const ch = flip ? row[row.length - 1 - i] : row[i];
            const col = pal[ch];
            if (col) {
              ctx.fillStyle = col;
              ctx.fillRect(x + i, y + j, 1, 1);
            }
          }
        }
        return g;
      },
      // tramado de ajedrez (sombras / degradados pixel)
      chk(x, y, w, h, c, ph = 0) {
        ctx.fillStyle = c;
        for (let j = 0; j < h; j++)
          for (let i = 0; i < w; i++)
            if (((i + j + ph) & 1) === 0) ctx.fillRect(x + i, y + j, 1, 1);
        return g;
      },
      // degradado vertical en bandas (tramado entre bandas)
      vgrad(x, y, w, h, stops, bands = 6) {
        for (let b = 0; b < bands; b++) {
          const k = bands === 1 ? 0 : b / (bands - 1);
          const seg = k * (stops.length - 1),
            i = Math.min(stops.length - 2, Math.floor(seg));
          ctx.fillStyle = mixHex(stops[i], stops[i + 1], seg - i);
          const y0 = y + Math.floor((h * b) / bands),
            y1 = y + Math.floor((h * (b + 1)) / bands);
          ctx.fillRect(x, y0, w, y1 - y0);
        }
        return g;
      },
      alpha(a) {
        ctx.globalAlpha = a;
        return g;
      },
    };
    return g;
  }

  /* ---------------- Fuente pixel 3x5 (con dígitos y tildes) ---------------- */
  const FONT_SRC = {
    A: ".#./#.#/###/#.#/#.#",
    B: "##./#.#/##./#.#/##.",
    C: ".##/#../#../#../.##",
    D: "##./#.#/#.#/#.#/##.",
    E: "###/#../##./#../###",
    F: "###/#../##./#../#..",
    G: ".##/#../#.#/#.#/.##",
    H: "#.#/#.#/###/#.#/#.#",
    I: "###/.#./.#./.#./###",
    J: "..#/..#/..#/#.#/.#.",
    K: "#.#/#.#/##./#.#/#.#",
    L: "#../#../#../#../###",
    M: "#.#/###/###/#.#/#.#",
    N: "##./#.#/#.#/#.#/#.#",
    O: ".#./#.#/#.#/#.#/.#.",
    P: "##./#.#/##./#../#..",
    Q: ".#./#.#/#.#/##./.##",
    R: "##./#.#/##./#.#/#.#",
    S: ".##/#../.#./..#/##.",
    T: "###/.#./.#./.#./.#.",
    U: "#.#/#.#/#.#/#.#/###",
    V: "#.#/#.#/#.#/#.#/.#.",
    W: "#.#/#.#/###/###/#.#",
    X: "#.#/#.#/.#./#.#/#.#",
    Y: "#.#/#.#/.#./.#./.#.",
    Z: "###/..#/.#./#../###",
    0: "###/#.#/#.#/#.#/###",
    1: ".#./##./.#./.#./###",
    2: "##./..#/.#./#../###",
    3: "##./..#/.#./..#/##.",
    4: "#.#/#.#/###/..#/..#",
    5: "###/#../##./..#/##.",
    6: ".##/#../###/#.#/###",
    7: "###/..#/.#./.#./.#.",
    8: "###/#.#/###/#.#/###",
    9: "###/#.#/###/..#/##.",
    ".": ".../.../.../.../.#.",
    ",": ".../.../.../.#./#..",
    "-": ".../.../###/.../...",
    "/": "..#/..#/.#./#../#..",
    "#": "#.#/###/#.#/###/#.#",
    "@": ".##/#.#/###/#../.##",
    ":": ".../.#./.../.#./...",
    "!": ".#./.#./.#./.../.#.",
    "·": ".../.../.#./.../...",
    "*": ".../#.#/.#./#.#/...",
    "+": ".../.#./###/.#./...",
    "°": ".#./#.#/.#./.../...",
    _: ".../.../.../.../###",
    "?": "##./..#/.#./.../.#.",
    "&": ".#./#.#/.##/#.#/.##",
    "%": "#.#/..#/.#./#../#.#",
    "¡": ".#./.../.#./.#./.#.",
    "(": ".#./#../#../#../.#.",
    ")": ".#./..#/..#/..#/.#.",
    "'": ".#./.#./.../.../...",
    " ": ".../.../.../.../...",
    "★": ".#./###/###/.#./...",
    "♥": ".../#.#/###/.#./...",
    "◆": ".#./###/###/.#./...",
  };
  const FONT = {};
  Object.keys(FONT_SRC).forEach((k) => {
    FONT[k] = FONT_SRC[k].split("/");
  });
  const ACCENT = { Á: "A", É: "E", Í: "I", Ó: "O", Ú: "U", Ñ: "N", Ü: "U" };

  function textWidth(str, scale = 1, sp = 1) {
    return Math.max(0, str.length * (3 + sp) - sp) * scale;
  }
  function drawText(g, str, x, y, color, o = {}) {
    const s = o.scale || 1,
      sp = o.spacing == null ? 1 : o.spacing;
    str = String(str).toUpperCase();
    const w = textWidth(str, s, sp);
    if (o.align === "center") x = Math.round(x - w / 2);
    else if (o.align === "right") x = Math.round(x - w);
    const paint = (dx, dy, col) => {
      let cx = x + dx;
      for (const chRaw of str) {
        const base = ACCENT[chRaw] || chRaw;
        const rows = FONT[base] || FONT["?"];
        for (let j = 0; j < 5; j++)
          for (let i = 0; i < 3; i++) {
            if (rows[j][i] === "#") g.r(cx + i * s, y + dy + j * s, s, s, col);
          }
        if (ACCENT[chRaw]) {
          if (chRaw === "Ñ") {
            g.r(cx, y + dy - 2 * s, s, s, col);
            g.r(cx + 2 * s, y + dy - 2 * s, s, s, col);
          } else g.r(cx + 2 * s, y + dy - 2 * s, s, s, col);
        }
        cx += (3 + sp) * s;
      }
    };
    if (o.shadow) paint(s, s, o.shadow);
    if (o.outline) {
      [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ].forEach((d) => paint(d[0] * s, d[1] * s, o.outline));
    }
    paint(0, 0, color);
    return w;
  }

  /* ---------------- Paleta del universo Free Spirits ---------------- */
  const C = {
    ink: "#241b2e",
    navy: "#1b2547",
    navyDk: "#0f1630",
    wine: "#8e1f2b",
    red: "#d6322c",
    gold: "#e8b93c",
    goldDk: "#a97a19",
    goldLt: "#ffe58a",
    cream: "#f4ead2",
    creamDk: "#d8c9a3",
    bone: "#fbf7ec",
    skin: "#f0c8a0",
    skinSh: "#d6a47c",
    skinDk: "#b9855f",
    pHair: "#f3e6a6",
    pHairHi: "#fffbe0",
    pHairSh: "#c9b46e", // Paco: platino
    cHair: "#1c1b21",
    cHairHi: "#46434f",
    cHairSh: "#0c0b10", // Ca7riel: oscuro
    white: "#ffffff",
    off: "#eeeef0",
    gray: "#b7bcc7",
    grayDk: "#6d7384",
    teal: "#2c9c8f",
    blue: "#3c6fd1",
    sky: "#8fbfe0",
  };

  global.__FSE = {
    CW,
    CH,
    AX,
    AY,
    AW,
    AH,
    mk,
    hash32,
    rng,
    cellRand,
    clamp,
    lerp,
    hex,
    mixHex,
    Pen,
    drawText,
    textWidth,
    C,
  };
})(window);
/* ---------------- Figuras chibi (cabezones tiernos, como en el juego) ----------------
   Coordenadas locales: x = 0 al centro, y = 0 en los pies, hacia arriba es negativo.
   Quién es quién
     Paco Amoroso → pelo platino peinado hacia atrás + lentes
     Ca7riel      → pelo oscuro, rizado, tipo mullet (sombrero de pescador en el look de entrada) */
(function () {
  "use strict";
  const { C, cellRand, hex } = __FSE;

  const HAIR = {
    paco: { h: "#f3e6a6", hi: "#fffbe0", sh: "#c9b46e" },
    ca: { h: "#1c1b21", hi: "#4a4756", sh: "#0c0b10" },
    kg: { h: "#c98f4a", hi: "#ecc07e", sh: "#9a6a30" }, // Karol G
    mal: { h: "#1d1a1c", hi: "#4a4448", sh: "#0c0a0b" }, // Maluma
  };
  const SK = "#f0c8a0",
    SKS = "#d9a67c";

  /* ---------- Estampados ---------- */
  const PRINTS = {
    baroque: ["#1c2a6e", "#e8b93c", "#c4302b", "#10173f", "#f3e6a6"],
    shorts: ["#c4302b", "#e8742a", "#1c2a6e", "#2c9c8f", "#f2c23a", "#20243a"],
    tiger: ["#d98a2b", "#f3d078", "#3b2318", "#9a4b1f", "#e9c46a", "#6b3a2a"],
    leopard: ["#f1e2b6", "#c9a35a", "#2b1d14", "#e6cf93"],
    violet: ["#5b3fb5", "#c4302b", "#e8b93c", "#2a1a5e", "#d9322b"],
    book: [
      "#c4302b",
      "#2c5aa0",
      "#e8b93c",
      "#2c9c8f",
      "#6b3a2a",
      "#f4ead2",
      "#3d3a52",
    ],
  };
  function printColor(x, y, pal, seed, cell) {
    const cx = Math.floor(x / cell),
      cy = Math.floor(y / cell);
    const r = cellRand(cx, cy, seed);
    let idx = Math.floor(r * pal.length);
    const lx = x - cx * cell,
      ly = y - cy * cell;
    if (r > 0.5 && (lx + ly) % cell === 0) idx = (idx + 2) % pal.length;
    if (r < 0.22 && lx === 1 && ly === 1) idx = (idx + 1) % pal.length;
    return pal[idx];
  }
  // rellena un rectángulo con estampado (coordenadas absolutas del lienzo = ya transformadas por ctx)
  function pr(g, x, y, w, h, name, seed, cell) {
    const pal = PRINTS[name] || name;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const wx = x + i,
          wy = y + j; // coordenadas locales: el estampado no "nada" al animar
        g.p(wx, wy, printColor(wx + 500, wy + 500, pal, seed || 1, cell || 3));
      }
  }
  function gloss(g, x, y, w, h, base, seed, hi) {
    base = base || "#2d1812";
    hi = hi || "#8a5642";
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const X = x + i,
          Y = y + j,
          lx = X + 500,
          ly = Y + 500;
        const n = cellRand(Math.floor(lx / 2), Math.floor(ly / 2), seed || 3);
        let c = base;
        if ((lx * 2 + ly) % 9 < 2 && n > 0.3) c = hi;
        else if (n > 0.85) c = "#5a3426";
        else if (n < 0.1) c = "#1c0e0a";
        g.p(X, Y, c);
      }
  }
  function tattoo(g, x, y, w, h, seed, col, dens) {
    col = col || "#4a4a6a";
    dens = dens || 0.35;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++)
        if (cellRand(x + i, y + j, seed) < dens && (i + j) % 2 === 0)
          g.p(x + i, y + j, col);
  }

  /* ---------- Cabezas chibi ---------- */
  function eyes(g, o, y, side) {
    if (o.blind && side) {
      // antifaz visto de perfil: banda negra que cruza los ojos y rodea la cabeza
      g.r(-8, y + 6, 14, 4, "#16161b");
      g.r(-1, y + 5, 7, 1, "#16161b");
      g.r(0, y + 6, 4, 1, "#4a4a58"); // brillo de la tela
      return;
    }
    if (o.blind) {
      g.r(-7, y + 6, 15, 4, "#16161b");
      g.p(-8, y + 7, "#16161b");
      g.p(8, y + 7, "#16161b");
      g.r(-5, y + 6, 3, 1, "#3a3a46");
      return;
    }
    const ink = "#2d2430";
    const ex = side ? [1] : [-4, 3];
    ex.forEach((x) => {
      if (o.eyes === "happy") {
        g.p(x, y + 8, ink);
        g.p(x + 1, y + 7, ink);
        g.p(x + 2, y + 8, ink);
      } else if (o.eyes === "closed") {
        g.r(x, y + 8, 3, 1, ink);
      } else {
        g.r(x, y + 7, 2, 3, ink);
        g.p(x, y + 7, "#ffffff");
      }
    });
  }
  function mouth(g, o, y, side) {
    const m = o.mouth || "line",
      x0 = side ? 2 : -1;
    if (m === "laugh") {
      g.r(x0 - 1, y + 10, 5, 3, "#6a1a26");
      g.r(x0 - 1, y + 10, 5, 1, "#ffffff");
      g.p(x0 + 1, y + 12, "#e46a7a");
    } else if (m === "open") {
      g.r(x0, y + 10, 3, 2, "#6a1a26");
      g.p(x0 + 1, y + 11, "#e46a7a");
    } else if (m === "grit") {
      g.r(x0 - 2, y + 10, 7, 2, "#ffffff");
      g.r(x0 - 2, y + 11, 7, 1, "#aaa0a6");
      g.p(x0 + 1, y + 10, "#5a1a22");
      g.p(x0 + 1, y + 11, "#5a1a22");
    } else if (m === "sad") {
      g.r(x0, y + 11, 3, 1, "#8a3b3b");
      g.p(x0 - 1, y + 12, "#8a3b3b");
      g.p(x0 + 3, y + 12, "#8a3b3b");
    } else if (m === "smile") {
      g.r(x0, y + 11, 3, 1, "#8a3b3b");
      g.p(x0 - 1, y + 10, "#8a3b3b");
      g.p(x0 + 3, y + 10, "#8a3b3b");
    } else if (m === "tongue") {
      g.r(x0 - 1, y + 10, 5, 1, "#6a1a26");
      g.r(x0, y + 11, 3, 3, "#e46a7a");
      g.p(x0 + 1, y + 12, "#b84a5e");
    } else g.r(x0, y + 11, 3, 1, "#8a3b3b");
  }
  function hairFront(g, o, w, y) {
    if (o.turban) return turban(g, y, w, o);
    if (o.hood) return hood(g, o, y);
    if (o.who === "paco") {
      // platino peinado hacia atrás: frente despejada, orejas a la vista
      const sk = o.skin || SK;
      g.r(-5, y - 2, 11, 1, w.h);
      g.r(-7, y - 1, 15, 4, w.h);
      g.r(-7, y + 3, 2, 2, w.h);
      g.r(6, y + 3, 2, 2, w.h);
      g.r(-8, y + 5, 2, 3, sk);
      g.r(7, y + 5, 2, 3, sk);
      g.p(-8, y + 6, "#d9a67c");
      g.p(8, y + 6, "#d9a67c");
      g.r(-8, y + 8, 2, 4, w.h);
      g.r(7, y + 8, 2, 4, w.h);
      g.r(-3, y - 1, 5, 1, w.hi);
      g.p(1, y - 2, w.hi);
      g.p(-4, y + 1, w.sh);
      g.p(3, y + 1, w.sh);
      g.p(-1, y, w.sh);
      g.p(5, y + 1, w.sh);
    } else if (o.who === "kg") {
      // Karol G: pelo larguísimo, liso, color miel con mechas, raya al medio
      g.r(-6, y - 1, 13, 2, w.h);
      g.r(-7, y + 1, 15, 2, w.h);
      g.r(-7, y + 3, 2, 5, w.h);
      g.r(6, y + 3, 2, 5, w.h);
      g.r(o.slim ? -8 : -9, y + 3, 3, o.short ? 19 : 30, w.h);
      g.r(o.slim ? 6 : 7, y + 3, 3, o.short ? 19 : 30, w.h);
      g.p(0, y + 1, w.sh);
      g.p(-1, y + 2, w.sh);
      g.p(1, y + 2, w.sh);
      for (let i = 0; i < (o.short ? 1 : 4); i++) {
        g.r(o.slim ? -7 : -8, y + 6 + i * 7, 1, 3, w.hi);
        g.r(o.slim ? 7 : 8, y + 9 + i * 7, 1, 3, w.hi);
      }
      g.p(-4, y, w.hi);
      g.p(3, y - 1, w.hi);
    } else if (o.who === "mal") {
      // Maluma: pelo corto peinado arriba, patillas, orejas a la vista, barba y bigote
      const sk = o.skin || SK;
      g.r(-5, y - 2, 11, 1, w.h);
      g.r(-7, y - 1, 15, 4, w.h);
      g.r(-6, y + 3, 1, 4, w.h);
      g.r(6, y + 3, 1, 4, w.h);
      g.r(-8, y + 5, 2, 3, sk);
      g.r(7, y + 5, 2, 3, sk);
      g.p(-8, y + 6, "#d9a67c");
      g.p(8, y + 6, "#d9a67c");
      g.r(-6, y + 9, 2, 4, w.h); // barba corta: mejillas
      g.r(5, y + 9, 2, 4, w.h);
      g.r(-4, y + 12, 9, 2, w.h); // mentón
      g.r(-3, y + 9, 2, 1, w.h); // bigote
      g.r(2, y + 9, 2, 1, w.h);
      g.p(-3, y - 1, w.hi);
      g.p(0, y - 2, w.hi);
      g.p(3, y, w.hi);
      g.p(-4, y + 12, w.hi);
    } else if (o.who === "ca") {
      // mullet: arriba corto, orejas a la vista, pelo largo cayendo por detrás
      const sk = o.skin || SK;
      g.r(-5, y - 2, 11, 2, w.h);
      g.r(-7, y, 15, 3, w.h);
      g.r(-7, y + 3, 2, 3, w.h);
      g.r(6, y + 3, 2, 3, w.h);
      g.p(-3, y + 3, w.h);
      g.p(0, y + 3, w.h);
      g.p(3, y + 3, w.h);
      g.r(-8, y + 6, 2, 4, sk);
      g.r(7, y + 6, 2, 4, sk);
      g.p(-8, y + 7, "#d9a67c");
      g.p(8, y + 7, "#d9a67c");
      g.r(-8, y + 10, 2, 8, w.h);
      g.r(7, y + 10, 2, 8, w.h);
      g.p(-3, y - 1, w.hi);
      g.p(1, y, w.hi);
      g.p(-6, y + 1, w.hi);
      g.p(4, y + 1, w.hi);
      g.p(-8, y + 13, w.hi);
      g.p(7, y + 15, w.hi);
    } else {
      const hc = o.hc || "#6a4a30",
        hh = o.hh || "#8c6a48";
      g.r(-7, y, 15, 5, hc);
      g.r(-6, y - 1, 13, 1, hc);
      g.r(-7, y + 5, 2, 5, hc);
      g.r(6, y + 5, 2, 5, hc);
      g.r(-3, y + 1, 5, 1, hh);
    }
  }
  function hairBehind(g, o, w, y) {
    if (o.who === "ca" && !o.hood && !o.turban) g.r(-9, y + 5, 19, 10, w.h);
    if (o.who === "other" && o.pony) {
      g.r(-1, y + 13, 3, 14, o.hc || "#6a4a30");
    }
  }
  function headFront(g, o) {
    const w = HAIR[o.who] || HAIR.paco,
      sk = o.red ? "#c8372d" : o.skin || SK,
      y = -37;
    hairBehind(g, o, w, y);
    g.r(-6, y + 3, 13, 10, sk);
    g.r(-5, y + 13, 11, 1, sk);
    if (o.red) {
      g.r(-5, y + 4, 3, 1, "#e5584c");
      g.r(3, y + 11, 3, 1, "#e5584c");
      g.p(-5, y + 11, "#8a1f1c");
      g.p(2, y + 4, "#8a1f1c");
      g.p(5, y + 8, "#8a1f1c");
    } else if (!o.blind && o.cheeks !== false) {
      g.r(-6, y + 10, 2, 1, "#f3a0a6");
      g.r(5, y + 10, 2, 1, "#f3a0a6");
    }
    if (o.glasses === "sunwhite") {
      // lentes de sol con marco blanco
      g.r(-6, y + 6, 5, 4, "#17171d");
      g.r(2, y + 6, 5, 4, "#17171d");
      [-6, 2].forEach((lx) => {
        g.r(lx, y + 5, 5, 1, "#fbfbf8");
        g.r(lx, y + 9, 5, 1, "#fbfbf8");
        g.r(lx, y + 6, 1, 3, "#fbfbf8");
        g.r(lx + 4, y + 6, 1, 3, "#fbfbf8");
      });
      g.r(-1, y + 6, 3, 1, "#fbfbf8");
      g.p(-6, y + 6, "#ffffff");
      g.p(-3, y + 7, "#4a4756");
      g.p(4, y + 7, "#4a4756");
    } else if (o.glasses === "aviator") {
      // aviadores ámbar translúcidos: se ven los ojos
      eyes(g, o, y, false);
      g.ctx.save();
      g.ctx.globalAlpha = 0.5;
      g.r(-6, y + 6, 5, 4, "#d9922e");
      g.r(2, y + 6, 5, 4, "#d9922e");
      g.ctx.restore();
      [-6, 2].forEach((lx) => {
        g.r(lx, y + 6, 5, 1, "#4a3418");
        g.r(lx, y + 9, 5, 1, "#4a3418");
        g.r(lx, y + 7, 1, 2, "#4a3418");
        g.r(lx + 4, y + 7, 1, 2, "#4a3418");
      });
      g.r(-1, y + 6, 3, 1, "#4a3418");
      g.p(-7, y + 7, "#4a3418");
      g.p(7, y + 7, "#4a3418");
    } else if (o.glasses && o.who === "paco") {
      // lentes finos dorados: se ven los ojos
      eyes(g, o, y, false);
      [-6, 2].forEach((lx) => {
        g.r(lx, y + 6, 5, 1, "#d9a838");
        g.r(lx, y + 7, 1, 3, "#d9a838");
        g.r(lx + 4, y + 7, 1, 3, "#d9a838");
      });
      g.r(-1, y + 7, 3, 1, "#d9a838");
      g.p(-7, y + 7, "#d9a838");
    } else if (o.glasses) {
      g.r(-6, y + 6, 5, 4, "#e6f0f4");
      g.r(2, y + 6, 5, 4, "#e6f0f4");
      g.r(-1, y + 7, 3, 1, "#e6f0f4");
      g.p(-6, y + 6, "#ffffff");
      g.p(2, y + 6, "#ffffff");
      g.r(-4, y + 8, 2, 1, "#2d2430");
      g.r(4, y + 8, 2, 1, "#2d2430");
      g.p(-3, y + 7, "#2d2430");
      g.p(4, y + 7, "#2d2430");
    } else eyes(g, o, y, false);
    mouth(g, o, y, false);
    if (o.tear) {
      g.r(-5, y + 10, 1, 2, "#7ac4d8");
      g.p(-5, y + 12, "#bfe6f5");
      g.r(5, y + 10, 1, 2, "#7ac4d8");
    }
    hairFront(g, o, w, y);
    if (o.choker) {
      g.r(-4, y + 14, 9, 2, "#f6f4ee");
      g.r(-4, y + 16, 9, 1, "#cfd6e0");
      g.p(0, y + 14, "#bfe4ff");
      g.p(-2, y + 15, "#bfe4ff");
      g.p(2, y + 15, "#bfe4ff");
    }
    if (o.who === "paco" && !o.hood && !o.turban) {
      g.p(8, y + 8, "#ffe27a");
      g.p(8, y + 9, "#e0a82a");
    }
    if (o.who === "ca" && !o.hood && !o.turban) {
      [-9, 8].forEach((cx) => {
        g.p(cx, y + 8, "#eef1f5");
        g.p(cx - 1, y + 9, "#c4c9d2");
        g.p(cx + 1, y + 9, "#c4c9d2");
        g.p(cx, y + 10, "#aab0bc");
      });
    }
    if (o.hat) hat(g, y, o.hat);
  }
  function headBack(g, o) {
    const w = HAIR[o.who] || HAIR.paco,
      y = -37,
      sk = o.skin || SK;
    if (o.who === "ca") {
      g.r(-7, y - 1, 15, 3, w.h);
      g.r(-8, y + 2, 17, 8, w.h);
      g.r(-9, y + 6, 2, 4, sk);
      g.r(8, y + 6, 2, 4, sk);
      g.r(-7, y + 10, 15, 5, w.h);
      g.r(-4, y + 15, 9, 3, w.h);
      g.r(-3, y + 18, 7, 8, w.h);
      g.r(-3, y + 15, 7, 1, "#e8b93c");
      g.r(-2, y + 26, 5, 2, w.h);
      for (let i = 0; i < 8; i++)
        g.p(-6 + Math.floor(cellRand(i, 5, 2) * 13), y + Math.floor(cellRand(i, 6, 2) * 12), w.hi);
      g.p(-1, y + 20, w.hi);
      g.p(1, y + 23, w.hi);
      [-9, 9].forEach((cx) => {
        g.p(cx, y + 9, "#eef1f5");
        g.p(cx - 1, y + 10, "#c4c9d2");
        g.p(cx + 1, y + 10, "#c4c9d2");
        g.p(cx, y + 11, "#aab0bc");
      });
    } else if (o.who === "kg") {
      g.r(-7, y - 1, 15, 3, w.h);
      g.r(o.slim ? -7 : -8, y + 2, o.slim ? 15 : 17, o.short ? 20 : 32, w.h);
      for (let i = 0; i < (o.short ? 5 : 10); i++) g.r(-6 + i * 1 + (i % 3), y + 4 + i * 3, 1, 2, w.hi);
    } else if (o.who === "mal") {
      g.r(-7, y - 1, 15, 3, w.h);
      g.r(-7, y + 2, 15, 8, w.h);
      g.r(-9, y + 5, 2, 3, sk);
      g.r(8, y + 5, 2, 3, sk);
      g.r(-6, y + 10, 13, 3, w.h);
      g.p(-2, y + 1, w.hi);
      g.p(3, y + 4, w.hi);
    } else if (o.who === "paco") {
      g.r(-6, y - 1, 13, 14, w.h);
      g.r(-5, y - 2, 11, 1, w.h);
      g.r(-4, y + 13, 9, 2, w.h);
      g.r(-2, y + 14, 5, 2, sk);
      for (let i = 0; i < 6; i++) g.r(-5 + i * 2, y + 1 + (i % 2), 1, 9, w.sh);
      g.r(-3, y, 5, 1, w.hi);
      g.p(2, y + 3, w.hi);
      g.p(-7, y + 7, sk);
      g.p(7, y + 7, sk);
      g.p(-7, y + 8, "#ffd84a");
      g.p(-7, y + 9, "#e0a82a");
    } else {
      g.r(-7, y - 1, 15, 14, o.hc || "#6a4a30");
      g.r(-1, y + 12, 3, 16, o.hc || "#6a4a30");
      g.r(0, y + 14, 1, 12, o.hh || "#8c6a48");
    }
  }
  function headSide(g, o) {
    const w = HAIR[o.who] || HAIR.paco,
      y = -37,
      sk = o.skin || SK;
    if (o.who === "ca") g.r(-9, y + 3, 9, 13, w.h);
    g.r(-5, y + 3, 11, 10, sk);
    g.r(-4, y + 13, 9, 1, sk);
    g.r(6, y + 8, 1, 2, sk); // naricita chiquita y redonda
    g.r(-6, y + 9, 2, 1, "#f3a0a6");
    g.p(-2, y + 8, SKS);
    g.p(-2, y + 9, SKS);
    eyes(g, o, y, true);
    mouth(g, o, y, true);
    // oreja a la vista (como en el diseño de frente)
    g.r(-3, y + 8, 2, 3, sk);
    g.p(-3, y + 9, "#d9a67c");
    if (o.glasses === "sunwhite") {
      // lentes de sol blancos de Cato, de perfil
      g.r(-3, y + 7, 11, 3, "#ffffff"); // banda blanca fina que cruza los ojos
      g.r(3, y + 9, 5, 1, "#c9ccd6");
      g.r(4, y + 8, 3, 1, "#1d1a22"); // vidrio oscuro
    }
    if (o.glasses === "aviator") {
      // aviadores ámbar de Paco, de perfil
      g.r(1, y + 6, 4, 1, "#c9a24a");
      g.r(1, y + 7, 4, 3, "#5a3a22");
      g.p(2, y + 7, "#d8a860");
      g.r(-3, y + 7, 4, 1, "#c9a24a");
    }
    if (o.glasses === true) {
      // lentes finos de Paco (diseño original): marco claro, lente transparente, patilla a la oreja
      const fc = "#d9a838";
      g.r(0, y + 6, 6, 1, fc);
      g.r(0, y + 10, 6, 1, fc);
      g.r(0, y + 7, 1, 3, fc);
      g.r(5, y + 7, 1, 3, fc);
      g.r(1, y + 7, 4, 3, "#dfe6ee");
      g.r(-3, y + 7, 3, 1, fc);
      eyes(g, o, y, true);
    }
    if (o.tear) {
      g.r(2, y + 10, 1, 2, "#7ac4d8");
      g.p(2, y + 12, "#bfe6f5");
    }
    if (o.who === "ca") {
      g.r(-6, y - 2, 13, 3, w.h);
      g.r(-8, y + 1, 15, 4, w.h);
      g.r(3, y + 3, 4, 1, w.h);
      g.r(-9, y + 5, 5, 11, w.h);
      g.r(-7, y + 16, 4, 2, w.h);
      g.p(-10, y + 4, w.h);
      g.p(-10, y + 11, w.h);
      g.p(-3, y - 1, w.hi);
      g.p(1, y, w.hi);
      g.p(-6, y + 8, w.hi);
      g.p(-7, y + 13, w.hi);
    } else if (o.who === "paco") {
      g.r(-5, y - 1, 11, 4, w.h);
      g.r(-7, y + 2, 5, 9, w.h);
      g.r(-4, y + 10, 2, 3, w.h);
      g.r(-1, y - 1, 5, 1, w.hi);
      g.p(-5, y + 4, w.sh);
      g.p(-4, y + 8, w.sh);
    } else {
      g.r(-7, y, 14, 5, o.hc || "#6a4a30");
      g.r(-8, y + 5, 4, 8, o.hc || "#6a4a30");
    }
    if (o.who === "ca") {
      g.r(-8, y + 15, 4, 2, "#8a3a2a"); // puntas rojizas del pelo
      g.p(-9, y + 12, "#8a3a2a");
    }
    if (o.who === "paco" && !o.hood && !o.turban) {
      g.p(-3, y + 10, "#ffd84a");
      g.p(-3, y + 11, "#e0a82a");
    }
    if (o.who === "ca" && !o.hood && !o.turban) {
      g.p(-3, y + 10, "#eef1f5");
      g.p(-4, y + 11, "#c4c9d2");
      g.p(-2, y + 11, "#c4c9d2");
      g.p(-3, y + 12, "#aab0bc");
    }
    if (o.necklace) {
      g.r(-3, y + 14, 8, 1, "#d8b04a"); // cadena dorada
      g.r(-2, y + 15, 6, 1, "#b88a2c");
      g.r(0, y + 16, 2, 2, "#f0c85a");
    }
    if (o.hat) hat(g, y, o.hat);
  }
  function hat(g, y, col) {
    const top = col === true ? "#f4f7fb" : col,
      c = "#75aadb",
      l = "#a9cdea",
      d = "#5f93c4",
      m = "#4f86b8",
      e = "#3a6a95",
      sun = "#f6c43a";
    g.r(-3, y - 6, 7, 1, top);
    g.r(-5, y - 5, 11, 1, top);
    g.r(-6, y - 4, 13, 1, top);
    g.r(-7, y - 3, 15, 1, top);
    g.r(-1, y - 5, 3, 1, sun);
    g.r(-2, y - 4, 5, 1, sun);
    g.r(-1, y - 3, 3, 1, sun);
    g.r(-7, y - 2, 15, 2, c);
    g.r(-7, y, 15, 1, l);
    g.r(-8, y + 1, 17, 1, d);
    g.r(-9, y + 2, 19, 1, m);
    g.r(-10, y + 3, 21, 1, e);
    g.r(-10, y + 4, 3, 1, e);
    g.r(8, y + 4, 3, 1, e);
    g.r(-10, y + 5, 2, 1, e);
    g.r(9, y + 5, 2, 1, e);
  }
  function turban(g, y, w, o) {
    g.r(-7, y - 2, 15, 6, "#f4f4f4");
    g.r(-6, y - 5, 12, 3, "#ffffff");
    g.r(-4, y - 7, 8, 2, "#ffffff");
    g.r(4, y - 6, 4, 3, "#ffffff");
    g.r(-7, y + 3, 15, 1, "#d3d6de");
    g.r(-3, y - 3, 6, 1, "#d3d6de");
    g.p(2, y - 5, "#d3d6de");
    g.r(-8, y + 4, 2, 4, "#f4f4f4");
    if (o.who === "ca") {
      g.p(-8, y + 8, w.h);
      g.p(8, y + 7, w.h);
      g.p(-8, y + 6, w.h);
    } else {
      g.p(-8, y + 8, w.hi);
      g.p(8, y + 7, w.hi);
    }
  }
  function hood(g, o, y) {
    const c = o.hood === true ? "#a9b0bd" : o.hood,
      d = o.hoodDk || "#8a92a2",
      w = HAIR[o.who] || HAIR.paco;
    g.r(-7, y - 1, 15, 5, c);
    g.r(-6, y - 2, 13, 1, c);
    g.r(-8, y + 4, 3, 10, c);
    g.r(6, y + 4, 3, 10, c);
    g.r(-7, y + 14, 15, 2, d);
    g.r(-5, y + 3, 11, 1, d);
    if (o.hoodHair !== false) {
      g.r(-5, y + 4, 11, 2, w.h);
      g.p(-5, y + 6, w.h);
      g.p(5, y + 6, w.h);
    }
  }

  /* ---------- Cuerpos ---------- */
  const ARMS = {
    down: { L: [-9, -11], R: [9, -11] },
    up: { L: [-12, -31], R: [12, -31] },
    out: { L: [-9, -11], R: [19, -19] },
    outL: { L: [-19, -19], R: [9, -11] },
    hold: { L: [-4, -14], R: [4, -14] },
    clap: { L: [-2, -17], R: [2, -17] },
    ear: { L: [-10, -31], R: [9, -11] },
    behind: { L: [-3, -12], R: [3, -12] },
    cheeks: { L: [-9, -26], R: [9, -26] },
    wave: { L: [-9, -11], R: [13, -29] },
  };
  function armsDraw(g, pose, sleeve, hand, o) {
    const P = typeof pose === "string" ? ARMS[pose] : pose;
    if (!P) return;
    const dark = o && o.sleeveDk;
    [
      ["L", -6],
      ["R", 6],
    ].forEach((s) => {
      const t = P[s[0]];
      if (pose === "behind") {
        g.r(t[0] - 1, t[1], 3, 2, hand);
        return;
      }
      g.l(s[1], -20, t[0], t[1], sleeve, 3);
      if (dark)
        g.l(
          s[1] + (s[0] === "L" ? -1 : 1),
          -19,
          t[0] + (s[0] === "L" ? -1 : 1),
          t[1] - 1,
          dark,
          1,
        );
      if (!(o && o.mitt)) g.r(t[0] - 1, t[1] - 1, 3, 3, hand);
      else g.r(t[0] - 1, t[1] - 1, 3, 3, o.mitt);
    });
  }
  function legs(g, o, a) {
    // a: { col, skin, tat, socks, shoes, sandal, bare }
    const sk = a.skin || SK;
    if (a.bare) {
      g.r(-5, -10 + (a.short || 0), 4, 10 - (a.short || 0), sk);
      g.r(2, -10 + (a.short || 0), 4, 10 - (a.short || 0), sk);
      if (a.tat) {
        tattoo(g, -5, -8, 4, 6, 31);
        tattoo(g, 2, -8, 4, 6, 32);
      }
    }
    if (a.col) {
      g.r(-5, -10, 4, a.len || 10, a.col);
      g.r(2, -10, 4, a.len || 10, a.col);
      if (a.col2) {
        g.r(-5, -10, 1, a.len || 10, a.col2);
        g.r(2, -10, 1, a.len || 10, a.col2);
      }
    }
    if (a.socks) {
      g.r(-5, -5, 4, 5, a.socks);
      g.r(2, -5, 4, 5, a.socks);
    }
    const sc = a.shoes || "#17171c";
    g.r(-6, -2, 6, 2, sc);
    g.r(2, -2, 6, 2, sc);
    if (a.sandal) {
      g.r(-6, -2, 6, 1, "#4a4a56");
      g.r(2, -2, 6, 1, "#4a4a56");
    }
  }
  // Paco (evento): piernas flacas con piel y tatuajes + botitas negras de caña corta
  function pacoLegs(g, o) {
    const sk = o.skin || SK;
    g.r(-4, -9, 2, 5, sk);
    g.r(3, -9, 2, 5, sk);
    tattoo(g, -4, -9, 2, 5, 31);
    tattoo(g, 3, -9, 2, 5, 32);
    [-5, 2].forEach((bx) => {
      g.r(bx, -5, 4, 4, "#241f27");
      g.r(bx, -5, 4, 1, "#4a4352"); // borde de la bota
      g.r(bx - 1, -2, 6, 2, "#121016"); // suela
      g.p(bx + 1, -4, "#7a7288"); // brillo
    });
  }
  function torso(g, col, sh, hi, w, x0) {
    w = w || 13;
    x0 = x0 == null ? -6 : x0;
    g.r(x0 + 1, -23, w - 2, 1, col);
    g.r(x0, -22, w, 12, col);
    if (sh) g.r(x0 + w - 2, -22, 2, 12, sh);
    if (hi) g.r(x0 + 1, -22, 1, 10, hi);
  }

  // ---- Cuerpos de PERFIL (para el beso), fieles al diseño de frente ----
  function sideBlazer(g, o) {
    const sk = o.skin || "#d9a47a";
    // pantalón barroco (una pierna tapa a la otra) y zapatos negros apuntando al frente
    pr(g, -4, -12, 9, 9, "baroque", 8, 3);
    g.r(0, -12, 1, 9, "#0f1535");
    g.r(-4, -3, 10, 3, "#17171c");
    g.r(-4, -3, 10, 1, "#3a3a44");
    // blazer blanco: espalda, frente abierto con camisa de leopardo y solapa
    g.r(-4, -23, 9, 12, "#f4f1ea");
    g.r(-3, -24, 7, 1, "#f4f1ea");
    g.r(-4, -22, 2, 11, "#dcd8ce");
    pr(g, 3, -22, 2, 10, "leopard", 2, 2);
    g.r(2, -22, 1, 11, "#d0ccc2");
    g.r(5, -22, 1, 4, "#dcd8ce");
    g.r(1, -17, 2, 5, "#16161b"); // etiqueta negra colgando
    g.r(1, -16, 1, 2, "#9a9aa8");
    // brazo (manga blanca) hacia abajo y mano (o.noArm: el brazo se dibuja aparte)
    if (!o.noArm) {
      g.l(-1, -20, 0, -12, "#f4f1ea", 3);
      g.r(-1, -20, 1, 8, "#dcd8ce");
      g.r(-1, -13, 3, 3, sk);
    }
  }
  function sideJacket(g, o) {
    const sk = o.skin || SK;
    // piernas finas con tatuajes y botas
    g.r(-2, -9, 2, 5, sk);
    g.r(1, -9, 2, 5, sk);
    tattoo(g, -2, -9, 2, 5, 31);
    tattoo(g, 1, -9, 2, 5, 32);
    g.r(-3, -5, 8, 4, "#241f27");
    g.r(-3, -5, 8, 1, "#4a4352");
    g.r(-4, -2, 10, 2, "#121016");
    g.p(0, -4, "#7a7288");
    // short barroco
    pr(g, -4, -13, 9, 3, "shorts", 4, 3);
    g.r(-4, -10, 9, 1, "#20243a");
    // chaqueta burdeos brillante, remera barroca al frente y pañuelo
    gloss(g, -4, -23, 9, 11, "#4a1a22", 3, "#b0707a");
    pr(g, 2, -23, 3, 11, "baroque", 5, 2);
    pr(g, 1, -23, 3, 3, "shorts", 2, 2);
    g.p(-4, -18, "#ffd34d");
    g.p(4, -14, "#ffd34d");
    // brazo
    g.l(-1, -20, 0, -12, "#4a1a22", 3);
    g.r(-2, -20, 1, 8, "#b0707a");
    g.r(-1, -13, 3, 3, sk);
  }
  /* Outfits: cada uno dibuja el cuerpo (sin cabeza). dir = 'front' | 'back' | 'side' */
  const OUTFITS = {
    // Paco · look de entrada: chaqueta de plástico marrón, remera barroca, short, calcetas largas
    jacket(g, o, dir) {
      if (dir === "side") return sideJacket(g, o);
      pacoLegs(g, o);
      pr(g, -6, -13, 13, 3, "shorts", 4, 3);
      g.r(-6, -10, 13, 1, "#20243a");
      gloss(g, -6, -23, 13, 11, "#4a1a22", 3, "#b0707a");
      if (dir !== "back") {
        pr(g, -3, -23, 7, 11, "baroque", 5, 2);
        pr(g, -1, -23, 3, 4, "shorts", 2, 2); // pañuelo estampado al cuello
        g.r(-6, -18, 1, 1, "#ffd34d");
        g.r(6, -18, 1, 1, "#ffd34d");
        g.r(-6, -14, 1, 1, "#ffd34d");
        g.r(6, -14, 1, 1, "#ffd34d"); // botones dorados
      }
      armsDraw(g, o.arms || "down", "#4a1a22", SK, { sleeveDk: "#b0707a" });
    },
    // Paco (alfombra roja) · camisa y short con estampado barroco multicolor, manga larga
    printed(g, o, dir) {
      pacoLegs(g, o);
      pr(g, -6, -13, 13, 4, "shorts", 3, 3);
      g.r(-6, -10, 13, 1, "#20243a");
      pr(g, -6, -23, 13, 10, "shorts", 3, 3);
      g.r(-6, -14, 13, 1, "#14121a"); // cinturón negro
      g.r(0, -14, 2, 1, "#d8b04a");
      if (dir !== "back") {
        g.r(-2, -23, 5, 2, SK);
        g.r(-1, -21, 3, 1, "#f3e6a6");
      }
      [-9, 7].forEach((ax) => {
        pr(g, ax, -22, 3, 10, "shorts", 3, 3);
        g.r(ax, -13, 3, 1, "#14121a");
        g.r(ax, -12, 3, 3, SK);
      });
    },
    // Paco (evento) · sin chaqueta: remera barroca de manga larga + short
    shirt(g, o, dir) {
      pacoLegs(g, o);
      pr(g, -6, -13, 13, 3, "shorts", 4, 3);
      g.r(-6, -10, 13, 1, "#20243a");
      g.r(-6, -23, 13, 10, "#10173f");
      pr(g, -6, -23, 13, 10, "baroque", 5, 2);
      g.r(-6, -14, 13, 1, "#20243a");
      if (dir !== "back") {
        g.r(-2, -23, 5, 2, SK);
        g.r(-1, -21, 3, 1, "#f3e6a6");
      }
      [-9, 7].forEach((ax) => {
        g.r(ax, -22, 3, 1, "#10173f");
        pr(g, ax, -22, 3, 10, "baroque", 5, 2);
        g.r(ax, -13, 3, 1, "#10173f");
        g.r(ax, -12, 3, 3, SK);
      });
    },
    // Karol G (evento): vestido largo blanco drapeado, hombros descubiertos
    gown(g, o, dir) {
      const sk = o.skin || SK,
        n = o.slim ? 2 : 0;
      g.r(-7 + n, -12, 15 - 2 * n, 12, "#f6f4ee");
      g.r(-8 + n, -5, 17 - 2 * n, 5, "#f0ede6");
      g.r(-9 + n, -2, 19 - 2 * n, 2, "#e4e0d6");
      g.r(3 - n, -12, 4 - (n ? 1 : 0), 12, "#e8e4da");
      g.r(-3, -10, 1, 9, "#e4e0d6");
      g.r(1, -9, 1, 8, "#e4e0d6");
      g.r(-6 + n, -23, 13 - 2 * n, 4, sk);
      g.r(-5 + n, -24, 11 - 2 * n, 1, sk);
      g.r(-6 + n, -19, 13 - 2 * n, 8, "#f6f4ee");
      g.r(-6 + n, -19, 13 - 2 * n, 1, "#ffffff");
      g.r(-6 + n, -13, 13 - 2 * n, 2, "#e8e4da");
      g.r(-1, -18, 1, 5, "#e4e0d6");
      g.p(-4 + n, -13, "#cfd6e0");
      g.p(-3 + n, -12, "#cfd6e0");
      g.p(-4 + n, -12, "#aab4c4");
      if (o.slim) {
        g.l(-4, -21, -6, -8, sk, 2);
        g.l(4, -21, 6, -8, sk, 2);
        g.r(-7, -9, 3, 3, sk);
        g.r(5, -9, 3, 3, sk);
        g.p(-7, -10, "#cfd6e0");
        g.p(7, -10, "#cfd6e0");
      } else {
        g.r(-8 + n, -22, 3, 14, "#ecebe6");
        g.r(-8 + n, -22, 1, 14, "#dcd8ce");
        armsDraw(g, o.arms || "down", sk, sk, {});
        g.p(-9, -12, "#cfd6e0"); // pulsera
        g.p(9, -12, "#cfd6e0");
        g.p(9, -15, "#6a4a30"); // tatuaje (mariposa)
      }
    },
    // Maluma (evento): camisa blanca, pantalón café acampanado con franja blanca, brazos cruzados con tatuajes
    maluma(g, o, dir) {
      g.r(-6, -12, 6, 12, "#4a2f22");
      g.r(1, -12, 6, 12, "#4a2f22");
      g.r(-7, -5, 7, 5, "#4a2f22");
      g.r(1, -5, 8, 5, "#4a2f22");
      g.r(-1, -12, 3, 12, "#3a2418");
      g.r(-6, -12, 13, 1, "#e8e4dc");
      g.r(-6, -11, 13, 1, "#2a1a12");
      g.r(-7, -2, 7, 2, "#241812");
      g.r(1, -2, 8, 2, "#241812");
      torso(g, "#f6f6f4", "#dcdad2", "#ffffff");
      if (dir !== "back") {
        g.r(-2, -23, 5, 3, "#d9a47a");
        g.r(-1, -20, 3, 1, "#c99872");
        g.r(0, -19, 1, 7, "#dcdad2");
      }
      armsDraw(g, o.arms || "hold", "#f6f6f4", "#d9a47a", { sleeveDk: "#dcdad2" });
      const pose = o.arms || "hold",
        PP = typeof pose === "string" ? ARMS[pose] : pose;
      if (pose !== "hold" && PP) {
        [PP.L, PP.R].forEach((h) => {
          g.p(h[0], h[1] + 1, "#3a3a4a");
          g.p(h[0] + 1, h[1], "#3a3a4a");
        });
      }
      if (pose === "hold") {
        g.p(-5, -15, "#3a3a4a");
        g.p(-3, -14, "#3a3a4a");
        g.p(3, -15, "#3a3a4a");
        g.p(5, -14, "#3a3a4a");
        g.p(-4, -16, "#2a2a30"); // reloj
      }
    },
    // Ca7riel · look de entrada: blazer blanco, cuello leopardo, pantalón barroco ancho, sandalias
    blazer(g, o, dir) {
      if (dir === "side") return sideBlazer(g, o);
      pr(g, -7, -12, 15, 12, "baroque", 8, 3);
      g.r(0, -12, 1, 12, "#0f1535");
      g.r(-7, -3, 7, 3, "#17171c");
      g.r(1, -3, 7, 3, "#17171c");
      torso(g, "#f4f1ea", "#dcd8ce", null);
      if (dir !== "back") {
        pr(g, -4, -23, 9, 3, "leopard", 2, 2);
        if (o.necklace) {
          g.r(-3, -21, 7, 1, "#c4602b");
          g.p(-1, -20, "#e8b93c");
          g.p(1, -20, "#e8b93c");
        }
        g.r(-1, -20, 2, 9, "#d0ccc2");
        g.r(-3, -17, 1, 1, "#8a8a92");
        g.r(3, -17, 1, 1, "#8a8a92");
        g.r(-3, -13, 1, 1, "#8a8a92");
        g.r(3, -13, 1, 1, "#8a8a92");
        g.r(-3, -20, 1, 6, "#16161b");
        g.r(-4, -17, 4, 5, "#1a1a20");
        g.p(-3, -16, "#9a9aa8");
      } else pr(g, -5, -23, 11, 2, "leopard", 2, 2);
      armsDraw(g, o.arms || "down", "#f4f1ea", "#d9a47a", {
        sleeveDk: "#dcd8ce",
      });
    },
    // camisa tigre + short (Paco en el kit de bienvenida)
    tiger(g, o, dir) {
      legs(g, o, { bare: true, tat: true, short: 4, shoes: "#2a2a30" });
      pr(g, -6, -12, 13, 5, "tiger", 9, 3);
      pr(g, -6, -23, 13, 12, "tiger", 4, 3);
      g.r(5, -22, 2, 11, "#6b3a2a");
      armsDraw(g, o.arms || "down", "#d98a2b", SK, { sleeveDk: "#9a4b1f" });
    },
    // chaqueta violeta barroca + pantalón violeta (Ca7riel en el kit)
    violet(g, o, dir) {
      pr(g, -6, -12, 13, 12, "violet", 10, 3);
      g.r(0, -12, 1, 12, "#2a1a5e");
      g.r(-6, -3, 6, 3, "#17171c");
      g.r(1, -3, 7, 3, "#17171c");
      pr(g, -6, -23, 13, 12, "violet", 6, 3);
      pr(g, -4, -23, 9, 3, "leopard", 3, 2);
      g.r(0, -20, 1, 9, "#2a1a5e");
      armsDraw(g, o.arms || "down", "#5b3fb5", "#d9a47a", {
        sleeveDk: "#2a1a5e",
      });
    },
    // bata de toalla blanca + pantalón blanco
    robe(g, o, dir) {
      legs(g, o, { col: "#f2f2f4", col2: "#e0e1e6", shoes: "#ffffff" });
      torso(g, "#f6f6f8", "#dcdee4", "#ffffff");
      g.r(-6, -13, 13, 2, "#d8dae2");
      g.r(-1, -22, 2, 10, "#dcdee4");
      armsDraw(g, o.arms || "down", "#f6f6f8", SK, { sleeveDk: "#dcdee4" });
    },
    // jersey blanco + cinturón + pantalón blanco (Paco en arteterapia)
    white(g, o, dir) {
      legs(g, o, { col: "#f4f4f6", col2: "#e0e1e6", shoes: "#ffffff" });
      torso(g, "#f6f6f8", "#dcdee4", "#ffffff");
      g.r(-6, -13, 13, 2, "#6b5a44");
      g.r(-1, -13, 3, 2, "#a8946a");
      g.r(-3, -23, 7, 2, "#ffffff");
      armsDraw(g, o.arms || "down", "#f6f6f8", SK, { sleeveDk: "#dcdee4" });
    },
    // bata oscura larga + pantalón gris (Ca7riel en arteterapia)
    darkrobe(g, o, dir) {
      legs(g, o, { col: "#8a8a90", col2: "#6d6d74", shoes: "#1a1a22" });
      torso(g, "#4a3f3b", "#3a312e", "#6a5a55");
      g.r(-7, -12, 15, 5, "#4a3f3b");
      g.r(5, -12, 3, 5, "#3a312e");
      g.r(-3, -23, 7, 2, "#8a8f98");
      armsDraw(g, o.arms || "down", "#4a3f3b", SK, {
        sleeveDk: "#3a312e",
        mitt: o.mitt,
      });
    },
    // mono de bebé (onesie) con capucha
    onesie(g, o, dir) {
      const c = o.col || "#a9b0bd",
        d = o.colDk || "#8a92a2";
      g.r(-5, -10, 4, 10, c);
      g.r(2, -10, 4, 10, c);
      g.r(-6, -3, 6, 3, d);
      g.r(1, -3, 7, 3, d);
      torso(g, c, d, "#c4cad6");
      g.r(-1, -22, 2, 11, d);
      armsDraw(g, o.arms || "down", c, SK, { sleeveDk: d, mitt: c });
    },
    // todo negro (Paco / Ca7riel en la terapia del dolor)
    black(g, o, dir) {
      legs(g, o, { col: "#1d1d24", shoes: "#0e0e13" });
      g.r(-7, -12, 15, 3, "#2a2a33");
      g.r(-6, -9, 13, 2, "#15151a");
      torso(g, "#17171c", "#0e0e13", "#2a2a33");
      g.r(-3, -23, 7, 2, "#17171c");
      armsDraw(g, o.arms || "down", "#17171c", SK, {
        sleeveDk: "#0e0e13",
        mitt: o.mitt,
      });
    },
    // torso desnudo + short azul + malla (Ca7riel en la terapia del dolor)
    bare(g, o, dir) {
      legs(g, o, { col: "#25252c", shoes: "#0e0e13", len: 10 });
      g.r(-7, -12, 15, 7, "#7a9cc4");
      g.r(-7, -12, 15, 2, "#9aa5a6");
      g.r(-7, -10, 15, 1, "#17171c");
      g.r(0, -9, 1, 4, "#d6e2f0");
      g.r(-6, -22, 13, 10, "#e0b08c");
      g.r(-5, -23, 11, 1, "#e0b08c");
      g.r(-6, -22, 1, 10, "#c99872");
      g.r(6, -22, 1, 10, "#c99872");
      g.r(-6, -16, 13, 2, "#17171c"); // top deportivo
      if (dir === "back") {
        // guadaña tatuada
        g.l(-2, -22, 0, -12, "#2a2a3a", 1);
        g.l(-5, -22, 0, -18, "#2a2a3a", 1);
        g.l(-4, -21, 3, -19, "#2a2a3a", 1);
        g.p(-5, -21, "#2a2a3a");
      } else {
        g.p(-3, -20, "#c99872");
        g.p(3, -20, "#c99872");
      }
      armsDraw(g, o.arms || "down", "#e0b08c", "#e0b08c", {
        sleeveDk: "#c99872",
      });
      if (o.arms === "down" || !o.arms)
        tattoo(g, -9, -19, 3, 6, 41, "#2a2a3a", 0.5);
    },
    // torso al aire con tatuajes (baño de hielo)
    shirtless(g, o, dir) {
      legs(g, o, { bare: true, shoes: "#17171c" });
      g.r(-6, -10, 13, 10, "#17171c");
      g.r(-6, -22, 13, 12, "#e0b08c");
      g.r(-5, -23, 11, 1, "#e0b08c");
      g.r(-6, -22, 1, 12, "#c99872");
      g.r(6, -22, 1, 12, "#c99872");
      tattoo(g, -6, -22, 13, 11, o.tat || 51, "#2a2a3a", 0.28);
      g.p(-2, -19, "#b98860");
      g.p(2, -19, "#b98860");
      armsDraw(g, o.arms || "down", "#e0b08c", "#e0b08c", {
        sleeveDk: "#c99872",
      });
    },
    // suéter peludo (gris o blanco) + short
    sweater(g, o, dir) {
      const c = o.col || "#c9cbd1",
        d = o.colDk || "#a9acb4";
      legs(g, o, { bare: true, short: 3, shoes: "#ffffff" });
      g.r(-6, -10, 13, 5, o.shorts || "#4a4f5e");
      torso(g, c, d, "#e6e7ea");
      g.r(-4, -23, 9, 2, c);
      for (let i = 0; i < 26; i++)
        g.p(
          -6 + ((i * 5) % 13),
          -22 + ((i * 7) % 12),
          cellRand(i, 3, 7) > 0.5 ? "#e8e9ec" : d,
        );
      armsDraw(g, o.arms || "down", c, SK, { sleeveDk: d, mitt: c });
    },
    // uniforme blanco (enfermeras, recepción)
    nurse(g, o, dir) {
      legs(g, o, { col: "#fafafa", col2: "#e0e2e8", shoes: "#ffffff" });
      torso(g, "#f6f7f8", "#dfe2e6", "#ffffff");
      g.r(-3, -23, 7, 2, "#e8eaee");
      armsDraw(g, o.arms || "down", "#f6f7f8", o.hand || "#e8b894", {
        sleeveDk: "#dfe2e6",
      });
    },
  };

  /* actor(g, x, y, o) → dibuja un personaje chibi completo.  o.flip espeja (mira a la izquierda) */
  function actor(g, x, y, o) {
    o = o || {};
    const ctx = g.ctx;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y + (o.dy || 0)));
    if (o.rot) ctx.rotate(o.rot);
    if (o.flip) ctx.scale(-1, 1);
    if (o.scale) ctx.scale(o.scale, o.scale); // escala entera: primer plano (perspectiva)
    const dir = o.dir || "front";
    if (!o.noShadow && !o.rot) {
      ctx.globalAlpha = 0.2;
      g.e(0, -1, 9, 2, "#000000");
      ctx.globalAlpha = 1;
    }
    (OUTFITS[o.outfit] || OUTFITS.robe)(g, o, dir);
    // cuello
    g.r(-2, -24, 5, 3, dir === "back" ? "#d6a47c" : o.skin || SKS);
    if (dir === "back") headBack(g, o);
    else if (dir === "side") headSide(g, o);
    else headFront(g, o);
    ctx.restore();
  }

  __FSE.fig = {
    actor,
    HAIR,
    PRINTS,
    pr,
    gloss,
    tattoo,
    printColor,
    ARMS,
    OUTFITS,
    headFront,
    headSide,
    hat,
  };

  /* contorno de 1 px alrededor de lo dibujado (look del juego) */
  __FSE.outline = function (ctx, w, h, color) {
    const img = ctx.getImageData(0, 0, w, h),
      d = img.data;
    const col = hex(color);
    const out = new Uint8Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (d[i + 3] > 120) continue;
        const nb = (xx, yy) =>
          xx >= 0 &&
          yy >= 0 &&
          xx < w &&
          yy < h &&
          d[(yy * w + xx) * 4 + 3] > 120;
        if (nb(x - 1, y) || nb(x + 1, y) || nb(x, y - 1) || nb(x, y + 1))
          out[y * w + x] = 1;
      }
    for (let k = 0; k < out.length; k++)
      if (out[k]) {
        const i = k * 4;
        d[i] = col[0];
        d[i + 1] = col[1];
        d[i + 2] = col[2];
        d[i + 3] = 255;
      }
    ctx.putImageData(img, 0, 0);
  };
})();
/* ---------------- Escenas 1-6 (120 x 120 px, personajes chibi) ---------------- */
(function () {
  "use strict";
  const { cellRand, fig } = __FSE;
  const A = fig.actor,
    pr = fig.pr;
  const SC = (__FSE.scenes = __FSE.scenes || []);
  const tick = (t, speed, ph) => Math.floor(t * speed + (ph || 0));
  const bob = (t, a, ph) => (a ? tick(t, 2, ph) % 2 : 0);

  /* ---------- común: lobby con ventanales ---------- */
  function lobbyBg(g, mode) {
    g.r(0, 0, 120, 120, "#e3d5b8");
    const door = (x, w) => {
      g.r(x, 0, w, 62, "#6b4a2e");
      g.r(x + 2, 2, w - 4, 58, "#d6e4da");
      g.vgrad(x + 2, 2, w - 4, 22, ["#8fb07a", "#b9cdb0"], 4);
      g.r(x + 2, 24, w - 4, 36, "#c9d3c8");
      g.r(x + 2, 38, w - 4, 6, "#d9d6c8");
      g.r(x + Math.floor(w / 2) - 1, 0, 2, 62, "#6b4a2e");
      g.r(x + 2, 26, w - 4, 2, "#6b4a2e");
      g.r(x + w - 5, 32, 2, 8, "#d8c38a");
    };
    if (mode === "wide") {
      door(2, 38);
      door(42, 38);
      door(82, 36);
    } else {
      door(62, 28);
      door(92, 26);
    }
    g.r(0, 60, 120, 4, "#b99a6a");
    g.r(0, 64, 120, 56, "#cdbd98");
    for (let y = 64; y < 120; y++)
      for (let x = 0; x < 120; x++) {
        const n = cellRand(x >> 1, y >> 1, 9);
        if (n > 0.78) g.p(x, y, "#c0af88");
        else if (n < 0.14) g.p(x, y, "#d8cba8");
      }
    const beam = (x0, w, col) => {
      for (let y = 64; y < 120; y++) {
        const sh = Math.floor((y - 64) * 0.9);
        g.chk(x0 - sh, y, w + Math.floor((y - 64) * 0.35), 1, col, y);
      }
    };
    beam(24, 12, "#eadfc4");
    beam(66, 14, "#eadfc4");
    beam(100, 10, "#e4d8bb");
  }
  const SOFT = { who: "other", outfit: "nurse", hc: "#f1e6c8", hh: "#fffbe6" }; // Sting (recepción)

  /* ===== 1 · EL BOLSO ===== */
  SC.push({
    id: "bolso",
    title: "LA BOLSITA",
    sub: "CHECK-IN · RECEPCIÓN",
    who: ["paco"],
    accent: "#e8b93c",
    bg(g) {
      g.vgrad(0, 0, 120, 78, ["#e9dfc9", "#ddd0b4"], 5);
      for (let y = 4; y < 70; y += 4)
        for (let x = y % 8 ? 2 : 0; x < 120; x += 4) g.p(x, y, "#e0d4ba");
      // ventana
      g.r(6, 10, 30, 38, "#8a6a44");
      g.r(8, 12, 26, 34, "#cfe6f0");
      g.r(8, 12, 26, 12, "#e4f2f6");
      g.r(20, 12, 2, 34, "#8a6a44");
      g.r(8, 28, 26, 2, "#8a6a44");
      g.e(15, 36, 4, 2, "#fff");
      g.e(26, 20, 3, 2, "#fff");
      // cuadro dorado
      g.r(84, 12, 28, 26, "#c79a3a");
      g.r(86, 14, 24, 22, "#a05a3a");
      g.e(98, 25, 6, 6, "#e8b93c");
      g.e(98, 25, 3, 3, "#c4302b");
      g.r(88, 30, 20, 4, "#7a3a28");
      // piso
      g.r(0, 104, 120, 16, "#b8a98a");
      g.chk(0, 104, 120, 16, "#c4b698");
    },
    fg(g, t, a) {
      const k = bob(t, a);
      A(g, 44, 98, {
        ...SOFT,
        who: "other",
        arms: { L: [-9, -11], R: [18, -24 + k] },
        mouth: "smile",
        dy: 0,
      });
      // mostrador
      g.r(0, 80, 120, 4, "#f0e4c8");
      g.r(0, 80, 120, 1, "#fff6dc");
      g.r(0, 84, 120, 22, "#cdb78a");
      g.r(0, 84, 120, 2, "#a98f5c");
      for (let x = 6; x < 120; x += 20) {
        g.r(x, 88, 14, 14, "#c0a97a");
        g.r(x, 88, 14, 1, "#d9c597");
        g.r(x, 101, 14, 1, "#a98f5c");
      }
      g.r(0, 106, 120, 2, "#8a734a");
      // lapiceras azules y campanita
      g.r(6, 77, 12, 2, "#2a4fd0");
      g.r(8, 75, 12, 2, "#3a63e0");
      g.r(100, 77, 12, 2, "#2a4fd0");
      g.e(24, 77, 3, 2, "#e8b93c");
      g.p(24, 74, "#fff2b0");
      // bolso negro charol con medalla dorada
      g.r(62, 68, 15, 11, "#0d0d12");
      g.r(63, 66, 13, 3, "#0d0d12");
      g.r(63, 68, 13, 1, "#4a4a58");
      g.r(63, 72, 13, 1, "#2a2a34");
      g.e(69, 73, 3, 3, "#e8b93c");
      g.p(68, 72, "#fff2b0");
      g.p(70, 74, "#a97a19");
      // asa: arco centrado, sujeto a las dos esquinas de arriba del bolso
      {
        let py = 66;
        for (let i = 0; i <= 11; i++) {
          const hx = 64 + i,
            hy = 66 - Math.round(Math.sin((i / 11) * Math.PI) * 7);
          for (let yy = Math.min(py, hy); yy <= Math.max(py, hy); yy++) {
            g.p(hx, yy, "#e8b93c");
            g.p(hx, yy + 1, "#c99a22");
          }
          py = hy;
        }
        g.p(64, 66, "#a97a19");
        g.p(75, 66, "#a97a19");
      }
      // Paco de perfil (mira a la izquierda), recibiendo el bolso
      A(g, 84, 112, {
        who: "paco",
        outfit: "jacket",
        dir: "side",
        flip: true,
        glasses: false,
        mouth: "sad",
        tear: true,
        eyes: "open",
        arms: { L: [-9, -11], R: [19, -34 + k] },
        dy: bob(t, a, 1),
      });
    },
    ov(g, t, a) {
      if (a) {
        const s = [
          [69, 72],
          [72, 70],
          [67, 75],
          [70, 68],
        ][tick(t, 3) % 4];
        g.p(s[0], s[1], "#ffffff");
        g.p(s[0] - 1, s[1], "#fff2b0");
        g.p(s[0] + 1, s[1], "#fff2b0");
        g.p(s[0], s[1] - 1, "#fff2b0");
        g.p(s[0], s[1] + 1, "#fff2b0");
      }
    },
  });

  /* ===== 2 · PRIMER DÍA ===== */
  SC.push({
    id: "lobby",
    title: "PRIMER DÍA",
    sub: "LOBBY · BIENVENIDOS",
    who: ["paco", "ca"],
    accent: "#6fa8c8",
    bg(g) {
      lobbyBg(g, "wide");
    },
    fg(g, t, a) {
      const pb = bob(t, a);
      A(g, 38, 104, {
        who: "paco",
        outfit: "jacket",
        glasses: true,
        mouth: "smile",
        arms: "down",
        dy: pb,
      });
      // lleva el bolso negro con medalla dorada colgando de la manito
      g.l(46, 95 + pb, 46, 99 + pb, "#e8b93c", 1);
      g.l(51, 95 + pb, 51, 99 + pb, "#e8b93c", 1);
      g.r(46, 94 + pb, 6, 1, "#e8b93c");
      g.r(45, 92 + pb, 8, 4, "#f0c4b0");
      g.r(45, 95 + pb, 8, 1, "#c48f78"); // manito agarrando el asa
      g.r(42, 100 + pb, 14, 9, "#0d0d12");
      g.r(43, 99 + pb, 12, 2, "#0d0d12");
      g.r(43, 102 + pb, 12, 1, "#4a4a58");
      g.e(49, 105 + pb, 2, 2, "#e8b93c");
      g.p(48, 104 + pb, "#fff2b0");
      A(g, 84, 104, {
        who: "ca",
        outfit: "blazer",
        hat: true,
        mouth: "smile",
        arms: "down",
        skin: "#e2b088",
        dy: bob(t, a, 1),
      });
      // cabecita de Sting en primer plano
      g.e(12, 124, 12, 12, "#f1e6c8");
      g.e(9, 118, 6, 3, "#fffbe6");
      for (let i = 0; i < 7; i++)
        g.p(4 + i * 3, 114 + ((i * 3) % 4), "#d8c9a0");
    },
  });

  /* ===== 3 · KIT DE BIENVENIDA ===== */
  SC.push({
    id: "toallas",
    title: "KIT DE BIENVENIDA",
    sub: "BATAS · FORMULARIOS · LOBBY",
    who: ["paco", "ca"],
    accent: "#e8742a",
    bg(g) {
      lobbyBg(g, "right");
      g.r(0, 0, 60, 62, "#e8dcc2");
      // banco con un señor sentado
      g.r(6, 30, 52, 3, "#b8874f");
      g.r(6, 30, 52, 1, "#d1a56a");
      g.r(8, 33, 3, 14, "#5a3c22");
      g.r(52, 33, 3, 14, "#5a3c22");
      g.r(8, 14, 48, 10, "#b8874f");
      g.r(8, 14, 48, 2, "#d1a56a");
      g.r(8, 22, 48, 2, "#7a5530");
      g.r(26, 12, 14, 14, "#2a2a32");
      g.r(28, 6, 10, 9, "#f0c8a0");
      g.r(28, 4, 10, 3, "#c4c4ca");
      g.r(30, 9, 2, 2, "#2d2430");
      g.r(35, 9, 2, 2, "#2d2430");
      g.r(26, 26, 14, 6, "#2a2a32");
      g.r(26, 32, 6, 3, "#f4f4f8");
      g.r(34, 32, 6, 3, "#f4f4f8");
      g.r(38, 16, 9, 7, "#f6f6f6");
    },
    fg(g, t, a) {
      const towel = (x, y) => {
        g.r(x, y, 14, 9, "#fbfbfb");
        g.r(x, y + 6, 14, 3, "#dfe1e8");
        g.r(x + 1, y - 2, 9, 3, "#fbfbfb");
        g.r(x + 8, y - 4, 7, 4, "#f0ece0");
        g.r(x + 9, y - 3, 5, 1, "#c4302b");
        g.r(x + 9, y - 1, 5, 1, "#2c5aa0");
      };
      A(g, 40, 108, {
        who: "paco",
        outfit: "tiger",
        dir: "side",
        glasses: false,
        mouth: "smile",
        arms: { L: [6, -15], R: [10, -14] },
        dy: bob(t, a),
      });
      towel(48, 90 + bob(t, a));
      A(g, 86, 108, {
        who: "ca",
        outfit: "violet",
        dir: "side",
        mouth: "smile",
        skin: "#e2b088",
        arms: { L: [6, -15], R: [10, -14] },
        dy: bob(t, a, 1),
      });
      towel(94, 90 + bob(t, a, 1));
      g.e(10, 122, 12, 12, "#f1e6c8");
      g.e(7, 116, 6, 3, "#fffbe6");
      for (let i = 0; i < 7; i++)
        g.p(2 + i * 3, 112 + ((i * 3) % 4), "#d8c9a0");
    },
  });

  /* ===== 4 · RITUAL DE SONIDO (vista cenital) ===== */
  SC.push({
    id: "estudio",
    title: "RITUAL DE SONIDO",
    sub: "SALA CIRCULAR",
    who: ["paco", "ca"],
    accent: "#d6cfc4",
    bg(g) {
      g.r(0, 0, 120, 120, "#1d1512");
      for (let y = 0; y < 120; y += 4)
        for (let x = ((y / 4) % 2) * 3; x < 120; x += 6)
          g.r(x, y, 5, 1, "#271c18");
      g.e(60, 62, 57, 55, "#2a1f1a");
      g.e(60, 62, 54, 52, "#b9b1a5");
      g.e(60, 62, 52, 50, "#d6cfc4");
      for (let i = 0; i < 700; i++) {
        const x = 8 + Math.floor(cellRand(i, 1, 4) * 104),
          y = 14 + Math.floor(cellRand(i, 2, 4) * 96);
        if (((x - 60) / 52) ** 2 + ((y - 62) / 50) ** 2 < 0.94)
          g.p(x, y, cellRand(i, 3, 4) > 0.5 ? "#c9c2b6" : "#e3ddd2");
      }
      const cab = (pts) => {
        for (let i = 0; i < pts.length - 1; i++)
          g.l(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], "#17151a", 1);
      };
      cab([
        [30, 38],
        [36, 46],
        [48, 42],
        [58, 50],
        [52, 58],
        [62, 64],
        [72, 56],
        [80, 62],
      ]);
      cab([
        [84, 26],
        [70, 34],
        [64, 44],
        [56, 52],
        [48, 60],
        [44, 72],
        [34, 86],
      ]);
      cab([
        [96, 44],
        [86, 50],
        [76, 58],
        [66, 68],
        [60, 78],
        [54, 90],
        [46, 100],
      ]);
      cab([
        [20, 54],
        [28, 62],
        [40, 66],
        [50, 62],
      ]);
      cab([
        [10, 10],
        [3, 24],
        [6, 30],
      ]);
      cab([
        [96, 6],
        [108, 14],
        [116, 6],
      ]);
    },
    fg(g, t, a) {
      const spk = (x, y, w, h) => {
        g.r(x, y, w, h, "#121216");
        g.r(x, y, w, 1, "#2a2a32");
        g.e(x + w / 2, y + h / 2 + 1, w / 3, w / 3, "#26262e");
        g.e(x + w / 2, y + h / 2 + 1, w / 6, w / 6, "#0a0a0e");
      };
      spk(46, 14, 18, 16);
      spk(78, 14, 20, 17);
      g.r(86, 8, 8, 3, "#f0f0f0");
      g.r(52, 8, 4, 6, "#cfc2a0");
      g.r(92, 40, 14, 11, "#2a2a30");
      g.r(92, 40, 14, 2, "#46464e");
      g.r(96, 44, 6, 2, "#8a8a92");
      g.r(58, 46, 18, 5, "#121216");
      for (let i = 0; i < 8; i++) g.p(60 + i * 2, 48, "#46c46a");
      g.r(42, 76, 20, 7, "#dfe3e6");
      g.r(43, 77, 18, 1, "#aab0b6");
      for (let i = 0; i < 6; i++) g.p(45 + i * 3, 80, "#ee7a3a");
      g.r(52, 54, 5, 4, "#2a2a30");
      g.r(64, 60, 6, 4, "#121216");
      // guitarra eléctrica (abajo-izq) y bajo (derecha)
      g.l(24, 100, 52, 86, "#1a1a20", 8);
      g.l(18, 104, 28, 98, "#1a1a20", 9);
      g.r(30, 94, 8, 4, "#e8e8ee");
      g.l(34, 93, 58, 82, "#9b6a3a", 3);
      g.l(58, 82, 68, 76, "#2a1d12", 3);
      for (let i = 0; i < 5; i++) g.p(36 + i * 5, 92 - i * 2, "#d8c8a0");
      g.l(96, 64, 78, 80, "#17171c", 9);
      g.l(74, 84, 82, 76, "#17171c", 8);
      g.r(80, 70, 8, 6, "#e8e8ee");
      g.l(94, 62, 108, 44, "#9b6a3a", 2);
      g.l(108, 44, 112, 40, "#2a1d12", 3);
      // Paco arrodillado sobre la alfombra, mirando a cámara con las manos en las orejas
      const k = bob(t, a);
      A(g, 28, 68, {
        who: "paco",
        outfit: "robe",
        mouth: "open",
        eyes: "open",
        arms: { L: [-10, -30 - k], R: [10, -30 - k] },
        dy: 0,
      });
      g.e(28, 63, 9, 5, "#f6f6f8");
      g.e(28, 64, 9, 2, "#e0e1e6"); // la bata se abre en el suelo
      // Ca7riel acostado con bata blanca (cabeza oscura rizada, zapatillas blancas)
      A(g, 70, 70, {
        who: "ca",
        outfit: "robe",
        rot: Math.PI / 2 + 0.25,
        dir: "front",
        mouth: "line",
        eyes: "closed",
        arms: { L: [-9, -11], R: [9, -26] },
      });
    },
    ov(g, t, a) {
      if (!a) return;
      const ph = (t * 1.4) % 1;
      [
        [55, 22],
        [88, 22],
      ].forEach((s, i) => {
        const r = 6 + ph * 14;
        for (let k = 0; k < 14; k++) {
          const ang = -0.6 + k * 0.13 + i * 0.4;
          g.p(
            s[0] + Math.cos(ang) * r,
            s[1] + Math.sin(ang) * r + 8,
            ph < 0.8 ? "#fff6d8" : "#d6cfc4",
          );
        }
      });
    },
  });

  /* ===== 5 · SKIN CHANGE ARTOTHERAPY ===== */
  function easel(g, x, y, w, h, paint) {
    g.l(x, y + h + 4, x + 3, y - 3, "#d8b078", 2);
    g.l(x + w, y + h + 6, x + w - 3, y - 3, "#d8b078", 2);
    g.l(x + w / 2, y + h + 8, x + w / 2, y + 4, "#c89a5c", 2);
    g.r(x - 2, y + h - 2, w + 4, 2, "#c89a5c");
    g.r(x, y, w, h, "#fafafa");
    g.r(x, y + h - 1, w, 1, "#d6d6dc");
    g.r(x + w - 1, y, 1, h, "#e2e2e8");
    for (let i = 0; i < (paint || 0); i++) {
      const px = x + 1 + ((i * 7) % (w - 3)),
        py = y + 2 + ((i * 11) % (h - 5));
      g.r(px, py, 3, 2, "#c8372d");
      g.p(px + 1, py + 2, "#8a1f1c");
    }
  }
  SC.push({
    id: "skin",
    title: "SKIN CHANGE ARTOTHERAPY",
    sub: "NADIE INVENTA NADA NUEVO",
    who: ["ca", "paco"],
    accent: "#c8372d",
    bg(g) {
      g.vgrad(0, 0, 120, 50, ["#eceeee", "#dcdfe0"], 5);
      g.e(60, 6, 40, 16, "#f7f8f8");
      g.e(60, 6, 34, 12, "#ffffff");
      g.e(60, 22, 70, 22, "#e4e7e7");
      g.chk(0, 30, 120, 10, "#e0e3e3");
      g.r(0, 40, 120, 7, "#9b7a58");
      g.r(0, 40, 120, 1, "#c29a6c");
      g.r(0, 46, 120, 1, "#6d5238");
      for (let x = 4; x < 120; x += 22) g.r(x, 47, 2, 6, "#6d5238");
      g.r(0, 53, 120, 6, "#222642");
      g.r(0, 53, 120, 1, "#3a3f66");
      for (let y = 59; y < 120; y++)
        g.r(0, y, 120, 1, y < 66 ? "#9dabc4" : "#a9b6cc");
      for (let r = 50; r < 130; r += 22)
        for (let x = 0; x < 120; x++) {
          const yy =
            59 +
            Math.round(
              Math.sqrt(Math.max(0, 1 - ((x - 60) / r) ** 2)) * r * 0.35,
            );
          if (yy < 120) g.p(x, yy, "#b6c2d6");
        }
    },
    fg(g, t, a) {
      const k = a ? tick(t, 3) % 2 : 0;
      easel(g, 46, 62, 18, 24, 0);
      A(g, 28, 106, {
        who: "ca",
        outfit: "darkrobe",
        red: true,
        mouth: "line",
        arms: "hold",
        mitt: "#c8372d",
        dy: bob(t, a),
      });
      easel(g, 74, 62, 18, 24, 5);
      A(g, 100, 106, {
        who: "paco",
        outfit: "white",
        red: true,
        mouth: "line",
        arms: { L: [-9, -11], R: [-19 + k * 2, -22] },
        mitt: "#c8372d",
        dy: bob(t, a, 1),
      });
      g.e(60, 114, 6, 3, "#d8d8de");
      g.e(60, 112, 5, 2, "#c8372d");
      g.e(58, 112, 2, 1, "#e5584c"); // paleta con pintura roja
      g.e(12, 116, 5, 2, "#c8372d");
      g.p(10, 115, "#e5584c");
    },
    ov(g, t, a) {
      if (a) {
        const d = tick(t, 4) % 6;
        g.p(104, 112 + d, "#c8372d");
        g.p(97, 106 + (d % 4), "#a82a22");
      }
    },
  });

  /* ===== 6 · CRYO CEREBRAL REBIRTH ===== */
  SC.push({
    id: "cryo",
    title: "GOO GOO GA GA",
    sub: "VOLVER A NACER, PARA NUNCA MORIR",
    who: ["ca", "paco"],
    accent: "#8fbfe0",
    bg(g) {
      g.vgrad(0, 0, 120, 34, ["#7f8589", "#9aa0a2"], 5);
      for (let i = 0; i < 260; i++)
        g.p(
          Math.floor(cellRand(i, 1, 8) * 120),
          Math.floor(cellRand(i, 2, 8) * 34),
          cellRand(i, 3, 8) > 0.5 ? "#aab0b2" : "#70767a",
        );
      g.e(38, 14, 24, 6, "#f6f9f8");
      g.e(38, 14, 20, 4, "#ffffff");
      g.e(94, 24, 14, 3, "#f0f4f3");
      g.r(0, 34, 120, 56, "#b9beb8");
      g.r(0, 34, 120, 2, "#a3a8a3");
      g.r(48, 38, 18, 36, "#e8f4f0");
      g.r(50, 40, 14, 32, "#f6fbf8");
      g.r(4, 62, 112, 18, "#7e9886");
      g.r(4, 62, 112, 3, "#9db5a5");
      g.r(6, 80, 108, 8, "#8fa898");
      g.r(6, 86, 108, 2, "#667d6e");
      g.r(0, 90, 120, 30, "#8d908f");
      for (let i = 0; i < 160; i++)
        g.p(
          Math.floor(cellRand(i, 4, 8) * 120),
          90 + Math.floor(cellRand(i, 5, 8) * 30),
          cellRand(i, 6, 8) > 0.5 ? "#9b9e9d" : "#7f8281",
        );
    },
    fg(g, t, a) {
      const bl = a && tick(t, 1) % 4 === 3;
      const pat = (x, y, who, col, dk, mouth, ph) =>
        A(g, x, y, {
          who,
          outfit: "onesie",
          hood: col,
          hoodDk: dk,
          col,
          colDk: dk,
          mouth,
          eyes: bl ? "closed" : "open",
          arms: "down",
          dy: bob(t, a, ph),
        });
      const nurse = (x, y, hc, hh, ph) =>
        A(g, x, y, {
          who: "other",
          outfit: "nurse",
          dir: "side",
          flip: true,
          pony: true,
          hc,
          hh,
          arms: { L: [-12, -28], R: [-12, -25] },
          mouth: "smile",
          dy: bob(t, a, ph),
        });
      pat(22, 100, "paco", "#a9b0bd", "#8a92a2", "line", 0);
      nurse(40, 106, "#cdb08c", "#e8d4b4", 1);
      pat(66, 96, "ca", "#3a6fb0", "#2a5590", "smile", 1);
      nurse(84, 102, "#6a2f24", "#8c4636", 0);
      pat(110, 104, "ca", "#a9b0bd", "#8a92a2", "line", 0);
      // osito de peluche con moño turquesa
      const b = bob(t, a);
      g.e(56, 104 + b, 8, 9, "#8a5532");
      g.e(53, 102 + b, 3, 4, "#a0683e");
      g.e(51, 92 + b, 3, 3, "#8a5532");
      g.e(61, 92 + b, 3, 3, "#8a5532");
      g.e(56, 94 + b, 6, 5, "#8a5532");
      g.e(56, 96 + b, 3, 2, "#d8b48a");
      g.p(56, 95 + b, "#2a1810");
      g.p(53, 93 + b, "#2a1810");
      g.p(59, 93 + b, "#2a1810");
      g.r(53, 99 + b, 6, 2, "#2c9c8f");
      g.p(56, 99 + b, "#7fd6cb");
      g.l(49, 100 + b, 46, 108 + b, "#8a5532", 4);
      g.l(63, 100 + b, 66, 108 + b, "#8a5532", 4);
      g.e(51, 113 + b, 4, 3, "#8a5532");
      g.e(61, 113 + b, 4, 3, "#8a5532");
    },
    ov(g, t, a) {
      if (a) {
        const f = 0.5 + 0.5 * Math.sin(t * 2);
        g.ctx.globalAlpha = 0.2 * f;
        g.e(38, 14, 24, 6, "#ffffff");
        g.ctx.globalAlpha = 1;
      }
    },
  });
})();
/* ---------------- Escenas 7-12 (120 x 120 px, personajes chibi) ---------------- */
(function () {
  "use strict";
  const { cellRand, fig } = __FSE;
  const A = fig.actor;
  const SC = (__FSE.scenes = __FSE.scenes || []);
  const tick = (t, speed, ph) => Math.floor(t * speed + (ph || 0));
  const bob = (t, a, ph) => (a ? tick(t, 2, ph) % 2 : 0);

  /* ===== 7 · REGRESIÓN HIPNÓTICA ===== */
  SC.push({
    id: "regresion",
    title: "REGRESIÓN HIPNÓTICA",
    sub: "SALA CRYO · SOFÁ VERDE",
    who: ["ca"],
    accent: "#90ac98",
    bg(g) {
      // pared celeste-grisácea con grandes planos angulares, como en la foto
      g.r(0, 0, 120, 120, "#b4c4c6");
      g.poly(
        [
          [0, 0],
          [70, 0],
          [48, 34],
          [0, 46],
        ],
        "#cbd9da",
      ); // plano claro, arriba a la izquierda
      g.poly(
        [
          [70, 0],
          [120, 0],
          [120, 28],
          [88, 36],
          [48, 34],
        ],
        "#a6b8bb",
      ); // plano oscuro, arriba a la derecha
      g.poly(
        [
          [0, 46],
          [48, 34],
          [88, 36],
          [120, 28],
          [120, 62],
          [0, 70],
        ],
        "#b9c9cb",
      );
      g.poly(
        [
          [84, 36],
          [120, 28],
          [120, 50],
          [96, 58],
        ],
        "#9fb1b4",
      ); // esquina saliente
      g.l(48, 34, 70, 0, "#e3eeee", 1);
      g.l(48, 34, 88, 36, "#9aadb0", 1);
      g.l(88, 36, 120, 28, "#8fa3a6", 1);
      g.l(0, 46, 48, 34, "#a7babc", 1);
      for (let i = 0; i < 240; i++)
        g.p(
          Math.floor(cellRand(i, 1, 6) * 120),
          Math.floor(cellRand(i, 2, 6) * 66),
          cellRand(i, 3, 6) > 0.5 ? "#c3d1d2" : "#a9bbbd",
        );
      // sofá verde grisáceo visto en diagonal (cámara de 3/4, más cerca de la escena)
      g.poly([[0, 64], [120, 40], [120, 92], [0, 108]], "#8fa996"); // respaldo
      g.l(0, 64, 120, 40, "#b0c7b5", 2); // borde superior claro
      g.l(0, 108, 120, 92, "#6f8976", 2);
      g.l(38, 60, 38, 104, "#7a9582", 1); // costuras del respaldo
      g.l(39, 60, 39, 104, "#a3bba8", 1);
      g.l(84, 46, 84, 98, "#7a9582", 1);
      g.l(85, 46, 85, 98, "#a3bba8", 1);
      g.poly([[100, 44], [120, 40], [120, 64], [104, 68]], "#85a08d"); // módulo del fondo
      g.poly([[0, 104], [120, 88], [120, 120], [0, 120]], "#7f9b88"); // asiento
      g.l(0, 104, 120, 88, "#a9c1ae", 2);
      g.poly([[0, 116], [120, 108], [120, 120], [0, 120]], "#617b6a"); // frente del asiento
      g.e(8, 96, 14, 22, "#6e8a79"); // apoyabrazos izquierdo
      g.e(8, 90, 11, 15, "#86a18f");
      for (let i = 0; i < 120; i++)
        g.p(
          Math.floor(cellRand(i, 4, 8) * 120),
          96 + Math.floor(cellRand(i, 5, 8) * 24),
          cellRand(i, 6, 8) > 0.5 ? "#89a592" : "#76917f",
        );
    },
    fg(g, t, a) {
      // Versión "tierna" (cuerpo chibi como los demás personajes de las cartas):
      // cabeza grande con capucha gris y forro blanco, cuerpito redondo, piernas cortas
      // cruzadas, y un pie de pijama en la boca (los labios quedan por encima del pie),
      // sujeto con las dos manitas.
      const b = bob(t, a),
        G = "#a9b0bd",
        GD = "#8a92a2",
        GDD = "#6c7485",
        GL = "#cfd5e0",
        WH = "#f6f4ee",
        K = "#1c1b21",
        SKN = "#f2cfa8",
        SKD = "#dca486",
        SOLE = "#dfe3ea",
        LIP = "#d9808c",
        LIPD = "#b85a68";
      // tubo redondeado con contorno oscuro (así los miembros no se funden con el cuerpo)
      const tube = (x1, y1, x2, y2, w, c) => {
        g.l(x1, y1, x2, y2, GD, w + 2);
        g.l(x1, y1, x2, y2, c || G, w);
      };
      // ---- base de las piernas (une todo y no deja huecos) ----
      g.e(62, 94, 31, 8, GD);
      g.e(62, 93, 30, 7, G);
      // ---- pierna izquierda: rodilla a la izquierda, la espinilla cruza hacia el centro ----
      tube(34, 92, 66, 98, 7);
      g.e(33, 92, 8, 6, GD);
      g.e(33, 91, 7, 5, G);
      g.e(31, 89, 4, 2, GL);
      g.l(37, 91, 60, 95, GL, 1);
      // pie de esa pierna, con la suela hacia la cámara
      g.e(72, 99, 10, 6, GD);
      g.e(72, 98, 9, 5, G);
      g.e(73, 100, 6, 3, SOLE);
      g.p(71, 100, GD);
      g.p(74, 100, GD);
      g.r(63, 94, 2, 8, GD); // puño del tobillo
      // ---- pierna derecha: el muslo queda sobre el asiento ----
      tube(64, 94, 88, 92, 7);
      // ---- cuerpito redondo con cierre ----
      g.e(62, 74, 19, 17, GD);
      g.e(62, 73, 18, 16, G);
      g.e(55, 66, 7, 5, GL); // luz del pecho
      g.l(63, 60, 63, 88, GD, 1); // cierre
      for (let y = 64; y < 88; y += 4) g.p(62, y, GL);
      g.e(62, 88, 18, 3, GD);
      // ---- cabeza grande: capucha + forro blanco + carita ----
      const hy = 41 + b;
      g.e(62, hy, 24, 21, GD);
      g.e(62, hy - 1, 23, 20, G);
      g.e(83, hy + 12, 5, 8, G); // capucha que cuelga atrás
      g.e(84, hy + 14, 3, 6, GD);
      g.e(50, hy - 12, 10, 4, GL); // luz de la capucha
      g.e(62, hy + 3, 17, 16, WH); // forro blanco
      g.e(62, hy + 4, 15, 14, "#e2ded2");
      g.e(62, hy + 4, 14, 13, WH);
      g.r(49, hy + 2, 27, 15, SKN); // carita
      g.r(51, hy + 17, 23, 1, SKN);
      g.r(48, hy + 6, 1, 8, SKN);
      g.r(76, hy + 6, 1, 8, SKN);
      // flequillo oscuro (pelo de Ca7riel)
      g.r(49, hy - 3, 27, 6, K);
      g.r(47, hy - 1, 3, 8, K);
      g.r(75, hy - 1, 3, 8, K);
      g.p(53, hy + 3, K);
      g.p(58, hy + 3, K);
      g.p(66, hy + 3, K);
      g.p(71, hy + 3, K);
      g.r(52, hy - 2, 4, 1, "#46434f");
      g.r(64, hy - 2, 3, 1, "#46434f");
      const bl = a && tick(t, 1) % 4 === 3;
      if (bl) {
        g.r(53, hy + 8, 5, 1, "#2d2430");
        g.r(67, hy + 8, 5, 1, "#2d2430");
      } else {
        g.r(53, hy + 6, 5, 5, "#2d2430");
        g.r(67, hy + 6, 5, 5, "#2d2430");
        g.r(54, hy + 7, 2, 2, "#ffffff");
        g.r(68, hy + 7, 2, 2, "#ffffff");
      }
      g.r(50, hy + 11, 3, 2, "#f3a0a6"); // mejillas
      g.r(72, hy + 11, 3, 2, "#f3a0a6");
      // ---- pierna levantada: sube desde la rodilla, por delante del cuerpo, hasta el pie ----
      tube(88, 90, 71, 75 + b, 7);
      g.l(86, 86, 73, 73 + b, GL, 1); // luz en el borde de arriba
      g.e(89, 91, 8, 6, GD); // rodilla (tapa el arranque del tubo: la pierna sale de ahí)
      g.e(88, 90, 7, 5, G);
      g.e(90, 88, 4, 2, GL);
      // ---- pie: planta clara con forma de huella, talón redondo ----
      g.e(62, 62 + b, 9, 8, GDD); // contorno
      g.r(57, 62 + b, 11, 9, GDD);
      g.e(62, 71 + b, 6, 5, GDD);
      g.e(62, 62 + b, 8, 7, G);
      g.r(58, 62 + b, 9, 8, G);
      g.e(62, 71 + b, 5, 4, G);
      g.e(62, 62 + b, 6, 5, SOLE); // planta: parte ancha
      g.r(59, 64 + b, 7, 5, SOLE); // arco
      g.e(62, 71 + b, 3, 3, SOLE); // talón
      g.r(63, 66 + b, 3, 1, G);
      g.r(59, 67 + b, 3, 1, G); // curva del arco
      for (const [x, y] of [[60, 60], [64, 60], [62, 63], [60, 66], [64, 66], [62, 70]]) g.p(x, y + b, "#a9b0bd"); // dibujo antideslizante
      g.l(71, 81 + b, 77, 74 + b, GDD, 2); // puño del tobillo (cruza el tubo de la pierna)
      // ---- boca: un solo labio, finito, POR ENCIMA del pie (la punta queda escondida) ----
      g.r(57, hy + 13, 11, 1, SKN); // tapa la puntita del pie: queda escondida tras el labio
      g.r(57, hy + 14, 11, 1, LIPD); // borde del labio
      g.r(57, hy + 15, 11, 1, LIP); // labio
      g.p(56, hy + 14, "#6a1a26");
      g.p(56, hy + 15, "#6a1a26");
      g.p(68, hy + 14, "#6a1a26");
      g.p(68, hy + 15, "#6a1a26"); // comisuras de la boca alrededor del pie
      g.p(59, hy + 15, "#f0b0b8"); // brillito
      // ---- bracitos y manitas que sujetan el pie ----
      g.l(46, 78, 54, 67 + b, GD, 6);
      g.l(46, 78, 54, 67 + b, G, 4);
      g.l(78, 78, 70, 67 + b, GD, 6);
      g.l(78, 78, 70, 67 + b, G, 4);
      g.e(54, 67 + b, 4, 4, SKD);
      g.e(54, 66 + b, 3, 3, SKN);
      g.e(70, 67 + b, 4, 4, SKD);
      g.e(70, 66 + b, 3, 3, SKN);
      g.p(53, 65 + b, "#fff0e0");
      g.p(69, 65 + b, "#fff0e0");
    },
    ov(g, t, a) {
      if (a) {
        const p = tick(t, 2) % 4;
        g.p(36 + p * 2, 26 - p * 3, "#e6f2ee");
        g.p(96 - p, 28 - p * 2, "#e6f2ee");
      }
    },
  });

  /* ===== 8/9 · PAIN ENDURENCE MENTHORING ===== */
  function slapRoom(g) {
    g.r(0, 0, 120, 50, "#dad7c7");
    for (let y = 4; y < 50; y += 6) {
      g.r(0, y, 120, 1, "#c8c5b4");
      for (let x = ((y / 6) % 2) * 10; x < 120; x += 20)
        g.r(x, y - 6 + 1, 1, 6, "#c8c5b4");
    }
    g.r(0, 50, 120, 4, "#17171c");
    g.vgrad(0, 54, 120, 66, ["#7fa8c4", "#6f9bbb"], 5);
    for (let i = 0; i < 260; i++)
      g.p(
        Math.floor(cellRand(i, 1, 2) * 120),
        54 + Math.floor(cellRand(i, 2, 2) * 66),
        cellRand(i, 3, 2) > 0.5 ? "#86b0cc" : "#6a96b6",
      );
  }
  function plaf(g, x, y) {
    // estrellita de impacto
    g.r(x - 1, y - 4, 2, 9, "#fff2b0");
    g.r(x - 4, y - 1, 9, 2, "#fff2b0");
    g.l(x - 3, y - 3, x + 3, y + 3, "#ffd34d", 1);
    g.l(x + 3, y - 3, x - 3, y + 3, "#ffd34d", 1);
  }
  // Bofetada: el que pega mira a cámara (con antifaz y la boca gritando) y estira el brazo
  // hasta la cabeza del otro, que se ve DE ESPALDAS y se tambalea con el golpe.
  // Animada: prepara el golpe / golpea.
  function plafS(g, x, y) {
    // estrellita de impacto chica (no tapa la mano ni la cabeza)
    g.r(x - 1, y - 3, 2, 7, "#fff2b0");
    g.r(x - 3, y - 1, 7, 2, "#fff2b0");
    g.p(x - 2, y - 2, "#ffd34d");
    g.p(x + 2, y - 2, "#ffd34d");
    g.p(x - 2, y + 2, "#ffd34d");
    g.p(x + 2, y + 2, "#ffd34d");
  }
  function slapHit(t, a) {
    return a ? tick(t, 1.5) % 2 === 1 : true;
  }
  // Perspectiva (como en la foto): casi superpuestos. El golpeado está en primer plano, de
  // espaldas; el que pega está detrás, de frente, con antifaz y la boca abierta, y le pega
  // CRUZANDO el brazo por delante del pecho: Ca7riel con la derecha, Paco con la izquierda.
  // Los dos con el mismo tamaño de píxel.
  const FYV = 108, // pies del golpeado (cerca de la cámara, queda cortado por abajo)
    FYS = 96; // pies del que pega (un poco más lejos)
  function slapX(c, hit) {
    const vx = c.vx + (hit ? 2 * c.f : 0); // f: 1 = el que pega está a la izquierda, -1 = a la derecha
    return { vx, hx: vx - c.f * 9, hy: FYV - 31 };
  }
  function slap(g, t, a, c) {
    const hit = slapHit(t, a),
      f = c.f,
      { vx, hx, hy } = slapX(c, hit),
      ax = hx - c.sx,
      ay = hy - FYS;
    // f = 1 → pega Ca7riel con la DERECHA (brazo del lado izquierdo de la imagen) cruzando el pecho
    // f = -1 → pega Paco con la IZQUIERDA (brazo del lado derecho de la imagen) cruzando el pecho
    A(g, c.sx, FYS, {
      who: c.slapper,
      outfit: c.sOutfit,
      blind: true,
      mouth: hit ? "laugh" : "open",
      arms: hit
        ? f === 1
          ? { L: [ax, ay], R: [9, -11] }
          : { L: [-9, -11], R: [ax, ay] }
        : f === 1
          ? { L: [-11, -37], R: [9, -11] }
          : { L: [-9, -11], R: [11, -37] },
      dy: bob(t, a, 1),
    });
    A(g, vx, FYV, {
      who: c.victim,
      outfit: c.vOutfit,
      dir: "back",
      arms: c.vArms,
      dy: bob(t, a),
    });
    if (hit) {
      // el brazo que pega, con contorno, por delante del pecho y hasta la cara del otro
      const px = c.sx + (f === 1 ? -6 : 6),
        py = FYS - 21 + bob(t, a, 1),
        col = c.sOutfit === "bare" ? "#d9a67c" : "#3a3a46";
      g.l(px, py, hx, hy, "#241b2e", 4);
      g.l(px, py, hx, hy, col, 2);
      g.e(hx, hy, 4, 4, "#241b2e");
      g.e(hx, hy, 3, 3, "#dca486");
      g.e(hx, hy - 1, 2, 2, "#f2cfa8");
      for (const [dx, dy] of [[12, -36], [15, -31], [11, -27]]) g.p(vx + f * dx, FYV + dy, "#bfe6f5");
    }
  }
  const SLAP1 = { f: 1, sx: 48, vx: 62, slapper: "ca", sOutfit: "bare", victim: "paco", vOutfit: "black", vArms: "down" },
    SLAP2 = { f: -1, sx: 72, vx: 58, slapper: "paco", sOutfit: "black", victim: "ca", vOutfit: "bare", vArms: "behind" };
  SC.push({
    id: "dolor1",
    title: "PAIN ENDURENCE MENTHORING I",
    sub: "RONDA CONFRONTACIÓN",
    who: ["ca", "paco"],
    accent: "#7fa8c4",
    bg: slapRoom,
    fg(g, t, a) {
      slap(g, t, a, SLAP1);
    },
    ov(g, t, a) {
      const hit = slapHit(t, a);
      if (hit) plafS(g, slapX(SLAP1, hit).hx + 3, 67);
    },
  });
  SC.push({
    id: "dolor2",
    title: "PAIN ENDURENCE MENTHORING II",
    sub: "RONDA CONFRONTACIÓN",
    who: ["ca", "paco"],
    accent: "#7fa8c4",
    bg: slapRoom,
    fg(g, t, a) {
      slap(g, t, a, SLAP2);
    },
    ov(g, t, a) {
      const hit = slapHit(t, a);
      if (hit) plafS(g, slapX(SLAP2, hit).hx - 3, 67);
    },
  });

  /* ===== 10 · BAÑO DE HIELO ===== */
  SC.push({
    id: "hielo",
    title: "AY AY AY",
    sub: "BAÑO DE HIELO",
    who: ["ca", "paco"],
    accent: "#aab8c8",
    bg(g) {
      g.r(0, 0, 120, 56, "#8b8d93");
      for (let x = 0; x < 120; x += 4) {
        g.r(x, 0, 2, 56, "#7b7d83");
        g.r(x + 2, 0, 1, 56, "#9a9ca2");
      }
      for (let i = 0; i < 120; i++)
        g.p(
          Math.floor(cellRand(i, 1, 3) * 120),
          Math.floor(cellRand(i, 2, 3) * 56),
          "#6d6f75",
        );
      g.r(0, 56, 120, 64, "#8a877e");
      g.r(0, 56, 120, 2, "#6f6c64");
      for (let i = 0; i < 260; i++)
        g.p(
          Math.floor(cellRand(i, 4, 3) * 120),
          58 + Math.floor(cellRand(i, 5, 3) * 62),
          cellRand(i, 6, 3) > 0.5 ? "#98958b" : "#78756c",
        );
      // sábanas y toallas en el piso
      g.e(22, 112, 16, 5, "#dfe1e8");
      g.e(66, 114, 18, 5, "#eef0f4");
      g.e(104, 110, 12, 4, "#cfd3dc");
      g.e(46, 108, 8, 3, "#b9bec9");
    },
    fg(g, t, a) {
      const tub = (cx, topY) => {
        g.e(cx, topY + 24, 18, 6, "#6e757e");
        g.r(cx - 18, topY, 36, 24, "#9aa1aa");
        g.r(cx - 18, topY, 36, 2, "#bcc3cc");
        for (let x = cx - 16; x < cx + 17; x += 4)
          g.r(x, topY + 2, 1, 22, "#7e858e");
        g.r(cx - 18, topY + 20, 36, 4, "#868d96");
        g.e(cx, topY + 24, 18, 5, "#868d96");
      };
      const water = (cx, topY) => {
        g.e(cx, topY, 17, 5, "#e4edf4");
        g.e(cx, topY - 1, 14, 3, "#f4f9fc");
        g.p(cx - 8, topY, "#bfd2e0");
        g.p(cx + 7, topY + 1, "#bfd2e0");
        g.r(cx - 3, topY + 1, 3, 2, "#ffffff");
      };
      // personas (el torso asoma sobre el borde)
      A(g, 22, 80 + bob(t, a), {
        who: "ca",
        outfit: "shirtless",
        tat: 61,
        mouth: "line",
        eyes: "closed",
        arms: { L: [-11, -10], R: [11, -10] },
        noShadow: true,
      });
      A(g, 61, 72 + bob(t, a, 1), {
        who: "other",
        outfit: "shirtless",
        tat: 62,
        hc: "#1c1b21",
        hh: "#4a4756",
        mouth: "laugh",
        eyes: "happy",
        arms: { L: [-12, -9], R: [12, -9] },
        noShadow: true,
      });
      A(g, 100, 80 + bob(t, a), {
        who: "paco",
        outfit: "shirtless",
        tat: 63,
        mouth: "laugh",
        eyes: "happy",
        arms: { L: [-11, -10], R: [11, -10] },
        noShadow: true,
      });
      tub(22, 70);
      water(22, 70);
      tub(61, 62);
      water(61, 62);
      tub(100, 70);
      water(100, 70);
      // manos sobre el borde
      g.r(9, 69, 3, 3, "#e0b08c");
      g.r(33, 69, 3, 3, "#e0b08c");
      g.r(87, 69, 3, 3, "#f0c8a0");
      g.r(111, 69, 3, 3, "#f0c8a0");
      // enfermera con monitor (arriba a la izquierda)
      g.r(0, 14, 9, 40, "#f4f4f6");
      g.r(5, 14, 4, 40, "#dcdfe4");
      g.r(0, 44, 9, 6, "#e8eaee");
      g.r(0, 54, 7, 4, "#e8b894");
    },
    ov(g, t, a) {
      if (a) {
        const p = tick(t, 2) % 4;
        [
          [22, 60],
          [61, 52],
          [100, 60],
        ].forEach((s, i) =>
          g.p(
            s[0] + 6 - ((p + i) % 4) * 3,
            s[1] - ((p + i) % 4) * 3,
            "#e6f4ff",
          ),
        );
      }
    },
  });

  /* ===== 11 · LUZ ROJA ===== */
  SC.push({
    id: "luzroja",
    title: "LO QUIERO YA !",
    sub: "TERAPIA DE LUZ ROJA",
    who: ["paco", "ca"],
    accent: "#ff5a50",
    tint: "#ff6655",
    bg(g) {
      g.vgrad(0, 0, 120, 120, ["#2a1216", "#140608", "#0c0304"], 6);
      g.e(60, 100, 56, 10, "#1a0608");
    },
    fg(g, t, a) {
      // camilla de luces LED
      g.poly(
        [
          [2, 78],
          [118, 70],
          [118, 96],
          [2, 104],
        ],
        "#5a1018",
      );
      g.poly(
        [
          [2, 78],
          [118, 70],
          [118, 74],
          [2, 82],
        ],
        "#8a1c24",
      );
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 20; i++) {
          const x = 8 + i * 5.4,
            y = 83 + j * 5 - Math.round(i * 0.35);
          g.p(
            x,
            y,
            (i * 3 + j * 5 + (a ? tick(t, 4) : 0)) % 7 === 0
              ? "#ffffff"
              : "#ff8a80",
          );
        }
      // dos acostados: Paco (cabeza a la izquierda) y Ca7riel (a la derecha)
      A(g, 56, 88, {
        who: "paco",
        outfit: "robe",
        rot: -Math.PI / 2,
        mouth: "line",
        eyes: "closed",
        arms: { L: [-9, -11], R: [9, -11] },
        noShadow: true,
        dy: bob(t, a),
      });
      A(g, 66, 92, {
        who: "ca",
        outfit: "robe",
        rot: Math.PI / 2,
        mouth: "line",
        eyes: "closed",
        arms: { L: [-9, -11], R: [9, -11] },
        noShadow: true,
        dy: bob(t, a, 1),
      });
      // Sting de pie detrás, con las manos extendidas
      A(g, 60, 60, {
        who: "other",
        outfit: "nurse",
        hc: "#f1e6c8",
        hh: "#fffbe6",
        mouth: "open",
        arms: { L: [-14, -22], R: [14, -22 - (a ? (tick(t, 2) % 2) * 2 : 0)] },
        noShadow: true,
      });
    },
  });

  /* ===== 12 · TURBANTES ===== */
  SC.push({
    id: "turbantes",
    title: "TURBANTES",
    sub: "BIBLIOTECA ZEN · CIERRE",
    who: ["ca", "paco"],
    accent: "#c4302b",
    bg(g) {
      g.r(0, 0, 120, 120, "#3a2a22");
      for (let s = 0; s < 4; s++) {
        const y0 = 2 + s * 20;
        let x = 0;
        while (x < 120) {
          const w = 3 + Math.floor(cellRand(x, s, 11) * 3),
            h = 12 + Math.floor(cellRand(x, s, 12) * 6);
          const cols = fig.PRINTS.book;
          g.r(
            x,
            y0 + 17 - h,
            w,
            h,
            cols[Math.floor(cellRand(x, s, 13) * cols.length)],
          );
          g.r(x, y0 + 17 - h, 1, h, "rgba(255,255,255,.18)");
          x += w + (cellRand(x, s, 14) > 0.9 ? 2 : 0);
        }
        g.r(0, y0 + 17, 120, 3, "#5a3a28");
        g.r(0, y0 + 17, 120, 1, "#7a5238");
      }
      g.r(0, 82, 120, 38, "#20150f");
    },
    fg(g, t, a) {
      const k = a ? tick(t, 3) % 2 : 0;
      A(g, 36, 100, {
        who: "ca",
        outfit: "sweater",
        col: "#c9cbd1",
        colDk: "#a9acb4",
        shorts: "#4a4f5e",
        turban: true,
        mouth: "smile",
        eyes: "happy",
        arms: k ? "hold" : { L: [-6, -16], R: [6, -16] },
        dy: bob(t, a),
        skin: "#e2b088",
      });
      A(g, 86, 100, {
        who: "paco",
        outfit: "sweater",
        col: "#f4f4f6",
        colDk: "#dcdee4",
        shorts: "#4a4f5e",
        turban: true,
        mouth: "smile",
        eyes: "happy",
        arms: k ? "hold" : { L: [-6, -16], R: [6, -16] },
        dy: bob(t, a, 1),
      });
      // tatuaje de diamante en la rodilla de Paco
      g.p(93, 98, "#2a2a3a");
      g.p(92, 99, "#2a2a3a");
      g.p(94, 99, "#2a2a3a");
      g.p(93, 100, "#2a2a3a");
      g.p(93, 99, "#7ac4d8");
      // mesa redonda oscura y tazones
      g.e(14, 112, 26, 8, "#2a1b16");
      g.e(14, 110, 24, 6, "#3a2a22");
      g.e(14, 110, 14, 3, "#150d0a");
      g.e(108, 110, 8, 4, "#f2f2f4");
      g.e(108, 108, 6, 2, "#d3d6de");
      g.e(70, 114, 7, 3, "#f2f2f4");
      g.e(70, 113, 5, 2, "#d3d6de");
    },
  });
})();
/* ---------------- Escena del evento: foto de backstage ---------------- */
(function () {
  "use strict";
  const A = __FSE.fig.actor;
  const FSE = __FSE; // referencia propia: el global __FSE se borra al cargar
  const SC = (__FSE.scenes = __FSE.scenes || []);
  __FSE.total = 12; // cartas de la colección (una por tema de Top of the Hills)
  SC.push({
    id: "backstage",
    num: 4, // carta N°4 de la colección (12 en total, una por tema del disco)
    title: "LOS MENTES MÁXIMAS",
    sub: "AFTER PARTY",
    who: ["ca", "paco"],
    guest: ["mal"],
    accent: "#e8b93c",
    bg(g) {
      g.r(0, 0, 120, 120, "#0b0910");
      for (let x = 0; x < 120; x += 9) {
        g.r(x, 0, 3, 100, x % 18 ? "#120f19" : "#0f0c15"); // pliegues de la cortina
      }
      g.vgrad(0, 0, 120, 100, ["#0b0910", "#17131f"], 6);
      g.r(0, 98, 120, 22, "#1a1622");
      g.r(0, 98, 120, 1, "#2a2434");
      g.e(60, 110, 50, 5, "#221d2c"); // charco de luz en el piso
      // luces de fiesta: haces de colores tenues desde arriba, destellos y reflejos en el piso
      const BEAM = ["#3a1a35", "#123344", "#3d3416", "#2a1f50", "#40220f"], // haz
        CORE = ["#6a2a5a", "#1c5470", "#6a5a22", "#4a3690", "#6e3a18"], // centro del haz
        SPOT = ["#ff4fa3", "#3ad0ff", "#ffd34d", "#8a5cff", "#ff7a3d"], // focos
        GLOW = ["#2c1428", "#0e2530", "#2c2610", "#1e1638", "#2e180b"]; // reflejo del piso
      [
        [8, 0, 26, 98, 0],
        [34, 0, 50, 98, 1],
        [60, 0, 62, 98, 2],
        [86, 0, 72, 98, 3],
        [112, 0, 110, 98, 4],
      ].forEach(([x0, y0, x1, y1, k]) => {
        g.l(x0, y0, x1, y1, BEAM[k], 8);
        g.l(x0, y0, x1, y1, CORE[k], 3);
        g.r(x0 - 2, 0, 5, 2, SPOT[k]);
        g.e(x1, 104, 12, 3, GLOW[k]);
      });
      // puntitos de luz (bokeh)
      [
        [8, 14, 0], [22, 30, 1], [40, 12, 2], [52, 34, 3], [70, 16, 4],
        [84, 36, 0], [98, 12, 1], [112, 28, 2], [30, 48, 3], [64, 46, 1],
        [104, 50, 4], [14, 62, 2], [92, 66, 3],
      ].forEach(([x, y, k]) => {
        g.p(x, y, SPOT[k]);
        g.p(x + 1, y, CORE[k]);
        g.p(x - 1, y, CORE[k]);
        g.p(x, y + 1, CORE[k]);
        g.p(x, y - 1, CORE[k]);
      });
    },
    // animada (por pasos, como las otras cartas): respiran, Cato y Maluma agitan las manos, Maluma se ríe
    fg(g, t, a) {
      const tk = (s, ph) => (a ? Math.floor(t * s + (ph || 0)) : 0),
        k = tk(2) % 2, // respiración (1 px)
        w1 = tk(3) % 2, // manos que saludan
        w2 = tk(3, 1) % 2;
      // Ca7riel (izq.): sombrero, lentes de sol, mano arriba
      A(g, 28, 110, { scale: 2, who: "ca", outfit: "blazer", hat: true, glasses: "sunwhite", necklace: true, mouth: "smile", arms: { L: [-13 + w1 * 2, -29 + w1 * 2], R: [9, -11] }, skin: "#e2b088", dy: -k });
      // Paco (der.): chaqueta burdeos, bolsito en la mano
      A(g, 93, 110, { scale: 2, who: "paco", outfit: "jacket", glasses: true, mouth: "smile", arms: { L: [-6, -14], R: [9, -11] }, dy: -k });
      g.r(72, 84 - k, 15, 12, "#15151a");
      g.r(72, 84 - k, 15, 1, "#3a3a44");
      g.r(78, 88 - k, 3, 3, "#d8b04a");
      g.r(80, 80 - k, 6, 5, "#f0c8a0"); // mano que sostiene el bolso
      // Maluma (centro): aviadores, risa, manos arriba
      A(g, 60, 110, { scale: 2, who: "mal", outfit: "maluma", glasses: "aviator", mouth: "open", arms: { L: [-8, -28 + w1 * 3], R: [8, -28 + w2 * 3] }, skin: "#d9a47a", dy: -(tk(2, 1) % 2) });
    },
    // luces de la fiesta que parpadean (animada)
    ov(g, t, a) {
      if (!a) return;
      const n = Math.floor(t * 3),
        SPOT = ["#ff4fa3", "#3ad0ff", "#ffd34d", "#8a5cff", "#ff7a3d"],
        S = [[8, 14, 0], [22, 30, 1], [40, 12, 2], [52, 34, 3], [70, 16, 4], [84, 36, 0], [98, 12, 1], [112, 28, 2], [30, 48, 3], [64, 46, 1], [104, 50, 4], [14, 62, 2], [92, 66, 3]];
      [n % 13, (n * 5 + 3) % 13, (n * 7 + 8) % 13].forEach((i) => {
        const [x, y, c] = S[i];
        g.p(x, y, "#ffffff");
        g.p(x - 1, y, SPOT[c]);
        g.p(x + 1, y, SPOT[c]);
        g.p(x, y - 1, SPOT[c]);
        g.p(x, y + 1, SPOT[c]);
      });
    },
  });
  // ---- Fondos reutilizables (sin personajes) para montar escenas encima ----
  // Uso: __FSE.fondos.desierto(g, plano)  con plano = "general" | "medio" | "cercano" | "contrapicado"
  const FONDO_CAMS = {
    // k = escala de los objetos, hy = horizonte, fx = centro del fuego, hs = escala de las cabezas,
    // heads = [x, y] del centro de cada cabeza, peb = tamaño de piedra, moon = [x, y, radio]
    general: { k: 0.55, hy: 80, fx: 60, hs: 0.36, heads: [[27, 47], [93, 48]], peb: 2, moon: [38, 17, 5], far: true },
    medio: { k: 1, hy: 66, fx: 59, hs: 0.72, heads: [[16, 22], [104, 25]], peb: 3, moon: [40, 17, 7] },
    cercano: { k: 1.5, hy: 78, fx: 60, hs: 1.2, heads: [[2, 22], [118, 26]], peb: 4, moon: [60, 12, 8], bush: false },
    contrapicado: { k: 1.3, hy: 94, fx: 60, hs: 1.05, heads: [[13, 16], [107, 14]], peb: 4, moon: [60, 20, 8], low: true, tall: 1.3, bush: false },
  };
  (__FSE.fondos = __FSE.fondos || {}).desierto = function (g, plano) {
    const cellRand = FSE.cellRand,
      mixHex = FSE.mixHex;

    const cam = FONDO_CAMS[plano] || FONDO_CAMS.medio,
      K = cam.k,
      HY = cam.hy,
      FX = cam.fx,
      TALL = cam.tall || 1; // en contrapicado todo se estira hacia arriba
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    // del plano "medio" (referencia) a este plano
    const X = (x) => Math.round(FX + (x - 59) * K),
      Y = (y) => Math.round(HY + (y - 66) * K),
      Z = (v) => Math.max(1, Math.round(v * K));

    // ---- cielo ----
    g.vgrad(0, 0, 120, HY, ["#040208", "#0a0510", "#170a14"], 8);
    for (let i = 0; i < 30; i++) {
      const x = Math.floor(cellRand(i, 1, 5) * 120),
        y = Math.floor(cellRand(i, 2, 5) * HY * 0.65);
      g.p(x, y, cellRand(i, 3, 5) > 0.7 ? "#6a5a6a" : "#2e2434");
    }
    // luna tenue
    {
      const [mx, my, mr] = cam.moon;
      g.e(mx, my, mr, mr, "#33200f");
      g.e(mx, my, mr - 1, mr - 1, "#52341a");
      g.e(mx - 2, my - 1, Math.max(1, mr - 3), Math.max(1, mr - 3), "#68421f");
      g.p(mx + Math.round(mr * 0.4), my - Math.round(mr * 0.4), "#33200f");
    }
    // cerros lejanos (solo en el plano general)
    if (cam.far) {
      g.e(14, HY, 26, 6, "#140a13");
      g.e(52, HY, 22, 4, "#120911");
      g.e(104, HY, 28, 7, "#150b14");
    }
    // ---- suelo ----
    g.vgrad(0, HY, 120, 120 - HY, ["#1d130f", "#120c0b", "#0a0707"], 6);
    g.r(0, HY, 120, 1, "#2a1a12");
    g.r(84, HY, 36, 1, "#a8742a"); // franja de luz en el horizonte
    g.r(100, HY, 20, 1, "#d09a3a");

    // ---- humo: columna oscura que sube del fuego, con borde anaranjado ----
    const smoke = [[58, 44, 7], [62, 37, 8], [58, 30, 8], [63, 23, 7], [59, 16, 6], [64, 10, 5]];
    smoke.forEach(([x, y, r], i) => {
      g.e(X(x), Y(y), Z(r) + 1, Z(r), i < 2 ? "#3a1a10" : "#241210");
      g.e(X(x), Y(y), Z(r), Math.max(1, Z(r) - 1), "#190d10");
    });
    smoke.forEach(([x, y, r]) => g.e(X(x) + 1, Y(y), Math.max(1, Z(r) - 2), Math.max(1, Z(r) - 2), "#120a0d"));

    // ---- brillo del fuego: tramado elíptico en capas ----
    function brillo(cx, cy, rx, ry, c, ph) {
      for (let y = cy - ry; y <= cy + ry; y++)
        for (let x = cx - rx; x <= cx + rx; x++) {
          const dx = (x - cx) / rx,
            dy = (y - cy) / ry;
          if (dx * dx + dy * dy <= 1 && ((x + y + ph) & 1) === 0) g.p(x, y, c);
        }
    }
    [[52, 34, "#220e08"], [40, 27, "#34160b"], [30, 21, "#4c200d"], [20, 15, "#6a2c10"]].forEach(([rx, ry, c], i) =>
      brillo(FX, Y(58), Z(rx), Z(ry), c, i),
    );

    // ---- cabezas gigantes (globos inflables): mandíbula cuadrada, cuello corto ----
    const HC = FSE.mk(120, 120),
      hx = HC.getContext("2d"),
      hg = FSE.Pen(hx);
    const SK = ["#e6b0a0", "#cd9486", "#a56d66", "#6e4448"]; // luz, medio, sombra, oscuro
    // s = +1: la luz (el fuego) viene de la derecha; -1: de la izquierda
    function cabeza(cx, cy, s, v) {
      const f = cam.hs,
        Rr = (dx, dy, w, h, c) => hg.r(cx + Math.round(dx * f), cy + Math.round(dy * f), Math.max(1, Math.round(w * f)), Math.max(1, Math.round(h * f)), c),
        Ee = (dx, dy, rx, ry, c) => hg.e(cx + Math.round(dx * f), cy + Math.round(dy * f), Math.max(1, Math.round(rx * f)), Math.max(1, Math.round(ry * f)), c);
      const hair = v === 0 ? "#d4b060" : "#120810",
        hairHi = v === 0 ? "#f0d994" : "#3a2830",
        hairLo = v === 0 ? "#a88438" : "#0a050a";
      // hombros y cuello corto y ancho (en penumbra)
      Ee(0, 46, 34, 13, "#4a2c34");
      Ee(s * 4, 44, 26, 9, SK[3]);
      Rr(-12, 24, 24, 16, SK[3]);
      Rr(-12 + (s > 0 ? 6 : 0), 24, 18, 14, SK[2]);
      // cráneo + mandíbula cuadrada
      Ee(0, -5, 19, 21, SK[2]);
      Rr(-18, -2, 36, 29, SK[2]);
      Rr(-17, 0, 34, 27, SK[1]);
      Rr(-17 + (s > 0 ? 10 : 4), 0, 23, 26, SK[0]);
      Rr(-18, 25, 3, 3, SK[3]);
      Rr(15, 25, 3, 3, SK[3]);
      Rr(-15, 27, 30, 1, SK[2]);
      Rr(s > 0 ? -18 : 12, 4, 6, 22, SK[2]);
      Rr(s > 0 ? -18 : 15, 14, 3, 12, SK[3]);
      // orejas
      Ee(-19, 3, 3, 6, SK[1]);
      Ee(19, 3, 3, 6, SK[1]);
      // pelo corto
      Ee(0, -18, 20, 12, hair);
      Rr(-19, -18, 38, 9, hair);
      Ee(s * 3, -22, 14, 6, hairHi);
      Rr(-19, -10, 4, 5, hairLo);
      Rr(15, -10, 4, 5, hairLo);
      // cejas y ojos cerrados
      Rr(-13, -10, 10, 2, SK[3]);
      Rr(3, -10, 10, 2, SK[3]);
      Rr(-12, -5, 9, 1, SK[3]);
      Rr(3, -5, 9, 1, SK[3]);
      Rr(-11, -4, 7, 1, SK[2]);
      Rr(4, -4, 7, 1, SK[2]);
      // nariz
      Rr(-2, -4, 5, 11, SK[0]);
      Ee(0, 8, 5, 3, SK[1]);
      if (cam.low) {
        // desde abajo: se ven las fosas nasales grandes y la sombra bajo el mentón
        Rr(-5, 8, 3, 3, SK[3]);
        Rr(2, 8, 3, 3, SK[3]);
        Rr(-17, 24, 34, 4, SK[3]);
        Rr(-14, 28, 28, 2, SK[3]);
      } else {
        Rr(-4, 9, 2, 2, SK[3]);
        Rr(2, 9, 2, 2, SK[3]);
      }
      Rr(s > 0 ? -3 : 1, -2, 2, 9, SK[1]);
      // boca
      Rr(-7, 15, 15, 2, "#7a3a40");
      Rr(-6, 13, 13, 2, "#cc7a74");
      Rr(-6, 17, 13, 3, "#c0666a");
      Rr(-5, 17, 6, 1, "#e0958e");
    }
    const [h0, h1] = cam.heads;
    cabeza(h0[0], h0[1], 1, 0); // izquierda: rubio
    cabeza(h1[0], h1[1], -1, 1); // derecha: pelo negro
    hg.r(h1[0] - Math.round(9 * cam.hs), h1[1] + Math.round(0 * cam.hs), Math.max(1, Math.round(2 * cam.hs)), Math.max(1, Math.round(3 * cam.hs)), "#d8b050"); // aro
    hg.r(h1[0] - Math.round(1 * cam.hs), h1[1] + Math.round(11 * cam.hs), Math.max(1, Math.round(2 * cam.hs)), Math.max(1, Math.round(2 * cam.hs)), "#2a1418"); // piercing
    // velo oscuro suave + un poco de humo (desenfoque 3x3 mezclado con el original)
    hx.globalCompositeOperation = "source-atop";
    hx.fillStyle = "rgba(26,10,20,0.2)";
    hx.fillRect(0, 0, 120, 120);
    hx.globalCompositeOperation = "source-over";
    {
      const id = hx.getImageData(0, 0, 120, 120),
        orig = new Uint8ClampedArray(id.data),
        src = new Uint8ClampedArray(id.data);
      for (let y = 0; y < 120; y++)
        for (let x = 0; x < 120; x++) {
          let r = 0, gg = 0, bb = 0, aa = 0;
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) {
              const xx = Math.min(119, Math.max(0, x + dx)),
                yy = Math.min(119, Math.max(0, y + dy)),
                i = (yy * 120 + xx) * 4,
                a8 = src[i + 3];
              r += src[i] * a8;
              gg += src[i + 1] * a8;
              bb += src[i + 2] * a8;
              aa += a8;
            }
          const o = (y * 120 + x) * 4;
          if (aa > 0) {
            id.data[o] = r / aa;
            id.data[o + 1] = gg / aa;
            id.data[o + 2] = bb / aa;
          }
          id.data[o + 3] = aa / 9;
        }
      for (let i = 0; i < id.data.length; i++) id.data[i] = Math.round(orig[i] * 0.55 + id.data[i] * 0.45);
      hx.putImageData(id, 0, 0);
    }
    g.ctx.drawImage(HC, 0, 0);

    // ---- fuego (función de llama) ----
    function llama(x, base, h, w, seedv) {
      for (let r = 0; r < h; r++) {
        const k = r / h,
          wob = Math.round((cellRand(r, seedv, 4) - 0.5) * 3),
          ww = Math.max(1, Math.round(w * Math.pow(1 - k, 0.75)));
        const y = base - r;
        g.r(x - ww + wob, y, ww * 2, 1, k < 0.55 ? "#ff7a1a" : "#e24a14");
        if (ww > 2) g.r(x - ww + 2 + wob, y, ww * 2 - 4, 1, k < 0.6 ? "#ffc23a" : "#ff8f22");
        if (ww > 4 && k < 0.5) g.r(x - ww + 4 + wob, y, ww * 2 - 8, 1, k < 0.3 ? "#fff6c0" : "#ffe27a");
      }
    }
    // atajo: posición/tamaño en las coordenadas del plano medio
    const Ll = (x, by, h, w, sd) => llama(X(x), Y(by), Math.round(Z(h) * TALL), Z(w), sd);

    // ---- llamas por DETRÁS de los cerritos: asoman entre el cerro y las cabezas ----
    Ll(106, 58, 22, 5, 50); // entre lo rojo y la cabeza derecha
    Ll(98, 60, 12, 3, 51);
    Ll(18, 62, 17, 4, 52); // entre lo gris y la cabeza izquierda

    // ---- cerritos de piedras PUNTUDOS: laderas casi rectas que suben a una cima, borde irregular ----
    const PB = cam.peb;
    function cerro(cx, base, rx, ry, pal, seed, off, p) {
      for (let y = base - ry; y <= base; y++) {
        const ny = (base - y) / ry,
          w = rx * Math.pow(1 - ny, p || 1),
          c0 = cx + (off || 0) * ny,
          wob = Math.sin(y * 0.33 + seed) * 2,
          jl = Math.round((cellRand(y, seed, 11) - 0.5) * 3 + wob),
          jr = Math.round((cellRand(y, seed, 12) - 0.5) * 3 - wob),
          x0 = Math.round(c0 - w) + jl,
          x1 = Math.round(c0 + w) + jr;
        for (let x = x0; x <= x1; x++) {
          const o2 = ((Math.floor(y / PB) % 2) * PB) / 2,
            px = Math.floor((x + o2) / PB),
            py = Math.floor(y / PB),
            n = cellRand(px, py, seed),
            lx = Math.floor(x + o2) % PB,
            ly = y % PB;
          const near = clamp(1 - Math.abs(x - FX) / (46 * K), 0, 1);
          let k = clamp(Math.floor(near * 2.2 + n * 1.5 - 0.4 + ny * 0.8), 0, 3);
          if (lx === 0 && ly === 0) k = Math.min(4, k + 1);
          else if (lx === PB - 1 || ly === PB - 1) k = Math.max(0, k - 1);
          g.p(x, y, pal[k]);
        }
      }
    }
    const GRIS = ["#3c3850", "#59557a", "#7a76a0", "#a09cc4", "#c8c4e4"];
    const ROJO = ["#4c0c1c", "#842030", "#b82c3a", "#e04a4a", "#ff7a6a"];
    cerro(X(30), Y(73), Z(32), Math.round(Z(34) * TALL), GRIS, 3, Math.round(-3 * K), 0.9);
    cerro(X(90), Y(77), Z(34), Math.round(Z(40) * TALL), ROJO, 8, Math.round(5 * K), 0.9);
    cerro(X(52), Y(72), Z(14), Math.round(Z(15) * TALL), GRIS, 4, Math.round(3 * K), 0.95); // lomita gris cerca del fuego
    cerro(X(71), Y(72), Z(13), Math.round(Z(17) * TALL), ROJO, 9, Math.round(-2 * K), 0.95); // lomita roja cerca del fuego

    // ---- fuego principal ----
    Ll(48, 70, 14, 6, 1);
    Ll(70, 70, 16, 6, 2);
    Ll(55, 70, 26, 9, 3);
    Ll(63, 70, 22, 8, 5);
    Ll(59, 70, 31, 7, 7);
    g.e(X(59), Y(67), Z(10), Z(6), "#ffd86a");
    g.e(X(59), Y(67), Z(6), Z(4), "#fff6c8");
    // llamas sueltas, de distintos tamaños y sin orden, que asoman por delante de los cerritos
    [
      [13, 7, 3, 74], [29, 12, 4, 76], [37, 5, 2, 73], [73, 14, 4, 74],
      [88, 6, 2, 77], [99, 17, 5, 78], [111, 8, 3, 75], [118, 5, 2, 74],
    ].forEach(([x, h, w, by], i) => Ll(x, by, h, w, 30 + i));
    // chispas
    [[-8, -36], [9, -30], [-14, -22], [15, -26], [2, -40], [-3, -34]].forEach(([dx, dy], i) => {
      g.p(X(59 + dx), Y(66 + dy), i % 2 ? "#ffd04a" : "#ff8a2a");
    });

    // ---- suelo: reflejo del fuego + matorrales secos ----
    brillo(FX, Y(80), Z(34), Z(10), "#3a1a0c", 0);
    brillo(FX, Y(78), Z(24), Z(7), "#6a3012", 1);
    brillo(FX, Y(76), Z(13), Z(3), "#c26a24", 0);
    g.e(FX, Y(75), Z(8), 1, "#ff9a3a");
    if (cam.bush !== false) {
      const mata = (x, y, h, c, c2) => {
        for (let i = -4; i <= 4; i++) {
          const hh = Math.round(h - Math.abs(i) * 0.7 + cellRand(x + i, y, 6) * 3);
          g.l(x, y, x + i * 2, y - hh, i % 2 ? c : c2, 1);
        }
      };
      mata(10, 112, 8, "#4a4a50", "#34343a");
      mata(26, 116, 6, "#3a3a40", "#2a2a30");
      mata(104, 113, 7, "#4a4a50", "#34343a");
      mata(114, 118, 6, "#34343a", "#26262a");
    }
    g.r(0, 119, 120, 1, "#050304");
  };
  __FSE.fondos.desiertoPlanos = Object.keys(FONDO_CAMS);
  // ---- Escenas extra listas para usar (aún no forman parte de la colección) ----
  // Plano cercano del desierto: Ca7riel y Paco besándose, Paco con la carterita y el sombrero de Cato volando
  (__FSE.escenasExtra = __FSE.escenasExtra || {}).desierto_beso = {
    id: "desierto_beso",
    num: 10, // carta N°12 de la colección (título y tema provisorios)
    title: "LAST KISS",
    sub: "BYE PAPOTA",
    who: ["ca", "paco"],
    accent: "#e8b93c",
    bg(g) {
      FSE.fondos.desierto(g, "cercano");
    },
    // Solo la versión animada se mueve: sombrero flotando, viento, respiración, llamas y chispas
    fg(g, t, animated) {
      const fig = FSE.fig;
      t = animated ? t || 0 : 0;
      const tk = (s, ph) => Math.floor(t * s + (ph || 0)); // pasos, igual que las otras cartas animadas
      // sombrero de Cato volando (arriba a la izquierda), con rayitas de viento
      const cx = g.ctx;
      cx.save();
      cx.translate(24, 22 + (animated ? (tk(2) % 2) * 2 : 0));
      cx.rotate(-0.5);
      cx.scale(2, 2);
      fig.hat(g, 0, true);
      cx.restore();
      [[34, 30, 11], [38, 34, 8], [30, 36, 6]].forEach(([x, y, w], i) => {
        const s = animated ? ((tk(3) + i) % 3) * 2 : 0; // las rayitas corren con el viento
        g.r(x - s, y, w, 1, "#aab0c4");
      });
      // respiración: los dos suben 1 px de a ratos
      cx.save();
      cx.translate(0, animated ? -(tk(2) % 2) : 0);
      // Ca7riel (izq.), de perfil mirando a Paco, ojos cerrados, brazo sobre su hombro
      // inclinados hacia adelante solo del torso: las piernas quedan rectas (se corta en la cadera)
      const HIP = 88,
        lean = (x, th, o, xl) => {
          xl = xl == null ? x : xl;
          const c = g.ctx;
          c.save();
          c.beginPath();
          c.rect(0, HIP, 120, 120 - HIP);
          c.clip();
          A(g, xl, 112, o);
          c.restore();
          c.save();
          c.beginPath();
          c.rect(0, 0, 120, HIP);
          c.clip();
          // se dibuja derecho en una capa y se gira sin suavizar (para que no se borronee)
          const tmp = FSE.mk(120, 120);
          A(FSE.Pen(tmp.getContext("2d")), xl, 112, Object.assign({ noShadow: true }, o));
          c.translate(x - xl, 0);
          c.translate(xl, HIP);
          c.rotate(th);
          c.translate(-xl, -HIP);
          c.imageSmoothingEnabled = false;
          c.drawImage(tmp, 0, 0);
          c.restore();
        };
      lean(71, -0.18, { scale: 2, who: "paco", outfit: "jacket", dir: "side", flip: true, glasses: true, eyes: "closed", mouth: "line", arms: "down" });
      lean(41, 0.18, { scale: 2, who: "ca", outfit: "blazer", dir: "side", glasses: "sunwhite", necklace: true, eyes: "closed", mouth: "line", arms: "down", noArm: true, skin: "#e2b088" });
      // se tapa la piel que sobraba entre los dos (cuello/mentón de Paco)
      g.r(61, 66, 12, 6, "#4a1a22");
      g.r(57, 66, 5, 3, "#4a1a22");
      // el labio de Cato se extiende hasta juntarse con el de Paco
      g.r(56, 62, 2, 1, "#8a3b3b");
      // brazo de Cato: subido, recto, con la mano sobre el hombro de Paco
      g.l(44, 72, 64, 70, "#f4f1ea", 4);
      g.r(44, 73, 20, 1, "#dcd8ce");
      g.r(63, 68, 4, 4, "#e2b088");
      g.r(70, 95, 1, 4, "#3a3a44"); // asa
      g.r(77, 95, 1, 4, "#3a3a44");
      g.r(67, 99, 15, 11, "#15151a");
      g.r(67, 99, 15, 1, "#3a3a44");
      g.r(73, 102, 3, 3, "#d8b04a");
      cx.restore();
    },
    // llamas que lamen y chispas que suben (por encima de todo, solo en los costados) en la versión animada
    ov(g, t, animated) {
      if (!animated) return;
      const tk = (s, ph) => Math.floor(t * s + (ph || 0));
      const SW = [0, 1, 0, -1];
      const tongue = (x, base, h, ph) => {
        for (let r = 0; r < h; r++) {
          const k = r / h,
            sw = k > 0.3 ? SW[(tk(4, ph) + (r >> 1)) % 4] : 0,
            w = Math.max(1, Math.round(3 * (1 - k)));
          g.r(x - w + sw, base - r, w * 2, 1, k < 0.45 ? "#ff8f22" : k < 0.8 ? "#ffc23a" : "#fff0a0");
        }
      };
      [[14, 90, 6, 0], [11, 91, 4, 2], [27, 88, 5, 1], [117, 92, 7, 3], [108, 93, 5, 4], [104, 92, 4, 5]].forEach(([x, b, h, ph]) =>
        tongue(x, b, h + [0, 1, 2, 1][tk(4, ph) % 4], ph),
      );
      for (let i = 0; i < 16; i++) {
        const sp = 8 + (i % 4) * 2,
          y = 96 - ((tk(3) * sp * 0.34 + i * 17) % 78),
          x0 = (i * 37) % 120,
          x = x0 + SW[(tk(2) + i) % 4];
        if (x > 30 && x < 84) continue; // no encima de los personajes
        g.p(x, Math.round(y), i % 3 ? "#ff9a2e" : "#ffe27a");
      }
    },
  };
  // ---- Carta N°1 · alfombra roja (foto de los dos posando) ----
  __FSE.escenasExtra.alfombra = {
    id: "alfombra",
    num: 1, // carta N°1 de la colección (título provisorio)
    title: "LATIN GRAMMY 2026",
    sub: "ALFOMBRA ROJA · LAS VEGAS",
    who: ["ca", "paco"],
    accent: "#e8b93c",
    bg(g) {
      const HZ = 92; // donde termina el fondo y empieza la alfombra
      g.vgrad(0, 0, 120, HZ, ["#1a2458", "#202c68", "#27357a"], 10);
      // panel de prensa: patrón repetido de cimas y rombitos (todo propio, sin marcas)
      for (let row = 0; row < 8; row++)
        for (let col = -1; col < 8; col++) {
          const x = col * 16 + (row % 2 ? 8 : 0) + 3,
            y = row * 12 + 4;
          if (row % 2) {
            // cima chiquita
            g.p(x, y, "#4a5cab");
            g.r(x - 1, y + 1, 3, 1, "#3d4e9c");
            g.r(x - 2, y + 2, 5, 1, "#33438f");
          } else {
            // rombito
            g.p(x, y, "#4a5cab");
            g.r(x - 1, y + 1, 3, 1, "#3d4e9c");
            g.p(x, y + 2, "#33438f");
          }
        }
      // sello grande propio: aro dorado y naranja con volumen, cima al centro, "2026" y rombo
      {
        const cx = 98,
          cy = 22;
        g.e(cx + 1, cy + 1, 21, 21, "#14194a"); // sombra
        g.e(cx, cy, 21, 21, "#7a3f12");
        g.e(cx, cy, 20, 20, "#c9741f");
        g.e(cx, cy, 18, 18, "#f0b040");
        g.e(cx, cy, 16, 16, "#b8662a");
        g.e(cx, cy, 15, 15, "#1f2b66");
        g.e(cx, cy, 13, 13, "#27357a");
        // brillo del aro (arriba a la izquierda) y sombra (abajo a la derecha)
        for (let a = 2.4; a < 4.0; a += 0.05) {
          g.p(Math.round(cx + Math.cos(a) * 19), Math.round(cy - Math.sin(a) * 19), "#ffe596");
          g.p(Math.round(cx + Math.cos(a) * 17.5), Math.round(cy - Math.sin(a) * 17.5), "#ffd34d");
        }
        for (let a = 5.4; a < 6.8; a += 0.05) g.p(Math.round(cx + Math.cos(a) * 19), Math.round(cy - Math.sin(a) * 19), "#9a5a1c");
        // puntitos dorados sobre el aro
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          g.p(Math.round(cx + Math.cos(a) * 17), Math.round(cy + Math.sin(a) * 17), "#fff0b0");
        }
        // cima con nieve
        for (let i = 0; i < 11; i++) {
          const w = i * 2 + 1,
            y = cy - 5 + i;
          g.r(cx - i, y, w, 1, i < 3 ? "#ffffff" : "#f0c050");
          g.r(cx + 1, y, i, 1, i < 3 ? "#ffe9b0" : "#b8862c");
        }
        g.r(cx - 6, cy + 6, 13, 1, "#ffe596");
        // "2026"
        const D = { 2: "111001111100111", 0: "111101101101111", 6: "111100111101111" };
        "2026".split("").forEach((ch, n) => {
          for (let i = 0; i < 15; i++) if (D[ch][i] === "1") g.p(cx - 7 + n * 4 + (i % 3), cy - 12 + Math.floor(i / 3), "#fff0b0");
        });
        // rombitos a los lados del año
        [-11, 11].forEach((dx) => {
          g.p(cx + dx, cy - 10, "#ffe596");
          g.r(cx + dx - 1, cy - 9, 3, 1, "#ffd34d");
          g.p(cx + dx, cy - 8, "#ffe596");
        });
      }
      // flashes de cámaras
      [[8, 12], [66, 6], [20, 52], [112, 52], [50, 30]].forEach(([x, y]) => {
        g.p(x, y, "#ffffff");
        g.p(x - 1, y, "#cfd8ff");
        g.p(x + 1, y, "#cfd8ff");
        g.p(x, y - 1, "#cfd8ff");
        g.p(x, y + 1, "#cfd8ff");
      });
      // base del panel y alfombra roja
      g.r(0, HZ - 2, 120, 2, "#12183e");
      g.vgrad(0, HZ, 120, 120 - HZ, ["#b3192e", "#9c1428", "#80101f"], 7);
      g.r(0, HZ, 120, 1, "#d94a5a");
      for (let y = HZ + 3; y < 120; y += 4) for (let x = (y / 4) % 2 ? 0 : 2; x < 120; x += 4) g.p(x, y, "#a01629");
      // medallón azul con aro dorado en el piso
      g.e(60, 108, 24, 6, "#caa046");
      g.e(60, 108, 22, 5, "#1f2b66");
      g.e(60, 108, 18, 4, "#27357a");
      g.e(60, 107, 8, 2, "#32449a");
    },
    // animada: respiran (1 px) y Paco mece la carterita; flashes de cámaras que saltan (por pasos)
    fg(g, t, a) {
      const k = a ? Math.floor(t * 2) % 2 : 0;
      // Ca7riel (izq.): sombrero, lentes blancos, blazer blanco, brazos al costado
      A(g, 34, 110, { scale: 2, who: "ca", outfit: "blazer", hat: true, glasses: "sunwhite", necklace: true, mouth: "smile", arms: "down", skin: "#e2b088", dy: -k });
      // Paco (der.): camisa y short estampados, carterita en la mano levantada
      A(g, 84, 110, { scale: 2, who: "paco", outfit: "printed", glasses: true, mouth: "smile", arms: { L: [-8, -12], R: [9, -12] }, dy: -k });
      // la carterita cuelga de la mano, hacia abajo (en la animada se mece de a un paso)
      const bx = 98 + (a ? [0, 1, 0, -1][Math.floor(t * 2) % 4] : 0),
        by = 93 - k;
      g.r(bx + 3, by - 3, 1, 3, "#4a4a56"); // asas (las agarra la mano)
      g.r(bx + 7, by - 3, 1, 3, "#4a4a56");
      g.r(bx, by, 11, 8, "#15151a"); // carterita negra
      g.r(bx, by, 11, 1, "#3a3a44");
      g.r(bx + 4, by + 3, 3, 2, "#d8b04a");
      g.r(bx + 2, by - 5, 7, 3, "#f0c8a0"); // mano cerrada sobre las asas
    },
    ov(g, t, a) {
      if (!a) return;
      const s = [[10, 14], [70, 8], [22, 56], [112, 50], [48, 30], [90, 52]];
      const n = Math.floor(t * 3);
      [n % 6, (n * 5 + 2) % 6].forEach((i) => {
        const [x, y] = s[i];
        g.p(x, y, "#ffffff");
        g.p(x - 1, y, "#fff6c0");
        g.p(x + 1, y, "#fff6c0");
        g.p(x, y - 1, "#fff6c0");
        g.p(x, y + 1, "#fff6c0");
        g.p(x - 2, y, "#cfd8ff");
        g.p(x + 2, y, "#cfd8ff");
      });
    },
  };
  // ---- Cartas N°7 y N°6 · casino: cada uno solo, mostrando su carta de póker ----
  // fondo de casino sin gente: cortinas doradas, lámparas, luces de neón, tragamonedas y alfombra roja
  const casinoBg = (g, o) => {
    o = o || {};
    g.vgrad(0, 0, 120, 94, ["#160809", "#26100f", "#38170f", "#4a2010"], 8);
    // techo con casetones
    for (let x = 0; x < 120; x += 30) {
      g.r(x, 0, 28, 10, "#2c1410");
      g.r(x, 0, 28, 1, "#6a3a14");
      g.r(x + 2, 8, 24, 1, "#8a5a1c");
    }
    // cortinas doradas en festón con luz cálida
    for (let cx = 0; cx < 140; cx += 22) {
      g.e(cx, 22, 14, 9, "#6a3510");
      g.e(cx, 21, 13, 8, "#a8661c");
      g.e(cx, 20, 11, 6, "#d9972e");
      g.e(cx - 3, 19, 6, 3, "#f0c060");
    }
    g.r(0, 12, 120, 1, "#e8b24a");
    for (let x = 0; x < 120; x += 4) g.p(x, 13 + ((x >> 2) % 2), "#8a5a1c");
    // lámparas colgantes con resplandor
    const lamp = (x, y, r) => {
      g.r(x, 0, 1, y - 2, "#3a2410");
      for (let yy = y - r * 3; yy <= y + r * 3; yy++)
        for (let xx = x - r * 3; xx <= x + r * 3; xx++) {
          const d = ((xx - x) / (r * 3)) ** 2 + ((yy - y) / (r * 3)) ** 2;
          if (d <= 1 && (xx + yy) % 2 === 0 && d > 0.25) g.p(xx, yy, d > 0.6 ? "#3a1a0c" : "#5a2a10");
        }
      g.e(x, y, r + 1, r, "#a8641c");
      g.e(x, y, r, r - 1, "#ffd27a");
      g.e(x, y - 1, r - 2, Math.max(1, r - 3), "#fff2c0");
    };
    (o.lamps || [[16, 38, 4], [104, 36, 4]]).forEach(([x, y, r]) => lamp(x, y, r));
    // fila lejana de tragamonedas (siluetas con luces de colores)
    for (let x = 0; x < 120; x += 13) {
      const h = 22 + ((x * 7) % 9);
      g.r(x, 94 - h, 11, h, "#12090b");
      g.r(x, 94 - h, 11, 1, "#2e1618");
      g.r(x + 1, 94 - h + 3, 9, 6, "#1a1124");
      ["#3ad0ff", "#ff4fa3", "#ffd34d"].forEach((c, i) => g.p(x + 2 + i * 3, 94 - h + 5, c));
      g.r(x + 2, 94 - h + 11, 7, 1, "#4a2a30");
      for (let i = 0; i < 3; i++) g.p(x + 3 + i * 2, 94 - h + 14, i % 2 ? "#ff7a3d" : "#ffe27a");
    }
    // luces de neón desenfocadas
    [[10, 54, "#ff4fa3"], [30, 48, "#3ad0ff"], [52, 58, "#ffd34d"], [74, 50, "#8a5cff"], [92, 56, "#ff4fa3"], [112, 50, "#3ad0ff"], [44, 66, "#ff7a3d"], [100, 68, "#ffd34d"], [20, 70, "#8a5cff"]].forEach(([x, y, c]) => {
      g.p(x, y, c);
      g.p(x - 1, y, c);
      g.p(x + 1, y, c);
      g.p(x, y - 1, c);
      g.p(x, y + 1, c);
    });
    // piso: alfombra roja con rombos dorados
    g.vgrad(0, 94, 120, 26, ["#5a1018", "#44090f", "#2c0609"], 6);
    g.r(0, 94, 120, 1, "#a8641c");
    for (let y = 98; y < 120; y += 6)
      for (let x = ((y - 98) / 6) % 2 ? 0 : 6; x < 120; x += 12) {
        g.p(x, y, "#8a5a1c");
        g.r(x - 1, y + 1, 3, 1, "#6a3a18");
        g.p(x, y + 2, "#8a5a1c");
      }
    if (o.ruleta) {
      // ruleta grande (genérica) a la izquierda
      const [wx, wy] = o.ruleta;
      g.e(wx, wy, 19, 19, "#6a4a1a");
      g.e(wx, wy, 18, 18, "#e0b04a");
      g.e(wx, wy, 16, 16, "#1c1018");
      for (let a = 0; a < 24; a++) {
        const ang = (a / 24) * Math.PI * 2,
          c = a % 2 ? "#b3192e" : "#14121a";
        for (let r = 8; r < 15; r++) g.p(Math.round(wx + Math.cos(ang) * r), Math.round(wy + Math.sin(ang) * r), c);
      }
      g.e(wx, wy, 7, 7, "#e0b04a");
      g.e(wx, wy, 5, 5, "#2a1a14");
      g.e(wx, wy, 2, 2, "#ffe596");
    }
  };
  // carta de póker de pixel art (palo: "p" picas, "t" tréboles, "d" diamantes, "c" corazones)
  const PIP = {
    p: ["010", "111", "101"],
    t: ["111", "010", "111"],
    d: ["010", "111", "010"],
    c: ["101", "111", "010"],
  };
  const PIP5 = {
    p: ["00100", "01110", "11111", "11111", "00100"],
    t: ["01110", "01110", "11111", "11111", "00100"],
    d: ["00100", "01110", "11111", "01110", "00100"],
    c: ["01010", "11111", "11111", "01110", "00100"],
  };
  const pokerCard = (g, x, y, w, h, suit, n, big, label) => {
    const red = suit === "d" || suit === "c",
      ink = red ? "#c4202f" : "#17171c";
    g.r(x - 1, y - 1, w + 2, h + 2, "#8a8678"); // borde
    g.r(x, y, w, h, "#fbf8ee");
    g.r(x, y, w, 1, "#ffffff");
    // índice en la esquina: el número, bien legible
    const DIG = { 6: "111100111101111", 7: "111001001010010" };
    if (label && DIG[label])
      DIG[label].split("").forEach((v, i) => v === "1" && g.p(x + 1 + (i % 3), y + 1 + Math.floor(i / 3), ink));
    else {
      g.r(x + 1, y + 1, 1, 3, ink);
      g.p(x + 2, y + 1, ink);
      g.p(x + 2, y + 3, ink);
    }
    if (big && n === 7) {
      // siete palos: dos columnas de tres y uno al centro, entre la fila de arriba y la del medio
      [[2, 6], [14, 6], [2, 12], [14, 12], [2, 18], [14, 18], [8, 9]].forEach(([px, py]) =>
        PIP5[suit].forEach((row, ry) => row.split("").forEach((v, rx) => v === "1" && g.p(x + px + rx, y + py + ry, ink))),
      );
      return;
    }
    if (big && n === 6) {
      // seis palos grandes en dos columnas de tres
      for (let i = 0; i < 6; i++)
        PIP5[suit].forEach((row, ry) =>
          row.split("").forEach((v, rx) => v === "1" && g.p(x + 3 + (i % 2) * 7 + rx, y + 6 + Math.floor(i / 2) * 6 + ry, ink)),
        );
      return;
    }
    if (big) {
      // pocos palos grandes, centrados
      for (let i = 0; i < n; i++)
        PIP5[suit].forEach((row, ry) =>
          row.split("").forEach((v, rx) => v === "1" && g.p(x + Math.floor((w - 5) / 2) + 1 + rx, y + (n > 2 ? 3 : 5) + i * (n > 2 ? 6 : 7) + ry, ink)),
        );
      return;
    }
    // palos (2 columnas)
    const rows = Math.ceil(n / 2),
      gy = Math.floor((h - 4) / rows);
    for (let i = 0; i < n; i++) {
      const cx = x + 3 + (i % 2) * 5,
        cy = y + 4 + Math.floor(i / 2) * Math.max(4, gy);
      PIP[suit].forEach((row, ry) => row.split("").forEach((v, rx) => v === "1" && g.p(cx + rx, cy + ry, ink)));
    }
  };
  const destellos = (g, t, S) => {
    const n = Math.floor(t * 3);
    [n % S.length, (n * 4 + 3) % S.length, (n * 7 + 5) % S.length].forEach((i) => {
      const [x, y, c] = S[i];
      g.p(x, y, "#ffffff");
      g.p(x - 2, y, c);
      g.p(x + 2, y, c);
      g.p(x, y - 2, c);
      g.p(x, y + 2, c);
    });
  };
  const NEON = [[10, 54, "#ff4fa3"], [30, 48, "#3ad0ff"], [52, 58, "#ffd34d"], [74, 50, "#8a5cff"], [92, 56, "#ff4fa3"], [112, 50, "#3ad0ff"], [44, 66, "#ff7a3d"], [100, 68, "#ffd34d"], [20, 70, "#8a5cff"]];
  // Carta N°7 · Cato en el casino, con el 7 de picas
  __FSE.escenasExtra.casino_cato = {
    id: "casino_cato",
    num: 7,
    title: "SEVEN",
    sub: "CASINO · LAS VEGAS",
    who: ["ca"],
    accent: "#e8b93c",
    bg(g) {
      casinoBg(g, { lamps: [[12, 40, 4], [108, 38, 4]] });
    },
    // animada: respira, mueve la mano con las cartas y titilan las luces (por pasos)
    fg(g, t, a) {
      const tk = (s, ph) => (a ? Math.floor(t * s + (ph || 0)) : 0),
        k = tk(2) % 2,
        w = tk(3) % 2;
      A(g, 56, 134, { scale: 3, who: "ca", outfit: "blazer", hat: true, glasses: "sunwhite", necklace: true, mouth: "open", arms: { L: [-9, -11], R: [11, -24 + w] }, skin: "#e2b088", dy: -k });
      // el 7 de picas en la mano levantada
      const cy = 66 - k * 3 - w;
      pokerCard(g, 82, cy, 21, 27, "p", 7, true, "7"); // 7 de picas
      g.r(90, cy + 25, 9, 6, "#f0c8a0"); // dedos que la sujetan
    },
    ov(g, t, a) {
      if (a) destellos(g, t, NEON.concat([[12, 40, "#fff2c0"], [108, 38, "#fff2c0"]]));
    },
  };
  // Carta N°6 · Paco en el casino, con el 6 de diamantes en alto
  __FSE.escenasExtra.casino_paco = {
    id: "casino_paco",
    num: 6,
    title: "SIX",
    sub: "CASINO · LAS VEGAS",
    who: ["paco"],
    accent: "#e8b93c",
    bg(g) {
      casinoBg(g, { lamps: [[100, 40, 4]], ruleta: [20, 66] });
    },
    fg(g, t, a) {
      const tk = (s, ph) => (a ? Math.floor(t * s + (ph || 0)) : 0),
        k = tk(2) % 2,
        w = tk(3) % 2;
      A(g, 62, 132, { scale: 3, who: "paco", outfit: "jacket", glasses: true, mouth: "open", arms: { L: [-9, -20 + w], R: [9, -11] }, dy: -k });
      const cy = 80 - k * 3 - w;
      pokerCard(g, 28, cy, 17, 25, "d", 6, true, "6"); // 6 de diamantes
      g.r(36, cy + 23, 9, 6, "#f0c8a0"); // dedos que la sujetan
    },
    ov(g, t, a) {
      if (a) destellos(g, t, NEON.concat([[100, 40, "#fff2c0"]]));
    },
  };
  // Carta N°2 · BUSINESS CLASS: Ca7riel reclinado en primera clase, Paco dormido junto a la ventana
  __FSE.escenasExtra.business = {
    id: "business",
    num: 2,
    title: "CHAPULIN",
    sub: "BUSINESS CLASS",
    who: ["ca", "paco"],
    accent: "#e8b93c",
    bg(g, t, a) {
      const dr = a ? Math.floor(t * 2) % 6 : 0;
      g.vgrad(0, 0, 120, 100, ["#e8e4dc", "#ddd9d1", "#d0cbc2"], 8);
      g.vgrad(0, 0, 120, 13, ["#d6d1c8", "#c6c1b8", "#b7b2a9"], 4);
      g.r(0, 13, 120, 2, "#9d988f");
      g.r(0, 15, 120, 1, "#f2eee6");
      for (let x = 0; x < 120; x += 30) {
        g.r(x, 0, 1, 13, "#a29d94");
        g.r(x + 11, 7, 8, 3, "#8f8a82");
        g.r(x + 12, 7, 6, 1, "#cfcac1");
      }
      [[20, 3], [50, 3], [80, 3], [110, 3]].forEach(([x, y]) => {
        g.r(x, y, 4, 2, "#fff6cf");
      });
      const win = (cx, cy, shade) => {
        g.e(cx, cy, 13, 9, "#8a857c");
        g.e(cx, cy, 12, 8, "#f4f2ed");
        g.e(cx, cy, 10, 6, "#4f9be8");
        g.e(cx, cy + 1, 10, 5, "#78b6ee");
        g.e(cx, cy + 3, 9, 3, "#a8d2f5");
        const cl = ((dr + cx) % 12) - 6;
        g.e(cx - 3 + cl, cy + 1, 4, 2, "#ffffff");
        g.e(cx + 3 + cl, cy + 2, 3, 1, "#f1f7ff");
        g.r(cx + 1, cy + 4, 8, 1, "#b8c0cc");
        g.r(cx + 3, cy + 3, 6, 1, "#d8dee8");
        g.r(cx - 11, cy - 8, 23, shade, "#e9e5dc");
        g.r(cx - 11, cy - 8 + shade, 23, 1, "#bdb8ae");
      };
      win(18, 25, 5);
      win(60, 25, 2);
      win(102, 25, 3);
      g.r(0, 43, 120, 1, "#c4bfb6");
      g.r(0, 56, 120, 1, "#cdc8bf");
      g.vgrad(0, 97, 120, 23, ["#1f2b5c", "#1a244e", "#151d40"], 4);
      g.r(0, 97, 120, 1, "#34437f");
      for (let x = 3; x < 120; x += 12) {
        g.r(x, 102, 4, 1, "#c9a24a");
        g.r(x + 5, 106, 3, 1, "#2c3a74");
      }
      g.r(3, 46, 3, 30, "#2a3454");
      g.r(50, 46, 3, 30, "#2a3454");
      g.r(6, 44, 44, 56, "#1b2236");
      g.r(6, 44, 44, 2, "#3a4670");
      g.r(6, 46, 1, 54, "#27304d");
      g.r(49, 46, 1, 54, "#27304d");
      g.r(15, 40, 26, 14, "#efeeea");
      g.r(15, 40, 26, 1, "#ffffff");
      g.r(15, 53, 26, 1, "#cfcdc6");
      g.r(23, 44, 10, 2, "#c9a24a");
      g.r(6, 94, 44, 8, "#262f4d");
      g.r(6, 94, 44, 1, "#3a4670");
      g.r(59, 46, 3, 30, "#2a3454");
      g.r(106, 46, 3, 30, "#2a3454");
      g.r(62, 44, 44, 56, "#1b2236");
      g.r(62, 44, 44, 2, "#3a4670");
      g.r(62, 46, 1, 54, "#27304d");
      g.r(105, 46, 1, 54, "#27304d");
      g.r(71, 40, 26, 14, "#efeeea");
      g.r(71, 40, 26, 1, "#ffffff");
      g.r(71, 53, 26, 1, "#cfcdc6");
      g.r(79, 44, 10, 2, "#c9a24a");
      g.r(62, 94, 44, 8, "#262f4d");
      g.r(62, 94, 44, 1, "#3a4670");
    },
    fg(g, t, a) {
      const tk = (s, ph) => (a ? Math.floor(t * s + (ph || 0)) : 0),
        k = tk(1) % 2,
        z = tk(2) % 4;
      A(g, 28, 106, { scale: 2, who: "paco", outfit: "jacket", glasses: true, eyes: "closed", mouth: "line", arms: "down", dy: -k });
      g.r(4, 78, 8, 6, "#d9d9d9");
      A(g, 84, 112, { scale: 2, who: "ca", outfit: "blazer", hat: true, glasses: "sunwhite", necklace: true, mouth: "line", arms: { L: [-10, -12], R: [8, -16] }, skin: "#e2b088", dy: -k });
      g.r(70, 84, 28, 2, "#2a2a32");
      g.r(82, 83, 5, 4, "#c9ccd2");
      g.r(102, 86, 8, 7, "#d9d9d9");
      g.r(102, 86, 8, 1, "#ffffff");
      const flute = (x, y, b) => {
        g.r(x, y, 5, 1, "#ffffff");
        g.r(x, y + 1, 5, 7, "#3c4a63");
        g.r(x + 1, y + 1, 3, 7, "#f6cf4a");
        g.r(x + 1, y + 1, 1, 7, "#fff3a8");
        g.r(x + 3, y + 3, 1, 5, "#e0a92a");
        g.r(x + 1, y + 8, 3, 1, "#3c4a63");
        g.r(x + 2, y + 9, 1, 2, "#e8f0f8");
        g.r(x - 1, y + 11, 7, 1, "#3c4a63");
        g.r(x, y + 11, 5, 1, "#ffffff");
        g.p(x + 2 + b, y + 3, "#ffffff");
        g.p(x + 2 - b, y + 5, "#ffffff");
        g.p(x + 2, y - 2 - b, "#ffffff");
      };
      const bb = a ? Math.floor(t * 3) % 2 : 0;
      g.r(45, 90, 22, 3, "#e4e7ec");
      g.r(45, 90, 22, 1, "#ffffff");
      g.r(45, 93, 22, 1, "#8f95a1");
      g.r(54, 94, 4, 6, "#6f7582");
      g.r(51, 99, 10, 2, "#59606c");
      flute(47, 78, bb);
      flute(59, 78, 1 - bb);
      g.r(99, 70 - k, 5, 8, "#14141a");
      g.r(100, 71 - k, 3, 6, z < 2 ? "#8fd0ff" : "#c8e8ff");
      if (a) {
        const zs = [["z", 34, 40], ["z", 38, 33], ["z", 43, 27]];
        for (let i = 0; i <= z % 3; i++) {
          const [, zx, zy] = zs[i];
          g.r(zx, zy, 4, 1, "#ffffff");
          g.p(zx + 3, zy + 1, "#ffffff");
          g.p(zx + 2, zy + 2, "#ffffff");
          g.p(zx + 1, zy + 3, "#ffffff");
          g.r(zx, zy + 4, 4, 1, "#ffffff");
        }
      }
    },
    ov(g, t, a) {
      if (!a) return;
      const n = Math.floor(t * 2) % 3;
      g.p(20 + n * 3, 40, "#ffffff");
    },
  };
  __FSE.escenasExtra.versace = {
    id: "versace",
    num: 3,
    title: "AL GARETE",
    sub: "AFTER PARTY",
    who: ["ca", "paco"],
    guest: ["kg"],
    accent: "#e8b93c",
    bg(g) {
      SC.find((e) => e.id === "backstage").bg(g);
      g.r(0, 54, 120, 44, "#0a080e");
      const C = ["#ff4fa3", "#3ad0ff", "#ffd34d", "#8a5cff", "#ff7a3d"],
        H = ["#7a2a58", "#1f6a88", "#8a7424", "#53409e", "#8a4a1c"];
      for (let x = 4; x < 120; x += 12) {
        const c = ((x - 4) / 12) % 5;
        g.r(x, 0, 6, 3, C[c]);
        g.r(x - 1, 3, 8, 2, H[c]);
        g.r(x + 1, 5, 4, 2, H[c]);
      }
      [[16, 20, 0], [34, 14, 1], [54, 24, 2], [76, 12, 3], [96, 22, 4], [110, 40, 0], [10, 46, 1], [44, 40, 3], [68, 36, 4], [88, 48, 2], [24, 34, 2], [104, 12, 1], [60, 10, 0], [80, 30, 1], [118, 24, 3]].forEach(([x, y, c]) => {
        g.e(x, y, 4, 4, H[c]);
        g.e(x, y, 2, 2, C[c]);
        g.p(x, y, "#ffffff");
      });
      [[26, 56, 3], [58, 52, 0], [92, 58, 1], [14, 64, 4], [106, 66, 2], [72, 66, 3]].forEach(([x, y, c]) => {
        g.e(x, y, 5, 5, H[c]);
        g.e(x, y, 3, 3, C[c]);
      });
      g.e(60, 104, 40, 4, "#2a1a3a");
      g.e(30, 104, 14, 3, "#123344");
      g.e(92, 104, 14, 3, "#40220f");
    },
    fg(g, t, a) {
      const tk = (s, ph) => (a ? Math.floor(t * s + (ph || 0)) : 0),
        k = tk(2) % 2,
        w = tk(3) % 2;
      A(g, 26, 112, { scale: 2, who: "ca", outfit: "blazer", hat: true, glasses: "sunwhite", necklace: true, mouth: "line", arms: "down", skin: "#e2b088", dy: -k });
      A(g, 94, 112, { scale: 2, who: "paco", outfit: "jacket", glasses: true, mouth: "tongue", arms: { L: [-8, -12], R: [10, -9 + w] }, dy: -(tk(2, 1) % 2) });
      A(g, 60, 114, { scale: 2, who: "kg", outfit: "gown", short: true, slim: true, choker: true, mouth: "smile", arms: "down", dy: -(tk(2, 2) % 2) });
    },
    ov(g, t, a) {
      SC.find((e) => e.id === "backstage").ov(g, t, a);
    },
  };
  __FSE.escenasExtra.botellas = {
    id: "botellas",
    num: 5,
    title: "NO ME SIRVE MÁS",
    sub: "GIMME MORE",
    who: ["ca", "paco"],
    accent: "#e8b93c",
    bg(g) {
      FSE.fondos.desierto(g, "medio");
    },
    fg(g, t, a) {
      const tk = (s, ph) => (a ? Math.floor(t * s + (ph || 0)) : 0),
        k = tk(2) % 2,
        w = tk(3) % 2;
      const botella = (hx, hy) => {
        g.r(hx - 2, hy - 9, 5, 8, "#2f8a55");
        g.r(hx - 2, hy - 9, 1, 8, "#8fe0b0");
        g.r(hx + 1, hy - 8, 1, 6, "#1d5c38");
        g.r(hx - 1, hy - 12, 3, 3, "#2f8a55");
        g.r(hx - 1, hy - 12, 1, 3, "#8fe0b0");
        g.r(hx - 1, hy - 14, 3, 2, "#efe6d0");
        g.p(hx + 1, hy - 14, "#cfc4a8");
      };
      const HL = [[16, 76 - k], [56, 76 - k], [64, 76 - k], [104, 76 - k]];
      A(g, 36, 112, { scale: 2, who: "ca", outfit: "blazer", hat: true, glasses: "sunwhite", necklace: true, mouth: "open", arms: { L: [-10, -18 + w], R: [10, -18 + w] }, skin: "#e2b088", dy: -k });
      A(g, 84, 112, { scale: 2, who: "paco", outfit: "jacket", glasses: true, mouth: "laugh", arms: { L: [-10, -18 + w], R: [10, -18 + w] }, dy: -k });
      HL.forEach(([hx, hy]) => botella(hx, hy + w * 2));
    },
    ov(g, t, a) {
      const tk = (s, ph) => (a ? Math.floor(t * s + (ph || 0)) : 0),
        k = tk(2) % 2,
        w = tk(3) % 2;
      [[16, 76 - k], [56, 76 - k], [64, 76 - k], [104, 76 - k]].forEach(([hx, hy], i) => {
        const f = tk(5, i) % 3,
          y = hy + w * 2;
        g.r(hx - 2, y - 20, 5, 6, "#ff7a1a");
        g.r(hx - 1, y - 22 - (f === 1 ? 1 : 0), 3, 3 + (f === 1 ? 1 : 0), "#ff7a1a");
        g.r(hx - 1, y - 19, 3, 4, "#ffd34d");
        g.p(hx, y - 24 - (f === 1 ? 1 : 0), "#ff9a3a");
        if (f === 2) g.p(hx - 2, y - 22, "#ff7a1a");
        if (f === 0) g.p(hx + 2, y - 22, "#ff7a1a");
        g.p(hx, y - 16, "#ffffff");
      });
    },
  };
  __FSE.escenasExtra.casino_salto = {
    id: "casino_salto",
    num: 8,
    title: "QUE VAMO A HACER ENTONCE",
    sub: "CASINO · LAS VEGAS",
    who: ["ca"],
    accent: "#e8b93c",
    bg(g) {
      casinoBg(g, { lamps: [[60, 30, 5]] });
      g.vgrad(0, 94, 120, 26, ["#cdbba3", "#b9a58d", "#a08c76"], 6);
      g.r(0, 94, 120, 1, "#e0c890");
      for (let y = 98; y < 120; y += 6)
        for (let x = ((y - 98) / 6) % 2 ? 0 : 6; x < 120; x += 12) {
          g.p(x, y, "#8a6a5a");
          g.r(x - 1, y + 1, 3, 1, "#a8806a");
          g.p(x, y + 2, "#8a6a5a");
        }
      const slot = (x, y, w, h, c, d) => {
        g.r(x, y, w, h, "#1a0f14");
        g.r(x, y, w, 2, c);
        g.r(x, y, 1, h, "#3a2028");
        g.r(x + w - 1, y, 1, h, "#0e070a");
        g.r(x + 2, y + 4, w - 4, 3, "#2a1520");
        for (let i = 0; i < w - 6; i += 3) g.p(x + 3 + i, y + 5, i % 2 ? "#ffd34d" : "#ff4fa3");
        g.r(x + 2, y + 9, w - 4, 14, "#07060c");
        g.r(x + 3, y + 10, w - 6, 12, "#f4f0e4");
        const rw = Math.floor((w - 8) / 3);
        for (let i = 0; i < 3; i++) {
          const rx = x + 4 + i * (rw + 1);
          g.r(rx, y + 11, rw, 10, "#fffdf4");
          g.r(rx + 1, y + 13, Math.max(1, rw - 2), 2, i === 1 ? "#d9192e" : "#1a1a22");
          g.r(rx + 1, y + 17, Math.max(1, rw - 2), 2, i === 2 ? "#d9192e" : "#e8b93c");
        }
        g.r(x + 3, y + 26, w - 6, 2, "#8a5a1c");
        for (let i = 0; i < 4; i++) g.r(x + 3 + i * Math.floor((w - 6) / 4), y + 30, 3, 3, i % 2 ? c : "#ffd34d");
        g.r(x + 2, y + h - 8, w - 4, 6, "#0a0608");
        g.r(x + 3, y + h - 7, w - 6, 1, "#3a2028");
        if (d) {
          g.r(x + w, y + 12, 2, 12, "#9a9aa4");
          g.e(x + w + 1, y + 11, 2, 2, "#d9192e");
        } else {
          g.r(x - 2, y + 12, 2, 12, "#9a9aa4");
          g.e(x - 1, y + 11, 2, 2, "#d9192e");
        }
      };
      slot(0, 50, 24, 52, "#3ad0ff", 1);
      slot(96, 50, 24, 52, "#ff4fa3", 0);
      slot(22, 66, 18, 38, "#ffd34d", 1);
      slot(80, 66, 18, 38, "#8a5cff", 0);
    },
    fg(g, t, a) {
      const tk = (s, ph) => (a ? Math.floor(t * s + (ph || 0)) : 0),
        j = a ? [0, 3, 6, 3][tk(4) % 4] : 4,
        w = tk(3) % 2;
      g.e(60, 113, 14 - Math.round(j / 2), 2, "#1c0408");
      A(g, 60, 110, Object.assign({ scale: 2, who: "ca", outfit: "blazer", hat: true, glasses: "sunwhite", necklace: true, mouth: "open", arms: { L: [-17, -28 + (a ? w * 5 : 0)], R: [17, -28 + (a ? (1 - w) * 5 : 0)] }, skin: "#e2b088", dy: -j }, { dy: -j }));
    },
    ov(g, t, a) {
      const n = a ? Math.floor(t * 4) : 0,
        S = [[14, 40, "#ffd34d"], [28, 30, "#ff4fa3"], [96, 36, "#3ad0ff"], [108, 24, "#ffd34d"], [44, 20, "#8a5cff"], [78, 18, "#ff4fa3"], [18, 70, "#ffd34d"], [102, 62, "#ff4fa3"]];
      S.forEach(([x, y, c], i) => {
        const yy = (y + ((n + i * 3) % 6) * 2) % 90;
        g.p(x, yy, c);
        g.p(x + 1, yy, c);
        g.p(x, yy + 1, "#ffffff");
      });
    },
  };
  __FSE.escenasExtra.escenario = {
    id: "escenario",
    num: 9,
    title: "BETO'S HORNS",
    sub: "CON FRED EN CDMX",
    who: ["paco"],
    accent: "#e8b93c",
    bg(g) {
      g.vgrad(0, 0, 120, 100, ["#2a0306", "#5c0a10", "#8a1018", "#6a0c12"], 10);
      for (let x = 0; x < 140; x += 20) {
        g.e(x, 6, 14, 10, "#3a0508");
        g.e(x, 4, 13, 8, "#9a141c");
        g.e(x - 3, 2, 7, 4, "#c8242c");
        g.r(x - 1, 14, 2, 60, "#4a070c");
        g.r(x + 8, 10, 1, 70, "#a81822");
        g.r(x + 9, 10, 2, 70, "#4a070c");
      }
      for (let x = 10; x < 140; x += 20) g.e(x, 36, 13, 6, "#6a0c12");
      for (let x = 0; x < 140; x += 20) g.e(x, 62, 14, 7, "#5a0a10");
      g.e(60, 70, 60, 30, "#7a0c14");
      for (let x = 2; x < 125; x += 8) {
        const y = 72 + ((x * 7) % 5) * 2,
          r = 4;
        g.e(x, y, r, r, "#1c060b");
        g.r(x - r - 1, y + r - 1, r * 2 + 2, 34, "#1c060b");
        g.p(x - 1, y - r + 1, "#5a0a10");
      }
      for (let x = 6; x < 125; x += 11) {
        const y = 80 + ((x * 3) % 4) * 2,
          r = 5;
        g.e(x, y, r, r, "#12040a");
        g.r(x - r - 1, y + r - 1, r * 2 + 2, 30, "#12040a");
        g.p(x - 2, y - r + 1, "#6a0c12");
      }
      [[22, 62, 1], [52, 66, -1], [70, 64, 1], [100, 62, -1], [60, 70, 1], [34, 68, -1]].forEach(([x, y, d]) => {
        g.l(x, y + 12, x + d * 4, y + 2, "#1c060b", 2);
        g.e(x + d * 4, y, 2, 2, "#1c060b");
      });
      const caras = [[6, 86, 5], [16, 82, 6], [27, 88, 5], [38, 84, 6], [84, 85, 6], [95, 89, 5], [106, 83, 6], [115, 88, 5], [72, 90, 4], [48, 90, 4]];
      caras.forEach(([x, y, r]) => {
        g.e(x, y, r, r, "#0a0306");
        g.r(x - r, y + r - 1, r * 2, 22, "#0a0306");
        g.p(x - 2, y - r + 1, "#6a0c12");
        g.p(x - 1, y - r, "#8a1018");
      });
      [[16, 82, -1], [38, 84, 1], [84, 85, -1], [106, 83, 1], [6, 86, 1]].forEach(([x, y, d]) => {
        const hx = x + d * 7,
          hy = y - 9;
        g.l(x + d * 3, y + 6, hx, hy + 3, "#0a0306", 3);
        g.e(hx, hy, 2, 2, "#0a0306");
        g.p(hx - 1, hy - 2, "#6a0c12");
      });
      [[11, 73], [114, 68], [30, 72], [92, 70], [46, 80], [78, 76], [102, 82], [22, 82], [68, 84], [118, 78]].forEach(([x, y]) => {
        g.r(x - 2, y - 2, 5, 5, "#7a1a26");
        g.r(x - 1, y - 1, 3, 3, "#ffd0d0");
        g.r(x, y, 1, 1, "#ffffff");
      });
      g.r(0, 104, 120, 16, "#0d0608");
      g.r(0, 104, 120, 2, "#3a3a44");
      g.r(0, 106, 120, 1, "#1c1c22");
      g.e(60, 113, 50, 4, "#4a070c");
      g.e(60, 113, 34, 2, "#6a0c12");
    },
    fg(g, t, a) {
      const tk = (s, ph) => (a ? Math.floor(t * s + (ph || 0)) : 0),
        k = tk(2) % 2,
        w = tk(3) % 2,
        FY = 102,
        c = g.ctx;
      A(g, 60, FY, { scale: 2, who: "paco", outfit: "jacket", glasses: true, mouth: "open", arms: { L: [-13, -33 + w * 3], R: [7, -22] }, dy: -k });
      g.l(66, FY - 49, 73, FY - 43, "#15151a", 3);
      g.r(70, FY - 46, 5, 5, "#f0c8a0");
      g.r(70, FY - 46, 1, 5, "#c89a70");
      g.r(62, FY - 54, 6, 6, "#2e323c");
      g.r(63, FY - 55, 4, 1, "#2e323c");
      g.r(63, FY - 53, 4, 1, "#8a909c");
      g.r(63, FY - 51, 4, 1, "#8a909c");
      g.p(63, FY - 54, "#c4cad4");
    },
    ov(g, t, a) {
      g.r(77, 99, 1, 5, "#0a0306");
      if (!a) return;
      const m = Math.floor(t * 4);
      [[11, 73], [114, 68], [30, 72], [92, 70], [46, 80], [78, 76], [102, 82], [22, 82], [68, 84], [118, 78]].forEach(([x, y], i) => {
        if ((m + i * 3) % 5 === 0) {
          g.r(x - 3, y - 3, 7, 7, "#ffb0b0");
          g.r(x - 1, y - 1, 3, 3, "#ffffff");
        }
      });
      const n = Math.floor(t * 3) % 4,
        P = [[98, 56], [22, 54], [104, 70], [12, 72]],
        [x, y] = P[n];
      g.r(x - 1, y - 1, 3, 3, "#ffffff");
      g.p(x - 2, y, "#ffd0d0");
      g.p(x + 2, y, "#ffd0d0");
    },
  };
  // las cartas N°1, 2, 4, 6, 7 y 12 forman parte de la colección del evento
  SC.push(__FSE.escenasExtra.alfombra, __FSE.escenasExtra.business, __FSE.escenasExtra.casino_cato, __FSE.escenasExtra.casino_paco, __FSE.escenasExtra.desierto_beso, __FSE.escenasExtra.versace, __FSE.escenasExtra.botellas, __FSE.escenasExtra.casino_salto, __FSE.escenasExtra.escenario);
  // el evento solo usa sus propias escenas: se descartan las del juego normal
  SC.splice(0, SC.length - 10);
  SC.sort((a, b) => (a.num || 99) - (b.num || 99));
})();
/* ---------------- Render del arte (fondo + figuras con contorno + overlay) ---------------- */
(function () {
  "use strict";
  const { mk, Pen, outline } = { ...__FSE };
  const cache = {};
  __FSE.renderArt = function (scene, t, animated) {
    let e = cache[scene.id];
    if (!e) {
      const bgc = mk(120, 120);
      scene.bg(Pen(bgc.getContext("2d")));
      e = cache[scene.id] = {
        bg: bgc,
        layer: mk(120, 120),
        out: mk(120, 120),
        statics: null,
      };
    }
    const out = e.out,
      o = out.getContext("2d");
    o.imageSmoothingEnabled = false;
    o.clearRect(0, 0, 120, 120);
    o.drawImage(e.bg, 0, 0);
    let fgc;
    if (!animated && e.statics) fgc = e.statics;
    else {
      const lc = e.layer.getContext("2d");
      lc.clearRect(0, 0, 120, 120);
      lc.globalAlpha = 1;
      const g = Pen(lc);
      scene.fg(g, t || 0, !!animated);
      outline(lc, 120, 120, "#241b2e");
      fgc = e.layer;
      if (!animated) {
        e.statics = mk(120, 120);
        e.statics.getContext("2d").drawImage(e.layer, 0, 0);
        fgc = e.statics;
      }
    }
    o.drawImage(fgc, 0, 0);
    if (scene.tint) {
      o.globalCompositeOperation = "multiply";
      o.fillStyle = scene.tint;
      o.fillRect(0, 0, 120, 120);
      o.globalCompositeOperation = "source-over";
    }
    if (scene.ov) {
      o.globalAlpha = 1;
      scene.ov(Pen(o), t || 0, !!animated);
      o.globalAlpha = 1;
    }
    return out;
  };
})();
/* ---------------- La carta · estilo "ficha clínica" del Centro Free Spirits ----------------
   Paleta y tono tomados de las fotos: paredes blancas/grises, verdes y azules apagados,
   uniformes blancos, un solo acento rojo (pintura / luz roja) y subtítulos tipo película. */
(function () {
  "use strict";
  const FS = __FSE;
  const {
    CW,
    CH,
    AX,
    AY,
    AW,
    AH,
    mk,
    Pen,
    drawText,
    textWidth,
    hash32,
    rng,
    clamp,
    hex,
    cellRand,
  } = FS;

  const P = {
    paper: "#f4ecd6", // papel de ticket
    paper2: "#e8dec2",
    line: "#cfc19a",
    ink: "#2a2236",
    mute: "#8a7f6a",
    sage: "#e0b84a",
    sageDk: "#c9962a", // barra de euforia: dorado
    blue: "#a3b4cd",
    blueDk: "#3f6fb0",
    red: "#c8372d",
    redDk: "#8a211c",
    white: "#ffffff",
  };
  // Paleta Las Vegas: negro ciruela, dorado, rojo neón
  const V = {
    bg: "#43254a",
    bg2: "#4d2d55",
    bg3: "#633b6b",
    gold: "#f0c050",
    goldHi: "#ffe596",
    goldDk: "#b8862c",
    goldDp: "#6e4d18",
    cream: "#f4ecd6",
    dim: "#a8957a",
    red: "#ff3b5c",
    redDp: "#a3172f",
    wine: "#5a1626",
    cyan: "#b9d9ee",
    orange: "#ff8a2a",
    violet: "#b77bff",
  };
  const PASTEL = [
    "#ffc4e1",
    "#ffd9a8",
    "#fff4b0",
    "#c4f5d6",
    "#b8e6ff",
    "#d2c9ff",
  ];

  const RARITIES = {
    normal: { id: "normal", label: "NORMAL", stars: 1, weight: 60, bonus: 0 },
    shiny: { id: "shiny", label: "SHINY", stars: 2, weight: 25, bonus: 6 },
    holo: { id: "holo", label: "HOLO", stars: 3, weight: 11, bonus: 12 },
    animated: {
      id: "animated",
      label: "ANIMADA",
      stars: 4,
      weight: 4,
      bonus: 18,
    },
  };
  const WHO_NAME = { paco: "PACO AMOROSO", ca: "CA7RIEL", mal: "MALUMA", kg: "KAROL G" };
  const WHO_SHORT = { paco: "PACO", ca: "CA7RIEL", mal: "MALUMA", kg: "KAROL G" };
  const whoNames = (w) =>
    (w || []).length > 2
      ? w.map((k) => WHO_SHORT[k]).join(", ")
      : (w || []).map((k) => WHO_NAME[k]).join(" & ");
  const MONTHS = [
    "ENE",
    "FEB",
    "MAR",
    "ABR",
    "MAY",
    "JUN",
    "JUL",
    "AGO",
    "SEP",
    "OCT",
    "NOV",
    "DIC",
  ];
  function fmtDate(iso) {
    const d = new Date(iso || Date.now());
    return (
      String(d.getDate()).padStart(2, "0") +
      " " +
      MONTHS[d.getMonth()] +
      " " +
      d.getFullYear()
    );
  }
  function clean(str, n) {
    return String(str || "")
      .toUpperCase()
      .replace(/[^A-Z0-9ÁÉÍÓÚÑÜ ._\-]/g, "")
      .slice(0, n);
  }
  function sceneIndex(card) {
    return FS.scenes.findIndex((s) => s.id === card.sceneId);
  }
  const T = (g, s, x, y, c, o) =>
    drawText(g, s, x, y, c, Object.assign({ spacing: 1 }, o || {}));

  /* ---------- bordes con esquinas biseladas ---------- */
  function bev(g, x, y, w, h, c, r) {
    g.r(x + r, y, w - 2 * r, h, c);
    g.r(x, y + r, w, h - 2 * r, c);
    for (let i = 1; i < r; i++) {
      g.r(x + r - i, y + i, i, h - 2 * i, c);
      g.r(x + w - r, y + i, i, h - 2 * i, c);
    }
  }
  function frame(g, rar, t, tilt) {
    bev(g, 0, 0, CW, CH, "#07040a", 4);
    let edge = V.gold;
    if (rar === "shiny") edge = V.goldHi;
    if (rar === "holo")
      edge = PASTEL[((Math.floor((tilt + 0.5) * 6 + t * 0.5) % 6) + 6) % 6];
    if (rar === "animated") edge = PASTEL[Math.floor(t * 3) % 6];
    bev(g, 1, 1, CW - 2, CH - 2, edge, 4);
    bev(g, 2, 2, CW - 4, CH - 4, V.goldDk, 3);
    bev(g, 3, 3, CW - 6, CH - 6, V.bg, 3);
  }
  // fondo negro ciruela con un rombo art déco apenas visible
  function paperTexture(g, x, y, w, h, seed) {
    g.r(x, y, w, h, V.bg);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        if ((i + j) % 12 === 0 || (i - j + 120) % 12 === 0) g.p(x + i, y + j, V.bg2);
        const n = cellRand(i, j, seed);
        if (n > 0.985) g.p(x + i, y + j, V.bg3);
      }
  }
  // palos de la baraja: se encienden tantos como la rareza
  const SUITS = [
    { c: V.cream, rows: ["..#..", ".###.", "#####", "#####", "..#..", ".###."] },
    { c: V.red, rows: [".#.#.", "#####", "#####", ".###.", "..#..", "....."] },
    { c: V.red, rows: ["..#..", ".###.", "#####", ".###.", "..#..", "....."] },
    { c: V.cream, rows: [".###.", ".###.", "..#..", "#####", "#####", "..#.."] },
  ];
  function dots(g, filled, total, x, y, col, off) {
    for (let i = 0; i < total; i++) {
      const s = SUITS[i % 4];
      g.spr(s.rows, x + i * 8, y, { "#": i < filled ? s.c : V.bg3 });
    }
  }
  // luces de marquesina: bombillas de 2x2 con brillo
  function bulbs(g, pts, lit0) {
    pts.forEach((p, i) => {
      const on = (i + lit0) % 2 === 0;
      g.r(p[0], p[1], 2, 2, on ? V.goldHi : V.goldDk);
      if (on) g.p(p[0], p[1], "#ffffff");
    });
  }
  function rowPts(x0, x1, y, step) {
    const a = [];
    for (let x = x0; x <= x1; x += step) a.push([x, y]);
    return a;
  }
  function colPts(x, y0, y1, step) {
    const a = [];
    for (let y = y0; y <= y1; y += step) a.push([x, y]);
    return a;
  }

  /* ---------- Revelado de película para el arte (apagado, frío, con viñeta) ---------- */
  const gradeCv = mk(AW, AH);
  function grade(art, animated, t) {
    const x = gradeCv.getContext("2d");
    x.drawImage(art, 0, 0);
    const img = x.getImageData(0, 0, AW, AH),
      d = img.data;
    for (let j = 0; j < AH; j++)
      for (let i = 0; i < AW; i++) {
        const k = (j * AW + i) * 4;
        const lum = 0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2];
        const dx = (i - AW / 2) / (AW / 2),
          dy = (j - AH / 2) / (AH / 2),
          v = 1 - 0.16 * Math.max(0, dx * dx + dy * dy - 0.35);
        d[k] = (d[k] * 0.8 + lum * 0.2) * v * 0.99;
        d[k + 1] = (d[k + 1] * 0.8 + lum * 0.2) * v;
        d[k + 2] = (d[k + 2] * 0.8 + lum * 0.2) * v * 1.03 + 3;
      }
    x.putImageData(img, 0, 0);
    return gradeCv;
  }

  // línea punteada de ticket con muescas semicirculares en los bordes
  function perforation(g, y, notchesOnly) {
    if (!notchesOnly) for (let x = 9; x < CW - 9; x += 4) g.r(x, y, 2, 1, V.goldDk);
    const c = g.ctx;
    for (let dy = -3; dy <= 3; dy++) {
      const w = Math.round(Math.sqrt(9 - dy * dy)) + 1;
      c.clearRect(0, y + dy, w, 1);
      c.clearRect(CW - w, y + dy, w, 1);
    }
  }
  /* ===== FRENTE ===== */
  function diamond(g, cx, cy, c) {
    g.r(cx, cy - 2, 1, 1, c);
    g.r(cx - 1, cy - 1, 3, 1, c);
    g.r(cx - 2, cy, 5, 1, c);
    g.r(cx - 1, cy + 1, 3, 1, c);
    g.r(cx, cy + 2, 1, 1, c);
  }
  function drawFront(g, card, t, art, tilt) {
    const rar = card.rarity,
      sc = FS.scenes[sceneIndex(card)] || FS.scenes[0],
      chase = rar === "animated" ? Math.floor(t * 3) : 0;
    frame(g, rar, t, tilt);
    paperTexture(g, 4, 4, CW - 8, CH - 8, 7);
    // cabecera
    T(g, "TICKET A LA CIMA", 9, 8, V.gold, { spacing: 1 });
    T(g, "N°" + String(sc.num || sceneIndex(card) + 1).padStart(2, "0"), CW - 9, 8, V.red, {
      align: "right",
      spacing: 2,
    });
    g.r(9, 15, CW / 2 - 15, 1, V.goldDk);
    g.r(CW / 2 + 6, 15, CW / 2 - 15, 1, V.goldDk);
    diamond(g, CW / 2, 15, V.gold);
    T(g, "TOP OF THE HILLS · LAS VEGAS", 9, 18, V.dim);
    // arte como fotograma, con luces de marquesina a los lados
    g.r(AX - 1, AY - 1, AW + 2, AH + 2, V.gold);
    g.ctx.drawImage(grade(art, card.rarity === "animated", t), AX, AY);
    bulbs(g, colPts(5, AY, AY + AH - 3, 6), chase);
    bulbs(g, colPts(CW - 6, AY, AY + AH - 3, 6), chase + 1);
    g.ctx.save();
    g.ctx.globalAlpha = 0.62;
    g.r(AX, AY + AH - 12, AW, 12, "#12161c");
    g.ctx.restore();
    T(g, sc.sub, CW / 2, AY + AH - 8, V.goldHi, { align: "center" });
    // rareza como sello en la esquina del fotograma
    const lab = RARITIES[rar].label,
      lw = textWidth(lab, 1, 1) + 6;
    g.ctx.save();
    g.ctx.globalAlpha = 0.7;
    g.r(AX + 3, AY + 3, lw, 9, "#12161c");
    g.ctx.restore();
    T(g, lab, AX + 6, AY + 5, "#ffffff");
    // ficha
    const y0 = 152;
    diamond(g, 11, y0 + 2, V.red);
    T(g, sc.title, 17, y0, V.goldHi);
    g.r(9, y0 + 8, CW - 18, 1, V.goldDp);
    T(g, "VIAJEROS", 9, y0 + 11, V.dim);
    T(g, whoNames(sc.who), 9, y0 + 20, V.cream);
    if (sc.guest && sc.guest.length) {
      const gl = sc.guest.length > 1 ? "INVITADOS" : "INVITADO";
      T(g, gl, 9, y0 + 30, V.dim);
      T(g, whoNames(sc.guest), 9 + (gl.length + 1) * 5, y0 + 30, V.cream);
    }
    g.r(9, y0 + 38, CW - 18, 1, V.goldDp);
    const stats = [
      ["CAOS", card.stats.chaos, V.red],
      ["FUEGO INTERNO", card.stats.spirit, V.orange],
      ["LOCURA", card.stats.calm, V.violet],
    ];
    stats.forEach((s, i) => {
      const y = y0 + 42 + i * 7;
      T(g, s[0], 9, y, V.cream);
      g.r(77, y, 36, 5, V.goldDk);
      g.r(78, y + 1, 34, 3, V.bg3);
      g.r(78, y + 1, Math.round((34 * s[1]) / 99), 3, s[2]);
      T(g, String(s[1]).padStart(2, "0"), CW - 9, y, V.gold, { align: "right" });
    });
    perforation(g, y0 + 65);
    dots(g, RARITIES[rar].stars, 4, 9, y0 + 69);
    T(g, card.serial, CW - 9, y0 + 68, V.dim, { align: "right" });
    {
      const u = "@" + clean(card.username, 30);
      T(g, u, 9, y0 + 77, V.cyan, { spacing: u.length > 29 ? 0 : 1 });
    }
  }

  /* ===== REVERSO ===== */
  // sello tipo ficha de casino: aro de segmentos rojo/crema, aro dorado,
  // montaña dorada con nieve DETRÁS de la cinta dorada "EN LA CIMA"
  function stamp(g, cx, cy) {
    const RR = 25;
    for (let dy = -RR; dy <= RR; dy++)
      for (let dx = -RR; dx <= RR; dx++) {
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > RR + 0.3) continue;
        let col;
        if (d > 21.2) {
          const a = Math.atan2(dy, dx),
            seg = Math.floor(((a + Math.PI) / (2 * Math.PI)) * 16);
          col = seg % 2 ? V.cream : V.red;
        } else if (d > 19.6) col = V.gold;
        else col = V.wine;
        g.p(cx + dx, cy + dy, col);
      }
    // estrellitas de fondo
    [[-11, -12], [-4, -15], [10, -11], [13, -6], [-14, -6]].forEach((p) => g.p(cx + p[0], cy + p[1], V.cream));
    // montaña
    const top = cy - 15;
    for (let d = 0; d <= 14; d++) {
      const hw = Math.round(d * 1.05);
      for (let dx = -hw; dx <= hw; dx++) {
        const edge = Math.abs(dx) >= hw - 1 || d === 0;
        const snowEdge = 6 + Math.abs(((dx + 30) % 6) - 3);
        let col = dx > 0 ? V.goldDk : V.gold;
        if (!edge && d >= 3 && d <= snowEdge && Math.abs(dx) <= hw - 2) col = dx > 0 ? "#cdbf9c" : V.cream;
        g.r(cx + dx, top + d, 1, 1, col);
      }
    }
    // cinta dorada
    g.r(cx - 23, cy - 3, 46, 11, V.gold);
    g.r(cx - 23, cy - 3, 46, 1, V.goldHi);
    g.r(cx - 23, cy + 7, 46, 1, V.goldDk);
    g.r(cx - 23, cy - 3, 1, 11, V.goldDk);
    g.r(cx + 22, cy - 3, 1, 11, V.goldDk);
    T(g, "EN LA CIMA", cx, cy, V.wine, { align: "center", spacing: 1 });
    // estrellas debajo
    star(g, cx - 8, cy + 14, V.gold);
    star(g, cx, cy + 14, V.goldHi, true);
    star(g, cx + 8, cy + 14, V.gold);
  }
  function barcode(g, x, y, w, h, seedStr, c) {
    const r = rng(hash32(seedStr));
    let cx = x;
    while (cx < x + w) {
      const bw = 1 + Math.floor(r() * 2),
        gap = 1 + Math.floor(r() * 2);
      if (cx + bw > x + w) break;
      g.r(cx, y, bw, h, c);
      cx += bw + gap;
    }
  }
  // Logo Free Spirits Center: dos "S" entrelazadas
  const S_LOGO = [
    ".....#.....",
    "....#o#....",
    "....#o#....",
    "...#ooo#...",
    "..#ooooo#..",
    ".##o#o#o##.",
    ".#########.",
    "###########",
  ];
  // Logo de Top of the Hills en una sola tinta: gráfico subiendo y, pegada, una montaña con nieve
  function logo(g, x, y, c) {
    // gráfico subiendo con punta de flecha (11 x 10)
    const pts = [[0, 9], [3, 5], [5, 7], [8, 3]];
    for (let i = 0; i < pts.length - 1; i++) {
      g.l(x + pts[i][0], y + pts[i][1], x + pts[i + 1][0], y + pts[i + 1][1], c, 1);
      g.l(x + pts[i][0] + 1, y + pts[i][1], x + pts[i + 1][0] + 1, y + pts[i + 1][1], c, 1);
    }
    for (let r = 0; r < 5; r++) g.r(x + 6 + r, y + r, 5 - r, 1, c); // punta de flecha
    // montaña con nieve (11 x 8), apoyada en la misma base
    g.spr(S_LOGO, x + 12, y + 2, { "#": c, o: P.paper });
  }
  const US_DATE = (iso) => {
    const d = new Date(iso || Date.now());
    return (
      String(d.getDate()).padStart(2, "0") +
      "/" +
      String(d.getMonth() + 1).padStart(2, "0") +
      "/" +
      d.getFullYear()
    );
  };
  function drawBack(g, card, t, tilt) {
    const rar = card.rarity,
      ML = 9,
      MR = CW - 9,
      W = MR - ML,
      chase = rar === "animated" ? Math.floor(t * 3) : 0;
    frame(g, rar, t, tilt);
    paperTexture(g, 4, 4, CW - 8, CH - 8, 13);
    // marquesina alrededor del reverso
    bulbs(g, rowPts(9, CW - 11, 5, 6), chase);
    bulbs(g, rowPts(9, CW - 11, CH - 8, 6), chase + 1);
    bulbs(g, colPts(5, 11, CH - 15, 6), chase + 1);
    bulbs(g, colPts(CW - 6, 11, CH - 15, 6), chase);
    // cabecera: logo + nombre / fecha
    logo(g, ML, 10, V.gold);
    T(g, "TOP OF THE", 35, 11, V.gold, { spacing: 1 });
    T(g, "HILLS", 35, 18, V.gold, { spacing: 1 });
    T(g, "FECHA", MR, 10, V.dim, { align: "right" });
    T(g, US_DATE(card.date).replace(/\/\d\d(\d\d)$/, "/$1"), MR, 17, V.cream, { align: "right" });
    // título tipo letrero de neón (sombra roja + dorado)
    [["LLEGASTE A", 35], ["LA CIMA", 47]].forEach((l) => {
      T(g, l[0], ML + 1, l[1] + 1, V.redDp, { scale: 2, spacing: 1 });
      T(g, l[0], ML, l[1], V.goldHi, { scale: 2, spacing: 1 });
    });
    // tabla: tus datos
    const box = (x, y, w, h) => {
      g.r(x, y, w, 1, V.goldDk);
      g.r(x, y + h - 1, w, 1, V.goldDk);
      g.r(x, y, 1, h, V.goldDk);
      g.r(x + w - 1, y, 1, h, V.goldDk);
    };
    const head = (x, y, w, txt) => {
      g.r(x, y, w, 9, V.gold);
      g.r(x, y, w, 1, V.goldHi);
      T(g, txt, x + 3, y + 2, V.wine);
    };
    let y = 63;
    head(ML, y, W, "TU PASE");
    y += 9;
    const rows = [
      ["USUARIO", "@" + clean(card.username, 30)],
      ["NOMBRE", clean(card.name, 21)],
      [
        "TIPO",
        rar === "normal"
          ? "NORMAL"
          : RARITIES[rar].label +
            " · " +
            { shiny: "ESPECIAL", holo: "RARO", animated: "SÚPER RARO" }[rar],
      ],
      ["ESTADO", "EN LA CIMA"],
    ];
    const LW = 31,
      RH = 11;
    const MAXC = 20,
      uLines =
        rows[0][1].length > MAXC
          ? [rows[0][1].slice(0, MAXC), rows[0][1].slice(MAXC)]
          : [rows[0][1]],
      extra = uLines.length > 1 ? 7 : 0;
    let ry = y;
    rows.forEach((r, k) => {
      const h = RH + (k === 0 ? extra : 0);
      g.r(ML, ry, W, h + 1, k % 2 ? V.bg : V.bg2);
      box(ML, ry, W, h + 1);
      g.r(ML + LW, ry, 1, h + 1, V.goldDk);
      T(g, r[0], ML + 3, ry + 3, V.dim);
      const vc = k === 0 ? V.cyan : k === 3 ? V.goldHi : V.cream;
      if (k === 0) uLines.forEach((ln, i) => T(g, ln, ML + LW + 4, ry + 3 + i * 7, vc));
      else T(g, r[1], ML + LW + 4, ry + 3, vc);
      ry += h;
    });
    y = ry + 5;
    // caja: sello + reglas
    const SW = 54;
    g.r(ML, y, SW, 9, V.red);
    g.r(ML, y, SW, 1, "#ff7a90");
    T(g, "ADMIT ONE", ML + 3, y + 2, V.cream);
    g.r(ML + SW, y, W - SW, 9, V.goldDp);
    box(ML + SW, y, W - SW, 9);
    T(g, "REGLAS", ML + SW + 3, y + 2, V.goldHi);
    const by = y + 9,
      bh = 62 - extra;
    box(ML, by, SW, bh);
    box(ML + SW, by, W - SW, bh);
    stamp(g, ML + SW / 2, by + Math.round(bh / 2));
    ["1. SUBE.", "", "2. COMPARTE", "", "3. COLECCIONA", ""].forEach((ln, k) =>
      T(g, ln, ML + SW + 4, by + 5 + k * 7, V.cream),
    );
    // pie: colección + código
    const fy = by + bh + 6;
    T(g, "COLECCIÓN", ML, fy, V.dim);
    const sc = FS.scenes[sceneIndex(card)] || FS.scenes[0],
      idx = sc.num || sceneIndex(card) + 1,
      tot = FS.total || FS.scenes.length;
    T(g, String(idx) + " DE " + tot, ML, fy + 7, V.gold, { scale: 2 });
    barcode(g, 70, fy, MR - 70, 12, card.serial + card.username, V.cream);
    T(g, card.serial, MR, fy + 15, V.dim, { align: "right" });
    dots(g, RARITIES[rar].stars, 4, ML, fy + 19);
    perforation(g, 210, true);
    T(g, "POR @PANCHAGATOFLOREADO", CW / 2, fy + 27, V.dim, { align: "center" });
  }

  /* ===== Efectos de rareza (suaves, sobre papel claro) ===== */
  const fx = { cv: null, ctx: null, data: null };
  function layer() {
    if (!fx.cv) {
      fx.cv = mk(CW, CH);
      fx.ctx = fx.cv.getContext("2d");
      fx.data = fx.ctx.createImageData(CW, CH);
    }
    return fx;
  }
  const IRI = ["#ffc9e8", "#d2c4ff", "#bfe3ff", "#c4ffe9", "#fff1c2", "#ffd0cf"].map((h) => hex(h));
  function iri(k) {
    const n = IRI.length,
      m = ((k % n) + n) % n,
      a = IRI[Math.floor(m)],
      b = IRI[(Math.floor(m) + 1) % n],
      f = m - Math.floor(m);
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }
  function applyFoil(ctx, rar, t, tilt) {
    const L = layer(),
      d = L.data.data,
      holo = rar === "holo",
      phase = t * (rar === "animated" ? 0.8 : holo ? 0.3 : 0.2) + tilt * 3,
      bc = ((((t * 0.45 + tilt * 0.8) % 1.8) + 1.8) % 1.8 - 0.4) * (CW + CH * 0.6),
      BW = 34;
    for (let y = 0; y < CH; y++)
      for (let x = 0; x < CW; x++) {
        const i = (y * CW + x) * 4;
        let rgb, a;
        if (holo) {
          rgb = iri((x * 0.7 + y * 1.1) / 38 + phase);
          a = (x + y) & 1 ? 85 : 52;
          const dist = x + y * 0.6 - bc;
          if (Math.abs(dist) < BW) {
            const f = 1 - Math.abs(dist) / BW;
            rgb = iri((dist + BW) / 26 + phase * 0.6);
            a = Math.max(a, Math.round(60 + f * f * 120));
          }
        } else {
          const k = (x * 0.8 + y * 1.3) / 22 + phase,
            idx = ((Math.floor(k) % 6) + 6) % 6;
          rgb = hex(PASTEL[idx]);
          a = (x + y) & 1 ? 120 : 70;
        }
        d[i] = rgb[0];
        d[i + 1] = rgb[1];
        d[i + 2] = rgb[2];
        d[i + 3] = a;
      }
    L.ctx.putImageData(L.data, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = holo ? 0.9 : 0.6;
    ctx.drawImage(L.cv, 0, 0);
    ctx.restore();
  }
  function star(g, cx, cy, c, big) {
    g.p(cx, cy, c);
    g.p(cx - 1, cy, c);
    g.p(cx + 1, cy, c);
    g.p(cx, cy - 1, c);
    g.p(cx, cy + 1, c);
    if (big) {
      g.p(cx - 2, cy, c);
      g.p(cx + 2, cy, c);
      g.p(cx, cy - 2, c);
      g.p(cx, cy + 2, c);
    }
  }
  function applyGleam(ctx, rar, t, tilt, card) {
    const pos = ((((t * 0.3 + tilt) % 1.7) + 1.7) % 1.7) - 0.35,
      c = pos * (CW + CH),
      g = Pen(ctx);
    ctx.save();
    for (let y = 0; y < CH; y++) {
      const x0 = Math.round(c - y);
      for (let k = -5; k <= 5; k++) {
        const x = x0 + k;
        if (x < 0 || x >= CW) continue;
        const a = Math.abs(k) <= 2 ? 0.4 : (x + y) & 1 ? 0.2 : 0;
        if (a) {
          ctx.globalAlpha = a;
          ctx.fillStyle = rar === "shiny" ? "#fff3c4" : "#ffffff";
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    ctx.restore();
    const r = rng(hash32(card.serial)),
      n = rar === "shiny" ? 34 : rar === "holo" ? 14 : 6;
    if (rar === "shiny") {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 0.14 + 0.06 * Math.sin(t * 2.4);
      ctx.fillStyle = "#ffcf5a";
      ctx.fillRect(0, 0, CW, CH);
      ctx.restore();
      for (let i = 0; i < 70; i++) {
        const x = 4 + Math.floor(r() * (CW - 8)),
          y = 6 + Math.floor(r() * (CH - 12)),
          ph = (Math.sin(t * 5 + i * 2.3) + 1) / 2;
        if (ph > 0.6) g.p(x, y, ph > 0.9 ? "#ffffff" : "#ffe27a");
      }
    }
    for (let i = 0; i < n; i++) {
      const x = 10 + Math.floor(r() * (CW - 20)),
        y = 12 + Math.floor(r() * (CH - 24)),
        ph = (Math.sin(t * 3 + i * 1.7) + 1) / 2;
      if (ph > (rar === "shiny" ? 0.35 : 0.55)) {
        star(g, x, y, rar === "shiny" ? "#ffd24a" : "#bfe3ff", ph > (rar === "shiny" ? 0.7 : 0.85));
        g.p(x, y, "#ffffff");
      }
    }
  }
  function applyScan(ctx, t) {
    // línea de monitor clínico que recorre la carta
    const y = Math.floor(((t * 0.22) % 1) * CH);
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(4, y, CW - 8, 1);
    ctx.globalAlpha = 0.18;
    ctx.fillRect(4, y + 1, CW - 8, 2);
    ctx.restore();
  }

  /* ===== Ensamblado ===== */
  const cardCanvas = mk(CW, CH);
  function renderLogical(card, side, t, tilt) {
    t = t || 0;
    tilt = tilt || 0;
    const ctx = cardCanvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, CW, CH);
    const g = Pen(ctx),
      sc = FS.scenes[sceneIndex(card)] || FS.scenes[0],
      animated = card.rarity === "animated";
    if (side === "back") drawBack(g, card, t, tilt);
    else drawFront(g, card, t, FS.renderArt(sc, t, animated), tilt);
    if (card.rarity === "holo" || card.rarity === "animated")
      applyFoil(ctx, card.rarity, t, tilt);
    if (card.rarity !== "normal") applyGleam(ctx, card.rarity, t, tilt, card);
    if (animated) applyScan(ctx, t);
    return cardCanvas;
  }

  FS.card = {
    RARITIES,
    RAINBOW: PASTEL,
    WHO_NAME,
    P,
    renderLogical,
    sceneIndex,
    clean,
    fmtDate,
  };
})();
/* ---------------- API pública: FSCards ---------------- */
(function (global) {
  "use strict";
  const { CW, CH, mk, Pen, hash32, rng, clamp, drawText, C } = __FSE;
  const { RARITIES, RAINBOW, renderLogical, clean } = __FSE.card;
  const SCENES = __FSE.scenes;
  const STORE = "fs-evento-cartas"; // colección propia del evento (no se mezcla con las cartas normales)

  /* ===== Sorteo (el "algoritmo") =====
     roll({ username, name, seed?, scene?, rarity?, luck?, pity?, owned? })
       luck  0..1  → sube la probabilidad de rarezas altas (p. ej. ganar sin perder vidas)
       pity  n     → cartas seguidas sin sacar nada mejor que "normal" (a las 6 asegura shiny o más)
       owned [{sceneId}] → prefiere escenas que aún no tienes
       scene / rarity → fuerzan el resultado (p. ej. la carta de la terapia que acabas de ganar) */
  function roll(o) {
    o = o || {};
    const seed = hash32(
      String(
        o.seed != null
          ? o.seed
          : (o.username || "anon") + "|" + Date.now() + "|" + Math.random(),
      ),
    );
    const r = rng(seed);
    const luck = clamp(o.luck || 0, 0, 1);
    // rareza
    let rarity = o.rarity;
    if (!rarity || !RARITIES[rarity]) {
      const w = {
        normal: 60 * (1 - 0.5 * luck),
        shiny: 25 * (1 + luck),
        holo: 11 * (1 + 2 * luck),
        animated: 4 * (1 + 4 * luck),
      };
      if ((o.pity || 0) >= 6) w.normal = 0;
      const tot = w.normal + w.shiny + w.holo + w.animated;
      let x = r() * tot;
      rarity = "animated";
      for (const k of ["normal", "shiny", "holo", "animated"]) {
        if ((x -= w[k]) < 0) {
          rarity = k;
          break;
        }
      }
    }
    // escena
    let sceneId = o.scene;
    if (!sceneId || !SCENES.some((s) => s.id === sceneId)) {
      const have = {};
      (o.owned || []).forEach((c) => {
        have[c.sceneId] = (have[c.sceneId] || 0) + 1;
      });
      const ws = SCENES.map((s) => 1 / (1 + 2 * (have[s.id] || 0)));
      let x = r() * ws.reduce((a, b) => a + b, 0),
        i = 0;
      for (; i < ws.length - 1; i++) {
        if ((x -= ws[i]) < 0) break;
      }
      sceneId = SCENES[i].id;
    }
    const b = RARITIES[rarity].bonus;
    const st = () => clamp(Math.round(38 + r() * 42 + b + luck * 8), 1, 99);
    const code = (seed >>> 0)
      .toString(36)
      .toUpperCase()
      .padStart(6, "0")
      .slice(-6);
    return {
      v: 1,
      sceneId,
      rarity,
      seed,
      username: clean(o.username || "ANON", 30),
      name: clean(o.name || o.username || "ESPÍRITU", 22),
      date: new Date().toISOString(),
      serial: "FS-" + code,
      stats: { spirit: st(), calm: st(), chaos: st() },
    };
  }

  /* ===== Dibujar ===== */
  // Dibuja la carta en un canvas existente (escala entera, sin suavizado)
  function render(canvas, card, o) {
    o = o || {};
    const sc = o.scale || 4;
    const src = renderLogical(card, o.side || "front", o.t || 0, o.tilt || 0);
    canvas.width = CW * sc;
    canvas.height = CH * sc;
    const x = canvas.getContext("2d");
    x.imageSmoothingEnabled = false;
    x.clearRect(0, 0, canvas.width, canvas.height);
    x.drawImage(src, 0, 0, CW * sc, CH * sc);
    return canvas;
  }

  // Instante con brillo visible para las imágenes fijas (en t=0 el destello
  // queda fuera de la carta y las rarezas se verían como una normal)
  const STILL_T = 2.5;
  function stillT(card, o) {
    if (o && o.t != null) return o.t;
    return card.rarity === "normal" ? 0 : STILL_T;
  }

  /* ----- Imagen para historias de Instagram: 1080 x 1920 con fondo decorado ----- */
  const SW = 180,
    SH = 320,
    SS = 6;
  let baseCache = { key: null, cv: null };
  // Todo menos la carta (se dibuja una vez; la carta cambia en cada cuadro del video)
  function storyBase(card, SS) {
    SS = SS || 6;
    const key = card.serial + "@" + SS;
    if (baseCache.key === key && baseCache.cv) return baseCache.cv;
    const c = mk(SW * SS, SH * SS),
      x = c.getContext("2d");
    x.imageSmoothingEnabled = false;
    const g = Pen(x);
    x.scale(SS, SS);
    const rar = RARITIES[card.rarity];
    g.vgrad(0, 0, SW, SH, ["#d9dfd9", "#c5cec8", "#b8c2cf"], 12);
    for (let y = 4; y < SH; y += 12)
      for (let xx = ((y / 12) % 2) * 6 + 4; xx < SW; xx += 12) {
        g.p(xx, y, "#b3beb7");
        g.p(xx - 1, y, "#b3beb7");
        g.p(xx + 1, y, "#b3beb7");
        g.p(xx, y - 1, "#b3beb7");
        g.p(xx, y + 1, "#b3beb7");
      }
    const r = rng(hash32(card.serial));
    for (let i = 0; i < 22; i++) {
      const sx = Math.floor(r() * SW),
        sy = Math.floor(r() * SH);
      const col = card.rarity === "normal" ? "#ffffff" : RAINBOW[i % 6];
      g.p(sx, sy, col);
      if (i % 3 === 0) {
        g.p(sx - 1, sy, col);
        g.p(sx + 1, sy, col);
        g.p(sx, sy - 1, col);
        g.p(sx, sy + 1, col);
      }
    }
    drawText(g, "FREE SPIRITS", SW / 2, 18, "#2a2f3a", {
      align: "center",
      scale: 2,
      spacing: 2,
    });
    drawText(g, "WELLNESS CENTER · ESPÍRITU LIBRE", SW / 2, 31, "#5f7a69", {
      align: "center",
    });
    drawText(g, rar.label + " · " + card.serial, SW / 2, 288, "#2a2f3a", {
      align: "center",
    });
    drawText(g, "@" + clean(card.username, 30), SW / 2, 298, "#c8372d", {
      align: "center",
    });
    drawText(g, "CREADO POR @PANCHAGATOFLOREADO", SW / 2, 311, "#5f7a69", {
      align: "center",
    });
    baseCache = { key, cv: c };
    return c;
  }
  // Pinta un cuadro de la historia (fondo + sombra + carta) en el contexto dado
  function storyDraw(x, card, o, SS) {
    SS = SS || 6;
    x.imageSmoothingEnabled = false;
    x.globalAlpha = 1;
    x.drawImage(storyBase(card, SS), 0, 0);
    x.globalAlpha = 0.18;
    x.fillStyle = "#1c2a3a";
    x.fillRect(26 * SS, 46 * SS, CW * SS, CH * SS);
    x.globalAlpha = 1;
    x.drawImage(
      renderLogical(card, o.side || "front", o.t || 0, o.tilt || 0),
      22 * SS,
      40 * SS,
      CW * SS,
      CH * SS,
    );
  }
  function storyCanvas(card, o) {
    o = o || {};
    const c = mk(SW * SS, SH * SS);
    storyDraw(c.getContext("2d"), card, {
      side: o.side,
      t: stillT(card, o),
      tilt: o.tilt,
    });
    return c;
  }

  // Solo la carta, sin fondo (para guardarla)
  function cleanCanvas(card, o) {
    const sc = o.scale || 8,
      c = mk(CW * sc, CH * sc),
      x = c.getContext("2d");
    x.imageSmoothingEnabled = false;
    if (o.bg) {
      x.fillStyle = o.bg;
      x.fillRect(0, 0, c.width, c.height);
    }
    x.drawImage(
      renderLogical(card, o.side || "front", stillT(card, o), o.tilt || 0),
      0,
      0,
      c.width,
      c.height,
    );
    return c;
  }

  // format: "png" (por defecto) o "jpeg". story:false = solo la carta.
  function toBlob(card, o) {
    o = o || {};
    const jpeg = o.format === "jpeg" || o.format === "jpg";
    const c =
      o.story === false
        ? cleanCanvas(card, { ...o, bg: jpeg ? "#d9dfd9" : null })
        : storyCanvas(card, o);
    return new Promise((res) =>
      c.toBlob(
        (b) => res(b),
        jpeg ? "image/jpeg" : "image/png",
        jpeg ? 0.94 : undefined,
      ),
    );
  }
  function extOf(blob) {
    const t = (blob && blob.type) || "";
    if (/jpeg/.test(t)) return "jpg";
    if (/gif/.test(t)) return "gif";
    if (/mp4/.test(t)) return "mp4";
    if (/webm/.test(t)) return "webm";
    return "png";
  }
  // Nombre del archivo: free-spirits-<serie>-frente|reverso.<ext>
  function fileName(card, o) {
    const side = (o && o.side) === "back" ? "reverso" : "frente";
    const ext = (o && o.blob && extOf(o.blob)) || (o && o.ext) || "png";
    return "free-spirits-" + card.serial.toLowerCase() + "-" + side + "." + ext;
  }
  function saveBlob(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 60000);
  }
  // Descarga el PNG (1080x1920 por defecto; { story:false } = solo la carta)
  async function download(card, o) {
    const b = await toBlob(card, o);
    saveBlob(b, fileName(card, { ...o, blob: b }));
    return b;
  }
  // Abre la hoja de compartir del celular (Instagram, WhatsApp...). Si no existe, descarga.
  async function share(card, o) {
    o = o || {};
    const blob = o.blob || (await toBlob(card, o));
    const name = fileName(card, { ...o, blob });
    const file = new File([blob], name, { type: blob.type });
    const data = {
      files: [file],
      title: "Mi carta Free Spirits",
      text: "¡Soy espíritu libre! " + card.serial,
    };
    if (navigator.canShare && navigator.canShare(data)) {
      try {
        await navigator.share(data);
        return "shared";
      } catch (e) {
        if (e && e.name === "AbortError") return "cancelled";
      }
    }
    saveBlob(blob, name);
    return "downloaded";
  }

  /* ----- GIF animado (para conservar los efectos de las cartas especiales) ----- */
  const tick = () => new Promise((r) => setTimeout(r, 0));

  // Paleta de 255 colores (+1 transparente) con "median cut" sobre un histograma
  function buildPalette(hist) {
    const bins = [];
    hist.forEach((v, k) =>
      bins.push({ k, n: v[0], r: v[1] / v[0], g: v[2] / v[0], b: v[3] / v[0] }),
    );
    let boxes = [bins];
    while (boxes.length < 255) {
      let bi = -1,
        best = 0,
        ch = "r";
      boxes.forEach((bx, i) => {
        if (bx.length < 2) return;
        ["r", "g", "b"].forEach((c) => {
          let lo = 255,
            hi = 0;
          bx.forEach((e) => {
            if (e[c] < lo) lo = e[c];
            if (e[c] > hi) hi = e[c];
          });
          if (hi - lo > best) {
            best = hi - lo;
            bi = i;
            ch = c;
          }
        });
      });
      if (bi < 0) break;
      const bx = boxes[bi].sort((a, b) => a[ch] - b[ch]);
      let tot = 0;
      bx.forEach((e) => (tot += e.n));
      let acc = 0,
        cut = 1;
      for (let i = 0; i < bx.length - 1; i++) {
        acc += bx[i].n;
        cut = i + 1;
        if (acc >= tot / 2) break;
      }
      boxes.splice(bi, 1, bx.slice(0, cut), bx.slice(cut));
    }
    const pal = new Uint8Array(256 * 3),
      lut = new Uint8Array(32768);
    boxes.forEach((bx, i) => {
      let n = 0,
        r = 0,
        g = 0,
        b = 0;
      bx.forEach((e) => {
        n += e.n;
        r += e.r * e.n;
        g += e.g * e.n;
        b += e.b * e.n;
        lut[e.k] = i;
      });
      pal[i * 3] = Math.round(r / n);
      pal[i * 3 + 1] = Math.round(g / n);
      pal[i * 3 + 2] = Math.round(b / n);
    });
    return { pal, lut };
  }

  // Compresión LZW del formato GIF
  function lzw(px) {
    const MIN = 8,
      CLEAR = 256,
      EOI = 257,
      out = [],
      dictCode = new Uint16Array(1 << 20),
      dictGen = new Uint32Array(1 << 20);
    let gen = 1,
      cur = 0,
      shift = 0,
      size = MIN + 1,
      next = EOI + 1;
    function emit(code) {
      cur |= code << shift;
      shift += size;
      while (shift >= 8) {
        out.push(cur & 255);
        cur >>>= 8;
        shift -= 8;
      }
    }
    emit(CLEAR);
    let ib = px[0];
    for (let i = 1; i < px.length; i++) {
      const k = px[i],
        key = (ib << 8) | k;
      if (dictGen[key] === gen) {
        ib = dictCode[key];
        continue;
      }
      emit(ib);
      if (next === 4096) {
        emit(CLEAR);
        gen++;
        size = MIN + 1;
        next = EOI + 1;
      } else {
        if (next >= 1 << size) size++;
        dictGen[key] = gen;
        dictCode[key] = next++;
      }
      ib = k;
    }
    emit(ib);
    emit(EOI);
    if (shift > 0) out.push(cur & 255);
    return out;
  }

  // Graba la carta moviéndose y la devuelve como Blob GIF (con esquinas transparentes)
  async function toGif(card, o) {
    o = o || {};
    const side = o.side || "front",
      sc = o.scale || 4,
      fps = o.fps || 10,
      n = Math.round(fps * (o.seconds || 3.5)),
      TR = 255;
    const frames = [],
      hist = new Map();
    for (let i = 0; i < n; i++) {
      const t = i / fps,
        tilt = Math.sin((i / n) * Math.PI * 2) * 0.2;
      const d = renderLogical(card, side, t, tilt)
        .getContext("2d")
        .getImageData(0, 0, CW, CH).data;
      frames.push(d);
      for (let p = 0; p < d.length; p += 4) {
        if (d[p + 3] < 128) continue;
        const k = ((d[p] >> 3) << 10) | ((d[p + 1] >> 3) << 5) | (d[p + 2] >> 3);
        let e = hist.get(k);
        if (!e) hist.set(k, (e = [0, 0, 0, 0]));
        e[0]++;
        e[1] += d[p];
        e[2] += d[p + 1];
        e[3] += d[p + 2];
      }
      if (i % 2) {
        if (o.onProgress) o.onProgress((i / n) * 0.4);
        await tick();
      }
    }
    const { pal, lut } = buildPalette(hist);
    const w = CW * sc,
      h = CH * sc,
      parts = [];
    const u16 = (v) => [v & 255, (v >> 8) & 255];
    const head = [71, 73, 70, 56, 57, 97, ...u16(w), ...u16(h), 0xf7, 0, 0];
    parts.push(new Uint8Array(head), pal);
    parts.push(
      new Uint8Array([
        0x21, 0xff, 0x0b, 78, 69, 84, 83, 67, 65, 80, 69, 50, 46, 48, 3, 1, 0,
        0, 0,
      ]),
    );
    const delay = Math.round(100 / fps),
      row = new Uint8Array(w),
      idx = new Uint8Array(w * h),
      logical = new Uint8Array(CW * CH);
    for (let i = 0; i < n; i++) {
      const d = frames[i];
      for (let p = 0, q = 0; p < d.length; p += 4, q++)
        logical[q] =
          d[p + 3] < 128
            ? TR
            : lut[((d[p] >> 3) << 10) | ((d[p + 1] >> 3) << 5) | (d[p + 2] >> 3)];
      for (let y = 0; y < CH; y++) {
        for (let x = 0; x < w; x++) row[x] = logical[y * CW + ((x / sc) | 0)];
        for (let k = 0; k < sc; k++) idx.set(row, (y * sc + k) * w);
      }
      parts.push(
        new Uint8Array([
          0x21, 0xf9, 4, (2 << 2) | 1, ...u16(delay), TR, 0,
          0x2c, 0, 0, 0, 0, ...u16(w), ...u16(h), 0, 8,
        ]),
      );
      const data = lzw(idx),
        blk = [];
      for (let p = 0; p < data.length; p += 255) {
        const part = data.slice(p, p + 255);
        blk.push(part.length, ...part);
      }
      blk.push(0);
      parts.push(new Uint8Array(blk));
      if (o.onProgress) o.onProgress(0.4 + ((i + 1) / n) * 0.6);
      await tick();
    }
    parts.push(new Uint8Array([0x3b]));
    return new Blob(parts, { type: "image/gif" });
  }

  /* ----- Video para historias (mp4 o webm según el navegador) ----- */
  function videoMime() {
    if (!global.MediaRecorder || !MediaRecorder.isTypeSupported) return "";
    return (
      [
        "video/mp4;codecs=avc1.42E01E",
        "video/mp4",
        "video/webm;codecs=vp9",
        "video/webm;codecs=vp8",
        "video/webm",
      ].find((m) => MediaRecorder.isTypeSupported(m)) || ""
    );
  }
  // Plan B: graba en tiempo real (tarda lo mismo que dura el video)
  function recordVideoLive(card, o) {
    o = o || {};
    return new Promise((resolve, reject) => {
      const mime = videoMime();
      if (!mime || !HTMLCanvasElement.prototype.captureStream)
        return reject(new Error("Este navegador no puede grabar video"));
      const c = mk(SW * SS, SH * SS),
        x = c.getContext("2d"),
        secs = o.seconds || 15; // una historia dura unos 15 s
      storyDraw(x, card, { side: o.side, t: 0, tilt: 0 });
      const rec = new MediaRecorder(c.captureStream(30), {
          mimeType: mime,
          videoBitsPerSecond: 4000000,
        }),
        chunks = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onerror = (e) => reject(e.error || new Error("Error de grabación"));
      rec.onstop = () =>
        resolve(new Blob(chunks, { type: mime.split(";")[0] }));
      rec.start(250);
      const t0 = performance.now();
      (function loop() {
        const t = (performance.now() - t0) / 1000;
        storyDraw(x, card, { side: o.side, t, tilt: Math.sin(t * 1.6) * 0.25 });
        if (o.onProgress) o.onProgress(Math.min(1, t / secs));
        if (t < secs) requestAnimationFrame(loop);
        else rec.stop();
      })();
    });
  }


  /* ----- Video rápido: se codifica sin esperar el tiempo real ----- */
  const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const u16b = (n) => [(n >> 8) & 255, n & 255];
  const str4 = (s) => [...s].map((c) => c.charCodeAt(0));
  function box(type, ...parts) {
    let len = 8;
    parts = parts.map((p) => (p instanceof Uint8Array ? p : new Uint8Array(p)));
    parts.forEach((p) => (len += p.length));
    const out = new Uint8Array(len);
    out.set([...u32(len), ...str4(type)], 0);
    let o = 8;
    parts.forEach((p) => {
      out.set(p, o);
      o += p.length;
    });
    return out;
  }
  // Empaqueta los cuadros H.264 en un archivo .mp4
  function muxMp4(samples, desc, W, H, fps) {
    const TS = fps * 100, // unidades por segundo
      DUR = 100; // duración de cada cuadro
    const n = samples.length,
      ms = Math.round((n / fps) * 1000);
    const matrix = [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0x40, 0, 0];
    const zero = (k) => new Array(k).fill(0);
    const ftyp = box("ftyp", str4("isom"), u32(512), str4("isom"), str4("iso2"), str4("avc1"), str4("mp41"));
    function moov(offset) {
      const mvhd = box("mvhd", u32(0), u32(0), u32(0), u32(1000), u32(ms), u32(0x10000), u16b(0x100), zero(10), matrix, zero(24), u32(2));
      const tkhd = box("tkhd", u32(3), u32(0), u32(0), u32(1), u32(0), u32(ms), zero(8), u16b(0), u16b(0), u16b(0), u16b(0), matrix, u32(W << 16), u32(H << 16));
      const mdhd = box("mdhd", u32(0), u32(0), u32(0), u32(TS), u32(n * DUR), u16b(0x55c4), u16b(0));
      const hdlr = box("hdlr", u32(0), u32(0), str4("vide"), zero(12), [86, 0]);
      const vmhd = box("vmhd", u32(1), zero(8));
      const dinf = box("dinf", box("dref", u32(0), u32(1), box("url ", u32(1))));
      const avc1 = box("avc1", zero(6), u16b(1), zero(16), u16b(W), u16b(H), u32(0x480000), u32(0x480000), u32(0), u16b(1), zero(32), u16b(0x18), u16b(0xffff), box("avcC", new Uint8Array(desc)));
      const stsd = box("stsd", u32(0), u32(1), avc1);
      const stts = box("stts", u32(0), u32(1), u32(n), u32(DUR));
      const keys = [];
      samples.forEach((s, i) => s.key && keys.push(...u32(i + 1)));
      const stss = box("stss", u32(0), u32(keys.length / 4), keys);
      const stsc = box("stsc", u32(0), u32(1), u32(1), u32(n), u32(1));
      const sizes = [];
      samples.forEach((s) => sizes.push(...u32(s.data.length)));
      const stsz = box("stsz", u32(0), u32(0), u32(n), sizes);
      const stco = box("stco", u32(0), u32(1), u32(offset));
      const stbl = box("stbl", stsd, stts, stss, stsc, stsz, stco);
      const minf = box("minf", vmhd, dinf, stbl);
      const mdia = box("mdia", mdhd, hdlr, minf);
      return box("moov", mvhd, box("trak", tkhd, mdia));
    }
    const moovLen = moov(0).length;
    const mdatLen = 8 + samples.reduce((a, s) => a + s.data.length, 0);
    const head = moov(ftyp.length + moovLen + 8);
    const mdat = new Uint8Array(mdatLen);
    mdat.set([...u32(mdatLen), ...str4("mdat")], 0);
    let o = 8;
    samples.forEach((s) => {
      mdat.set(s.data, o);
      o += s.data.length;
    });
    return new Blob([ftyp, head, mdat], { type: "video/mp4" });
  }

  async function recordVideoFast(card, o) {
    if (!global.VideoEncoder || !global.VideoFrame)
      throw new Error("Sin WebCodecs");
    const W = SW * 4,
      H = SH * 4, // 720 x 1280: el pixel art queda nítido al escalar x4
      fps = 24,
      secs = o.seconds || 15,
      n = Math.round(fps * secs);
    const cfg = {
      codec: "avc1.42001f",
      width: W,
      height: H,
      bitrate: 3000000,
      framerate: fps,
      avc: { format: "avc" },
    };
    const sup = await VideoEncoder.isConfigSupported(cfg);
    if (!sup || !sup.supported) throw new Error("Codec no disponible");
    const samples = [];
    let desc = null,
      failure = null;
    const enc = new VideoEncoder({
      output: (chunk, meta) => {
        if (meta && meta.decoderConfig && meta.decoderConfig.description && !desc)
          desc = new Uint8Array(meta.decoderConfig.description).slice();
        const data = new Uint8Array(chunk.byteLength);
        chunk.copyTo(data);
        samples.push({ data, key: chunk.type === "key" });
      },
      error: (e) => (failure = e),
    });
    enc.configure(cfg);
    const c = mk(W, H),
      x = c.getContext("2d");
    for (let i = 0; i < n; i++) {
      if (failure) throw failure;
      const t = i / fps;
      storyDraw(x, card, { side: o.side, t, tilt: Math.sin(t * 1.6) * 0.25 }, 4);
      const frame = new VideoFrame(c, {
        timestamp: Math.round((i * 1e6) / fps),
        duration: Math.round(1e6 / fps),
      });
      enc.encode(frame, { keyFrame: i % 48 === 0 });
      frame.close();
      while (enc.encodeQueueSize > 6) await tick();
      if (i % 6 === 5) {
        if (o.onProgress) o.onProgress(i / n);
        await tick();
      }
    }
    await enc.flush();
    enc.close();
    if (failure || !desc || samples.length < n / 2)
      throw failure || new Error("Video incompleto");
    return muxMp4(samples, desc, W, H, fps);
  }

  function videoSupported() {
    return !!(global.VideoEncoder && global.VideoFrame) || !!videoMime();
  }

  // Intenta el modo rápido; si el celular no puede, graba en tiempo real
  async function recordVideo(card, o) {
    o = o || {};
    try {
      return await recordVideoFast(card, o);
    } catch (e) {
      if (o.onProgress) o.onProgress(0);
      return recordVideoLive(card, o);
    }
  }

  /* ===== Colección guardada en el navegador ===== */
  function loadAll() {
    try {
      return JSON.parse(localStorage.getItem(STORE) || "[]");
    } catch (e) {
      return [];
    }
  }
  function save(card) {
    try {
      const all = loadAll();
      all.push(card);
      localStorage.setItem(STORE, JSON.stringify(all));
    } catch (e) {}
    return card;
  }
  function pity() {
    const all = loadAll();
    let n = 0;
    for (let i = all.length - 1; i >= 0 && all[i].rarity === "normal"; i--) n++;
    return n;
  }

  /* ===== Carta interactiva: inclinar con el mouse/dedo y girar con un toque ===== */
  function mount(el, card, o) {
    o = o || {};
    const sc = o.scale || 3;
    const canvas = document.createElement("canvas");
    canvas.style.cssText =
      "image-rendering:pixelated;touch-action:none;cursor:pointer;max-width:100%;height:auto;";
    canvas.width = CW * sc;
    canvas.height = CH * sc;
    el.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    let tilt = 0,
      side = o.side || "front",
      flip = 1,
      flipping = 0,
      dead = false;
    const t0 = performance.now();
    canvas.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      tilt = (e.clientX - r.left) / r.width - 0.5;
    });
    canvas.addEventListener("pointerleave", () => {
      tilt = 0;
    });
    canvas.addEventListener("click", () => {
      if (!flipping) flipping = 1;
    });
    (function loop() {
      if (dead) return;
      const t = (performance.now() - t0) / 1000;
      if (flipping) {
        flip -= 0.12 * flipping;
        if (flip <= 0.02) {
          flipping = -1;
          side = side === "front" ? "back" : "front";
          flip = 0.02;
        }
        if (flipping === -1 && flip >= 1) {
          flip = 1;
          flipping = 0;
        }
        if (flipping === -1) flip += 0.24;
      }
      const src = renderLogical(card, side, t, tilt);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const w = Math.max(2, Math.round(CW * sc * Math.abs(flip))),
        h = CH * sc;
      ctx.drawImage(
        src,
        Math.round((CW * sc - w) / 2),
        Math.round(-tilt * 0),
        w,
        h,
      );
      requestAnimationFrame(loop);
    })();
    return {
      canvas,
      destroy() {
        dead = true;
        canvas.remove();
      },
      get side() {
        return side;
      },
    };
  }

  global.CardsEvento = {
    SCENES,
    RARITIES,
    roll,
    render,
    storyCanvas,
    toBlob,
    download,
    share,
    toGif,
    recordVideo,
    videoMime,
    videoSupported,
    fileName,
    mount,
    save,
    loadAll,
    pity,
    VERSION: 1,
  };
  
  delete global.__FSE;
})(window);
