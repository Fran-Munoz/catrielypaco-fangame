(function (global) {
  "use strict";
  var SRC = document.currentScript ? document.currentScript.src : "";
  var ART = new Image(), artListo = false, artFallo = false, esperando = [];
  ART.onload = function () { artListo = true; var l = esperando; esperando = []; l.forEach(function (f) { f(); }); };
  ART.onerror = function () { artFallo = true; var l = esperando; esperando = []; l.forEach(function (f) { f(); }); };
  ART.src = SRC ? new URL("img/ilustracion-cumple.jpg", SRC).href : "img/ilustracion-cumple.jpg";
  function alCargar(f) { if (artListo || artFallo) f(); else esperando.push(f); }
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

  var GUITARRA = ["...WWWW.......", "..pWWWWp......", "..pWWWWp......", "...WWWW.......", "....DD.WWWW...", "....DDpWWWWp..", "....DDpWWWWp..", "....DD.WWWW...", "....DD..DD....", "....ff..DD....", "....DD..DD....", "....DD..ff....", "....ff..DD....", "....DD..DD....", "....DD..ff....", "....ff..DD....", "....DD..DD....", "WW..DD..DD..WW", "WWWWWWWWWWWWWW", "WWWWWWWWWWWWWw", "WWWKKKKKKKKWWw", "WWWWWWWWWWWWWw", "WWWKKKKKKKKWWw", "WWWWWWWWWWWWGw", "WWWWDDDDDDWWGw", ".WWWWWWWWWWWw.", "..WWWWWWWWWw..", "...WWWWWWWw..."];
  var BETO = [".SS........SS.", ".SS........SS.", "..B..NNNN..B..", "..B.NNNNNN.B..", "..B.gSSSSg.B..", "..B.gKKKKg.B..", "..B.gSSSSg.B..", "..B..SrSSCoB..", "..BB..SS..BB..", "...BBBSSBBB...", "....BBSSBB....", "....BcSYBB....", "....BBSSBB....", "....BBSSBB....", "....BBBBBB....", ".....DDDD.....", ".....D..D.....", ".....D..D.....", ".....D..D.....", ".....D..D.....", ".....D..D.....", ".....D..D.....", "....OO..OO...."];
  var SP_GUITARRA = sprite(GUITARRA, { W: "#f6f3ec", w: "#d8d3c8", D: "#3a2e26", f: "#6b5a4a", p: "#c9ccd6", K: "#4a4a55", G: "#e0b13a" }, "#3a3146");
  var SP_BETO = sprite(BETO, { S: "#e0b89a", N: "#2b3a67", B: "#3a3f6b", g: "#d8d4cc", K: "#1b1b1d", r: "#b87a6a", C: "#f4f4f4", o: "#f08040", Y: "#e0c060", c: "#c8c8d0", D: "#2a2a35", O: "#1b1b1d" }, "#3a3146");
  var CA_HEAD = ["..HHhHHH..", ".HHhHHHHH.", ".KLLKKLLK.", ".HHSSSSHH.", ".SGEGGEGS.", "..SSSSSS..", ".SBBBBBBS.", ".SBbBBBBS."];
  var SP_CA = sprite(CA_HEAD, { H: "#2b201d", h: "#4a3a34", K: "#17171d", L: "#4a4756", S: "#f0c4a0", G: "#ffffff", E: "#2d2430", B: "#2b2833", b: "#524d60" }, "#3a3146");

  var g;
  function bev(x, y, w, h, c, r) {
    g_r(g, x + r, y, w - 2 * r, h, c); g_r(g, x, y + r, w, h - 2 * r, c);
    g_r(g, x + 1, y + 1, w - 2, h - 2, c);
  }
  var PASTEL = ["#ffc4e1", "#ffd9a8", "#fff4b0", "#c4f5d6", "#b8e6ff", "#d2c9ff"];
  var TT = 0, TILT = 0;
  function frame() {
    bev(0, 0, CW, CH, V.ink, 4);
    bev(1, 1, CW - 2, CH - 2, PASTEL[Math.floor(TT * 3) % 6], 4);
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

    g_r(g, AX - 1, AY - 1, AW + 2, AH + 2, V.pur);
    g.clearRect(AX, AY, AW, AH);
    confeti(TT);
    for (var k = 0; k < 6; k++) { bulb(5, AY + k * 19 + 2, (k + chase) % 2 === 0); bulb(CW - 6, AY + k * 19 + 2, (k + chase + 1) % 2 === 0); }
    var ILU = "ILUSTRADO POR @MARLENEOCTOPUS", iw = tw(ILU, 1, 1);
    g.save(); g.globalAlpha = 0.72; g_r(g, AX, AY + AH - 8, AW, 8, V.ink); g.restore();
    T(g, ILU, CW / 2, AY + AH - 7, V.hi, { align: "center" });

    var lab = "ÚNICA", lw = tw(lab, 1, 1) + 6;
    g.save(); g.globalAlpha = 0.78; g_r(g, AX + 3, AY + 3, lw, 9, V.ink); g.restore();
    T(g, lab, AX + 6, AY + 5, V.pinkHi);

    var y0 = 152;
    diamond(11, y0 + 2, V.pink); T(g, "FELIZ CUMPLE CA7RIEL", 17, y0, V.hi);
    g_r(g, 9, y0 + 8, CW - 18, 1, V.purDp);
    T(g, "INVITADA A LA FIESTA", 9, y0 + 11, V.dim);
    T(g, clean(card.name || card.username, 18), 9, y0 + 20, V.gray);
    g_r(g, 9, y0 + 29, CW - 18, 1, V.purDp);

    var fig = [SP_GUITARRA, SP_NEGRO, SP_TIGRE, SP_NEGRO, SP_BETO];
    fig.forEach(function (sp, i) {
      var tx = 10 + i * 24, ty = y0 + 32;
      g_r(g, tx, ty, 20, 31, V.bg3); g_r(g, tx, ty, 20, 1, V.purDk);
      put(g, sp, tx + Math.floor((20 - (sp.w + 2)) / 2), ty + Math.floor((31 - (sp.h + 2)) / 2), 1);
    });
    perforation(y0 + 65);
    dots(1, 4, 9, y0 + 69, V.pink, V.purDp);
    T(g, "CUMPLE-5DIC", CW - 9, y0 + 68, V.dim, { align: "right" });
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
    put(g, SP_CA, cx - 18, cy - 23, 3);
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
    put(g, SP_CA, ML, 8, 1);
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

    [["1. SE UNA", "   RATA PUTA"], ["2. PORTENSEN", "   BIEN"], ["3. COLECCIONA"]].forEach(function (rule, k) {
      rule.forEach(function (ln, j) { T(g, ln, ML + SW + 4, by + 5 + (k === 0 ? 0 : k === 1 ? 18 : 36) + j * 7, V.gray); });
    });
    var fy = by + bh + 6;
    T(g, "COLECCIÓN", ML, fy, V.dim); T(g, "1 DE 1", ML, fy + 7, V.lav, { scale: 2 });
    barcode(70, fy, MR - 70, 12, "CUMPLE-5DIC" + (card.username || ""), V.gray);
    T(g, "CUMPLE-5DIC", MR, fy + 15, V.dim, { align: "right" });
    dots(1, 4, ML, fy + 19, V.pink, V.purDp);
    perforation(210, true);
    T(g, "POR @PANCHAGATOFLOREADO", CW / 2, fy + 27, V.dim, { align: "center" });
  }
  function hexrgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  var FX = null;
  function foil(t, tilt, sinVentana) {
    if (!FX) { var c = document.createElement("canvas"); c.width = CW; c.height = CH; FX = { cv: c, ctx: c.getContext("2d"), data: c.getContext("2d").createImageData(CW, CH) }; }
    var d = FX.data.data, phase = t * 0.8 + tilt * 3;
    for (var y = 0; y < CH; y++) for (var x = 0; x < CW; x++) {
      var i = (y * CW + x) * 4, k = (x * 0.8 + y * 1.3) / 22 + phase, rgb = hexrgb(PASTEL[((Math.floor(k) % 6) + 6) % 6]);
      d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255;
    }
    FX.ctx.putImageData(FX.data, 0, 0);
    g.save();
    if (sinVentana) { g.beginPath(); g.rect(0, 0, CW, CH); g.rect(AX, AY, AW, AH); g.clip("evenodd"); }
    g.globalCompositeOperation = "overlay"; g.globalAlpha = 0.34; g.drawImage(FX.cv, 0, 0); g.restore();
  }
  function star(cx, cy, c, big) { [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]].concat(big ? [[-2, 0], [2, 0], [0, -2], [0, 2]] : []).forEach(function (p) { g_r(g, cx + p[0], cy + p[1], 1, 1, c); }); }
  function gleam(t, tilt, serial) {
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
    foil(TT, TILT, o.side !== "back"); gleam(TT, TILT, card.serial || "CUMPLE"); scan(TT);
    c.clearRect(0, 0, cv.width, cv.height);
    var frente = o.side !== "back";
    if (frente) {
      if (artListo) { c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(ART, AX * k, AY * k, AW * k, AH * k); c.imageSmoothingEnabled = false; }
      else { c.fillStyle = "#eceaf0"; c.fillRect(AX * k, AY * k, AW * k, AH * k); }
    }
    c.drawImage(tmp, 0, 0, CW * k, CH * k);
    if (frente && artListo) {
      c.save(); c.beginPath(); c.rect(AX * k, AY * k, AW * k, AH * k); c.clip();
      c.globalCompositeOperation = "overlay"; c.globalAlpha = 0.2; c.drawImage(FX.cv, 0, 0, CW * k, CH * k); c.restore();
    }
  }
  global.__CartaCumple = { arte: function () { return artListo || artFallo; }, render: render, CW: CW, CH: CH, artLista: function () { return artListo; }, alCargar: alCargar };
})(window);

(function () {
  "use strict";
  var C = window.__CartaCumple, CW = C.CW, CH = C.CH, T_ESTATICO = 1.5;
  delete window.__CartaCumple;
  function hacer(username, name) {
    return { username: username || "invitado", name: name || username || "invitado", sceneId: "cumple", serial: "CUMPLE-5DIC", date: "2026-12-05", rarity: "animated", rojo: true };
  }
  function render(cv, card, o) {
    o = o || {};
    var op = { scale: o.scale || 3, side: o.side || "front", t: o.t == null ? T_ESTATICO : o.t, tilt: o.tilt || 0 };
    C.render(cv, card, op);
    if (!C.artLista()) C.alCargar(function () { C.render(cv, card, op); });
  }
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
    var timers = [];
    if (o.giro) {
      var tf = o.giro.frente == null ? 1.5 : o.giro.frente, tr = o.giro.reverso == null ? 2.5 : o.giro.reverso;
      timers.push(setTimeout(function () { if (!flipping && side === "front") flipping = 1; }, tf * 1000));
      timers.push(setTimeout(function () { if (!flipping && side === "back") flipping = 1; }, (tf + 0.5 + tr) * 1000));
    }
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
    return { canvas: canvas, destroy: function () { dead = true; timers.forEach(clearTimeout); canvas.remove(); }, get side() { return side; } };
  }
  function blob(card, o) {
    return new Promise(function (res) {
      C.alCargar(function () {
        var cv = document.createElement("canvas");
        C.render(cv, card, { scale: 4, side: (o && o.side) || "front", t: T_ESTATICO, tilt: 0 });
        cv.toBlob(function (b) { res(b); }, "image/png");
      });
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
  window.CartaEspecial = { hacer: hacer, render: render, mount: mount, download: download, share: share, _arte: C.arte };
})();

(function () {
  "use strict";
  var CE = window.CartaEspecial, CW = 136, CH = 240;
  var ua = navigator.userAgent;
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);
  var tick = function () { return new Promise(function (r) { setTimeout(r, 0); }); };
  var mk = function (w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  var esperarArte = function () { return new Promise(function (r) { CE.render(mk(1, 1), { serial: "X" }, { scale: 1 }); var t = 0; (function w() { if (CE._arte() || t++ > 60) r(); else setTimeout(w, 100); })(); }); };

  function cuadro(card, side, t, tilt, sc) {
    var c = mk(1, 1);
    CE.render(c, card, { scale: sc, side: side, t: t, tilt: tilt });
    return c;
  }

  function jpg(card, side) {
    return esperarArte().then(function () {
      var c = cuadro(card, side, 1.5, 0, 6), o = mk(c.width + 120, c.height + 120), x = o.getContext("2d");
      x.fillStyle = "#d9d6e0"; x.fillRect(0, 0, o.width, o.height);
      x.drawImage(c, 60, 60);
      return new Promise(function (res) { o.toBlob(function (b) { res(b); }, "image/jpeg", 0.94); });
    });
  }

  function buildPalette(hist) {
    var bins = [];
    hist.forEach(function (v, k) { bins.push({ k: k, n: v[0], r: v[1] / v[0], g: v[2] / v[0], b: v[3] / v[0] }); });
    var boxes = [bins];
    while (boxes.length < 255) {
      var bi = -1, best = 0, ch = "r";
      boxes.forEach(function (bx, i) {
        if (bx.length < 2) return;
        ["r", "g", "b"].forEach(function (c) {
          var lo = 255, hi = 0;
          bx.forEach(function (e) { if (e[c] < lo) lo = e[c]; if (e[c] > hi) hi = e[c]; });
          if (hi - lo > best) { best = hi - lo; bi = i; ch = c; }
        });
      });
      if (bi < 0) break;
      var bx2 = boxes[bi].sort(function (a, b) { return a[ch] - b[ch]; }), tot = 0;
      bx2.forEach(function (e) { tot += e.n; });
      var acc = 0, cut = 1;
      for (var i = 0; i < bx2.length - 1; i++) { acc += bx2[i].n; cut = i + 1; if (acc >= tot / 2) break; }
      boxes.splice(bi, 1, bx2.slice(0, cut), bx2.slice(cut));
    }
    var pal = new Uint8Array(256 * 3), lut = new Uint8Array(32768);
    boxes.forEach(function (bx, i) {
      var n = 0, r = 0, g = 0, b = 0;
      bx.forEach(function (e) { n += e.n; r += e.r * e.n; g += e.g * e.n; b += e.b * e.n; lut[e.k] = i; });
      pal[i * 3] = Math.round(r / n); pal[i * 3 + 1] = Math.round(g / n); pal[i * 3 + 2] = Math.round(b / n);
    });
    return { pal: pal, lut: lut };
  }

  function lzw(px) {
    var MIN = 8, CLEAR = 256, EOI = 257, out = [], dictCode = new Uint16Array(1 << 20), dictGen = new Uint32Array(1 << 20);
    var gen = 1, cur = 0, shift = 0, size = MIN + 1, next = EOI + 1;
    function emit(code) {
      cur |= code << shift; shift += size;
      while (shift >= 8) { out.push(cur & 255); cur >>>= 8; shift -= 8; }
    }
    emit(CLEAR);
    var ib = px[0];
    for (var i = 1; i < px.length; i++) {
      var k = px[i], key = (ib << 8) | k;
      if (dictGen[key] === gen) { ib = dictCode[key]; continue; }
      emit(ib);
      if (next === 4096) { emit(CLEAR); gen++; size = MIN + 1; next = EOI + 1; }
      else { if (next >= 1 << size) size++; dictGen[key] = gen; dictCode[key] = next++; }
      ib = k;
    }
    emit(ib); emit(EOI);
    if (shift > 0) out.push(cur & 255);
    return out;
  }

  async function toGif(card, o) {
    o = o || {};
    await esperarArte();
    var side = o.side || "front", sc = o.scale || 3, fps = o.fps || 10, n = Math.round(fps * (o.seconds || 3.5)), TR = 255;
    var w = CW * sc, h = CH * sc, frames = [], hist = new Map();
    for (var i = 0; i < n; i++) {
      var t = i / fps, tilt = Math.sin((i / n) * Math.PI * 2) * 0.2;
      var d = cuadro(card, side, t, tilt, sc).getContext("2d").getImageData(0, 0, w, h).data;
      frames.push(d);
      for (var p = 0; p < d.length; p += 12) {
        if (d[p + 3] < 128) continue;
        var k = ((d[p] >> 3) << 10) | ((d[p + 1] >> 3) << 5) | (d[p + 2] >> 3), e = hist.get(k);
        if (!e) hist.set(k, (e = [0, 0, 0, 0]));
        e[0]++; e[1] += d[p]; e[2] += d[p + 1]; e[3] += d[p + 2];
      }
      if (o.onProgress) o.onProgress((i / n) * 0.4);
      await tick();
    }
    var bp = buildPalette(hist), pal = bp.pal, lut = bp.lut, parts = [];
    var u16 = function (v) { return [v & 255, (v >> 8) & 255]; };
    parts.push(new Uint8Array([71, 73, 70, 56, 57, 97].concat(u16(w), u16(h), [0xf7, 0, 0])), pal);
    parts.push(new Uint8Array([0x21, 0xff, 0x0b, 78, 69, 84, 83, 67, 65, 80, 69, 50, 46, 48, 3, 1, 0, 0, 0]));
    var delay = Math.round(100 / fps), idx = new Uint8Array(w * h);
    for (var f = 0; f < n; f++) {
      var dd = frames[f];
      for (var q = 0, pp = 0; pp < dd.length; pp += 4, q++)
        idx[q] = dd[pp + 3] < 128 ? TR : lut[((dd[pp] >> 3) << 10) | ((dd[pp + 1] >> 3) << 5) | (dd[pp + 2] >> 3)];
      frames[f] = null;
      parts.push(new Uint8Array([0x21, 0xf9, 4, (2 << 2) | 1].concat(u16(delay), [TR, 0, 0x2c, 0, 0, 0, 0], u16(w), u16(h), [0, 8])));
      var data = lzw(idx), blk = [];
      for (var s = 0; s < data.length; s += 255) { var part = data.slice(s, s + 255); blk.push(part.length); for (var z = 0; z < part.length; z++) blk.push(part[z]); }
      blk.push(0);
      parts.push(new Uint8Array(blk));
      if (o.onProgress) o.onProgress(0.4 + ((f + 1) / n) * 0.6);
      await tick();
    }
    parts.push(new Uint8Array([0x3b]));
    return new Blob(parts, { type: "image/gif" });
  }

  var VW = 720, VH = 1280;
  function dibujarVideo(x, card, side, t) {
    var g = x.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, "#2b2140"); g.addColorStop(1, "#1a1428");
    x.fillStyle = g; x.fillRect(0, 0, VW, VH);
    var c = cuadro(card, side, t, Math.sin(t * 1.6) * 0.25, 5);
    x.drawImage(c, Math.round((VW - c.width) / 2), Math.round((VH - c.height) / 2));
  }

  function videoMime() {
    if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return "";
    return ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].filter(function (m) { return MediaRecorder.isTypeSupported(m); })[0] || "";
  }
  function videoSupported() { return !!(window.VideoEncoder && window.VideoFrame) || !!videoMime(); }

  function recordVideoLive(card, o) {
    return new Promise(function (resolve, reject) {
      var mime = videoMime();
      if (!mime || !HTMLCanvasElement.prototype.captureStream) return reject(new Error("Este navegador no puede grabar video"));
      var c = mk(VW, VH), x = c.getContext("2d"), secs = o.seconds || 8, side = o.side || "front";
      dibujarVideo(x, card, side, 0);
      var rec = new MediaRecorder(c.captureStream(30), { mimeType: mime, videoBitsPerSecond: 4000000 }), chunks = [];
      rec.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
      rec.onerror = function (e) { reject(e.error || new Error("Error de grabación")); };
      rec.onstop = function () { resolve(new Blob(chunks, { type: mime.split(";")[0] })); };
      rec.start(250);
      var t0 = performance.now();
      (function loop() {
        var t = (performance.now() - t0) / 1000;
        dibujarVideo(x, card, side, t);
        if (o.onProgress) o.onProgress(Math.min(1, t / secs));
        if (t < secs) requestAnimationFrame(loop); else rec.stop();
      })();
    });
  }

  var u32 = function (n) { return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]; };
  var u16b = function (n) { return [(n >> 8) & 255, n & 255]; };
  var str4 = function (s) { return s.split("").map(function (c) { return c.charCodeAt(0); }); };
  function box(type) {
    var parts = Array.prototype.slice.call(arguments, 1).map(function (p) { return p instanceof Uint8Array ? p : new Uint8Array(p); }), len = 8;
    parts.forEach(function (p) { len += p.length; });
    var out = new Uint8Array(len);
    out.set(u32(len).concat(str4(type)), 0);
    var o = 8;
    parts.forEach(function (p) { out.set(p, o); o += p.length; });
    return out;
  }
  function muxMp4(samples, desc, W, H, fps) {
    var TS = fps * 100, DUR = 100, n = samples.length, ms = Math.round((n / fps) * 1000);
    var matrix = [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0x40, 0, 0];
    var zero = function (k) { return new Array(k).fill(0); };
    var ftyp = box("ftyp", str4("isom"), u32(512), str4("isom"), str4("iso2"), str4("avc1"), str4("mp41"));
    function moov(offset) {
      var mvhd = box("mvhd", u32(0), u32(0), u32(0), u32(1000), u32(ms), u32(0x10000), u16b(0x100), zero(10), matrix, zero(24), u32(2));
      var tkhd = box("tkhd", u32(3), u32(0), u32(0), u32(1), u32(0), u32(ms), zero(8), u16b(0), u16b(0), u16b(0), u16b(0), matrix, u32(W << 16), u32(H << 16));
      var mdhd = box("mdhd", u32(0), u32(0), u32(0), u32(TS), u32(n * DUR), u16b(0x55c4), u16b(0));
      var hdlr = box("hdlr", u32(0), u32(0), str4("vide"), zero(12), [86, 0]);
      var vmhd = box("vmhd", u32(1), zero(8));
      var dinf = box("dinf", box("dref", u32(0), u32(1), box("url ", u32(1))));
      var avc1 = box("avc1", zero(6), u16b(1), zero(16), u16b(W), u16b(H), u32(0x480000), u32(0x480000), u32(0), u16b(1), zero(32), u16b(0x18), u16b(0xffff), box("avcC", new Uint8Array(desc)));
      var stsd = box("stsd", u32(0), u32(1), avc1);
      var stts = box("stts", u32(0), u32(1), u32(n), u32(DUR));
      var keys = [];
      samples.forEach(function (s, i) { if (s.key) keys = keys.concat(u32(i + 1)); });
      var stss = box("stss", u32(0), u32(keys.length / 4), keys);
      var stsc = box("stsc", u32(0), u32(1), u32(1), u32(n), u32(1));
      var sizes = [];
      samples.forEach(function (s) { sizes = sizes.concat(u32(s.data.length)); });
      var stsz = box("stsz", u32(0), u32(0), u32(n), sizes);
      var stco = box("stco", u32(0), u32(1), u32(offset));
      var stbl = box("stbl", stsd, stts, stss, stsc, stsz, stco);
      var minf = box("minf", vmhd, dinf, stbl);
      var mdia = box("mdia", mdhd, hdlr, minf);
      return box("moov", mvhd, box("trak", tkhd, mdia));
    }
    var moovLen = moov(0).length, mdatLen = 8 + samples.reduce(function (a, s) { return a + s.data.length; }, 0);
    var head = moov(ftyp.length + moovLen + 8), mdat = new Uint8Array(mdatLen);
    mdat.set(u32(mdatLen).concat(str4("mdat")), 0);
    var off = 8;
    samples.forEach(function (s) { mdat.set(s.data, off); off += s.data.length; });
    return new Blob([ftyp, head, mdat], { type: "video/mp4" });
  }

  async function recordVideoFast(card, o) {
    if (!window.VideoEncoder || !window.VideoFrame) throw new Error("Sin WebCodecs");
    var fps = 24, n = Math.round(fps * (o.seconds || 8)), side = o.side || "front";
    var cfg = { codec: "avc1.42001f", width: VW, height: VH, bitrate: 3000000, framerate: fps, avc: { format: "avc" } };
    var sup = await VideoEncoder.isConfigSupported(cfg);
    if (!sup || !sup.supported) throw new Error("Codec no disponible");
    var samples = [], desc = null, failure = null;
    var enc = new VideoEncoder({
      output: function (chunk, meta) {
        if (meta && meta.decoderConfig && meta.decoderConfig.description && !desc) desc = new Uint8Array(meta.decoderConfig.description).slice();
        var data = new Uint8Array(chunk.byteLength);
        chunk.copyTo(data);
        samples.push({ data: data, key: chunk.type === "key" });
      },
      error: function (e) { failure = e; }
    });
    enc.configure(cfg);
    var c = mk(VW, VH), x = c.getContext("2d");
    for (var i = 0; i < n; i++) {
      if (failure) throw failure;
      dibujarVideo(x, card, side, i / fps);
      var frame = new VideoFrame(c, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) });
      enc.encode(frame, { keyFrame: i % 48 === 0 });
      frame.close();
      while (enc.encodeQueueSize > 6) await tick();
      if (i % 6 === 5) { if (o.onProgress) o.onProgress(i / n); await tick(); }
    }
    await enc.flush(); enc.close();
    if (failure || !desc || samples.length < n / 2) throw failure || new Error("Video incompleto");
    return muxMp4(samples, desc, VW, VH, fps);
  }

  async function recordVideo(card, o) {
    o = o || {};
    await esperarArte();
    try { return await recordVideoFast(card, o); }
    catch (e) { if (o.onProgress) o.onProgress(0); return recordVideoLive(card, o); }
  }

  function nombre(side, blob) {
    var t = (blob && blob.type) || "", ext = /gif/.test(t) ? "gif" : /mp4/.test(t) ? "mp4" : /webm/.test(t) ? "webm" : /jpeg/.test(t) ? "jpg" : "png";
    return "free-spirits-cumple-ca7riel-" + (side === "back" ? "reverso" : "frente") + "." + ext;
  }
  function bajar(file) {
    var url = URL.createObjectURL(file.blob), a = document.createElement("a");
    a.href = url; a.download = file.name; a.style.display = "none";
    document.body.appendChild(a); a.click();
    setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 60000);
  }
  function verImagenes(files) {
    var urls = files.map(function (f) { return URL.createObjectURL(f.blob); }), ov = document.createElement("div");
    ov.className = "image-view";
    ov.innerHTML = '<div class="imgs">' + urls.map(function (u) { return '<img src="' + u + '" alt="Tu carta" />'; }).join("") + "</div><div>Mantén presionada cada imagen<br />y elige «Guardar» o «Descargar imagen»</div><button class=\"fs-btn\" type=\"button\">Cerrar</button>";
    ov.querySelector("button").onclick = function () { ov.remove(); urls.forEach(function (u) { URL.revokeObjectURL(u); }); };
    document.body.appendChild(ov);
  }
  function entregar(files, msg, ok) {
    var names = files.length > 1 ? "Frente y reverso" : "Archivo";
    var list = files.map(function (f) { return new File([f.blob], f.name, { type: f.blob.type }); });
    if (isIOS) {
      if (navigator.canShare && navigator.canShare({ files: list }))
        navigator.share({ files: list }).then(function () { ok(names + " enviados al menú de guardado"); }).catch(function (e) { if (e && e.name === "AbortError") msg.textContent = ""; else verImagenes(files); });
      else verImagenes(files);
      return;
    }
    files.forEach(function (f, i) { setTimeout(function () { bajar(f); }, i * 600); });
    if (isAndroid) {
      msg.className = "msg ok";
      msg.innerHTML = "✓ Descargando… ¿no aparecen en tu galería? <u style=\"cursor:pointer\">Ver imágenes</u>";
      msg.querySelector("u").onclick = function () { verImagenes(files); };
    } else ok("Guardados en tus descargas: " + names.toLowerCase());
  }
  function compartirUno(file, card, msg, ok) {
    var f = new File([file.blob], file.name, { type: file.blob.type }), data = { files: [f], title: "Mi carta Free Spirits", text: "¡Soy espíritu libre! " + (card.serial || "") };
    if (navigator.canShare && navigator.canShare(data)) {
      navigator.share(data).then(function () { ok("Listo para compartir"); }).catch(function (e) { if (e && e.name === "AbortError") msg.textContent = ""; else { bajar(file); ok("Guardado en tus descargas"); } });
      return;
    }
    bajar(file);
    ok("Guardado en tus descargas: súbelo a tu historia");
  }

  function conectar(card, o) {
    var saveBtn = o.save, shareBtn = o.share, msg = o.msg, root = o.root || document.body;
    if (!msg) { msg = document.createElement("div"); msg.className = "msg"; shareBtn.parentNode.appendChild(msg); }
    var ready = {}, failed = {}, vprog = 0, muerto = false, cola = Promise.resolve();
    var vivo = function () { return !muerto && document.body.contains(saveBtn); };
    function preparar(key, hacer) {
      cola = cola.then(async function () {
        if (!vivo()) return;
        try { ready[key] = await hacer(); } catch (e) { failed[key] = true; }
        if (vivo()) refrescar();
      });
    }
    var lado = function () { return (o.side && o.side()) === "back" ? "back" : "front"; };
    preparar("jpg-front", function () { return jpg(card, "front"); });
    preparar("jpg-back", function () { return jpg(card, "back"); });
    if (videoSupported()) preparar("video", function () { return recordVideo(card, { side: "front", seconds: 8, onProgress: function (v) { vprog = v; if (vivo()) refrescar(); } }); });
    else failed.video = true;
    preparar("gif-front", function () { return toGif(card, { side: "front" }); });
    preparar("gif-back", function () { return toGif(card, { side: "back" }); });

    var KINDS = { jpg: { label: "JPG · imagen", keys: ["jpg-front", "jpg-back"] }, gif: { label: "GIF · se mueve", keys: ["gif-front", "gif-back"] } };
    var tiene = function (keys) { return keys.every(function (k) { return ready[k]; }); };
    var roto = function (keys) { return keys.some(function (k) { return failed[k]; }); };

    var hoja = document.createElement("div");
    hoja.style.cssText = "position:fixed;inset:0;z-index:100000;background:rgba(20,12,32,.6);display:none;align-items:center;justify-content:center;padding:16px;";
    hoja.innerHTML = '<div style="background:#ebe6f7;border:3px solid #4a3a6a;max-width:320px;width:100%;padding:16px;display:flex;flex-direction:column;gap:10px;text-align:center;color:#2b2140;font-family:inherit">' +
      '<b>Tu carta es especial</b><span style="font-size:.85em">Elige una opción<br>Se guardan 2 archivos: frente y reverso</span>' +
      '<button class="fs-btn" data-kind="jpg" type="button"></button><button class="fs-btn" data-kind="gif" type="button"></button>' +
      '<div class="msg"></div><button class="fs-btn ghost" data-cerrar type="button">Cerrar</button></div>';
    root.appendChild(hoja);
    var popMsg = hoja.querySelector(".msg"), abierta = function () { return hoja.style.display !== "none"; };
    var destino = function () { return abierta() ? popMsg : msg; };
    var ok = function (t) { var m = destino(); m.className = "msg ok"; m.textContent = "✓ " + t; };

    function refrescar() {
      Array.prototype.forEach.call(hoja.querySelectorAll("[data-kind]"), function (b) {
        var k = KINDS[b.dataset.kind], listo = tiene(k.keys);
        b.disabled = !listo;
        b.textContent = k.label + (listo ? "" : roto(k.keys) ? " · no disponible" : " · preparando…");
      });
      var video = !failed.video, key = video ? "video" : "jpg-" + lado();
      var listo2 = !!ready[key] || (video && failed.video && !!ready["jpg-" + lado()]);
      shareBtn.disabled = !listo2;
      shareBtn.textContent = listo2 ? "Compartir" : "Preparando para compartir…";
      var pct = listo2 ? 0 : video ? Math.round(vprog * 100) : 0;
      shareBtn.style.background = pct ? "linear-gradient(90deg, #7b5cb8 " + pct + "%, #1b1b1d " + pct + "%)" : "";
    }
    refrescar();
    var timer = setInterval(function () { if (!vivo()) { clearInterval(timer); hoja.remove(); return; } refrescar(); }, 400);

    function guardar(kind) {
      var keys = KINDS[kind].keys;
      if (!tiene(keys)) return;
      entregar(keys.map(function (k, i) { return { blob: ready[k], name: nombre(i ? "back" : "front", ready[k]) }; }), popMsg, ok);
    }
    saveBtn.onclick = function () { popMsg.textContent = ""; hoja.style.display = "flex"; refrescar(); };
    hoja.querySelector("[data-cerrar]").onclick = function () { hoja.style.display = "none"; };
    hoja.addEventListener("click", function (e) { if (e.target === hoja) hoja.style.display = "none"; });
    Array.prototype.forEach.call(hoja.querySelectorAll("[data-kind]"), function (b) { b.onclick = function () { guardar(b.dataset.kind); }; });
    shareBtn.onclick = function () {
      var video = !failed.video, blob = video ? ready.video : ready["jpg-" + lado()];
      if (!blob) return;
      compartirUno({ blob: blob, name: nombre(video ? "front" : lado(), blob) }, card, msg, ok);
    };
    return { destroy: function () { muerto = true; clearInterval(timer); hoja.remove(); shareBtn.style.background = ""; } };
  }

  CE.toGif = toGif; CE.recordVideo = recordVideo; CE.videoSupported = videoSupported; CE.conectar = conectar;
})();
