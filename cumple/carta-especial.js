/* Carta especial PROVISORIA del evento "Cumple de Ca7riel".
   Es una carta que ya existe en el Free Spirits Center, siempre la misma, en rojo y con todos los
   efectos (rareza "animated": brillo holográfico, destello, scanlines y arte animado).
   Cuando esté la carta oficial, se reemplaza este archivo (o se cambia ESCENA/ROJO) y listo. */
(function () {
  "use strict";
  var ESCENA = "bolso";            // carta existente que se usa de base
  var SEMILLA = "cumple-ca7riel-5dic-2026"; // fija: sale siempre la misma carta
  var RAREZA = "animated";         // todos los efectos

  // Rojo: pasa la carta a luminosidad y la tiñe (misma fórmula para la pantalla y para el archivo descargado)
  // R' = 1.15·L + 0.10   G' = 0.16·L   B' = 0.14·L     con L = 0.30R + 0.59G + 0.11B
  var LR = 0.3, LG = 0.59, LB = 0.11;
  function tintarCanvas(cv) {
    var ctx = cv.getContext("2d");
    var im = ctx.getImageData(0, 0, cv.width, cv.height), d = im.data;
    for (var i = 0; i < d.length; i += 4) {
      var l = LR * d[i] + LG * d[i + 1] + LB * d[i + 2];
      d[i] = Math.min(255, 1.15 * l + 25);
      d[i + 1] = 0.16 * l;
      d[i + 2] = 0.14 * l;
    }
    ctx.putImageData(im, 0, 0);
  }
  function filtroSVG() {
    if (document.getElementById("fs-rojo-svg")) return;
    var s = document.createElement("div");
    s.id = "fs-rojo-svg";
    s.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    s.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0"><filter id="fs-rojo" color-interpolation-filters="sRGB">' +
      '<feColorMatrix type="matrix" values="' +
      (1.15 * LR) + " " + (1.15 * LG) + " " + (1.15 * LB) + " 0 0.098 " +
      (0.16 * LR) + " " + (0.16 * LG) + " " + (0.16 * LB) + " 0 0 " +
      (0.14 * LR) + " " + (0.14 * LG) + " " + (0.14 * LB) + " 0 0 " +
      '0 0 0 1 0"/></filter></svg>';
    document.body.appendChild(s);
  }

  function hacer(username, name) {
    var c = FSCards.roll({ scene: ESCENA, rarity: RAREZA, seed: SEMILLA, username: username, name: name });
    c.rarity = RAREZA;
    c.rojo = true;
    return c;
  }
  function render(cv, card, o) {
    FSCards.render(cv, card, o);
    tintarCanvas(cv);
  }
  function mount(el, card, o) {
    filtroSVG();
    var v = FSCards.mount(el, card, o);
    var cv = el.querySelector("canvas");
    if (cv) cv.style.filter = "url(#fs-rojo)";
    return v;
  }
  function blobRojo(card, o) {
    return FSCards.toBlob(card, o).then(function (b) {
      return new Promise(function (res) {
        var img = new Image();
        img.onload = function () {
          var cv = document.createElement("canvas");
          cv.width = img.naturalWidth; cv.height = img.naturalHeight;
          var ctx = cv.getContext("2d");
          ctx.drawImage(img, 0, 0);
          tintarCanvas(cv);
          cv.toBlob(function (nb) { res(nb || b); }, b.type || "image/png");
        };
        img.onerror = function () { res(b); };
        img.src = URL.createObjectURL(b);
      });
    });
  }
  function download(card, o) {
    return blobRojo(card, o).then(function (b) {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = "free-spirits-cumple-ca7riel-" + ((o && o.side) === "back" ? "reverso" : "frente") + ".png";
      document.body.appendChild(a); a.click(); a.remove();
      return b;
    });
  }
  function share(card, o) {
    return blobRojo(card, o).then(function (b) { return FSCards.share(card, Object.assign({}, o, { blob: b })); });
  }
  window.CartaEspecial = { hacer: hacer, render: render, mount: mount, download: download, share: share, ESCENA: ESCENA };
})();
