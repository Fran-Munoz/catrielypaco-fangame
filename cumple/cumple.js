"use strict";

(function () {

  const CFG = {
    abreAt: "2026-12-05T00:00:00-03:00",
    meta: 900,
    velocidad: 14,
    velocidadMax: 36,
    inicioMetros: 42,
    rampaMetros: 650,
    brecha: 0.6,
    golpe: 0.22,
    esquive: 0.035,
    eventoId: "sabado-5-dic",
  };

  const SONIDO = {
    mcfly: { archivo: "sounds/mcfly.wav", volumen: 0.7, desde: 0, hasta: 0 },
    souvenir: { archivo: "sounds/souvenir.wav", volumen: 0.7, desde: 0, hasta: 0 },
    fiumfium: { archivo: "sounds/fiumfium.wav", volumen: 0.1, desde: 0, hasta: 0 },
    salto: { archivo: "sounds/salto.wav", volumen: 0.5 },
    agacharse: { archivo: "sounds/agacharse.wav", volumen: 0.5 },
    choque: { archivo: "sounds/choque.wav", volumen: 0.8 },
    casa: { adelantoPx: 0, musicaBaja: 0.5, musicaSeDetieneA: 1, desvanece: 0.9 },
  };

  const GIRO = { frente: 2, reverso: 3 };

  const W = 320,
    H = 180,
    SS = 4,
    ANCHO_FINAL = 420,
    ALTO_FINAL = 252,
    GY = 130,
    PXM = 9,
    PX = 104;
  const query = new URLSearchParams(location.search);
  const cv = document.getElementById("game");
  const ctx = cv.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const $ = (id) => document.getElementById(id);

  const FONT = {
    A: [".#.", "#.#", "###", "#.#", "#.#"], B: ["##.", "#.#", "##.", "#.#", "##."], C: [".##", "#..", "#..", "#..", ".##"],
    D: ["##.", "#.#", "#.#", "#.#", "##."], E: ["###", "#..", "##.", "#..", "###"], F: ["###", "#..", "##.", "#..", "#.."],
    G: [".##", "#..", "#.#", "#.#", ".##"], H: ["#.#", "#.#", "###", "#.#", "#.#"], I: ["###", ".#.", ".#.", ".#.", "###"],
    J: ["..#", "..#", "..#", "#.#", ".#."], K: ["#.#", "#.#", "##.", "#.#", "#.#"], L: ["#..", "#..", "#..", "#..", "###"],
    M: ["#.#", "###", "###", "#.#", "#.#"], N: ["##.", "#.#", "#.#", "#.#", "#.#"], O: [".#.", "#.#", "#.#", "#.#", ".#."],
    P: ["##.", "#.#", "##.", "#..", "#.."], Q: [".#.", "#.#", "#.#", "##.", ".##"], R: ["##.", "#.#", "##.", "#.#", "#.#"],
    S: [".##", "#..", ".#.", "..#", "##."], T: ["###", ".#.", ".#.", ".#.", ".#."], U: ["#.#", "#.#", "#.#", "#.#", "###"],
    V: ["#.#", "#.#", "#.#", "#.#", ".#."], W: ["#.#", "#.#", "###", "###", "#.#"], X: ["#.#", "#.#", ".#.", "#.#", "#.#"],
    Y: ["#.#", "#.#", ".#.", ".#.", ".#."], Z: ["###", "..#", ".#.", "#..", "###"],
    0: ["###", "#.#", "#.#", "#.#", "###"], 1: [".#.", "##.", ".#.", ".#.", "###"], 2: ["###", "..#", "###", "#..", "###"],
    3: ["###", "..#", "###", "..#", "###"], 4: ["#.#", "#.#", "###", "..#", "..#"], 5: ["###", "#..", "###", "..#", "###"],
    6: ["###", "#..", "###", "#.#", "###"], 7: ["###", "..#", ".#.", ".#.", ".#."], 8: ["###", "#.#", "###", "#.#", "###"],
    9: ["###", "#.#", "###", "..#", "###"], "!": [".#.", ".#.", ".#.", "...", ".#."], ".": ["...", "...", "...", "...", ".#."],
    "-": ["...", "...", "###", "...", "..."], ":": ["...", ".#.", "...", ".#.", "..."], " ": ["...", "...", "...", "...", "..."],
  };
  function text(str, x, y, color, s = 1) {
    ctx.fillStyle = color;
    let cx = x;
    for (const ch of String(str).toUpperCase()) {
      const g = FONT[ch];
      if (g)
        for (let r = 0; r < 5; r++)
          for (let c = 0; c < 3; c++) if (g[r][c] === "#") ctx.fillRect(cx + c * s, y + r * s, s, s);
      cx += 4 * s;
    }
  }
  const textW = (str, s = 1) => String(str).length * 4 * s - s;

  const OUTLINE = "#3a3146";
  const PAL = {
    k: OUTLINE,
    S: "#f0c4a0", s: "#d9a67e",
    H: "#2b201d", h: "#4a3a34",
    K: "#17171d", L: "#4a4756",
    G: "#ffffff", E: "#2d2430",
    B: "#2b2833", b: "#524d60",
    l: "#6a3b14", Y: "#e0a93e",
    X: "#ffffff",
  };

  const CA_TOP = [
    "..HHhHHH..",
    ".HHhHHHHH.",
    ".KLLKKLLK.",
    ".HHSSSSHH.",
    ".SGEGGEGS.",
    "..SSSSSS..",

    ".SBBBBBBS.",
    ".SBbBBBBS.",
    ".SBBBBbBS.",

    ".SYYlYYlS.",
    "..YlYYlY..",
    "..YYlYYY..",
  ];
  const PIES = {
    run0: [".YlY..YYY.", ".YYY..YlY.", ".YYY..YYY.", ".YlY..YYY.", ".YYY..YYY.", ".XXX..XXX."],
    run1: ["..YlYYYY..", "...YYlY...", "...YYYY...", "...YlYY...", "...YYYY...", "...XXXX..."],
    jump: [".YYl..lYY.", "YYY....YYY", "YlY....YlY", "YYY....YYY", "XXX....XXX"],
  };
  const CA_DUCK = CA_TOP.slice(0, 9).concat([".SYYlYYlS.", ".YYlYYlYY.", ".XXX..XXX."]);

  function buildSprite(rows, pal, hit, outline) {
    const w = rows[0].length, h = rows.length;
    const c = document.createElement("canvas");
    c.width = w + 2; c.height = h + 2;
    const g = c.getContext("2d");
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h || rows[y][x] === "." ? null : rows[y][x]);
    g.fillStyle = hit ? "#ff6b6b" : outline || OUTLINE;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (!at(x, y)) continue;
        [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => { if (!at(x + dx, y + dy)) g.fillRect(x + 1 + dx, y + 1 + dy, 1, 1); });
      }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const ch = at(x, y);
        if (!ch) continue;
        g.fillStyle = hit ? "#ffb4b4" : pal[ch] || "#f0f";
        g.fillRect(x + 1, y + 1, 1, 1);
      }
    return c;
  }
  const mk = (rows, hit) => buildSprite(rows, PAL, hit);
  const CA = {
    run0: mk(CA_TOP.concat(PIES.run0)), run1: mk(CA_TOP.concat(PIES.run1)), jump: mk(CA_TOP.concat(PIES.jump)), duck: mk(CA_DUCK),
  };
  const CA_HIT = { run0: mk(CA_TOP.concat(PIES.run0), true), run1: mk(CA_TOP.concat(PIES.run1), true), jump: mk(CA_TOP.concat(PIES.jump), true), duck: mk(CA_DUCK, true) };

  function drawCa(x, feet, pose, t, hurt) {

    const blink = hurt && Math.floor(t * 14) % 2 === 0;
    const set = blink ? CA_HIT : CA;
    const k = pose === "duck" ? "duck" : pose === "jump" ? "jump" : Math.floor(t * 9) % 2 ? "run1" : "run0";
    const sp = set[k];
    const bob = pose === "run" && Math.floor(t * 9) % 2 ? -2 : 0;
    ctx.drawImage(sp, Math.round(x - sp.width), Math.round(feet - sp.height * 2 + 2 + bob), sp.width * 2, sp.height * 2);
  }

  const BASE = { S: "#f2c9a0", E: "#2d2430", p: "#f3a0a6", W: "#ffffff", w: "#d3d9e3", B: "#d8b878", F: "#8a5a3c" };
  const FEETS = ["..F....F..", "...F..F..."];
  const GIRL = [
    "..HHHHHH..", ".HHLHHHHH.", "HHHHHHHHHH", "HHSSSSSSHH", "HSSESSESSH",
    "HHpSSSSpHH", "HHHSRRSHHH", ".HHSSSSHH.", "..SDDDDS..", ".SDDDDDDS.",
    ".SDdDDdDS.", "..DDDDDD..", ".DDdDDdDD.", "DDDDDDDDDD", "..SS..SS..",
  ];
  const PHOTO = [
    "..HHHHHH..", ".HHHHHHHH.", ".HSSSSSSH.", "CCCCCCCCCC", "CcLLLLLLcC",
    "CcLWLLLLcC", "CcLLLLLLcC", "CCCCCCCCCC", ".TTTTTTTT.", "STTTTTTTTS",
    "SSTTTTTTSS", ".TTTTTTTT.", ".PPPPPPPP.", "..PP..PP..", "..PP..PP..",
  ];
  const FANS = [
    { rows: GIRL, pal: { H: "#f0d27a", L: "#fff4bf", D: "#ff4fa3", d: "#c9327f", R: "#d9322b", F: "#ffd34d" }, gear: "phone", shirt: "#ff4fa3" },
    { rows: PHOTO, pal: { H: "#5a3a22", C: "#2a2a30", c: "#4a4a55", L: "#6ab4e0", T: "#3fb59a", P: "#c9b98e", F: "#8a5a3c" }, gear: "none", shirt: "#3fb59a" },
    { rows: GIRL, pal: { H: "#ff7ac8", L: "#ffc2e6", D: "#5be3ff", d: "#2fa6c4", R: "#d9322b", F: "#ff4fa3" }, gear: "sign", shirt: "#5be3ff" },
    { rows: GIRL, pal: { H: "#2a1a22", L: "#5a3a44", D: "#ffd34d", d: "#c99a1f", R: "#c8352b", F: "#2a1a22" }, gear: "phone", shirt: "#ffd34d" },
  ].map((f) => ({ ...f, sp: FEETS.map((ft) => buildSprite(f.rows.concat([ft]), { ...BASE, ...f.pal })) }));
  function drawFan(f, x, feet, t, i) {

    const phase = t * 13 + i * 1.7;
    const sp = f.sp[Math.floor(phase / 1.6) % 2 ? 1 : 0];
    const bob = Math.floor(phase / 1.6) % 2 ? -2 : 0;
    const top = Math.round(feet - sp.height * 2 + 2 + bob);
    ctx.drawImage(sp, Math.round(x), top, sp.width * 2, sp.height * 2);
    if (f.gear === "none") return;

    const up = top + 8 + Math.round(Math.sin(phase * 0.7) * 2);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x + 19, up, 6, 12);
    ctx.fillStyle = f.shirt;
    ctx.fillRect(x + 20, up + 1, 4, 8);
    ctx.fillStyle = PAL.S;
    ctx.fillRect(x + 20, up - 3, 4, 4);
    if (f.gear === "phone") {
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(x + 20, up - 13, 7, 11);
      ctx.fillStyle = Math.floor(t * 6 + i) % 3 === 0 ? "#ffffff" : "#9fd6f0";
      ctx.fillRect(x + 21, up - 12, 5, 9);
    } else {
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(x + 14, up - 20, 17, 14);
      ctx.fillStyle = "#fff";
      ctx.fillRect(x + 15, up - 19, 15, 12);
      heart(x + 20, up - 16, "#e0245e");
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(x + 21, up - 6, 2, 4);
    }
  }
  function heart(x, y, c) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, 2, 2);
    ctx.fillRect(x + 4, y, 2, 2);
    ctx.fillRect(x - 1 + 1, y + 1, 6, 2);
    ctx.fillRect(x + 1, y + 3, 4, 1);
    ctx.fillRect(x + 2, y + 4, 2, 1);
  }

  const CA_SENTADO = CA_TOP.slice(0, 5).concat([
    "..SMSSMS..",
    "..SSMMSS..",
    ".SBBBBBBS.", ".SBbBBBBS.", ".SBBBBbBS.",
    ".SYYlYYlS.", ".YYlYYlYY.", ".YlYYYYlY.",
    "..YYl.lYY.", "..YlY.YYY.", "..YYY.YlY.", "..XXX.XXX.",
  ]);
  const NOVIA = [
    "..YYYYYY..", ".YYYYyYYY.", "YYYYyyYYYY", "YYSSSSSSYY", "YSSESSESSY",
    "YYpSMMSpYY", "YY.SSSS.YY", "YYGGzzGGYY", "YYGGzzGGYY", ".GGgzzgGG.",
    ".gGGzzGGg.", ".GGGzzGGG.", "..DDDDDD..", "..DDddDD..", "..DD..DD..",
    "..DD..DD..", "..WW..WW..",
  ];

  const GATO = [
    "KK......KK", "KPK....KPK", "KPPKKKKPPK", "KKKKKKKKKK", "KYEKKKKEYK",
    "WKKKNNKKKW", ".KKKKKKKK.", "..KKKKKK..", "..KKJJKK..", ".KKKJJKKK.",
    ".KKKKKKKK.", ".KKKKKKKK.", ".KKKKKKKK.", ".KJK..KJK.", "..KK..KK..",
  ];
  const GATO_TIGRE = [
    "TT......TT", "TPT....TPT", "TPPTtTtPPT", "TtTTTTTTtT", "TYETTTTETY",
    "WTTTNNTTTW", ".TtCSCSCT.", "..TTtTTT..", "..TtTTtT..", ".TTTtTTtT.",
    ".TtTTTTTT.", ".TTtTTtTT.", ".TTTTTTTT.", ".TJT..TJT.", "..TT..TT..",
  ];

  const GATO_ACOSTADO = [
    "..TT......TT..", "..TPT....TPT..", "..TPPTtTtPPT..", "..TtTTTTTTtT..", "..TYETTTTETY..",
    "..WTTTNNTTTW..", "...TtCSCSCT...", ".TTtTTTTTTtTT.", "TtTTTtTTTTtTTT", "TTJTTTTTTTTJTT",
  ];
  const PAL_SOFA = { ...PAL, Y: "#e0a93e", l: "#6a3b14", S: "#f0c4a0", M: "#9a4a44", E: "#2d2430", G: "#ffffff" };
  const SP_SENTADO = buildSprite(CA_SENTADO, PAL_SOFA);
  const SP_NOVIA = buildSprite(NOVIA, { Y: "#f0d27a", y: "#d9b45a", S: "#f3d0b5", E: "#2d2430", p: "#f3a0a6", M: "#9a4a44", G: "#a3a9b4", g: "#848a96", z: "#dfe2ea", D: "#5a6a8a", d: "#4a5876", W: "#ece7dc" });
  const SP_GATO = buildSprite(GATO, { K: "#3e3c48", J: "#6a667a", P: "#c98a8a", N: "#e0a0a0", W: "#c9ccd6", Y: "#f0c84a", E: "#15131a" }, false, "#15131a");
  const SP_TIGRE = buildSprite(GATO_TIGRE, { T: "#9a7a58", t: "#4a3a2c", J: "#b89a78", P: "#c98a8a", N: "#e0a0a0", W: "#e6e2d8", Y: "#f0c84a", E: "#15131a", C: "#17171d", S: "#d3d6de" }, false, "#2a2018");

  const SP_TIGRE_AC = buildSprite(GATO_ACOSTADO, { T: "#9a7a58", t: "#4a3a2c", J: "#b89a78", P: "#c98a8a", N: "#e0a0a0", W: "#e6e2d8", Y: "#f0c84a", E: "#15131a", C: "#17171d", S: "#d3d6de" }, false, "#2a2018");
  const SP_GATO_AC = buildSprite(GATO_ACOSTADO, { T: "#3e3c48", t: "#34323c", J: "#6a667a", P: "#c98a8a", N: "#e0a0a0", W: "#c9ccd6", Y: "#f0c84a", E: "#15131a", C: "#3e3c48", S: "#3e3c48" }, false, "#15131a");

  function gatoLadeado(sp, x, base, k, dx, dy) {
    const h = 7, y = base - sp.height * k;
    ctx.drawImage(sp, 0, h, sp.width, sp.height - h, x, y + h * k, sp.width * k, (sp.height - h) * k);
    ctx.drawImage(sp, 0, 0, sp.width, h, x + dx, y + dy, sp.width * k, h * k);
  }
  function drawSofa(t) {
    const O = OUTLINE;
    const HV = ALTO_FINAL, AN = ANCHO_FINAL, DX = (AN - W) / 2;
    ctx.save();
    ctx.translate(DX, 0);

    ctx.fillStyle = "#dcd8e4"; ctx.fillRect(-DX, 0, AN, 98);
    ctx.fillStyle = "#d1ccdc"; for (let x = -DX; x < W + DX; x += 40) ctx.fillRect(x, 0, 1, 90);
    ctx.fillStyle = "#b9b3c9"; ctx.fillRect(-DX, 90, AN, 8);
    ctx.fillStyle = "#a8805a"; ctx.fillRect(-DX, 98, AN, HV - 98);
    ctx.fillStyle = "#946e4a"; for (let y = 106; y < HV; y += 12) ctx.fillRect(-DX, y, AN, 1);
    ctx.fillStyle = "#8a6444"; for (let y = 98; y < HV; y += 12) for (let x = -DX + (((y / 12) % 2) * 20); x < W + DX; x += 40) ctx.fillRect(x, y, 1, 8);

    ctx.fillStyle = O; ctx.fillRect(12, 16, 62, 58);
    ctx.fillStyle = "#1d1747"; ctx.fillRect(14, 18, 58, 54);
    ctx.fillStyle = "#fff"; [[22, 26], [46, 34], [60, 24], [30, 52], [56, 58]].forEach(([x, y]) => ctx.fillRect(x, y, 1, 1));
    ctx.fillStyle = "#fff6c8"; ctx.fillRect(52, 24, 9, 9); ctx.fillStyle = "#1d1747"; ctx.fillRect(55, 24, 7, 7);
    ctx.fillStyle = O; ctx.fillRect(42, 18, 2, 54); ctx.fillRect(14, 44, 58, 2);
    ctx.fillStyle = "#f3a0a6"; ctx.fillRect(6, 12, 12, 66); ctx.fillRect(68, 12, 12, 66);
    ctx.fillStyle = "#d9737a"; ctx.fillRect(10, 12, 2, 66); ctx.fillRect(72, 12, 2, 66);
    ctx.fillStyle = O; ctx.fillRect(4, 10, 78, 3);

    ctx.fillStyle = O; ctx.fillRect(292, 40, 3, 62); ctx.fillRect(286, 100, 15, 3);
    ctx.fillStyle = "rgba(255,233,168,.20)"; ctx.fillRect(270, 28, 44, 72);
    ctx.fillStyle = O; ctx.fillRect(282, 26, 24, 18); ctx.fillStyle = "#ffe9a8"; ctx.fillRect(284, 28, 20, 14);

    [["#ee6aae", 258, 30], ["#cbbbee", 270, 24], ["#7b5cb8", 250, 40]].forEach(([c, x, y], i) => {
      const by = y + Math.round(Math.sin(t * 1.6 + i * 2) * 1.5);
      ctx.fillStyle = O; ctx.fillRect(x - 1, by - 1, 12, 14);
      ctx.fillStyle = c; ctx.fillRect(x, by, 10, 12);
      ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.fillRect(x + 2, by + 2, 2, 3);
      ctx.fillStyle = "#b09a78"; ctx.fillRect(x + 5, by + 12, 1, 22);
    });

    const tit = "FELIZ CUMPLE CA7RIEL";
    ctx.fillStyle = O; ctx.fillRect(160 - textW(tit, 2) / 2 - 7, 4, textW(tit, 2) + 14, 19);
    ctx.fillStyle = "#7b5cb8"; ctx.fillRect(160 - textW(tit, 2) / 2 - 5, 6, textW(tit, 2) + 10, 15);
    ctx.fillStyle = "#ee6aae"; ctx.fillRect(160 - textW(tit, 2) / 2 - 5, 19, textW(tit, 2) + 10, 2);
    text(tit, 160 - textW(tit, 2) / 2, 9, "#fff", 2);

    ctx.save();
    ctx.translate(160, 156); ctx.scale(1.25, 1.25); ctx.translate(-160, -124);

    ctx.fillStyle = O; ctx.fillRect(40, 98, 240, 22);
    ctx.fillStyle = "#c98a8a"; ctx.fillRect(42, 100, 236, 18);
    ctx.fillStyle = "#e8c0a8"; for (let x = 46; x < 276; x += 12) ctx.fillRect(x, 104, 6, 2), ctx.fillRect(x + 6, 112, 6, 2);

    const SX = 36, SW = 248;
    ctx.fillStyle = O; ctx.fillRect(SX, 58, SW, 52); ctx.fillRect(SX + 2, 56, SW - 4, 2);
    ctx.fillStyle = "#8d9a7a"; ctx.fillRect(SX + 2, 60, SW - 4, 48);
    ctx.fillStyle = "#a0ad8e"; for (const bx of [SX + 14, SX + 76, SX + 138]) ctx.fillRect(bx, 62, 56, 3);
    ctx.fillStyle = "#7d8a6a"; for (const bx of [SX + 70, SX + 132]) ctx.fillRect(bx, 62, 2, 28);

    for (const ax of [SX - 14, SX + SW - 12]) {
      ctx.fillStyle = O; ctx.fillRect(ax, 74, 26, 40); ctx.fillRect(ax + 2, 72, 22, 2);
      ctx.fillStyle = "#7d8a6a"; ctx.fillRect(ax + 2, 76, 22, 36);
      ctx.fillStyle = "#a0ad8e"; ctx.fillRect(ax + 2, 76, 22, 4);
    }

    ctx.fillStyle = O; ctx.fillRect(SX + 8, 92, SW - 16, 22);
    ctx.fillStyle = "#98a586"; ctx.fillRect(SX + 10, 94, SW - 20, 14);
    ctx.fillStyle = "#b0bd9e"; ctx.fillRect(SX + 10, 94, SW - 20, 3);
    ctx.fillStyle = "#66724f"; ctx.fillRect(SX + 10, 108, SW - 20, 5);
    ctx.fillStyle = "#7d8a6a"; ctx.fillRect(SX + SW / 2 - 1, 97, 2, 11);
    ctx.fillStyle = "#6a4a2e"; for (const lx of [SX + 4, SX + SW - 12]) ctx.fillRect(lx, 114, 8, 6);

    const K = 4;
    const sw = SP_SENTADO.width * K, sh = SP_SENTADO.height * K;
    const cx = 126, nx = 178;
    const y0 = 112 - sh + Math.round(Math.sin(t * 2) * 0.6);
    function partido(sp, x, y, dxCab, dyCab) {

      ctx.drawImage(sp, 0, 8, sp.width, sp.height - 8, x, y + 8 * K, sw, sh - 8 * K);
      ctx.drawImage(sp, 0, 0, sp.width, 8, x + dxCab, y + dyCab, sw, 8 * K);
    }

    gatoLadeado(SP_GATO, 70, 110, 3, -3, 3);
    partido(SP_SENTADO, cx - sw / 2, y0, 4, 3);
    partido(SP_NOVIA, nx - sw / 2, y0, -4, 4);

    {
      const x = 5, O2 = O, W1 = "#f6f3ec", W2 = "#d8d3c8", GR = "#c9ccd6", DK = "#3a2e26";

      ctx.fillStyle = O2; ctx.fillRect(x + 11, 110, 3, 8); ctx.fillRect(x + 4, 117, 17, 2); ctx.fillRect(x + 5, 113, 2, 5); ctx.fillRect(x + 18, 113, 2, 5);

      for (const [nx2, top] of [[x + 4, 40], [x + 14, 52]]) {
        ctx.fillStyle = O2; ctx.fillRect(nx2 - 1, top, 7, 90 - top);
        ctx.fillStyle = DK; ctx.fillRect(nx2, top + 8, 5, 82 - top);
        ctx.fillStyle = "#e6e2d8"; for (let y = top + 14; y < 84; y += 7) ctx.fillRect(nx2, y, 5, 1);
        ctx.fillStyle = GR; ctx.fillRect(nx2 + 1, top + 8, 1, 82 - top); ctx.fillRect(nx2 + 3, top + 8, 1, 82 - top);
        ctx.fillStyle = O2; ctx.fillRect(nx2 - 2, top - 2, 9, 12);
        ctx.fillStyle = W1; ctx.fillRect(nx2 - 1, top - 1, 7, 10);
        ctx.fillStyle = GR; ctx.fillRect(nx2 - 2, top + 1, 1, 2); ctx.fillRect(nx2 - 2, top + 5, 1, 2); ctx.fillRect(nx2 + 6, top + 1, 1, 2); ctx.fillRect(nx2 + 6, top + 5, 1, 2);
      }

      ctx.fillStyle = O2; ctx.fillRect(x - 1, 84, 28, 30); ctx.fillRect(x - 3, 82, 6, 6); ctx.fillRect(x + 22, 82, 6, 6);
      ctx.fillStyle = W1; ctx.fillRect(x, 85, 26, 28); ctx.fillRect(x - 2, 83, 4, 4); ctx.fillRect(x + 23, 83, 4, 4);
      ctx.fillStyle = W2; ctx.fillRect(x + 18, 86, 8, 27); ctx.fillRect(x, 108, 26, 5);
      ctx.fillStyle = O2; ctx.fillRect(x + 4, 91, 14, 3); ctx.fillRect(x + 4, 98, 14, 3);
      ctx.fillStyle = GR; ctx.fillRect(x + 5, 92, 12, 1); ctx.fillRect(x + 5, 99, 12, 1);
      ctx.fillStyle = O2; ctx.fillRect(x + 6, 106, 12, 2);
      ctx.fillStyle = "#e0b13a"; ctx.fillRect(x + 20, 100, 3, 3); ctx.fillRect(x + 20, 106, 3, 3);
    }

    const mm = Math.round((cx + nx) / 2), my = y0 + 11 * K;
    gatoLadeado(SP_TIGRE, 212, 62, 3, 3, 3);

    const hy2 = my + 10;

    ctx.fillStyle = O; ctx.fillRect(mm - 7, hy2 - 5, 14, 10);
    ctx.fillStyle = "#f0c4a0"; ctx.fillRect(mm - 6, hy2 - 4, 6, 8);
    ctx.fillStyle = "#f3d0b5"; ctx.fillRect(mm, hy2 - 4, 6, 8);

    ctx.drawImage(SP_GATO_AC, 214, 110 - SP_GATO_AC.height * 3, SP_GATO_AC.width * 3, SP_GATO_AC.height * 3);

    for (let i = 0; i < 3; i++) {
      const hy = 40 - ((t * 9 + i * 7) % 22);
      heart(mm - 10 + i * 10, Math.round(hy), i % 2 ? "#ffd98a" : "#f3a0a6");
    }
    ctx.restore();

    if (HV > H) {
      const R = (col, x, y, w, h) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };

      ctx.save(); ctx.translate(-48, -30);
      R(O, 10, 196, 26, 30); R("#c98a6a", 12, 198, 22, 26); R("#a86f52", 12, 198, 22, 4); R("#8a5a42", 12, 220, 22, 4);
      R("#5f7f4a", 22, 168, 3, 28); R("#5f7f4a", 16, 176, 3, 20); R("#5f7f4a", 29, 174, 3, 22);
      R(O, 12, 160, 14, 10); R("#7fa05f", 13, 161, 12, 8); R(O, 26, 166, 14, 10); R("#8fb06f", 27, 167, 12, 8); R(O, 4, 172, 14, 10); R("#6f9050", 5, 173, 12, 8);
      ctx.restore();
      ctx.save(); ctx.translate(-4, 12);
      R(O, -34, 192, 14, 12); R(O, -36, 194, 18, 8); R("#f3a0a6", -34, 194, 14, 8); R("#f3a0a6", -32, 192, 10, 12); R("#d9737a", -32, 197, 10, 1); R("#d9737a", -30, 194, 1, 8); R("#d9737a", -22, 202, 14, 1);
      R(O, -34, 214, 28, 12); R("#66a0c8", -32, 216, 24, 8); R("#ffd98a", -28, 214, 14, 3); R("#4a7ea0", -32, 222, 24, 2);
      R(O, -4, 206, 12, 7); R("#b8b0b8", -3, 207, 10, 5); R("#f3a0a6", -5, 205, 3, 3); R("#8c848c", 7, 209, 7, 1);
      ctx.restore();

      ctx.save(); ctx.translate(22, 0);
      R(O, 312, 202, 34, 24); R("#7b5cb8", 314, 204, 30, 20); R("#ee6aae", 327, 204, 4, 20); R("#ee6aae", 314, 213, 30, 4);
      R(O, 318, 190, 22, 14); R("#cbbbee", 320, 192, 18, 10); R("#ee6aae", 328, 192, 3, 10); R("#ee6aae", 320, 196, 18, 2);
      ctx.restore();

      ctx.save(); ctx.translate(52 + 299, -26 + 214);
      const K = 1.15;
      const RS = (col, x, y, w, h) => { const x1 = Math.round((x - 299) * K), y1 = Math.round((y - 214) * K), x2 = Math.round((x + w - 299) * K), y2 = Math.round((y + h - 214) * K); R(col, x1, y1, Math.max(1, x2 - x1), Math.max(1, y2 - y1)); };
      {
        const w = Math.round(Math.sin(t * 5) * 1.5);
        const SH = "#3a3f6b", PL = "#e0b89a";
        const P = [
          ["#2a2a35", 294, 190, 5, 24], ["#2a2a35", 300, 190, 5, 24], ["#1b1b1d", 293, 212, 7, 4], ["#1b1b1d", 300, 212, 7, 4],
          [SH, 293, 156, 12, 36],
          [SH, 291, 152 + w, 3, 7], [SH, 289, 146 + w, 3, 7], [SH, 287, 140 + w, 3, 7],
          [SH, 305, 152 + w, 3, 7], [SH, 307, 146 + w, 3, 7], [SH, 309, 140 + w, 3, 7],
          [PL, 285, 134 + w, 4, 6], [PL, 310, 134 + w, 4, 6],
          [PL, 296, 152, 6, 5],
          [PL, 293, 141, 12, 12],
          ["#d8d4cc", 290, 141, 3, 8], ["#d8d4cc", 305, 141, 3, 8],
          ["#2b3a67", 294, 134, 10, 6], ["#2b3a67", 291, 139, 15, 3],
        ];
        P.forEach(([, x, y, ww, hh]) => RS(O, x - 1, y - 1, ww + 2, hh + 2));
        P.forEach(([col, x, y, ww, hh]) => RS(col, x, y, ww, hh));
        RS("#d9ae8e", 297, 157, 4, 33);
        RS("#6b6fa0", 294, 160, 2, 2); RS("#6b6fa0", 302, 168, 2, 2); RS("#6b6fa0", 295, 177, 2, 2); RS("#6b6fa0", 303, 183, 2, 2); RS("#6b6fa0", 302, 159, 2, 2);
        RS("#c8c8d0", 296, 157, 1, 8); RS("#c8c8d0", 301, 157, 1, 8); RS("#c8c8d0", 297, 165, 1, 5); RS("#c8c8d0", 300, 165, 1, 5); RS("#e0c060", 298, 170, 2, 3);
        RS("#1b1b1d", 293, 145, 12, 3); RS("#6a7088", 294, 145, 2, 1); RS("#6a7088", 300, 145, 2, 1);
        RS("#b87a6a", 297, 150, 4, 1);
        RS("#f4f4f4", 301, 150, 6, 1); RS("#f08040", 307, 150, 1, 1);
      }
      ctx.restore();

      [[10, 150, "#f3a0a6"], [188, 154, "#cbbbee"], [120, 165, "#ee6aae"], [210, 148, "#7b5cb8"], [44, 150, "#ee6aae"], [262, 160, "#f3a0a6"], [172, 164, "#fff"], [92, 160, "#7b5cb8"], [-20, 160, "#ee6aae"], [300, 170, "#9fd6f0"]].forEach(([x, y, col]) => R(col, x, y, 3, 2));
    }
    ctx.restore();
  }

  const TIPOS = {
    tacho: { k: "suelo", w: 14, h: 17 },
    cono: { k: "suelo", w: 9, h: 13 },
    hidrante: { k: "suelo", w: 10, h: 15 },
    caja: { k: "suelo", w: 22, h: 14 },
    banca: { k: "suelo", w: 26, h: 11 },
    cartel: { k: "alto", w: 38, bottom: 30 },
    ropa: { k: "alto", w: 44, bottom: 30 },
    rama: { k: "alto", w: 40, bottom: 31 },
  };
  function drawObs(o, sx) {
    const T = TIPOS[o.t];
    const x = Math.round(sx);
    if (o.t === "tacho") {
      ctx.fillStyle = PAL.k; ctx.fillRect(x - 1, GY - 17, 16, 18);
      ctx.fillStyle = "#5f7a6a"; ctx.fillRect(x, GY - 15, 14, 15);
      ctx.fillStyle = "#7f9a8a"; ctx.fillRect(x, GY - 15, 3, 15);
      ctx.fillStyle = "#44584d"; ctx.fillRect(x - 1, GY - 17, 16, 3);
      ctx.fillStyle = "#44584d"; for (let i = 3; i < 13; i += 4) ctx.fillRect(x + i, GY - 12, 1, 10);
    } else if (o.t === "cono") {
      ctx.fillStyle = PAL.k; ctx.fillRect(x - 1, GY - 13, 11, 14);
      ctx.fillStyle = "#ff7a1a"; ctx.fillRect(x + 2, GY - 12, 5, 10); ctx.fillRect(x, GY - 3, 9, 3);
      ctx.fillStyle = "#fff"; ctx.fillRect(x + 2, GY - 8, 5, 2);
    } else if (o.t === "hidrante") {
      ctx.fillStyle = PAL.k; ctx.fillRect(x - 1, GY - 15, 12, 16);
      ctx.fillStyle = "#d9322b"; ctx.fillRect(x + 1, GY - 13, 8, 13); ctx.fillRect(x - 1, GY - 9, 12, 4); ctx.fillRect(x + 2, GY - 15, 6, 3);
      ctx.fillStyle = "#ff8a80"; ctx.fillRect(x + 2, GY - 12, 2, 10);
    } else if (o.t === "caja") {
      ctx.fillStyle = PAL.k; ctx.fillRect(x - 1, GY - 14, 24, 15);
      ctx.fillStyle = "#b9824a"; ctx.fillRect(x, GY - 13, 22, 13);
      ctx.fillStyle = "#8a5a2c"; ctx.fillRect(x, GY - 8, 22, 1); ctx.fillRect(x + 10, GY - 13, 2, 13);
      ctx.fillStyle = "#e0b070"; ctx.fillRect(x + 2, GY - 12, 6, 2);
    } else if (o.t === "banca") {
      ctx.fillStyle = PAL.k; ctx.fillRect(x - 1, GY - 11, 28, 12);
      ctx.fillStyle = "#7a4a2c"; ctx.fillRect(x, GY - 11, 26, 4); ctx.fillRect(x + 2, GY - 7, 3, 7); ctx.fillRect(x + 21, GY - 7, 3, 7);
      ctx.fillStyle = "#a8683c"; ctx.fillRect(x, GY - 11, 26, 1);
    } else if (o.t === "cartel") {
      const by = GY - T.bottom, ty = by - 12;
      ctx.fillStyle = "#9a9aae"; ctx.fillRect(x + 4, 0, 1, ty); ctx.fillRect(x + 33, 0, 1, ty);
      ctx.fillStyle = PAL.k; ctx.fillRect(x - 1, ty - 1, 40, 14);
      ctx.fillStyle = "#2a0f4f"; ctx.fillRect(x, ty, 38, 12);
      const lit = Math.floor(o.x / 40 + performance.now() / 300) % 2 === 0;
      text("BAR", x + 6, ty + 3, lit ? "#f3a0a6" : "#e8c25a", 2);
      ctx.fillStyle = "#f3a0a6"; ctx.fillRect(x + 2, ty + 1, 34, 1); ctx.fillRect(x + 2, ty + 10, 34, 1);
    } else if (o.t === "ropa") {
      const by = GY - T.bottom;
      ctx.fillStyle = "#cfcfe0"; ctx.fillRect(x, by - 30, 44, 1);
      ctx.fillStyle = "#9a9aae"; ctx.fillRect(x + 1, 0, 1, by - 30); ctx.fillRect(x + 42, 0, 1, by - 30);
      const cols = ["#f3a0a6", "#9fd6f0", "#e8c25a", "#b6e3a4"];
      for (let i = 0; i < 4; i++) {
        const cx = x + 3 + i * 10, hh = 22 + (i % 2) * 4;
        ctx.fillStyle = PAL.k; ctx.fillRect(cx - 1, by - 31, 9, hh + 2);
        ctx.fillStyle = cols[i]; ctx.fillRect(cx, by - 30, 7, hh);
        ctx.fillStyle = "#fff"; ctx.fillRect(cx + 2, by - 29, 1, 2);
      }
    } else if (o.t === "rama") {
      const by = GY - T.bottom;
      ctx.fillStyle = "#4a3020"; ctx.fillRect(x - 6, 0, 5, by - 10); ctx.fillRect(x - 6, by - 14, 46, 4);
      ctx.fillStyle = PAL.k; ctx.fillRect(x - 6, by - 10, 46, 1);
      const g1 = "#2f7a4a", g2 = "#4ab36a";
      for (let i = 0; i < 9; i++) {
        const lx = x + i * 4 - 2, ly = by - 12 + ((i * 5) % 6);
        ctx.fillStyle = PAL.k; ctx.fillRect(lx - 1, ly - 1, 7, 12 + (i % 3) * 2);
        ctx.fillStyle = i % 2 ? g1 : g2; ctx.fillRect(lx, ly, 5, 10 + (i % 3) * 2);
      }
    }
  }

  function boxOf(o) {
    const T = TIPOS[o.t];
    if (T.k === "suelo") return { x: o.x + 2, w: T.w - 4, y: GY - T.h + 2, h: T.h - 2 };
    return { x: o.x + 2, w: T.w - 4, y: GY - T.bottom - 26, h: 26 };
  }

  function rng(seed) {
    return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  }
  const TILE = 640;
  function makeSkyline() {
    const c = document.createElement("canvas");
    c.width = TILE; c.height = 120;
    const g = c.getContext("2d");
    const r = rng(7);
    let x = 0;
    while (x < TILE) {
      const w = 30 + Math.floor(r() * 36), h = 36 + Math.floor(r() * 66);
      g.fillStyle = r() < 0.5 ? "#1c1840" : "#241d4d";
      g.fillRect(x, 120 - h, w, h);
      for (let wy = 120 - h + 6; wy < 114; wy += 8)
        for (let wx = x + 4; wx < x + w - 4; wx += 7)
          if (r() < 0.42) {
            g.fillStyle = r() < 0.7 ? "#ffd98a" : "#9fd6f0";
            g.fillRect(wx, wy, 3, 4);
          }
      x += w + 2;
    }
    return c;
  }
  function makeShops() {
    const c = document.createElement("canvas");
    c.width = TILE; c.height = 84;
    const g = c.getContext("2d");
    const r = rng(21);
    const names = ["BAR", "CAFE", "PIZZA", "24 H", "KIOSCO", "DISCOS"];
    const cols = ["#f3a0a6", "#9fd6f0", "#e8c25a", "#b6e3a4"];
    let x = 0, n = 0;
    while (x < TILE - 10) {
      const w = Math.min(TILE - x, 70 + Math.floor(r() * 40));
      g.fillStyle = ["#3a2a5e", "#2e2a58", "#4a2f56", "#2a3560"][n % 4];
      g.fillRect(x, 0, w, 84);
      g.fillStyle = "#17122e";
      g.fillRect(x, 0, 2, 84);

      g.fillStyle = cols[n % 4];
      g.fillRect(x + 4, 30, w - 8, 8);
      for (let i = x + 4; i < x + w - 4; i += 8) { g.fillStyle = "#fff"; g.fillRect(i, 30, 4, 8); }

      g.fillStyle = "#ffe9a8";
      g.fillRect(x + 8, 42, w - 34, 30);
      g.fillStyle = "#c9a85a";
      g.fillRect(x + 8, 56, w - 34, 1);
      g.fillStyle = "#1b1640";
      g.fillRect(x + w - 22, 42, 14, 42);

      const nm = names[(n + 2) % names.length];
      g.fillStyle = "#120f2b";
      g.fillRect(x + 6, 14, nm.length * 8 + 6, 12);
      g.fillStyle = cols[(n + 1) % 4];
      let cx = x + 9;
      for (const ch of nm) {
        const gl = FONT[ch];
        if (gl) for (let rr = 0; rr < 5; rr++) for (let cc = 0; cc < 3; cc++) if (gl[rr][cc] === "#") g.fillRect(cx + cc * 2, 17 + rr * 1.6 | 0, 2, 2);
        cx += 8;
      }
      x += w;
      n++;
    }
    return c;
  }
  const SKY = makeSkyline();
  const SHOPS = makeShops();
  const STARS = (() => {
    const r = rng(3), a = [];
    for (let i = 0; i < 46; i++) a.push({ x: r() * W, y: r() * 58, p: r() * 6 });
    return a;
  })();

  function drawBackground(cam, t) {

    const bands = ["#120f2b", "#17133a", "#1d1747", "#261b55", "#33205f", "#4a2a6a"];
    bands.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, i * 18, W, 19); });
    STARS.forEach((s) => { ctx.fillStyle = Math.sin(t * 2 + s.p) > -0.2 ? "#fff" : "#7a74b8"; ctx.fillRect(s.x | 0, s.y | 0, 1, 1); });
    ctx.fillStyle = "#fff6c8"; ctx.fillRect(268, 14, 14, 14);
    ctx.fillStyle = "#e9d98a"; ctx.fillRect(272, 18, 4, 4);

    const ox = -((cam * 0.15) % TILE);
    ctx.drawImage(SKY, ox, 24); ctx.drawImage(SKY, ox + TILE, 24);
    const sx = -((cam * 0.45) % TILE);
    ctx.drawImage(SHOPS, sx, GY - 84 + 2); ctx.drawImage(SHOPS, sx + TILE, GY - 84 + 2);

    const gx = -((cam * 0.45) % 160);
    for (let i = -1; i < 4; i++) {
      const x0 = gx + i * 160;
      for (let k = 0; k <= 12; k++) {
        const x = x0 + k * 13, y = 22 + Math.sin((k / 12) * Math.PI) * 9;
        ctx.fillStyle = ["#f3a0a6", "#e8c25a", "#9fd6f0", "#b6e3a4"][k % 4];
        ctx.fillRect(x | 0, y | 0, 5, 6);
        ctx.fillStyle = PAL.k; ctx.fillRect(x | 0, (y | 0) + 6, 5, 1);
      }
    }

    ctx.fillStyle = "#3b3560"; ctx.fillRect(0, GY, W, 14);
    ctx.fillStyle = "#4d4678"; ctx.fillRect(0, GY, W, 2);
    ctx.fillStyle = "#17122e"; ctx.fillRect(0, GY + 14, W, 2);
    ctx.fillStyle = "#26213f"; ctx.fillRect(0, GY + 16, W, H - GY - 16);
    const dx = -(cam % 48);
    ctx.fillStyle = "#6a6490";
    for (let x = dx; x < W; x += 48) ctx.fillRect(x | 0, GY + 28, 24, 2);
    const jx = -(cam % 28);
    ctx.fillStyle = "#332d52";
    for (let x = jx; x < W; x += 28) ctx.fillRect(x | 0, GY + 4, 1, 10);

    const px = -(cam % 190);
    for (let x = px; x < W + 20; x += 190) {
      ctx.fillStyle = "#17122e"; ctx.fillRect((x | 0) + 6, GY - 70, 3, 70); ctx.fillRect((x | 0) + 6, GY - 70, 14, 3);
      ctx.fillStyle = "#ffe9a8"; ctx.fillRect((x | 0) + 16, GY - 67, 8, 3);
      ctx.fillStyle = "rgba(255,233,168,.10)"; ctx.fillRect((x | 0) - 6, GY - 64, 50, 64);
      ctx.fillStyle = "rgba(255,233,168,.10)"; ctx.fillRect((x | 0) + 2, GY - 64, 34, 64);
    }
  }

  function drawHouse(hx) {

    const x = Math.round(hx) - 46, HW = 104;
    ctx.fillStyle = PAL.k; ctx.fillRect(x - 2, GY - 78, HW + 4, 80);
    ctx.fillStyle = "#f1e3c4"; ctx.fillRect(x, GY - 62, HW, 62);
    ctx.fillStyle = "#c8372d"; ctx.fillRect(x - 6, GY - 78, HW + 12, 8); ctx.fillRect(x - 2, GY - 70, HW + 4, 8);
    ctx.fillStyle = "#9b1d1d"; ctx.fillRect(x - 6, GY - 72, HW + 12, 2);
    ctx.fillStyle = "#ffe9a8"; ctx.fillRect(x + 8, GY - 46, 18, 18); ctx.fillRect(x + HW - 26, GY - 46, 18, 18);
    ctx.fillStyle = "#7a4a2c"; ctx.fillRect(x + 8, GY - 38, 18, 2); ctx.fillRect(x + 16, GY - 46, 2, 18);
    ctx.fillRect(x + HW - 26, GY - 38, 18, 2); ctx.fillRect(x + HW - 18, GY - 46, 2, 18);
    ctx.fillStyle = "#4a3020"; ctx.fillRect(x + 42, GY - 38, 20, 38);
    ctx.fillStyle = "#6a4630"; ctx.fillRect(x + 44, GY - 36, 16, 34);
    ctx.fillStyle = "#e8c25a"; ctx.fillRect(x + 56, GY - 20, 2, 2);

    ctx.fillStyle = PAL.k; ctx.fillRect(x + 1, GY - 66, HW - 2, 15);
    ctx.fillStyle = "#f3a0a6"; ctx.fillRect(x + 2, GY - 65, HW - 4, 13);
    text("FELIZ CUMPLE", x + 4, GY - 62, "#fff", 2);

    const gs = ["#e8c25a", "#9fd6f0", "#f3a0a6", "#b6e3a4"];
    for (let i = 0; i < 4; i++) {
      const bx = x - 14 + i * 8, by = GY - 36 - (i % 2) * 8;
      ctx.fillStyle = PAL.k; ctx.fillRect(bx - 1, by - 1, 10, 12);
      ctx.fillStyle = gs[i]; ctx.fillRect(bx, by, 8, 10);
      ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.fillRect(bx + 1, by + 1, 2, 3);
      ctx.fillStyle = "#cfcfe0"; ctx.fillRect(bx + 4, by + 10, 1, GY - by - 10);
    }
  }

  const MUS = {};
  ["mcfly", "souvenir"].forEach((k) => {
    const c = SONIDO[k], a = new Audio(c.archivo);
    a.preload = "auto"; a.volume = c.volumen; a.loop = !(c.desde > 0);
    a.addEventListener("ended", () => { irA(a, c.desde); sonar(a); });
    MUS[k] = a;
  });
  let pistaActual = "";
  let sinMusica = false;
  function irA(a, t) { try { a.currentTime = t; } catch (e) {} }
  function sonar(a) { const r = a.play(); if (r && r.catch) r.catch(() => {}); }
  function pista(nombre) {
    if (nombre !== pistaActual) {
      Object.entries(MUS).forEach(([k, a]) => { if (k !== nombre) { a.pause(); irA(a, SONIDO[k].desde); } });
      pistaActual = nombre;
    }
    if (nombre) {
      if (sinMusica) irA(MUS[nombre], SONIDO[nombre].desde);
      sinMusica = false;
      MUS[nombre].volume = SONIDO[nombre].volumen;
      if (!document.hidden) sonar(MUS[nombre]);
    }
  }
  const FIU = new Audio(SONIDO.fiumfium.archivo);
  FIU.preload = "auto"; FIU.volume = SONIDO.fiumfium.volumen;
  function fiuRestante() {
    const f = SONIDO.fiumfium;
    if (!(FIU.duration > 0) || !isFinite(FIU.duration)) return 5;
    return (f.hasta > 0 ? Math.min(f.hasta, FIU.duration) : FIU.duration) - Math.max(f.desde, FIU.currentTime);
  }
  function sonarFiu() { irA(FIU, SONIDO.fiumfium.desde); sonar(FIU); }
  function callarFiu() { FIU.pause(); irA(FIU, SONIDO.fiumfium.desde); MUS.mcfly.volume = SONIDO.mcfly.volumen; }
  const EFECTOS = {};
  const NOMBRES_EFECTOS = ["salto", "agacharse", "choque"];
  const AC = window.AudioContext || window.webkitAudioContext;
  const BUFFERS = {};
  let ac = null;
  function iniciarEfectos() {
    if (!AC) return;
    if (!ac) {
      try { ac = new AC(); } catch (e) { ac = null; return; }
      try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
      NOMBRES_EFECTOS.forEach((k) => {
        fetch(SONIDO[k].archivo)
          .then((r) => r.arrayBuffer())
          .then((b) => new Promise((ok, no) => ac.decodeAudioData(b, ok, no)))
          .then((buf) => { BUFFERS[k] = buf; })
          .catch(() => {});
      });
      try {
        const s0 = ac.createBufferSource(), v0 = ac.createGain();
        s0.buffer = ac.createBuffer(1, 1, ac.sampleRate); v0.gain.value = 0;
        s0.connect(v0); v0.connect(ac.destination); s0.start(0);
      } catch (e) {}
    }
    if (ac.state === "suspended") ac.resume().catch(() => {});
  }
  ["pointerdown", "keydown", "touchstart"].forEach((ev) => window.addEventListener(ev, iniciarEfectos, { passive: true }));
  function efecto(k) {
    if (!(SONIDO[k].volumen > 0)) return;
    if (ac && BUFFERS[k] && ac.state === "running") {
      const s = ac.createBufferSource(), v = ac.createGain();
      s.buffer = BUFFERS[k]; v.gain.value = SONIDO[k].volumen;
      s.connect(v); v.connect(ac.destination); s.start(0);
      return;
    }
    const a = EFECTOS[k] || (EFECTOS[k] = new Audio(SONIDO[k].archivo));
    a.volume = SONIDO[k].volumen;
    if (a.currentTime > 0) irA(a, 0);
    sonar(a);
  }
  function reiniciarPista(nombre) {
    const a = MUS[nombre];
    a.pause(); irA(a, SONIDO[nombre].desde);
    sinMusica = false;
  }
  function mezclaCasa(dt) {
    const g = G;
    if (!g || g.fiuT == null) return;
    g.fiuT += dt;
    if (sinMusica) return;
    const c = SONIDO.casa, m = MUS.mcfly;
    if (g.fiuT < c.musicaSeDetieneA) { m.volume = Math.max(0, Math.min(1, c.musicaBaja)); return; }
    const k = (g.fiuT - c.musicaSeDetieneA) / Math.max(0.05, c.desvanece);
    if (k >= 1) { m.pause(); sinMusica = true; }
    else m.volume = Math.max(0, Math.min(1, c.musicaBaja * (1 - k)));
  }
  setInterval(() => {
    Object.entries(MUS).forEach(([k, a]) => { const c = SONIDO[k]; if (c.hasta > 0 && !a.paused && a.currentTime >= c.hasta) irA(a, c.desde); });
    const f = SONIDO.fiumfium;
    if (f.hasta > 0 && !FIU.paused && FIU.currentTime >= f.hasta) FIU.pause();
  }, 40);
  ["pointerdown", "keydown", "touchstart"].forEach((ev) =>
    window.addEventListener(ev, () => { if (pistaActual && !sinMusica && MUS[pistaActual].paused) pista(pistaActual); }, { passive: true })
  );
  document.addEventListener("visibilitychange", () => { if (document.hidden) Object.values(MUS).forEach((a) => a.pause()); else if (pistaActual && !sinMusica) pista(pistaActual); });
  pista("mcfly");

  let G = null;
  let estado = "title";
  const keys = { duck: false };

  function nuevaPartida() {
    callarFiu();
    if (cv.height !== H || cv.width !== W) { cv.width = W; cv.height = H; ctx.imageSmoothingEnabled = false; }
    const r = rng((Math.random() * 1e9) | 0);
    const obs = [];
    let x = 47 * PXM,
      prev = "",
      streak = 0,
      prev2alto = false;
    const fin = (CFG.meta - 24) * PXM;
    while (x < fin) {
      const alto = r() < 0.3 + 0.2 * (x / fin);
      const pool = alto ? ["cartel", "ropa", "rama"] : ["tacho", "cono", "hidrante", "caja", "banca"];
      let t = pool[Math.floor(r() * pool.length)];
      if (t === prev) t = pool[(pool.indexOf(t) + 1) % pool.length];
      prev = t;
      streak = alto ? streak + 1 : 0;
      obs.push({ t, x, done: false, hit: false });
      const prog = x / fin;

      const v = velAt(x / PXM);

      let seg = 1.0 + r() * 0.3 - 0.38 * prog + Math.max(0, 3 - obs.length) * 0.35;
      if (alto) seg += 0.12;
      if (prev2alto) seg += 0.12;
      seg = Math.max(seg, 0.68);
      prev2alto = alto;
      const gap = v * PXM * seg;
      x += gap + TIPOS[t].w;
    }
    G = {
      dist: 0,
      t: 0,
      y: 0, vy: 0,
      pose: "run",
      brecha: CFG.brecha,
      brechaVista: CFG.brecha,
      inv: 0,
      shake: 0,
      lento: 0,
      obs,
      golpes: 0,
      esquives: 0,
      racha: 0,
      avisoR: null,
      aviso: null,
      hito: 0,
      techo: 1,
      confeti: [],
      puertaX: 0,
      px: PX,
      fin: 0,
    };
  }

  function velAt(d) {
    const p = Math.max(0, Math.min(1, (d - CFG.inicioMetros) / CFG.rampaMetros));
    return CFG.velocidad + (CFG.velocidadMax - CFG.velocidad) * p;
  }
  function velocidad() {
    return velAt(G.dist) * (G.lento > 0 ? 0.55 : 1);
  }
  let jumpUntil = 0;
  function luzSalto() {
    const b = $("b-jump");
    if (!b) return;
    b.classList.toggle("on", (estado === "play" && (G.y > 0 || G.vy > 0)) || performance.now() < jumpUntil);
  }
  function saltar() {
    jumpUntil = performance.now() + 220; luzSalto();
    if (estado === "play" && G.y === 0 && G.pose !== "duck") {
      G.vy = 262;
      G.pose = "jump";
      efecto("salto");
    }
  }
  function agachar(on) {
    if (on && !keys.duck && estado === "play") efecto("agacharse");
    keys.duck = on;
    $("b-duck").classList.toggle("on", on);
  }

  function update(dt) {
    const g = G;
    g.t += dt;
    g.inv = Math.max(0, g.inv - dt);
    g.lento = Math.max(0, g.lento - dt);
    g.shake = Math.max(0, g.shake - dt);
    mezclaCasa(dt);

    if (estado === "arriving") {
      g.px = Math.min(g.puertaX - 4, g.px + g.vCasa * dt);
      g.pose = "run";
      if (g.aviso) { g.aviso.t -= dt; if (g.aviso.t <= 0) g.aviso = null; }
      if (g.px >= g.puertaX - 4) {
        g.fin += dt;
        if (g.fin > 0.3 && estado === "arriving") ganar();
      }
      return;
    }
    if (estado !== "play") return;

    if (g.y > 0 || g.vy > 0) {
      g.vy -= 900 * dt;
      g.y += g.vy * dt;
      if (g.y <= 0) { g.y = 0; g.vy = 0; g.pose = keys.duck ? "duck" : "run"; }
    } else g.pose = keys.duck ? "duck" : "run";

    g.dist += velocidad() * dt;
    const cam = g.dist * PXM;

    const alto = g.pose === "duck" ? 24 : 34;
    const pb = { x: PX - 5, w: 10, y: GY - g.y - alto, h: alto - 1 };
    for (const o of g.obs) {
      const sx = o.x - cam;
      if (sx < -60 || sx > W + 10) continue;
      const b = boxOf(o);
      const bx = b.x - cam;
      if (!o.done && bx < pb.x + pb.w && bx + b.w > pb.x && b.y < pb.y + pb.h && b.y + b.h > pb.y) {
        if (g.inv <= 0) {
          o.hit = true;
          g.brecha -= CFG.golpe;
          g.golpes++;
          g.racha = 0;
          g.inv = 1.1;
          g.shake = 0.25;
          g.lento = 0.5;
          setTimeout(() => efecto("choque"), 0);
        }
        o.done = true;
      } else if (!o.done && bx + b.w < pb.x) {
        o.done = true;
        if (!o.hit) {
          g.esquives++;
          g.racha++;
          if (g.racha % 6 === 0) {
            g.brecha = Math.min(g.techo, g.brecha + 0.1);
            g.avisoR = { txt: "RACHA X" + g.racha + "!", t: 1.4, c: "#ffd6ec" };
          }
          g.brecha = Math.min(g.techo, g.brecha + CFG.esquive);
        }
      }
    }

    const pr = g.dist / CFG.meta;

    if (pr > 0.3) g.brecha -= dt * (pr < 0.55 ? 0.009 : pr < 0.75 ? 0.018 : 0.03);
    g.brechaVista += (g.brecha - g.brechaVista) * Math.min(1, dt * 6);
    if (g.brecha <= 0) { perder(); return; }

    const hitos = [[0.15, "VAS BIEN!", 1], [0.3, "LOS FANS SE ACERCAN!", 0.78], [0.55, "LOS FANS CORREN MAS!", 0.62], [0.75, "LOS FANS ACELERAN!", 0.48]];
    if (g.hito < hitos.length && g.dist / CFG.meta >= hitos[g.hito][0]) {
      g.aviso = { txt: hitos[g.hito][1], t: 2.6, c: "#d9cdf2" };
      g.techo = hitos[g.hito][2];
      g.brecha = Math.min(g.brecha, g.techo);
      g.hito++;
    }
    if (g.aviso) { g.aviso.t -= dt; if (g.aviso.t <= 0) g.aviso = null; }
    if (g.avisoR) { g.avisoR.t -= dt; if (g.avisoR.t <= 0) g.avisoR = null; }

    if (g.fiuT == null && CFG.meta * PXM + (PX + 150) - g.dist * PXM - 52 < W + SONIDO.casa.adelantoPx) {
      g.fiuT = 0;
      sonarFiu();
    }

    if (g.dist >= CFG.meta) {
      g.dist = CFG.meta;
      estado = "arriving";
      g.puertaX = PX + 150;
      g.px = PX;
      if (g.fiuT == null) { g.fiuT = 0; sonarFiu(); }
      const dur = Math.min(9, Math.max(3, fiuRestante()));
      g.vCasa = 150 / dur;
      g.aviso = { txt: "LLEGASTE A CASA!", t: dur, c: "#ffd6ec" };
      g.avisoR = null;
    }
  }

  function draw() {
    const g = G;
    const cam = g ? g.dist * PXM : (performance.now() / 1000) * 60;
    const t = g ? g.t : performance.now() / 1000;
    ctx.save();
    if (g && g.shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * 4), Math.round((Math.random() - 0.5) * 3));
    if (g && estado === "won") {

      ctx.scale(SS, SS);
      drawSofa(t);
      for (const c of g.confeti) { ctx.fillStyle = c.c; ctx.fillRect(c.x | 0, c.y | 0, 2, 3); }
      ctx.restore();
      return;
    }
    drawBackground(cam, t);
    if (g) {

      const casaX = CFG.meta * PXM + (PX + 150) - cam;
      if (casaX < W + 60) drawHouse(casaX);
      for (const o of g.obs) {
        const sx = o.x - cam;
        if (sx > -60 && sx < W + 10) drawObs(o, sx);
      }

      const fx = PX - 36 - g.brechaVista * 105;
      if (estado !== "arriving" || g.px < g.puertaX - 30)
        for (let i = FANS.length - 1; i >= 0; i--) drawFan(FANS[i], Math.round(fx - i * 15), GY + 1 + ((i % 2) * 2 - 1), t, i);
      const moving = estado === "play" || estado === "arriving";
      const pose = g.pose;
      const cx = estado === "arriving" ? g.px : PX;
      if (!(estado === "arriving" && g.px >= g.puertaX - 4)) drawCa(cx, GY - g.y, moving ? pose : "run", moving ? t : 0, g.inv > 0);

      for (const c of g.confeti) {
        ctx.fillStyle = c.c;
        ctx.fillRect(c.x | 0, c.y | 0, 2, 3);
      }
      hud();
    }
    ctx.restore();
  }

  function hud() {
    const g = G;
    const resta = Math.max(0, Math.ceil(CFG.meta - g.dist));
    ctx.fillStyle = "rgba(58,49,70,.82)";
    ctx.fillRect(6, 5, 132, 34);
    text("FALTAN " + resta + " M", 10, 9, "#fff", 2);

    ctx.fillStyle = "#3b3560"; ctx.fillRect(10, 23, 124, 4);
    ctx.fillStyle = "#e8c25a"; ctx.fillRect(10, 23, Math.round((124 * g.dist) / CFG.meta), 4);
    ctx.fillStyle = "#f1e3c4"; ctx.fillRect(130, 19, 8, 8); ctx.fillStyle = "#c8372d"; ctx.fillRect(129, 17, 10, 3);

    text("FANS", 10, 30, "#f3a0a6", 1);
    const w = 90, b = Math.max(0, Math.min(1, g.brechaVista));
    ctx.fillStyle = "#3b3560"; ctx.fillRect(34, 30, w, 5);
    const peligro = b < 0.25;
    ctx.fillStyle = peligro ? (Math.floor(g.t * 8) % 2 ? "#ff3b3b" : "#ffb0b0") : b < 0.5 ? "#e8c25a" : "#b6e3a4";
    ctx.fillRect(34, 30, Math.round(w * b), 5);
    heart(129, 29, "#f3a0a6");
    if (g.racha >= 3) text("RACHA X" + g.racha, 10, 42, "#ffd6ec", 1);
    const banner = (a, y) => {
      if (!a) return;
      const w = a.txt.length * 8 - 2, x = Math.round((W - w) / 2);
      ctx.globalAlpha = Math.min(1, a.t * 3);
      ctx.fillStyle = "rgba(43,36,51,.85)"; ctx.fillRect(x - 6, y, w + 12, 16);
      ctx.fillStyle = "#7b5cb8"; ctx.fillRect(x - 6, y + 14, w + 12, 2);
      text(a.txt, x, y + 4, a.c, 2);
      ctx.globalAlpha = 1;
    };
    banner(g.aviso, 46);
    banner(g.avisoR, 68);
  }

  const box = $("box"), panel = $("panel");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function mostrar(html, abajo) {
    box.innerHTML = html;
    panel.classList.toggle("abajo", !!abajo);
    $("wrap").classList.toggle("ganado", !!abajo);
    panel.classList.remove("hidden");
    $("b-duck").style.visibility = $("b-jump").style.visibility = "hidden";
  }
  function ocultar() {
    $("wrap").classList.remove("ganado");
    panel.classList.add("hidden");
    $("b-duck").style.visibility = $("b-jump").style.visibility = "visible";
  }
  const ABRE = CFG.abreAt ? Date.parse(CFG.abreAt) : 0;
  const EN_LOCAL = /^(localhost|127\.|192\.168\.|10\.|\[::1\])/.test(location.hostname);
  const archivado = () => !!(window.FSEventos && FSEventos.archivado("cumple"));
  const abierto = () => {
    if (query.get("cumple") === "cerrado") return false;
    if (query.get("abierto") === "1" || EN_LOCAL) return true;
    if (archivado()) return false;
    return !ABRE || Date.now() >= ABRE;
  };

  function pantallaInicio() {
    estado = "title";
    mostrar(
      "<h1>CUMPLE DE CA7RIEL</h1>" +
        "<p>Ayuda a Ca7riel a escapar de los fans. </br> Salta lo que está en el suelo </br> y agáchate bajo lo que cuelga.</br> " +
        "Si chocas, los fans se acercan. </br>¡Llega a casa antes de que te alcancen!</p>" +
        '<p class="mute">↑ o espacio: saltar · ↓: agacharse<br>En el celular: botones SALTAR y AGACHAR</p>' +
        '<div class="btns"><button id="b-play" type="button">JUGAR</button></div>'
    );
    $("b-play").onclick = jugar;
  }

  function jugar() {
    const reinicia = estado === "lost";
    nuevaPartida();
    estado = "play";
    if (reinicia) reiniciarPista("mcfly");
    pista("mcfly");
    ocultar();
  }
  function perder() {
    estado = "lost";
    const resta = Math.max(0, Math.ceil(CFG.meta - G.dist));
    mostrar(
      "<h1>¡TE ALCANZARON!</h1>" +
        "<p>Los fans te atraparon. Te faltaban " + resta + " m para llegar a casa.</p>" +
        '<div class="btns"><button id="b-otra" type="button">REINTENTAR</button><a class="btn sec" href="../index.html">← Free Spirits</a></div>'
    );
    $("b-otra").onclick = jugar;
  }

  const RARITY_LABEL = { normal: "Normal", shiny: "Shiny · Especial", holo: "Holo · Rara", animated: "Animada · Súper rara" };
  const DOWNLOAD_ICON =
    '<svg viewBox="0 0 9 10" aria-hidden="true"><rect x="3" y="0" width="3" height="3"/><rect x="1" y="3" width="7" height="1"/><rect x="2" y="4" width="5" height="1"/><rect x="3" y="5" width="3" height="1"/><rect x="4" y="6" width="1" height="1"/><rect x="0" y="7" width="1" height="1"/><rect x="8" y="7" width="1" height="1"/><rect x="0" y="8" width="9" height="1"/></svg>';
  let vistaCarta = null;
  function cerrarCarta(jugarOtra) {
    const m = $("cardmodal");
    if (vistaCarta) vistaCarta.destroy();
    vistaCarta = null;
    m.classList.add("hidden");
    m.innerHTML = "";
    if (jugarOtra) jugar();
  }
  const JUG_KEY = "fs-jugador";
  const cargarJugador = () => { try { return JSON.parse(localStorage.getItem(JUG_KEY)) || {}; } catch (e) { return {}; } };
  const guardarJugador = (j) => { try { localStorage.setItem(JUG_KEY, JSON.stringify(j)); } catch (e) {} };
  const limpiarNombre = (t) => t.replace(/[^A-Za-z0-9ÁÉÍÓÚÑÜáéíóúñü ._-]/g, "").trim().slice(0, 21);
  const limpiarUsuario = (t) => t.trim().toLowerCase().replace(/[^a-z0-9._]/g, "").slice(0, 16);

  async function abrirCarta() {
    const m = $("cardmodal");
    if (!m || !window.FSCards || !window.CartaEspecial) {
      $("carta-msg").innerHTML = await entregarCarta();
      return;
    }
    const bt = $("b-carta");
    if (bt) bt.disabled = true;
    let u = "", nombre = "";
    try {
      if (window.FSCuenta) {
        await Promise.race([FSCuenta.listo, new Promise((r) => setTimeout(r, 6000))]);
        u = FSCuenta.usuario() || "";
        nombre = (u && FSCuenta.nombre && FSCuenta.nombre()) || "";
      }
    } catch (e) {}
    let previa = null;
    try { previa = FSAlbum.eventos(u).filter((c) => c.eventoId === CFG.eventoId)[0] || null; } catch (e) {}
    if (previa) return mostrarYaGanada(u, previa);
    if (u && nombre) return mostrarCarta(u, nombre);
    mostrarFormulario(u);
  }

  function mostrarYaGanada(u, previa) {
    const m = $("cardmodal");
    m.classList.remove("hidden");
    m.innerHTML =
      '<div class="box"><div class="box-head">Carta especial · Cumple de Ca7riel</div><div class="box-body">' +
      '<p class="album-note nueva">Ya ganaste esta carta</p>' +
      '<p class="nota-chica">Es una carta única: solo se puede tener una y ya está en tu álbum.</p>' +
      '<div class="slot"></div><p class="hint">Toca la carta para girarla</p>' +
      '<div class="row"><button class="fs-btn icon-btn" id="c-save" type="button" title="Descargar" aria-label="Descargar">' + DOWNLOAD_ICON + "</button>" +
      '<button class="fs-btn" id="c-share" type="button">Compartir</button></div>' +
      '<div class="stack"><button class="fs-btn" id="c-album" type="button">Ver mi álbum</button>' +
      '<button class="fs-btn ghost" id="c-replay" type="button">Jugar de nuevo</button></div>' +
      '<div class="msg" id="c-msg"></div></div></div>';
    vistaCarta = CartaEspecial.mount(m.querySelector(".slot"), previa, { scale: 3, giro: GIRO });
    CartaEspecial.conectar(previa, { save: m.querySelector("#c-save"), share: m.querySelector("#c-share"), msg: m.querySelector("#c-msg"), root: m, side: () => vistaCarta.side });
    m.querySelector("#c-album").onclick = () => { location.href = "../album.html" + (u ? "" : "?invitado=1"); };
    m.querySelector("#c-replay").onclick = () => cerrarCarta(true);
  }

  function mostrarFormulario(u) {
    const m = $("cardmodal");
    m.classList.remove("hidden");
    m.innerHTML =
      '<div class="box"><div class="box-head">Tus datos para la carta</div><div class="box-body">' +
      '<label for="c-nombre">Tu nombre</label><input id="c-nombre" maxlength="21" autocomplete="name" />' +
      '<div class="msg" id="c-form-msg"></div>' +
      '<div class="stack"><button class="fs-btn" id="c-sacar" type="button">Sacar mi carta</button>' +
      '<button class="fs-btn ghost" id="c-volver" type="button">Volver</button></div></div></div>';
    const inp = m.querySelector("#c-nombre"), msg = m.querySelector("#c-form-msg");
    inp.value = u ? "" : cargarJugador().name || "";
    const enviar = () => {
      const nom = limpiarNombre(inp.value);
      if (!nom) { msg.textContent = "Escribe tu nombre"; inp.focus(); return; }
      guardarJugador({ name: nom, ig: u });
      if (u && window.FSCuenta && FSCuenta.guardarNombre) FSCuenta.guardarNombre(nom);
      mostrarCarta(u, nom);
    };
    m.querySelector("#c-sacar").onclick = enviar;
    m.querySelector("#c-volver").onclick = () => { cerrarCarta(false); const bt = $("b-carta"); if (bt) bt.disabled = false; };
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") enviar(); });
    setTimeout(() => inp.focus(), 50);
  }

  async function mostrarCarta(u, nombre) {
    const m = $("cardmodal");

    const usuarioCarta = u || limpiarUsuario(nombre.replace(/ /g, "_")) || "free_spirit";
    const card = CartaEspecial.hacer(usuarioCarta, nombre);
    m.classList.remove("hidden");
    m.innerHTML =
      '<div class="box"><div class="box-head">Carta especial · Cumple de Ca7riel</div><div class="box-body">' +
      '<p class="rarity">' + (RARITY_LABEL[card.rarity] || "") + "</p>" +
      '<p class="album-note" id="carta-nota">Guardando tu carta…</p>' +
      '<p class="nota-chica" id="carta-chica"></p>' +
      '<div class="slot"></div><p class="hint">Toca la carta para girarla</p>' +
      '<div class="row"><button class="fs-btn icon-btn" id="c-save" type="button" title="Descargar" aria-label="Descargar">' + DOWNLOAD_ICON + "</button>" +
      '<button class="fs-btn" id="c-share" type="button">Compartir</button></div>' +
      '<div class="stack"><button class="fs-btn" id="c-album" type="button">Ver mi álbum</button>' +
      '<button class="fs-btn ghost" id="c-replay" type="button">Jugar de nuevo</button></div>' +
      '<div class="msg" id="c-msg"></div></div></div>';
    vistaCarta = CartaEspecial.mount(m.querySelector(".slot"), card, { scale: 3, giro: GIRO });
    CartaEspecial.conectar(card, { save: m.querySelector("#c-save"), share: m.querySelector("#c-share"), msg: m.querySelector("#c-msg"), root: m, side: () => vistaCarta.side });
    m.querySelector("#c-album").onclick = () => { location.href = "../album.html?nueva=" + card.serial + (u ? "" : "&invitado=1"); };
    m.querySelector("#c-replay").onclick = () => cerrarCarta(true);

    const html = await entregarCarta(u, nombre, card);
    const tmp = document.createElement("div");
    tmp.innerHTML = html;
    const nota = m.querySelector("#carta-nota");
    if (nota) {
      nota.textContent = tmp.textContent || "";
      nota.classList.toggle("nueva", /class="ok"/.test(html));
    }

    const chica = m.querySelector("#carta-chica");
    if (chica && !u && !/class="aviso"/.test(html)) chica.textContent = "No será permanente hasta que inicies sesión en Free Spirits: por ahora solo está guardada en este dispositivo.";
  }

  async function ganar() {
    estado = "won";
    cv.width = ANCHO_FINAL * SS; cv.height = ALTO_FINAL * SS; ctx.imageSmoothingEnabled = false;
    pista("souvenir");
    for (let i = 0; i < 160; i++)
      G.confeti.push({ x: Math.random() * ANCHO_FINAL, y: -Math.random() * 120, vx: (Math.random() - 0.5) * 30, vy: 40 + Math.random() * 60, c: ["#ee6aae", "#b79ae6", "#7b5cb8", "#cbbbee", "#fff"][i % 5] });
    mostrar(
      '<div class="box-head">¡Felicidades! ¡Ganaste el evento!</div><div class="box-body">' +
        '<p class="felic">Feliz Cumpleaños, Ca7riel</p><p class="mute" id="carta-msg"></p>' +
        '<div class="filas"><button id="b-carta" type="button" class="fs-btn principal">Click aquí para obtener tu carta</button>' +
        '<button id="b-otra" type="button" class="fs-btn ghost">Jugar de nuevo</button><a class="fs-btn ghost" href="../index.html">← Free Spirits</a></div></div>',
      true
    );
    $("b-otra").onclick = jugar;
    $("b-carta").onclick = abrirCarta;
  }

  async function entregarCarta(uIn, nombreIn, muestra) {

    try {
      let u = uIn || "", nombre = nombreIn || "";
      if (uIn === undefined && window.FSCuenta) {
        await Promise.race([FSCuenta.listo, new Promise((r) => setTimeout(r, 6000))]);
        u = FSCuenta.usuario() || "";
        nombre = (u && FSCuenta.nombre && FSCuenta.nombre()) || "";
      }

      const base = muestra
        ? Object.assign({}, muestra, { pendiente: true, muestra: true })
        : { sceneId: "cumple", serial: "CUMPLE-5DIC", rarity: "normal", pendiente: true, date: new Date().toISOString().slice(0, 10), username: u || "invitado", name: nombre || u || "Invitado" };
      const r = FSAlbum.addEvento(base, u, CFG.eventoId);
      return r.nueva ? '<span class="ok">¡Carta guardada en tu álbum!</span>' : '<span class="ya">¡Ups! Esta ya la tenías</span>';
    } catch (e) {
      return '<span class="aviso">No se pudo guardar la carta. Inténtalo de nuevo.</span>';
    }
  }

  addEventListener("keydown", (e) => {
    if (e.repeat && (e.key === "ArrowUp" || e.key === " ")) return e.preventDefault();
    if (e.key === "ArrowUp" || e.key === " " || e.key === "w" || e.key === "W") {
      e.preventDefault();
      if (estado === "title" && !panel.classList.contains("hidden") && $("b-play")) return jugar();
      saltar();
    } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
      e.preventDefault();
      agachar(true);
    }
  });
  addEventListener("keyup", (e) => {
    if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") agachar(false);
  });
  const j = $("b-jump"), d = $("b-duck");
  j.addEventListener("pointerdown", (e) => { e.preventDefault(); saltar(); });
  d.addEventListener("pointerdown", (e) => { e.preventDefault(); agachar(true); });
  ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => d.addEventListener(ev, () => agachar(false)));

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000);
    last = now;
    if (G && (estado === "play" || estado === "arriving" || estado === "won")) {
      if (estado !== "won") update(dt);
      else G.t += dt;
      for (const c of G.confeti) { c.x += c.vx * dt; c.y += c.vy * dt; if (c.y > ALTO_FINAL) c.y = -4; }
    }
    luzSalto();
    draw();
    requestAnimationFrame(loop);
  }
  if (!abierto()) {

    location.replace("../index.html");
    return;
  }
  ocultar();
  pantallaInicio();
  requestAnimationFrame(loop);

  window.__cumple = { CFG, get G() { return G; }, get estado() { return estado; }, saltar, agachar, jugar, TIPOS, boxOf, musica: () => ({ pista: pistaActual, mcfly: !MUS.mcfly.paused, souvenir: !MUS.souvenir.paused, fiu: !FIU.paused, vol: MUS.mcfly.volume }) };
})();
