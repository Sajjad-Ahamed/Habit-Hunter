const RANKS=[
  {rank:'E',label:'E-Rank Hunter',minXP:0,maxXP:100,color:'#6b7280',borderColor:'#374151',bg:'#111827',quote:'"Every hunter starts somewhere. The journey of a thousand dungeons begins with a single step."'},
  {rank:'D',label:'D-Rank Hunter',minXP:100,maxXP:300,color:'#38bdf8',borderColor:'#0369a1',bg:'#082032',quote:'"You are no longer ordinary. The weak stay weak. You chose otherwise."'},
  {rank:'C',label:'C-Rank Hunter',minXP:300,maxXP:600,color:'#34d399',borderColor:'#059669',bg:'#022c22',quote:'"Consistency is mana. Never let yours run dry."'},
  {rank:'B',label:'B-Rank Hunter',minXP:600,maxXP:1000,color:'#fbbf24',borderColor:'#d97706',bg:'#1c1004',quote:'"Every level up brings cold clarity. The dungeon was always yours to conquer."'},
  {rank:'A',label:'A-Rank Hunter',minXP:1000,maxXP:1500,color:'#f87171',borderColor:'#dc2626',bg:'#1f0a0a',quote:'"You have surpassed most hunters. But the shadow monarch never rests. Neither should you."'},
  {rank:'S',label:'S-Rank Hunter',minXP:1500,maxXP:9999,color:'#a78bfa',borderColor:'#7c3aed',bg:'#0d0820',quote:'"I alone level up." — Sung Jinwoo'},
];
const STREAK_QUOTES={3:"3-Day streak detected. The System is watching.",7:"7-Day streak! A hunter forged by discipline.",14:"14-Day streak! You are evolving beyond your limits.",30:"30-Day streak! Shadow Monarch level dedication."};
const DEFAULT_HABITS=["Morning workout","Read for 20 minutes","Drink 8 glasses of water","Meditate for 10 minutes","No social media before noon"];
const DAYS=14;
const MAX_HABITS=15;
const BACKEND_URL='http://127.0.0.1:5000';
const GUIDE_STEPS=[
  {title:'Add Your Daily Quest',desc:'Type a habit in the input field and press Enter or click + QUEST. These are your daily quests — you can add up to 15 quests per day.',tip:'Start here to add your first quest.',target:'#habit-input'},
  {title:'Mark a Quest Complete',desc:'Click the round button next to a habit to complete it for today and earn EXP.',tip:'A completed quest gives EXP and helps your streak.',target:'.check-btn'},
  {title:'Watch Your EXP Meter',desc:'Your EXP is tracked at the top. It fills as you earn more and pushes you toward the next rank.',tip:'EXP is more visible here with a brighter percent label.',target:'#xp-bar'},
  {title:'See Your Rank Progress',desc:'Tap the rank emblem or the button below to view rank progression and current rank details.',tip:'Higher EXP moves you closer to the next rank.',target:'#rank-emblem'},
  {title:'Use the Delete Button',desc:'Click the × button on a habit card to remove a quest you no longer need.',tip:'Removing a quest frees space for a new one if you hit the 15-quest limit.',target:'.delete-btn'},
  {title:'Skip or Close Anytime',desc:'Use Skip to exit the tour or the close button to return to the regular app view.',tip:'The tour highlights each feature step-by-step.',target:'.help-close'}
];
const today=new Date();
function dateKey(d){return d.toISOString().slice(0,10);}

let data={habits:[],xp:0,lastStreakNotified:{},initialized:false};
try{const s=localStorage.getItem('hh_sl_v5');if(s)data=JSON.parse(s);}catch(e){}
if(!data.habits)data.habits=[];
if(!data.xp && data.xp!==0)data.xp=0;
if(!data.lastStreakNotified)data.lastStreakNotified={};
if(!data.initialized){
  data.habits=DEFAULT_HABITS.map((n,i)=>({id:(Date.now()+i).toString(),name:n,completions:[]}));
  data.initialized=true;
  save();
}

function save(){try{localStorage.setItem('hh_sl_v5',JSON.stringify(data));}catch(e){}}
function getRank(xp){for(let i=RANKS.length-1;i>=0;i--)if(xp>=RANKS[i].minXP)return{...RANKS[i],idx:i};return{...RANKS[0],idx:0};}
function getPct(xp){const r=getRank(xp);if(r.idx===RANKS.length-1)return 100;return Math.min(100,Math.round(((xp-r.minXP)/(r.maxXP-r.minXP))*100));}
function getStreak(h){let s=0,d=new Date(today);if(!h.completions.includes(dateKey(today)))d.setDate(d.getDate()-1);while(h.completions.includes(dateKey(d))){s++;d.setDate(d.getDate()-1);}return s;}
function todayDone(h){return h.completions.includes(dateKey(today));}

let notifTimer=null;
function showNotif(msg){const el=document.getElementById('sys-notif');document.getElementById('sys-msg').innerHTML=msg;el.classList.add('show');if(notifTimer)clearTimeout(notifTimer);notifTimer=setTimeout(()=>el.classList.remove('show'),3400);}
function setValidationStatus(msg, loading=false){const el=document.getElementById('validation-status');if(el){el.textContent=msg;el.classList.toggle('loading',loading);}const btn=document.querySelector('.add-row button');if(btn){btn.disabled=loading;}}

let currentGuideStep=0;
function setHelpVisible(show){const overlay=document.getElementById('help-overlay');overlay.classList.toggle('open',show);if(!show)clearGuideHighlights();}
function toggleHelp(){const overlay=document.getElementById('help-overlay');const show=!overlay.classList.contains('open');setHelpVisible(show);if(show){currentGuideStep=0;renderGuideStep();}}
function closeHelp(e){if(e.target===document.getElementById('help-overlay'))setHelpVisible(false);}

function renderGuideStep(){const step=GUIDE_STEPS[currentGuideStep];document.getElementById('guide-step-num').textContent='STEP '+(currentGuideStep+1)+' OF '+GUIDE_STEPS.length;document.getElementById('guide-step-title').textContent=step.title;document.getElementById('guide-step-desc').innerHTML=step.desc;document.getElementById('guide-step-tip').textContent=step.tip;document.getElementById('guide-prev').disabled=currentGuideStep===0;const nextBtn=document.getElementById('guide-next');nextBtn.textContent=currentGuideStep===GUIDE_STEPS.length-1?'Finish':'Next';highlightGuideTarget(step.target);}
function highlightGuideTarget(selector){clearGuideHighlights();const el=document.querySelector(selector);if(el){el.classList.add('guide-highlight');el.scrollIntoView({behavior:'smooth',block:'center',inline:'center'});}}
function clearGuideHighlights(){document.querySelectorAll('.guide-highlight').forEach(el=>el.classList.remove('guide-highlight'));}
function nextGuideStep(){if(currentGuideStep<GUIDE_STEPS.length-1){currentGuideStep++;renderGuideStep();}else{skipGuide();}}
function prevGuideStep(){if(currentGuideStep>0){currentGuideStep--;renderGuideStep();}}
function skipGuide(){setHelpVisible(false);currentGuideStep=0;}
function startGuide(){currentGuideStep=0;renderGuideStep();setHelpVisible(true);}

let rankOpen=false;
function toggleRank(){rankOpen=!rankOpen;document.getElementById('rank-panel').classList.toggle('open',rankOpen);document.getElementById('rank-btn').classList.toggle('open',rankOpen);}

function toggleToday(id){
  const h=data.habits.find(x=>x.id===id);
  if(!h)return;
  const key=dateKey(today),wasDone=h.completions.includes(key),oldRank=getRank(data.xp).rank;
  if(!wasDone){
    h.completions.push(key);
    const streak=getStreak(h),xpGain=10+Math.min(streak*2,20);
    data.xp+=xpGain;
    const nk=id+'_'+streak;
    if(STREAK_QUOTES[streak]&&!data.lastStreakNotified[nk]){data.lastStreakNotified[nk]=true;setTimeout(()=>showNotif('&#9670; '+STREAK_QUOTES[streak]),300);} else showNotif('Quest Complete &mdash; <span style="color:#7dd3fc">+'+xpGain+' EXP</span>');
    const newRank=getRank(data.xp).rank;
    if(newRank!==oldRank)setTimeout(()=>showNotif('&#9888; RANK UP &mdash; Now <span style="color:#a78bfa">'+newRank+'-Rank Hunter</span>'),1200);
  } else {
    h.completions=h.completions.filter(d=>d!==key);
    data.xp=Math.max(0,data.xp-10);
  }
  save();
  render();
  const bar=document.getElementById('xp-bar');
  bar.classList.remove('xp-flash');
  void bar.offsetWidth;
  bar.classList.add('xp-flash');
}

async function validateQuestWithBackend(name){
  setValidationStatus('Validating quest...', true);
  try{
    const response=await fetch(BACKEND_URL+'/validate',{
      method:'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({quest:name})
    });
    if(!response.ok){
      const text=await response.text();
      setValidationStatus('Validation failed.', false);
      return {available:false,message:'Backend validation server returned an error: '+text};
    }
    const payload=await response.json();
    if(!payload.valid){
      setValidationStatus(payload.message || 'Validation rejected.', false);
    } else {
      setValidationStatus('Validation complete.', false);
    }
    return {available:true,valid:payload.valid,normalized:payload.normalized,message:payload.message};
  } catch (error){
    setValidationStatus('Cannot reach backend server.', false);
    return {available:false,message:'Cannot reach backend server.'};
  }
}

function normalizeQuestText(text){return text.trim().replace(/\s+/g,' ');} 
function isMeaningfulQuest(text){const normalized=text.toLowerCase();if(normalized.length<4)return false;if(!/[a-zA-Z]/.test(normalized))return false;const words=normalized.split(' ');const stopwords=new Set(['do','the','a','and','it','to','of','in','for','on','my','me','your','this','that','is','are','be','at','by','with','as','an','or']);return !words.every(w=>stopwords.has(w)||w.length<=2);}
function habitExists(name){return data.habits.some(h=>h.name.toLowerCase()===name.toLowerCase());}

async function addHabit(){
  const inp=document.getElementById('habit-input');
  let name=normalizeQuestText(inp.value);
  if(!name){
    showNotif('Enter a quest description before adding it.');
    return;
  }
  name=name.charAt(0).toUpperCase()+name.slice(1);
  if(!isMeaningfulQuest(name)){
    showNotif('Please add a meaningful quest instead of a short filler phrase.');
    return;
  }
  if(habitExists(name)){
    showNotif('That quest already exists. Try a different one.');
    return;
  }
  if(data.habits.length>=MAX_HABITS){
    showNotif('Maximum quests reached. Remove one quest to add another.');
    return;
  }
  const backendResult=await validateQuestWithBackend(name);
  if(!backendResult.available){
    showNotif(backendResult.message||'Validation service unavailable. Start backend and try again.');
    return;
  }
  if(!backendResult.valid){
    showNotif(backendResult.message||'Quest rejected by validation server.');
    return;
  }
  if(backendResult.normalized){
    name=backendResult.normalized;
  }
  data.habits.push({id:Date.now().toString(),name,completions:[]});
  inp.value='';
  save();
  render();
  showNotif('Quest added successfully.');
}

function deleteHabit(id){data.habits=data.habits.filter(h=>h.id!==id);save();render();}

function render(){
  document.getElementById('today-label').textContent=today.toLocaleDateString(undefined,{weekday:'long',year:'numeric',month:'long',day:'numeric'}).toUpperCase();
  const ri=getRank(data.xp);
  const pct=getPct(data.xp);
  const nr=RANKS[ri.idx+1];
  const emb=document.getElementById('rank-emblem');
  emb.textContent=ri.rank;
  emb.style.background=ri.bg;
  emb.style.color=ri.color;
  emb.style.borderColor=ri.borderColor;
  emb.style.textShadow='0 0 14px '+ri.color;
  ri.rank==='S'?emb.classList.add('rank-glow'):emb.classList.remove('rank-glow');
  document.getElementById('rank-name').innerHTML='<span style="color:'+ri.color+';letter-spacing:.06em">'+ri.label.toUpperCase()+'</span>';
  document.getElementById('xp-next').textContent=nr?data.xp+' / '+nr.minXP+' EXP — '+(nr.minXP-data.xp)+' to '+nr.rank+'-Rank':data.xp+' EXP — MAX RANK';
  const bar=document.getElementById('xp-bar');
  bar.style.width=pct+'%';
  bar.style.background='linear-gradient(90deg,'+ri.borderColor+','+ri.color+')';
  document.getElementById('xp-pct').textContent=pct+'%';
  document.getElementById('quote-box').textContent=ri.quote;
  const total=data.habits.length;
  const doneToday=data.habits.filter(h=>todayDone(h)).length;
  const maxStreak=data.habits.reduce((m,h)=>Math.max(m,getStreak(h)),0);
  document.getElementById('stats-row').innerHTML=[['QUESTS',total,'#c8d8f0'],['TODAY',doneToday+'/'+total,'#38bdf8'],['STREAK',maxStreak+'d','#fbbf24'],['EXP',data.xp,ri.color]].map(([l,v,c])=>'<div class="stat-box"><div class="stat-num" style="color:'+c+'">'+v+'</div><div class="stat-lbl">'+l+'</div></div>').join('');
  const list=document.getElementById('habits-list');
  if(!data.habits.length){
    list.innerHTML='<div class="empty-state">&#9670; NO ACTIVE QUESTS &#9670;</div>';
  } else {
    list.innerHTML=data.habits.map(h=>{
      const streak=getStreak(h);
      const done=todayDone(h);
      const days14=Array.from({length:DAYS},(_,i)=>{const d=new Date(today);d.setDate(d.getDate()-(DAYS-1-i));return{key:dateKey(d),label:d.getDate(),isToday:i===DAYS-1};});
      let sc='s-cold',si='';
      if(streak>=7){sc='s-hot';si='&#9670; ';}
      else if(streak>=3){sc='s-mid';si='&#9670; ';}
      else if(streak>=1){sc='s-low';si='&#9670; ';}
      const xpPer=10+Math.min(streak*2,20);
      return '<div class="habit-card '+(done?'done-card':'')+'"><div class="habit-header"><button class="check-btn '+(done?'done':'')+'" onclick="toggleToday(\''+h.id+'\')">'+( done?'&#10003;':'')+'</button><span class="habit-name '+(done?'done':'')+'">'+h.name+'</span><span class="streak-badge '+sc+'">'+si+streak+'D</span><span class="xp-gain">+'+xpPer+' EXP</span><button class="delete-btn" onclick="deleteHabit(\''+h.id+'\')">&#215;</button></div><div class="dot-label">Last 14 days</div><div class="dots-row">'+days14.map(d=>'<div class="day-dot'+(h.completions.includes(d.key)?' completed':'')+(d.isToday?' today':'')+'">'+d.label+'</div>').join('')+'</div></div>';
    }).join('');
  }
  document.getElementById('rank-table-rows').innerHTML=RANKS.map(r=>{const isCurrent=r.rank===ri.rank;return'<div class="rank-row'+(isCurrent?' current':'')+'"><div class="rank-pill" style="background:'+r.bg+';color:'+r.color+';border-color:'+r.borderColor+'">'+r.rank+'</div><div class="rank-row-name" style="color:'+r.color+'">'+r.label.toUpperCase()+'</div><div class="rank-row-xp">'+r.minXP+'+ EXP</div>'+(isCurrent?'<div class="current-tag">CURRENT</div>':'')+'</div>';}).join('');
}

document.getElementById('habit-input').addEventListener('keydown',e=>{if(e.key==='Enter')addHabit();});
render();
startGuide();
