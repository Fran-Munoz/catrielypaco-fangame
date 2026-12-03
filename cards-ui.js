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

  function showCard(name, username, ig) {
    // El álbum es del usuario de Instagram; sin él, del invitado.
    const album = window.FSAlbum;
    const card = FSCards.roll({
      username,
      name,
      pity: FSCards.pity(),
      owned: album ? album.cards(ig) : [],
    });
    FSCards.save(card);
    const result = album ? album.add(card, ig) : null; // solo guarda la primera vez
    track("carta-" + card.rarity);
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
          <div class="stack">
            ${album ? '<button class="fs-btn" id="btn-album" type="button">Ver mi álbum</button>' : ""}
            <button class="fs-btn ghost" id="btn-replay" type="button">Jugar de nuevo</button>
          </div>
          <div class="msg" id="card-msg"></div>
        </div>
      </div>`;

    view = FSCards.mount(modal.querySelector(".slot"), card, { scale: 3 });
    const msg = modal.querySelector("#card-msg");

    // Las imágenes se preparan de antemano para que el botón responda al tiro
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
    modal.querySelector("#btn-replay").onclick = () => closeModal(true);
    const albumBtn = modal.querySelector("#btn-album");
    if (albumBtn) {
      albumBtn.onclick = () => {
        track("album-abrio");
        const params = [];
        if (!ig) params.push("invitado=1");
        if (result && result.nueva) params.push("nueva=" + card.serial);
        location.href = "album.html" + (params.length ? "?" + params.join("&") : "");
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

  openBtn.addEventListener("click", openModal);
})();
