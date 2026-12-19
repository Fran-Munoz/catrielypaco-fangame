"use strict";
(function () {
  const OUTLINE = "#3a3146";
  const BASE_PAL = { S: "#f2c9a0", E: "#2d2430", p: "#f3a0a6", W: "#ffffff", w: "#d3d9e3", B: "#d8b878", F: "#8a5a3c" };

  function buildSprite(rows, pal, flip) {
  const w = rows[0].length,
    h = rows.length;
  const c = document.createElement("canvas");
  c.width = w + 2;
  c.height = h + 2;
  const g = c.getContext("2d");
  const at = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return null;
    const ch = rows[y][flip ? w - 1 - x : x];
    return ch === "." ? null : ch;
  };
  g.fillStyle = OUTLINE;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!at(x, y)) continue;
      [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ].forEach(([dx, dy]) => {
        if (!at(x + dx, y + dy)) g.fillRect(x + 1 + dx, y + 1 + dy, 1, 1);
      });
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const ch = at(x, y);
      if (ch) {
        g.fillStyle = pal[ch] || "#f0f";
        g.fillRect(x + 1, y + 1, 1, 1);
      }
    }
  return c;
}

  const CHARACTERS = [
  {
    id: "ca7riel",
    name: "Ca7riel",
    desc: "Rata Puta en rehabilitación",
    start: {
      sprite: "ca7riel",
      pal: {
        C: "#a7dbf4",
        c: "#5aa8d4",
        H: "#4a3020",
        G: "#ffffff",
        E: "#1d1d24",
        t: "#f9e4a8",
        J: "#fbfbf8",
        Y: "#e0b13a",
        y: "#b07f1c",
        n: "#f5d469",
        T: "#f2c53d",
        r: "#9b1d1d",
        R: "#d9322b",
        P: "#5b3fb5",
        g: "#f0c43a",
        F: "#e5b53c",
      },
    },
    therapy: {
      sprite: "therapyCa7",
      pal: { H: "#1c1b21", h: "#111015", L: "#3c3a46" },
    },
    final: {
      sprite: "braid",
      pal: { H: "#e8e7e7", h: "#d3d3d3", L: "#ffffff" },
    },
  },
  {
    id: "paco",
    name: "Paco Amoroso",
    desc: "Lady Gaga Argentina",
    start: {
      sprite: "paco",
      pal: {
        Y: "#f3e6a6",
        L: "#fff8d6",
        y: "#c9b46e",
        G: "#c4c4c4",
        E: "#2d2430",
        K: "#e8a02a",
        M: "#3c6fd1",
        N: "#d8402f",
        J: "#5a2a18",
        j: "#8c4a2c",
        T: "#f2c53d",
        r: "#9b1d1d",
        A: "#e04e8a",
        a: "#2c9c8f",
        B: "#f2c23a",
        b: "#3d5bd9",
        x: "#5a6070",
        D: "#1c1c1f",
        F: "#111114",
      },
    },
      therapy: {
        sprite: "therapyPaco",
        pal: { H: "#f3e6a6", h: "#c9b46e", L: "#fff8d6" },
      },
    final: {
      sprite: "bowl",
      pal: { H: "#4a4626", h: "#2e2018", L: "#74533e" },
    },
  },
];

  const FEETS = ["..F....F..", "...F..F..."];

  const BACK = {
    ca7riel: [
      "..CCCCtC..", ".CcCCCttC.", "CCCCcCCCCC", ".HHHHHHHH.", ".HHHHHHHH.",
      "..HHHHHH..", "...JJJJ...", ".JJJJJJJJ.", "JJJJJJJJJJ", "JJJJJJJJJJ",
      "SJJJJJJJJS", ".RRPPPPRR.", "RgRPPPPRgR", "RRgPPPPgRR", "RRRP..PRRR",
    ],
    paco: [
      "..YYYYYY..", ".YLLYYYYY.", ".YYYYYYYY.", ".YyYYYYyY.", ".YYYYYYYY.",
      "..YYYYYY..", "...SSSS...", ".JJJJJJJJ.", "JjJJJJJJjJ", "JJJJJJJJJJ",
      "SJJJJJJJJS", ".AaBAbAaB.", ".BbAaBAbA.", "..Sx..xS..", "..DD..DD..",
    ],
  };

    const CA_ROWS = [
      "..CCCCtC..", ".CcCCCttC.", "CCCCcCCcCC", ".HSSSSSSH.", ".SGEGGEGS.", "..SSSSSS..", "...JYYJ...", ".JJYnYYJJ.",
      "JJJYyYYJJJ", "JTTYYyYJJJ", "SrrYyYYJJS", ".RRPPPPRR.", "RgRPPPPRgR", "RRgPPPPgRR", "RRRP..PRRR",
    ];

    const PACO_ROWS = [
      "..YYYYYY..", ".YLLYYYYY.", ".YYYYYYYY.", ".ySSSSSSy.", ".SGEGGEGS.", "..SSSSSS..", "...KMKN...", ".JJKNMKJJ.",
      "JjJMKNKJjJ", "JJJKMTTJJJ", "SJJJJrrJJS", ".AaBAbAaB.", ".BbAaBAbA.", "..Sx..xS..", "..DD..DD..",
    ];

  window.FSPersonajes = {
    gaming: { BASE_PAL, buildSprite, FEETS, CHARACTERS, BACK, CA_ROWS, PACO_ROWS },
  };
})();
