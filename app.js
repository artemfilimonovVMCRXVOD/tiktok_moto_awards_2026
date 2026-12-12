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




// Призы: персональные награды в стиле мотоцикла Alpha.
const AWARD_DEADLINE = new Date("2027-01-01T20:00:00+03:00").getTime();
const prizeNames = [
  "Награда «Мотоцикл Alpha — Легенда»","Награда «Мотоцикл Alpha — Стант»","Награда «Мотоцикл Alpha — Эндуро»",
  "Награда «Мотоцикл Alpha — Медиа»","Награда «Мотоцикл Alpha — Обзор»","Награда «Мотоцикл Alpha — Мастер»",
  "Награда «Мотоцикл Alpha — Момент»","Награда «Мотоцикл Alpha — Тур»","Награда «Мотоцикл Alpha — Старт»",
  "Награда «Мотоцикл Alpha — Монтаж»","Награда «Мотоцикл Alpha — Кастом»","Награда «Мотоцикл Alpha — Юмор»",
  "Награда «Мотоцикл Alpha — Клип»","Награда «Мотоцикл Alpha — Команда»","Главный приз — ВАЗ-2107"
];
function alphaBikeTrophy(){
  return `<svg class="alpha-bike-trophy" viewBox="0 0 360 220" role="img" aria-label="Реалистичная золотая миниатюра мотоцикла Alpha RX">
    <defs>
      <linearGradient id="trophyGold" x1="0" y1="0" x2="0.2" y2="1"><stop stop-color="#fff8d8"/><stop offset=".18" stop-color="#f8d77e"/><stop offset=".42" stop-color="#c88a2e"/><stop offset=".64" stop-color="#ffe8a0"/><stop offset=".86" stop-color="#9a5c19"/><stop offset="1" stop-color="#f4cb69"/></linearGradient>
      <linearGradient id="trophyDarkGold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8a551d"/><stop offset=".45" stop-color="#3b2615"/><stop offset="1" stop-color="#d49b43"/></linearGradient>
      <linearGradient id="trophyRubber" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#34302a"/><stop offset=".5" stop-color="#090909"/><stop offset="1" stop-color="#51402a"/></linearGradient>
      <radialGradient id="trophyLamp"><stop stop-color="#fffde2"/><stop offset=".55" stop-color="#ffdc72"/><stop offset=".8" stop-color="#f58b20"/><stop offset="1" stop-color="#5a3215"/></radialGradient>
      <filter id="trophyShadow" x="-20%" y="-30%" width="140%" height="180%"><feGaussianBlur in="SourceAlpha" stdDeviation="3"/><feOffset dy="4"/><feComponentTransfer><feFuncA type="linear" slope=".45"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <ellipse cx="180" cy="202" rx="150" ry="7" fill="#000" opacity=".45"/>
    <g filter="url(#trophyShadow)">
      <!-- rear and front tyres -->
      <circle cx="78" cy="151" r="48" fill="url(#trophyRubber)" stroke="#17120d" stroke-width="5"/>
      <circle cx="78" cy="151" r="39" fill="none" stroke="#705020" stroke-width="1.5" stroke-dasharray="3 3"/>
      <circle cx="78" cy="151" r="31" fill="#17130e" stroke="url(#trophyGold)" stroke-width="4"/>
      <circle cx="78" cy="151" r="7" fill="url(#trophyGold)"/>
      <g stroke="url(#trophyGold)" stroke-width="2"><path d="M78 120V182M47 151H109M56 129L100 173M56 173L100 129M66 122L90 180M49 138L107 164M49 164L107 138M66 180L90 122"/></g>
      <circle cx="286" cy="151" r="48" fill="url(#trophyRubber)" stroke="#17120d" stroke-width="5"/>
      <circle cx="286" cy="151" r="39" fill="none" stroke="#705020" stroke-width="1.5" stroke-dasharray="3 3"/>
      <circle cx="286" cy="151" r="31" fill="#17130e" stroke="url(#trophyGold)" stroke-width="4"/>
      <circle cx="286" cy="151" r="7" fill="url(#trophyGold)"/>
      <g stroke="url(#trophyGold)" stroke-width="2"><path d="M286 120V182M255 151H317M264 129L308 173M264 173L308 129M274 122L298 180M257 138L315 164M257 164L315 138M274 180L298 122"/></g>
      <!-- rear mudguard, tail light, rack and seat -->
      <path d="M29 135Q52 92 103 104L126 130L111 139Q75 113 40 151Z" fill="url(#trophyDarkGold)" stroke="url(#trophyGold)" stroke-width="3"/>
      <path d="M30 105L44 88L113 95L131 112M37 110L30 95M111 98L126 110" fill="none" stroke="url(#trophyGold)" stroke-width="5" stroke-linecap="round"/>
      <rect x="26" y="126" width="17" height="10" rx="4" fill="#e45b2d" stroke="#ffdb88" stroke-width="2"/>
      <path d="M73 105Q83 84 124 86L191 91Q208 93 220 111L202 124L116 124Q85 123 73 105Z" fill="url(#trophyRubber)" stroke="url(#trophyGold)" stroke-width="3"/>
      <path d="M91 100Q145 90 197 109M108 117L110 94M139 119L140 92M169 120L170 95" fill="none" stroke="#f4d28a" stroke-width="1.5" opacity=".8"/>
      <!-- steel frame and suspension -->
      <path d="M78 151L140 169L221 145L286 151M119 119L140 169L221 145L242 102" fill="none" stroke="url(#trophyGold)" stroke-width="7" stroke-linejoin="round"/>
      <path d="M112 125L94 151M123 127L105 153" stroke="url(#trophyGold)" stroke-width="5"/>
      <path d="M104 124L91 151M117 126L104 153" stroke="#fff1bc" stroke-width="1.5" stroke-dasharray="3 3"/>
      <!-- tank with Alpha RX silhouette -->
      <path d="M126 91Q145 62 190 64Q231 65 250 95L239 124Q206 139 163 127L123 113Z" fill="url(#trophyGold)" stroke="#fff0b7" stroke-width="3"/>
      <path d="M143 91Q185 72 225 91" fill="none" stroke="#fff8d7" stroke-width="3" opacity=".9"/>
      <path d="M145 111L190 91L237 103L222 122L165 126Z" fill="url(#trophyDarkGold)" stroke="#f6d78e" stroke-width="1.5"/>
      <text x="191" y="115" text-anchor="middle" font-family="Arial,sans-serif" font-size="17" font-weight="900" font-style="italic" fill="#fff1bd">RX</text>
      <!-- detailed single cylinder engine and crankcase -->
      <path d="M178 127L226 124L245 153L233 181L188 185L166 159Z" fill="url(#trophyDarkGold)" stroke="url(#trophyGold)" stroke-width="3"/>
      <path d="M181 132L228 132M177 140L234 140M175 148L239 148M176 156L239 156M182 164L234 164" stroke="#f8dc9c" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M190 129V162M201 127V165M212 127V165M223 129V164" stroke="#79501e" stroke-width="1.5"/>
      <path d="M183 164Q210 151 237 169L232 188Q208 198 180 181Z" fill="#4a3018" stroke="url(#trophyGold)" stroke-width="2.5"/>
      <circle cx="209" cy="177" r="12" fill="#1c1710" stroke="url(#trophyGold)" stroke-width="3"/><circle cx="209" cy="177" r="4" fill="#ffe6a0"/>
      <!-- chrome exhaust -->
      <path d="M188 179Q165 197 128 191L99 180" fill="none" stroke="url(#trophyGold)" stroke-width="8" stroke-linecap="round"/>
      <path d="M100 178L58 164Q49 161 45 169L42 177Q40 185 51 189L105 204Q118 205 121 194Z" fill="url(#trophyDarkGold)" stroke="url(#trophyGold)" stroke-width="3"/>
      <path d="M51 174L110 192" stroke="#fff0b5" stroke-width="2"/>
      <!-- front forks, fender, round headlight and orange indicators -->
      <path d="M241 105L275 148M256 101L294 148" stroke="url(#trophyGold)" stroke-width="8" stroke-linecap="round"/>
      <path d="M245 119L254 132M250 115L260 128M255 111L265 124" stroke="#4b3219" stroke-width="4"/>
      <path d="M238 137Q273 117 318 139L311 151Q275 132 248 155Z" fill="url(#trophyDarkGold)" stroke="url(#trophyGold)" stroke-width="3"/>
      <circle cx="258" cy="83" r="22" fill="#21180e" stroke="url(#trophyGold)" stroke-width="6"/>
      <circle cx="258" cy="83" r="16" fill="url(#trophyLamp)" stroke="#fff3c8" stroke-width="2"/>
      <circle cx="258" cy="83" r="9" fill="none" stroke="#fff8dd" stroke-width="2"/>
      <ellipse cx="231" cy="109" rx="9" ry="6" fill="#f58d24" stroke="#ffe6a0" stroke-width="2"/>
      <ellipse cx="286" cy="109" rx="9" ry="6" fill="#f58d24" stroke="#ffe6a0" stroke-width="2"/>
      <!-- dual gauges, handlebar, mirrors -->
      <path d="M245 64L226 45L207 43M268 62L289 44L309 43" fill="none" stroke="url(#trophyGold)" stroke-width="4" stroke-linecap="round"/>
      <circle cx="218" cy="35" r="12" fill="#1a1711" stroke="url(#trophyGold)" stroke-width="3"/><circle cx="218" cy="35" r="7" fill="#51402a"/><path d="M218 35L222 31" stroke="#fff0b8" stroke-width="1.5"/>
      <circle cx="299" cy="35" r="12" fill="#1a1711" stroke="url(#trophyGold)" stroke-width="3"/><circle cx="299" cy="35" r="7" fill="#51402a"/><path d="M299 35L295 31" stroke="#fff0b8" stroke-width="1.5"/>
      <path d="M215 28L201 12M302 28L316 12" stroke="url(#trophyGold)" stroke-width="3"/>
      <ellipse cx="198" cy="10" rx="10" ry="7" fill="#241b10" stroke="url(#trophyGold)" stroke-width="2"/>
      <ellipse cx="319" cy="10" rx="10" ry="7" fill="#241b10" stroke="url(#trophyGold)" stroke-width="2"/>
    </g>
  </svg>`;
}
function alphaCarPrize(){
  return `<svg class="alpha-car-prize" viewBox="0 0 360 220" role="img" aria-label="Белый заниженный ВАЗ-2107 с чёрной круговой тонировкой — главный приз">
    <defs>
      <linearGradient id="ladaWhite" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".24" stop-color="#e9edf0"/><stop offset=".52" stop-color="#c5ccd1"/><stop offset=".78" stop-color="#f8fafb"/><stop offset="1" stop-color="#9ca5ac"/></linearGradient>
      <linearGradient id="ladaTint" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#17212b"/><stop offset=".45" stop-color="#020508"/><stop offset="1" stop-color="#111820"/></linearGradient>
      <linearGradient id="ladaSilver" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".3" stop-color="#d8dfe3"/><stop offset=".62" stop-color="#727d85"/><stop offset="1" stop-color="#f5f7f8"/></linearGradient>
      <linearGradient id="ladaTyre" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#30363b"/><stop offset=".5" stop-color="#050607"/><stop offset="1" stop-color="#242a2f"/></linearGradient>
      <linearGradient id="ladaGrille" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e9edf0"/><stop offset=".5" stop-color="#69737b"/><stop offset="1" stop-color="#f5f7f8"/></linearGradient>
      <filter id="ladaShadow" x="-20%" y="-25%" width="140%" height="170%"><feGaussianBlur in="SourceAlpha" stdDeviation="4"/><feOffset dy="6"/><feComponentTransfer><feFuncA type="linear" slope=".55"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <ellipse cx="180" cy="197" rx="157" ry="8" fill="#000" opacity=".58"/>
    <g filter="url(#ladaShadow)">
      <!-- lowered steel wheels -->
      <ellipse cx="91" cy="165" rx="31" ry="38" fill="url(#ladaTyre)" stroke="#080a0c" stroke-width="4"/>
      <ellipse cx="91" cy="165" rx="20" ry="25" fill="#858e94" stroke="#dce1e4" stroke-width="2.5"/>
      <ellipse cx="91" cy="165" rx="15" ry="20" fill="#5c666d" stroke="#e9edef" stroke-width="2"/>
      <g stroke="#d9dfe2" stroke-width="2"><path d="M91 146V184M76 165H106M78 152L104 178M78 178L104 152"/></g>
      <circle cx="91" cy="165" r="6" fill="#30383e" stroke="#f5f6f7" stroke-width="2"/>
      <ellipse cx="274" cy="160" rx="28" ry="34" fill="url(#ladaTyre)" stroke="#080a0c" stroke-width="4"/>
      <ellipse cx="274" cy="160" rx="18" ry="23" fill="#858e94" stroke="#dce1e4" stroke-width="2.5"/>
      <ellipse cx="274" cy="160" rx="13" ry="18" fill="#5c666d" stroke="#e9edef" stroke-width="2"/>
      <g stroke="#d9dfe2" stroke-width="1.8"><path d="M274 143V177M260 160H288M262 148L286 172M262 172L286 148"/></g>
      <circle cx="274" cy="160" r="5" fill="#30383e" stroke="#f5f6f7" stroke-width="1.5"/>
      <!-- classic squared VAZ-2107 low body -->
      <path d="M24 145L29 119L47 108L80 102L108 78L133 65L224 67L250 81L283 105L321 115L338 132L337 163L309 171L301 158Q295 135 274 134Q251 134 245 170L120 177Q116 143 91 142Q66 142 60 174L31 168Z" fill="url(#ladaWhite)" stroke="#aab2b8" stroke-width="2"/>
      <!-- roof, pillars and very dark tint all around -->
      <path d="M104 83L126 66L218 68L247 84L264 110L84 108Z" fill="url(#ladaTint)" stroke="#f7f9fa" stroke-width="3"/>
      <path d="M126 70L148 70L151 106L93 106Z" fill="#05090d" stroke="#d7dde1" stroke-width="1.6"/>
      <path d="M155 70L213 71L239 106L155 106Z" fill="#020406" stroke="#c7d0d6" stroke-width="1.6"/>
      <path d="M151 69L155 107" stroke="#e5e9ec" stroke-width="3"/>
      <path d="M91 107L264 109" stroke="#fff" stroke-width="2.5"/>
      <path d="M111 78L124 69M219 70L243 85" stroke="#fff" stroke-width="2" opacity=".85"/>
      <!-- white bonnet and squared front fenders -->
      <path d="M37 118L79 105L273 110L320 122L299 139L68 139L29 137Z" fill="url(#ladaWhite)" stroke="#adb6bc" stroke-width="1.5"/>
      <path d="M68 113L258 116" stroke="#fff" stroke-width="2" opacity=".85"/>
      <path d="M42 145Q58 132 91 132Q119 133 125 169M244 169Q251 132 274 132Q300 132 307 169" fill="none" stroke="#f8fafb" stroke-width="3"/>
      <!-- front chrome grille, central badge and rectangular headlights -->
      <path d="M294 121L324 125L330 151L299 152Z" fill="#171c20" stroke="url(#ladaSilver)" stroke-width="3"/>
      <g stroke="#d9e0e4" stroke-width="1.6"><path d="M297 126L326 129M296 131L327 134M297 136L328 139M298 141L328 144M299 146L329 149M301 124L303 151M307 124L309 151M314 125L316 151M321 126L323 151"/></g>
      <rect x="310" y="133" width="7" height="10" rx="1" fill="#aeb7bd" stroke="#fff" stroke-width="1"/>
      <path d="M282 123L293 122L297 150L284 150Z" fill="#11171b" stroke="url(#ladaSilver)" stroke-width="2"/>
      <path d="M286 127L293 126L294 145L287 145Z" fill="#eaf1f3" stroke="#fff" stroke-width="1"/>
      <path d="M302 125L313 127L314 146L301 145Z" fill="#e9f1f3" stroke="#fff" stroke-width="1"/>
      <path d="M318 128L326 130L327 145L318 145Z" fill="#f3f6f7" stroke="#fff" stroke-width="1"/>
      <path d="M303 130L312 131M303 135L312 136M319 133L325 134" stroke="#9ba6ad" stroke-width="1"/>
      <!-- amber corner indicators -->
      <path d="M329 127L337 130L336 148L329 147Z" fill="#e58a31" stroke="#fff0d6" stroke-width="1.2"/>
      <path d="M30 142L49 140L52 151L31 154Z" fill="#e58a31" stroke="#f9d6a7" stroke-width="1.2"/>
      <!-- black classic bumpers -->
      <path d="M300 153L340 154L339 164L302 166Z" fill="#15191d" stroke="#4b5359" stroke-width="2"/>
      <path d="M304 157L336 158" stroke="#737d84" stroke-width="1.5"/>
      <path d="M25 164L59 168L58 177L27 173Z" fill="#15191d" stroke="#555e64" stroke-width="2"/>
      <!-- mirrors, door seams and chrome handles -->
      <path d="M79 105L69 96L80 92L91 103Z" fill="#10151a" stroke="#d8dfe3" stroke-width="2"/>
      <path d="M146 113L145 151M211 111L210 151" stroke="#aeb7bd" stroke-width="1.5"/>
      <path d="M163 126h14M221 126h14" stroke="url(#ladaSilver)" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M83 112L281 114" stroke="#fff" stroke-width="1.5" opacity=".7"/>
      <!-- rear tail lamp and subtle side marker -->
      <path d="M27 120L43 115L48 132L30 138Z" fill="#a51f28" stroke="#f2d5d5" stroke-width="1.5"/>
      <rect x="57" y="137" width="12" height="5" rx="1" fill="#e58a31"/>
      <path d="M42 145L280 147" stroke="#aeb7bd" stroke-width="1.3" opacity=".7"/>
      <!-- very low side skirt / suspension stance -->
      <path d="M120 177L245 170" stroke="#8f999f" stroke-width="3"/>
      <path d="M59 179L120 179M245 173L303 172" stroke="#101417" stroke-width="4"/>
    </g>
    <path d="M176 28l5-8 5 8 9 2-7 6 2 9-9-5-8 5 2-9-7-6z" fill="#fff"/>
  </svg>`;
}
function renderPrizes(){
  const target=document.getElementById("prizeResults");
  if(!target)return;
  const finished=Date.now()>=AWARD_DEADLINE;
  const status=document.getElementById("prizeStatus");
  if(status)status.textContent=finished?"ИТОГИ ГОЛОСОВАНИЯ · НАГРАДЫ ОТКРЫТЫ":"15 ПЕРСОНАЛЬНЫХ НАГРАД · ПОБЕДИТЕЛИ ПОСЛЕ ТАЙМЕРА";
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
        <h3>${escapeHtml(prizeNames[i]||"Награда «Мотоцикл Alpha»")}</h3>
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

// RX motorcycle squish interaction — restart the full squash animation on every press.
(function(){
  const toy=document.getElementById("motoSquishTab");
  if(!toy || toy.dataset.rxPressReady==="1") return;
  toy.dataset.rxPressReady="1";
  let releaseTimer=0;
  function press(){
    window.clearTimeout(releaseTimer);
    toy.classList.remove("squishing");
    void toy.offsetWidth;
    toy.classList.add("squishing");
    toy.setAttribute("aria-pressed","true");
    releaseTimer=window.setTimeout(function(){
      toy.classList.remove("squishing");
      toy.setAttribute("aria-pressed","false");
    },820);
  }
  toy.addEventListener("pointerdown",function(event){
    if(event.button!==undefined && event.button!==0) return;
    event.preventDefault();
    press();
  });
  toy.addEventListener("keydown",function(event){
    if(event.key==="Enter" || event.key===" "){
      event.preventDefault();
      press();
    }
  });
  toy.addEventListener("animationend",function(event){
    if(event.target===toy && event.animationName==="rxToyPress"){
      window.clearTimeout(releaseTimer);
      toy.classList.remove("squishing");
      toy.setAttribute("aria-pressed","false");
    }
  });
})();
