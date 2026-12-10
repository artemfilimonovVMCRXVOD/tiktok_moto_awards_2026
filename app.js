const nominations = [
"Лучшая Alpha TikTok","Лучший стантер TikTok","Лучший эндурист TikTok","Лучший мотоблогер TikTok",
"Лучший обзорщик мотоциклов","Лучший механик TikTok","Лучший мотообзор года","Лучший мототурист TikTok",
"Лучший начинающий мотоблогер","Лучший мотомонтаж TikTok","Лучший кастом-мотоцикл TikTok",
"Лучший юмористический мотоконтент","Лучший мотоклип TikTok","Лучшая мотокоманда TikTok","Мотопрорыв года"
];

const handles = [
"chiribasik164","danik4076","racer3659","i_love_you_bse","engelsvmcvod","user5816935111364",
"v_1gs","almaz7931","motyy_vn","gaban640","artim515","ezz_ezz757","mega_gom5","toxa329",
"baton_844","qeater3","ytrayr","killedmmz","shrmxvod","swaaag267","balenciaga_fyp"
];
const candidates = handles.map((handle,i)=>({
  handle, name:"@" + handle, status:"Участник · категория уточняется",
  avatar:`assets/avatar-${String(i+1).padStart(2,"0")}.svg`
}));
candidates.push(
  {handle:"i_love_you_bse",name:"Юля БСЕ",status:"Участник · категория уточняется",avatar:"assets/avatar-22.svg",displayHandle:"@i_love_you_bse"},
  {handle:"procidus",name:"ПРОЦИДУС",status:"Участник · профиль уточняется",avatar:"assets/avatar-23.svg",displayHandle:"TikTok-ник уточняется"},
  {handle:"_.artemcik._",name:"Артём Филимонов",status:"Создатель и организатор премии",avatar:"assets/artem-alpha.webp",displayHandle:"@_.artemcik._",organizer:true}
);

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
  grid.innerHTML=candidates.map((c,i)=>`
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
    btn.closest(".candidate-card").classList.add("selected");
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
      <h3>${candidates[selectedCandidate].name}</h3>
      <p>Категория: ${nominations[selectedNomination]}</p>
      <small>Это демонстрационный выбор, голос пока не отправлен.</small>
    </div>
    <button class="btn btn-red" id="nextNominationBtn" type="button">${last?"Завершить просмотр номинаций":"Перейти к следующей номинации"} <b>→</b></button>`;
  panel.scrollIntoView({behavior:"smooth",block:"nearest"});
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
document.getElementById("adminInfo").addEventListener("click",()=>toast("Админ-панель и серверное голосование требуют подключения базы данных и защищённой авторизации."));
function updateCountdown(){
 const target=new Date("2027-01-01T20:00:00+03:00").getTime();
 const diff=Math.max(0,target-Date.now());
 const d=Math.floor(diff/86400000),h=Math.floor(diff%86400000/3600000),m=Math.floor(diff%3600000/60000),s=Math.floor(diff%60000/1000);
 const el=document.getElementById("countdown");
 if(el) el.innerHTML=`<b>${d}</b><small>дней</small><b>${String(h).padStart(2,"0")}</b><small>часов</small><b>${String(m).padStart(2,"0")}</b><small>минут</small><b>${String(s).padStart(2,"0")}</b><small>секунд</small>`;
}
updateCountdown();setInterval(updateCountdown,1000);
