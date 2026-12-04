(function () {
  "use strict";

  const isIOS =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(navigator.userAgent);
  const track = (name) => window.track && window.track(name);

  function download(file) {
    const url = URL.createObjectURL(file.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      link.remove();
      URL.revokeObjectURL(url);
    }, 60000);
  }

  function showImages(files) {
    const urls = files.map((f) => URL.createObjectURL(f.blob));
    const overlay = document.createElement("div");
    overlay.className = "image-view";
    overlay.innerHTML =
      '<div class="imgs">' +
      urls.map((u) => `<img src="${u}" alt="Tu carta" />`).join("") +
      "</div><div>Mantén presionada cada imagen<br />y elige «Guardar» o «Descargar imagen»</div>" +
      '<button class="fs-btn" type="button">Cerrar</button>';
    overlay.querySelector("button").onclick = () => {
      overlay.remove();
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
    document.body.appendChild(overlay);
  }

  function deliver(files, msg, ok) {
    const names = files.length > 1 ? "Frente y reverso" : "Imagen";
    const list = files.map((f) => new File([f.blob], f.name, { type: f.blob.type }));

    if (isIOS) {
      if (navigator.canShare && navigator.canShare({ files: list })) {
        navigator
          .share({ files: list })
          .then(() => ok(names + " enviadas al menú de guardado"))
          .catch((e) => {
            if (e && e.name === "AbortError") msg.textContent = "";
            else showImages(files);
          });
      } else showImages(files);
      return;
    }

    files.forEach((f, i) => setTimeout(() => download(f), i * 600));
    if (isAndroid) {
      msg.className = "msg ok";
      msg.innerHTML =
        "✓ Descargando " + names.toLowerCase() + '… ¿no aparecen en tu galería? <u style="cursor:pointer">Ver imágenes</u>';
      msg.querySelector("u").onclick = () => showImages(files);
    } else {
      ok("Guardadas en tus descargas: " + names.toLowerCase());
    }
  }

  function shareOne(file, card, msg, ok) {
    const f = new File([file.blob], file.name, { type: file.blob.type });
    const data = { files: [f], title: "Mi carta Free Spirits", text: "¡Soy espíritu libre! " + card.serial };
    if (navigator.canShare && navigator.canShare(data)) {
      navigator
        .share(data)
        .then(() => ok("Listo para compartir"))
        .catch((e) => {
          if (e && e.name === "AbortError") msg.textContent = "";
          else {
            download(file);
            ok("Guardado en tus descargas");
          }
        });
      return;
    }
    download(file);
    ok("Guardado en tus descargas: súbelo a tu historia");
  }

  function conectar(card, o) {
    const saveBtn = o.save;
    const shareBtn = o.share;
    const root = o.root || document.body;
    let msg = o.msg;
    if (!msg) {
      msg = document.createElement("div");
      msg.className = "msg";
      shareBtn.parentNode.appendChild(msg);
    }
    const side = () => (o.side && o.side()) === "back" ? "back" : "front";
    const ready = {};
    const failed = {};
    let vprog = 0;
    let dead = false;
    let queue = Promise.resolve();
    const alive = () => !dead && document.body.contains(saveBtn);

    function prepare(key, make) {
      queue = queue.then(async () => {
        if (!alive()) return;
        try {
          ready[key] = await make();
        } catch (e) {
          failed[key] = true;
        }
        if (alive()) refresh();
      });
    }

    prepare("jpg-front", () => FSCards.toBlob(card, { side: "front", format: "jpeg", story: false }));
    prepare("jpg-back", () => FSCards.toBlob(card, { side: "back", format: "jpeg", story: false }));
    prepare("story-front", () => FSCards.toBlob(card, { side: "front", format: "jpeg" }));
    prepare("story-back", () => FSCards.toBlob(card, { side: "back", format: "jpeg" }));
    if (FSCards.videoSupported()) {
      prepare("video", () =>
        FSCards.recordVideo(card, {
          side: "front",
          seconds: 8,
          onProgress: (v) => {
            vprog = v;
            if (alive()) refresh();
          },
        }),
      );
    } else failed.video = true;
    prepare("gif-front", () => FSCards.toGif(card, { side: "front" }));
    prepare("gif-back", () => FSCards.toGif(card, { side: "back" }));

    const KINDS = {
      jpg: { label: "JPG · imagen", keys: ["jpg-front", "jpg-back"] },
      gif: { label: "GIF · se mueve", keys: ["gif-front", "gif-back"] },
    };
    const have = (keys) => keys.every((k) => ready[k]);
    const broke = (keys) => keys.some((k) => failed[k]);

    const sheet = document.createElement("div");
    sheet.style.cssText =
      "position:fixed;inset:0;z-index:100000;background:rgba(20,20,22,.72);display:none;align-items:center;justify-content:center;padding:16px;";
    sheet.innerHTML =
      '<div style="display:flex;flex-direction:column;gap:8px;width:min(100%,340px);padding:18px 16px 16px;text-align:center;background:#f3f1ec;border:2px solid #1b1b1d;box-shadow:0 6px 0 #1b1b1d;">' +
      '<p style="margin:0;font-size:14px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#c8372d;">Tu carta es especial</p>' +
      '<p style="margin:0 0 6px;font-size:12px;line-height:1.5;color:#666;">Elige una opción<br />Se guardan 2 imágenes: frente y reverso</p>' +
      '<button class="fs-btn" data-kind="jpg" type="button"></button>' +
      '<button class="fs-btn" data-kind="gif" type="button" style="background:#c8372d;border-color:#c8372d;"></button>' +
      '<div class="msg" style="min-height:16px;"></div>' +
      '<button class="fs-btn ghost" data-close type="button">Cerrar</button></div>';
    root.appendChild(sheet);
    const popMsg = sheet.querySelector(".msg");
    const open = () => sheet.style.display !== "none";
    const target = () => (open() ? popMsg : msg);
    const ok = (text) => {
      const m = target();
      m.className = "msg ok";
      m.textContent = "✓ " + text;
    };

    function refresh() {
      sheet.querySelectorAll("[data-kind]").forEach((b) => {
        const k = KINDS[b.dataset.kind];
        const good = have(k.keys);
        b.disabled = !good;
        b.textContent = k.label + (good ? "" : broke(k.keys) ? " · no disponible" : " · preparando…");
      });
      const useVideo = !failed.video;
      const key = useVideo ? "video" : "story-" + side();
      const good = !!ready[key];
      shareBtn.disabled = !good;
      shareBtn.textContent = good ? "Compartir" : "Preparando para compartir…";
      const pct = good ? 0 : useVideo ? Math.round(vprog * 100) : 0;
      shareBtn.style.background = pct ? "linear-gradient(90deg, #c8372d " + pct + "%, #1b1b1d " + pct + "%)" : "";
    }
    refresh();
    const timer = setInterval(() => {
      if (!alive()) {
        clearInterval(timer);
        sheet.remove();
        return;
      }
      refresh();
    }, 400);

    saveBtn.onclick = () => {
      popMsg.textContent = "";
      sheet.style.display = "flex";
      refresh();
    };
    sheet.querySelector("[data-close]").onclick = () => (sheet.style.display = "none");
    sheet.addEventListener("click", (e) => {
      if (e.target === sheet) sheet.style.display = "none";
    });
    sheet.querySelectorAll("[data-kind]").forEach((b) => {
      b.onclick = () => {
        const keys = KINDS[b.dataset.kind].keys;
        if (!have(keys)) return;
        track("carta-descargo");
        track("carta-descargo-" + b.dataset.kind);
        deliver(
          keys.map((k, i) => ({ blob: ready[k], name: FSCards.fileName(card, { side: i ? "back" : "front", blob: ready[k] }) })),
          popMsg,
          ok,
        );
      };
    });
    shareBtn.onclick = () => {
      const useVideo = !failed.video;
      const blob = ready[useVideo ? "video" : "story-" + side()];
      if (!blob) return;
      track("carta-compartio");
      shareOne({ blob, name: FSCards.fileName(card, { side: useVideo ? "front" : side(), blob }) }, card, msg, ok);
    };

    return {
      destroy() {
        dead = true;
        clearInterval(timer);
        sheet.remove();
        shareBtn.style.background = "";
      },
    };
  }

  window.FSGuardar = { conectar };
})();
