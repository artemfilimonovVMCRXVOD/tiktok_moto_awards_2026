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
  return `<svg class="alpha-bike-trophy" viewBox="0 0 360 220" role="img" aria-label="Золотая миниатюра серого мотоцикла Alpha RX с оранжевой круглой фарой">
    <defs>
      <linearGradient id="tGold" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff8d8"/><stop offset=".22" stop-color="#f4d27b"/><stop offset=".48" stop-color="#bd812b"/><stop offset=".7" stop-color="#ffe7a0"/><stop offset="1" stop-color="#8f571d"/></linearGradient>
      <linearGradient id="tDark" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8c571e"/><stop offset=".5" stop-color="#302014"/><stop offset="1" stop-color="#d5a04d"/></linearGradient>
      <linearGradient id="tRubber" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#38332c"/><stop offset=".5" stop-color="#080808"/><stop offset="1" stop-color="#51402a"/></linearGradient>
      <filter id="tShadow" x="-20%" y="-25%" width="140%" height="170%"><feGaussianBlur in="SourceAlpha" stdDeviation="3"/><feOffset dy="4"/><feComponentTransfer><feFuncA type="linear" slope=".45"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <ellipse cx="180" cy="204" rx="150" ry="7" fill="#000" opacity=".4"/>
    <g filter="url(#tShadow)">
      <!-- alloy wheels -->
      <ellipse cx="78" cy="153" rx="31" ry="44" fill="url(#tRubber)" stroke="#17120d" stroke-width="4"/>
      <ellipse cx="78" cy="153" rx="23" ry="33" fill="#17130e" stroke="url(#tGold)" stroke-width="3"/>
      <g stroke="url(#tGold)" stroke-width="1.8"><path d="M78 120V186M52 153H104M59 130L97 176M59 176L97 130"/></g><circle cx="78" cy="153" r="6" fill="url(#tGold)"/>
      <ellipse cx="286" cy="157" rx="35" ry="49" fill="url(#tRubber)" stroke="#17120d" stroke-width="4"/>
      <ellipse cx="286" cy="157" rx="26" ry="38" fill="#17130e" stroke="url(#tGold)" stroke-width="3"/>
      <g stroke="url(#tGold)" stroke-width="2"><path d="M286 119V195M257 157H315M260 130L312 184M260 184L312 130"/></g><circle cx="286" cy="157" r="6" fill="url(#tGold)"/>
      <!-- raised rear rack and long dark saddle -->
      <path d="M29 132L45 105L109 113L132 133" fill="none" stroke="url(#tGold)" stroke-width="4" stroke-linecap="round"/>
      <path d="M69 111Q82 87 124 90L191 98Q210 101 220 119L200 132L115 127Q83 128 69 111Z" fill="url(#tRubber)" stroke="url(#tGold)" stroke-width="3"/>
      <!-- silver-gray tank, gold RX detail -->
      <path d="M126 104Q145 73 190 74Q231 73 250 104L238 135Q205 147 163 134L123 120Z" fill="url(#tGold)" stroke="#fff0b7" stroke-width="3"/>
      <path d="M143 103Q185 82 225 101" fill="none" stroke="#fff8d7" stroke-width="3"/>
      <path d="M145 120L190 101L237 114L222 132L165 136Z" fill="url(#tDark)" stroke="#f6d78e" stroke-width="1.5"/>
      <text x="191" y="125" text-anchor="middle" font-family="Arial,sans-serif" font-size="16" font-weight="900" font-style="italic" fill="#fff1bd">RX</text>
      <!-- horizontal cylinder, fins and crankcase -->
      <path d="M178 137L226 132L245 160L233 185L188 188L166 164Z" fill="url(#tDark)" stroke="url(#tGold)" stroke-width="3"/>
      <path d="M181 143L228 141M177 151L234 150M175 160L239 159M182 169L234 169" stroke="#f8dc9c" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M183 170Q210 157 237 174L232 192Q208 201 180 185Z" fill="#4a3018" stroke="url(#tGold)" stroke-width="2.5"/><circle cx="209" cy="180" r="11" fill="#1c1710" stroke="url(#tGold)" stroke-width="3"/>
      <!-- frame, crash bars and left chrome exhaust -->
      <path d="M78 153L140 174L221 151L286 157M119 130L140 174L221 151L242 111" fill="none" stroke="url(#tGold)" stroke-width="6" stroke-linejoin="round"/>
      <path d="M140 145Q119 163 126 190L146 205L166 195M140 145L163 150" fill="none" stroke="#fff0bd" stroke-width="5" stroke-linecap="round"/>
      <path d="M188 184Q165 205 128 196L99 185" fill="none" stroke="url(#tGold)" stroke-width="7" stroke-linecap="round"/>
      <path d="M100 183L58 169Q49 166 45 174L42 182Q40 190 51 194L105 207Q118 208 121 198Z" fill="url(#tDark)" stroke="url(#tGold)" stroke-width="3"/>
      <!-- fork, front mudguard and orange-ring round headlight -->
      <path d="M241 116L275 153M256 112L294 153" stroke="url(#tGold)" stroke-width="7" stroke-linecap="round"/>
      <path d="M238 145Q273 125 318 147L311 159Q275 140 248 163Z" fill="url(#tDark)" stroke="url(#tGold)" stroke-width="3"/>
      <circle cx="258" cy="91" r="22" fill="#21180e" stroke="#f58d24" stroke-width="7"/>
      <circle cx="258" cy="91" r="15" fill="#f8e9bf" stroke="#fff3c8" stroke-width="2"/>
      <ellipse cx="231" cy="117" rx="8" ry="6" fill="#f58d24" stroke="#ffe6a0" stroke-width="2"/><ellipse cx="286" cy="117" rx="8" ry="6" fill="#f58d24" stroke="#ffe6a0" stroke-width="2"/>
      <!-- twin round instruments and mirrors -->
      <path d="M245 72L226 51L207 49M268 70L289 50L309 49" fill="none" stroke="url(#tGold)" stroke-width="4" stroke-linecap="round"/>
      <circle cx="218" cy="42" r="12" fill="#1a1711" stroke="url(#tGold)" stroke-width="3"/><circle cx="299" cy="42" r="12" fill="#1a1711" stroke="url(#tGold)" stroke-width="3"/>
      <path d="M215 34L201 18M302 34L316 18" stroke="url(#tGold)" stroke-width="3"/>
      <ellipse cx="198" cy="15" rx="10" ry="7" fill="#241b10" stroke="url(#tGold)" stroke-width="2"/><ellipse cx="319" cy="15" rx="10" ry="7" fill="#241b10" stroke="url(#tGold)" stroke-width="2"/>
    </g>
  </svg>`;
}function alphaCarPrize(){
  return `<svg class="alpha-car-prize" viewBox="0 0 360 220" role="img" aria-label="Белая квадратная заниженная ВАЗ-2107 с чёрной круговой тонировкой, прямоугольными фарами и хромированной решёткой">
    <defs>
      <linearGradient id="sevenWhite" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".28" stop-color="#e4e9ec"/><stop offset=".62" stop-color="#aeb8bf"/><stop offset=".82" stop-color="#f8fafb"/><stop offset="1" stop-color="#8d979e"/></linearGradient>
      <linearGradient id="sevenGlass" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#25313c"/><stop offset=".4" stop-color="#020508"/><stop offset="1" stop-color="#111820"/></linearGradient>
      <linearGradient id="sevenChrome" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".3" stop-color="#b9c1c6"/><stop offset=".55" stop-color="#525c64"/><stop offset=".8" stop-color="#f7f9fa"/><stop offset="1" stop-color="#747e85"/></linearGradient>
      <linearGradient id="sevenTyre" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#333a40"/><stop offset=".5" stop-color="#050607"/><stop offset="1" stop-color="#20262b"/></linearGradient>
      <filter id="sevenShadow" x="-20%" y="-25%" width="140%" height="170%"><feGaussianBlur in="SourceAlpha" stdDeviation="4"/><feOffset dy="5"/><feComponentTransfer><feFuncA type="linear" slope=".5"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <ellipse cx="183" cy="199" rx="157" ry="8" fill="#000" opacity=".55"/>
    <g filter="url(#sevenShadow)">
      <!-- compact black wheels, steel-style rims -->
      <ellipse cx="88" cy="165" rx="25" ry="34" fill="url(#sevenTyre)" stroke="#07090b" stroke-width="4"/>
      <ellipse cx="88" cy="165" rx="16" ry="23" fill="#717c84" stroke="url(#sevenChrome)" stroke-width="2.5"/>
      <g stroke="#e2e7ea" stroke-width="1.7"><path d="M88 143V187M72 165H104M75 152L101 178M75 178L101 152"/></g>
      <circle cx="88" cy="165" r="5" fill="#30383e" stroke="#fff" stroke-width="1.5"/>
      <ellipse cx="266" cy="166" rx="28" ry="34" fill="url(#sevenTyre)" stroke="#07090b" stroke-width="4"/>
      <ellipse cx="266" cy="166" rx="19" ry="24" fill="#717c84" stroke="url(#sevenChrome)" stroke-width="2.5"/>
      <g stroke="#e2e7ea" stroke-width="1.7"><path d="M266 143V189M249 166H283M250 150L282 182M250 182L282 150"/></g>
      <circle cx="266" cy="166" r="5" fill="#30383e" stroke="#fff" stroke-width="1.5"/>
      <!-- classic squared seven body, upright trunk, flat hood and sharp edges -->
      <path d="M22 150L25 124L43 113L89 106L111 79L135 58L226 59L254 79L277 108L321 119L342 139L341 167L304 176L295 158Q288 139 266 139Q244 139 238 176L116 180Q111 143 88 142Q64 142 58 176L27 171Z" fill="url(#sevenWhite)" stroke="#9ca7ae" stroke-width="2"/>
      <!-- flat roof and deeply tinted upright windows -->
      <path d="M112 83L137 62L222 63L249 83L266 111L88 109Z" fill="url(#sevenGlass)" stroke="#f8fafb" stroke-width="3"/>
      <path d="M135 66L153 66L153 106L98 106Z" fill="#020507" stroke="#dce2e5" stroke-width="1.8"/>
      <path d="M159 66L218 67L240 106L159 106Z" fill="#020406" stroke="#cbd3d9" stroke-width="1.8"/>
      <path d="M154 65L157 108" stroke="#f4f6f7" stroke-width="3"/>
      <path d="M88 110L266 112" stroke="#fff" stroke-width="2.5"/>
      <!-- broad flat hood and squared front face -->
      <path d="M34 120L81 107L270 112L321 124L326 145L299 151L65 145L28 139Z" fill="url(#sevenWhite)" stroke="#aab4bb" stroke-width="1.5"/>
      <path d="M56 121L286 124" stroke="#fff" stroke-width="2" opacity=".8"/>
      <!-- iconic upright rectangular headlamps and narrow chrome grille -->
      <path d="M289 120L325 125L331 153L296 155Z" fill="#10161b" stroke="url(#sevenChrome)" stroke-width="3"/>
      <path d="M278 120L292 120L298 153L282 153Z" fill="#11171c" stroke="url(#sevenChrome)" stroke-width="2"/>
      <path d="M282 125L291 124L294 148L284 148Z" fill="#edf3f6" stroke="#fff" stroke-width="1"/>
      <path d="M300 126L314 127L316 149L301 148Z" fill="#eef3f5" stroke="#fff" stroke-width="1"/>
      <path d="M319 129L327 131L328 149L319 148Z" fill="#f4f7f8" stroke="#fff" stroke-width="1"/>
      <g stroke="#dce2e5" stroke-width="1.5"><path d="M297 127L328 131M297 132L329 136M298 137L329 141M299 142L330 146M301 147L330 151M303 124L305 154M310 125L312 154M317 127L319 154M324 128L326 153"/></g>
      <rect x="311" y="134" width="7" height="10" rx="1" fill="#aeb8bf" stroke="#fff" stroke-width="1"/>
      <!-- orange corner indicators -->
      <path d="M330 129L338 132L337 150L330 149Z" fill="#e88d36" stroke="#ffe0ad" stroke-width="1.2"/>
      <path d="M29 143L48 141L51 153L30 157Z" fill="#e88d36" stroke="#ffe0ad" stroke-width="1.2"/>
      <!-- thick black bumpers and chrome strip -->
      <path d="M299 156L342 157L341 169L302 171Z" fill="#101519" stroke="#59636b" stroke-width="2"/>
      <path d="M304 159L339 161" stroke="url(#sevenChrome)" stroke-width="2"/>
      <path d="M22 168L60 172L59 182L25 177Z" fill="#101519" stroke="#59636b" stroke-width="2"/>
      <!-- door seams, chrome handles and side trim -->
      <path d="M149 112L148 155M210 112L210 155" stroke="#9da8af" stroke-width="1.5"/>
      <path d="M163 129h14M221 129h13" stroke="url(#sevenChrome)" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M84 114L282 117" stroke="#fff" stroke-width="1.5" opacity=".7"/>
      <path d="M84 106L72 97L84 92L96 104Z" fill="#10151a" stroke="url(#sevenChrome)" stroke-width="2"/>
      <path d="M26 124L43 118L48 136L29 141Z" fill="#a51f28" stroke="#f2d5d5" stroke-width="1.5"/>
      <path d="M58 180L118 181M238 177L303 176" stroke="#101519" stroke-width="4"/>
    </g>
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


// Site sound effects: synthesized locally with Web Audio (no external audio files).
(function(){
  if(window.__tmaSoundReady) return;
  window.__tmaSoundReady=true;
  let enabled=true, ctx=null, unlocked=false, master=null;
  try { enabled=localStorage.getItem("tma-sound-enabled")!=="false"; } catch(e){}
  function audioContext(){
    if(!ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;ctx=new AC();}
    if(ctx.state==="suspended")ctx.resume();
    if(!master){master=ctx.createGain();master.gain.value=0.22;master.connect(ctx.destination);}
    unlocked=true;return ctx;
  }
  function tone(freq,duration,volume,type,when,slide){
    const c=audioContext();if(!c||!enabled)return;
    const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+(when||0);
    o.type=type||"sine";o.frequency.setValueAtTime(freq,t);
    if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(35,slide),t+duration);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.min((volume||.035)*2.5,.22),t+.012);
    g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(g);g.connect(master||c.destination);o.start(t);o.stop(t+duration+.02);
  }
  const sounds={
    click(){tone(740,.07,.045,"sine");tone(980,.09,.035,"sine",.035);},
    select(){tone(520,.11,.055,"triangle");tone(780,.15,.05,"triangle",.085);},
    vote(){tone(523,.18,.06,"sine");tone(659,.18,.06,"sine",.13);tone(784,.3,.065,"sine",.26);},
    prize(){tone(392,.2,.05,"triangle");tone(523,.22,.06,"triangle",.12);tone(659,.36,.065,"triangle",.25);},
    squish(){tone(115,.24,.065,"sawtooth",0,72);tone(68,.26,.055,"sine",.08,48);tone(190,.18,.045,"triangle",.28,115);}
  };
  function play(name){if(!enabled||!sounds[name])return;const c=audioContext();if(c)sounds[name]();}
  const toggle=document.createElement("button");
  toggle.type="button";toggle.id="soundToggle";toggle.className="sound-toggle";
  toggle.setAttribute("aria-label","Выключить звуковые эффекты");
  toggle.style.cssText="position:fixed;top:16px;right:16px;z-index:2147483647;border:2px solid #fff;border-radius:999px;padding:14px 20px;background:#ff7a00;color:#111;font:900 15px system-ui;box-shadow:0 5px 24px #0009;cursor:pointer;backdrop-filter:blur(8px);letter-spacing:.3px";
  function paint(){toggle.textContent=enabled?"🔊 ЗВУК ВКЛЮЧЁН":"🔇 ЗВУК ВЫКЛЮЧЕН";toggle.setAttribute("aria-label",enabled?"Выключить звуковые эффекты":"Включить звуковые эффекты");}
  paint();document.body.appendChild(toggle);
  toggle.addEventListener("click",()=>{enabled=!enabled;try{localStorage.setItem("tma-sound-enabled",String(enabled));}catch(e){}if(enabled){audioContext();play("click");}paint();});
  document.addEventListener("pointerdown",()=>{audioContext();},{capture:true,passive:true});
  document.addEventListener("click",e=>{
    audioContext();
    if(e.target.closest("#soundToggle"))return;
    const t=e.target.closest("button,[role=button],.candidate-card,.prize-card,.nomination-row");
    if(!t)return;
    if(t.closest("#motoSquishTab")){play("squish");return;}
    if(t.matches(".candidate-card")||t.closest(".candidate-card")){play("select");return;}
    if(t.matches(".nomination-row")||t.closest(".nomination-row")){play("select");return;}
    if(t.matches(".prize-card")||t.closest(".prize-card")){play("prize");return;}
    play("click");
  },true);
  document.addEventListener("submit",e=>{
    if(e.target.matches("#voteForm,#votingForm,.vote-form"))play("vote");
  },true);
  window.TMASounds={play};
})();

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
