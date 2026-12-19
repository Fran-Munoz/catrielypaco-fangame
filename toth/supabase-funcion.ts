import { createClient } from "npm:@supabase/supabase-js@2";
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5";

const PROYECTO = "albumcypfangame";
const DOMINIO = "@usuarios.freespirits.invalid";
const JUEGOS = ["vegas", "quema", "avion", "dj"];
const llaves = createRemoteJWKSet(new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"));

const cabeceras = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};
const responder = (cuerpo: unknown, estado = 200) => new Response(JSON.stringify(cuerpo), { status: estado, headers: cabeceras });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cabeceras });
  try {
    const { action, token, game, perf, won } = await req.json();
    const { payload } = await jwtVerify(String(token || ""), llaves, {
      issuer: "https://securetoken.google.com/" + PROYECTO,
      audience: PROYECTO,
    });
    const correo = String(payload.email || "");
    const usuario = correo.split("@")[0];
    const uid = String(payload.sub || "");
    if (!correo.endsWith(DOMINIO) || !/^[a-z0-9._]{3,20}$/.test(usuario) || !uid) return responder({ error: "cuenta_invalida" }, 400);

    const db = createClient(Deno.env.get("SUPABASE_URL") || "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "");
    let llamada: [string, Record<string, unknown>] | null = null;
    if (action === "state") llamada = ["toth_state", { p_user: usuario, p_uid: uid }];
    if (action === "runstart") llamada = ["toth_run_start", { p_user: usuario, p_uid: uid }];
    if (action === "runend") llamada = ["toth_run_end", { p_user: usuario, p_uid: uid }];
    if (action === "rank") llamada = ["toth_rank", { p_user: usuario, p_uid: uid }];
    if (action === "start" && JUEGOS.includes(game)) llamada = ["toth_start", { p_user: usuario, p_uid: uid, p_game: game }];
    if (action === "award" && JUEGOS.includes(game)) {
      llamada = ["toth_award", { p_user: usuario, p_uid: uid, p_game: game, p_perf: Math.round(Number(perf) || 0), p_won: won === true }];
    }
    if (!llamada) return responder({ error: "accion_invalida" }, 400);

    const { data, error } = await db.rpc(llamada[0], llamada[1]);
    if (error) return responder({ error: error.message }, 400);
    return responder(data);
  } catch (e) {
    return responder({ error: "no_autorizado" }, 401);
  }
});
