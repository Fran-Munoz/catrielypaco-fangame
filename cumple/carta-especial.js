/* Carta especial del evento "Cumple de Ca7riel" (formato Top of the Hills, en la paleta Kuromi).
   Siempre la misma carta, holográfica + shiny + animada, con confeti cayendo sobre la ventana del arte.
   La ventana del arte (120×120 px) está en blanco hasta que esté la ilustración oficial.
   API (la misma de antes, para que el juego y el álbum no cambien): hacer / render / mount / download / share. */
(function (global) {
  "use strict";
  var CW = 136, CH = 240, AX = 8, AY = 28, AW = 120, AH = 120;
  var V = {
    bg: "#3b3149", bg2: "#463b58", bg3: "#574b6c",
    hi: "#f1eaff", lav: "#d9cdf2", pur: "#9a7be0", purDk: "#7b5cb8", purDp: "#4a3a6a",
    pink: "#d9529c", pinkHi: "#f59ccb", pinkDp: "#7a2a58",
    gray: "#eceaf0", dim: "#a79bb8", ink: "#1d1726", wine: "#2b1f3d",
  };
  var FONT_SRC = {
    A: ".#./#.#/###/#.#/#.#", B: "##./#.#/##./#.#/##.", C: ".##/#../#../#../.##", D: "##./#.#/#.#/#.#/##.",
    E: "###/#../##./#../###", F: "###/#../##./#../#..", G: ".##/#../#.#/#.#/.##", H: "#.#/#.#/###/#.#/#.#",
    I: "###/.#./.#./.#./###", J: "..#/..#/..#/#.#/.#.", K: "#.#/#.#/##./#.#/#.#", L: "#../#../#../#../###",
    M: "#.#/###/###/#.#/#.#", N: "##./#.#/#.#/#.#/#.#", O: ".#./#.#/#.#/#.#/.#.", P: "##./#.#/##./#../#..",
    Q: ".#./#.#/#.#/##./.##", R: "##./#.#/##./#.#/#.#", S: ".##/#../.#./..#/##.", T: "###/.#./.#./.#./.#.",
    U: "#.#/#.#/#.#/#.#/###", V: "#.#/#.#/#.#/#.#/.#.", W: "#.#/#.#/###/###/#.#", X: "#.#/#.#/.#./#.#/#.#",
    Y: "#.#/#.#/.#./.#./.#.", Z: "###/..#/.#./#../###",
    0: "###/#.#/#.#/#.#/###", 1: ".#./##./.#./.#./###", 2: "##./..#/.#./#../###", 3: "##./..#/.#./..#/##.",
    4: "#.#/#.#/###/..#/..#", 5: "###/#../##./..#/##.", 6: ".##/#../###/#.#/###", 7: "###/..#/.#./.#./.#.",
    8: "###/#.#/###/#.#/###", 9: "###/#.#/###/..#/..#".replace("..#/..#", "..#/##."),
    ".": ".../.../.../.../.#.", ",": ".../.../.../.#./#..", "-": ".../.../###/.../...", "/": "..#/..#/.#./#../#..",
    "@": ".##/#.#/###/#../.##", ":": ".../.#./.../.#./...", "!": ".#./.#./.#./.../.#.", "·": ".../.../.#./.../...",
    "°": ".#./#.#/.#./.../...", _: ".../.../.../.../###", "?": "##./..#/.#./.../.#.", "¡": ".#./.../.#./.#./.#.", " ": ".../.../.../.../...",
  };
  var FONT = {};
  Object.keys(FONT_SRC).forEach(function (k) { FONT[k] = FONT_SRC[k].split("/"); });
  var ACC = { Á: "A", É: "E", Í: "I", Ó: "O", Ú: "U", Ñ: "N" };
  function tw(s, sc, sp) { sp = sp == null ? 1 : sp; return Math.max(0, s.length * (3 + sp) - sp) * (sc || 1); }
  function T(g, str, x, y, col, o) {
    o = o || {};
    var s = o.scale || 1, sp = o.spacing == null ? 1 : o.spacing;
    str = String(str).toUpperCase();
    var w = tw(str, s, sp);
    if (o.align === "center") x = Math.round(x - w / 2);
    else if (o.align === "right") x = Math.round(x - w);
    var cx = x;
    for (var n = 0; n < str.length; n++) {
      var ch = str[n], b = ACC[ch] || ch, rows = FONT[b] || FONT["?"];
      for (var j = 0; j < 5; j++) for (var i = 0; i < 3; i++) if (rows[j][i] === "#") g_r(g, cx + i * s, y + j * s, s, s, col);
      if (ACC[ch]) g_r(g, cx + 2 * s, y - 2 * s, s, s, col);
      cx += (3 + sp) * s;
    }
    return w;
  }
  function g_r(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  // ----- sprites (los mismos del juego) -----
  function sprite(rows, pal, outline) {
    var w = rows[0].length, h = rows.length, out = [];
    function at(x, y) { return x < 0 || y < 0 || x >= w || y >= h || rows[y][x] === "." ? null : rows[y][x]; }
    for (var y = -1; y <= h; y++) for (var x = -1; x <= w; x++) {
      var ch = at(x, y);
      if (ch) out.push([x, y, pal[ch] || "#f0f"]);
      else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) out.push([x, y, outline]);
    }
    return { px: out, w: w, h: h };
  }
  function put(g, sp, x, y, k) { sp.px.forEach(function (p) { g_r(g, x + (p[0] + 1) * k, y + (p[1] + 1) * k, k, k, p[2]); }); }
  var GATO = ["KK......KK", "KPK....KPK", "KPPKKKKPPK", "KKKKKKKKKK", "KYEKKKKEYK", "WKKKNNKKKW", ".KKKKKKKK.", "..KKKKKK..", "..KKJJKK..", ".KKKJJKKK.", ".KKKKKKKK.", ".KKKKKKKK.", ".KKKKKKKK.", ".KJK..KJK.", "..KK..KK.."];
  var TIGRE = ["TT......TT", "TPT....TPT", "TPPTtTtPPT", "TtTTTTTTtT", "TYETTTTETY", "WTTTNNTTTW", ".TtCSCSCT.", "..TTtTTT..", "..TtTTtT..", ".TTTtTTtT.", ".TtTTTTTT.", ".TTtTTtTT.", ".TTTTTTTT.", ".TJT..TJT.", "..TT..TT.."];
  var SP_NEGRO = sprite(GATO, { K: "#3e3c48", J: "#6a667a", P: "#c98a8a", N: "#e0a0a0", W: "#c9ccd6", Y: "#f0c84a", E: "#15131a" }, "#15131a");
  var SP_TIGRE = sprite(TIGRE, { T: "#9a7a58", t: "#4a3a2c", J: "#b89a78", P: "#c98a8a", N: "#e0a0a0", W: "#e6e2d8", Y: "#f0c84a", E: "#15131a", C: "#17171d", S: "#d3d6de" }, "#2a2018");
  // la guitarra blanca de dos cabezas y Beto (el señor alto y flaco con los brazos arriba), del juego
  var GUITARRA = ["...WWWW.......", "..pWWWWp......", "..pWWWWp......", "...WWWW.......", "....DD.WWWW...", "....DDpWWWWp..", "....DDpWWWWp..", "....DD.WWWW...", "....DD..DD....", "....ff..DD....", "....DD..DD....", "....DD..ff....", "....ff..DD....", "....DD..DD....", "....DD..ff....", "....ff..DD....", "....DD..DD....", "WW..DD..DD..WW", "WWWWWWWWWWWWWW", "WWWWWWWWWWWWWw", "WWWKKKKKKKKWWw", "WWWWWWWWWWWWWw", "WWWKKKKKKKKWWw", "WWWWWWWWWWWWGw", "WWWWDDDDDDWWGw", ".WWWWWWWWWWWw.", "..WWWWWWWWWw..", "...WWWWWWWw..."];
  var BETO = [".SS........SS.", ".SS........SS.", "..B..NNNN..B..", "..B.NNNNNN.B..", "..B.gSSSSg.B..", "..B.gKKKKg.B..", "..B.gSSSSg.B..", "..B..SrSSCoB..", "..BB..SS..BB..", "...BBBSSBBB...", "....BBSSBB....", "....BcSYBB....", "....BBSSBB....", "....BBSSBB....", "....BBBBBB....", ".....DDDD.....", ".....D..D.....", ".....D..D.....", ".....D..D.....", ".....D..D.....", ".....D..D.....", ".....D..D.....", "....OO..OO...."];
  var SP_GUITARRA = sprite(GUITARRA, { W: "#f6f3ec", w: "#d8d3c8", D: "#3a2e26", f: "#6b5a4a", p: "#c9ccd6", K: "#4a4a55", G: "#e0b13a" }, "#3a3146");
  var SP_BETO = sprite(BETO, { S: "#e0b89a", N: "#2b3a67", B: "#3a3f6b", g: "#d8d4cc", K: "#1b1b1d", r: "#b87a6a", C: "#f4f4f4", o: "#f08040", Y: "#e0c060", c: "#c8c8d0", D: "#2a2a35", O: "#1b1b1d" }, "#3a3146");
  var CA_HEAD = ["..HHhHHH..", ".HHhHHHHH.", ".KLLKKLLK.", ".HHSSSSHH.", ".SGEGGEGS.", "..SSSSSS..", ".SBBBBBBS.", ".SBbBBBBS."];
  var SP_CA = sprite(CA_HEAD, { H: "#2b201d", h: "#4a3a34", K: "#17171d", L: "#4a4756", S: "#f0c4a0", G: "#ffffff", E: "#2d2430", B: "#2b2833", b: "#524d60" }, "#3a3146");

  var g; // contexto activo
  function bev(x, y, w, h, c, r) {
    g_r(g, x + r, y, w - 2 * r, h, c); g_r(g, x, y + r, w, h - 2 * r, c);
    g_r(g, x + 1, y + 1, w - 2, h - 2, c);
  }
  var PASTEL = ["#ffc4e1", "#ffd9a8", "#fff4b0", "#c4f5d6", "#b8e6ff", "#d2c9ff"];
  var TT = 0, TILT = 0; // tiempo y inclinación actuales (para el holo y el confeti)
  function frame() {
    bev(0, 0, CW, CH, V.ink, 4);
    bev(1, 1, CW - 2, CH - 2, PASTEL[Math.floor(TT * 3) % 6], 4); // borde holográfico que cambia de color
    bev(3, 3, CW - 6, CH - 6, V.bg, 3);
  }
  function noise(x, y, s) { var h = Math.imul(x * 73856093 ^ y * 19349663 ^ s * 83492791, 2654435761) >>> 0; return (h % 1000) / 1000; }
  function grain(x, y, w, h, s) {
    g_r(g, x, y, w, h, V.bg);
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) { var n = noise(i, j, s); if (n > 0.965) g_r(g, x + i, y + j, 1, 1, V.bg2); else if (n < 0.01) g_r(g, x + i, y + j, 1, 1, "#4a3f5d"); }
  }
  function diamond(cx, cy, c) { g_r(g, cx, cy - 2, 1, 1, c); g_r(g, cx - 1, cy - 1, 3, 1, c); g_r(g, cx - 2, cy, 5, 1, c); g_r(g, cx - 1, cy + 1, 3, 1, c); g_r(g, cx, cy + 2, 1, 1, c); }
  function bulb(x, y, on) { g_r(g, x, y, 2, 2, on ? V.pinkHi : V.purDk); if (on) g_r(g, x, y, 1, 1, V.hi); }
  function perforation(y, notchOnly) {
    if (!notchOnly) for (var x = 9; x < CW - 9; x += 4) g_r(g, x, y, 2, 1, V.purDk);
    for (var dy = -3; dy <= 3; dy++) { var w = Math.round(Math.sqrt(9 - dy * dy)) + 1; g.clearRect(0, y + dy, w, 1); g.clearRect(CW - w, y + dy, w, 1); }
  }
  function dots(n, total, x, y, on, off) { for (var i = 0; i < total; i++) { g_r(g, x + i * 6, y, 4, 4, i < n ? on : off); if (i >= n) g_r(g, x + i * 6 + 1, y + 1, 2, 2, V.bg); } }
  function barcode(x, y, w, h, seed, c) {
    var a = 0; for (var i = 0; i < seed.length; i++) a = (Math.imul(a, 31) + seed.charCodeAt(i)) >>> 0;
    function r() { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; }
    var cx = x; while (cx < x + w) { var bw = 1 + Math.floor(r() * 2), gap = 1 + Math.floor(r() * 2); if (cx + bw > x + w) break; g_r(g, cx, y, bw, h, c); cx += bw + gap; }
  }
  function clean(s, n) { return String(s || "").replace(/[^\w ñÑáéíóúÁÉÍÓÚüÜ.\-]/g, "").slice(0, n); }
  function fecha(iso) { var d = new Date(iso || Date.now()); return String(d.getUTCDate()).padStart(2, "0") + "/" + String(d.getUTCMonth() + 1).padStart(2, "0") + "/" + d.getUTCFullYear(); }

  // confeti que cae sobre la ilustración (solo dentro de la ventana del arte)
  var CONF = (function () {
    var a = 12345; function r() { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; }
    var cols = ["#f59ccb", "#d9529c", "#d9cdf2", "#ffffff", "#9a7be0", "#f0c84a", "#b8e6ff"], out = [];
    for (var i = 0; i < 48; i++) out.push({ x: r() * AW, ph: r() * (AH + 8), v: 16 + r() * 22, amp: 2 + r() * 4, f: 1.5 + r() * 2.5, c: cols[i % cols.length], big: r() > 0.6 });
    return out;
  })();
  function confeti(t) {
    g.save(); g.beginPath(); g.rect(AX, AY, AW, AH); g.clip();
    CONF.forEach(function (c, i) {
      var y = ((c.ph + c.v * t) % (AH + 8)) - 4, x = c.x + Math.sin(t * c.f + i) * c.amp;
      var w = (Math.floor(t * 4 + i) % 2) ? 2 : 1, h = c.big ? 3 : 2; if (w === 1) h = h === 3 ? 3 : 2;
      g_r(g, Math.round(AX + x), Math.round(AY + y), w + (c.big ? 1 : 0), h, c.c);
    });
    g.restore();
  }
  function front(card, t) {
    var chase = Math.floor((t || 0) * 3);
    frame(); grain(4, 4, CW - 8, CH - 8, 7);
    T(g, "TICKET DE CUMPLE", 9, 8, V.lav, { spacing: 1 });
    T(g, "N°05", CW - 9, 8, V.pink, { align: "right", spacing: 2 });
    g_r(g, 9, 15, CW / 2 - 15, 1, V.purDk); g_r(g, CW / 2 + 6, 15, CW / 2 - 15, 1, V.purDk); diamond(CW / 2, 15, V.pur);
    T(g, "CA7RIEL · 5 DIC 2026", 9, 18, V.dim);
    // ventana del arte (en blanco por ahora)
    g_r(g, AX - 1, AY - 1, AW + 2, AH + 2, V.pur);
    g_r(g, AX, AY, AW, AH, V.gray);
    for (var yy = 0; yy < AH; yy += 8) for (var xx = 0; xx < AW; xx += 8) if (((xx + yy) / 8) % 2 === 0) g_r(g, AX + xx, AY + yy, 8, 8, "#e4e0ec");
    confeti(TT);
    for (var k = 0; k < 6; k++) { bulb(5, AY + k * 19 + 2, (k + chase) % 2 === 0); bulb(CW - 6, AY + k * 19 + 2, (k + chase + 1) % 2 === 0); }
    g.save(); g.globalAlpha = 0.72; g_r(g, AX, AY + AH - 12, AW, 12, V.ink); g.restore();
    T(g, "ILUSTRADO POR @MARLENEOCTOPUS", CW / 2, AY + AH - 8, V.hi, { align: "center" }); // 115 px de 120: cabe justo dentro de la ventana
    // sello de rareza
    var lab = "ÚNICA", lw = tw(lab, 1, 1) + 6;
    g.save(); g.globalAlpha = 0.78; g_r(g, AX + 3, AY + 3, lw, 9, V.ink); g.restore();
    T(g, lab, AX + 6, AY + 5, V.pinkHi);
    // ficha
    var y0 = 152;
    diamond(11, y0 + 2, V.pink); T(g, "FELIZ CUMPLE CA7RIEL", 17, y0, V.hi);
    g_r(g, 9, y0 + 8, CW - 18, 1, V.purDp);
    T(g, "INVITADA A LA FIESTA", 9, y0 + 11, V.dim);
    T(g, clean(card.name || card.username, 18), 9, y0 + 20, V.gray);
    g_r(g, 9, y0 + 29, CW - 18, 1, V.purDp);
    // los tres gatitos, la guitarra de dos cabezas y Beto (en vez de las barras de puntaje)
    var fig = [SP_GUITARRA, SP_NEGRO, SP_TIGRE, SP_NEGRO, SP_BETO];
    fig.forEach(function (sp, i) {
      var tx = 10 + i * 24, ty = y0 + 32;
      g_r(g, tx, ty, 20, 31, V.bg3); g_r(g, tx, ty, 20, 1, V.purDk);
      put(g, sp, tx + Math.floor((20 - (sp.w + 2)) / 2), ty + Math.floor((31 - (sp.h + 2)) / 2), 1);
    });
    perforation(y0 + 65);
    dots(1, 4, 9, y0 + 69, V.pink, V.purDp);
    T(g, card.serial || "CUMPLE-5DIC", CW - 9, y0 + 68, V.dim, { align: "right" });
    var u = "@" + clean(card.username || "invitado", 30); T(g, u, 9, y0 + 77, V.lav, { spacing: u.length > 29 ? 0 : 1 });
  }
  function stamp(cx, cy) {
    var RR = 25;
    for (var dy = -RR; dy <= RR; dy++) for (var dx = -RR; dx <= RR; dx++) {
      var d = Math.sqrt(dx * dx + dy * dy); if (d > RR + 0.3) continue; var col;
      if (d > 21.2) { var a = Math.atan2(dy, dx), seg = Math.floor(((a + Math.PI) / (2 * Math.PI)) * 16); col = seg % 2 ? V.lav : V.pink; }
      else if (d > 19.6) col = V.pur; else col = V.wine;
      g_r(g, cx + dx, cy + dy, 1, 1, col);
    }
    [[-12, -12], [-5, -16], [11, -12], [14, -5]].forEach(function (p) { g_r(g, cx + p[0], cy + p[1], 1, 1, V.lav); });
    put(g, SP_CA, cx - 18, cy - 23, 3); // cabeza de Ca7riel del juego
    g_r(g, cx - 23, cy + 2, 46, 11, V.pur); g_r(g, cx - 23, cy + 2, 46, 1, V.pinkHi); g_r(g, cx - 23, cy + 12, 46, 1, V.purDp);
    g_r(g, cx - 23, cy + 2, 1, 11, V.purDp); g_r(g, cx + 22, cy + 2, 1, 11, V.purDp);
    T(g, "CUMPLE", cx, cy + 5, V.wine, { align: "center", spacing: 1 });
    [[-8, "#e8d9ff"], [0, "#ffffff"], [8, "#e8d9ff"]].forEach(function (s) { diamond(cx + s[0], cy + 18, V.pink); });
  }
  function back(card, t) {
    var ML = 9, MR = CW - 9, W = MR - ML, chase = Math.floor((t || 0) * 3);
    frame(); grain(4, 4, CW - 8, CH - 8, 13);
    for (var x = 9; x < CW - 11; x += 6) { bulb(x, 5, ((x / 6 | 0) + chase) % 2 === 0); bulb(x, CH - 8, ((x / 6 | 0) + chase + 1) % 2 === 0); }
    for (var y = 11; y < CH - 15; y += 6) { bulb(5, y, ((y / 6 | 0) + chase + 1) % 2 === 0); bulb(CW - 6, y, ((y / 6 | 0) + chase) % 2 === 0); }
    put(g, SP_CA, ML, 8, 1); // mini cabeza como logo
    T(g, "CA7RIEL", 24, 14, V.lav, { spacing: 1 });
    T(g, "FECHA", MR, 10, V.dim, { align: "right" }); T(g, fecha(card.date || "2026-12-05").replace(/\/\d\d(\d\d)$/, "/$1"), MR, 17, V.gray, { align: "right" });
    [["FELIZ CUMPLE", 31], ["CA7RIEL!", 43]].forEach(function (l) { T(g, l[0], ML + 1, l[1] + 1, V.pinkDp, { scale: 2, spacing: 1 }); T(g, l[0], ML, l[1], V.hi, { scale: 2, spacing: 1 }); });
    function box(x, y, w, h) { g_r(g, x, y, w, 1, V.purDk); g_r(g, x, y + h - 1, w, 1, V.purDk); g_r(g, x, y, 1, h, V.purDk); g_r(g, x + w - 1, y, 1, h, V.purDk); }
    var y = 59; g_r(g, ML, y, W, 9, V.pur); g_r(g, ML, y, W, 1, V.pinkHi); T(g, "TU PASE", ML + 3, y + 2, V.wine); y += 9;
    var rows = [["USUARIO", "@" + clean(card.username || "invitado", 30)], ["NOMBRE", clean(card.name || card.username, 19)], ["TIPO", "ÚNICA · EVENTO"], ["ESTADO", "CELEBRANDO"]];
    var LW = 31, RH = 11, MAXC = 20, ul = rows[0][1].length > MAXC ? [rows[0][1].slice(0, MAXC), rows[0][1].slice(MAXC)] : [rows[0][1]], extra = ul.length > 1 ? 7 : 0, ry = y;
    rows.forEach(function (r, k) {
      var h = RH + (k === 0 ? extra : 0);
      g_r(g, ML, ry, W, h + 1, k % 2 ? V.bg : V.bg2); box(ML, ry, W, h + 1); g_r(g, ML + LW, ry, 1, h + 1, V.purDk);
      T(g, r[0], ML + 3, ry + 3, V.dim);
      var vc = k === 0 ? V.lav : k === 3 ? V.pinkHi : V.gray;
      if (k === 0) ul.forEach(function (ln, i) { T(g, ln, ML + LW + 4, ry + 3 + i * 7, vc); }); else T(g, r[1], ML + LW + 4, ry + 3, vc);
      ry += h;
    });
    y = ry + 5;
    var SW = 54; g_r(g, ML, y, SW, 9, V.pink); g_r(g, ML, y, SW, 1, V.pinkHi); T(g, "ADMIT ONE", ML + 3, y + 2, V.hi);
    g_r(g, ML + SW, y, W - SW, 9, V.purDp); box(ML + SW, y, W - SW, 9); T(g, "REGLAS", ML + SW + 3, y + 2, V.lav);
    var by = y + 9, bh = 66 - extra; box(ML, by, SW, bh); box(ML + SW, by, W - SW, bh);
    stamp(ML + SW / 2, by + Math.round(bh / 2) - 2);
    // reglas (la caja mide 60 px de ancho: las largas se cortan en dos líneas)
    [["1. SE UNA", "   RATA PUTA"], ["2. PORTENSEN", "   BIEN"], ["3. COLECCIONA"]].forEach(function (rule, k) {
      rule.forEach(function (ln, j) { T(g, ln, ML + SW + 4, by + 5 + (k === 0 ? 0 : k === 1 ? 18 : 36) + j * 7, V.gray); });
    });
    var fy = by + bh + 6;
    T(g, "COLECCIÓN", ML, fy, V.dim); T(g, "1 DE 1", ML, fy + 7, V.lav, { scale: 2 });
    barcode(70, fy, MR - 70, 12, (card.serial || "") + (card.username || ""), V.gray);
    T(g, card.serial || "CUMPLE-5DIC", MR, fy + 15, V.dim, { align: "right" });
    dots(1, 4, ML, fy + 19, V.pink, V.purDp);
    perforation(210, true);
    T(g, "POR @PANCHAGATOFLOREADO", CW / 2, fy + 27, V.dim, { align: "center" });
  }
  function hexrgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  var FX = null;
  function foil(t, tilt) { // holográfico: bandas arcoíris que se mueven (igual que en las cartas holo del centro)
    if (!FX) { var c = document.createElement("canvas"); c.width = CW; c.height = CH; FX = { cv: c, ctx: c.getContext("2d"), data: c.getContext("2d").createImageData(CW, CH) }; }
    var d = FX.data.data, phase = t * 0.8 + tilt * 3;
    for (var y = 0; y < CH; y++) for (var x = 0; x < CW; x++) {
      var i = (y * CW + x) * 4, k = (x * 0.8 + y * 1.3) / 22 + phase, rgb = hexrgb(PASTEL[((Math.floor(k) % 6) + 6) % 6]);
      d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255; // sin trama de puntos: el color es parejo y no ensucia los textos
    }
    FX.ctx.putImageData(FX.data, 0, 0);
    g.save(); g.globalCompositeOperation = "overlay"; g.globalAlpha = 0.34; g.drawImage(FX.cv, 0, 0); g.restore();
  }
  function star(cx, cy, c, big) { [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]].concat(big ? [[-2, 0], [2, 0], [0, -2], [0, 2]] : []).forEach(function (p) { g_r(g, cx + p[0], cy + p[1], 1, 1, c); }); }
  function gleam(t, tilt, serial) { // shiny: destello diagonal que recorre la carta + estrellitas
    var pos = ((((t * 0.3 + tilt) % 1.7) + 1.7) % 1.7) - 0.35, c = pos * (CW + CH);
    g.save();
    for (var y = 0; y < CH; y++) { var x0 = Math.round(c - y); for (var k = -5; k <= 5; k++) { var x = x0 + k; if (x < 0 || x >= CW) continue; var a = Math.abs(k) <= 1 ? 0.3 : Math.abs(k) <= 2 ? 0.15 : 0; if (a) { g.globalAlpha = a; g.fillStyle = "#fff0fa"; g.fillRect(x, y, 1, 1); } } }
    g.restore();
    var a2 = 7; function r() { a2 = (Math.imul(a2, 1664525) + 1013904223) >>> 0; return a2 / 4294967296; }
    for (var i = 0; i < 8; i++) { var sx = 10 + Math.floor(r() * (CW - 20)), sy = 12 + Math.floor(r() * (CH - 24)), ph = (Math.sin(t * 3 + i * 1.7) + 1) / 2; if (ph > 0.55) { star(sx, sy, i % 2 ? V.pinkHi : V.hi, ph > 0.85); g_r(g, sx, sy, 1, 1, "#fff"); } }
  }
  function scan(t) { var y = Math.floor(((t * 0.22) % 1) * CH); g.save(); g.globalAlpha = 0.18; g.fillStyle = "#fff"; g.fillRect(4, y, CW - 8, 1); g.restore(); }
  function render(cv, card, o) {
    o = o || {}; var k = o.scale || 1;
    cv.width = CW * k; cv.height = CH * k;
    var c = cv.getContext("2d"); c.imageSmoothingEnabled = false;
    var tmp = document.createElement("canvas"); tmp.width = CW; tmp.height = CH;
    g = tmp.getContext("2d"); g.imageSmoothingEnabled = false;
    TT = o.t || 0; TILT = o.tilt || 0;
    if (o.side === "back") back(card, TT); else front(card, TT);
    foil(TT, TILT); gleam(TT, TILT, card.serial || "CUMPLE"); scan(TT); // carta holográfica + shiny + animada
    c.clearRect(0, 0, cv.width, cv.height); c.drawImage(tmp, 0, 0, CW * k, CH * k);
  }
  global.__CartaCumple = { render: render, CW: CW, CH: CH };
})(window);

(function () {
  "use strict";
  var C = window.__CartaCumple, CW = C.CW, CH = C.CH, T_ESTATICO = 1.5; // instante usado para la imagen descargada
  delete window.__CartaCumple;
  function hacer(username, name) {
    return { username: username || "invitado", name: name || username || "invitado", serial: "CUMPLE-5DIC", date: "2026-12-05", rarity: "animated", rojo: true };
  }
  function render(cv, card, o) { o = o || {}; C.render(cv, card, { scale: o.scale || 3, side: o.side || "front", t: o.t == null ? T_ESTATICO : o.t, tilt: o.tilt || 0 }); }
  function mount(el, card, o) {
    o = o || {};
    var sc = o.scale || 3, canvas = document.createElement("canvas");
    canvas.style.cssText = "image-rendering:pixelated;touch-action:none;cursor:pointer;max-width:100%;height:auto;";
    canvas.width = CW * sc; canvas.height = CH * sc;
    el.appendChild(canvas);
    var ctx = canvas.getContext("2d"), tmp = document.createElement("canvas");
    ctx.imageSmoothingEnabled = false;
    var tilt = 0, side = o.side || "front", flip = 1, flipping = 0, dead = false, t0 = performance.now();
    canvas.addEventListener("pointermove", function (e) { var r = canvas.getBoundingClientRect(); tilt = (e.clientX - r.left) / r.width - 0.5; });
    canvas.addEventListener("pointerleave", function () { tilt = 0; });
    canvas.addEventListener("click", function () { if (!flipping) flipping = 1; });
    (function loop() {
      if (dead) return;
      var t = (performance.now() - t0) / 1000;
      if (flipping) {
        flip -= 0.12 * flipping;
        if (flip <= 0.02) { flipping = -1; side = side === "front" ? "back" : "front"; flip = 0.02; }
        if (flipping === -1 && flip >= 1) { flip = 1; flipping = 0; }
        if (flipping === -1) flip += 0.24;
      }
      C.render(tmp, card, { scale: sc, side: side, t: t, tilt: tilt });
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      var w = Math.max(2, Math.round(CW * sc * Math.abs(flip)));
      ctx.drawImage(tmp, 0, 0, tmp.width, tmp.height, Math.round((CW * sc - w) / 2), 0, w, CH * sc);
      requestAnimationFrame(loop);
    })();
    return { canvas: canvas, destroy: function () { dead = true; canvas.remove(); }, get side() { return side; } };
  }
  function blob(card, o) {
    return new Promise(function (res) {
      var cv = document.createElement("canvas");
      C.render(cv, card, { scale: 4, side: (o && o.side) || "front", t: T_ESTATICO, tilt: 0 });
      cv.toBlob(function (b) { res(b); }, "image/png");
    });
  }
  function download(card, o) {
    return blob(card, o).then(function (b) {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = "free-spirits-cumple-ca7riel-" + ((o && o.side) === "back" ? "reverso" : "frente") + ".png";
      document.body.appendChild(a); a.click(); a.remove();
      return b;
    });
  }
  function share(card, o) {
    return blob(card, o).then(function (b) { return window.FSCards ? FSCards.share(card, Object.assign({}, o, { blob: b })) : b; });
  }
  window.CartaEspecial = { hacer: hacer, render: render, mount: mount, download: download, share: share };
})();
