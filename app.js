const nominations = [
"Лучшая Alpha TikTok","Лучший стантер TikTok","Лучший эндурист TikTok","Лучший мотоблогер TikTok",
"Лучший обзорщик мотоциклов","Лучший механик TikTok","Лучший мотообзор года","Лучший мототурист TikTok",
"Лучший начинающий мотоблогер","Лучший мотомонтаж TikTok","Лучший кастом-мотоцикл TikTok",
"Лучший юмористический мотоконтент","Лучший мотоклип TikTok","Лучшая мотокоманда TikTok","Лучшая машина"
];

const candidates = [
  {handle:"jopjop790",name:"@jopjop790",status:"УЧАСТНИК ПРЕМИИ",avatar:"assets/avatar-01.webp"},
  {handle:"balenciaga_fyp",name:"@balenciaga_fyp",status:"УЧАСТНИК ПРЕМИИ",avatar:"assets/avatar-02.webp"},
  {handle:"swaaag267",name:"@swaaag267",status:"УЧАСТНИК ПРЕМИИ",avatar:"assets/avatar-03.webp"},
  {handle:"shrmxvod",name:"@shrmxvod",status:"УЧАСТНИК ПРЕМИИ",avatar:"assets/avatar-04.webp"},
  {handle:"killedmmz",name:"@killedmmz",status:"УЧАСТНИК ПРЕМИИ",avatar:"assets/avatar-05.webp"},
  {handle:"qeater3",name:"@qeater3",status:"УЧАСТНИК ПРЕМИИ",avatar:"assets/avatar-06.webp"},
  {handle:"baton_844",name:"@baton_844",status:"УЧАСТНИК ПРЕМИИ",avatar:"assets/avatar-07.webp"},
  {handle:"artim515",name:"@artim515",status:"УЧАСТНИК ПРЕМИИ",avatar:"assets/avatar-08.webp"},
  {handle:"kkkkak093",name:"@kkkkak093",status:"УЧАСТНИК ПРЕМИИ",avatar:"assets/avatar-09.webp"},
  {handle:"motyy_vn",name:"@motyy_vn",status:"УЧАСТНИК ПРЕМИИ",avatar:"assets/avatar-10.webp"},
  {handle:"ikk.ikk930",name:"@ikk.ikk930",status:"УЧАСТНИК ПРЕМИИ",avatar:"assets/avatar-11.webp"},
  {handle:"chiribasik164",name:"@chiribasik164",status:"УЧАСТНИК ПРЕМИИ",avatar:"assets/avatar-12.webp"},
  {handle:"toxa329",name:"@toxa329",status:"УЧАСТНИК ПРЕМИИ",avatar:"assets/avatar-13.webp"},
  {handle:"mega_gom5",name:"@mega_gom5",status:"УЧАСТНИК ПРЕМИИ",avatar:"assets/avatar-14.webp"},
  {handle:"_.artemcik._",name:"Артём Филимонов",status:"СОЗДАТЕЛЬ И ОРГАНИЗАТОР ПРЕМИИ",avatar:"assets/artem-alpha.webp",displayHandle:"@_.artemcik._",organizer:true}
 ];
let activeCandidates = candidates;

const filter=document.getElementById("nominationFilter");
nominations.forEach((n,i)=>{const o=document.createElement("option");o.value=i;o.textContent=(i+1)+". "+n;filter.appendChild(o)});
let selectedCandidate=null;
let selectedNomination=0;

function renderNominations(){
  document.getElementById("nominationList").innerHTML=nominations.map((n,i)=>`
    <button class="nomination-row" type="button" data-nomination="${i}">
      <span>${String(i+1).padStart(2,"0")}</span><h3>${n}</h3><b>↗</b>
    </button>`).join("");
  document.querySelectorAll(".nomination-row").forEach(row=>row.addEventListener("click",()=>{
    filter.value=row.dataset.nomination; selectedNomination=Number(filter.value); selectedCandidate=null;
    renderCandidates(); document.getElementById("vote").scrollIntoView({behavior:"smooth"});
  }));
}

function renderCandidates(){
  const grid=document.getElementById("candidateGrid");
  selectedNomination=Number(filter.value||0);
  grid.innerHTML=activeCandidates.map((c,i)=>`
    <article class="candidate-card ${c.organizer?"organizer-card":""}" data-index="${i}">
      <div class="candidate-visual avatar-visual">
        <img class="candidate-avatar" src="${c.avatar}" alt="Аватар ${c.name}">
        ${c.organizer?'<span class="avatar-ribbon">ОРГАНИЗАТОР</span>':''}
      </div>
      <div class="candidate-meta">
        <span class="tag">${c.status.toUpperCase()}</span>
        <h3>${c.name}</h3>
        <p>${c.displayHandle || "@"+c.handle}</p>
        ${c.handle==="procidus" ? '<span class="profile-pending">Ссылка на профиль будет добавлена после уточнения ника</span>' :
          `<a class="profile-link" href="https://www.tiktok.com/@${encodeURIComponent(c.handle)}" target="_blank" rel="noreferrer">Открыть TikTok ↗</a>`}
        <button class="vote-button" type="button" data-index="${i}">Выбрать номинанта</button>
      </div>
    </article>`).join("");
  grid.classList.toggle("has-selection",selectedCandidate!==null);
  if(selectedCandidate!==null){
    const card=grid.querySelector(`[data-index="${selectedCandidate}"]`);
    if(card) card.classList.add("selected");
  }
  grid.querySelectorAll(".vote-button").forEach(btn=>btn.addEventListener("click",e=>{
    e.stopPropagation();
    selectedCandidate=Number(btn.dataset.index);
    grid.querySelectorAll(".candidate-card").forEach(x=>x.classList.remove("selected"));
    grid.classList.add("has-selection");
    btn.closest(".candidate-card").classList.add("selected","vote-selected-pop");
    btn.closest(".candidate-card").addEventListener("animationend",()=>btn.closest(".candidate-card").classList.remove("vote-selected-pop"),{once:true});
    showNextAction();
  }));
}
function showNextAction(){
  let panel=document.getElementById("nextNominationPanel");
  if(!panel){
    panel=document.createElement("div"); panel.id="nextNominationPanel"; panel.className="next-nomination-panel";
    document.getElementById("candidateGrid").after(panel);
  }
  const last=selectedNomination===nominations.length-1;
  panel.innerHTML=`
    <div><span class="next-kicker">НОМИНАНТ ВЫБРАН</span>
      <h3>${activeCandidates[selectedCandidate].name}</h3>
      <p>Категория: ${nominations[selectedNomination]}</p>
      <small>Подтверди выбор, чтобы голос был учтён. Для голосования войди в аккаунт.</small>
    </div>
    <div class="next-actions"><button class="btn btn-red" id="submitVoteBtn" type="button">Подтвердить голос</button><button class="btn btn-outline" id="nextNominationBtn" type="button">${last?"Завершить просмотр номинаций":"Следующая номинация"} <b>→</b></button></div>`;
  panel.scrollIntoView({behavior:"smooth",block:"nearest"});
  document.getElementById("submitVoteBtn").addEventListener("click",()=>{
    const voter=localStorage.getItem("tma2026_current_user");
    const deadline=new Date("2027-01-01T20:00:00+03:00").getTime();
    if(Date.now()>=deadline){toast("Голосование завершено. Победители определяются по итогам голосов.");renderPrizes();return;}
    if(!voter){toast("Сначала зарегистрируйся или войди в аккаунт.");document.getElementById("account").scrollIntoView({behavior:"smooth"});return;}
    const registered=readStore("tma2026_users",[]).some(u=>u.username.toLowerCase()===voter.toLowerCase());
    if(!registered){localStorage.removeItem("tma2026_current_user");toast("Сессия не найдена. Войди в аккаунт заново.");return;}
    const votes=readStore("tma2026_votes",[]);
    if(votes.some(v=>v.nomination===selectedNomination && String(v.voter||"").toLowerCase()===voter.toLowerCase() && !v.manual)){toast("В этой номинации с этого аккаунта уже голосовали.");return;}
    const candidate=activeCandidates[selectedCandidate];
    if(!candidate || !currentVisibleCandidates().some(c=>c.handle===candidate.handle)){toast("Этот участник больше недоступен для голосования.");return;}
    const lastVote=Number(localStorage.getItem("tma2026_last_vote_at")||0);
    if(Date.now()-lastVote<2500){toast("Подожди пару секунд перед следующим голосом.");return;}
    votes.push({id:"v"+Date.now()+Math.random().toString(16).slice(2),nomination:selectedNomination,candidateHandle:candidate.handle,candidateName:candidate.name,voter,created:new Date().toISOString(),manual:false});
    writeStore("tma2026_votes",votes);
    localStorage.setItem("tma2026_last_vote_at",String(Date.now()));
    const button=document.getElementById("submitVoteBtn");
    button.disabled=true;button.textContent="✓ ГОЛОС ПРИНЯТ";
    const panel=document.getElementById("nextNominationPanel");if(panel)panel.classList.add("vote-confirmed");
    toast("Голос за "+candidate.name+" учтён!");
    renderAdminVotes();renderPrizes();
  });
  document.getElementById("nextNominationBtn").addEventListener("click",()=>{
    if(last){toast("Ты просмотрел все 15 номинаций!");return;}
    selectedNomination++;
    filter.value=String(selectedNomination);
    selectedCandidate=null;
    renderCandidates();
    const section=document.getElementById("vote");
    section.scrollIntoView({behavior:"smooth"});
    toast("Открыта номинация "+(selectedNomination+1)+": "+nominations[selectedNomination]);
  });
}
function toast(msg){
 const t=document.getElementById("toast");t.textContent=msg;t.classList.add("show");
 clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>t.classList.remove("show"),3200)
}
filter.addEventListener("change",()=>{selectedCandidate=null;const p=document.getElementById("nextNominationPanel");if(p)p.remove();renderCandidates()});
renderNominations();renderCandidates();
document.getElementById("menuToggle").addEventListener("click",()=>document.querySelector(".topbar nav").classList.toggle("open"));
document.querySelectorAll(".topbar nav a").forEach(a=>a.addEventListener("click",()=>document.querySelector(".topbar nav").classList.remove("open")));

function updateCountdown(){
 const target=new Date("2027-01-01T20:00:00+03:00").getTime();
 const diff=Math.max(0,target-Date.now());
 const d=Math.floor(diff/86400000),h=Math.floor(diff%86400000/3600000),m=Math.floor(diff%3600000/60000),s=Math.floor(diff%60000/1000);
 const el=document.getElementById("countdown");
 if(el) el.innerHTML=`<b>${d}</b><small>дней</small><b>${String(h).padStart(2,"0")}</b><small>часов</small><b>${String(m).padStart(2,"0")}</b><small>минут</small><b>${String(s).padStart(2,"0")}</b><small>секунд</small>`;
 const voteButtons=document.querySelectorAll(".vote-button");
 if(Date.now()>=target){voteButtons.forEach(b=>b.disabled=true);const pill=document.querySelector(".demo-pill");if(pill)pill.textContent="ГОЛОСОВАНИЕ ЗАВЕРШЕНО";}
}
updateCountdown();setInterval(updateCountdown,1000);




// Призы: у каждой номинации есть собственная награда в стиле «Цикл Альфа».
const AWARD_DEADLINE = new Date("2027-01-01T20:00:00+03:00").getTime();
const prizeNames = [
  "Кубок «Альфа Легенда»","Кубок «Альфа Стант»","Кубок «Альфа Эндуро»",
  "Кубок «Альфа Медиа»","Кубок «Альфа Обзор»","Кубок «Альфа Мастер»",
  "Кубок «Альфа Момент»","Кубок «Альфа Тур»","Кубок «Альфа Старт»",
  "Кубок «Альфа Монтаж»","Кубок «Альфа Кастом»","Кубок «Альфа Юмор»",
  "Кубок «Альфа Клип»","Кубок «Альфа Команда»","ГЛАВНЫЙ ПРИЗ — АВТОМОБИЛЬ"
];
function alphaBikeTrophy(){
  return `<svg class="alpha-bike-trophy" viewBox="0 0 180 112" role="img" aria-label="Кубок в форме мотоцикла Альфа">
    <defs><linearGradient id="alphaGold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff0a8"/><stop offset=".45" stop-color="#e5ad43"/><stop offset="1" stop-color="#8f5518"/></linearGradient></defs>
    <path d="M37 78h106l-8 12H45z" fill="url(#alphaGold)" stroke="#ffdf83" stroke-width="2"/>
    <path d="M55 90h70v8H55z" fill="#9a601d" stroke="#f4c968" stroke-width="2"/>
    <circle cx="48" cy="61" r="20" fill="none" stroke="url(#alphaGold)" stroke-width="7"/>
    <circle cx="133" cy="61" r="20" fill="none" stroke="url(#alphaGold)" stroke-width="7"/>
    <path d="M48 61l20-22 20 2 17 20 28 0-17-24h-18l-9-11H72l-9 12 13 1-12 22z" fill="none" stroke="url(#alphaGold)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M78 40l-8-12h21l8 12M104 37l13-8 11 2" fill="none" stroke="#ffe59a" stroke-width="5" stroke-linecap="round"/>
    <path d="M80 53h21l9 8H75z" fill="#ffdf83" opacity=".8"/>
    <path d="M90 10l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="#fff0a8"/>
  </svg>`;
}
function alphaCarPrize(){
  return `<svg class="alpha-car-prize" viewBox="0 0 220 120" role="img" aria-label="Автомобиль — главный приз">
    <defs><linearGradient id="carRed" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff7882"/><stop offset=".48" stop-color="#e51e35"/><stop offset="1" stop-color="#720013"/></linearGradient></defs>
    <path d="M31 72l13-27c4-8 12-13 22-14l65-5c13-1 24 5 31 16l17 25 15 7v22H17V78z" fill="url(#carRed)" stroke="#ff9aa2" stroke-width="2.5"/>
    <path d="M67 39l-13 26h54V31l-31 2c-4 0-8 2-10 6zm50-8v34h58l-15-22c-4-7-11-11-19-12z" fill="#171b24" stroke="#ff9aa2" stroke-width="2"/>
    <path d="M20 78h183" stroke="#ffd98b" stroke-width="3"/><path d="M28 72h13m139 0h12" stroke="#fff1c7" stroke-width="5" stroke-linecap="round"/>
    <circle cx="60" cy="94" r="17" fill="#090909" stroke="#e8bd67" stroke-width="5"/><circle cx="60" cy="94" r="6" fill="#b9b9b9"/>
    <circle cx="163" cy="94" r="17" fill="#090909" stroke="#e8bd67" stroke-width="5"/><circle cx="163" cy="94" r="6" fill="#b9b9b9"/>
    <path d="M95 14l5-9 5 9 10 2-8 7 2 10-9-5-9 5 2-10-8-7z" fill="#ffe59a"/>
  </svg>`;
}
function renderPrizes(){
  const target=document.getElementById("prizeResults");
  if(!target)return;
  const finished=Date.now()>=AWARD_DEADLINE;
  const status=document.getElementById("prizeStatus");
  if(status)status.textContent=finished?"ИТОГИ ГОЛОСОВАНИЯ · КУБКИ ОТКРЫТЫ":"15 ПЕРСОНАЛЬНЫХ КУБКОВ · ПОБЕДИТЕЛИ ПОСЛЕ ТАЙМЕРА";
  const votes=readStore("tma2026_votes",[]);
  const candidatesByHandle=new Map(allCandidates().map(c=>[c.handle,c]));
  target.innerHTML=nominations.map((name,i)=>{
    const tally={};
    votes.filter(v=>Number(v.nomination)===i).forEach(v=>{tally[v.candidateHandle]=(tally[v.candidateHandle]||0)+1;});
    const sorted=Object.entries(tally).sort((a,b)=>b[1]-a[1]);
    let resultText="Кубок ждёт своего владельца";
    let winnerMarkup=`<p class="prize-card-state">Победитель откроется после завершения голосования</p>`;
    let resultClass="prize-pending";
    if(finished&&!sorted.length){
      resultText="Победитель не определён";
      winnerMarkup=`<p class="prize-card-state">В этой номинации нет голосов</p>`;
      resultClass="no-winner";
    } else if(finished&&sorted.length>1&&sorted[0][1]===sorted[1][1]){
      resultText="Ничья";
      winnerMarkup=`<p class="prize-card-state">Равное количество голосов · требуется решение организатора</p>`;
      resultClass="no-winner";
    } else if(finished&&sorted.length){
      const [handle,count]=sorted[0],winner=candidatesByHandle.get(handle);
      resultText=winner?.name||handle;
      const winnerNick=winner?.displayHandle||("@"+handle);
      winnerMarkup=`<p class="prize-card-state prize-winner-name">${escapeHtml(resultText)}</p><p class="prize-card-nick">НИК ПОБЕДИТЕЛЯ: <strong>${escapeHtml(winnerNick)}</strong></p><p class="prize-card-votes">${count} голос(ов) · ВИРТУАЛЬНЫЙ ПРИЗ ВЫДАН</p>`;
      resultClass="prize-won";
    }
    return `<article class="prize-result-card ${resultClass}">
      <div class="prize-bike-wrap">${i===14?alphaCarPrize():alphaBikeTrophy()}</div>
      <div class="prize-card-copy">
        <small>${String(i+1).padStart(2,"0")} · ${escapeHtml(name)}</small>
        <h3>${escapeHtml(prizeNames[i]||"Кубок «Цикл Альфа»")}</h3>
        ${winnerMarkup}
      </div>
      ${finished&&sorted.length&&!(sorted.length>1&&sorted[0][1]===sorted[1][1])?'<b class="prize-winner-label">🏆 ВЫИГРАН</b>':''}
    </article>`;
  }).join("");
  renderWinners();
}
// Регистрация, голосование и локальная админ-панель.
const STORE_USERS = "tma2026_users";
const STORE_ADMIN = "tma2026_admin_hash";
// Фиксированный пароль администратора, заданный владельцем сайта.
if(!localStorage.getItem(STORE_ADMIN)) localStorage.setItem(STORE_ADMIN,"f459d4f6f24cc8dda14d54e18127a52f4c6575199fe8e4802ecdb040bf756526");
const STORE_HIDDEN = "tma2026_hidden_candidates";
const STORE_CUSTOM = "tma2026_custom_candidates";
const STORE_VOTES = "tma2026_votes";
const readStore = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const writeStore = (key, value) => localStorage.setItem(key, JSON.stringify(value));
function passwordDigest(value){
  if(window.crypto && crypto.subtle) return crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)).then(buf=>Array.from(new Uint8Array(buf)).map(x=>x.toString(16).padStart(2,"0")).join(""));
  let h=2166136261; for(let i=0;i<value.length;i++){h^=value.charCodeAt(i);h=Math.imul(h,16777619);} return Promise.resolve("local-demo-"+(h>>>0).toString(16));
}
function showAccountMessage(id, message, good=false){const el=document.getElementById(id);if(el){el.textContent=message;el.className="form-message"+(good?" good":"");}}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function allCandidates(){
  const combined=[...candidates,...readStore(STORE_CUSTOM,[]),...(Array.isArray(window.tmaCloudCandidates)?window.tmaCloudCandidates:[])];
  const unique=new Map();
  combined.forEach(c=>{if(c?.handle){const key=String(c.handle).toLowerCase();if(!unique.has(key))unique.set(key,c);}});
  return [...unique.values()].sort((a,b)=>{
    const aFirst=String(a.handle).toLowerCase()==="_.artemcik._" || a.organizer===true;
    const bFirst=String(b.handle).toLowerCase()==="_.artemcik._" || b.organizer===true;
    return Number(bFirst)-Number(aFirst);
  });
}
function currentVisibleCandidates(){const hidden=readStore(STORE_HIDDEN,[]);return allCandidates().filter(c=>!hidden.includes(c.handle));}
function refreshCandidateViews(){
// Автоматическая публикация итогов и виртуальных наград после дедлайна.
function getAwardResults(){
  const votes=readStore("tma2026_votes",[]);
  const people=new Map(allCandidates().map(c=>[c.handle,c]));
  return nominations.map((name,i)=>{
    const tally={};
    votes.filter(v=>Number(v.nomination)===i).forEach(v=>{
      tally[v.candidateHandle]=(tally[v.candidateHandle]||0)+1;
    });
    const sorted=Object.entries(tally).sort((a,b)=>b[1]-a[1]);
    if(!sorted.length)return {nomination:name,index:i,status:"empty"};
    if(sorted.length>1&&sorted[0][1]===sorted[1][1])return {nomination:name,index:i,status:"tie"};
    const [handle,count]=sorted[0],person=people.get(handle);
    return {nomination:name,index:i,status:"winner",handle,count,nick:person?.displayHandle||("@"+handle),name:person?.name||("@"+handle)};
  });
}
function renderWinners(){
  const content=document.getElementById("winnersContent");
  if(!content)return;
  if(Date.now()<AWARD_DEADLINE){
    content.innerHTML='<h2>СКОРО<br><em>ЗДЕСЬ БУДУТ ИМЕНА.</em></h2><p>После окончания таймера победители появятся здесь автоматически, а их виртуальные награды откроются в разделе «Призы».</p>';
    return;
  }
  const results=getAwardResults();
  const winners=results.filter(r=>r.status==="winner");
  content.innerHTML=`<h2>ПОБЕДИТЕЛИ<br><em>ОБЪЯВЛЕНЫ!</em></h2>
    <p>Итоги автоматически рассчитаны по голосам после завершения таймера. Виртуальные награды выданы.</p>
    <div class="winner-mini-list">${results.map(r=>r.status==="winner"
      ? `<div class="winner-mini-row"><b>${String(r.index+1).padStart(2,"0")}</b><span>${escapeHtml(r.nomination)}</span><strong>${escapeHtml(r.nick)}</strong></div>`
      : `<div class="winner-mini-row winner-no-result"><b>${String(r.index+1).padStart(2,"0")}</b><span>${escapeHtml(r.nomination)}</span><strong>${r.status==="tie"?"НИЧЬЯ":"НЕТ ГОЛОСОВ"}</strong></div>`
    ).join("")}</div>`;
  const panel=document.getElementById("winnersPanel");
  if(panel)panel.classList.add("winners-announced");
}


activeCandidates=currentVisibleCandidates();renderCandidates();renderAdminCandidates();}
window.tmaSetCloudCandidates=function(list){
  const next=Array.isArray(list)?list.filter(c=>c&&c.handle):[];
  const signature=JSON.stringify(next.map(c=>[c.handle,c.name,c.avatar]));
  if(signature===window.tmaCloudCandidateSignature)return;
  window.tmaCloudCandidateSignature=signature;
  window.tmaCloudCandidates=next;
  activeCandidates=currentVisibleCandidates();
  selectedCandidate=null;
  renderCandidates();
  if(typeof renderPrizes==="function")renderPrizes();
};

const registerForm=document.getElementById("registerForm");
if(registerForm) registerForm.addEventListener("submit",async e=>{
  e.preventDefault();
  const username=document.getElementById("regUsername").value.trim();
  const password=document.getElementById("regPassword").value;
  const confirm=document.getElementById("regPasswordConfirm").value;
  if(!/^[a-zA-Z0-9_.]{3,24}$/.test(username)){showAccountMessage("registerMessage","Ник: 3–24 символа, латиница, цифры, точка или _.");return;}
  if(password.length<8){showAccountMessage("registerMessage","Пароль должен содержать минимум 8 символов.");return;}
  if(password!==confirm){showAccountMessage("registerMessage","Пароли не совпадают.");return;}
  const users=readStore(STORE_USERS,[]);
  if(users.some(u=>u.username.toLowerCase()===username.toLowerCase())){showAccountMessage("registerMessage","Такой ник уже зарегистрирован.");return;}
  const hash=await passwordDigest(password); users.push({username,hash,created:new Date().toISOString()}); writeStore(STORE_USERS,users);
  localStorage.setItem("tma2026_current_user",username);
  registerForm.reset(); showAccountMessage("registerMessage","Регистрация выполнена. Ты автоматически вошёл в аккаунт.",true); refreshAccountSession(); renderAdminUsers();
});
const loginForm=document.getElementById("loginForm");
if(loginForm) loginForm.addEventListener("submit",async e=>{
  e.preventDefault(); const username=document.getElementById("loginUsername").value.trim(); const password=document.getElementById("loginPassword").value;
  const hash=await passwordDigest(password); const user=readStore(STORE_USERS,[]).find(u=>u.username.toLowerCase()===username.toLowerCase()&&u.hash===hash);
  if(!user){showAccountMessage("loginMessage","Неверный ник или пароль.");return;}
  localStorage.setItem("tma2026_current_user",user.username); showAccountMessage("loginMessage","Вход выполнен: @"+user.username,true); document.getElementById("loginForm").reset(); refreshAccountSession();
});

function refreshAccountSession(){
  const panel=document.getElementById("accountSession");
  if(!panel)return;
  const username=localStorage.getItem("tma2026_current_user");
  const user=readStore(STORE_USERS,[]).find(u=>u.username.toLowerCase()===String(username||"").toLowerCase());
  if(!user){panel.hidden=true;return;}
  panel.hidden=false;
  panel.innerHTML=`<div><span class="session-kicker">АККАУНТ СОХРАНЁН</span><strong>Ты вошёл как @${escapeHtml(user.username)}</strong><small>При следующем открытии сайта вход восстановится автоматически в этом же браузере.</small></div><button class="btn btn-outline" id="accountLogout" type="button">Выйти</button>`;
  const logout=document.getElementById("accountLogout");
  if(logout)logout.addEventListener("click",()=>{
    localStorage.removeItem("tma2026_current_user");
    refreshAccountSession();
    showAccountMessage("loginMessage","Ты вышел из аккаунта.");
  });
}
const adminSetup=document.getElementById("adminSetupForm"), adminLogin=document.getElementById("adminLoginForm");
function refreshAdminGate(){const exists=!!localStorage.getItem(STORE_ADMIN);document.getElementById("adminSetupWrap").hidden=exists;document.getElementById("adminLoginWrap").hidden=!exists;}
if(adminSetup) adminSetup.addEventListener("submit",async e=>{
  e.preventDefault();const p=document.getElementById("adminSetupPassword").value;const c=document.getElementById("adminSetupConfirm").value;
  if(p.length<12){showAccountMessage("adminSetupMessage","Для админ-пароля используй минимум 12 символов.");return;}
  if(p!==c){showAccountMessage("adminSetupMessage","Пароли не совпадают.");return;}
  localStorage.setItem(STORE_ADMIN,await passwordDigest(p));adminSetup.reset();showAccountMessage("adminSetupMessage","Пароль администратора создан на этом устройстве.",true);refreshAdminGate();
});
if(adminLogin) adminLogin.addEventListener("submit",async e=>{
  e.preventDefault();const p=document.getElementById("adminLoginPassword").value;const hash=await passwordDigest(p);
  if(hash!==localStorage.getItem(STORE_ADMIN)){showAccountMessage("adminLoginMessage","Неверный пароль администратора.");return;}
  document.getElementById("adminLoginWrap").hidden=true;document.getElementById("adminDashboard").hidden=false;adminLogin.reset();
  renderAdminUsers();renderAdminCandidates();renderAdminVotes();populateAdminVoteSelects();
});
function renderAdminUsers(){
  const target=document.getElementById("adminUsers");if(!target)return;const users=readStore(STORE_USERS,[]);
  target.innerHTML=users.length?users.map(u=>`<div class="admin-list-row"><span>@${escapeHtml(u.username)}</span><small>${new Date(u.created).toLocaleDateString("ru-RU")}</small></div>`).join(""):'<p class="admin-empty">Пока никто не зарегистрировался.</p>';
}
function renderAdminCandidates(){
  const target=document.getElementById("adminCandidates");if(!target)return;const hidden=readStore(STORE_HIDDEN,[]), all=allCandidates();
  target.innerHTML=all.map((c,i)=>`<div class="admin-list-row"><span>${escapeHtml(c.name)}</span><button type="button" class="admin-small-btn" data-candidate="${i}">${hidden.includes(c.handle)?"Вернуть на сайт":"Скрыть с сайта"}</button></div>`).join("");
  target.querySelectorAll("[data-candidate]").forEach(btn=>btn.addEventListener("click",()=>{
    const c=all[Number(btn.dataset.candidate)],h=readStore(STORE_HIDDEN,[]);const next=h.includes(c.handle)?h.filter(x=>x!==c.handle):[...h,c.handle];
    writeStore(STORE_HIDDEN,next);refreshCandidateViews();populateAdminVoteSelects();
  }));
}
function populateAdminVoteSelects(){
  const nom=document.getElementById("adminVoteNomination"),cand=document.getElementById("adminVoteCandidate");
  if(nom)nom.innerHTML=nominations.map((n,i)=>`<option value="${i}">${i+1}. ${escapeHtml(n)}</option>`).join("");
  if(cand)cand.innerHTML=allCandidates().map(c=>`<option value="${escapeHtml(c.handle)}">${escapeHtml(c.name)}</option>`).join("");
}
function renderAdminVotes(){
  const target=document.getElementById("adminVotes");if(!target)return;
  const votes=readStore(STORE_VOTES,[]);
  const counts={};votes.forEach(v=>{const key=v.nomination+"|"+v.candidateHandle;counts[key]=(counts[key]||0)+1;});
  const summary=nominations.map((n,i)=>{
    const rows=Object.entries(counts).filter(([k])=>Number(k.split("|")[0])===i);
    return `<div class="vote-summary-row"><b>${i+1}. ${escapeHtml(n)}</b>${rows.length?rows.map(([k,count])=>{const handle=k.split("|")[1],c=allCandidates().find(x=>x.handle===handle);return `<span>${escapeHtml(c?.name||handle)} — <strong>${count}</strong></span>`;}).join(""):'<small>Голосов пока нет</small>'}</div>`;
  }).join("");
  const log=votes.slice().reverse().map(v=>`<div class="admin-list-row"><span>${escapeHtml(nominations[v.nomination]||"Номинация")} · ${escapeHtml(v.candidateName||v.candidateHandle)} <small>от @${escapeHtml(v.voter||"admin")}${v.manual?" · добавлен админом":""}</small></span><button class="admin-small-btn" type="button" data-delete-vote="${escapeHtml(v.id)}">Удалить голос</button></div>`).join("");
  target.innerHTML=`<div class="vote-summary">${summary}</div><h4 class="admin-subhead">ЖУРНАЛ ГОЛОСОВ (${votes.length})</h4>${log||'<p class="admin-empty">Голосов пока нет.</p>'}`;
  target.querySelectorAll("[data-delete-vote]").forEach(btn=>btn.addEventListener("click",()=>{
    const next=readStore(STORE_VOTES,[]).filter(v=>v.id!==btn.dataset.deleteVote);writeStore(STORE_VOTES,next);renderAdminVotes();renderPrizes();toast("Голос удалён.");
  }));
}
const addVoteForm=document.getElementById("adminAddVoteForm");
if(addVoteForm)addVoteForm.addEventListener("submit",e=>{
  e.preventDefault();const nomination=Number(document.getElementById("adminVoteNomination").value),handle=document.getElementById("adminVoteCandidate").value;
  const candidate=allCandidates().find(c=>c.handle===handle);if(!candidate)return;
  const voter=(document.getElementById("adminVoteVoter").value.trim()||"admin");
  const votes=readStore(STORE_VOTES,[]);votes.push({id:"admin-"+Date.now()+Math.random().toString(16).slice(2),nomination,candidateHandle:handle,candidateName:candidate.name,voter,created:new Date().toISOString(),manual:true});
  writeStore(STORE_VOTES,votes);document.getElementById("adminVoteVoter").value="";renderAdminVotes();renderPrizes();toast("Голос добавлен администратором.");
});
const addCandidateForm=document.getElementById("adminAddCandidateForm");
if(addCandidateForm)addCandidateForm.addEventListener("submit",e=>{
  e.preventDefault();const raw=document.getElementById("adminCandidateHandle").value.trim().replace(/^@/,"");
  const file=document.getElementById("adminCandidatePhoto").files[0];
  if(!/^[a-zA-Z0-9_.]{3,30}$/.test(raw)){showAccountMessage("adminCandidateMessage","Проверь ник: 3–30 символов, латиница, цифры, точка или _.");return;}
  if(allCandidates().some(c=>c.handle.toLowerCase()===raw.toLowerCase())){showAccountMessage("adminCandidateMessage","Такой участник уже есть.");return;}
  const save=avatar=>{
    const custom=readStore(STORE_CUSTOM,[]);custom.push({handle:raw,name:"@"+raw,status:"УЧАСТНИК ПРЕМИИ",avatar:avatar||"assets/avatar-01.webp",displayHandle:"@"+raw});
    writeStore(STORE_CUSTOM,custom);addCandidateForm.reset();showAccountMessage("adminCandidateMessage","Участник добавлен на этом устройстве.",true);refreshCandidateViews();populateAdminVoteSelects();
  };
  if(file){if(!file.type.startsWith("image/")){showAccountMessage("adminCandidateMessage","Выбери файл изображения.");return;}const reader=new FileReader();reader.onload=()=>save(reader.result);reader.readAsDataURL(file);}else save("");
});
const adminLogout=document.getElementById("adminLogout");
if(adminLogout)adminLogout.addEventListener("click",()=>{document.getElementById("adminDashboard").hidden=true;refreshAdminGate();toast("Вы вышли из админ-панели.");});
activeCandidates=currentVisibleCandidates();
refreshAccountSession();
refreshAdminGate();renderAdminUsers();renderAdminCandidates();renderCandidates();renderPrizes();setInterval(renderPrizes,1000);

// Motorcycle squish: animate directly with Web Animations API.
// This deliberately bypasses the old duplicated CSS keyframes.
(function(){
  function squashMoto(bike){
    if(!bike || bike.dataset.squishBusy==="1") return;
    const svg=bike.querySelector(".squish-bike");
    const glow=bike.querySelector(".squish-ground-glow");
    if(!svg || typeof bike.animate!=="function") return;

    bike.dataset.squishBusy="1";
    bike.setAttribute("aria-pressed","true");
    bike.classList.add("squish-pressing");

    const containerMotion=bike.animate([
      {transform:"translateY(0) scale(1,1)",offset:0},
      {transform:"translateY(12px) scale(1.12,.72)",offset:.12},
      {transform:"translateY(34px) scale(1.34,.38)",offset:.28},
      {transform:"translateY(29px) scale(1.28,.42)",offset:.38},
      {transform:"translateY(-13px) scale(.94,1.13)",offset:.52},
      {transform:"translateY(9px) scale(1.09,.78)",offset:.68},
      {transform:"translateY(-4px) scale(.98,1.05)",offset:.84},
      {transform:"translateY(0) scale(1,1)",offset:1}
    ],{duration:1050,easing:"cubic-bezier(.2,.78,.2,1)",fill:"none"});

    const bikeMotion=svg.animate([
      {transform:"scale(1,1)",filter:"drop-shadow(0 12px 6px rgba(0,0,0,.75))",offset:0},
      {transform:"scale(1.08,.82)",filter:"drop-shadow(0 2px 1px rgba(0,0,0,.9))",offset:.28},
      {transform:"scale(.96,1.12)",filter:"drop-shadow(0 16px 7px rgba(0,0,0,.65))",offset:.52},
      {transform:"scale(1.05,.86)",offset:.7},
      {transform:"scale(.99,1.04)",offset:.86},
      {transform:"scale(1,1)",filter:"drop-shadow(0 12px 6px rgba(0,0,0,.75))",offset:1}
    ],{duration:1050,easing:"cubic-bezier(.2,.78,.2,1)",fill:"none"});

    if(glow) glow.animate([
      {transform:"scaleX(1)",opacity:.35},
      {transform:"scaleX(1.55)",opacity:.95,offset:.3},
      {transform:"scaleX(.82)",opacity:.25,offset:.55},
      {transform:"scaleX(1.18)",opacity:.65,offset:.75},
      {transform:"scaleX(1)",opacity:.35}
    ],{duration:1050,easing:"ease-out",fill:"none"});

    Promise.all([containerMotion.finished,bikeMotion.finished]).catch(function(){}).finally(function(){
      bike.classList.remove("squish-pressing");
      bike.setAttribute("aria-pressed","false");
      bike.dataset.squishBusy="0";
    });
  }
  document.addEventListener("click",function(event){
    const bike=event.target.closest && event.target.closest("#motoSquishTab");
    if(bike){event.preventDefault();squashMoto(bike);}
  });
  document.addEventListener("keydown",function(event){
    if(event.key!=="Enter" && event.key!==" ") return;
    const bike=event.target.closest && event.target.closest("#motoSquishTab");
    if(bike){event.preventDefault();squashMoto(bike);}
  });
})();
