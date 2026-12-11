import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const url = Deno.env.get("SUPABASE_URL")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const allowedOrigin = "https://artemfilimonovvmcrxvod.github.io";
const cors = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: cors });
const hash = async (value: string) => {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes)).map(x => x.toString(16).padStart(2, "0")).join("");
};
const cleanHandle = (value: unknown) => String(value || "").trim().replace(/^@/, "").toLowerCase();
const validHandle = (value: string) => /^[a-z0-9_.]{3,32}$/.test(value);
const signIn = async (email: string, password: string, apiKey: string): Promise<{ session?: any; error?: string }> => {
  const response = await fetch(url + "/auth/v1/token?grant_type=password", {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: apiKey },
    body: JSON.stringify({ email, password }),
  });
  const result = await response.json();
  if (!response.ok) return { error: result?.msg || result?.message || "Неверный ник или пароль." };
  return { session: result };
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  const origin = req.headers.get("origin");
  if (origin && origin !== allowedOrigin) return reply({ error: "Недопустимый источник запроса." }, 403);
  try {
    const apiKey = req.headers.get("apikey") || "";
    if (!apiKey) return reply({ error: "Не удалось проверить приложение." }, 401);
    const body = await req.json();
    const action = String(body.action || "");
    const method = String(body.contact_method || "");
    const handle = cleanHandle(body.contact_value);
    const loginKey = method + ":" + handle;
    const password = String(body.password || "");
    const ip = (req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown").split(",")[0].trim();
    const ipHash = await hash("ip:" + ip);
    if (!["tiktok", "telegram"].includes(method) || !validHandle(handle))
      return reply({ error: "Укажи корректный TikTok или Telegram ник." }, 400);
    if (password.length < 8 || password.length > 72)
      return reply({ error: "Пароль должен содержать от 8 до 72 символов." }, 400);

    if (action === "register") {
      const { data: allowed, error: limitError } = await admin.rpc("tma_rate_limit", {
        p_bucket_hash: await hash("signup:" + ipHash), p_max_attempts: 5, p_window_seconds: 3600,
      });
      if (limitError || allowed !== true)
        return reply({ error: "Слишком много попыток регистрации. Попробуй позже." }, 429);
      const displayName = String(body.display_name || "").trim().slice(0, 40) || "@" + handle;
      const { data: existing, error: lookupError } = await admin.from("profiles")
        .select("id").eq("login_key", loginKey).maybeSingle();
      if (lookupError) return reply({ error: "Не удалось проверить ник. Попробуй позже." }, 500);
      if (existing) return reply({ error: "Этот ник уже зарегистрирован. Проверь платформу или войди в аккаунт." }, 409);
      const syntheticEmail = (await hash("tma-login:" + loginKey)) + "@auth.tiktok-moto-awards.invalid";
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email: syntheticEmail, password, email_confirm: true,
        user_metadata: { name: displayName, contact_method: method, contact_value: handle },
      });
      if (createError || !created.user)
        return reply({ error: createError?.message || "Не удалось создать аккаунт." }, 400);
      const { error: profileError } = await admin.from("profiles")
        .update({ login_key: loginKey, email: null }).eq("id", created.user.id);
      if (profileError) {
        await admin.auth.admin.deleteUser(created.user.id);
        return reply({ error: "Не удалось сохранить ник аккаунта. Попробуй ещё раз." }, 500);
      }
      const result = await signIn(syntheticEmail, password, apiKey);
      if (result.error || !result.session)
        return reply({ message: "Аккаунт создан. Теперь войди с тем же ником и паролем." });
      return reply({ session: result.session, message: "Аккаунт создан. Получи одноразовый код у организатора." });
    }

    if (action === "login") {
      const { data: allowed, error: limitError } = await admin.rpc("tma_rate_limit", {
        p_bucket_hash: await hash("login-ip:" + ipHash), p_max_attempts: 25, p_window_seconds: 3600,
      });
      if (limitError || allowed !== true)
        return reply({ error: "Слишком много попыток входа. Попробуй позже." }, 429);
      const { data: profile, error: profileError } = await admin.from("profiles")
        .select("id").eq("login_key", loginKey).maybeSingle();
      if (profileError || !profile) return reply({ error: "Неверный ник или пароль." }, 401);
      const { data: authData, error: authError } = await admin.auth.admin.getUserById(profile.id);
      const email = authData?.user?.email;
      if (authError || !email) return reply({ error: "Неверный ник или пароль." }, 401);
      const result = await signIn(email, password, apiKey);
      if (result.error || !result.session) return reply({ error: "Неверный ник или пароль." }, 401);
      return reply({ session: result.session, message: "Вход выполнен." });
    }
    return reply({ error: "Неизвестное действие." }, 400);
  } catch (_error) {
    return reply({ error: "Внутренняя ошибка сервера. Попробуй позже." }, 500);
  }
});