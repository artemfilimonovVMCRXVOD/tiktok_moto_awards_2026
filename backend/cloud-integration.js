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
    const adminDash = $("adminDashboard");
    const adminLoginWrap = $("adminLoginWrap");
    const adminSetupWrap = $("adminSetupWrap");
    const verifyWrap = $("manualCodeVerify");
    if (!user) {
      if (panel) panel.hidden = true;
      if (adminDash) adminDash.hidden = true;
      if (adminLoginWrap) adminLoginWrap.hidden = true;
      if (adminSetupWrap) adminSetupWrap.hidden = true;
      if (verifyWrap) verifyWrap.hidden = true;
      return null;
    }
    const { data: profile } = await client.from("profiles")
      .select("role,approval_status,contact_method,contact_value").eq("id", user.id).maybeSingle();
    const display = user.user_metadata?.name || "пользователь";
    if (panel) {
      panel.hidden = false;
      panel.innerHTML = `<div><span class="session-kicker">ОБЛАЧНЫЙ АККАУНТ</span><strong>Ты вошёл как ${escapeHtml(display)}</strong><small>${profile?.role === "admin" ? "Администратор проекта." : profile?.approval_status === "approved" ? "Аккаунт подтверждён." : "Ожидает подтверждения организатором."}</small></div><button class="btn btn-outline" id="cloudLogout" type="button">Выйти</button>`;
      $("cloudLogout")?.addEventListener("click", async () => {
        await client.auth.signOut();
        await updateSessionUI();
        msg("loginMessage", "Ты вышел из аккаунта.", true);
      });
    }
    if (profile?.role === "admin") {
      if (adminLoginWrap) adminLoginWrap.hidden = true;
      if (adminSetupWrap) adminSetupWrap.hidden = true;
      if (adminDash) {
        adminDash.hidden = false;
        adminDash.querySelector(".admin-columns")?.setAttribute("hidden", "");
        adminDash.querySelector(".admin-votes-card")?.setAttribute("hidden", "");
      }
      await renderPendingRegistrations();
      await ensureCloudAdminCandidatesPanel();
      await refreshCloudCandidates();
      await ensureCloudAdminVotesPanel();
      await renderCloudAdminVotes();
    } else {
      if (adminDash) adminDash.hidden = true;
      if (adminLoginWrap) adminLoginWrap.hidden = true;
      if (adminSetupWrap) adminSetupWrap.hidden = true;
      if (verifyWrap) {
        verifyWrap.hidden = profile?.approval_status === "approved";
        const status = $("manualCodeStatus");
        if (status) status.textContent = profile?.approval_status === "approved"
          ? "Аккаунт подтверждён."
          : "Заявка ожидает проверки. Получи код у организатора в выбранном мессенджере.";
      }
    }
    return user;
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  }

  // Manual TikTok/Telegram approval UI; all approval decisions are enforced server-side.
  const registerForm = $("registerForm");
  if (registerForm && !$("regContactMethod")) {
    const button = registerForm.querySelector('button[type="submit"]');
    const fields = document.createElement("div");
    fields.innerHTML = `<label for="regContactMethod">ГДЕ С ТОБОЙ СВЯЗАТЬСЯ</label>
      <select id="regContactMethod" required><option value="tiktok">TikTok</option><option value="telegram">Telegram</option></select>
      <label for="regContactValue">ТВОЙ НИК В ${"TikTok / Telegram"}</label>
      <input id="regContactValue" placeholder="@username" autocomplete="off" autocapitalize="none" spellcheck="false" required>
      <p class="contact-field-hint">Этот ник будет логином. Вход выполняется с выбранной платформой и паролем. Организатор отправит код именно сюда.</p>`;
    registerForm.insertBefore(fields, button);
  }
  const resendOld = $("resendConfirmationForm");
  if (resendOld) resendOld.hidden = true;
  const accountSection = $("account");
  if (accountSection && !$("manualCodeVerify")) {
    const verify = document.createElement("form");
    verify.className = "account-card";
    verify.id = "manualCodeVerify";
    verify.hidden = true;
    verify.style.cssText = "max-width:520px;margin:22px auto 0";
    verify.innerHTML = `<h3>ПОДТВЕРЖДЕНИЕ РЕГИСТРАЦИИ</h3>
      <p id="manualCodeStatus" class="admin-hint">Ожидает подтверждения организатором.</p>
      <label for="manualCodeInput">ОДНОРАЗОВЫЙ КОД ОТ ОРГАНИЗАТОРА</label>
      <input id="manualCodeInput" inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="8 цифр" required>
      <button class="btn btn-red" type="submit">Подтвердить аккаунт ↗</button>
      <p class="form-message" id="manualCodeMessage" aria-live="polite"></p>`;
    $("accountSession")?.after(verify);
    verify.addEventListener("submit", async (e) => {
      e.preventDefault();
      const code = $("manualCodeInput").value.trim();
      const { data, error } = await client.functions.invoke("manual-registration", { body: { action: "verify_code", code } });
      if (error || data?.error) return msg("manualCodeMessage", data?.error || error.message);
      msg("manualCodeMessage", data.message || "Аккаунт подтверждён.", true);
      verify.reset();
      await updateSessionUI();
    });
  }
  if ($("adminDashboard") && !$("pendingRegistrationsPanel")) {
    const panel = document.createElement("section");
    panel.className = "account-card";
    panel.id = "pendingRegistrationsPanel";
    panel.style.cssText = "margin:20px 0";
    panel.innerHTML = `<h3>ЗАЯВКИ НА РЕГИСТРАЦИЮ</h3>
      <p class="admin-hint">Создавай одноразовые коды и отправляй их участникам вручную через TikTok или Telegram. Код действует 24 часа.</p>
      <div id="pendingRegistrationsList"><p class="admin-empty">Загружаем заявки…</p></div>
      <p class="form-message" id="pendingAdminMessage" aria-live="polite"></p>`;
    $("adminDashboard").prepend(panel);
  }
  async function refreshCloudCandidates() {
    const { data, error } = await client.from("candidates")
      .select("display_name,tiktok_handle,avatar_url,status")
      .eq("status", "approved").order("display_name").limit(1000);
    if (error) {
      console.warn("[TMA] Shared candidate list unavailable:", error.message);
      return;
    }
    const unique = new Map();
    (data || []).forEach(row => {
      const handle = cleanHandle(row.tiktok_handle);
      if (!handle || unique.has(handle)) return;
      unique.set(handle, {
        handle,
        name: row.display_name || "@" + handle,
        displayHandle: "@" + handle,
        status: "УЧАСТНИК ПРЕМИИ",
        avatar: row.avatar_url || "assets/avatar-01.webp",
        cloud: true
      });
    });
    if (typeof window.tmaSetCloudCandidates === "function")
      window.tmaSetCloudCandidates([...unique.values()]);
  }

  async function uploadCandidateAvatar(file, handle) {
    if (!file) return null;
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type) || file.size > 5 * 1024 * 1024)
      throw new Error("Фото должно быть JPG, PNG, WebP или GIF и не больше 5 МБ.");
    const extension = ({ "image/jpeg":"jpg", "image/png":"png", "image/webp":"webp", "image/gif":"gif" })[file.type];
    const random = window.crypto?.randomUUID?.() || (Date.now() + "-" + Math.random().toString(16).slice(2));
    const path = cleanHandle(handle) + "/" + random + "." + extension;
    const { error } = await client.storage.from("candidate-avatars").upload(path, file, {
      cacheControl: "31536000", upsert: false, contentType: file.type
    });
    if (error) throw new Error("Не удалось загрузить фото: " + error.message);
    return client.storage.from("candidate-avatars").getPublicUrl(path).data.publicUrl;
  }

  async function refreshCloudAdminCandidatesList() {
    const target = $("cloudAdminCandidatesList");
    if (!target) return;
    const { data, error } = await client.from("candidates")
      .select("display_name,tiktok_handle,status")
      .order("display_name").limit(1000);
    if (error) {
      target.innerHTML = '<p class="admin-empty">Не удалось загрузить участников из базы.</p>';
      return;
    }
    const unique = new Map();
    (data || []).forEach(row => {
      const handle = cleanHandle(row.tiktok_handle);
      if (!handle) return;
      const item = unique.get(handle) || { name: row.display_name || "@" + handle, count: 0, status: row.status };
      item.count++;
      if (row.status === "approved") item.status = "approved";
      unique.set(handle, item);
    });
    const rows = [...unique.entries()].sort((a,b)=>a[0].localeCompare(b[0]));
    target.innerHTML = rows.length
      ? rows.map(([handle,item]) => '<div class="admin-list-row"><span><b>' + escapeHtml(item.name) + '</b><small style="display:block">@' + escapeHtml(handle) + ' · ' + item.count + ' номинаций · ' + (item.status === "approved" ? "допущен" : "не допущен") + '</small></span></div>').join("")
      : '<p class="admin-empty">Пока нет участников в облачной базе.</p>';
  }

  async function addCandidateToCloud(handle, avatarUrl) {
    const result = await client.functions.invoke("admin-votes", {
      body: { action: "add_candidate", handle, avatar_url: avatarUrl || null }
    });
    if (result.error || result.data?.error)
      throw new Error(await readableFunctionError(result.error, result.data));
    return result.data;
  }

  let localCandidateMigrationPromise = null;
  async function migrateLocalCandidatesToCloud() {
    if (localCandidateMigrationPromise) return localCandidateMigrationPromise;
    localCandidateMigrationPromise = (async () => {
    if (localStorage.getItem("tma2026_cloud_candidate_migration_v1") === "done") return;
    let legacy = [];
    try { legacy = JSON.parse(localStorage.getItem("tma2026_custom_candidates") || "[]"); } catch {}
    if (!Array.isArray(legacy) || !legacy.length) {
      localStorage.setItem("tma2026_cloud_candidate_migration_v1", "done");
      return;
    }
    for (const candidate of legacy) {
      const handle = cleanHandle(candidate?.handle);
      if (!/^[a-z0-9_.]{3,30}$/.test(handle)) continue;
      let avatarUrl = null;
      if (typeof candidate.avatar === "string" && candidate.avatar.startsWith("data:image/")) {
        try {
          const blob = await (await fetch(candidate.avatar)).blob();
          const file = new File([blob], handle + ".image", { type: blob.type });
          avatarUrl = await uploadCandidateAvatar(file, handle);
        } catch (error) {
          console.warn("[TMA] Old candidate photo migration skipped:", error);
        }
      } else if (typeof candidate.avatar === "string" && candidate.avatar.includes("/storage/v1/object/public/candidate-avatars/")) {
        avatarUrl = candidate.avatar;
      }
      await addCandidateToCloud(handle, avatarUrl);
    }
    localStorage.setItem("tma2026_cloud_candidate_migration_v1", "done");
    })();
    try { await localCandidateMigrationPromise; }
    finally { localCandidateMigrationPromise = null; }
  }

  async function ensureCloudAdminCandidatesPanel() {
    const dashboard = $("adminDashboard");
    if (!dashboard) return;
    let panel = $("cloudCandidateAdminPanel");
    if (!panel) {
      panel = document.createElement("section");
      panel.className = "account-card";
      panel.id = "cloudCandidateAdminPanel";
      panel.style.cssText = "margin:20px 0";
      panel.innerHTML = '<h3>УЧАСТНИКИ ПРЕМИИ</h3><p class="admin-hint">Добавляй участника один раз — он появится в списке на всех устройствах и во всех 15 номинациях.</p><form id="cloudAddCandidateForm" class="admin-form"><label for="cloudCandidateHandle">ТИКТОК-НИК</label><input id="cloudCandidateHandle" placeholder="@username" autocomplete="off" autocapitalize="none" spellcheck="false" required><label for="cloudCandidatePhoto">ФОТО АВАТАРА (НЕОБЯЗАТЕЛЬНО, ДО 5 МБ)</label><input id="cloudCandidatePhoto" type="file" accept="image/jpeg,image/png,image/webp,image/gif"><button class="btn btn-red" type="submit">Добавить участника во все номинации</button></form><p class="form-message" id="cloudCandidateMessage" aria-live="polite"></p><h4 class="admin-subhead">ОБЩИЙ СПИСОК</h4><div id="cloudAdminCandidatesList"><p class="admin-empty">Загружаем участников…</p></div>';
      const pending = $("pendingRegistrationsPanel");
      if (pending) pending.after(panel); else dashboard.prepend(panel);
      $("cloudAddCandidateForm").addEventListener("submit", async e => {
        e.preventDefault();
        const form = e.currentTarget;
        const button = form.querySelector('button[type="submit"]');
        const handle = cleanHandle($("cloudCandidateHandle").value);
        const file = $("cloudCandidatePhoto").files[0];
        if (!/^[a-z0-9_.]{3,30}$/.test(handle)) {
          msg("cloudCandidateMessage", "Ник: 3–30 символов, латиница, цифры, точка или _.");
          return;
        }
        button.disabled = true;
        try {
          let avatarUrl = null;
          if (file) avatarUrl = await uploadCandidateAvatar(file, handle);
          const saved = await addCandidateToCloud(handle, avatarUrl);
          form.reset();
          msg("cloudCandidateMessage", saved.already_exists
            ? "Участник уже был в общей базе. Данные синхронизированы."
            : "Участник сохранён в общей базе и добавлен во все номинации.", true);
          await refreshCloudCandidates();
          await refreshCloudAdminCandidatesList();
          const nominationSelect = $("cloudAdminVoteNomination");
          const candidateSelect = $("cloudAdminVoteCandidate");
          if (nominationSelect && candidateSelect) {
            const rows = await client.from("candidates").select("id,display_name,tiktok_handle")
              .eq("nomination_id", nominationSelect.value).eq("status", "approved").order("display_name");
            if (!rows.error) candidateSelect.innerHTML = (rows.data || []).map(x =>
              '<option value="' + escapeHtml(x.id) + '">' + escapeHtml(x.display_name) + ' · @' + escapeHtml(x.tiktok_handle) + '</option>'
            ).join("");
          }
        } catch (error) {
          msg("cloudCandidateMessage", error.message || "Не удалось добавить участника.");
        } finally {
          button.disabled = false;
        }
      });
    }
    try {
      await migrateLocalCandidatesToCloud();
    } catch (error) {
      console.warn("[TMA] Legacy local candidate migration failed:", error);
      msg("cloudCandidateMessage", "Не удалось перенести старые локальные записи: " + (error.message || "ошибка"));
    }
    await refreshCloudAdminCandidatesList();
  }

  async function ensureCloudAdminVotesPanel() {
    const dashboard = $("adminDashboard");
    if (!dashboard || $("cloudVoteAdminPanel")) return;
    const panel = document.createElement("section");
    panel.className = "account-card"; panel.id = "cloudVoteAdminPanel"; panel.style.cssText = "margin:20px 0";
    panel.innerHTML = '<h3>ГОЛОСА И РЕЗУЛЬТАТЫ</h3><p class="admin-hint">Облачные голоса. Можно добавить голос вручную или удалить ошибочный. Ручные голоса помечаются отдельно.</p><form id="cloudAdminAddVoteForm" class="admin-form admin-vote-form"><label for="cloudAdminVoteNomination">НОМИНАЦИЯ</label><select id="cloudAdminVoteNomination" required></select><label for="cloudAdminVoteCandidate">УЧАСТНИК</label><select id="cloudAdminVoteCandidate" required></select><button class="btn btn-red" type="submit">Добавить голос вручную</button></form><p class="form-message" id="cloudAdminVoteMessage" aria-live="polite"></p><div id="cloudAdminVoteSummary"></div><h4 class="admin-subhead">ЖУРНАЛ ГОЛОСОВ</h4><div id="cloudAdminVoteLog"><p class="admin-empty">Загружаем голоса…</p></div>';
    const anchor = $("cloudCandidateAdminPanel") || $("pendingRegistrationsPanel"); if (anchor) anchor.after(panel); else dashboard.append(panel);
    const n = await client.from("nominations").select("id,title,sort_order").order("sort_order");
    const ns = $("cloudAdminVoteNomination");
    if (n.error || !ns) { msg("cloudAdminVoteMessage", "Не удалось загрузить номинации."); return; }
    ns.innerHTML = (n.data || []).map(x => '<option value="' + escapeHtml(x.id) + '">' + escapeHtml(x.title) + '</option>').join("");
    const fill = async () => {
      const cs = $("cloudAdminVoteCandidate");
      const result = await client.from("candidates").select("id,display_name,tiktok_handle").eq("nomination_id", ns.value).eq("status", "approved").order("display_name");
      cs.innerHTML = result.error ? "" : (result.data || []).map(x => '<option value="' + escapeHtml(x.id) + '">' + escapeHtml(x.display_name) + ' · @' + escapeHtml(x.tiktok_handle) + '</option>').join("");
      if (!cs.options.length) cs.innerHTML = '<option value="">Нет допущенных участников</option>';
    };
    ns.addEventListener("change", fill); await fill();
    $("cloudAdminAddVoteForm").addEventListener("submit", async e => {
      e.preventDefault(); const b = $("cloudAdminAddVoteForm").querySelector("button[type=submit]"); b.disabled = true;
      const result = await client.functions.invoke("admin-votes", { body: { action: "add_vote", nomination_id: ns.value, candidate_id: $("cloudAdminVoteCandidate").value } });
      b.disabled = false;
      if (result.error || result.data?.error) return msg("cloudAdminVoteMessage", await readableFunctionError(result.error, result.data));
      msg("cloudAdminVoteMessage", "Голос добавлен в облачную базу.", true); await renderCloudAdminVotes(); await refreshCloudTallies();
    });
    $("cloudAdminVoteLog").addEventListener("click", async e => {
      const b = e.target.closest("[data-cloud-delete-vote]"); if (!b) return;
      if (!window.confirm("Удалить этот голос из результатов голосования?")) return;
      b.disabled = true;
      const result = await client.functions.invoke("admin-votes", { body: { action: "delete_vote", vote_id: b.dataset.cloudDeleteVote } });
      if (result.error || result.data?.error) { b.disabled = false; return msg("cloudAdminVoteMessage", await readableFunctionError(result.error, result.data)); }
      msg("cloudAdminVoteMessage", "Голос удалён из облачной базы.", true); await renderCloudAdminVotes(); await refreshCloudTallies();
    });
  }

  async function renderCloudAdminVotes() {
    const target = $("cloudAdminVoteLog"); if (!target) return;
    target.innerHTML = '<p class="admin-empty">Загружаем голоса…</p>';
    const result = await client.functions.invoke("admin-votes", { body: { action: "list_votes" } });
    if (result.error || result.data?.error) { target.innerHTML = '<p class="admin-empty">Не удалось загрузить голоса.</p>'; return; }
    const votes = result.data.votes || [];
    const counts = new Map(); votes.forEach(v => { const k = v.nomination_title + "||" + v.candidate_name; counts.set(k, (counts.get(k) || 0) + 1); });
    const summary = $("cloudAdminVoteSummary");
    summary.innerHTML = '<p class="admin-hint"><b>Всего голосов: ' + votes.length + '</b> · ручных: ' + votes.filter(v => v.is_manual).length + '</p>' + Array.from(counts.entries()).map(([k, count]) => { const p = k.split("||"); return '<div class="admin-list-row"><span>' + escapeHtml(p[0]) + ' · ' + escapeHtml(p[1]) + '</span><strong>' + count + '</strong></div>'; }).join("");
    target.innerHTML = votes.length ? votes.map(v => '<div class="admin-list-row" style="align-items:flex-start;gap:12px;flex-wrap:wrap"><span><b>' + escapeHtml(v.nomination_title) + '</b><small style="display:block">' + escapeHtml(v.candidate_name) + ' · @' + escapeHtml(v.candidate_handle || "") + '</small><small style="display:block">' + (v.is_manual ? "Добавлен администратором" : "Голос участника") + ' · ' + escapeHtml(v.voter_name || "Пользователь") + (v.voter_contact ? " · " + escapeHtml(v.voter_platform || "") + ": " + escapeHtml(v.voter_contact) : "") + ' · ' + new Date(v.created_at).toLocaleString("ru-RU") + '</small></span><button class="admin-small-btn" type="button" data-cloud-delete-vote="' + escapeHtml(v.id) + '">Удалить голос</button></div>').join("") : '<p class="admin-empty">Голосов пока нет.</p>';
  }
  async function renderPendingRegistrations() {
    const target = $("pendingRegistrationsList");
    if (!target) return;
    const { data, error } = await client.functions.invoke("manual-registration", { body: { action: "list_pending" } });
    if (error || data?.error) {
      target.innerHTML = '<p class="admin-empty">Не удалось загрузить заявки.</p>';
      return;
    }
    const users = data.users || [];
    target.innerHTML = users.length ? users.map(u => `
      <div class="admin-list-row" style="align-items:flex-start;gap:12px;flex-wrap:wrap">
        <span><b>${escapeHtml(u.display_name || "Участник")}</b><small style="display:block">${escapeHtml(u.contact_method || "мессенджер не выбран")}: ${escapeHtml(u.contact_value || "ник не указан")}</small></span>
        <button class="admin-small-btn" type="button" data-create-code="${escapeHtml(u.id)}">Создать код</button>
      </div>`).join("") : '<p class="admin-empty">Новых заявок пока нет.</p>';
    target.querySelectorAll("[data-create-code]").forEach(button => button.addEventListener("click", async () => {
      button.disabled = true; button.textContent = "Создаём…";
      const { data: result, error: createError } = await client.functions.invoke("manual-registration", {
        body: { action: "create_code", user_id: button.dataset.createCode }
      });
      button.disabled = false; button.textContent = "Создать код";
      if (createError || result?.error) return msg("pendingAdminMessage", result?.error || createError.message);
      msg("pendingAdminMessage", "Код для отправки участнику: " + result.code + " · действует 24 часа. Скопируй его и отправь в выбранный мессенджер.", true);
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(result.code).catch(() => {});
    }));
  }
  document.addEventListener("click", async (e) => {
    const logout = e.target.closest("#adminLogout");
    if (!logout) return;
    e.preventDefault(); e.stopImmediatePropagation();
    await client.auth.signOut();
    await updateSessionUI();
  }, true);

  // Username/password auth is handled server-side; the real email is never requested or shown.
  registerForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    const displayName = $("regUsername")?.value.trim() || "";
    const password = $("regPassword")?.value || "";
    const confirm = $("regPasswordConfirm")?.value || "";
    const contactMethod = $("regContactMethod")?.value || "";
    const contactValue = $("regContactValue")?.value.trim() || "";
    if (!displayName || displayName.length > 40) return msg("registerMessage", "Укажи имя на сайте (до 40 символов).");
    if (password.length < 8) return msg("registerMessage", "Пароль должен содержать минимум 8 символов.");
    if (password !== confirm) return msg("registerMessage", "Пароли не совпадают.");
    if (!["tiktok","telegram"].includes(contactMethod) || !/^@?[a-zA-Z0-9_.]{3,32}$/.test(contactValue))
      return msg("registerMessage", "Укажи корректный ник TikTok или Telegram.");
    const button = registerForm.querySelector('button[type="submit"]');
    if (button) { button.disabled = true; button.textContent = "Создаём аккаунт…"; }
    const { data, error } = await client.functions.invoke("username-auth", {
      body: { action: "register", display_name: displayName, contact_method: contactMethod, contact_value: contactValue, password }
    });
    if (button) { button.disabled = false; button.textContent = "Создать аккаунт ↗"; }
    if (error || data?.error) return msg("registerMessage", await readableFunctionError(error, data));
    if (data?.session?.access_token && data?.session?.refresh_token) {
      const { error: sessionError } = await client.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token
      });
      if (sessionError) return msg("registerMessage", "Аккаунт создан. Теперь войди с тем же ником и паролем.");
      registerForm.reset();
      msg("registerMessage", "Аккаунт создан. Получи одноразовый код у организатора в выбранном мессенджере.", true);
      await updateSessionUI();
    } else {
      msg("registerMessage", data?.message || "Аккаунт создан. Теперь войди с тем же ником и паролем.", true);
    }
  }, true);

  async function readableFunctionError(error, data) {
    if (data?.error) return data.error;
    if (data?.message) return data.message;
    try {
      if (error?.context && typeof error.context.json === "function") {
        const payload = await error.context.json();
        if (payload?.error) return payload.error;
        if (payload?.message) return payload.message;
      }
    } catch (_) {}
    return error?.message || "Не удалось выполнить запрос. Попробуй ещё раз.";
  }

  const loginForm = $("loginForm");
  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    const contactMethod = $("loginContactMethod")?.value || "";
    const contactValue = $("loginContactValue")?.value.trim() || "";
    const password = $("loginPassword")?.value || "";
    if (!contactValue || !password) return msg("loginMessage", "Укажи платформу, ник и пароль.");
    if (!["tiktok","telegram"].includes(contactMethod) || !/^@?[a-zA-Z0-9_.]{3,32}$/.test(contactValue))
      return msg("loginMessage", "Укажи корректный ник TikTok или Telegram.");
    const button = loginForm.querySelector('button[type="submit"]');
    if (button) { button.disabled = true; button.textContent = "Входим…"; }
    const { data, error } = await client.functions.invoke("username-auth", {
      body: { action: "login", contact_method: contactMethod, contact_value: contactValue, password }
    });
    if (button) { button.disabled = false; button.textContent = "Войти в аккаунт ↗"; }
    if (error || data?.error) return msg("loginMessage", await readableFunctionError(error, data));
    const { error: sessionError } = await client.auth.setSession({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token
    });
    if (sessionError) return msg("loginMessage", "Не удалось открыть сессию. Попробуй войти ещё раз.");
    loginForm.reset();
    msg("loginMessage", "Вход выполнен через TikTok/Telegram ник.", true);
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
    msg("adminLoginMessage", "Сначала войди в обычный облачный аккаунт выше. Админ-панель откроется автоматически для аккаунта владельца.");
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
    const { data: voterProfile } = await client.from("profiles").select("approval_status").eq("id", user.id).maybeSingle();
    if (voterProfile?.approval_status !== "approved") {
      window.toast?.("Сначала получи код подтверждения у организатора и активируй аккаунт.");
      $("manualCodeVerify")?.scrollIntoView({ behavior: "smooth" });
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
  refreshCloudCandidates();
  refreshCloudTallies();
  setInterval(refreshCloudTallies, 30000);
  setInterval(refreshCloudCandidates, 30000);

  // Show explicit cloud status rather than claiming that a local-only admin panel is secure.
  const localNotice = document.querySelector("#account .local-notice");
  if (localNotice) localNotice.textContent =
    "Для входа используется ник TikTok или Telegram и пароль. Для допуска к голосованию участник получает одноразовый код от организатора.";
})();
