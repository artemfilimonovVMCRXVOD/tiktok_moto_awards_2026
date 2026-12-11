/* TikTok Moto Awards 2026 — cloud auth + cloud voting.
   Supabase RLS and SQL schema are required before this module can work. */
(() => {
  const client = window.tmaSupabase;
  if (!client) return;

  const $ = (id) => document.getElementById(id);
  const msg = (id, text, good=false) => {
    const el = $(id);
    if (el) { el.textContent = text; el.className = "form-message" + (good ? " good" : ""); }
  };
  const cleanHandle = (s) => String(s || "").trim().replace(/^@/, "").toLowerCase();
  const getSelectedCandidate = () => {
    const card = document.querySelector("#candidateGrid .candidate-card.selected");
    if (!card) return null;
    const index = Number(card.dataset.index);
    const candidateName = card.querySelector(".candidate-meta h3")?.textContent?.trim() || "";
    const handleText = card.querySelector(".candidate-meta p")?.textContent?.trim() || "";
    return { index, name: candidateName, handle: cleanHandle(handleText) };
  };
  const currentNominationIndex = () => Number($("nominationFilter")?.value || 0);
  const nominationTitles = [
    "Лучшая Alpha TikTok","Лучший стантер TikTok","Лучший эндурист TikTok",
    "Лучший мотоблогер TikTok","Лучший обзорщик мотоциклов","Лучший механик TikTok",
    "Лучший мотообзор года","Лучший мототурист TikTok","Лучший начинающий мотоблогер",
    "Лучший мотомонтаж TikTok","Лучший кастом-мотоцикл TikTok",
    "Лучший юмористический мотоконтент","Лучший мотоклип TikTok",
    "Лучшая мотокоманда TikTok","Лучшая машина"
  ];

  async function updateSessionUI() {
    const { data: { user } } = await client.auth.getUser();
    const panel = $("accountSession");
    if (!panel) return user;
    if (!user) {
      panel.hidden = true;
      return null;
    }
    const display = user.user_metadata?.name || user.email || "пользователь";
    panel.hidden = false;
    panel.innerHTML = `<div><span class="session-kicker">ОБЛАЧНЫЙ АККАУНТ</span><strong>Ты вошёл как ${escapeHtml(display)}</strong><small>Аккаунт синхронизирован через Supabase Auth.</small></div><button class="btn btn-outline" id="cloudLogout" type="button">Выйти</button>`;
    $("cloudLogout")?.addEventListener("click", async () => {
      const { error } = await client.auth.signOut();
      if (error) return alert(error.message);
      await updateSessionUI();
      msg("loginMessage", "Ты вышел из аккаунта.", true);
    });
    return user;
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  }

  // Auth is email/password because Supabase Auth does not authenticate by arbitrary username.
  const registerForm = $("registerForm");
  registerForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    const username = $("regUsername")?.value.trim() || "";
    const email = $("regEmail")?.value.trim() || "";
    const password = $("regPassword")?.value || "";
    const confirm = $("regPasswordConfirm")?.value || "";
    if (!/^[a-zA-Z0-9_.]{3,24}$/.test(username)) return msg("registerMessage", "Ник: 3–24 символа, латиница, цифры, точка или _.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return msg("registerMessage", "Укажи действующий адрес электронной почты.");
    if (password.length < 8) return msg("registerMessage", "Пароль должен содержать минимум 8 символов.");
    if (password !== confirm) return msg("registerMessage", "Пароли не совпадают.");
    const button = registerForm.querySelector('button[type="submit"]');
    if (button) { button.disabled = true; button.textContent = "Создаём аккаунт…"; }
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: { name: username },
        emailRedirectTo: "https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/"
      }
    });
    if (button) { button.disabled = false; button.textContent = "Создать аккаунт ↗"; }
    if (error) return msg("registerMessage", error.message);
    registerForm.reset();
    if (data.session) {
      msg("registerMessage", "Регистрация выполнена. Ты вошёл в облачный аккаунт.", true);
      await updateSessionUI();
    } else {
      msg("registerMessage", "Аккаунт создан. Проверь почту и подтверди адрес, затем войди.", true);
    }
  }, true);

  // Resend confirmation for an existing, unconfirmed email account.
  const resendForm = $("resendConfirmationForm");
  resendForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    const email = $("resendEmail")?.value.trim() || "";
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
      return msg("resendMessage", "Укажи действующий адрес электронной почты.");
    }
    const button = resendForm.querySelector('button[type="submit"]');
    if (button) { button.disabled = true; button.textContent = "Отправляем…"; }
    const { error } = await client.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: "https://artemfilimonovvmcrxvod.github.io/tiktok_moto_awards_2026/"
      }
    });
    if (button) { button.disabled = false; button.textContent = "Отправить письмо ещё раз ↗"; }
    if (error) return msg("resendMessage", error.message);
    resendForm.reset();
    msg("resendMessage", "Если для этого адреса есть неподтверждённый аккаунт, письмо отправлено. Проверь входящие и папку «Спам».", true);
  }, true);

  const loginForm = $("loginForm");
  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    const email = $("loginEmail")?.value.trim() || "";
    const password = $("loginPassword")?.value || "";
    if (!email || !password) return msg("loginMessage", "Укажи email и пароль.");
    const button = loginForm.querySelector('button[type="submit"]');
    if (button) { button.disabled = true; button.textContent = "Входим…"; }
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (button) { button.disabled = false; button.textContent = "Войти в аккаунт ↗"; }
    if (error) return msg("loginMessage", error.message);
    loginForm.reset();
    msg("loginMessage", "Вход выполнен через облачный аккаунт.", true);
    await updateSessionUI();
  }, true);

  // Prevent the old local-only admin password flow from being mistaken for secure admin access.
  const adminSetup = $("adminSetupForm");
  adminSetup?.addEventListener("submit", e => {
    e.preventDefault(); e.stopImmediatePropagation();
    msg("adminSetupMessage", "Локальный пароль отключён. Администратор назначается владельцем проекта через SQL в Supabase.");
  }, true);
  const adminLogin = $("adminLoginForm");
  adminLogin?.addEventListener("submit", e => {
    e.preventDefault(); e.stopImmediatePropagation();
    msg("adminLoginMessage", "Вход администратора выполняется через обычный облачный аккаунт с ролью admin. Сначала назначь роль по инструкции SUPABASE_SETUP_RU.txt.");
  }, true);

  // Cast a real vote into Postgres. The unique DB constraint enforces one vote per account/category.
  document.addEventListener("click", async (e) => {
    const button = e.target.closest("#submitVoteBtn");
    if (!button) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const deadline = new Date("2027-01-01T20:00:00+03:00").getTime();
    if (Date.now() >= deadline) {
      window.toast?.("Голосование завершено.");
      return;
    }
    const { data: { user }, error: userError } = await client.auth.getUser();
    if (userError || !user) {
      window.toast?.("Сначала зарегистрируйся или войди в облачный аккаунт.");
      $("account")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    const candidate = getSelectedCandidate();
    if (!candidate?.handle) {
      window.toast?.("Сначала выбери участника.");
      return;
    }
    const nomIndex = currentNominationIndex();
    const nominationTitle = nominationTitles[nomIndex];
    button.disabled = true;
    button.textContent = "Отправляем голос…";
    const nominationResult = await client.from("nominations")
      .select("id").eq("title", nominationTitle).eq("is_active", true).single();
    if (nominationResult.error) {
      button.disabled = false; button.textContent = "Подтвердить голос";
      window.toast?.("Не найдена номинация в облачной базе. Проверь SQL-миграцию.");
      console.error(nominationResult.error);
      return;
    }
    const candidateResult = await client.from("candidates")
      .select("id").eq("nomination_id", nominationResult.data.id)
      .eq("tiktok_handle", candidate.handle).eq("status", "approved").single();
    if (candidateResult.error) {
      button.disabled = false; button.textContent = "Подтвердить голос";
      window.toast?.("Участник ещё не добавлен в облачную базу для этой номинации.");
      console.error(candidateResult.error);
      return;
    }
    const voteResult = await client.from("votes").insert({
      user_id: user.id,
      nomination_id: nominationResult.data.id,
      candidate_id: candidateResult.data.id
    });
    if (voteResult.error) {
      button.disabled = false; button.textContent = "Подтвердить голос";
      if (voteResult.error.code === "23505") window.toast?.("В этой номинации ты уже голосовал.");
      else window.toast?.(voteResult.error.message || "Не удалось сохранить голос.");
      console.error(voteResult.error);
      return;
    }
    button.textContent = "✓ ГОЛОС ПРИНЯТ";
    const panel = $("nextNominationPanel");
    panel?.classList.add("vote-confirmed");
    window.toast?.("Голос сохранён в облачной базе!");
    await refreshCloudTallies();
  }, true);

  async function refreshCloudTallies() {
    const { data, error } = await client.rpc("public_vote_tallies");
    if (error) {
      console.warn("[TMA] Aggregate tally unavailable:", error.message);
      return;
    }
    // Existing prize renderer consumes a local-compatible array. Only aggregate counts
    // are returned by the RPC; voter identities are never exposed to public visitors.
    const synthetic = [];
    (data || []).forEach(row => {
      for (let i = 0; i < Number(row.vote_count || 0); i++) {
        synthetic.push({
          id: `cloud-${row.nomination_id}-${row.candidate_id}-${i}`,
          nomination: nominationTitles.indexOf(row.nomination_title),
          candidateHandle: row.tiktok_handle,
          candidateName: row.display_name,
          voter: "cloud",
          created: new Date().toISOString(),
          manual: false
        });
      }
    });
    localStorage.setItem("tma2026_votes", JSON.stringify(synthetic));
    if (typeof window.renderPrizes === "function") window.renderPrizes();
  }
  window.tmaRefreshCloudTallies = refreshCloudTallies;

  client.auth.onAuthStateChange(() => {
    setTimeout(updateSessionUI, 0);
  });
  updateSessionUI();
  refreshCloudTallies();
  setInterval(refreshCloudTallies, 30000);

  // Show explicit cloud status rather than claiming that a local-only admin panel is secure.
  const localNotice = document.querySelector("#account .local-notice");
  if (localNotice) localNotice.textContent =
    "Облачный режим: регистрация и голоса используют Supabase. Для работы сначала примени SQL-схему и добавь кандидатов. Админ-управление участниками и журналом голосов пока выполняется через Supabase Dashboard.";
})();
