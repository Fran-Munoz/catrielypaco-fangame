(function (global) {
  "use strict";

  const PREFIX = "fs-album:";
  const PAGES = ["normal", "shiny", "holo", "animated"];
  const listeners = [];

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

  function add(card, user) {
    const data = load(user);
    if (has(data, card)) return { nueva: false, total: data.cards.length };
    data.cards.push(card);
    write(user, data);
    return { nueva: true, total: data.cards.length };
  }

  function addEvento(card, user, eventoId) {
    const data = load(user);
    const same = (c) => c.evento && (eventoId ? c.eventoId === eventoId : c.sceneId === card.sceneId);
    const prev = data.cards.find(same);
    if (prev) {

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

  function merge(user, list) {
    const data = load(user);
    let changed = false;
    (list || []).forEach((c) => {
      if (c && (c.sceneId || c.eventoId) && c.rarity && !has(data, c)) {
        data.cards.push(c);
        changed = true;
      }
    });
    if (changed) write(user, data);
    return changed;
  }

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
