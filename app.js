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
  return `<svg class="alpha-bike-trophy" viewBox="0 0 360 220" role="img" aria-label="Золотая миниатюра серого мотоцикла Alpha RX с круглой оранжевой фарой и защитными дугами">
    <defs>
      <linearGradient id="trophyGold" x1="0" y1="0" x2=".2" y2="1"><stop stop-color="#fff8d8"/><stop offset=".2" stop-color="#f8d77e"/><stop offset=".45" stop-color="#c88a2e"/><stop offset=".68" stop-color="#ffe8a0"/><stop offset="1" stop-color="#9a5c19"/></linearGradient>
      <linearGradient id="trophyDarkGold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8a551d"/><stop offset=".45" stop-color="#302014"/><stop offset="1" stop-color="#d49b43"/></linearGradient>
      <linearGradient id="trophyRubber" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#34302a"/><stop offset=".5" stop-color="#090909"/><stop offset="1" stop-color="#51402a"/></linearGradient>
      <radialGradient id="trophyLamp"><stop stop-color="#fffde2"/><stop offset=".55" stop-color="#ffdc72"/><stop offset=".8" stop-color="#f58b20"/><stop offset="1" stop-color="#5a3215"/></radialGradient>
      <filter id="trophyShadow" x="-20%" y="-30%" width="140%" height="180%"><feGaussianBlur in="SourceAlpha" stdDeviation="3"/><feOffset dy="4"/><feComponentTransfer><feFuncA type="linear" slope=".45"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <ellipse cx="180" cy="204" rx="150" ry="7" fill="#000" opacity=".45"/>
    <g filter="url(#trophyShadow)">
      <ellipse cx="78" cy="153" rx="34" ry="47" transform="rotate(-12 78 153)" fill="url(#trophyRubber)" stroke="#17120d" stroke-width="4"/>
      <ellipse cx="78" cy="153" rx="25" ry="35" transform="rotate(-12 78 153)" fill="#17130e" stroke="url(#trophyGold)" stroke-width="3"/>
      <ellipse cx="78" cy="153" rx="6" ry="9" fill="url(#trophyGold)"/>
      <g stroke="url(#trophyGold)" stroke-width="1.8"><path d="M78 118V188M52 153H104M59 128L97 178M59 178L97 128"/></g>
      <ellipse cx="286" cy="156" rx="38" ry="54" transform="rotate(-10 286 156)" fill="url(#trophyRubber)" stroke="#17120d" stroke-width="4"/>
      <ellipse cx="286" cy="156" rx="28" ry="42" transform="rotate(-10 286 156)" fill="#17130e" stroke="url(#trophyGold)" stroke-width="3"/>
      <ellipse cx="286" cy="156" rx="7" ry="10" fill="url(#trophyGold)"/>
      <g stroke="url(#trophyGold)" stroke-width="2"><path d="M286 113V199M256 156H316M261 126L311 186M261 186L311 126"/></g>
      <!-- rear rack, raised tail and long black seat -->
      <path d="M28 133Q55 98 105 111L127 137L111 145Q74 119 40 158Z" fill="url(#trophyDarkGold)" stroke="url(#trophyGold)" stroke-width="3"/>
      <path d="M28 109L45 91L112 104L132 123" fill="none" stroke="url(#trophyGold)" stroke-width="4" stroke-linecap="round"/>
      <path d="M72 111Q83 87 124 90L191 97Q209 100 220 119L200 131L116 126Q85 127 72 111Z" fill="url(#trophyRubber)" stroke="url(#trophyGold)" stroke-width="3"/>
      <!-- silver-like tank represented in gold, RX badge -->
      <path d="M126 102Q145 72 190 73Q231 73 250 104L238 135Q205 147 163 134L123 120Z" fill="url(#trophyGold)" stroke="#fff0b7" stroke-width="3"/>
      <path d="M143 103Q185 82 225 101" fill="none" stroke="#fff8d7" stroke-width="3"/>
      <path d="M145 120L190 101L237 114L222 132L165 136Z" fill="url(#trophyDarkGold)" stroke="#f6d78e" stroke-width="1.5"/>
      <text x="191" y="125" text-anchor="middle" font-family="Arial,sans-serif" font-size="16" font-weight="900" font-style="italic" fill="#fff1bd">RX</text>
      <!-- visible horizontal single-cylinder engine -->
      <path d="M178 137L226 132L245 160L233 185L188 188L166 164Z" fill="url(#trophyDarkGold)" stroke="url(#trophyGold)" stroke-width="3"/>
      <path d="M181 143L228 141M177 151L234 150M175 160L239 159M182 169L234 169" stroke="#f8dc9c" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M183 170Q210 157 237 174L232 192Q208 201 180 185Z" fill="#4a3018" stroke="url(#trophyGold)" stroke-width="2.5"/>
      <circle cx="209" cy="180" r="11" fill="#1c1710" stroke="url(#trophyGold)" stroke-width="3"/>
      <!-- frame and chrome crash bars -->
      <path d="M78 153L140 174L221 151L286 156M119 130L140 174L221 151L242 111" fill="none" stroke="url(#trophyGold)" stroke-width="6" stroke-linejoin="round"/>
      <path d="M140 145Q119 163 126 190L146 205L166 195M140 145L163 150" fill="none" stroke="#fff0bd" stroke-width="5" stroke-linecap="round"/>
      <!-- exhaust -->
      <path d="M188 184Q165 205 128 196L99 185" fill="none" stroke="url(#trophyGold)" stroke-width="7" stroke-linecap="round"/>
      <path d="M100 183L58 169Q49 166 45 174L42 182Q40 190 51 194L105 207Q118 208 121 198Z" fill="url(#trophyDarkGold)" stroke="url(#trophyGold)" stroke-width="3"/>
      <!-- front forks, mudguard, orange halo headlamp -->
      <path d="M241 116L275 153M256 112L294 153" stroke="url(#trophyGold)" stroke-width="7" stroke-linecap="round"/>
      <path d="M238 145Q273 125 318 147L311 159Q275 140 248 163Z" fill="url(#trophyDarkGold)" stroke="url(#trophyGold)" stroke-width="3"/>
      <circle cx="258" cy="91" r="22" fill="#21180e" stroke="#f58d24" stroke-width="7"/>
      <circle cx="258" cy="91" r="15" fill="url(#trophyLamp)" stroke="#fff3c8" stroke-width="2"/>
      <ellipse cx="231" cy="117" rx="8" ry="6" fill="#f58d24" stroke="#ffe6a0" stroke-width="2"/>
      <ellipse cx="286" cy="117" rx="8" ry="6" fill="#f58d24" stroke="#ffe6a0" stroke-width="2"/>
      <!-- twin round gauges and two mirrors -->
      <path d="M245 72L226 51L207 49M268 70L289 50L309 49" fill="none" stroke="url(#trophyGold)" stroke-width="4" stroke-linecap="round"/>
      <circle cx="218" cy="42" r="12" fill="#1a1711" stroke="url(#trophyGold)" stroke-width="3"/>
      <circle cx="299" cy="42" r="12" fill="#1a1711" stroke="url(#trophyGold)" stroke-width="3"/>
      <path d="M215 34L201 18M302 34L316 18" stroke="url(#trophyGold)" stroke-width="3"/>
      <ellipse cx="198" cy="15" rx="10" ry="7" fill="#241b10" stroke="url(#trophyGold)" stroke-width="2"/>
      <ellipse cx="319" cy="15" rx="10" ry="7" fill="#241b10" stroke="url(#trophyGold)" stroke-width="2"/>
      <!-- green/black helmet accent, a distinctive detail of the reference bike -->
      <path d="M80 99Q82 80 101 77Q122 77 130 96L125 109L94 111Z" fill="#182016" stroke="url(#trophyGold)" stroke-width="2"/>
      <path d="M85 94Q104 81 123 91L128 99L99 103Z" fill="#a6dc36" stroke="#fff0b7" stroke-width="1.5"/>
    </g>
  </svg>`;
}
function alphaCarPrize(){
  return `<svg class="alpha-car-prize" viewBox="0 0 360 220" role="img" aria-label="Белый заниженный ВАЗ-2107 с чёрной круговой тонировкой, как на фотографии">
    <defs>
      <linearGradient id="ladaWhite" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".25" stop-color="#e7ecef"/><stop offset=".55" stop-color="#bfc8ce"/><stop offset=".8" stop-color="#f8fafb"/><stop offset="1" stop-color="#8f9aa2"/></linearGradient>
      <linearGradient id="ladaTint" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#1b2630"/><stop offset=".5" stop-color="#020508"/><stop offset="1" stop-color="#101820"/></linearGradient>
      <linearGradient id="ladaChrome" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".3" stop-color="#b7c0c6"/><stop offset=".55" stop-color="#59636b"/><stop offset=".8" stop-color="#eef2f4"/><stop offset="1" stop-color="#818b92"/></linearGradient>
      <linearGradient id="ladaTyre" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#333a40"/><stop offset=".5" stop-color="#050607"/><stop offset="1" stop-color="#20262b"/></linearGradient>
      <filter id="ladaShadow" x="-20%" y="-25%" width="140%" height="170%"><feGaussianBlur in="SourceAlpha" stdDeviation="4"/><feOffset dy="5"/><feComponentTransfer><feFuncA type="linear" slope=".5"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <ellipse cx="184" cy="197" rx="157" ry="8" fill="#000" opacity=".55"/>
    <g filter="url(#ladaShadow)">
      <!-- lowered rear wheel and front wheel, perspective -->
      <ellipse cx="91" cy="159" rx="25" ry="35" fill="url(#ladaTyre)" stroke="#080a0c" stroke-width="4"/>
      <ellipse cx="91" cy="159" rx="16" ry="24" fill="#6c767e" stroke="url(#ladaChrome)" stroke-width="2.5"/>
      <g stroke="#dce2e5" stroke-width="1.8"><path d="M91 137V181M74 159H108M78 144L104 174M78 174L104 144"/></g>
      <circle cx="91" cy="159" r="5" fill="#30383e" stroke="#fff" stroke-width="1.5"/>
      <ellipse cx="266" cy="164" rx="29" ry="35" fill="url(#ladaTyre)" stroke="#080a0c" stroke-width="4"/>
      <ellipse cx="266" cy="164" rx="19" ry="24" fill="#737e86" stroke="url(#ladaChrome)" stroke-width="2.5"/>
      <ellipse cx="266" cy="164" rx="13" ry="18" fill="#414b53" stroke="#e8edef" stroke-width="1.8"/>
      <g stroke="#dce2e5" stroke-width="1.7"><path d="M266 145V183M250 164H282M253 151L279 177M253 177L279 151"/></g>
      <circle cx="266" cy="164" r="5" fill="#30383e" stroke="#fff" stroke-width="1.5"/>
      <!-- classic boxy lowered VAZ-2107 body, front toward right -->
      <path d="M24 147L31 119L57 106L96 100L122 74L148 60L224 62L255 80L280 105L319 116L340 137L339 164L306 174L294 157Q287 138 266 138Q244 138 239 174L119 179Q115 143 91 140Q66 140 60 175L29 169Z" fill="url(#ladaWhite)" stroke="#aab4bb" stroke-width="2"/>
      <!-- roof and deep black all-round tint -->
      <path d="M113 82L137 63L216 65L245 83L265 109L91 107Z" fill="url(#ladaTint)" stroke="#f8fafb" stroke-width="3"/>
      <path d="M135 67L153 67L153 105L99 105Z" fill="#030609" stroke="#dce2e5" stroke-width="1.8"/>
      <path d="M159 67L211 68L238 105L159 105Z" fill="#020406" stroke="#d5dce0" stroke-width="1.8"/>
      <path d="M154 66L157 107" stroke="#f5f7f8" stroke-width="3"/>
      <path d="M91 108L265 110" stroke="#fff" stroke-width="2.5"/>
      <path d="M116 79L132 66M218 68L242 84" stroke="#fff" stroke-width="2" opacity=".8"/>
      <!-- bonnet, broad front fenders and crisp body creases -->
      <path d="M42 117L84 104L267 110L317 122L300 143L65 141L30 136Z" fill="url(#ladaWhite)" stroke="#aeb7bd" stroke-width="1.5"/>
      <path d="M56 119L255 119" stroke="#fff" stroke-width="2" opacity=".8"/>
      <path d="M42 146Q60 130 91 132Q117 133 124 171M237 171Q244 135 266 135Q292 135 304 170" fill="none" stroke="#f8fafb" stroke-width="3"/>
      <!-- iconic upright rectangular headlamps and chrome seven grille -->
      <path d="M291 119L324 124L331 151L297 153Z" fill="#151a1e" stroke="url(#ladaChrome)" stroke-width="3"/>
      <path d="M282 120L294 120L299 151L285 151Z" fill="#12171b" stroke="url(#ladaChrome)" stroke-width="2"/>
      <path d="M285 125L293 124L295 146L287 146Z" fill="#edf3f5" stroke="#fff" stroke-width="1"/>
      <path d="M301 125L313 127L315 147L301 146Z" fill="#eaf1f4" stroke="#fff" stroke-width="1"/>
      <path d="M319 129L326 130L328 147L319 146Z" fill="#f2f6f7" stroke="#fff" stroke-width="1"/>
      <g stroke="#dce2e5" stroke-width="1.5"><path d="M298 126L327 130M298 131L328 135M299 136L329 140M300 141L329 145M302 146L330 150M303 123L305 152M310 124L312 152M317 126L319 152M324 127L326 151"/></g>
      <rect x="311" y="133" width="7" height="10" rx="1" fill="#aeb8bf" stroke="#fff" stroke-width="1"/>
      <!-- amber corner lamps -->
      <path d="M330 128L338 131L337 149L330 148Z" fill="#e88d36" stroke="#ffe0ad" stroke-width="1.2"/>
      <path d="M31 141L49 139L52 151L32 155Z" fill="#e88d36" stroke="#ffe0ad" stroke-width="1.2"/>
      <!-- deep black bumpers and chrome strip -->
      <path d="M299 154L341 155L340 166L302 168Z" fill="#11161a" stroke="#59636b" stroke-width="2"/>
      <path d="M304 157L338 159" stroke="url(#ladaChrome)" stroke-width="2"/>
      <path d="M24 165L61 169L59 179L27 174Z" fill="#11161a" stroke="#59636b" stroke-width="2"/>
      <!-- side mirrors, door handles, chrome trim -->
      <path d="M84 105L72 96L84 91L96 103Z" fill="#10151a" stroke="url(#ladaChrome)" stroke-width="2"/>
      <path d="M150 111L149 153M211 111L211 153" stroke="#aeb8bf" stroke-width="1.5"/>
      <path d="M164 128h14M221 128h13" stroke="url(#ladaChrome)" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M83 113L281 115" stroke="#fff" stroke-width="1.5" opacity=".7"/>
      <path d="M27 120L43 115L48 133L30 139Z" fill="#a51f28" stroke="#f2d5d5" stroke-width="1.5"/>
      <!-- very low suspension and wheel arch details -->
      <path d="M60 179L120 180M239 175L300 174" stroke="#11161a" stroke-width="4"/>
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
