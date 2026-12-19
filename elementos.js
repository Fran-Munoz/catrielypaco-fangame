"use strict";
(function () {
  const FONT = {
  A: [".#.", "#.#", "###", "#.#", "#.#"],
  B: ["##.", "#.#", "##.", "#.#", "##."],
  C: [".##", "#..", "#..", "#..", ".##"],
  D: ["##.", "#.#", "#.#", "#.#", "##."],
  E: ["###", "#..", "##.", "#..", "###"],
  F: ["###", "#..", "##.", "#..", "#.."],
  G: [".##", "#..", "#.#", "#.#", ".##"],
  H: ["#.#", "#.#", "###", "#.#", "#.#"],
  I: ["###", ".#.", ".#.", ".#.", "###"],
  J: ["..#", "..#", "..#", "#.#", ".#."],
  K: ["#.#", "#.#", "##.", "#.#", "#.#"],
  L: ["#..", "#..", "#..", "#..", "###"],
  M: ["#.#", "###", "###", "#.#", "#.#"],
  N: ["##.", "#.#", "#.#", "#.#", "#.#"],
  O: [".#.", "#.#", "#.#", "#.#", ".#."],
  P: ["##.", "#.#", "##.", "#..", "#.."],
  Q: [".#.", "#.#", "#.#", "##.", ".##"],
  R: ["##.", "#.#", "##.", "#.#", "#.#"],
  S: [".##", "#..", ".#.", "..#", "##."],
  T: ["###", ".#.", ".#.", ".#.", ".#."],
  U: ["#.#", "#.#", "#.#", "#.#", "###"],
  V: ["#.#", "#.#", "#.#", "#.#", ".#."],
  W: ["#.#", "#.#", "###", "###", "#.#"],
  X: ["#.#", "#.#", ".#.", "#.#", "#.#"],
  Y: ["#.#", "#.#", ".#.", ".#.", ".#."],
  Z: ["###", "..#", ".#.", "#..", "###"],
};

  const DIG = {
    0: ["###", "#.#", "#.#", "#.#", "###"], 1: [".#.", "##.", ".#.", ".#.", "###"],
    2: ["###", "..#", "###", "#..", "###"], 3: ["###", "..#", "###", "..#", "###"],
    4: ["#.#", "#.#", "###", "..#", "..#"], 5: ["###", "#..", "###", "..#", "###"],
    6: ["###", "#..", "###", "#.#", "###"], 7: ["###", "..#", "..#", "..#", "..#"],
    8: ["###", "#.#", "###", "#.#", "###"], 9: ["###", "#.#", "###", "..#", "###"],
    ":": ["...", ".#.", "...", ".#.", "..."], "+": ["...", ".#.", "###", ".#.", "..."],
    X: ["#.#", "#.#", ".#.", "#.#", "#.#"],
  };
  const HEART = [".#.#.", "#####", "#####", ".###.", "..#.."];

  const GIRL = [
    "..HHHHHH..", ".HHLHHHHH.", "HHHHHHHHHH", "HHSSSSSSHH", "HSSESSESSH",
    "HHpSSSSpHH", "HHHSRRSHHH", ".HHSSSSHH.", "..SDDDDS..", ".SDDDDDDS.",
    ".SDdDDdDS.", "..DDDDDD..", ".DDdDDdDD.", "DDDDDDDDDD", "..SS..SS..",
  ];
  const COP = [
    "..KKKKKK..", ".KKKYKKKK.", "KKKKKKKKKK", "..VVVVVV..", ".SSESSESS.",
    "..pSSSSp..", ".SSMMMMSS.", "..UUUUUU..", ".UUUuUUYU.", "UUUUuUUUUU",
    "SUUUuUUUUS", ".UUBBBBUU.", ".UUUUUUUU.", "..UU..UU..", "..uu..uu..",
  ];
  const PHOTO = [
    "..HHHHHH..", ".HHHHHHHH.", ".HSSSSSSH.", "CCCCCCCCCC", "CcLLLLLLcC",
    "CcLWLLLLcC", "CcLLLLLLcC", "CCCCCCCCCC", ".TTTTTTTT.", "STTTTTTTTS",
    "SSTTTTTTSS", ".TTTTTTTT.", ".PPPPPPPP.", "..PP..PP..", "..PP..PP..",
  ];

  const BOTTLES = {
    vino: {
      pal: { g: "#dff2ff", r: "#c8203a", w: "#ffffff" },
      rows: ["gggggggg", "grrrrrrg", "grrwrrrg", ".grrrrg.", "..grrg..", "...gg...", "...gg...", "...gg...", ".gggggg."],
    },
    champagne: {
      pal: { g: "#dff2ff", y: "#ffe45c", w: "#ffffff" },
      rows: ["g....g", "gywyyg", "gyyywg", "gywyyg", "gyyyyg", ".gyyg.", "..gg..", "..gg..", "..gg..", ".gggg."],
    },
    martini: {
      pal: { g: "#dff2ff", p: "#9dff6a", o: "#3f9a3a", r: "#c8352b" },
      rows: ["ggggggggg", "gpppppppg", ".gppopppg", "..gppprg.", "...gppg..", "....gg...", "....gg...", "....gg...", "..ggggggg"],
    },
    whisky: {
      pal: { g: "#dff2ff", a: "#e8962a", i: "#ffffff" },
      rows: ["gggggggg", "gaaaaaag", "gaiaaaag", "gaaaaiag", "gaaiaaag", "gaaaaaag", "gggggggg"],
    },
  };
  const BOTTLE_KEYS = Object.keys(BOTTLES);

  window.FSElementos = { FONT, DIG, HEART, GIRL, COP, PHOTO, BOTTLES, BOTTLE_KEYS };
})();
