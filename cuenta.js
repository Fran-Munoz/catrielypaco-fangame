// Cuentas del juego: usuario + contraseña (sin correo, sin Instagram).
//
//   FSCuenta.listo            → promesa que se cumple cuando se sabe si hay sesión
//   FSCuenta.usuario()        → "fran" o "" (invitado / sin sesión)
//   FSCuenta.esInvitado()     → true si eligió jugar de invitado
//   FSCuenta.existe("fran")   → promesa: ¿ya existe ese usuario?
//   FSCuenta.crear(u, clave)  → promesa: crea el usuario y entra
//   FSCuenta.entrar(u, clave) → promesa: entra (lanza Error con mensaje si falla)
//   FSCuenta.invitado()       → juega sin cuenta
//   FSCuenta.salir()          → cierra la sesión
//   FSCuenta.onCambio(fn)     → fn(sesion) cuando cambia la sesión
//
// Dos modos:
//  · "firebase": si existe window.FS_FIREBASE (ver firebase-config.js). Las cuentas y el
//    álbum viven en la nube y funcionan desde cualquier dispositivo.
//  · "local": si no hay configuración. Las cuentas viven SOLO en este navegador (sirve para
//    probar el juego, no para guardar de verdad).
//
// Firebase no tiene "usuario sin correo", así que cada usuario se guarda como un correo
// inventado (usuario@usuarios.freespirits.invalid). Nunca se envía nada a esa dirección.

(function (global) {
  "use strict";

  const SESION = "fs-sesion";
  const DOMINIO = "@usuarios.freespirits.invalid";
  const FIREBASE_VERSION = "10.12.2";
  const listeners = [];
  let sesion = null; // { usuario } | { invitado: true } | null

  const mail = (u) => u + DOMINIO;
  const fail = (m) => {
    throw new Error(m);
  };

  function leerSesion() {
    try {
      return JSON.parse(localStorage.getItem(SESION));
    } catch (e) {
      return null;
    }
  }
  function guardarSesion(s) {
    sesion = s;
    try {
      if (s) localStorage.setItem(SESION, JSON.stringify(s));
      else localStorage.removeItem(SESION);
    } catch (e) {}
    listeners.forEach((fn) => {
      try {
        fn(sesion);
      } catch (e) {}
    });
  }

  /* ---------------- Modo local (pruebas) ---------------- */
  const local = {
    nombre: "local",
    cuentas() {
      try {
        return JSON.parse(localStorage.getItem("fs-cuentas")) || {};
      } catch (e) {
        return {};
      }
    },
    hash(t) {
      let h = 5381;
      for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0;
      return String(h);
    },
    async init() {
      const s = leerSesion();
      return s && s.usuario && this.cuentas()[s.usuario] ? s.usuario : "";
    },
    async existe(u) {
      return !!this.cuentas()[u];
    },
    async crear(u, c) {
      const all = this.cuentas();
      if (all[u]) fail("Ese usuario ya existe.");
      all[u] = this.hash(c);
      localStorage.setItem("fs-cuentas", JSON.stringify(all));
    },
    async entrar(u, c) {
      if (this.cuentas()[u] !== this.hash(c)) fail("Contraseña incorrecta.");
    },
    async salir() {},
    async pull() {
      return [];
    },
    async push() {},
  };

  /* ---------------- Modo Firebase ---------------- */
  function firebaseBackend(cfg) {
    let auth, db, boot;
    const cargar = (src) =>
      new Promise((ok, ko) => {
        const s = document.createElement("script");
        s.src = src;
        s.onload = ok;
        s.onerror = () => ko(new Error("No se pudo cargar Firebase"));
        document.head.appendChild(s);
      });
    const base = "https://www.gstatic.com/firebasejs/" + FIREBASE_VERSION + "/";
    function iniciar() {
      if (!boot) {
        boot = (async () => {
          if (!global.firebase) {
            await cargar(base + "firebase-app-compat.js");
            await Promise.all([
              cargar(base + "firebase-auth-compat.js"),
              cargar(base + "firebase-firestore-compat.js"),
            ]);
          }
          if (!global.firebase.apps.length) global.firebase.initializeApp(cfg);
          auth = global.firebase.auth();
          db = global.firebase.firestore();
        })();
      }
      return boot;
    }
    function traducir(e) {
      const c = (e && e.code) || "";
      if (/invalid-credential|wrong-password|user-not-found/.test(c)) return "Contraseña incorrecta.";
      if (/weak-password/.test(c)) return "La contraseña debe tener al menos 6 caracteres.";
      if (/email-already-in-use/.test(c)) return "Ese usuario ya existe.";
      if (/network/.test(c)) return "Sin conexión. Revisa tu internet.";
      if (/too-many-requests/.test(c)) return "Demasiados intentos. Espera un momento.";
      return (e && e.message && !/^Firebase|auth\//.test(e.message) ? e.message : "") || "No se pudo completar. Inténtalo de nuevo.";
    }
    const envolver = (fn) => async (...a) => {
      try {
        await iniciar();
        return await fn(...a);
      } catch (e) {
        throw new Error(traducir(e));
      }
    };
    return {
      nombre: "firebase",
      async init() {
        await iniciar();
        const user = await new Promise((res) => {
          const off = auth.onAuthStateChanged((x) => {
            off();
            res(x);
          });
        });
        return user && user.email ? user.email.split("@")[0] : "";
      },
      existe: envolver(async (u) => (await db.collection("usuarios").doc(u).get()).exists),
      crear: envolver(async (u, c) => {
        const cred = await auth.createUserWithEmailAndPassword(mail(u), c);
        try {
          await db.collection("usuarios").doc(u).set({ uid: cred.user.uid });
        } catch (e) {
          await cred.user.delete().catch(() => {});
          fail("Ese usuario ya existe.");
        }
      }),
      entrar: envolver(async (u, c) => {
        await auth.signInWithEmailAndPassword(mail(u), c);
      }),
      salir: envolver(async () => {
        await auth.signOut();
      }),
      pull: envolver(async () => {
        if (!auth.currentUser) return [];
        const d = await db.collection("albumes").doc(auth.currentUser.uid).get();
        return d.exists ? d.data().cartas || [] : [];
      }),
      push: envolver(async (u, cartas) => {
        if (!auth.currentUser) return;
        await db.collection("albumes").doc(auth.currentUser.uid).set({ usuario: u, cartas });
      }),
    };
  }

  const backend = global.FS_FIREBASE && global.FS_FIREBASE.apiKey ? firebaseBackend(global.FS_FIREBASE) : local;

  /* ---------------- API ---------------- */
  async function abrirSesion(u) {
    FSAlbum.adopt(u); // lo que jugó de invitado pasa a su álbum
    guardarSesion({ usuario: u });
    try {
      FSAlbum.merge(u, await backend.pull(u)); // lo que ya tenía en la nube
      await backend.push(u, FSAlbum.cards(u)); // y se sube lo que faltaba
    } catch (e) {}
  }

  function limpiarUsuario(t) {
    const u = FSAlbum.handle(t);
    if (!FSAlbum.validUser(u)) fail("El usuario debe tener de 3 a 20 letras, números, punto o guion bajo.");
    return u;
  }

  // Cada vez que cambia el álbum de quien tiene sesión, se sube a la nube
  let timer = null;
  FSAlbum.onChange((u) => {
    if (!sesion || sesion.usuario !== u) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      backend.push(u, FSAlbum.cards(u)).catch(() => {});
    }, 400);
  });

  const listo = (async () => {
    let u = "";
    try {
      u = await backend.init();
    } catch (e) {
      const s = leerSesion(); // sin conexión: se confía en la sesión guardada
      u = (s && s.usuario) || "";
    }
    const guardada = leerSesion();
    if (u) {
      sesion = { usuario: u };
      guardarSesion(sesion);
      try {
        FSAlbum.merge(u, await backend.pull(u));
      } catch (e) {}
    } else if (guardada && guardada.invitado) sesion = guardada;
    else guardarSesion(null);
  })();

  global.FSCuenta = {
    listo,
    modo: backend.nombre,
    sesion: () => sesion,
    usuario: () => (sesion && sesion.usuario) || "",
    esInvitado: () => !!(sesion && sesion.invitado),
    onCambio: (fn) => listeners.push(fn),
    async existe(t) {
      return backend.existe(limpiarUsuario(t));
    },
    async crear(t, clave) {
      const u = limpiarUsuario(t);
      if (String(clave || "").length < 6) fail("La contraseña debe tener al menos 6 caracteres.");
      await backend.crear(u, clave);
      await abrirSesion(u);
    },
    async entrar(t, clave) {
      const u = limpiarUsuario(t);
      await backend.entrar(u, String(clave || ""));
      await abrirSesion(u);
    },
    invitado() {
      guardarSesion({ invitado: true });
    },
    async salir() {
      try {
        await backend.salir();
      } catch (e) {}
      guardarSesion(null);
    },
  };
})(window);
