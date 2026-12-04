// Cuentas del juego: usuario + contraseña (sin correo, sin Instagram).
//
//   FSCuenta.listo            → promesa que se cumple cuando se sabe si hay sesión
//   FSCuenta.usuario()        → "fran" o "" (invitado / sin sesión)
//   FSCuenta.esInvitado()     → true si eligió jugar de invitado
//   FSCuenta.existe("fran")   → promesa: ¿ya existe ese usuario?
//   FSCuenta.crear(u, clave, nombre) → promesa: crea el usuario (con su nombre para las cartas) y entra
//   FSCuenta.nombre()         → el nombre guardado de quien tiene sesión ("" si no tiene)
//   FSCuenta.guardarNombre(n) → guarda el nombre para siempre (en la cuenta)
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
      return { cartas: [], nombre: "" };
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
        const correo = mail(u);
        let quitar = () => {};
        const sesionLista = new Promise((ok) => {
          quitar = auth.onAuthStateChanged((x) => {
            if (x && x.email === correo) ok();
          });
        });
        try {
          await Promise.race([auth.signInWithEmailAndPassword(correo, c), sesionLista]);
        } finally {
          quitar();
        }
      }),
      salir: envolver(async () => {
        await auth.signOut();
      }),
      pull: envolver(async () => {
        if (!auth.currentUser) return { cartas: [], nombre: "" };
        const d = await db.collection("albumes").doc(auth.currentUser.uid).get();
        const x = d.exists ? d.data() : {};
        return { cartas: x.cartas || [], nombre: x.nombre || "" };
      }),
      push: envolver(async (u, cartas, nombre) => {
        if (!auth.currentUser) return;
        await db.collection("albumes").doc(auth.currentUser.uid).set({ usuario: u, nombre: nombre || "", cartas });
      }),
    };
  }

  const backend = global.FS_FIREBASE && global.FS_FIREBASE.apiKey ? firebaseBackend(global.FS_FIREBASE) : local;

  /* ---------------- Nombre para las cartas (se guarda con la cuenta) ---------------- */
  const NOMBRE = "fs-nombre:";
  const limpiarNombre = (t) =>
    String(t || "").replace(/[^A-Za-z0-9ÁÉÍÓÚÑÜáéíóúñü ._-]/g, "").trim().slice(0, 21);
  function nombreLocal(u) {
    try {
      return localStorage.getItem(NOMBRE + u) || "";
    } catch (e) {
      return "";
    }
  }
  function ponerNombreLocal(u, n) {
    try {
      localStorage.setItem(NOMBRE + u, n);
    } catch (e) {}
  }

  /* ---------------- API ---------------- */
  // Trae lo de la nube (cartas y nombre), lo junta con lo local y sube lo que faltaba
  async function sincronizar(u) {
    const nube = await backend.pull(u);
    FSAlbum.merge(u, nube.cartas);
    if (nube.nombre) ponerNombreLocal(u, nube.nombre);
    await backend.push(u, FSAlbum.cards(u), nombreLocal(u));
  }
  async function abrirSesion(u) {
    FSAlbum.adopt(u); // lo que jugó de invitado pasa a su álbum
    guardarSesion({ usuario: u });
    sincronizar(u).catch(() => {});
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
      backend.push(u, FSAlbum.cards(u), nombreLocal(u)).catch(() => {});
    }, 400);
  });

  const listo = (async () => {
    let u = "";
    try {
      // Si Firebase no responde en 6 segundos, se sigue sin conexión
      u = await Promise.race([
        backend.init(),
        new Promise((_, no) => setTimeout(() => no(new Error("tiempo")), 6000)),
      ]);
    } catch (e) {
      const s = leerSesion(); // sin conexión: se confía en la sesión guardada
      u = (s && s.usuario) || "";
    }
    const guardada = leerSesion();
    if (u) {
      sesion = { usuario: u };
      guardarSesion(sesion);
      backend
        .pull(u)
        .then((nube) => {
          FSAlbum.merge(u, nube.cartas);
          if (nube.nombre) ponerNombreLocal(u, nube.nombre);
        })
        .catch(() => {});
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
    nombre: () => (sesion && sesion.usuario ? nombreLocal(sesion.usuario) : ""),
    guardarNombre(n) {
      const u = sesion && sesion.usuario;
      const limpio = limpiarNombre(n);
      if (!u || !limpio) return;
      ponerNombreLocal(u, limpio);
      backend.push(u, FSAlbum.cards(u), limpio).catch(() => {});
    },
    async crear(t, clave, nombre) {
      const u = limpiarUsuario(t);
      const n = limpiarNombre(nombre);
      if (!n) fail("Escribe tu nombre.");
      if (String(clave || "").length < 6) fail("La contraseña debe tener al menos 6 caracteres.");
      await backend.crear(u, clave);
      ponerNombreLocal(u, n);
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
