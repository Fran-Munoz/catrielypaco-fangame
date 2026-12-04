// Álbum de cartas de Free Spirits.
// Guarda, por jugador, las cartas que le han salido: UNA por cada escena y rareza.
// La primera vez que sale una carta se guarda; si vuelve a salir igual, no se guarda otra.
// El álbum de cada jugador vive primero en este navegador (rápido y sin conexión);
// si tiene cuenta, cuenta.js lo sincroniza con la nube.
//
//   FSAlbum.add(card, "fran")    → { nueva: true|false, total: 7 }
//   FSAlbum.cards("fran")        → [carta, ...]      ("" = invitado)
//   FSAlbum.merge("fran", [...]) → suma cartas que faltan (sin repetir)
//   FSAlbum.onChange(fn)         → fn(usuario) cada vez que el álbum cambia

(function (global) {
  "use strict";

  const PREFIX = "fs-album:";
  const PAGES = ["normal", "shiny", "holo", "animated"]; // una página por rareza
  const listeners = [];

  // "@Fran", "Fran_1" → "fran_1". Solo letras, números, punto y guion bajo (máx. 20)
  function handle(text) {
    return String(text || "")
      .trim()
      .replace(/^@+/, "")
      .toLowerCase()
      .replace(/[^a-z0-9._]/g, "")
      .slice(0, 20);
  }
  const validUser = (u) => /^[a-z0-9._]{3,20}$/.test(u) && !/\.\.|^\.|\.$/.test(u);

  const keyOf = (user) => PREFIX + (handle(user) || "invitado");

  function load(user) {
    try {
      const v = JSON.parse(localStorage.getItem(keyOf(user)));
      if (v && Array.isArray(v.cards)) return v;
    } catch (e) {}
    return { cards: [] };
  }
  function write(user, data) {
    try {
      localStorage.setItem(keyOf(user), JSON.stringify(data));
    } catch (e) {}
    listeners.forEach((fn) => {
      try {
        fn(handle(user));
      } catch (e) {}
    });
  }

  // Una carta por escena + rareza dentro de cada álbum ("" = Free Spirits Center, "toh" = Top of the Hills).
  // Las cartas únicas de evento (evento:true) se cuentan aparte.
  const has = (data, card) =>
    card.evento
      ? data.cards.some(
          (c) => c.evento && (card.eventoId ? c.eventoId === card.eventoId : c.sceneId === card.sceneId)
        )
      : data.cards.some(
          (c) =>
            !c.evento &&
            (c.album || "") === (card.album || "") &&
            c.sceneId === card.sceneId &&
            c.rarity === card.rarity
        );

  const cards = (user) => load(user).cards;

  // Guarda la carta solo si es la primera vez que sale (misma escena y rareza)
  function add(card, user) {
    const data = load(user);
    if (has(data, card)) return { nueva: false, total: data.cards.length };
    data.cards.push(card);
    write(user, data);
    return { nueva: true, total: data.cards.length };
  }

  // Cartas especiales de eventos (hoja "Eventos"): una sola versión de cada una.
  // La carta viene de CardsEvento.roll(...). Se marca con evento:true y se guarda junto
  // a las demás, así también se sincroniza con la nube.
  //   FSAlbum.addEvento(card, "fran")  → { nueva: true|false, total }
  //   FSAlbum.eventos("fran")          → [carta, ...]
  //
  // Álbum del evento Top of the Hills: FSAlbum.add({...CardsEvento.roll(...), album:"toh"}, user)
  // eventoId identifica el evento que la entrega (p. ej. "sabado-5-dic"); solo se guarda una por evento.
  function addEvento(card, user, eventoId) {
    const data = load(user);
    const same = (c) => c.evento && (eventoId ? c.eventoId === eventoId : c.sceneId === card.sceneId);
    const prev = data.cards.find(same);
    if (prev) {
      // Una carta "pendiente" (sin dibujo) se reemplaza por la carta de prueba, y la de prueba por la oficial.
      const marcador = prev.pendiente && !prev.muestra;
      const prueba = prev.muestra && !card.muestra && !card.pendiente;
      if (!marcador && !prueba) return { nueva: false, total: data.cards.filter((c) => c.evento).length };
      data.cards = data.cards.map((c) => (c === prev ? Object.assign({}, card, { evento: true }, eventoId ? { eventoId } : {}) : c));
      write(user, data);
      return { nueva: true, total: data.cards.filter((c) => c.evento).length };
    }
    data.cards.push(Object.assign({}, card, { evento: true }, eventoId ? { eventoId } : {}));
    write(user, data);
    return { nueva: true, total: data.cards.filter((c) => c.evento).length };
  }
  const eventos = (user) => load(user).cards.filter((c) => c.evento);

  // Suma las cartas que faltan (de la nube o de otro álbum) sin repetir
  function merge(user, list) {
    const data = load(user);
    let changed = false;
    (list || []).forEach((c) => {
      if (c && c.sceneId && c.rarity && !has(data, c)) {
        data.cards.push(c);
        changed = true;
      }
    });
    if (changed) write(user, data);
    return changed;
  }

  // Pasa el álbum de invitado al de un usuario y vacía el de invitado
  function adopt(user) {
    const u = handle(user);
    if (!u) return false;
    const guest = load("");
    if (guest.cards.length) {
      merge(u, guest.cards.map((c) => Object.assign({}, c, { username: u })));
      try {
        localStorage.removeItem(keyOf(""));
      } catch (e) {}
    }
    return true;
  }

  global.FSAlbum = {
    PAGES,
    handle,
    validUser,
    cards,
    eventos,
    add,
    addEvento,
    merge,
    adopt,
    onChange: (fn) => listeners.push(fn),
  };
})(window);
