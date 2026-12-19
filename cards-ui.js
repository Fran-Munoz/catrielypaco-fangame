// Pantalla de la carta. Aparece al ganar: pide nombre e Instagram, sortea la
// carta y deja guardarla o compartirla. El dibujo de la carta está en cards.js.

(function () {
  const modal = document.getElementById("cardmodal");
  const openBtn = document.getElementById("btn-card");
  const againBtn = document.getElementById("btn-again");
  if (!modal || !openBtn || !againBtn || !window.FSCards) return;

  const STORAGE_KEY = "fs-jugador";
  const RARITY_LABEL = {
    normal: "Normal",
    shiny: "Shiny · Especial",
    holo: "Holo · Rara",
    animated: "Animada · Súper rara",
  };
  const DOWNLOAD_ICON = `
    <svg viewBox="0 0 9 10" aria-hidden="true">
      <rect x="3" y="0" width="3" height="3" />
      <rect x="1" y="3" width="7" height="1" />
      <rect x="2" y="4" width="5" height="1" />
      <rect x="3" y="5" width="3" height="1" />
      <rect x="4" y="6" width="1" height="1" />
      <rect x="0" y="7" width="1" height="1" />
      <rect x="8" y="7" width="1" height="1" />
      <rect x="0" y="8" width="9" height="1" />
    </svg>`;

  const isIOS =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(navigator.userAgent);

  let view = null; // carta que se está mostrando
  let session = 0;
  const images = {}; // imágenes ya generadas

  const track = (name) => window.track && window.track(name);

  /* ---------------- Datos del jugador ---------------- */

  function loadPlayer() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch (e) {
      return {};
    }
  }

  function savePlayer(player) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(player));
    } catch (e) {}
  }

  function cleanName(text) {
    return text
      .replace(/[^A-Za-z0-9ÁÉÍÓÚÑÜáéíóúñü ._-]/g, "")
      .trim()
      .slice(0, 21);
  }

  // Acepta "@usuario", "instagram.com/usuario" o solo "usuario"
  function cleanHandle(text) {
    return text
      .trim()
      .replace(/^https?:\/\//i, "")
      .replace(/^(www\.)?instagram\.com\//i, "")
      .replace(/[/?#].*$/, "")
      .replace(/^@+/, "")
      .toLowerCase()
      .replace(/[^a-z0-9._]/g, "")
      .slice(0, 16);
  }

  /* ---------------- Abrir y cerrar ---------------- */

  function openModal() {
    modal.classList.remove("hidden");
    // Con cuenta, el nombre ya se guardó al crearla: se saca la carta directo
    const ig = window.FSCuenta ? FSCuenta.usuario() : "";
    const guardado = ig && FSCuenta.nombre ? FSCuenta.nombre() : "";
    if (guardado) {
      savePlayer({ name: guardado, ig });
      showCard(guardado, ig, ig);
    } else showForm();
  }

  function closeModal(playAgain) {
    if (view) view.destroy();
    view = null;
    modal.classList.add("hidden");
    modal.innerHTML = "";
    if (playAgain) againBtn.click();
  }

  /* ---------------- Paso 1: formulario ---------------- */

  function showForm() {
    modal.innerHTML = `
      <div class="box">
        <div class="box-head">Tus datos para la carta</div>
        <div class="box-body">
          <label for="player-name">Tu nombre</label>
          <input id="player-name" maxlength="21" autocomplete="name" />
          <div class="msg" id="form-msg"></div>
          <div class="stack">
            <button class="fs-btn" id="btn-deal" type="button">Sacar mi carta</button>
            <button class="fs-btn ghost" id="btn-cancel" type="button">Volver</button>
          </div>
        </div>
      </div>`;

    const nameInput = modal.querySelector("#player-name");
    const msg = modal.querySelector("#form-msg");

    const saved = loadPlayer();
    nameInput.value = window.FSCuenta && FSCuenta.usuario() ? "" : saved.name || "";

    function submit() {
      const name = cleanName(nameInput.value);
      if (!name) {
        msg.textContent = "Escribe tu nombre";
        nameInput.focus();
        return;
      }
      // La sesión (usuario o invitado) se eligió al inicio del juego
      const ig = window.FSCuenta ? FSCuenta.usuario() : "";
      savePlayer({ name, ig });
      if (ig && window.FSCuenta && FSCuenta.guardarNombre) FSCuenta.guardarNombre(name); // cuentas antiguas sin nombre
      // Sin cuenta (invitado), la carta usa el nombre como usuario
      showCard(
        name,
        ig || cleanHandle(name.replace(/ /g, "_")) || "free_spirit",
        ig,
      );
    }

    modal.querySelector("#btn-deal").onclick = submit;
    modal.querySelector("#btn-cancel").onclick = () => closeModal(false);
    nameInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") submit();
    });
    setTimeout(() => nameInput.focus(), 50);
  }

  /* ---------------- Paso 2: la carta ---------------- */

  let lastCard = null;

  function showCard(name, username, ig) {
    // El álbum es del usuario de Instagram; sin él, del invitado.
    const album = window.FSAlbum;
    const extra = window.FS_CARD_OPTS ? window.FS_CARD_OPTS() : {};
    const again = !!(extra.reuse && lastCard);
    const card = again ? lastCard : FSCards.roll({
      username,
      name,
      pity: FSCards.pity(),
      owned: album ? album.cards(ig).filter((c) => (c.album || "") === (extra.album || "")) : [],
      luck: extra.luck || 0,
    });
    if (extra.album) card.album = extra.album;
    if (!again) FSCards.save(card);
    lastCard = card;
    const result = album && !again ? album.add(card, ig) : null; // solo guarda la primera vez
    track("carta-" + card.rarity);
    const special = card.rarity !== "normal";
    const mySession = ++session;
    const albumNote = result
      ? result.nueva
        ? '<p class="album-note nueva">¡Carta guardada en tu álbum!</p>'
        : '<p class="album-note">¡Ups! Esta ya la tenías</p>'
      : "";

    // Dentro de Instagram no se puede guardar: se muestra el aviso
    const warning =
      window.inApp && window.inApp.active
        ? `<div class="warn">
           <b>Estás en Instagram</b>
           Aquí no se puede guardar la carta. ${window.inApp.help}
           <button class="fs-btn light" id="btn-external" type="button">${window.inApp.label}</button>
         </div>`
        : "";

    modal.innerHTML = `
      <div class="box">
        <div class="box-head">Certificado de espíritu libre</div>
        <div class="box-body">
          <p class="rarity">${RARITY_LABEL[card.rarity] || ""}</p>
          ${albumNote}
          <div class="slot"></div>
          <p class="hint">Toca la carta para girarla</p>
          ${warning}
          <div class="row">
            <button class="fs-btn icon-btn" id="btn-save" type="button"
              title="Descargar" aria-label="Descargar">${DOWNLOAD_ICON}</button>
            <button class="fs-btn" id="btn-share" type="button">Compartir</button>
          </div>
          ${special ? `<div class="pop hidden" id="dl-sheet" role="dialog" aria-modal="true">
            <div class="pop-box">
              <p class="pop-title">Tu carta es especial</p>
              <p class="pop-sub">Elige una opción<br />Se guardan 2 imágenes: frente y reverso</p>
              <button class="fs-btn" data-kind="jpg" type="button"></button>
              <button class="fs-btn gif" data-kind="gif" type="button"></button>
              <div class="msg" id="pop-msg"></div>
              <button class="fs-btn ghost" id="pop-close" type="button">Cerrar</button>
            </div>
          </div>` : ""}
          <div class="stack">
            ${album ? '<button class="fs-btn" id="btn-album" type="button">Ver mi álbum</button>' : ""}
            ${extra.album ? '<button class="fs-btn ghost" id="btn-volver" type="button">Volver</button>' : ""}
            <button class="fs-btn ghost" id="btn-replay" type="button">Jugar de nuevo</button>
          </div>
          <div class="msg" id="card-msg"></div>
        </div>
      </div>`;

    view = FSCards.mount(modal.querySelector(".slot"), card, { scale: 3 });
    const msg = modal.querySelector("#card-msg");

    // Las imágenes se preparan de antemano para que el botón responda al tiro
    if (!special) {
    getImage(card, "front");
    getImage(card, "back");
    modal.querySelector("#btn-save").onclick = () => {
      track("carta-descargo");
      saveImage(card, view.side, msg);
    };
    modal.querySelector("#btn-share").onclick = async () => {
      track("carta-compartio");
      const result = await FSCards.share(card, { side: view.side });
      msg.textContent =
        result === "downloaded" ? "Guardada en tus descargas" : "";
    };
    } else {
      const sheet = modal.querySelector("#dl-sheet");
      const popMsg = modal.querySelector("#pop-msg");
      const shareBtn = modal.querySelector("#btn-share");
      const animated = true;
      const ready = {};
      let vprog = 0;
      const failed = {};
      const alive = () => session === mySession && !modal.classList.contains("hidden");
      let queue = Promise.resolve();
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
      const still = (side, format) => () =>
        FSCards.toBlob(card, { side, format, story: false });
      prepare("jpg-front", still("front", "jpeg"));
      prepare("jpg-back", still("back", "jpeg"));
      prepare("story-front", () => FSCards.toBlob(card, { side: "front", format: "jpeg" }));
      prepare("story-back", () => FSCards.toBlob(card, { side: "back", format: "jpeg" }));
      if (animated) {
        if (FSCards.videoSupported())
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
        else failed.video = true;
        prepare("gif-front", () => FSCards.toGif(card, { side: "front" }));
        prepare("gif-back", () => FSCards.toGif(card, { side: "back" }));
      }

      const KINDS = {
        jpg: { label: "JPG · imagen", keys: ["jpg-front", "jpg-back"] },
        gif: { label: "GIF · se mueve", keys: ["gif-front", "gif-back"] },
      };
      const have = (keys) => keys.every((k) => ready[k]);
      const broke = (keys) => keys.some((k) => failed[k]);

      function refresh() {
        sheet.querySelectorAll("[data-kind]").forEach((b) => {
          const k = KINDS[b.dataset.kind];
          const ok = have(k.keys);
          b.disabled = !ok;
          b.textContent =
            k.label + (ok ? "" : broke(k.keys) ? " · no disponible" : " · preparando…");
        });
        const useVideo = animated && !failed.video;
        const key = useVideo ? "video" : "story-" + view.side;
        const ok = !!ready[key] || (useVideo && failed.video && !!ready["story-" + view.side]);
        shareBtn.disabled = !ok;
        shareBtn.textContent = ok ? "Compartir" : "Preparando para compartir…";
        shareBtn.classList.toggle("busy", !ok);
        const pct = ok ? 0 : useVideo ? Math.round(vprog * 100) : 0;
        shareBtn.style.background = pct
          ? "linear-gradient(90deg, #c8372d " + pct + "%, #1b1b1d " + pct + "%)"
          : "";
      }
      refresh();
      const sideTimer = setInterval(() => {
        if (!alive()) return clearInterval(sideTimer);
        refresh();
      }, 400);

      const target = () => (sheet.classList.contains("hidden") ? msg : popMsg);
      const ok = (text) => {
        const m = target();
        m.className = "msg ok";
        m.textContent = "✓ " + text;
      };
      const err = (text) => {
        const m = target();
        m.className = "msg";
        m.textContent = text;
      };

      function saveKind(kind, out) {
        const keys = KINDS[kind].keys;
        if (!have(keys)) return;
        track("carta-descargo");
        track("carta-descargo-" + kind);
        const files = keys.map((k, i) => ({
          blob: ready[k],
          name: FSCards.fileName(card, { side: i ? "back" : "front", blob: ready[k] }),
        }));
        deliver(files, out, ok, err);
      }
      modal.querySelector("#btn-save").onclick = () => {
        popMsg.textContent = "";
        sheet.classList.remove("hidden");
        refresh();
      };
      modal.querySelector("#pop-close").onclick = () => sheet.classList.add("hidden");
      sheet.addEventListener("click", (e) => {
        if (e.target === sheet) sheet.classList.add("hidden");
      });
      sheet.querySelectorAll("[data-kind]").forEach((b) => {
        b.onclick = () => saveKind(b.dataset.kind, popMsg);
      });

      shareBtn.onclick = () => {
        const useVideo = animated && !failed.video;
        const key = useVideo ? "video" : "story-" + view.side;
        const blob = ready[key];
        if (!blob) return;
        track("carta-compartio");
        const side = useVideo ? "front" : view.side;
        const name = FSCards.fileName(card, { side, blob });
        shareOne({ blob, name }, card, msg, ok, err);
      };
    }
    modal.querySelector("#btn-replay").onclick = () => closeModal(true);
    const volverBtn = modal.querySelector("#btn-volver");
    if (volverBtn) volverBtn.onclick = () => closeModal(false);
    const albumBtn = modal.querySelector("#btn-album");
    if (albumBtn) {
      albumBtn.onclick = () => {
        track("album-abrio");
        const params = [];
        if (!ig) params.push("invitado=1");
        if (result && result.nueva) params.push("nueva=" + card.serial);
        location.href = (extra.album ? "../album.html" : "album.html") + (params.length ? "?" + params.join("&") : "");
      };
    }

    const external = modal.querySelector("#btn-external");
    if (external) {
      external.onclick = async () => {
        const text = await window.inApp.open();
        if (text) msg.textContent = text;
      };
    }
  }

  /* ---------------- Guardar la imagen ---------------- */

  function getImage(card, side) {
    const key = card.serial + side;
    if (!images[key]) images[key] = FSCards.toBlob(card, { side });
    return images[key];
  }

  // Muestra la imagen grande para guardarla manteniendo el dedo encima
  function showImage(blob) {
    const url = URL.createObjectURL(blob);
    const overlay = document.createElement("div");
    overlay.className = "image-view";
    overlay.innerHTML = `
      <img src="${url}" alt="Tu carta" />
      <div>Mantén presionada la imagen<br />y elige «Guardar» o «Descargar imagen»</div>
      <button class="fs-btn" type="button">Cerrar</button>`;
    overlay.querySelector("button").onclick = () => {
      overlay.remove();
      URL.revokeObjectURL(url);
    };
    document.body.appendChild(overlay);
  }

  async function saveImage(card, side, msg) {
    const blob = await getImage(card, side);
    const fileName =
      "free-spirits-" + card.serial.toLowerCase() + "-" + side + ".png";

    // iPhone: el menú de compartir tiene "Guardar imagen", que la deja en Fotos
    if (isIOS) {
      const file = new File([blob], fileName, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
          msg.textContent = "";
          return;
        } catch (e) {
          if (e.name === "AbortError") {
            msg.textContent = "";
            return;
          }
        }
      }
      showImage(blob);
      return;
    }

    // Android y computador: descarga normal. El enlace queda vivo un minuto
    // porque si se borra antes, Android no alcanza a guardar el archivo.
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      link.remove();
      URL.revokeObjectURL(url);
    }, 60000);

    if (isAndroid) {
      msg.innerHTML =
        'Descargando… ¿no aparece en tu galería? <u id="see-image" style="cursor:pointer">Ver imagen</u>';
      msg.querySelector("#see-image").onclick = () => showImage(blob);
    } else {
      msg.textContent = "Guardada en tus descargas";
    }
  }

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

  function deliver(files, msg, ok, err) {
    const names = files.length > 1 ? "Frente y reverso" : "Imagen";
    const list = files.map(
      (f) => new File([f.blob], f.name, { type: f.blob.type }),
    );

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
        "✓ Descargando " +
        names.toLowerCase() +
        '… ¿no aparecen en tu galería? <u id="see-image" style="cursor:pointer">Ver imágenes</u>';
      msg.querySelector("#see-image").onclick = () => showImages(files);
    } else {
      ok("Guardadas en tus descargas: " + names.toLowerCase());
    }
  }

  function shareOne(file, card, msg, ok, err) {
    const f = new File([file.blob], file.name, { type: file.blob.type });
    const data = {
      files: [f],
      title: "Mi carta Free Spirits",
      text: "¡Soy espíritu libre! " + card.serial,
    };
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

  openBtn.addEventListener("click", openModal);
})();
