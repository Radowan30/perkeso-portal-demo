/* =========================================================================
   PORTAL PEKERJAAN PERKESO — ported demo engine
   The bulk of this file is the ORIGINAL demo logic, preserved verbatim from
   portal-pekerjaan-perkeso.html. Only four surgical edits were applied to the
   core (showScreen, homeQuickSearch, the DOMContentLoaded bootstrap, and the
   three chart-init guards) so it runs under React Router. The migration layer
   (router bridge, per-screen init, and the reconstructed handlers that were
   missing from the truncated source) is appended below the banner.
   AI features remain SIMULATED with mock data + setTimeout, as in the original.
   ========================================================================= */

import Chart from 'chart.js/auto';
import {
  COMPANIES, JOBS, CANDIDATES, MASCO_MAP, PATHWAYS, SAMPLE_CV,
  PROFILE_SKILLS, SKILL_BANK, CAT_SKILLS, SAL_BENCH
} from '../data/portalData.js';
if (typeof window !== 'undefined') window.Chart = Chart;

/* ============================================================
   PORTAL PEKERJAAN PERKESO — DEMO LOGIC
   All AI features are SIMULATED with mock data + setTimeout.
   ============================================================ */

/* ---------- MOCK DATA ---------- */

/* ---------- STATE ---------- */
let LANG = 'BM';
let chartsInit = { seeker:false, employer:false, admin:false };
let chatStarted = false;

/* ---------- SCREEN SWITCHING (opacity fade — no instant snap) ---------- */
let currentScreen = 'home';
/* Reusable fade helper: outgoing fades to 0 then display:none; incoming shows then fades to 1 */
function switchPage(fromEl, toEl, onShown) {
  if (!toEl) return;
  const reveal = () => {
    toEl.style.opacity = '0';
    toEl.classList.add('active');          // display:block while still transparent
    if (onShown) onShown();                // populate/measure while invisible
    requestAnimationFrame(() => requestAnimationFrame(() => { toEl.style.opacity = '1'; }));
  };
  if (fromEl && fromEl !== toEl) {
    fromEl.style.opacity = '0';            // fade outgoing over ~200ms
    setTimeout(() => {
      fromEl.classList.remove('active');   // hide only after the fade
      fromEl.style.opacity = '';
      reveal();
    }, 200);
  } else if (fromEl === toEl) {
    if (onShown) onShown();                // same target — just re-run hooks
  } else {
    reveal();
  }
}

/* showScreen() is redefined in the React migration layer (router navigation). */

function showSubTab(area, tab) {
  const toEl = document.getElementById(area+'-'+tab);
  if (!toEl) return;
  const fromEl = document.querySelector('#'+area+' .subpanel.active');
  document.querySelectorAll('#'+area+' .subtab').forEach(t => t.classList.toggle('subtab-active', t.getAttribute('data-sub') === tab));
  switchPage(fromEl, toEl, () => {
    if (area==='seeker' && tab==='match') animateBars();
    if (area==='seeker' && tab==='dashboard') initSeekerCharts();
    if (area==='employer' && tab==='dashboard') initEmployerCharts();
    /* generic dispatch for spec-added subpanels (B2/B3/B4/B5/B7/B9) */
    var __f = window['sub_'+area+'_'+tab];
    if (typeof __f === 'function') __f();
  });
}

/* ---------- MATCH BARS ---------- */
function animateBars() {
  const bars = document.querySelectorAll('.match-fill');
  bars.forEach(b => b.style.width = '0%');
  requestAnimationFrame(() => requestAnimationFrame(() => {
    bars.forEach(b => b.style.width = b.getAttribute('data-score') + '%');
  }));
}

/* ---------- TOAST ---------- */
let toastTimer;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('toast-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('toast-show'), 2400);
}

/* ---------- MODAL ---------- */
function openModal(html) {
  document.getElementById('modalBody').innerHTML = html;
  document.getElementById('modal').classList.add('modal-show');
}
function closeModal() { document.getElementById('modal').classList.remove('modal-show'); }
/* modal backdrop-close is wired in mountChrome() after the modal mounts under React */

/* ---------- LANGUAGE (demo) ---------- */
const LANGS = ['BM','EN','中文','தமிழ்'];
function cycleLang() {
  let i = (LANGS.indexOf(LANG) + 1) % LANGS.length;
  LANG = LANGS[i];
  document.getElementById('langLabel').textContent = LANG;
  toast('Bahasa ditukar · Language: ' + LANG + ' (demo — papar dwibahasa kekal aktif)');
}

/* ---------- HOME ---------- */
function homeChip(v) { document.getElementById('homeSearch').value = v; homeQuickSearch(); }
/* homeQuickSearch() is redefined in the React migration layer. */

function renderTopCompanies() {
  const wrap = document.getElementById('topCompanies');
  if (!wrap) return;
  wrap.innerHTML = COMPANIES.map(c => `
    <div class="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:border-perkeso/30 hover:bg-slate-50 transition cursor-pointer" onclick="openEmployerProfile('${c.name.replace(/'/g,'')}')">
      <div class="w-11 h-11 rounded-lg ${c.color} flex items-center justify-center text-lg font-bold shrink-0">${c.initial}</div>
      <div class="min-w-0 flex-1">
        <p class="font-semibold text-slate-800 text-sm truncate">${c.name}</p>
        <p class="text-xs text-slate-500">${c.sector}</p>
      </div>
      <div class="text-right shrink-0">
        <div class="text-sm font-bold text-gold-dark"><i class="fa-solid fa-star text-gold text-xs"></i> ${c.rating}</div>
      </div>
    </div>`).join('');
}

/* ---------- COUNTDOWN ---------- */
function tickCountdown() {
  const box = document.getElementById('fairCountdown'); if (!box) return;
  let s = +box.querySelector('[data-cd="s"]').textContent;
  let m = +box.querySelector('[data-cd="m"]').textContent;
  s--; if (s < 0) { s = 59; m--; if (m < 0) m = 59; }
  box.querySelector('[data-cd="s"]').textContent = String(s).padStart(2,'0');
  box.querySelector('[data-cd="m"]').textContent = String(m).padStart(2,'0');
}

function escapeHtml(s){ return (s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function cap(s){ return s.replace(/\b\w/g, m => m.toUpperCase()); }
function categoryOf(t){ t=t.toLowerCase(); if(/financ|account|kewangan|akaun/.test(t))return 'finance'; if(/data|analyst|analisis/.test(t))return 'data'; if(/software|developer|engineer|programmer|perisian/.test(t))return 'software'; if(/nurse|jururawat/.test(t))return 'nurse'; if(/market|pemasaran|brand/.test(t))return 'marketing'; return 'default'; }
function mascoFor(title){ const t=title.toLowerCase(); for(const k in MASCO_MAP){ if(k!=='default' && t.includes(k)) return MASCO_MAP[k]; } const c=categoryOf(title); const map={finance:'finance executive',data:'data analyst',software:'software engineer',nurse:'nurse',marketing:'marketing executive'}; return MASCO_MAP[map[c]] || MASCO_MAP['default']; }

/* ---------- CHAT OPEN ---------- */
function openChat(){ showScreen('chat'); }

/* ============================================================
   AI SIM #1 — JOB MATCHING (relevance score)
   ============================================================ */
function scoreJob(job){
  const js = job.skills.map(s=>s.toLowerCase());
  const overlap = js.filter(s => PROFILE_SKILLS.some(p => s.includes(p)||p.includes(s))).length;
  return job.skills && job.skills.length ? Math.round(overlap / job.skills.length * 100) : 0;
}
function skeletonCards(n){
  let h=''; for(let i=0;i<n;i++){ h += '<div class="bg-white rounded-2xl border border-slate-200 p-5"><div class="flex gap-4"><div class="w-12 h-12 rounded-xl shimmer"></div><div class="flex-1 space-y-2"><div class="h-4 w-1/2 rounded shimmer"></div><div class="h-3 w-1/3 rounded shimmer"></div><div class="h-2.5 w-full rounded-full shimmer mt-3"></div><div class="h-12 w-full rounded-lg shimmer"></div></div></div></div>'; }
  return h;
}
function renderJobResults(jobs){
  const wrap = document.getElementById('jobResults'); if(!wrap) return;
  const guest = (typeof isLoggedIn === 'function') && !isLoggedIn();
  // B1a · a guest browsing jobs sees NO personalised match score (no profile to
  // score against) — each card shows an honest "sign in to see your match" seam.
  const banner = document.getElementById('guestMatchBanner');
  if (banner) banner.classList.toggle('hidden', !guest);
  wrap.innerHTML = jobs.map(j=>{
    const sc=j.score, sp=scoreJob(j);
    const tier = sc>=85?'green':sc>=75?'blue':'gold';
    const col = sc>=85?'text-green-600':sc>=75?'text-perkeso':'text-gold-dark';
    const near = j.dist<=10;
    const distLine = near
      ? '<p><i class="fa-solid fa-circle-check text-green-500 mr-1.5"></i>Berdekatan — '+j.dist+'km dari rumah anda</p>'
      : '<p><i class="fa-solid fa-circle-info text-perkeso mr-1.5"></i>'+j.dist+'km dari rumah anda</p>';
    const salaryLine = sc>=80
      ? '<p><i class="fa-solid fa-circle-check text-green-500 mr-1.5"></i>Gaji dalam julat sasaran · Salary within target</p>'
      : '<p><i class="fa-solid fa-triangle-exclamation text-gold-dark mr-1.5"></i>Pertimbangkan tingkatkan kemahiran untuk gaji penuh</p>';
    const head = '<div class="flex items-start gap-4">'
      +'<div class="w-12 h-12 rounded-xl bg-perkeso-light text-perkeso flex items-center justify-center text-xl font-bold shrink-0">'+j.company.charAt(0)+'</div>'
      +'<div class="flex-1 min-w-0">'
      +'<div class="flex items-start justify-between gap-3"><div>'
      +'<h4 class="font-bold text-slate-800 leading-tight cursor-pointer hover:text-perkeso" onclick="jobDetail('+j.id+')">'+j.title+'</h4>'
      +'<p class="text-sm text-slate-500">'+j.company+' · '+j.loc+' · '+j.mode+(j.days!=null?' · <span class="text-slate-400">'+j.days+' hari lalu</span>':'')+'</p></div>';
    if (guest) {
      return '<article class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 hover:border-perkeso/40 transition ai-reveal">'
        + head
        +'<div class="text-right shrink-0"><div class="text-slate-300 text-2xl leading-none"><i class="fa-solid fa-lock"></i></div><div class="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">Padanan?</div></div></div>'
        +'<div class="mt-3 bg-perkeso-light/60 border border-perkeso/20 rounded-lg p-3 text-[13px] text-perkeso flex items-center gap-2"><i class="fa-solid fa-wand-magic-sparkles"></i><span>Log masuk untuk lihat <span class="font-semibold">skor padanan AI</span> anda &amp; sebab ia sesuai.</span></div>'
        +'<div class="mt-3 flex items-center justify-between">'
        +'<span class="text-sm font-semibold text-slate-700"><i class="fa-solid fa-money-bill-wave text-slate-400 mr-1.5"></i>RM '+j.salaryLo.toLocaleString()+' – '+j.salaryHi.toLocaleString()+'</span>'
        +'<button onclick="guestSeeMatch()" class="bg-perkeso hover:bg-perkeso-dark text-white text-sm font-bold rounded-lg px-4 py-2 shadow-sm transition"><i class="fa-solid fa-id-card mr-1.5"></i>Log masuk untuk lihat padanan</button>'
        +'</div></div></div></article>';
    }
    return '<article class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 hover:border-perkeso/40 transition ai-reveal">'
      + head
      +'<div class="text-right shrink-0"><div class="text-2xl font-extrabold '+col+' leading-none">'+sc+'%</div><div class="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">Match</div></div></div>'
      +'<div class="mt-3 h-2.5 rounded-full bg-slate-100 overflow-hidden"><div class="match-fill h-full bar-'+tier+' rounded-full" data-score="'+sc+'"></div></div>'
      +'<div class="mt-3 bg-slate-50 rounded-lg p-3 text-[13px] text-slate-600 space-y-1">'
      +'<p><i class="fa-solid fa-circle-check text-green-500 mr-1.5"></i>Kemahiran sepadan '+sp+'% · Skills align '+sp+'%</p>'
      +salaryLine+distLine+'</div>'
      +'<div class="mt-3 flex items-center justify-between">'
      +'<span class="text-sm font-semibold text-slate-700"><i class="fa-solid fa-money-bill-wave text-slate-400 mr-1.5"></i>RM '+j.salaryLo.toLocaleString()+' – '+j.salaryHi.toLocaleString()+'</span>'
      +'<button onclick="applyJob(\''+j.title.replace(/'/g,"")+'\',\''+j.company.replace(/'/g,"")+'\')" class="bg-perkeso hover:bg-perkeso-dark text-white text-sm font-bold rounded-lg px-5 py-2 shadow-sm transition">Mohon</button>'
      +'</div></div></div></article>';
  }).join('');
  animateBars();
}
/* B1a · sign in from a guest job card, then re-run the match so scores appear. */
function guestSeeMatch(){ requireAuth(function(){ if(typeof runJobMatch==='function') runJobMatch(); }); }
function runJobMatch(){
  showScreen('seeker'); showSubTab('seeker','match');
  __whenReady('jobResults', function(){                // wait for match DOM (showScreen is async React nav)
  const status=document.getElementById('matchStatus'), results=document.getElementById('jobResults');
  if(!results) return;                                 // guard: match DOM must be mounted first
  if(status) status.classList.remove('hidden');
  results.innerHTML = skeletonCards(3);
  setTimeout(()=>{
    if(status) status.classList.add('hidden');
    import('../api/aiClient.js').then(function(api){
      const gv=function(id){var e=document.getElementById(id);return e?e.value:'';};
      return api.postJson('/api/ai/match/jobs', {
        skills: (window._cvpData && window._cvpData.skills ? window._cvpData.skills.map(s=>s.t) : ['Python','SQL','Excel']),
        years: 2, salary_expectation: 5000, profile_text: gv('searchInput')
      });
    }).then(function(res){
      const list = (res.results||[]).map(function(r){
        return { id:r.id, title:r.title, company:r.company, loc:'KL', mode:r.mode||'Hibrid',
                 salaryLo:r.salaryLo||0, salaryHi:r.salaryHi||0, score:r.score, masco:r.masco||'',
                 skills:r.skills||[], dist:r.distance_km||0, days:2,
                 _matched:r.matched, _missing:r.missing, _feat:r.features };  // facts for lazy why-it-fits
      });
      window._aiMatches = list;                 // stash for jobDetail's lazy why-it-fits
      renderJobResults(list.length?list:JOBS.slice(0,6));
      var __rc=document.getElementById('resultCount'); if(__rc) __rc.textContent = list.length + ' padanan AI ditemui';
      toast('Enjin Padanan (BGE-M3 + LambdaMART) menemui '+list.length+' jawatan');
    }).catch(function(){
      // OFFLINE FALLBACK: the existing client-side filter/sort keeps the demo alive.
      const gv=function(id){ const e=document.getElementById(id); return e?e.value:''; };
      const q=(gv('searchInput')||'').trim().toLowerCase();
      const loc=gv('filterLoc'), mode=gv('filterMode');
      const salary=+gv('filterSalary')||0, cat=gv('filterCat'), fresh=+gv('filterFresh')||0;
      const masco=gv('filterMasco'), sortBy=gv('sortBy')||'match';
      const nearEl=document.getElementById('filterNear'); const near=nearEl?nearEl.checked:false;
      const rad=near?(+gv('filterRadius')||10):9999;
      let list=JOBS.filter(j=>{
        const hay=(j.title+' '+j.company+' '+j.skills.join(' ')).toLowerCase();
        const okQ=!q || q.split(' ').some(t=>t && hay.includes(t));
        const okLoc=!loc || j.loc.includes(loc) || (loc==='Selangor' && /Selangor|Shah Alam|Sepang|Petaling/.test(j.loc));
        const okMode=!mode || j.mode===mode || (mode==='Jarak Jauh' && j.mode==='Hibrid');
        const okSalary=!salary || j.salaryHi>=salary;
        const okCat=!cat || categoryOf(j.title)===cat;
        const okFresh=!fresh || j.days==null || j.days<=fresh;
        const okMasco=!masco || j.masco===masco;
        const okNear=!near || j.dist<=rad;
        return okQ&&okLoc&&okMode&&okSalary&&okCat&&okFresh&&okMasco&&okNear;
      });
      if(list.length===0) list=JOBS.slice();
      if(sortBy==='new') list.sort((a,b)=>(a.days||99)-(b.days||99));
      else if(sortBy==='near') list.sort((a,b)=>a.dist-b.dist);
      else if(sortBy==='salary') list.sort((a,b)=>b.salaryHi-a.salaryHi);
      else list.sort((a,b)=>b.score-a.score);
      renderJobResults(list.slice(0,6));
      var __rc2=document.getElementById('resultCount'); if(__rc2) __rc2.textContent=list.length+' padanan ditemui';
      toast('Enjin Padanan AI menemui '+list.length+' jawatan sepadan');
    });
  },1400);
  });
}
function applyJob(title, co){
  if(!isLoggedIn()){ requireAuth(function(){ applyJob(title, co); }); return; }
  openModal('<div class="p-6"><div class="flex items-center gap-3 mb-3"><div class="w-12 h-12 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-xl"><i class="fa-solid fa-check"></i></div><div><h3 class="font-bold text-slate-800">Permohonan Dihantar!</h3><p class="text-sm text-slate-500">'+title+' · '+co+'</p></div></div><div class="bg-slate-50 rounded-xl p-3 text-sm text-slate-600 mb-4"><p class="mb-3 font-semibold text-slate-700">Status: <span class="text-perkeso">Dihantar</span></p>'+statusTimeline(STAGES_APPLICATION,0)+'</div><p class="text-xs text-slate-400 mb-4"><i class="fa-solid fa-bell mr-1"></i>Anda akan menerima notifikasi masa nyata apabila status berubah.</p><button onclick="closeModal()" class="w-full bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-lg py-2.5 transition">Selesai</button></div>');
}
/* Minimal SAFE markdown for chat bubbles: escape HTML first, then **bold**, - bullets, paragraphs. */
function fmtChat(md){
  var esc=(md||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  esc=esc.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
  var out='', inList=false;
  esc.split(/\n/).forEach(function(ln){
    var t=ln.trim();
    if(/^[-•*]\s+/.test(t)){ if(!inList){ out+='<ul class="list-disc pl-5 my-1 space-y-0.5">'; inList=true; } out+='<li>'+t.replace(/^[-•*]\s+/,'')+'</li>'; }
    else { if(inList){ out+='</ul>'; inList=false; } if(t) out+='<p class="mb-1.5">'+t+'</p>'; }
  });
  if(inList) out+='</ul>';
  return out||esc;
}
function loadWhy(elId, m){                          // lazy 'why-it-fits' (fetched on open)
  var el=document.getElementById(elId); if(!el||!m) return;
  el.innerHTML='<i class="fa-solid fa-circle-notch spin mr-2 text-perkeso"></i>Menjana sebab padanan…';
  import('../api/aiClient.js').then(function(api){
    return api.postJson('/api/ai/match/why', { title:m.title||m._title, matched:m._matched||[],
      missing:m._missing||[], distance_km:m.dist||0, features:m._feat||{} });
  }).then(function(r){ el.textContent=r.whyItFits||''; })
    .catch(function(){ el.textContent='Sepadan dengan kemahiran & lokasi anda.'; });
}

function jobDetail(id){
  // AI-matched job? Use the SERVER result (avoids the static-JOBS id collision).
  var m=(window._aiMatches||[]).find(function(x){ return x.id===id; });
  if(m){
    var f=m._feat||{}, pct=function(v){ return Math.round((v||0)*100); };
    const bar=function(l,v){ var bc=v>=85?'bar-green':v>=60?'bar-blue':'bar-gold'; return '<div class="mb-2"><div class="flex justify-between text-xs mb-1"><span class="text-slate-600">'+l+'</span><span class="font-bold text-slate-700">'+v+'%</span></div><div class="h-2 rounded-full bg-slate-100 overflow-hidden"><div class="h-full '+bc+' rounded-full" style="width:'+v+'%"></div></div></div>'; };  // const: block-scoped so it can't collide with the static path's `const bar` below
    var chip=function(a,cls,ic){ return (a||[]).map(function(s){ return '<span class="'+cls+' rounded-md px-2.5 py-1 text-xs font-medium">'+(ic?'<i class="fa-solid '+ic+' mr-1"></i>':'')+s+'</span>'; }).join(''); };
    openModal('<div class="p-6"><button onclick="closeModal()" class="float-right text-slate-400 hover:text-slate-700"><i class="fa-solid fa-xmark text-lg"></i></button>'
      +'<h3 class="font-bold text-xl text-slate-800">'+m.title+'</h3><p class="text-sm text-slate-500 mb-3">'+(m.company||'')+' · '+(m.loc||'KL')+'</p>'
      +'<div class="flex items-center gap-2 mb-4"><span class="bg-perkeso-light text-perkeso text-sm font-bold rounded-full px-3 py-1">'+m.score+'% Padanan AI</span>'+(m.masco?'<span class="bg-slate-100 text-slate-500 text-xs font-mono rounded-full px-3 py-1">MASCO '+m.masco+'</span>':'')+'</div>'
      +'<p class="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-2">Kenapa ia sesuai · Why it fits</p>'
      +'<p id="whyBox" class="text-sm text-slate-600 bg-slate-50 rounded-lg p-3"><i class="fa-solid fa-circle-notch spin mr-2 text-perkeso"></i>Menjana sebab padanan…</p>'
      +'<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4"><div><p class="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-1.5">Ciri dikira</p>'
        +bar('Pertindihan kemahiran',pct(f.skill_overlap))+bar('Kesesuaian pengalaman',pct(f.exp_fit))+bar('Kesesuaian gaji',pct(f.salary_fit))+bar('Jarak',pct(f.dist_fit))+'</div>'
      +'<div><p class="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-1.5">Kemahiran</p><div class="flex flex-wrap gap-1.5">'
        +chip(m._matched,'bg-green-100 text-green-700','fa-check')+chip(m._missing,'bg-slate-100 text-slate-500 border border-dashed border-slate-300','')+'</div></div></div>'
      +'<button onclick="closeModal();applyJob(\''+(m.title||'').replace(/\x27/g,"")+'\',\''+(m.company||'').replace(/\x27/g,"")+'\')" class="mt-5 w-full bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-lg py-2.5 transition">Mohon Sekarang</button></div>');
    loadWhy('whyBox', m);
    return;                                          // ← don't fall through to the static path
  }
  const j=JOBS.find(x=>x.id===id); if(!j) return;
  const guest=(typeof isLoggedIn==='function') && !isLoggedIn();
  const skillChips=j.skills.map(s=>'<span class="bg-slate-100 text-slate-600 rounded-md px-2.5 py-1 text-xs">'+s+'</span>').join('');
  const head='<div class="p-6"><button onclick="closeModal()" class="float-right text-slate-400 hover:text-slate-700"><i class="fa-solid fa-xmark text-lg"></i></button>'
    +'<h3 class="font-bold text-xl text-slate-800">'+j.title+'</h3><p class="text-sm text-slate-500 mb-3">'+j.company+' · '+j.loc+' · '+j.mode+(j.days!=null?' · '+j.days+' hari lalu':'')+'</p>';
  // B1a · guest sees the job but no personalised match / why-it-fits
  if(guest){
    openModal(head
      +'<div class="flex items-center gap-2 mb-4"><span class="bg-slate-100 text-slate-400 text-xs font-semibold rounded-full px-3 py-1"><i class="fa-solid fa-lock mr-1"></i>Padanan?</span><span class="bg-perkeso-light text-perkeso text-xs font-mono rounded-full px-3 py-1">MASCO '+j.masco+'</span></div>'
      +'<p class="text-sm font-semibold text-slate-700 mb-1">Kemahiran diperlukan</p><div class="flex flex-wrap gap-1.5 mb-4">'+skillChips+'</div>'
      +'<div class="bg-perkeso-light border border-perkeso/20 rounded-lg p-3 text-sm text-perkeso mb-4"><i class="fa-solid fa-wand-magic-sparkles mr-1"></i>Log masuk untuk lihat <span class="font-semibold">skor padanan AI</span> anda &amp; sebab ia sesuai.</div>'
      +'<div class="flex items-center gap-3"><span class="text-sm font-semibold text-slate-700 flex-1">RM '+j.salaryLo.toLocaleString()+' – '+j.salaryHi.toLocaleString()+'</span>'
      +'<button onclick="closeModal();guestSeeMatch()" class="bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-lg px-5 py-2.5 transition"><i class="fa-solid fa-id-card mr-1.5"></i>Log masuk</button></div></div>');
    return;
  }
  // A6 · why-it-fits card — grounded paragraph + matched/missing/transferable chips + feature bars
  const sp=scoreJob(j);
  const matched=j.skills.filter(s=>PROFILE_SKILLS.some(p=>s.toLowerCase().includes(p)||p.includes(s.toLowerCase())));
  const missing=j.skills.filter(s=>matched.indexOf(s)<0);
  const transferable=['Komunikasi','Penyelesaian Masalah'];
  const expFit=Math.min(100,60+Math.round(j.score/3));
  const salFit=j.score>=80?95:j.score>=70?80:65;
  const distFit=Math.max(25,Math.round(100-j.dist*2.2));
  const bar=(lbl,val)=>'<div class="mb-2"><div class="flex justify-between text-xs mb-1"><span class="text-slate-600">'+lbl+'</span><span class="font-bold text-slate-700">'+val+'%</span></div><div class="h-2 rounded-full bg-slate-100 overflow-hidden"><div class="h-full bar-blue rounded-full" style="width:'+val+'%"></div></div></div>';
  const chips=(list,cls,ic)=>list.map(s=>'<span class="'+cls+' rounded-md px-2.5 py-1 text-xs font-medium">'+(ic?'<i class="fa-solid '+ic+' text-[9px] mr-1"></i>':'')+s+'</span>').join('');
  const tier=j.score>=85?'bg-green-100 text-green-700':j.score>=75?'bg-perkeso-light text-perkeso':'bg-gold-light text-gold-dark';
  const why=aiCard('Peranan ini sesuai untuk anda: anda memenuhi <span class="font-semibold">'+matched.length+' daripada '+j.skills.length+'</span> kemahiran diperlukan, jarak lebih kurang <span class="font-semibold">'+j.dist+'km</span>, dan gaji berada dalam julat yang munasabah.'+(missing.length?' Jurang utama: <span class="font-semibold">'+missing[0]+'</span>.':''),
    { evidence:['Kemahiran '+matched.length+'/'+j.skills.length, j.dist+'km', 'Gaji '+(salFit>=80?'dalam julat':'sederhana')] });
  openModal(head
    +'<div class="flex items-center gap-2 mb-4"><span class="'+tier+' text-sm font-bold rounded-full px-3 py-1">'+j.score+'% Padanan AI</span><span class="bg-perkeso-light text-perkeso text-xs font-mono rounded-full px-3 py-1">MASCO '+j.masco+'</span></div>'
    +'<p class="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-2">Kenapa ia sesuai · Why it fits</p>'
    +why
    +'<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">'
    +'<div><p class="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-1.5">Ciri dikira</p>'+bar('Pertindihan kemahiran',sp)+bar('Kesesuaian pengalaman',expFit)+bar('Kesesuaian gaji',salFit)+bar('Jarak',distFit)+'</div>'
    +'<div><p class="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-1.5">Kemahiran</p><div class="flex flex-wrap gap-1.5">'
      +chips(matched,'bg-green-100 text-green-700','fa-check')+chips(missing,'bg-slate-100 text-slate-500 border border-dashed border-slate-300','')+chips(transferable,'bg-perkeso-light text-perkeso','fa-arrows-rotate')
      +'</div><div class="flex gap-3 mt-2 text-[10px] text-slate-400"><span><span class="inline-block w-2 h-2 rounded-sm bg-green-500 mr-1"></span>sepadan</span><span><span class="inline-block w-2 h-2 rounded-sm bg-slate-300 mr-1"></span>jurang</span><span><span class="inline-block w-2 h-2 rounded-sm bg-perkeso mr-1"></span>boleh pindah</span></div></div>'
    +'</div>'
    +'<button onclick="closeModal();applyJob(\''+j.title.replace(/'/g,"")+'\',\''+j.company.replace(/'/g,"")+'\')" class="mt-5 w-full bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-lg py-2.5 transition">Mohon Sekarang</button></div>');
}

/* ============================================================
   AI SIM #2 — CV PARSING & SKILL EXTRACTION
   ============================================================ */
function useSampleCV(){ document.getElementById('cvText').value=SAMPLE_CV; toast('Sampel resume dimuatkan'); }
function parseCV(){
  if(!isLoggedIn()){ requireAuth(parseCV); return; }
  const text=document.getElementById('cvText').value.trim();
  const out=document.getElementById('cvOutput');
  if(!text){ toast('Sila tampal teks resume atau guna sampel'); return; }
  out.innerHTML='<div class="text-center"><i class="fa-solid fa-file-circle-check text-perkeso text-3xl"></i><p class="text-sm text-slate-600 mt-3 font-medium">AI membaca dokumen…</p><div class="mt-4 space-y-2"><div class="h-3 rounded shimmer"></div><div class="h-3 w-2/3 rounded shimmer mx-auto"></div><div class="h-3 w-5/6 rounded shimmer"></div></div><p class="text-xs text-slate-400 mt-3">Docling → spaCy → pengekstrakan berstruktur</p></div>';
  setTimeout(()=>{
    const tl=text.toLowerCase();
    const skills=SKILL_BANK.filter(s=>tl.includes(s.toLowerCase()));
    const ym=text.match(/(\d+)\s*(tahun|year)/i);
    const years=ym?ym[1]:'2';
    let edu='Tidak dikesan';
    const eduMatch=text.match(/(Ijazah|Diploma|Sarjana|Bachelor|Master|Degree)[^\n]*/i);
    if(eduMatch) edu=eduMatch[0].trim().slice(0,60);
    const nameMatch=text.split('\n').map(l=>l.trim()).filter(Boolean)[0]||'Calon';
    out.innerHTML='<div class="ai-reveal text-left w-full"><div class="flex items-center gap-2 text-green-600 mb-4"><i class="fa-solid fa-circle-check"></i><span class="font-semibold text-sm">Ekstraksi AI selesai</span></div>'
      +'<div class="space-y-4">'
      +'<div><p class="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-1">Nama Dikesan</p><p class="font-semibold text-slate-800">'+escapeHtml(nameMatch)+'</p></div>'
      +'<div class="grid grid-cols-2 gap-3"><div class="bg-slate-50 rounded-lg p-3"><p class="text-[11px] font-bold uppercase text-slate-400">Pengalaman</p><p class="font-bold text-slate-800">'+years+' tahun</p></div><div class="bg-slate-50 rounded-lg p-3"><p class="text-[11px] font-bold uppercase text-slate-400">Kemahiran</p><p class="font-bold text-slate-800">'+skills.length+' dikesan</p></div></div>'
      +'<div><p class="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-1">Pendidikan</p><p class="text-sm text-slate-700">'+escapeHtml(edu)+'</p></div>'
      +'<div><p class="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-1.5">Kemahiran Diekstrak</p><div class="flex flex-wrap gap-1.5">'+(skills.length?skills.map(s=>'<span class="bg-perkeso-light text-perkeso font-medium rounded-md px-2.5 py-1 text-xs">'+s+'</span>').join(''):'<span class="text-sm text-slate-400">Tiada kemahiran dikenali dikesan</span>')+'</div></div>'
      +'<div class="bg-green-50 border border-green-200 rounded-xl p-3 text-sm text-slate-700"><i class="fa-solid fa-lightbulb text-green-600 mr-1"></i><span class="font-semibold">Wawasan kebolehgajian AI:</span> Profil ini sesuai untuk peranan <span class="font-semibold">Data &amp; Analitik</span>. Tambah <span class="font-semibold">Cloud</span> untuk buka 3 padanan tambahan.</div>'
      +'<button onclick="applyCVtoProfile()" class="w-full bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-lg py-2.5 transition"><i class="fa-solid fa-user-check mr-1.5"></i>Guna untuk Profil &amp; Padan Kerja</button>'
      +'</div></div>';
    window._cvSkills=skills;
    toast('AI mengekstrak '+skills.length+' kemahiran dari resume');
  },1700);
}
function applyCVtoProfile(){
  const skills=(window._cvSkills||['Python','SQL','Data Visualization']).slice(0,5);
  const ps=document.getElementById('profileSkills');
  if(ps) ps.innerHTML=skills.map(s=>'<span class="bg-perkeso-light text-perkeso font-medium rounded-md px-2.5 py-1 text-xs">'+s+'</span>').join('');
  const pct=document.getElementById('profilePct'), bar=document.getElementById('profileBar');
  if(pct) pct.textContent='96%'; if(bar) bar.style.width='96%';
  toast('Profil dikemas kini · Profile completeness 96%');
  showSubTab('seeker','match'); runJobMatch();
}

/* ============================================================
   AI SIM #3 — JOB DESCRIPTION WRITER (Employer)
   ============================================================ */
function skillsFor(title,kw){
  const c=categoryOf(title); const base=CAT_SKILLS[c]||CAT_SKILLS.default;
  const extra=(kw||'').split(',').map(s=>s.trim()).filter(s=>s && s.length<22 && !/^\d+$/.test(s)).map(cap);
  return [...new Set([...extra, ...base])].slice(0,7);
}
function salaryBenchmark(title, offered){
  const c=categoryOf(title); const b=SAL_BENCH[c]||SAL_BENCH.default;
  const lo=parseInt((offered||'').replace(/[^\d]/g,'').slice(0,4))||0;
  const below = lo>0 && lo < b.midLow;
  return { levels:b.levels, below, verdict: below
    ? 'Gaji ditawarkan (RM '+lo.toLocaleString()+') mungkin <span class="font-semibold">di bawah penanda aras pasaran</span> untuk peranan ini. Pertimbangkan RM '+b.midLow.toLocaleString()+'+ untuk menarik calon berkualiti.'
    : 'Gaji ditawarkan adalah <span class="font-semibold text-green-700">kompetitif</span> berbanding penanda aras pasaran untuk peranan ini.' };
}
function writeJD(){
  if(!isLoggedIn()){ requireAuth(writeJD); return; }
  const title=(document.getElementById('jdTitle').value||'Jawatan').trim();
  const kw=document.getElementById('jdKeywords').value;
  const type=document.getElementById('jdType').value;
  const loc=document.getElementById('jdLoc').value;
  const salary=document.getElementById('jdSalary').value;
  const out=document.getElementById('jdOutput');
  out.innerHTML='<div class="text-center"><i class="fa-solid fa-pen-nib text-perkeso text-3xl"></i><p class="text-sm text-slate-600 mt-3 font-medium">AI sedang menulis JD &amp; memetakan MASCO…</p><div class="mt-4 space-y-2 text-left"><div class="h-3 rounded shimmer"></div><div class="h-3 w-5/6 rounded shimmer"></div><div class="h-3 w-2/3 rounded shimmer"></div><div class="h-3 w-3/4 rounded shimmer"></div></div><p class="text-xs text-slate-400 mt-3">SEA-LION v4 · grounded · RAGAS checked</p></div>';
  setTimeout(()=>{
    const skills=skillsFor(title,kw);
    const masco=mascoFor(title);
    const bench=salaryBenchmark(title,salary);
    const s0=skills[0]||'kepakaran berkaitan', s1=skills[1]||'kemahiran teras';
    const resp=['Mengurus dan melaksanakan fungsi '+title.toLowerCase()+' harian dengan cekap dan tepat',
      'Menggunakan '+s0+' dan '+s1+' untuk memacu hasil berkualiti tinggi',
      'Bekerjasama dengan pasukan merentas fungsi bagi mencapai sasaran organisasi',
      'Menyediakan laporan berkala dan cadangan penambahbaikan kepada pengurusan',
      'Memastikan pematuhan kepada piawaian dan prosedur dalaman'];
    const req=['Ijazah/Diploma dalam bidang berkaitan',(kw.match(/\d+/)?(kw.match(/\d+/)[0]+'+ tahun'):'2+ tahun')+' pengalaman relevan',
      'Mahir dalam '+skills.slice(0,3).join(', '),'Kemahiran komunikasi &amp; penyelesaian masalah yang baik','Mampu bekerja di '+loc+' ('+type+')'];
    // The drafted narrative is put into an EDITABLE textarea so the employer can revise it
    // in place before publishing; publishJob() sends whatever is in #jdDraft as the description.
    const jdText='TENTANG PERANAN\n'+'Kami mencari '+title+' yang berdedikasi untuk menyertai pasukan kami di '+loc+'. Calon berjaya akan mahir dalam '+skills.slice(0,2).join(' & ')+' serta menyumbang kepada kejayaan organisasi.\n\n'+'TANGGUNGJAWAB UTAMA\n'+resp.map(function(r){return '- '+r;}).join('\n')+'\n\n'+'KEPERLUAN\n'+req.map(function(r){return '- '+r;}).join('\n');
    const jdTextClean=jdText.replace(/&amp;/g,'&');
    out.innerHTML='<div class="ai-reveal"><div class="flex items-center justify-between mb-2"><span class="inline-flex items-center gap-2 text-xs font-bold text-perkeso bg-perkeso-light rounded-full px-3 py-1"><i class="fa-solid fa-wand-magic-sparkles"></i> Dijana AI</span><button onclick="jdCopyDraft()" class="text-xs font-semibold text-slate-500 hover:text-perkeso"><i class="fa-solid fa-copy mr-1"></i>Salin</button></div>'
      +'<h3 class="font-bold text-lg text-slate-800">'+escapeHtml(title)+'</h3><p class="text-sm text-slate-500 mb-2">'+type+' · '+loc+'</p>'
      +'<p class="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-1"><i class="fa-solid fa-pen text-perkeso mr-1"></i>Deskripsi Jawatan <span class="text-perkeso normal-case font-semibold">(boleh disunting)</span></p>'
      +'<textarea id="jdDraft" rows="13" class="w-full border border-slate-200 rounded-xl p-3 text-sm text-slate-700 leading-relaxed outline-none focus:border-perkeso resize-y mb-3">'+escapeHtml(jdTextClean)+'</textarea>'
      +'<div class="bg-slate-50 rounded-xl p-3 mb-3"><p class="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-1.5"><i class="fa-solid fa-sitemap text-perkeso mr-1"></i>Pemetaan MASCO (auto)</p><div class="flex flex-wrap gap-1.5">'+masco.map(m=>'<span class="bg-perkeso-light text-perkeso rounded-md px-2.5 py-1 text-xs font-medium"><span class="font-mono">'+m.code+'</span> · '+m.label+'</span>').join('')+'</div></div>'
      +'<div class="mb-3"><p class="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-1.5">Kemahiran Disyorkan AI</p><div class="flex flex-wrap gap-1.5">'+skills.map(s=>'<span class="bg-gold-light text-gold-dark rounded-md px-2.5 py-1 text-xs font-medium">'+s+'</span>').join('')+'</div></div>'
      +'<div class="bg-white border border-slate-200 rounded-xl p-3 mb-3"><p class="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-2"><i class="fa-solid fa-scale-balanced text-perkeso mr-1"></i>Penanda Aras Gaji AI</p><div class="grid grid-cols-3 gap-2 text-center mb-2">'+bench.levels.map(l=>'<div class="bg-slate-50 rounded-lg py-1.5"><p class="text-[10px] text-slate-400 font-semibold">'+l[0]+'</p><p class="text-xs font-bold text-slate-700">'+l[1]+'</p></div>').join('')+'</div><p class="text-xs '+(bench.below?'text-gold-dark':'text-green-700')+'"><i class="fa-solid '+(bench.below?'fa-triangle-exclamation':'fa-circle-check')+' mr-1"></i>'+bench.verdict+'</p></div>'
      +'<button onclick="publishJob()" class="w-full bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-lg py-2.5 transition"><i class="fa-solid fa-paper-plane mr-1.5"></i>Terbitkan Iklan</button></div>';
    toast('AI menjana JD penuh + '+masco.length+' kod MASCO · sunting kemudian terbit');
  },1700);
}
/* Copy the (possibly edited) drafted JD to the clipboard. */
function jdCopyDraft(){
  const t=document.getElementById('jdDraft');
  if(t && navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(t.value).then(function(){toast('JD disalin ke papan keratan');},function(){toast('Tidak dapat menyalin');});
  } else { toast('JD disalin ke papan keratan · Demo'); }
}
/* 8.9c · publish the drafted (and possibly EDITED) vacancy to the matching engine (indexed immediately) */
function publishJob(){
  const title=(document.getElementById('jdTitle').value||'').trim();
  const kw=(document.getElementById('jdKeywords').value||'');
  const draft=document.getElementById('jdDraft');
  const desc=(draft && draft.value.trim()) ? draft.value.trim() : kw;   // the employer's edited JD text
  const sal=(document.getElementById('jdSalary').value||'').split('-').map(function(x){return parseInt(x.replace(/[^\d]/g,''))||0;});
  import('../api/aiClient.js').then(function(api){
    return api.postJson('/api/ai/jobs', {
      title: title, description: desc, company: 'Grab Malaysia Sdn Bhd',
      skills: skillsFor(title, kw), salary_lo: sal[0]||0, salary_hi: sal[1]||sal[0]||0,
      masco: (mascoFor(title)[0]||{}).code || ''
    });
  }).then(function(){ toast('Iklan diterbitkan & diindeks — kini boleh dipadan dengan pencari kerja'); })
    .catch(function(){ toast('Iklan jawatan diterbitkan (luar talian)'); });
}

/* ============================================================
   AI SIM #4 — CAREER PATHWAY RECOMMENDER
   ============================================================ */
function pathChip(v){ document.getElementById('pathwayInput').value='Saya nak jadi '+v; recommendPathway(); }
function recommendPathway(){
  if(!isLoggedIn()){ requireAuth(recommendPathway); return; }
  const q=(document.getElementById('pathwayInput').value||'').toLowerCase();
  const out=document.getElementById('pathwayOutput');
  out.innerHTML='<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center"><i class="fa-solid fa-route text-perkeso text-3xl"></i><p class="text-sm text-slate-600 mt-3 font-medium">AI merangka laluan kerjaya anda…</p><div class="mt-4 max-w-md mx-auto space-y-2"><div class="h-3 rounded shimmer"></div><div class="h-3 w-2/3 rounded shimmer mx-auto"></div></div></div>';
  setTimeout(()=>{
    let key='default';
    if(/akaun|account|kewangan|financ/.test(q))key='akaun';
    else if(/software|developer|programmer|perisian|engineer/.test(q))key='software';
    else if(/data scien|saintis data|data analyst|analisis data|data/.test(q))key='data';
    else if(/jururawat|nurse/.test(q))key='jururawat';
    const p=PATHWAYS[key];
    const stepCols=['bg-perkeso-light text-perkeso','bg-perkeso text-white','bg-gold text-perkeso-darker'];
    out.innerHTML='<div class="ai-reveal bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">'
      +'<div class="bg-gradient-to-r from-perkeso to-perkeso-dark text-white px-6 py-4"><p class="text-xs text-blue-200 uppercase tracking-wide font-semibold">Laluan Kerjaya Disyorkan AI</p><h3 class="text-xl font-bold">Menjadi '+p.goal+'</h3></div>'
      +'<div class="p-6"><div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">'+p.stages.map((s,i)=>'<div class="border border-slate-200 rounded-xl p-4 relative"><div class="w-8 h-8 rounded-full '+stepCols[i]+' flex items-center justify-center text-sm font-bold mb-2">'+(i+1)+'</div><p class="text-[11px] text-slate-400 font-semibold uppercase">'+s.lvl+'</p><p class="font-bold text-slate-800 text-sm">'+s.role+'</p><p class="text-xs text-perkeso font-semibold mt-1">'+s.sal+'</p></div>').join('')+'</div>'
      +'<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">'
      +'<div><p class="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-1.5">Kemahiran Diperlukan</p><div class="flex flex-wrap gap-1.5">'+p.skills.map(s=>'<span class="bg-perkeso-light text-perkeso font-medium rounded-md px-2.5 py-1 text-xs">'+s+'</span>').join('')+'</div></div>'
      +'<div class="grid grid-cols-2 gap-2.5"><div class="bg-gold-light border border-gold/30 rounded-lg px-3 py-2"><p class="text-[10px] font-semibold uppercase text-gold-dark">Permintaan</p><p class="text-sm font-bold text-slate-800 flex items-center gap-1"><i class="fa-solid fa-arrow-trend-up text-green-600"></i> '+p.demand+'</p></div><div class="bg-green-50 border border-green-200 rounded-lg px-3 py-2"><p class="text-[10px] font-semibold uppercase text-green-700">Jawatan Aktif</p><p class="text-sm font-bold text-slate-800">'+p.vac.toLocaleString()+'</p></div></div></div>'
      +'<div class="mt-4"><p class="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-1.5">Pelan Latihan Disyorkan (Subsidi SIP)</p><div class="space-y-1.5">'+p.train.map(t=>'<p class="flex items-center gap-2 text-sm text-slate-700"><i class="fa-solid fa-graduation-cap text-perkeso"></i> '+t+'</p>').join('')+'</div></div>'
      +'<button onclick="openChat()" class="mt-5 w-full bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-lg py-2.5 transition flex items-center justify-center gap-2"><i class="fa-solid fa-robot"></i> Bincang pelan ini dengan BotCounsellor</button>'
      +'</div></div>';
    toast('AI menjana laluan kerjaya untuk: '+p.goal);
  },1500);
}

/* ============================================================
   AI SIM #5 — BOTCOUNSELLOR CHATBOT
   ============================================================ */
function scrollChat(){ const b=document.getElementById('chatBody'); if(b) b.scrollTop=b.scrollHeight; }
function quickAsk(q){ document.getElementById('chatInput').value=q; sendChat(); }
function userBubble(t){ return '<div class="flex justify-end ai-reveal"><div class="max-w-[80%] bg-perkeso text-white rounded-2xl rounded-br-md px-4 py-2.5 shadow-sm">'+escapeHtml(t)+'</div></div>'; }
function typingBubble(){ return '<div id="typingRow" class="flex gap-2.5"><div class="w-8 h-8 rounded-full bg-perkeso text-white flex items-center justify-center text-sm shrink-0 mt-1"><i class="fa-solid fa-robot"></i></div><div class="bg-white rounded-2xl rounded-bl-md border border-slate-200 shadow-sm px-4 py-3"><div class="typing"><span></span><span></span><span></span></div></div></div>'; }
function botBubble(html){ return '<div class="flex gap-2.5 ai-reveal"><div class="w-8 h-8 rounded-full bg-perkeso text-white flex items-center justify-center text-sm shrink-0 mt-1"><i class="fa-solid fa-robot"></i></div><div class="max-w-[88%] bg-white rounded-2xl rounded-bl-md border border-slate-200 shadow-sm px-4 py-3 text-sm text-slate-700">'+html+'</div></div>'; }
function botReply(t){
  const q=t.toLowerCase();
  if(/gaji|salary|berapa.*bayar/.test(q)) return botBubble('Berdasarkan data pasaran terkini, <span class="font-semibold text-perkeso">Data Analyst di Kuala Lumpur</span> memperoleh sekitar:<div class="mt-2 grid grid-cols-3 gap-2 text-center"><div class="bg-slate-50 rounded-lg py-1.5"><p class="text-[10px] text-slate-400">Permulaan</p><p class="text-xs font-bold">RM 4,000</p></div><div class="bg-slate-50 rounded-lg py-1.5"><p class="text-[10px] text-slate-400">Pertengahan</p><p class="text-xs font-bold">RM 6,500</p></div><div class="bg-slate-50 rounded-lg py-1.5"><p class="text-[10px] text-slate-400">Kanan</p><p class="text-xs font-bold">RM 9,000+</p></div></div><p class="mt-2 text-xs text-slate-500">Nak saya tunjukkan jawatan Data Analyst yang sepadan dengan profil anda?</p>');
  if(/akaun|account|pengurus akaun|career|kerjaya|laluan/.test(q)) return botBubble('Untuk menjadi <span class="font-semibold text-perkeso">Pengurus Akaun</span>, laluan biasa ialah: Akauntan Junior → Akauntan Kanan → Pengurus Akaun (RM 10k–15k+). Anda perlukan <span class="font-semibold">Financial Reporting, Budgeting &amp; Leadership</span>.<button onclick="showScreen(\'seeker\');showSubTab(\'seeker\',\'pathway\');pathChip(\'Pengurus Akaun\')" class="mt-2 text-perkeso font-semibold text-xs hover:underline"><i class="fa-solid fa-route mr-1"></i>Lihat laluan penuh →</button>');
  if(/resume|cv|curriculum/.test(q)) return botBubble('Saya boleh bantu! Gunakan <span class="font-semibold text-perkeso">Muat Naik Resume</span> untuk muat naik resume — AI akan ekstrak kemahiran &amp; bina profil automatik untuk anda semak &amp; sahkan.<button onclick="openCVParser()" class="mt-2 text-perkeso font-semibold text-xs hover:underline"><i class="fa-solid fa-file-lines mr-1"></i>Buka Muat Naik Resume →</button>');
  if(/sip|eis|insurans|manfaat|elaun|hilang kerja/.test(q)) return botBubble('<span class="font-semibold text-perkeso">Sistem Insurans Pekerjaan (SIP/EIS)</span> memberi: (1) Elaun Mencari Pekerjaan sehingga 80% gaji, (2) latihan semula percuma, (3) sokongan caseworker. Anda layak jika mencarum &amp; kehilangan kerja bukan secara sukarela. Nak saya semak kelayakan anda?');
  if(/temuduga|interview|tips/.test(q)) return botBubble('Tips temuduga: <span class="font-semibold">1)</span> Kaji syarikat &amp; peranan, <span class="font-semibold">2)</span> Sedia contoh STAR, <span class="font-semibold">3)</span> Sediakan soalan untuk penemuduga. Mahu saya jana soalan latihan untuk peranan tertentu?');
  if(/kerja|job|cari|vacancy|jawatan/.test(q)) return botBubble('Mari cari kerja yang sepadan! Beritahu saya jawatan yang diminati, atau saya boleh jalankan padanan AI sekarang.<button onclick="runJobMatch()" class="mt-2 text-perkeso font-semibold text-xs hover:underline"><i class="fa-solid fa-magnifying-glass mr-1"></i>Jalankan Padanan AI →</button>');
  if(/hi|hello|hai|helo|selamat|assalam/.test(q)) return botBubble('Hai! 😊 Saya BotCounsellor. Saya boleh bantu cari kerja, rancang kerjaya, semak gaji, atau jelaskan manfaat SIP. Apa yang boleh saya bantu?');
  if(/terima kasih|thanks|thank you/.test(q)) return botBubble('Sama-sama! 🙌 Semoga berjaya dalam pencarian kerjaya anda. Saya sentiasa di sini jika perlu bantuan lagi.');
  return botBubble('Soalan yang baik! Sebagai panduan, saya boleh bantu dengan: <span class="font-semibold">padanan kerja</span>, <span class="font-semibold">laluan kerjaya</span>, <span class="font-semibold">semakan gaji</span>, <span class="font-semibold">resume</span>, dan <span class="font-semibold">manfaat SIP</span>. Cuba tanya "Berapa gaji untuk [jawatan]?" atau "Macam mana nak jadi [kerjaya]?"');
}
/* A6 · evidence chips per topic (the answer is grounded in the matchmaker) */
function evForText(t){
  const q=(t||'').toLowerCase();
  if(/gaji|salary/.test(q)) return ['Data pasaran gaji · KL','MASCO 2511'];
  if(/akaun|account|kerjaya|laluan|career/.test(q)) return ['Taksonomi MASCO','LMI Malaysia'];
  if(/resume|cv|curriculum/.test(q)) return ['Docling · spaCy'];
  if(/sip|eis|manfaat|elaun|hilang/.test(q)) return ['Sistem SIP/EIS','Lindung Kerjaya'];
  if(/temuduga|interview/.test(q)) return ['Profil & jawatan anda'];
  if(/kerja|job|jawatan|vacancy|cari/.test(q)) return ['Indeks vakansi langsung'];
  return ['Data pasaran buruh'];
}
/* A6 · the streaming choreography: immediate acknowledgement → an honest
   "preparing your answer" state for substantive asks → the grounded answer
   with evidence chips + controls. Trivial/greeting turns return instantly
   (router fast-lane), never downgraded under load. */
function sendChat(){
  const input=document.getElementById('chatInput');
  const text=(input.value||'').trim(); if(!text) return;
  const body=document.getElementById('chatBody');
  body.insertAdjacentHTML('beforeend', userBubble(text));
  input.value=''; scrollChat();
  body.insertAdjacentHTML('beforeend', typingBubble()); scrollChat();

  const q=text.toLowerCase();
  const trivial=/^(hi|hello|hai|helo|selamat|assalam|terima kasih|thanks|thank you)/.test(q) || text.trim().length<9;

  // The chat is context-aware: a signed-in user is 'personal' (stays local).
  const hasProfile = (typeof isLoggedIn==='function') && isLoggedIn();

  import('../api/aiClient.js').then(function(api){
    // Swap the typing dots for an honest "preparing" state on substantive asks.
    if(!trivial){
      const r=document.getElementById('typingRow');
      if(r){ const d=r.querySelector('.typing'); if(d) d.parentElement.innerHTML='<div class="flex items-center gap-2 text-xs text-slate-500"><i class="fa-solid fa-circle-notch spin text-perkeso"></i> Sedang menyediakan jawapan anda…</div>'; }
      scrollChat();
    }
    // Create the answer bubble once the first token arrives.
    let bubbleInner=null; let acc='';
    function ensureBubble(){
      if(bubbleInner) return;
      const r=document.getElementById('typingRow'); if(r) r.remove();
      body.insertAdjacentHTML('beforeend',
        '<div class="flex gap-2.5 ai-reveal"><div class="w-8 h-8 rounded-full bg-perkeso text-white flex items-center justify-center text-sm shrink-0 mt-1"><i class="fa-solid fa-robot"></i></div>'
        +'<div class="max-w-[88%] bg-white rounded-2xl rounded-bl-md border border-slate-200 shadow-sm px-4 py-3 text-sm text-slate-700"><span id="__botLive"></span></div></div>');
      bubbleInner=document.getElementById('__botLive');
    }
    api.streamChat({ message:text, has_profile:hasProfile }, function(delta){
      ensureBubble(); acc+=delta; bubbleInner.textContent=acc; scrollChat();
    }, function(done){
      ensureBubble();
      if(bubbleInner){
        bubbleInner.innerHTML=fmtChat(acc);          // render basic markdown (bold/bullets) once complete
        bubbleInner.removeAttribute('id');
        // Attach evidence chips + controls (reuse existing helpers).
        bubbleInner.insertAdjacentHTML('afterend', aiEvidence(done.evidence||[]) + aiControls());
      }
      scrollChat();
    }).catch(function(){
      // Graceful fallback to the old canned reply so a demo never dies.
      const r=document.getElementById('typingRow'); if(r) r.remove();
      body.insertAdjacentHTML('beforeend', botReply(text)); scrollChat();
    });
  });
}

/* ============================================================
   AI SIM #6 — CANDIDATE MATCHING + INTERVIEW QUESTIONS (Employer)
   ============================================================ */
function renderCandidates(list){
  const wrap=document.getElementById('candResults'); if(!wrap) return;
  wrap.innerHTML=list.map(c=>{
    const col=c.score>=85?'text-green-600':c.score>=75?'text-perkeso':'text-gold-dark';
    const tier=c.score>=85?'green':c.score>=75?'blue':'gold';
    return '<article class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 ai-reveal"><div class="flex items-start gap-4">'
      +'<div class="w-12 h-12 rounded-full bg-gradient-to-br from-perkeso to-perkeso-dark text-white flex items-center justify-center font-bold shrink-0">'+c.initial+'</div>'
      +'<div class="flex-1 min-w-0"><div class="flex items-start justify-between gap-3"><div><h4 class="font-bold text-slate-800">'+c.name+'</h4><p class="text-sm text-slate-500">'+[c.edu,c.exp,c.loc].filter(Boolean).join(' · ')+'</p></div><div class="text-right shrink-0"><div class="text-2xl font-extrabold '+col+' leading-none">'+c.score+'%</div><div class="text-[10px] text-slate-400 font-semibold uppercase">Match</div></div></div>'
      +'<div class="mt-3 h-2.5 rounded-full bg-slate-100 overflow-hidden"><div class="match-fill h-full bar-'+tier+' rounded-full" data-score="'+c.score+'"></div></div>'
      +'<div class="mt-3 flex flex-wrap gap-1.5">'+c.skills.map(function(s){ var m=(c._matched||[]).some(function(x){ return (x||'').toLowerCase()===(s||'').toLowerCase(); }); return '<span class="'+(m?'bg-green-100 text-green-700 font-medium':'bg-slate-100 text-slate-600')+' rounded-md px-2.5 py-1 text-xs">'+(m?'<i class="fa-solid fa-check text-[9px] mr-1"></i>':'')+s+'</span>'; }).join('')+'</div>'
      +((c.gaps&&c.gaps.length)
         ? '<div class="mt-3 bg-gold-light/60 border border-gold/30 rounded-lg p-2.5 text-[13px] text-slate-700"><i class="fa-solid fa-triangle-exclamation text-gold-dark mr-1"></i><span class="font-semibold">Jurang:</span> '+c.gaps.join(', ')+'</div>'
         : '<div class="mt-3 bg-green-50 border border-green-200 rounded-lg p-2.5 text-[13px] text-green-700"><i class="fa-solid fa-circle-check mr-1"></i>Tiada jurang kemahiran ketara — padanan penuh.</div>')
      +'<div class="mt-3 flex gap-2"><button onclick="interviewQs(\''+c.name.replace(/'/g,"")+'\')" class="flex-1 text-sm font-semibold text-perkeso border border-perkeso/30 hover:bg-perkeso-light rounded-lg py-2 transition"><i class="fa-solid fa-comments mr-1"></i>Soalan Temuduga AI</button><button onclick="toast(\'Jemputan temuduga dihantar · Demo\')" class="flex-1 bg-perkeso hover:bg-perkeso-dark text-white text-sm font-bold rounded-lg py-2 transition">Jemput Temuduga</button></div>'
      +'</div></div></article>';
  }).join('');
  animateBars();
}
function matchCandidates(){
  if(!isLoggedIn()){ requireAuth(matchCandidates); return; }
  const status=document.getElementById('candStatus'), out=document.getElementById('candResults');
  if(!out) return;                                     // guard: candidate DOM must be mounted first
  if(status) status.classList.remove('hidden'); out.innerHTML=skeletonCards(2);
  setTimeout(()=>{
    import('../api/aiClient.js').then(function(api){
      return api.postJson('/api/ai/match/candidates', {
        title: 'Finance Executive', skills:['Financial Reporting','Excel','SQL'], salary_lo:4000, salary_hi:5000
      });
    }).then(function(res){
      const list = (res.results||[]).map(function(r){
        return { name:r.name||'Calon', initial:(r.name||'C').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase(),
                 exp:'', loc:'KL', edu:'', skills:r.skills||[], score:r.score, gaps:r.missing||[],
                 _matched:r.matched, _missing:r.missing, _feat:r.features, _title:r.title||r.name };  // facts for lazy why
      });
      document.getElementById('candStatus').classList.add('hidden');
      renderCandidates(list.length?list:CANDIDATES);
      toast('AI menyusun '+list.length+' calon (BGE-M3 + reranker + LambdaMART)');
    }).catch(function(){
      // OFFLINE FALLBACK: the existing mock list keeps the demo alive.
      status.classList.add('hidden');
      renderCandidates(CANDIDATES);
      toast('AI menyusun '+CANDIDATES.length+' calon mengikut kesesuaian');
    });
  },1500);
}
function interviewQs(name){
  openModal('<div class="p-8 text-center"><i class="fa-solid fa-circle-notch spin text-perkeso text-2xl"></i><p class="text-sm text-slate-500 mt-3">AI menjana soalan temuduga untuk '+escapeHtml(name)+'…</p></div>');
  const qs=['Terangkan pengalaman anda menyediakan penyata kewangan bulanan.','Bagaimana anda memastikan ketepatan dalam pelaporan kewangan?','Ceritakan satu situasi anda mengenal pasti penjimatan kos yang signifikan.','Apakah pengalaman anda dengan sistem ERP (cth: SAP/Oracle)?','Bagaimana anda menguruskan tarikh akhir ketat semasa tutup akaun bulanan?'];
  setTimeout(()=>{
    openModal('<div class="p-6"><button onclick="closeModal()" class="float-right text-slate-400 hover:text-slate-700"><i class="fa-solid fa-xmark text-lg"></i></button>'
      +'<div class="flex items-center gap-2 mb-1"><i class="fa-solid fa-wand-magic-sparkles text-gold-dark"></i><h3 class="font-bold text-slate-800">Soalan Temuduga Jana-AI</h3></div><p class="text-sm text-slate-500 mb-4">Untuk '+escapeHtml(name)+' · Finance Executive</p>'
      +'<ol class="space-y-2 mb-4">'+qs.map((q,i)=>'<li class="flex gap-3 text-sm text-slate-700"><span class="w-6 h-6 rounded-full bg-perkeso-light text-perkeso font-bold flex items-center justify-center text-xs shrink-0">'+(i+1)+'</span><span>'+q+'</span></li>').join('')+'</ol>'
      +'<div class="bg-slate-50 rounded-lg p-3 text-xs text-slate-600 mb-4"><p class="mb-1"><i class="fa-solid fa-bullseye text-perkeso mr-1"></i><span class="font-semibold">Fokus AI:</span> Pelaporan kewangan, ketepatan, pendedahan ERP.</p><p><i class="fa-solid fa-triangle-exclamation text-gold-dark mr-1"></i><span class="font-semibold">Risiko:</span> Pendedahan ERP terhad — sahkan semasa temuduga.</p></div>'
      +'<button onclick="closeModal()" class="w-full bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-lg py-2.5 transition">Tutup</button></div>');
  },1200);
}

/* ---------- TAXONOMY SEMANTIC TESTER (Admin) ---------- */
function testTaxonomy(){
  const q=(document.getElementById('taxInput').value||'').trim();
  const out=document.getElementById('taxOutput');
  out.innerHTML='<div class="text-sm text-perkeso flex items-center gap-2"><i class="fa-solid fa-circle-notch spin"></i> AI memetakan secara semantik…</div>';
  setTimeout(()=>{
    const m=mascoFor(q);
    out.innerHTML='<p class="text-xs text-slate-400 mb-2">AI mencadangkan pekerjaan berkaitan untuk "'+escapeHtml(q)+'":</p>'+m.map(x=>'<div class="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 mb-2 ai-reveal"><span class="text-sm text-slate-700">'+x.label+'</span><span class="font-mono text-xs bg-perkeso-light text-perkeso rounded px-2 py-1">MASCO '+x.code+'</span></div>').join('');
  },1000);
}

/* ---------- TABLE RENDERERS ---------- */
function renderAppTracker(){
  const el=document.getElementById('appTracker'); if(!el) return;
  const APPS=[{role:'Data Analyst',co:'Maybank Berhad',status:'Temuduga',c:'bg-gold-light text-gold-dark'},{role:'Junior Data Scientist',co:'Grab Malaysia',status:'Dilihat',c:'bg-perkeso-light text-perkeso'},{role:'BI Analyst',co:'Petronas Digital',status:'Dihantar',c:'bg-slate-100 text-slate-600'},{role:'Pegawai Kewangan',co:'CIMB Group',status:'KIV',c:'bg-purple-100 text-purple-700'},{role:'Data Engineer',co:'AirAsia Group',status:'Ditolak',c:'bg-red-100 text-red-600'},{role:'Cybersecurity Analyst',co:'TNB',status:'Diterima',c:'bg-green-100 text-green-700'}];
  el.innerHTML=APPS.map(a=>'<div class="flex items-center justify-between py-2.5 border-b border-slate-50 last:border-0"><div><p class="font-semibold text-slate-800 text-sm">'+a.role+'</p><p class="text-xs text-slate-500">'+a.co+'</p></div><span class="'+a.c+' text-xs font-bold rounded-full px-3 py-1">'+a.status+'</span></div>').join('');
}
function renderCaseTable(){
  const el=document.getElementById('caseTable'); if(!el) return;
  const CASES=[{n:'Mohd Hafiz (IC •••3421)',d:'2 bulan',r:32,l:'Rendah',place:82,rec:'Padan 4 kerja berdekatan'},{n:'Tan Mei Ling (IC •••8842)',d:'5 bulan',r:74,l:'Tinggi',place:46,rec:'Latihan semula + elaun SIP'},{n:'Suresh a/l Maniam (IC •••1190)',d:'3 bulan',r:58,l:'Sederhana',place:63,rec:'Sesi kaunseling kerjaya'},{n:'Nor Aisyah (IC •••6655)',d:'7 bulan',r:81,l:'Tinggi',place:38,rec:'Intervensi segera + pivot industri'}];
  el.innerHTML=CASES.map(c=>{const col=c.r<40?'text-green-600':c.r<70?'text-gold-dark':'text-red-500';const bg=c.r<40?'bg-green-500':c.r<70?'bg-gold':'bg-red-500';return '<tr class="hover:bg-slate-50"><td class="px-6 py-3 font-medium text-slate-800">'+c.n+'</td><td class="px-4 py-3 text-slate-600">'+c.d+'</td><td class="px-4 py-3"><div class="flex items-center gap-2"><div class="w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden"><div class="h-full '+bg+'" style="width:'+c.r+'%"></div></div><span class="text-xs font-bold '+col+'">'+c.r+' · '+c.l+'</span></div></td><td class="px-4 py-3"><div class="flex flex-col gap-1.5">'+placementChip(c.place)+'<span class="text-slate-600">'+c.rec+'</span></div></td><td class="px-4 py-3"><button onclick="toast(\'Kes dibuka · Demo\')" class="text-perkeso font-semibold text-xs hover:underline">Lihat</button></td></tr>';}).join('');
}
function renderUserTable(){
  const el=document.getElementById('userTable'); if(!el) return;
  const USERS=[{n:'Siti Aminah',r:'Pentadbir Sistem',rc:'bg-red-100 text-red-700',o:'Ibu Pejabat',s:'Aktif'},{n:'Lim Chong Wei',r:'Pegawai Negeri',rc:'bg-perkeso-light text-perkeso',o:'Selangor',s:'Aktif'},{n:'Rajiv Nair',r:'Caseworker',rc:'bg-gold-light text-gold-dark',o:'WP Kuala Lumpur',s:'Aktif'},{n:'Farah Diana',r:'Caseworker',rc:'bg-gold-light text-gold-dark',o:'Pulau Pinang',s:'Tdk Aktif'},{n:'Grab Malaysia',r:'Majikan',rc:'bg-slate-100 text-slate-600',o:'—',s:'Aktif'}];
  el.innerHTML=USERS.map(u=>'<tr class="hover:bg-slate-50"><td class="px-6 py-3 font-medium text-slate-800">'+u.n+'</td><td class="px-4 py-3"><span class="'+u.rc+' text-xs font-semibold rounded-full px-2.5 py-1">'+u.r+'</span></td><td class="px-4 py-3 text-slate-600">'+u.o+'</td><td class="px-4 py-3"><span class="'+(u.s==='Aktif'?'text-green-600':'text-slate-400')+' text-xs font-semibold"><i class="fa-solid fa-circle text-[7px] mr-1"></i>'+u.s+'</span></td><td class="px-4 py-3"><button onclick="toast(\''+(u.s==='Aktif'?'Pengguna dinyahaktifkan':'Pengguna diaktifkan')+' · Demo\')" class="text-perkeso font-semibold text-xs hover:underline">'+(u.s==='Aktif'?'Nyahaktif':'Aktif')+'</button></td></tr>').join('');
}
function renderAuditTable(){
  const el=document.getElementById('auditTable'); if(!el) return;
  const AUDIT=[{t:'14:32:08',u:'Siti Aminah',a:'Kemaskini peranan pengguna',m:'RBAC',ip:'10.0.2.14'},{t:'14:28:51',u:'Sistem AI',a:'Latihan semula model (disahkan manusia)',m:'Matching Engine',ip:'10.0.1.5'},{t:'14:15:30',u:'Rajiv Nair',a:'Kes #4821 ditutup — ditempatkan',m:'Caseworker',ip:'10.0.3.22'},{t:'13:58:12',u:'Grab Malaysia',a:'Iklan jawatan diterbitkan',m:'Employer',ip:'203.12.45.7'},{t:'13:40:05',u:'Lim Chong Wei',a:'Eksport laporan negeri (audit-grade)',m:'Dashboard',ip:'10.0.2.31'}];
  el.innerHTML=AUDIT.map(a=>'<tr class="hover:bg-slate-50"><td class="px-6 py-3 font-mono text-xs text-slate-500">'+a.t+'</td><td class="px-4 py-3 text-slate-700">'+a.u+'</td><td class="px-4 py-3 text-slate-600">'+a.a+'</td><td class="px-4 py-3"><span class="bg-slate-100 text-slate-600 rounded px-2 py-0.5 text-xs">'+a.m+'</span></td><td class="px-4 py-3 font-mono text-xs text-slate-400">'+a.ip+'</td></tr>').join('');
}

/* ---------- CHART.JS DASHBOARDS ---------- */
const C_BLUE='#005BAA', C_GOLD='#F4A800', C_GREEN='#22c55e', C_NAVY='#003561', C_PURPLE='#8b5cf6', C_RED='#ef4444', C_SLATE='#cbd5e1';
function chartReady(){ return typeof Chart !== 'undefined'; }
function baseOpts(extra){ return Object.assign({ responsive:true, plugins:{ legend:{ labels:{ boxWidth:12, font:{size:11} } } } }, extra||{}); }

function initSeekerCharts(){
  if(!chartReady()) return; ['seekerStatusChart','seekerDemandChart','seekerSalaryChart'].forEach(function(id){var c=Chart.getChart(id); if(c)c.destroy();});
  new Chart(document.getElementById('seekerStatusChart'), { type:'doughnut',
    data:{ labels:['Dihantar','Dilihat','Temuduga','KIV','Diterima','Ditolak'],
      datasets:[{ data:[5,3,3,1,1,2], backgroundColor:[C_SLATE,C_BLUE,C_GOLD,C_PURPLE,C_GREEN,C_RED], borderWidth:0 }] },
    options:baseOpts({ cutout:'62%', plugins:{ legend:{ position:'bottom', labels:{boxWidth:10,font:{size:10}} } } }) });
  new Chart(document.getElementById('seekerDemandChart'), { type:'bar',
    data:{ labels:['Teknologi','Kewangan','Kesihatan','Pembuatan','Peruncitan'],
      datasets:[{ label:'Indeks Permintaan', data:[92,78,71,58,49], backgroundColor:C_BLUE, borderRadius:6 }] },
    options:baseOpts({ plugins:{legend:{display:false}}, scales:{ y:{ beginAtZero:true, max:100 } } }) });
  new Chart(document.getElementById('seekerSalaryChart'), { type:'bar',
    data:{ labels:['Data Analyst','BI Analyst','Data Scientist','Data Engineer'],
      datasets:[{ label:'Min (RM)', data:[4500,4800,7000,5500], backgroundColor:C_SLATE, borderRadius:4 },
                 { label:'Maks (RM)', data:[6500,7000,11000,8000], backgroundColor:C_GOLD, borderRadius:4 }] },
    options:baseOpts({ scales:{ y:{ beginAtZero:true } } }) });
}

function initEmployerCharts(){
  if(!chartReady()) return; ['empPerfChart','empPipelineChart','empSkillChart','empSourceChart'].forEach(function(id){var c=Chart.getChart(id); if(c)c.destroy();});
  new Chart(document.getElementById('empPerfChart'), { type:'line',
    data:{ labels:['Jan','Feb','Mac','Apr','Mei','Jun'],
      datasets:[{ label:'Permohonan', data:[180,220,260,240,300,284], borderColor:C_BLUE, backgroundColor:'rgba(0,91,170,.1)', fill:true, tension:.4 },
                 { label:'Pengambilan', data:[5,7,6,8,9,7], borderColor:C_GOLD, backgroundColor:'rgba(244,168,0,.1)', fill:true, tension:.4, yAxisID:'y1' }] },
    options:baseOpts({ scales:{ y:{ beginAtZero:true, title:{display:true,text:'Permohonan'} }, y1:{ beginAtZero:true, position:'right', grid:{drawOnChartArea:false}, title:{display:true,text:'Pengambilan'} } } }) });
  new Chart(document.getElementById('empPipelineChart'), { type:'doughnut',
    data:{ labels:['Disaring','Temuduga','Tawaran','Diambil'],
      datasets:[{ data:[1284,142,58,42], backgroundColor:[C_SLATE,C_BLUE,C_GOLD,C_GREEN], borderWidth:0 }] },
    options:baseOpts({ cutout:'62%', plugins:{ legend:{ position:'bottom', labels:{boxWidth:10,font:{size:10}} } } }) });
  new Chart(document.getElementById('empSkillChart'), { type:'bar',
    data:{ labels:['Cloud','Data Science','Cybersecurity','ERP','Kepimpinan'],
      datasets:[{ label:'Jurang (%)', data:[68,54,49,38,32], backgroundColor:C_RED, borderRadius:6 }] },
    options:baseOpts({ indexAxis:'y', plugins:{legend:{display:false}}, scales:{ x:{ beginAtZero:true, max:100 } } }) });
  new Chart(document.getElementById('empSourceChart'), { type:'doughnut',
    data:{ labels:['Padanan AI','Carian','Karnival','Rujukan'],
      datasets:[{ data:[58,22,12,8], backgroundColor:[C_BLUE,C_GOLD,C_GREEN,C_SLATE], borderWidth:0 }] },
    options:baseOpts({ cutout:'58%', plugins:{ legend:{ position:'bottom', labels:{boxWidth:10,font:{size:10}} } } }) });
}

function initAdminCharts(){
  if(!chartReady()) return; ['adminPlacementChart','adminModuleChart','adminStateChart','adminOccChart'].forEach(function(id){var c=Chart.getChart(id); if(c)c.destroy();});
  new Chart(document.getElementById('adminPlacementChart'), { type:'line',
    data:{ labels:['Jan','Feb','Mac','Apr','Mei','Jun'],
      datasets:[{ label:'Penempatan', data:[6800,7200,7900,8300,8800,9210], borderColor:C_BLUE, backgroundColor:'rgba(0,91,170,.12)', fill:true, tension:.4 },
                 { label:'Sasaran', data:[7000,7500,8000,8500,9000,9500], borderColor:C_GOLD, borderDash:[6,4], fill:false, tension:.4 }] },
    options:baseOpts({ scales:{ y:{ beginAtZero:false } } }) });
  new Chart(document.getElementById('adminModuleChart'), { type:'doughnut',
    data:{ labels:['Padanan Kerja','BotCounsellor','Resume AI','Laluan Kerjaya','Caseworker'],
      datasets:[{ data:[42,21,15,12,10], backgroundColor:[C_BLUE,C_GOLD,C_GREEN,C_PURPLE,C_NAVY], borderWidth:0 }] },
    options:baseOpts({ cutout:'60%', plugins:{ legend:{ position:'bottom', labels:{boxWidth:10,font:{size:10}} } } }) });
  new Chart(document.getElementById('adminStateChart'), { type:'bar',
    data:{ labels:['Selangor','WP KL','Johor','Pulau Pinang','Perak','Sabah','Sarawak'],
      datasets:[{ label:'Pencari Kerja (ribu)', data:[720,540,410,330,250,220,210], backgroundColor:C_BLUE, borderRadius:5 }] },
    options:baseOpts({ plugins:{legend:{display:false}}, scales:{ y:{ beginAtZero:true } } }) });
  new Chart(document.getElementById('adminOccChart'), { type:'bar',
    data:{ labels:['Software Dev (2512)','Data Scientist (2120)','Akauntan (2411)','Jururawat (2221)','Pemasaran (2431)'],
      datasets:[{ label:'Vakansi Aktif', data:[3180,2070,1240,980,860], backgroundColor:C_GOLD, borderRadius:5 }] },
    options:baseOpts({ indexAxis:'y', plugins:{legend:{display:false}}, scales:{ x:{ beginAtZero:true } } }) });
}

/* ============================================================
   AUTH + PROFILE SYSTEM  (localStorage — demo only, btoa obfuscation)
   ============================================================ */
const LS_USERS='perkeso_users', LS_SESSION='perkeso_session';
const ROLE_LABEL={ jobseeker:'Pencari Kerja', employer:'Majikan', admin:'Admin' };
let pfSkillsArr=[];

function lsGet(k,def){ try{ const v=localStorage.getItem(k); return v?JSON.parse(v):def; }catch(e){ return def; } }
function lsSet(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
function uuid(){ return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,function(c){ const r=Math.random()*16|0; return (c==='x'?r:(r&0x3|0x8)).toString(16); }); }
function initialsOf(name){ const p=(name||'').trim().split(/\s+/).filter(Boolean); return ((p[0]?p[0][0]:'')+(p[1]?p[1][0]:'')).toUpperCase()||'PK'; }
function mkUser(fullName,email,password,role){
  return { id:uuid(), fullName:fullName, email:(email||'').toLowerCase(), password:btoa(password), role:role,
    phone:'', location:'Kuala Lumpur', avatar:initialsOf(fullName), createdAt:new Date().toISOString(),
    profile:{ bio:'', skills:[], experience:'', company:'', position:'' } };
}
function getUsers(){ return lsGet(LS_USERS,[]); }
function setUsers(u){ lsSet(LS_USERS,u); }
function seedUsers(){
  let users=getUsers();
  if(!users || !users.length){
    users=[
      mkUser('Ahmad bin Hassan','jobseeker@demo.com','demo1234','jobseeker'),
      mkUser('Grab Malaysia HR','employer@demo.com','demo1234','employer'),
      mkUser('Pentadbir PERKESO','admin@demo.com','demo1234','admin')
    ];
    setUsers(users);
  }
  return users;
}
function findUser(email){ return getUsers().find(function(u){ return u.email===(email||'').toLowerCase(); }); }
function saveUser(updated){ const users=getUsers(); const i=users.findIndex(function(u){ return u.id===updated.id; }); if(i>=0){ users[i]=updated; setUsers(users); } }
function currentUser(){ return lsGet(LS_SESSION,null); }
function isLoggedIn(){ return !!currentUser(); }

/* ---- form helpers ---- */
function val(id){ const e=document.getElementById(id); return e?e.value.trim():''; }
function setErr(id,msg){ const e=document.getElementById('e_'+id); if(e){ e.textContent=msg; e.classList.remove('hidden'); } const f=document.getElementById(id); if(f) f.classList.add('field-error'); return false; }
function clearErr(){ document.querySelectorAll('.auth-err').forEach(function(e){ e.textContent=''; e.classList.add('hidden'); }); document.querySelectorAll('.auth-field').forEach(function(f){ f.classList.remove('field-error'); }); }

/* ---- tabs + demo fill ---- */
function authTab(which){
  document.getElementById('tabLogin').classList.toggle('auth-tab-active', which==='login');
  document.getElementById('tabRegister').classList.toggle('auth-tab-active', which==='register');
  document.getElementById('formLogin').classList.toggle('hidden', which!=='login');
  document.getElementById('formRegister').classList.toggle('hidden', which!=='register');
  clearErr();
}
function fillDemo(role){
  const map={ jobseeker:'jobseeker@demo.com', employer:'employer@demo.com', admin:'admin@demo.com' };
  authTab('login');
  document.getElementById('authEmail').value=map[role];
  document.getElementById('authPassword').value='demo1234';
  toast('Akaun demo diisi · klik Log Masuk');
}

/* ---- login / register / logout ---- */
function doLogin(){
  clearErr();
  const email=val('authEmail'), pass=val('authPassword');
  if(!email) return setErr('authEmail','Sila masukkan e-mel');
  if(!pass) return setErr('authPassword','Sila masukkan kata laluan');
  const u=findUser(email);
  if(!u) return setErr('authEmail','Akaun tidak dijumpai');
  if(u.password!==btoa(pass)) return setErr('authPassword','Kata laluan salah');
  lsSet(LS_SESSION,u);
  onAuthSuccess();
  toast('Selamat datang kembali, '+u.fullName);
}
function doRegister(){
  clearErr();
  const name=val('regName'), email=val('regEmail'), pass=val('regPassword'), conf=val('regConfirm');
  const roleEl=document.querySelector('input[name="regRole"]:checked');
  const role=roleEl?roleEl.value:'jobseeker';
  if(!name) return setErr('regName','Sila masukkan nama penuh');
  if(!email) return setErr('regEmail','Sila masukkan e-mel');
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setErr('regEmail','Format e-mel tidak sah');
  if(findUser(email)) return setErr('regEmail','E-mel sudah didaftarkan');
  if(pass.length<6) return setErr('regPassword','Minimum 6 aksara');
  if(pass!==conf) return setErr('regConfirm','Kata laluan tidak sepadan');
  const users=getUsers();
  const u=mkUser(name,email,pass,role);
  users.push(u); setUsers(users);
  lsSet(LS_SESSION,u);
  onAuthSuccess();
  toast('Akaun dicipta · Selamat datang, '+name);
}
function logout(){
  localStorage.removeItem(LS_SESSION);
  renderNavUser();
  applyRoleNav('guest');
  showScreen('home');
  toast('Anda telah log keluar');
}

/* ---- auth modal + gate ---- */
let pendingAction=null;
function openAuth(which, msg){
  authTab(which||'login'); clearErr();
  const mb=document.getElementById('authMsg'), mt=document.getElementById('authMsgText');
  if(mb && mt){ if(msg){ mt.textContent=msg; mb.classList.remove('hidden'); } else { mt.textContent=''; mb.classList.add('hidden'); } }
  document.getElementById('authGate').classList.add('auth-open');
}
function closeAuth(){ document.getElementById('authGate').classList.remove('auth-open'); const mb=document.getElementById('authMsg'); if(mb) mb.classList.add('hidden'); }
function dismissAuth(){ pendingAction=null; closeAuth(); }
function requireAuth(cb){ if(isLoggedIn()){ if(cb) cb(); } else { pendingAction=cb||null; openAuth('login'); } }
function onAuthSuccess(){
  const act=pendingAction; pendingAction=null;
  closeAuth();
  renderNavUser();
  applyRoleNav(currentUser().role);
  if(act){ act(); }
}
function applyRoleNav(role){
  document.querySelectorAll('[data-roles]').forEach(function(el){
    const roles=(el.getAttribute('data-roles')||'').split(',');
    const tgt=el.getAttribute('data-target');
    let show = roles.indexOf(role)>=0;
    if(role==='guest') show = (tgt==='home' || tgt==='seeker' || tgt==='claimant' || tgt==='student');
    el.style.display = show ? '' : 'none';
  });
}
function renderNavUser(){
  const u=currentUser(); const el=document.getElementById('navUser'); if(!el) return;
  if(!u){
    el.innerHTML =
      '<button onclick="openAuth(\'login\')" class="text-sm font-semibold text-white hover:bg-white/10 rounded-lg px-3 py-2 transition">Log Masuk</button>'
      +'<button onclick="openAuth(\'register\')" class="text-sm font-semibold bg-gold hover:bg-gold-dark text-perkeso-darker rounded-lg px-4 py-2 shadow transition">Daftar</button>';
    return;
  }
  el.innerHTML =
    '<span class="hidden sm:inline-flex items-center text-[11px] font-bold bg-gold text-perkeso-darker rounded-full px-2.5 py-1">'+ROLE_LABEL[u.role]+'</span>'
    +'<button onclick="showScreen(\'profile\')" class="flex items-center gap-2 hover:bg-white/10 rounded-lg pl-1 pr-1.5 py-1 transition" title="Profil">'
    +'<span class="w-8 h-8 rounded-full bg-white text-perkeso font-bold flex items-center justify-center text-sm">'+u.avatar+'</span>'
    +'<span class="hidden md:block text-sm font-semibold text-white max-w-[130px] truncate">'+escapeHtml(u.fullName)+'</span></button>'
    +'<button onclick="logout()" title="Log Keluar" class="text-blue-100 hover:text-white w-9 h-9 rounded-lg hover:bg-white/10 transition flex items-center justify-center"><i class="fa-solid fa-arrow-right-from-bracket"></i></button>';
}

/* ---- profile ---- */
function fmtDate(iso){ try{ return new Date(iso).toLocaleDateString('ms-MY',{year:'numeric',month:'long',day:'numeric'}); }catch(e){ return '—'; } }
function renderProfile(){
  const u=currentUser(); const c=document.getElementById('profileContent'); if(!u||!c) return;
  pfSkillsArr=(u.profile.skills||[]).slice();
  const statLabel = u.role==='employer' ? 'Jumlah Iklan' : 'Jumlah Permohonan';
  const statVal = u.role==='employer' ? '18' : (u.role==='admin' ? '—' : '12');
  let roleFields='';
  if(u.role==='jobseeker'){
    roleFields=
      '<div class="sm:col-span-2"><label class="text-xs font-semibold text-slate-500 uppercase tracking-wide">Kemahiran · Skills</label>'
      +'<div class="mt-1 flex gap-2"><input id="pfSkillInput" type="text" class="auth-field flex-1 border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none" placeholder="cth: Python" onkeydown="if(event.key===\'Enter\'){event.preventDefault();addSkill();}"><button type="button" onclick="addSkill()" class="bg-perkeso-light text-perkeso font-semibold rounded-xl px-4 text-sm">Tambah</button></div>'
      +'<div id="pfSkillTags" class="flex flex-wrap gap-1.5 mt-2"></div></div>'
      +'<div class="sm:col-span-2"><label class="text-xs font-semibold text-slate-500 uppercase tracking-wide">Tahap Pengalaman</label>'
      +'<select id="pfExp" class="auth-field mt-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none">'
      + ['Pelajar / Graduan Baharu','1–3 tahun','3–5 tahun','5–10 tahun','10+ tahun'].map(function(o){ return '<option'+(u.profile.experience===o?' selected':'')+'>'+o+'</option>'; }).join('')
      +'</select></div>';
  } else if(u.role==='employer'){
    roleFields=
      '<div><label class="text-xs font-semibold text-slate-500 uppercase tracking-wide">Nama Syarikat</label><input id="pfCompany" type="text" value="'+escapeHtml(u.profile.company||'')+'" class="auth-field mt-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none" placeholder="cth: Grab Malaysia Sdn Bhd"></div>'
      +'<div><label class="text-xs font-semibold text-slate-500 uppercase tracking-wide">Jawatan Anda</label><input id="pfPosition" type="text" value="'+escapeHtml(u.profile.position||'')+'" class="auth-field mt-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none" placeholder="cth: Pengurus HR"></div>';
  }
  c.innerHTML=
    '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-6"><div class="flex flex-col sm:flex-row items-center gap-5">'
    +'<div class="w-20 h-20 rounded-full bg-perkeso-darker text-white flex items-center justify-center text-2xl font-bold shadow">'+u.avatar+'</div>'
    +'<div class="text-center sm:text-left flex-1"><h2 class="text-2xl font-bold text-slate-800">'+escapeHtml(u.fullName)+'</h2><p class="text-slate-500 text-sm">'+escapeHtml(u.email)+'</p>'
    +'<div class="mt-2 flex flex-wrap justify-center sm:justify-start items-center gap-2 text-xs"><span class="bg-gold text-perkeso-darker font-bold rounded-full px-3 py-1">'+ROLE_LABEL[u.role]+'</span><span class="text-slate-400">Ahli sejak '+fmtDate(u.createdAt)+'</span></div></div>'
    +'<div class="text-center bg-perkeso-light rounded-xl px-5 py-3"><div class="text-2xl font-extrabold text-perkeso">'+statVal+'</div><div class="text-[11px] text-slate-500 font-medium">'+statLabel+'</div></div>'
    +'</div></div>'
    +'<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-6"><h3 class="font-bold text-slate-800 mb-4">Maklumat Profil</h3>'
    +'<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">'
    +'<div><label class="text-xs font-semibold text-slate-500 uppercase tracking-wide">Nama Penuh</label><input id="pfName" type="text" value="'+escapeHtml(u.fullName)+'" class="auth-field mt-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none"></div>'
    +'<div><label class="text-xs font-semibold text-slate-500 uppercase tracking-wide">E-mel (tetap)</label><input id="pfEmail" type="email" value="'+escapeHtml(u.email)+'" readonly class="mt-1 w-full border border-slate-200 bg-slate-50 text-slate-500 rounded-xl px-3 py-2.5 text-sm outline-none cursor-not-allowed"></div>'
    +'<div><label class="text-xs font-semibold text-slate-500 uppercase tracking-wide">Telefon</label><input id="pfPhone" type="tel" value="'+escapeHtml(u.phone||'')+'" class="auth-field mt-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none" placeholder="01X-XXXXXXX"></div>'
    +'<div><label class="text-xs font-semibold text-slate-500 uppercase tracking-wide">Lokasi</label><input id="pfLocation" type="text" value="'+escapeHtml(u.location||'')+'" class="auth-field mt-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none"></div>'
    +'<div class="sm:col-span-2"><label class="text-xs font-semibold text-slate-500 uppercase tracking-wide">Bio</label><textarea id="pfBio" rows="3" class="auth-field mt-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none resize-none" placeholder="Ceritakan tentang diri anda…">'+escapeHtml(u.profile.bio||'')+'</textarea></div>'
    + roleFields
    +'</div>'
    +'<button onclick="saveProfile()" class="mt-5 bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-xl px-6 py-2.5 transition"><i class="fa-solid fa-floppy-disk mr-1.5"></i>Simpan Perubahan</button>'
    +'</div>'
    +'<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6"><h3 class="font-bold text-slate-800 mb-4">Tukar Kata Laluan</h3>'
    +'<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">'
    +'<div><label class="text-xs font-semibold text-slate-500 uppercase tracking-wide">Kata Laluan Semasa</label><input id="cpCurrent" type="password" class="auth-field mt-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none"><p id="e_cpCurrent" class="auth-err hidden text-red-500 text-xs mt-1"></p></div>'
    +'<div><label class="text-xs font-semibold text-slate-500 uppercase tracking-wide">Kata Laluan Baharu</label><input id="cpNew" type="password" class="auth-field mt-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none"><p id="e_cpNew" class="auth-err hidden text-red-500 text-xs mt-1"></p></div>'
    +'<div><label class="text-xs font-semibold text-slate-500 uppercase tracking-wide">Sahkan Baharu</label><input id="cpConfirm" type="password" class="auth-field mt-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none"><p id="e_cpConfirm" class="auth-err hidden text-red-500 text-xs mt-1"></p></div>'
    +'</div>'
    +'<button onclick="changePassword()" class="mt-5 border border-perkeso/30 text-perkeso hover:bg-perkeso-light font-semibold rounded-xl px-6 py-2.5 transition text-sm"><i class="fa-solid fa-key mr-1.5"></i>Kemas Kini Kata Laluan</button>'
    +'</div>';
  renderSkillTags();
}
function renderSkillTags(){
  const w=document.getElementById('pfSkillTags'); if(!w) return;
  w.innerHTML = pfSkillsArr.length
    ? pfSkillsArr.map(function(s,i){ return '<span class="skill-chip inline-flex items-center gap-1.5 bg-perkeso-light text-perkeso font-medium rounded-md px-2.5 py-1 text-xs">'+escapeHtml(s)+' <button type="button" onclick="removeSkill('+i+')" class="hover:text-red-500"><i class="fa-solid fa-xmark"></i></button></span>'; }).join('')
    : '<span class="text-xs text-slate-400">Tiada kemahiran lagi — tambah di atas</span>';
}
function addSkill(){ const inp=document.getElementById('pfSkillInput'); if(!inp) return; const v=inp.value.trim(); if(v && pfSkillsArr.indexOf(v)<0){ pfSkillsArr.push(v); renderSkillTags(); } inp.value=''; }
function removeSkill(i){ pfSkillsArr.splice(i,1); renderSkillTags(); }
function saveProfile(){
  const u=currentUser(); if(!u) return;
  const nm=val('pfName'); if(nm) u.fullName=nm;
  u.avatar=initialsOf(u.fullName);
  u.phone=val('pfPhone'); u.location=val('pfLocation'); u.profile.bio=val('pfBio');
  if(u.role==='jobseeker'){ u.profile.skills=pfSkillsArr.slice(); u.profile.experience=val('pfExp'); }
  if(u.role==='employer'){ u.profile.company=val('pfCompany'); u.profile.position=val('pfPosition'); }
  saveUser(u); lsSet(LS_SESSION,u);
  renderNavUser(); renderProfile();
  toast('Profil dikemas kini · Perubahan disimpan');
}
function changePassword(){
  const u=currentUser(); if(!u) return;
  clearErr();
  const cur=val('cpCurrent'), nw=val('cpNew'), cf=val('cpConfirm');
  if(!cur) return setErr('cpCurrent','Masukkan kata laluan semasa');
  if(btoa(cur)!==u.password) return setErr('cpCurrent','Kata laluan semasa salah');
  if(nw.length<6) return setErr('cpNew','Minimum 6 aksara');
  if(nw!==cf) return setErr('cpConfirm','Tidak sepadan');
  u.password=btoa(nw); saveUser(u); lsSet(LS_SESSION,u);
  ['cpCurrent','cpNew','cpConfirm'].forEach(function(id){ const e=document.getElementById(id); if(e) e.value=''; });
  toast('Kata laluan berjaya ditukar');
}
function initAuth(){
  seedUsers();
  renderNavUser();
  applyRoleNav(isLoggedIn() ? currentUser().role : 'guest');
  showScreen('home');
}

/* ============================================================
   SPECIAL GROUPS · "Peluang Untuk Semua"
   ============================================================ */
function exploreGroup(tag, name){
  if(!isLoggedIn()){
    openAuth('login','Log masuk untuk meneroka peluang khas untuk '+name);
    return;
  }
  showScreen('seeker');
  showSubTab('seeker','match');
  const input=document.getElementById('searchInput');
  if(input) input.value=name;            // pre-filter job search by group tag
  if(typeof runJobMatch==='function') runJobMatch();
  toast('Menapis peluang untuk kumpulan: '+name);
}
function initSpecialGroups(){
  const cards=document.querySelectorAll('#specialGroups .sg-reveal');
  if(!cards.length) return;
  if(!('IntersectionObserver' in window)){ cards.forEach(function(c){ c.classList.add('sg-in'); }); return; }
  const obs=new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if(entry.isIntersecting){
        const idx=parseInt(entry.target.getAttribute('data-idx'))||0;
        setTimeout(function(){ entry.target.classList.add('sg-in'); }, idx*80);  // staggered 80ms
        obs.unobserve(entry.target);
      }
    });
  }, { threshold:0.15 });
  cards.forEach(function(c){ obs.observe(c); });
  // Fallback: reveal anyway if the observer never fires (fast scroll / edge cases).
  setTimeout(function(){ cards.forEach(function(c){ c.classList.add('sg-in'); }); }, 800);
}

/* ---------- ANIMATED STAT COUNTERS (rAF, start from 0) ---------- */
function animateCounter(el){
  const to=parseFloat(el.getAttribute('data-to'))||0;
  const dec=parseInt(el.getAttribute('data-dec'))||0;
  const commas=el.getAttribute('data-commas')==='1';
  const suffix=el.getAttribute('data-suffix')||'';
  const prefix=el.getAttribute('data-prefix')||'';
  const dur=1400, start=performance.now();
  function fmt(v){
    const n = dec>0 ? Number(v.toFixed(dec)) : Math.round(v);
    const s = commas ? n.toLocaleString('en-US') : (dec>0 ? n.toFixed(dec) : String(n));
    return prefix+s+suffix;
  }
  function frame(now){
    const t=Math.min(1,(now-start)/dur);
    const eased=1-Math.pow(1-t,3);        // easeOutCubic
    el.textContent=fmt(to*eased);
    if(t<1) requestAnimationFrame(frame); else el.textContent=fmt(to);
  }
  requestAnimationFrame(frame);
}
function initCounters(){
  const nums=document.querySelectorAll('.stat-num');
  if(!nums.length) return;
  if(!('IntersectionObserver' in window)){ nums.forEach(animateCounter); return; }
  const obs=new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){ animateCounter(e.target); obs.unobserve(e.target); } });
  }, { threshold:0.4 });
  nums.forEach(function(n){ obs.observe(n); });
}

/* ---------- IMAGE FADE-IN (placeholder → fade, no pop-in) ---------- */
function initImageFades(){
  document.querySelectorAll('img').forEach(function(img){
    img.classList.add('img-fade');
    if(img.complete && img.naturalWidth>0){ img.classList.add('img-loaded'); }
    else {
      img.addEventListener('load', function(){ img.classList.add('img-loaded'); });
      img.addEventListener('error', function(){ img.classList.add('img-loaded'); });
    }
  });
}

/* ---------- INIT ---------- */
/* The DOMContentLoaded bootstrap is replaced by per-screen init() in the React migration layer. */
/* ===== 200+ TERM SKILL DICTIONARY (single source of truth) ===== */
const AI_SKILL_DB = [
  /* --- TECH: languages --- */
  {t:'Python',c:'tech'},{t:'JavaScript',c:'tech'},{t:'TypeScript',c:'tech'},{t:'Java',c:'tech'},{t:'C++',c:'tech'},
  {t:'C#',c:'tech'},{t:'Go',c:'tech',alt:['Golang']},{t:'Rust',c:'tech'},{t:'Kotlin',c:'tech'},{t:'Swift',c:'tech'},
  {t:'PHP',c:'tech'},{t:'Ruby',c:'tech'},{t:'Scala',c:'tech'},{t:'R',c:'tech'},{t:'MATLAB',c:'tech'},
  {t:'Objective-C',c:'tech'},{t:'Dart',c:'tech'},{t:'Perl',c:'tech'},{t:'Elixir',c:'tech'},{t:'Haskell',c:'tech'},
  /* --- TECH: web/frontend --- */
  {t:'React',c:'tech'},{t:'Angular',c:'tech'},{t:'Vue',c:'tech',alt:['Vue.js']},{t:'Svelte',c:'tech'},{t:'Next.js',c:'tech'},
  {t:'Node.js',c:'tech',alt:['NodeJS']},{t:'Express',c:'tech'},{t:'jQuery',c:'tech'},{t:'Redux',c:'tech'},{t:'Tailwind',c:'tech'},
  {t:'Bootstrap',c:'tech'},{t:'HTML',c:'tech'},{t:'CSS',c:'tech'},{t:'SASS',c:'tech'},{t:'Webpack',c:'tech'},{t:'Vite',c:'tech'},
  /* --- TECH: backend frameworks --- */
  {t:'Laravel',c:'tech'},{t:'Django',c:'tech'},{t:'Flask',c:'tech'},{t:'FastAPI',c:'tech'},{t:'Spring Boot',c:'tech',alt:['Spring']},
  {t:'.NET',c:'tech',alt:['ASP.NET','dotnet']},{t:'Rails',c:'tech',alt:['Ruby on Rails']},{t:'Symfony',c:'tech'},{t:'CodeIgniter',c:'tech'},{t:'NestJS',c:'tech'},
  /* --- TECH: mobile --- */
  {t:'Flutter',c:'tech'},{t:'React Native',c:'tech'},{t:'Android',c:'tech'},{t:'iOS',c:'tech'},{t:'Ionic',c:'tech'},{t:'Xamarin',c:'tech'},
  /* --- TECH: data stores --- */
  {t:'SQL',c:'tech'},{t:'MySQL',c:'tech'},{t:'PostgreSQL',c:'tech'},{t:'Oracle',c:'tech'},{t:'SQL Server',c:'tech'},
  {t:'SQLite',c:'tech'},{t:'MongoDB',c:'tech'},{t:'Redis',c:'tech'},{t:'Cassandra',c:'tech'},{t:'DynamoDB',c:'tech'},
  {t:'Firebase',c:'tech'},{t:'Elasticsearch',c:'tech'},{t:'MariaDB',c:'tech'},{t:'Snowflake',c:'tech'},{t:'BigQuery',c:'tech'},
  /* --- TECH: cloud/devops --- */
  {t:'AWS',c:'tech'},{t:'Azure',c:'tech'},{t:'Google Cloud',c:'tech',alt:['GCP']},{t:'Docker',c:'tech'},{t:'Kubernetes',c:'tech',alt:['K8s']},
  {t:'Terraform',c:'tech'},{t:'Ansible',c:'tech'},{t:'Jenkins',c:'tech'},{t:'GitHub Actions',c:'tech'},{t:'GitLab CI',c:'tech'},
  {t:'CircleCI',c:'tech'},{t:'Helm',c:'tech'},{t:'OpenShift',c:'tech'},{t:'CI/CD',c:'tech'},{t:'DevOps',c:'tech'},
  {t:'Git',c:'tech'},{t:'Linux',c:'tech'},{t:'Bash',c:'tech'},{t:'Nginx',c:'tech'},{t:'Apache',c:'tech'},
  {t:'Kafka',c:'tech'},{t:'RabbitMQ',c:'tech'},{t:'GraphQL',c:'tech'},{t:'REST API',c:'tech',alt:['RESTful']},{t:'gRPC',c:'tech'},{t:'Microservices',c:'tech'},
  /* --- TECH: AI/ML/data --- */
  {t:'TensorFlow',c:'tech'},{t:'PyTorch',c:'tech'},{t:'Keras',c:'tech'},{t:'scikit-learn',c:'tech',alt:['sklearn']},{t:'Pandas',c:'tech'},
  {t:'NumPy',c:'tech'},{t:'Matplotlib',c:'tech'},{t:'OpenCV',c:'tech'},{t:'Hugging Face',c:'tech'},{t:'NLP',c:'tech'},
  {t:'Computer Vision',c:'tech'},{t:'Machine Learning',c:'tech',alt:['ML']},{t:'Deep Learning',c:'tech'},{t:'LLM',c:'tech'},{t:'MLOps',c:'tech'},
  {t:'Power BI',c:'tech'},{t:'Tableau',c:'tech'},{t:'Looker',c:'tech'},{t:'Excel',c:'tech'},{t:'Data Visualization',c:'tech'},
  {t:'Data Analysis',c:'tech'},{t:'ETL',c:'tech'},{t:'Spark',c:'tech',alt:['Apache Spark']},{t:'Hadoop',c:'tech'},{t:'Airflow',c:'tech'},{t:'Statistics',c:'tech'},
  /* --- TECH: design/CAD --- */
  {t:'Figma',c:'tech'},{t:'Adobe XD',c:'tech'},{t:'Sketch',c:'tech'},{t:'Photoshop',c:'tech'},{t:'Illustrator',c:'tech'},
  {t:'InDesign',c:'tech'},{t:'Canva',c:'tech'},{t:'AutoCAD',c:'tech'},{t:'SolidWorks',c:'tech'},{t:'Revit',c:'tech'},{t:'SketchUp',c:'tech'},
  /* --- TECH: enterprise/tools --- */
  {t:'SAP',c:'tech'},{t:'Salesforce',c:'tech'},{t:'ServiceNow',c:'tech'},{t:'Workday',c:'tech'},{t:'Microsoft Dynamics',c:'tech'},
  {t:'QuickBooks',c:'tech'},{t:'Jira',c:'tech'},{t:'Confluence',c:'tech'},{t:'Trello',c:'tech'},{t:'Asana',c:'tech'},{t:'Notion',c:'tech'},
  /* --- TECH: security/other --- */
  {t:'Cybersecurity',c:'tech'},{t:'Penetration Testing',c:'tech'},{t:'SIEM',c:'tech'},{t:'Network Security',c:'tech'},{t:'Firewall',c:'tech'},
  {t:'Incident Response',c:'tech'},{t:'Cryptography',c:'tech'},{t:'Blockchain',c:'tech'},{t:'Solidity',c:'tech'},{t:'IoT',c:'tech'},
  {t:'Embedded Systems',c:'tech'},{t:'PLC',c:'tech'},{t:'SCADA',c:'tech'},{t:'Verilog',c:'tech'},
  /* --- SOFT SKILLS (BM + EN) --- */
  {t:'Leadership',c:'soft',alt:['Kepimpinan']},{t:'Communication',c:'soft',alt:['Komunikasi']},
  {t:'Problem Solving',c:'soft',alt:['Penyelesaian Masalah']},{t:'Teamwork',c:'soft',alt:['Kerja Berpasukan','Kerjasama']},
  {t:'Time Management',c:'soft',alt:['Pengurusan Masa']},{t:'Critical Thinking',c:'soft',alt:['Pemikiran Kritis']},
  {t:'Creativity',c:'soft',alt:['Kreativiti']},{t:'Adaptability',c:'soft',alt:['Kebolehsuaian']},
  {t:'Collaboration',c:'soft',alt:['Kolaborasi']},{t:'Negotiation',c:'soft',alt:['Rundingan']},
  {t:'Presentation',c:'soft',alt:['Pembentangan']},{t:'Public Speaking',c:'soft',alt:['Berucap Awam']},
  {t:'Customer Service',c:'soft',alt:['Khidmat Pelanggan']},{t:'Project Management',c:'soft',alt:['Pengurusan Projek']},
  {t:'Decision Making',c:'soft',alt:['Membuat Keputusan']},{t:'Conflict Resolution',c:'soft',alt:['Penyelesaian Konflik']},
  {t:'Emotional Intelligence',c:'soft',alt:['Kecerdasan Emosi']},{t:'Analytical Thinking',c:'soft',alt:['Pemikiran Analitik']},
  {t:'Attention to Detail',c:'soft',alt:['Teliti']},{t:'Work Ethic',c:'soft',alt:['Etika Kerja']},
  {t:'Mentoring',c:'soft',alt:['Bimbingan']},{t:'Stakeholder Management',c:'soft',alt:['Pengurusan Pihak Berkepentingan']},
  /* --- CERTIFICATIONS --- */
  {t:'PMP',c:'cert'},{t:'PRINCE2',c:'cert'},{t:'Six Sigma',c:'cert',alt:['Lean Six Sigma']},{t:'Scrum Master',c:'cert',alt:['CSM']},
  {t:'SAFe',c:'cert'},{t:'ITIL',c:'cert'},{t:'CISA',c:'cert'},{t:'CISM',c:'cert'},{t:'CISSP',c:'cert'},{t:'CEH',c:'cert'},
  {t:'CompTIA Security+',c:'cert'},{t:'CompTIA Network+',c:'cert'},{t:'CCNA',c:'cert'},{t:'CCNP',c:'cert'},
  {t:'AWS Certified',c:'cert',alt:['AWS Solutions Architect','AWS Certified Solutions Architect']},
  {t:'Azure Fundamentals',c:'cert',alt:['Azure Administrator']},{t:'Google Cloud Certified',c:'cert',alt:['GCP Professional']},
  {t:'Oracle Certified',c:'cert'},{t:'CKA',c:'cert',alt:['Kubernetes CKA']},{t:'TOGAF',c:'cert'},{t:'COBIT',c:'cert'},
  {t:'ACCA',c:'cert'},{t:'CPA',c:'cert'},{t:'CFA',c:'cert'},{t:'CIMA',c:'cert'},{t:'ICAEW',c:'cert'},{t:'MIA',c:'cert'},
  {t:'CMA',c:'cert'},{t:'FRM',c:'cert'},{t:'CIA',c:'cert'},{t:'HRDF',c:'cert',alt:['HRDCorp','HRD Corp']},
  {t:'CIDB',c:'cert',alt:['Green Card CIDB']},{t:'NIOSH',c:'cert'},{t:'ISO 9001',c:'cert'},{t:'ISO 27001',c:'cert'},
  {t:'ISO 14001',c:'cert'},{t:'OSHA',c:'cert'},{t:'CCA',c:'cert'},{t:'CBAP',c:'cert'}
];
const AI_DEGREES = ['PhD','Ph.D','Doktor','Doctorate','Master','Sarjana','Bachelor','Ijazah','Degree','Diploma','STPM','SPM','MUET','Sijil'];
const AI_LANGUAGES = [
  {label:'Bahasa Malaysia', rx:/bahasa\s*(malaysia|melayu)|\bBM\b|malay/i},
  {label:'English', rx:/\benglish\b|bahasa\s*inggeris|\bBI\b/i},
  {label:'Mandarin', rx:/mandarin|chinese|\bcina\b|中文|华语/i},
  {label:'Tamil', rx:/tamil|தமிழ்/i},
  {label:'Arabic', rx:/arabic|\barab\b|عربية/i}
];

/* ===== compiled skill matcher ===== */
let _aiSkillRx = null;
function aiSkillRx(){
  if(_aiSkillRx) return _aiSkillRx;
  _aiSkillRx = AI_SKILL_DB.map(function(s){
    const variants = [s.t].concat(s.alt||[]);
    const pat = variants.map(function(v){ return v.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); }).join('|');
    let rx;
    try { rx = new RegExp('(?<![A-Za-z0-9+#.])(?:'+pat+')(?![A-Za-z0-9+#.])','i'); }
    catch(e){ rx = new RegExp('(?:^|[^A-Za-z0-9+#.])(?:'+pat+')(?![A-Za-z0-9+#.])','i'); }
    return { t:s.t, c:s.c, rx:rx };
  });
  return _aiSkillRx;
}
function aiMatchSkills(text){
  const t = text||''; const seen={}; const out=[];
  aiSkillRx().forEach(function(s){ if(!seen[s.t] && s.rx.test(t)){ seen[s.t]=1; out.push({t:s.t,c:s.c}); } });
  return out;
}

/* ===== NLP utilities (browser equivalents of the proposed models) ===== */
function aiTokenize(s){ return (String(s||'').toLowerCase().match(/[a-z0-9+#.]+/g)||[]).filter(function(w){ return w.length>1; }); }
/* TF-IDF cosine similarity — browser stand-in for BGE-M3 semantic embeddings */
function aiTfidfCosine(a,b){
  const ta=aiTokenize(a), tb=aiTokenize(b);
  if(!ta.length||!tb.length) return 0;
  const fa={},fb={}; ta.forEach(function(w){fa[w]=(fa[w]||0)+1;}); tb.forEach(function(w){fb[w]=(fb[w]||0)+1;});
  const vocab={}; Object.keys(fa).forEach(function(w){vocab[w]=1;}); Object.keys(fb).forEach(function(w){vocab[w]=1;});
  let dot=0,na=0,nb=0;
  Object.keys(vocab).forEach(function(w){
    const df=(fa[w]?1:0)+(fb[w]?1:0);
    const idf=Math.log(1+2/df);
    const wa=(fa[w]||0)*idf, wb=(fb[w]||0)*idf;
    dot+=wa*wb; na+=wa*wa; nb+=wb*wb;
  });
  return (na&&nb)? dot/Math.sqrt(na*nb) : 0;
}
/* BM25 keyword scoring (Okapi BM25, single-doc) — browser stand-in for BM25S */
function aiBm25(queryText, docText){
  const k1=1.5, b=0.75;
  const d=aiTokenize(docText); const dl=d.length||1; const avgdl=120;
  const tf={}; d.forEach(function(w){tf[w]=(tf[w]||0)+1;});
  const q={}; aiTokenize(queryText).forEach(function(w){q[w]=1;});
  const terms=Object.keys(q); if(!terms.length) return 0;
  let score=0, max=0;
  terms.forEach(function(w){
    const f=tf[w]||0;
    const idf=Math.log(1+(d.length+0.5)/( (f?1:0.5) ));
    const norm=f*(k1+1)/(f+k1*(1-b+b*dl/avgdl));
    score+=idf*norm;
    max+=idf*( (3*(k1+1))/(3+k1) );
  });
  return max? Math.max(0,Math.min(1, score/max)) : 0;
}
/* small architecture badge */
function aiBadge(name){ return '<span class="ai-badge"><i class="fa-solid fa-gear"></i> Powered by '+name+'</span>'; }

/* ===== LAZY LOADERS (only fetch CDN libs on first real use) ===== */
let _pdfjsPromise=null;
function ensurePdfJs(){
  if(_pdfjsPromise) return _pdfjsPromise;
  _pdfjsPromise = import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.2.67/pdf.min.mjs')
    .then(function(mod){
      try{ mod.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.2.67/pdf.worker.min.mjs'; }catch(e){}
      window._pdfjs=mod; return mod;
    });
  return _pdfjsPromise;
}
let _jspdfPromise=null;
function ensureJsPdf(){
  if(_jspdfPromise) return _jspdfPromise;
  _jspdfPromise = new Promise(function(res,rej){
    if(window.jspdf){ res(window.jspdf); return; }
    const s=document.createElement('script');
    s.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    s.onload=function(){ res(window.jspdf); };
    s.onerror=function(){ rej(new Error('jsPDF load failed')); };
    document.head.appendChild(s);
  });
  return _jspdfPromise;
}

/* ===== GATED ENTRY POINTS (login required → modal) ===== */
/* showScreen() drives ASYNC React-Router navigation, so a target screen's DOM
   isn't mounted on the next line. __whenReady polls (via rAF) for an element to
   exist before acting — so deep-linking to a sub-tab from another screen lands
   on the right tab instead of the screen's default. Runs synchronously if the
   element already exists (no regression when already on the screen). */
function __whenReady(id, cb, tries){
  tries = tries || 0;
  if(document.getElementById(id)){ cb(); return; }
  if(tries > 60) return;                 // ~1s cap, then give up
  requestAnimationFrame(function(){ __whenReady(id, cb, tries + 1); });
}
function openCVParser(){
  requireAuth(function(){
    showScreen('seeker');
    __whenReady('seeker-cvparser', function(){
      showSubTab('seeker','cvparser');
      cvpWire();                           // attach the drop-zone + file-picker handlers
      ensurePdfJs().catch(function(){});   // warm the PDF engine for the pdf.js fallback
    });
  });
}
function openResumeBuilder(){
  requireAuth(function(){
    showScreen('seeker');
    __whenReady('seeker-resume', function(){
      showSubTab('seeker','resume');
      rbEnsureInit();
    });
  });
}

/* ===== Malaysia-context sample CV (for the "Guna Sampel" button) ===== */
const CVP_SAMPLE = `NUR ALIYA BINTI RAHMAN
Petaling Jaya, Selangor | nur.aliya@email.com | +60 12-345 6789 | linkedin.com/in/nuraliya-rahman

RINGKASAN PROFESIONAL
Software Engineer berpengalaman dengan rekod kukuh dalam pembangunan aplikasi web dan microservices. Mahir Python, Node.js dan infrastruktur awan.

PENGALAMAN KERJA
Senior Software Engineer — Grab Malaysia Sdn Bhd
Mar 2023 – Present
- Memimpin pasukan 5 jurutera membina microservices Node.js dan Go
- Meningkatkan kecekapan sistem pembayaran sebanyak 28%
- Melaksanakan saluran CI/CD menggunakan Docker dan Kubernetes

Software Engineer — Fintech Solutions Sdn Bhd
Jan 2021 – Feb 2023
- Membangunkan API REST menggunakan Python dan Django
- Mengurus pangkalan data PostgreSQL dengan 2 juta rekod

PENDIDIKAN
Ijazah Sarjana Muda Sains Komputer — Universiti Malaya
2017 – 2021 | CGPA 3.78

KEMAHIRAN
Python, JavaScript, TypeScript, React, Node.js, Go, Docker, Kubernetes, AWS, SQL, MongoDB, Leadership, Communication, Problem Solving, Teamwork

SIJIL
AWS Certified Solutions Architect, Scrum Master (CSM)

BAHASA
Bahasa Malaysia, English, Mandarin`;

/* ============================================================
   FEATURE 1 · AI CV PARSER  — Step A (ingest) + B (extract) + D (output)
   ============================================================ */
function cvpUseSample(){ document.getElementById('cvpText').value=CVP_SAMPLE; window._cvpPages=null; toast('Sampel resume dimuatkan'); }

/* ----- Step A: document ingestion (Docling/pypdf → PDF.js) ----- */
function cvpWire(){
  const drop=document.getElementById('cvpDrop'), file=document.getElementById('cvpFile');
  if(!drop||!file||drop._wired) return; drop._wired=true;
  drop.addEventListener('click', function(){ file.click(); });
  file.addEventListener('change', function(e){ if(e.target.files&&e.target.files[0]){ cvpHandleFile(e.target.files[0]); e.target.value=''; } });
  ['dragenter','dragover'].forEach(function(ev){ drop.addEventListener(ev,function(e){ e.preventDefault(); drop.classList.add('border-perkeso','bg-perkeso-light'); }); });
  ['dragleave','drop'].forEach(function(ev){ drop.addEventListener(ev,function(e){ e.preventDefault(); drop.classList.remove('border-perkeso','bg-perkeso-light'); }); });
  drop.addEventListener('drop', function(e){ const f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0]; if(f) cvpHandleFile(f); });
}
function cvpStepHTML(stage, meta){
  meta=meta||{};
  const steps=['Membaca dokumen…','Mengekstrak teks…','Menganalisis kandungan…'];
  let h='<div class="bg-slate-50 border border-slate-200 rounded-xl p-4"><div class="mb-2">'+aiBadge('Docling / pypdf')+'</div>';
  h+=steps.map(function(s,i){
    const st=i<stage?'done':(i===stage?'active':'todo');
    const ic=st==='done'?'<i class="fa-solid fa-circle-check text-green-500"></i>':st==='active'?'<i class="fa-solid fa-circle-notch spin text-perkeso"></i>':'<i class="fa-regular fa-circle text-slate-300"></i>';
    return '<div class="flex items-center gap-2 text-sm '+(st==='todo'?'text-slate-400':'text-slate-700')+' py-0.5">'+ic+'<span>'+s+'</span></div>';
  }).join('');
  if(meta.words!=null){
    h+='<div class="mt-3 grid grid-cols-3 gap-2 text-center">'
      +'<div class="bg-white rounded-lg py-1.5 border border-slate-100"><p class="text-[10px] text-slate-400 font-semibold">Halaman</p><p class="text-sm font-bold text-slate-700">'+meta.pages+'</p></div>'
      +'<div class="bg-white rounded-lg py-1.5 border border-slate-100"><p class="text-[10px] text-slate-400 font-semibold">Perkataan</p><p class="text-sm font-bold text-slate-700">'+meta.words.toLocaleString()+'</p></div>'
      +'<div class="bg-white rounded-lg py-1.5 border border-slate-100"><p class="text-[10px] text-slate-400 font-semibold">Aksara</p><p class="text-sm font-bold text-slate-700">'+meta.chars.toLocaleString()+'</p></div></div>';
  }
  return h+'</div>';
}
function cvpUploadToServer(file, canFallbackPdf){
  var prog=document.getElementById('cvpProgress');
  if(prog){ prog.classList.remove('hidden'); prog.innerHTML='<div class="text-center py-6"><i class="fa-solid fa-circle-notch spin text-perkeso text-2xl"></i><p class="text-sm text-slate-600 mt-3">AI membaca fail… (Docling · spaCy · SEA-LION)</p></div>'; }
  var out=document.getElementById('cvpOutput'); if(out) out.innerHTML='';   // clear any previous result while the new file is read
  var fd=new FormData(); fd.append('file', file);
  fetch('/api/ai/cv-parser-file', { method:'POST', body:fd })
    .then(function(r){ return r.json(); })
    .then(function(d){
      if(!d || d.error){
        if(canFallbackPdf){ cvpParsePdfClient(file); return; }   // PDF: try the in-browser reader
        if(prog) prog.innerHTML='<div class="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-600">'+((d&&d.error)||'Gagal membaca fail')+'</div>'; return;
      }
      window._cvpData=d; cvpRenderProfile(d);
      if(prog){ prog.classList.add('hidden'); prog.innerHTML=''; }   // clear the reading spinner — result panel now shows 'selesai'
      toast('AI mengekstrak '+((d.skills&&d.skills.length)||0)+' kemahiran · kekuatan CV '+(d.strength||0)+'%');
    })
    .catch(function(){
      if(canFallbackPdf){ cvpParsePdfClient(file); return; }
      if(prog) prog.innerHTML='<div class="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-600">Perkhidmatan AI tidak tersedia</div>';
    });
}
function cvpHandleFile(file){
  if(!isLoggedIn()){ requireAuth(function(){ cvpHandleFile(file); }); return; }
  var nm=(file.name||'').toLowerCase();
  var isPdf = /\.pdf$/.test(nm) || file.type==='application/pdf';
  var isDoc = /\.docx$/.test(nm);
  var isAudio = /\.(wav|mp3|m4a|ogg|flac|webm)$/.test(nm) || (file.type||'').indexOf('audio/')===0;
  if(!isPdf && !isDoc && !isAudio){ toast('Fail disokong: PDF, Word (.docx), atau audio suara'); return; }
  // ALL supported uploads go through the server's Layer 2 (Docling / pypdf / docx2txt / Whisper).
  // For PDFs we additionally allow an in-browser pdf.js fallback if the server is unavailable.
  cvpUploadToServer(file, isPdf);
}

/* In-browser PDF text extraction (pdf.js) — fast offline fallback for PDFs only. */
function cvpParsePdfClient(file){
  const prog=document.getElementById('cvpProgress');
  if(prog){ prog.classList.remove('hidden'); prog.innerHTML=cvpStepHTML(0,{}); }
  ensurePdfJs().then(function(lib){
    return file.arrayBuffer().then(function(buf){ return lib.getDocument({data:new Uint8Array(buf)}).promise; });
  }).then(function(pdf){
    let chain=Promise.resolve('');
    for(let i=1;i<=pdf.numPages;i++){ (function(n){ chain=chain.then(function(acc){ return pdf.getPage(n).then(function(pg){ return pg.getTextContent(); }).then(function(tc){ return acc+tc.items.map(function(it){ return it.str; }).join(' ')+'\n'; }); }); })(i); }
    return chain.then(function(text){ return {text:text, pages:pdf.numPages}; });
  }).then(function(res){
    document.getElementById('cvpText').value=res.text.replace(/[ \t]{2,}/g,' ').trim();
    window._cvpPages=res.pages;
    toast('PDF diekstrak — '+res.text.length.toLocaleString()+' aksara · '+res.pages+' halaman');
    cvpRunParse(true);
  }).catch(function(){
    if(prog) prog.innerHTML='<div class="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-600"><i class="fa-solid fa-triangle-exclamation mr-1"></i>Gagal membaca PDF. Sila tampal teks resume sebagai ganti.</div>';
  });
}

/* ----- Step B: structured extraction (spaCy → regex + keyword NER) ----- */
function cvpExtract(text){
  const lines=text.split(/\r?\n/);
  const firstLines=lines.map(function(l){ return l.trim(); }).filter(Boolean);
  const emailM=text.match(/[\w.+-]+@[\w-]+\.\w{2,}/);
  const phoneM=text.match(/(?:\+?60|0)[\s-]?[1-9][\d\s-]{7,10}/);
  const linkedinM=text.match(/linkedin\.com\/in\/[^\s|,)]+/i);
  /* name: first capitalised line of 2–4 word tokens, letters only */
  let name='Calon';
  for(let i=0;i<Math.min(6,firstLines.length);i++){
    const ln=firstLines[i];
    if(/@|\d|\||linkedin/i.test(ln)) continue;
    const w=ln.split(/\s+/);
    if(w.length>=2 && w.length<=4 && /^[A-Za-z][A-Za-z'.\/-]+(\s+[A-Za-z'.\/-]+){1,3}$/.test(ln)){ name=ln; break; }
  }
  const CITIES=['Kuala Lumpur','Petaling Jaya','Shah Alam','Cyberjaya','Putrajaya','Subang Jaya','Klang','Selangor','Pulau Pinang','Penang','Johor Bahru','Johor','Ipoh','Melaka','Kota Kinabalu','Kuching','Seremban','Kuantan','Alor Setar'];
  let location=''; for(let i=0;i<CITIES.length;i++){ if(new RegExp('\\b'+CITIES[i].replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i').test(text)){ location=CITIES[i]; break; } }
  /* education */
  const degRx=new RegExp('\\b(?:'+AI_DEGREES.map(function(d){return d.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}).join('|')+')\\b','i');
  const edu=[]; const eduSeen={};
  for(let i=0;i<lines.length;i++){
    const ln=lines[i].trim(); if(!ln) continue;
    if(/^[A-Z][A-Z\s]+$/.test(ln) && ln.split(/\s+/).length<=2) continue; /* skip section headers */
    if(degRx.test(ln)){
      let degree=ln, institution='';
      const p=ln.split(/\s[—–-]\s/);
      if(p.length>1){ degree=p[0].trim(); institution=p.slice(1).join(' — ').trim(); }
      else { for(let j=i+1;j<Math.min(i+3,lines.length);j++){ if(/universiti|university|kolej|college|politeknik|institut|akademi/i.test(lines[j])){ institution=lines[j].trim(); break; } } }
      let year=''; const ym=ln.match(/(?:19|20)\d{2}/g);
      if(ym) year=ym[ym.length-1];
      else { for(let j=i+1;j<Math.min(i+3,lines.length);j++){ const y=lines[j].match(/(?:19|20)\d{2}/g); if(y){ year=y[y.length-1]; break; } } }
      const key=degree.slice(0,40).toLowerCase(); if(eduSeen[key]) continue; eduSeen[key]=1;
      edu.push({degree:degree.slice(0,80), institution:institution.slice(0,80), year:year});
    }
  }
  edu.sort(function(a,b){ return (parseInt(b.year)||0)-(parseInt(a.year)||0); });
  /* experience via date ranges */
  const MON='(?:Jan|Feb|Mac|Mar|Apr|Mei|May|Jun|Jul|Ogos|Aug|Sept?|Okt|Oct|Nov|Dis|Dec)';
  const lineRange=new RegExp(MON+'[a-z]*\\.?\\s*\\d{4}\\s*[-–—]\\s*(?:Present|Kini|Sekarang|'+MON+'[a-z]*\\.?\\s*\\d{4}|\\d{4})','i');
  const NOW=new Date().getFullYear();
  const exp=[]; let totalYears=0;
  for(let i=0;i<lines.length;i++){
    const ln=lines[i].trim();
    if(lineRange.test(ln)){
      let title=''; for(let j=i-1;j>=0;j--){ if(lines[j].trim()){ title=lines[j].trim(); break; } }
      if(/^[A-Z][A-Z\s]+$/.test(title) && title.split(/\s+/).length<=2) title='';
      let company='';
      const parts=title.split(/\s[—–-]\s|\s+@\s+|\s+at\s+/i);
      if(parts.length>1){ title=parts[0].trim(); company=parts.slice(1).join(' ').trim(); }
      const yrs=(ln.match(/(?:19|20)\d{2}/g)||[]).map(Number);
      const start=yrs[0]||0; const end=/present|kini|sekarang/i.test(ln)?NOW:(yrs[1]||yrs[0]||0);
      if(start) totalYears+=Math.max(0,(end-start));
      exp.push({title:title||'Jawatan', company:company, period:ln.replace(/\s{2,}/g,' ')});
    }
  }
  /* fallback experience years from "X tahun/year" */
  let expYears=totalYears;
  if(!expYears){ const ym=text.match(/(\d+)\s*(?:\+)?\s*(?:tahun|years?)/i); expYears=ym?parseInt(ym[1]):exp.length*2; }
  expYears=Math.min(40, expYears);
  /* skills */
  const skills=aiMatchSkills(text);
  /* languages */
  const langs=AI_LANGUAGES.filter(function(l){ return l.rx.test(text); }).map(function(l){ return l.label; });
  /* education level */
  const tl=text.toLowerCase();
  let eduLevel=0;
  if(/phd|ph\.d|doktor|doctorate/.test(tl)) eduLevel=5;
  else if(/master|m\.sc|mba|sarjana(?!\s*muda)/.test(tl)) eduLevel=4;
  else if(/bachelor|sarjana muda|ijazah|degree/.test(tl)) eduLevel=3;
  else if(/diploma/.test(tl)) eduLevel=2;
  else if(/stpm|spm|sijil|certificate/.test(tl)) eduLevel=1;
  /* CV strength + tips */
  const email=emailM?emailM[0]:'', phone=phoneM?phoneM[0].replace(/\s+/g,' ').trim():'', linkedin=linkedinM?linkedinM[0]:'';
  let strength=28+Math.min(38,skills.length*2.4)+Math.min(16,expYears*4)+eduLevel*5+(email?3:0)+(phone?3:0)+(linkedin?4:0)+(exp.length?4:0);
  strength=Math.max(38,Math.min(100,Math.round(strength)));
  const tips=[];
  if(!linkedin) tips.push('Tambah pautan profil LinkedIn untuk meningkatkan keterlihatan.');
  if(skills.filter(function(s){return s.c==='soft';}).length<2) tips.push('Serlahkan kemahiran insaniah (cth: Kepimpinan, Komunikasi).');
  if(!skills.some(function(s){return s.c==='cert';})) tips.push('Senaraikan sijil profesional (cth: AWS, PMP, ACCA) jika ada.');
  if(exp.length<1) tips.push('Nyatakan pengalaman kerja dengan julat tarikh (cth: Jan 2022 – Kini).');
  if(strength>=85) tips.push('Profil kukuh — sedia untuk dipadankan dengan jawatan bergaji tinggi.');
  return { name:name, email:email, phone:phone, linkedin:linkedin, location:location,
    education:edu, experience:exp, skills:skills, langs:langs, expYears:expYears,
    eduLevel:eduLevel, strength:strength, tips:tips, text:text };
}

/* ----- Step D: structured profile card ----- */
function cvpInitials(name){ const p=(name||'').trim().split(/\s+/).filter(Boolean); return ((p[0]?p[0][0]:'')+(p[1]?p[1][0]:'')).toUpperCase()||'CV'; }
function cvpSkillCloud(skills){
  if(!skills.length) return '<span class="text-sm text-slate-400">Tiada kemahiran dikesan — tambah di bawah</span>';
  const order={tech:0,soft:1,cert:2};
  return skills.slice().sort(function(a,b){ return order[a.c]-order[b.c]; }).map(function(s){
    return '<span class="rb-tag ai-cat-'+s.c+' inline-flex items-center gap-1.5 font-medium rounded-md px-2.5 py-1 text-xs">'+escapeHtml(s.t)+'<button onclick="cvpRemoveSkill(\''+s.t.replace(/'/g,"")+'\')" class="opacity-60 hover:opacity-100" title="Buang kemahiran"><i class="fa-solid fa-xmark"></i></button></span>';
  }).join('');
}
/* parse-and-confirm: the user edits the extracted skills before saving */
function cvpRemoveSkill(t){
  if(!window._cvpData) return;
  window._cvpData.skills=window._cvpData.skills.filter(function(s){ return s.t!==t; });
  cvpRenderProfile(window._cvpData);
}
function cvpAddSkill(){
  const inp=document.getElementById('cvpAddSkillInput'); if(!inp||!window._cvpData) return;
  const v=inp.value.trim();
  if(v && !window._cvpData.skills.some(function(s){ return s.t.toLowerCase()===v.toLowerCase(); })) window._cvpData.skills.push({t:v,c:'tech'});
  inp.value=''; cvpRenderProfile(window._cvpData);
}
function cvpRenderProfile(d){
  const out=document.getElementById('cvpOutput');
  const tech=d.skills.filter(function(s){return s.c==='tech';}).length;
  const soft=d.skills.filter(function(s){return s.c==='soft';}).length;
  const cert=d.skills.filter(function(s){return s.c==='cert';}).length;
  const sCol=d.strength>=85?'text-green-600':d.strength>=65?'text-perkeso':'text-gold-dark';
  const sBar=d.strength>=85?'bar-green':d.strength>=65?'bar-blue':'bar-gold';
  let h='<div class="ai-reveal text-left w-full">';
  h+='<div class="flex items-center justify-between mb-4"><div class="flex items-center gap-2 text-green-600"><i class="fa-solid fa-circle-check"></i><span class="font-semibold text-sm">Ekstraksi AI selesai</span></div>'+aiBadge('spaCy')+'</div>';
  /* header */
  h+='<div class="flex items-center gap-4 pb-4 border-b border-slate-100">'
    +'<div class="w-16 h-16 rounded-full bg-gradient-to-br from-perkeso to-perkeso-dark text-white flex items-center justify-center text-xl font-bold shrink-0">'+cvpInitials(d.name)+'</div>'
    +'<div class="min-w-0"><h3 class="font-bold text-lg text-slate-800 truncate">'+escapeHtml(d.name)+'</h3>'
    +'<div class="text-xs text-slate-500 space-y-0.5 mt-1">'
    +(d.email?'<p><i class="fa-solid fa-envelope w-4 text-perkeso"></i> '+escapeHtml(d.email)+'</p>':'')
    +(d.phone?'<p><i class="fa-solid fa-phone w-4 text-perkeso"></i> '+escapeHtml(d.phone)+'</p>':'')
    +(d.linkedin?'<p><i class="fa-brands fa-linkedin w-4 text-perkeso"></i> '+escapeHtml(d.linkedin)+'</p>':'')
    +(d.location?'<p><i class="fa-solid fa-location-dot w-4 text-perkeso"></i> '+escapeHtml(d.location)+'</p>':'')
    +'</div></div></div>';
  /* quick stats */
  h+='<div class="grid grid-cols-3 gap-2 my-4 text-center">'
    +'<div class="bg-slate-50 rounded-lg p-2.5"><p class="text-lg font-extrabold text-perkeso">'+d.expYears+'</p><p class="text-[10px] text-slate-400 font-semibold uppercase">Thn Pengalaman</p></div>'
    +'<div class="bg-slate-50 rounded-lg p-2.5"><p class="text-lg font-extrabold text-perkeso">'+d.skills.length+'</p><p class="text-[10px] text-slate-400 font-semibold uppercase">Kemahiran</p></div>'
    +'<div class="bg-slate-50 rounded-lg p-2.5"><p class="text-lg font-extrabold text-perkeso">'+d.education.length+'</p><p class="text-[10px] text-slate-400 font-semibold uppercase">Kelayakan</p></div></div>';
  /* education timeline */
  if(d.education.length){
    h+='<p class="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-1.5 mt-4">Pendidikan</p><div class="space-y-2">'
      +d.education.map(function(e){ return '<div class="border-l-2 border-perkeso/30 pl-3"><p class="text-sm font-semibold text-slate-800">'+escapeHtml(e.degree)+'</p><p class="text-xs text-slate-500">'+escapeHtml(e.institution||'—')+(e.year?' · '+e.year:'')+'</p></div>'; }).join('')+'</div>';
  }
  /* experience timeline */
  if(d.experience.length){
    h+='<p class="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-1.5 mt-4">Pengalaman Kerja</p><div class="space-y-2">'
      +d.experience.map(function(x){ return '<div class="border-l-2 border-gold/40 pl-3"><p class="text-sm font-semibold text-slate-800">'+escapeHtml(x.title)+(x.company?' · '+escapeHtml(x.company):'')+'</p><p class="text-xs text-slate-500">'+escapeHtml(x.period)+'</p></div>'; }).join('')+'</div>';
  }
  /* skills cloud */
  h+='<div class="mt-4"><div class="flex items-center justify-between mb-1.5"><p class="text-[11px] font-bold uppercase tracking-wide text-slate-400">Kemahiran Diekstrak · semak &amp; betulkan</p>'
    +'<span class="text-[10px] text-slate-400">'+tech+' teknikal · '+soft+' insaniah · '+cert+' sijil</span></div>'
    +'<div class="flex flex-wrap gap-1.5">'+cvpSkillCloud(d.skills)+'</div>'
    +'<div class="flex gap-2 mt-2"><input id="cvpAddSkillInput" onkeydown="if(event.key===\'Enter\'){event.preventDefault();cvpAddSkill();}" placeholder="Tambah kemahiran &amp; tekan Enter" class="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-perkeso"><button onclick="cvpAddSkill()" class="bg-perkeso-light text-perkeso font-semibold rounded-lg px-3 text-sm">Tambah</button></div></div>';
  /* languages */
  if(d.langs.length){
    h+='<div class="mt-4"><p class="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-1.5">Bahasa</p><div class="flex flex-wrap gap-1.5">'
      +d.langs.map(function(l){ return '<span class="bg-perkeso-light text-perkeso font-medium rounded-md px-2.5 py-1 text-xs"><i class="fa-solid fa-language mr-1"></i>'+l+'</span>'; }).join('')+'</div></div>';
  }
  /* CV strength */
  h+='<div class="mt-5 bg-slate-50 rounded-xl p-4"><div class="flex items-center justify-between mb-1.5"><p class="text-sm font-semibold text-slate-700">Skor Kekuatan CV</p><p class="font-extrabold '+sCol+'">'+d.strength+'<span class="text-xs text-slate-400">/100</span></p></div>'
    +'<div class="h-2.5 rounded-full bg-slate-200 overflow-hidden"><div class="match-fill h-full '+sBar+' rounded-full" data-score="'+d.strength+'"></div></div>';
  if(d.tips.length){ h+='<ul class="mt-3 space-y-1 text-xs text-slate-600">'+d.tips.map(function(t){ return '<li class="flex gap-2"><i class="fa-solid fa-lightbulb text-gold-dark mt-0.5"></i><span>'+escapeHtml(t)+'</span></li>'; }).join('')+'</ul>'; }
  h+='</div>';
  /* parse-and-confirm note + apply button */
  h+='<div class="mt-4 bg-perkeso-light border border-perkeso/20 rounded-lg p-2.5 text-[12px] text-perkeso"><i class="fa-solid fa-circle-check mr-1"></i>Semak &amp; betulkan data yang diekstrak di atas, kemudian sahkan untuk simpan ke profil anda.</div>';
  h+='<button onclick="cvpApplyToProfile()" class="mt-2 w-full bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-lg py-2.5 transition"><i class="fa-solid fa-user-check mr-1.5"></i>Sahkan &amp; Guna untuk Profil Saya</button>';
  h+='</div>';
  out.innerHTML=h;
  out.classList.remove('items-center','justify-center','text-center');
  requestAnimationFrame(function(){ requestAnimationFrame(function(){ document.querySelectorAll('#cvpOutput .match-fill').forEach(function(b){ b.style.width=b.getAttribute('data-score')+'%'; }); }); });
}

/* ============================================================
   FEATURE 1 · AI CV PARSER — Step C (match scoring, LightGBM layer)
   ============================================================ */
const CVP_UPSKILL={ /* short training suggestions per missing skill (Malaysia context) */
  'AWS':'AWS Certified Cloud Practitioner — subsidi HRD Corp',
  'Azure':'Microsoft Azure Fundamentals (AZ-900)',
  'Docker':'Docker & Kubernetes Bootcamp — MDEC',
  'Kubernetes':'CKA Prep — Linux Foundation',
  'Python':'Python for Data — Coursera (subsidi SIP)',
  'SQL':'SQL Essentials — DataCamp',
  'Power BI':'Power BI for Analysts — Microsoft Learn',
  'Leadership':'Program Kepimpinan Eksekutif — Talent Corp',
  'Machine Learning':'Google ML Crash Course',
  'ERP Systems':'SAP Fundamentals — openSAP'
};
function cvpUpskillFor(name){ return CVP_UPSKILL[name] || ('Kursus '+name+' — cari di portal latihan HRD Corp'); }

function cvpBuildMatchPanel(d){
  const wrap=document.getElementById('cvpMatchWrap'); if(!wrap) return;
  const opts=JOBS.map(function(j){ return '<option value="'+j.id+'">'+escapeHtml(j.title)+' · '+escapeHtml(j.company)+'</option>'; }).join('');
  wrap.classList.remove('hidden');
  wrap.innerHTML='<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">'
    +'<div class="flex items-start justify-between flex-wrap gap-3 mb-4"><div><h3 class="font-bold text-lg text-slate-800">Padankan CV dengan Jawatan</h3><p class="text-sm text-slate-500">Skor padanan boleh diaudit — formula berwajaran, sama input sama skor.</p></div>'+aiBadge('LightGBM')+'</div>'
    +'<div class="flex flex-col sm:flex-row gap-2 mb-3">'
    +'<select id="cvpJobSel" onchange="cvpToggleCustom()" class="flex-1 border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-perkeso">'+opts+'<option value="custom">✎ Tampal deskripsi kerja sendiri…</option></select>'
    +'<button onclick="cvpMatchRun()" class="bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-xl px-6 py-2.5 transition flex items-center justify-center gap-2 shrink-0"><i class="fa-solid fa-gauge-high text-gold"></i> Kira Padanan AI</button></div>'
    +'<textarea id="cvpJobText" rows="5" placeholder="Tampal deskripsi kerja (job description) di sini…" class="hidden w-full border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-perkeso resize-none mb-3"></textarea>'
    +'<div id="cvpMatchResult"></div></div>';
}
function cvpToggleCustom(){
  const sel=document.getElementById('cvpJobSel'), ta=document.getElementById('cvpJobText');
  ta.classList.toggle('hidden', sel.value!=='custom');
}
function cvpJobToJD(){
  const sel=document.getElementById('cvpJobSel'); const v=sel.value;
  if(v==='custom'){
    const txt=document.getElementById('cvpJobText').value.trim();
    const m=txt.match(/(\d+)\s*(?:\+)?\s*(?:tahun|years?)/i);
    let lvl=0; const tl=txt.toLowerCase();
    if(/phd|doktor/.test(tl))lvl=5; else if(/master|sarjana(?!\s*muda)/.test(tl))lvl=4; else if(/bachelor|ijazah|degree|sarjana muda/.test(tl))lvl=3; else if(/diploma/.test(tl))lvl=2; else lvl=3;
    return { title:'Deskripsi Kerja Tersuai', company:'', text:txt, expNeed:m?parseInt(m[1]):3, eduLevel:lvl, skills:aiMatchSkills(txt) };
  }
  const job=JOBS.find(function(j){ return String(j.id)===String(v); })||JOBS[0];
  const t=(job.title+' '+job.skills.join(', ')+' '+job.company+' '+job.loc+' '+job.mode);
  const tl=job.title.toLowerCase();
  const need=/senior|lead|manager|pengurus|principal|head/.test(tl)?5:/junior|associate|intern|graduan|kemasukan/.test(tl)?1:3;
  return { title:job.title, company:job.company, text:t, expNeed:need, eduLevel:3, skills:aiMatchSkills(job.skills.join(', ')+' '+job.title) };
}
function cvpComputeMatch(cv, jd){
  const cvSet={}; cv.skills.forEach(function(s){ cvSet[s.t.toLowerCase()]=1; });
  const jdSkills=jd.skills.length?jd.skills:aiMatchSkills(jd.text);
  const matched=[], missing=[];
  jdSkills.forEach(function(s){ (cvSet[s.t.toLowerCase()]?matched:missing).push(s); });
  const skillPct=jdSkills.length? matched.length/jdSkills.length*100 : (cv.skills.length?65:0);
  const expFit=Math.max(0,Math.min(100, cv.expYears/Math.max(1,jd.expNeed)*100));
  const eduFit=cv.eduLevel>=jd.eduLevel?100:Math.round(cv.eduLevel/Math.max(1,jd.eduLevel)*100);
  const bm=aiBm25(jd.text, cv.text)*100;
  const semantic=aiTfidfCosine(cv.text, jd.text)*100;
  const score=Math.round(skillPct*0.40 + expFit*0.25 + eduFit*0.20 + bm*0.15);
  return { score:Math.max(0,Math.min(100,score)), skillPct:Math.round(skillPct), expFit:Math.round(expFit),
    eduFit:Math.round(eduFit), bm:Math.round(bm), semantic:Math.round(semantic), matched:matched, missing:missing, jdCount:jdSkills.length };
}
function cvpRing(score){
  const R=52, C=2*Math.PI*R;
  const col=score>=80?'#22c55e':score>=60?'#005BAA':'#F4A800';
  return '<svg viewBox="0 0 140 140" class="w-32 h-32 shrink-0">'
    +'<circle cx="70" cy="70" r="52" fill="none" stroke="#e2e8f0" stroke-width="12"/>'
    +'<circle id="cvpRingFg" class="cvp-ring-fg" cx="70" cy="70" r="52" fill="none" stroke="'+col+'" stroke-width="12" stroke-linecap="round" stroke-dasharray="'+C.toFixed(1)+'" stroke-dashoffset="'+C.toFixed(1)+'" transform="rotate(-90 70 70)"/>'
    +'<text x="70" y="68" text-anchor="middle" font-size="30" font-weight="800" fill="'+col+'">'+score+'</text>'
    +'<text x="70" y="90" text-anchor="middle" font-size="12" font-weight="600" fill="#94a3b8">% Padan</text></svg>';
}
function cvpBar(label, val, tier, weight){
  const cls=tier==='green'?'bar-green':tier==='gold'?'bar-gold':'bar-blue';
  return '<div class="mb-2.5"><div class="flex justify-between text-xs mb-1"><span class="font-medium text-slate-600">'+label+' <span class="text-slate-400">('+weight+')</span></span><span class="font-bold text-slate-700">'+val+'%</span></div>'
    +'<div class="h-2 rounded-full bg-slate-100 overflow-hidden"><div class="match-fill h-full '+cls+' rounded-full" data-score="'+val+'"></div></div></div>';
}
function cvpMatchRun(){
  if(!window._cvpData){ toast('Sila analisis CV dahulu'); return; }
  const sel=document.getElementById('cvpJobSel');
  if(sel.value==='custom' && !document.getElementById('cvpJobText').value.trim()){ toast('Sila tampal deskripsi kerja'); return; }
  const res=document.getElementById('cvpMatchResult');
  res.innerHTML='<div class="text-center py-8"><i class="fa-solid fa-circle-notch spin text-perkeso text-2xl"></i><p class="text-sm text-slate-500 mt-2">Enjin LightGBM mengira skor berwajaran…</p></div>';
  setTimeout(function(){
    const jd=cvpJobToJD();
    const m=cvpComputeMatch(window._cvpData, jd);
    const tier=m.score>=80?'green':m.score>=60?'blue':'gold';
    let h='<div class="bg-slate-50 rounded-xl p-4"><div class="flex flex-col sm:flex-row items-center gap-5">'+cvpRing(m.score)
      +'<div class="flex-1 w-full"><p class="text-sm font-semibold text-slate-700 mb-1">'+escapeHtml(jd.title)+(jd.company?' · '+escapeHtml(jd.company):'')+'</p>'
      +cvpBar('Pertindihan Kemahiran', m.skillPct, m.skillPct>=70?'green':m.skillPct>=45?'blue':'gold','40%')
      +cvpBar('Kesesuaian Pengalaman', m.expFit, m.expFit>=70?'green':'blue','25%')
      +cvpBar('Kelayakan Pendidikan', m.eduFit, m.eduFit>=70?'green':'blue','20%')
      +cvpBar('Kata Kunci BM25', m.bm, m.bm>=50?'green':'gold','15%')
      +'</div></div>'
      +'<p class="text-[11px] text-slate-400 mt-2 text-center sm:text-left"><i class="fa-solid fa-circle-info mr-1"></i>skor = kemahiran×0.40 + pengalaman×0.25 + pendidikan×0.20 + BM25×0.15 · keserasian semantik (BGE-M3): '+m.semantic+'%</p></div>';
    /* matched / missing */
    h+='<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">';
    h+='<div><p class="text-[11px] font-bold uppercase tracking-wide text-green-700 mb-1.5"><i class="fa-solid fa-circle-check mr-1"></i>Kemahiran Sepadan ('+m.matched.length+')</p><div class="flex flex-wrap gap-1.5">'
      +(m.matched.length?m.matched.map(function(s){ return '<span class="bg-green-100 text-green-700 font-medium rounded-md px-2.5 py-1 text-xs">'+escapeHtml(s.t)+'</span>'; }).join(''):'<span class="text-xs text-slate-400">Tiada lagi</span>')+'</div></div>';
    h+='<div><p class="text-[11px] font-bold uppercase tracking-wide text-red-600 mb-1.5"><i class="fa-solid fa-circle-xmark mr-1"></i>Jurang Kemahiran ('+m.missing.length+')</p><div class="space-y-1.5">'
      +(m.missing.length?m.missing.map(function(s){ return '<div class="flex items-center justify-between gap-2 bg-red-50 border border-red-100 rounded-lg px-2.5 py-1.5"><span class="text-xs font-medium text-red-700">'+escapeHtml(s.t)+'</span><button onclick="toast(\''+escapeHtml(cvpUpskillFor(s.t)).replace(/'/g,"\\'")+'\')" class="text-[10px] font-bold text-perkeso bg-white border border-perkeso/30 rounded-full px-2 py-0.5 hover:bg-perkeso-light whitespace-nowrap"><i class="fa-solid fa-graduation-cap mr-1"></i>Cadangan Upskill</button></div>'; }).join(''):'<span class="text-xs text-slate-400">Tiada jurang — padanan sempurna!</span>')+'</div></div>';
    h+='</div>';
    res.innerHTML=h;
    requestAnimationFrame(function(){ requestAnimationFrame(function(){
      const fg=document.getElementById('cvpRingFg');
      if(fg){ const R=52,C=2*Math.PI*R; fg.style.strokeDashoffset=(C*(1-m.score/100)).toFixed(1); }
      res.querySelectorAll('.match-fill').forEach(function(b){ b.style.width=b.getAttribute('data-score')+'%'; });
    }); });
    toast('Skor padanan AI: '+m.score+'% · '+m.matched.length+' sepadan, '+m.missing.length+' jurang');
  },1500);
}

/* ----- one-click: apply parsed CV to the user's saved profile ----- */
function cvpApplyToProfile(){
  const d=window._cvpData; if(!d){ return; }
  const u=currentUser();
  if(u){
    u.profile=u.profile||{};
    u.profile.skills=d.skills.map(function(s){ return s.t; }).slice(0,15);
    if(d.location) u.location=d.location;
    if(d.phone && !u.phone) u.phone=d.phone;
    u.profile.experience=d.expYears>=10?'10+ tahun':d.expYears>=5?'5–10 tahun':d.expYears>=3?'3–5 tahun':d.expYears>=1?'1–3 tahun':'Pelajar / Graduan Baharu';
    u.profile.cvParsed={ name:d.name, strength:d.strength, skills:u.profile.skills, parsedAt:new Date().toISOString() };
    saveUser(u); lsSet(LS_SESSION,u);
    if(typeof renderNavUser==='function') renderNavUser();
  }
  /* reflect into the visible Match tab sidebar */
  const ps=document.getElementById('profileSkills');
  if(ps) ps.innerHTML=d.skills.slice(0,6).map(function(s){ return '<span class="bg-perkeso-light text-perkeso font-medium rounded-md px-2.5 py-1 text-xs">'+escapeHtml(s.t)+'</span>'; }).join('');
  const pct=document.getElementById('profilePct'), bar=document.getElementById('profileBar');
  if(pct) pct.textContent=Math.min(99,d.strength+8)+'%'; if(bar) bar.style.width=Math.min(99,d.strength+8)+'%';
  toast('Profil dikemas kini dengan '+d.skills.length+' kemahiran daripada CV');
  showSubTab('seeker','match');
  if(typeof runJobMatch==='function') runJobMatch();
}

/* ============================================================
   FEATURE 2 · AI RESUME BUILDER — 5-step wizard
   ============================================================ */
let RB=null;
const RB_STEPS=['Maklumat Peribadi','Ringkasan','Pengalaman','Pendidikan & Kemahiran','Pratonton'];
const RB_MONTHS=['Jan','Feb','Mac','Apr','Mei','Jun','Jul','Ogos','Sep','Okt','Nov','Dis'];
const RB_CITIES=['Kuala Lumpur','Selangor','Pulau Pinang','Johor Bahru','Kota Kinabalu','Kuching','Other'];
const RB_TITLES=['Software Engineer','Data Analyst','Data Scientist','Finance Executive','Akauntan','Pengurus Projek','Marketing Executive','Jururawat','Mechanical Engineer','Graphic Designer','HR Executive','Business Analyst','Customer Success Executive'];
function rbYears(){ const n=new Date().getFullYear(); const a=[]; for(let y=n;y>=1985;y--) a.push(y); return a; }

function rbDefault(){
  const u=(typeof currentUser==='function'?currentUser():null)||{};
  return { step:1, lang:'BM', template:'moden',
    p:{ name:u.fullName||'', email:u.email||'', phone:u.phone||'', linkedin:'', location:(u.location&&RB_CITIES.indexOf(u.location)>=0?u.location:'Kuala Lumpur'), title:'' },
    summary:'',
    exp:[{company:'',title:'',startM:'Jan',startY:'',endM:'',endY:'',current:false,resp:''}],
    edu:[{institution:'',degree:'',field:'',year:'',cgpa:''}],
    skills:(u.profile&&u.profile.skills?u.profile.skills.slice(0,8):[]),
    certs:[''] };
}
function rbEnsureInit(){ if(!RB) RB=rbDefault(); rbRender(); }
function rbExpYears(){ const NOW=new Date().getFullYear(); let t=0; RB.exp.forEach(function(e){ const s=parseInt(e.startY)||0; const en=e.current?NOW:(parseInt(e.endY)||s); if(s) t+=Math.max(0,en-s); }); return t||1; }
function rbTopSkills(n){ if(RB.skills.length) return RB.skills.slice(0,n); const c=(typeof categoryOf==='function')?categoryOf(RB.p.title||''):'default'; return (CAT_SKILLS[c]||CAT_SKILLS.default).slice(0,n); }

/* ---------- render shell ---------- */
function rbRender(){
  const root=document.getElementById('rbRoot'); if(!root) return;
  let bodies=[rbStep1,rbStep2,rbStep3,rbStep4,rbStep5];
  root.innerHTML=rbHeader()+'<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">'+bodies[RB.step-1]()+'</div>'+rbNav();
  if(RB.step===4){ rbRenderSkillTags(); }
  if(RB.step===5){ rbRenderPreview(); }
}
function rbHeader(){
  const pills=RB_STEPS.map(function(lbl,i){
    const n=i+1, st=n<RB.step?'done':n===RB.step?'active':'todo';
    const cls=st==='active'?'bg-perkeso text-white':st==='done'?'bg-perkeso-light text-perkeso':'bg-slate-100 text-slate-400';
    const ic=st==='done'?'<i class="fa-solid fa-check mr-1"></i>':'<span class="font-bold mr-1">'+n+'</span>';
    return '<button onclick="rbGoStep('+n+')" class="rb-step-dot shrink-0 flex items-center '+cls+' rounded-full px-3 py-1.5 text-xs font-semibold transition">'+ic+'<span class="hidden sm:inline">'+lbl+'</span></button>';
  }).join('<i class="fa-solid fa-chevron-right text-slate-300 text-[10px] self-center shrink-0"></i>');
  return '<div class="mb-5"><div class="flex items-center justify-between flex-wrap gap-2 mb-3"><div><h2 class="text-2xl font-bold text-slate-800">Bina Resume AI</h2><p class="text-slate-500 text-sm">Wizard 5 langkah — AI bantu jana ringkasan, tanggungjawab &amp; PDF profesional.</p></div></div>'
    +'<div class="flex items-center gap-1.5 overflow-x-auto pb-1">'+pills+'</div></div>';
}
function rbNav(){
  return '<div class="flex items-center justify-between mt-5">'
    +(RB.step>1?'<button onclick="rbPrev()" class="text-sm font-semibold text-slate-600 border border-slate-200 hover:bg-slate-50 rounded-xl px-5 py-2.5 transition"><i class="fa-solid fa-arrow-left mr-1.5"></i>Kembali</button>':'<span></span>')
    +(RB.step<5?'<button onclick="rbNext()" class="bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-xl px-6 py-2.5 transition">Seterusnya <i class="fa-solid fa-arrow-right ml-1.5"></i></button>':'<span class="text-xs text-slate-400 font-medium"><i class="fa-solid fa-circle-check text-green-500 mr-1"></i>Resume sedia — muat turun di bawah</span>')
    +'</div>';
}
function rbGoStep(n){ if(n<1||n>5) return; RB.step=n; rbRender(); }
function rbNext(){ if(RB.step===1 && !RB.p.name.trim()){ toast('Sila masukkan nama penuh'); return; } if(RB.step<5){ RB.step++; rbRender(); } }
function rbPrev(){ if(RB.step>1){ RB.step--; rbRender(); } }
function rbLabel(t){ return '<label class="text-xs font-semibold text-slate-500 uppercase tracking-wide">'+t+'</label>'; }
function rbInput(path,val,ph,type){ return '<input type="'+(type||'text')+'" value="'+escapeHtml(val||'')+'" placeholder="'+(ph||'')+'" oninput="rbSet(\''+path+'\',this.value)" class="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-perkeso">'; }
function rbSet(path,val){
  const parts=path.split('.'); let o=RB;
  for(let i=0;i<parts.length-1;i++){ const k=parts[i]; o = /^\d+$/.test(k)?o[parseInt(k)]:o[k]; }
  let last=parts[parts.length-1]; if(/^\d+$/.test(last)) last=parseInt(last); o[last]=val;
  if(RB.step===5) rbRenderPreview();
}

/* ---------- STEP 1 · Personal ---------- */
function rbStep1(){
  const cityOpts=RB_CITIES.map(function(c){ return '<option'+(RB.p.location===c?' selected':'')+'>'+c+'</option>'; }).join('');
  const titleOpts=RB_TITLES.map(function(t){ return '<option value="'+escapeHtml(t)+'">'; }).join('');
  return '<h3 class="font-bold text-slate-800 mb-4">Maklumat Peribadi</h3><div class="grid grid-cols-1 sm:grid-cols-2 gap-4">'
    +'<div>'+rbLabel('Nama Penuh *')+rbInput('p.name',RB.p.name,'cth: Nur Aliya binti Rahman')+'</div>'
    +'<div>'+rbLabel('Jawatan Profesional')+'<input list="rbTitleList" value="'+escapeHtml(RB.p.title)+'" oninput="rbSet(\'p.title\',this.value)" placeholder="cth: Software Engineer" class="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-perkeso"><datalist id="rbTitleList">'+titleOpts+'</datalist></div>'
    +'<div>'+rbLabel('E-mel')+rbInput('p.email',RB.p.email,'nama@email.com','email')+'</div>'
    +'<div>'+rbLabel('Telefon')+rbInput('p.phone',RB.p.phone,'+60 12-345 6789','tel')+'</div>'
    +'<div>'+rbLabel('LinkedIn')+rbInput('p.linkedin',RB.p.linkedin,'linkedin.com/in/nama')+'</div>'
    +'<div>'+rbLabel('Lokasi')+'<select onchange="rbSet(\'p.location\',this.value)" class="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-perkeso bg-white">'+cityOpts+'</select></div>'
    +'</div>';
}

/* ---------- STEP 2 · Summary (SEA-LION v4) ---------- */
function rbStep2(){
  return '<div class="flex items-start justify-between flex-wrap gap-2 mb-4"><h3 class="font-bold text-slate-800">Ringkasan Profesional</h3>'+aiBadge('SEA-LION v4')+'</div>'
    +'<div class="flex items-center gap-2 mb-3"><span class="text-xs text-slate-500">Bahasa output:</span>'
    +'<div class="inline-flex rounded-lg border border-slate-200 overflow-hidden text-xs font-semibold">'
    +'<button onclick="RB.lang=\'BM\';rbRender()" class="px-3 py-1.5 '+(RB.lang==='BM'?'bg-perkeso text-white':'text-slate-600')+'">BM</button>'
    +'<button onclick="RB.lang=\'EN\';rbRender()" class="px-3 py-1.5 '+(RB.lang==='EN'?'bg-perkeso text-white':'text-slate-600')+'">EN</button></div></div>'
    +'<textarea id="rbSummary" rows="5" oninput="RB.summary=this.value" placeholder="Tulis ringkasan profesional anda, atau jana dengan AI…" class="w-full border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-perkeso resize-none">'+escapeHtml(RB.summary)+'</textarea>'
    +'<div id="rbSummaryStatus" class="hidden text-sm text-perkeso mt-2 flex items-center gap-2"><i class="fa-solid fa-circle-notch spin"></i> SEA-LION v4 menjana ringkasan…</div>'
    +'<button id="rbGenSummaryBtn" onclick="rbGenSummary()" class="mt-3 bg-gold hover:bg-gold-dark text-perkeso-darker font-bold rounded-xl px-5 py-2.5 text-sm transition flex items-center gap-2"><i class="fa-solid fa-wand-magic-sparkles"></i> Jana Dengan AI</button>'
    +'<p class="text-xs text-slate-400 mt-2">AI menggunakan jawatan + kemahiran anda untuk merangka ringkasan 3-ayat.</p>';
}
function rbGenSummary(){
  // Loading feedback: reveal the "menjana…" status line + put a spinner in the button.
  var st=document.getElementById('rbSummaryStatus'); if(st) st.classList.remove('hidden');
  var btn=document.getElementById('rbGenSummaryBtn');
  if(btn){ btn.disabled=true; btn.classList.add('opacity-60','pointer-events-none'); btn.innerHTML='<i class="fa-solid fa-circle-notch spin"></i> Menjana…'; }
  import('../api/aiClient.js').then(function(api){
    return api.postJson('/api/ai/resume-writer', { section:'summary', lang:(RB.lang||'BM'),
      profile:{ name:RB.p.name, title:RB.p.title, skills:rbTopSkills(6) } });
  }).then(function(d){
    if(d && d.text){ RB.summary=d.text; rbRender(); toast('SEA-LION v4 menjana ringkasan'); }
    else { RB.summary=rbBuildSummary(); rbRender(); }   // rbRender() rebuilds the step (status hidden, button reset)
  }).catch(function(){ RB.summary=rbBuildSummary(); rbRender(); });  // offline fallback
}
function rbBuildSummary(){
  const title=RB.p.title||(RB.lang==='BM'?'profesional':'professional');
  const X=rbExpYears();
  const sk=rbTopSkills(3); const s1=sk[0]||'', s2=sk[1]||'', s3=sk[2]||'';
  const cat=(typeof categoryOf==='function')?categoryOf(title):'default';
  const isMgmt=/manager|pengurus|ketua|head|lead|director|principal/i.test(title);
  const isEntry=/junior|graduan|intern|pelatih|fresh|kemasukan|trainee/i.test(title) || X<=1;
  const domBM={finance:'kewangan & perakaunan',data:'data & analitik',software:'pembangunan perisian',nurse:'penjagaan kesihatan',marketing:'pemasaran & jenama',default:'bidang anda'}[cat];
  const domEN={finance:'finance & accounting',data:'data & analytics',software:'software development',nurse:'healthcare',marketing:'marketing & branding',default:'your field'}[cat];
  const degree=RB.edu[0]&&RB.edu[0].degree?RB.edu[0].degree:(RB.lang==='BM'?'pengajian':'studies');
  const field=RB.edu[0]&&RB.edu[0].field?RB.edu[0].field:(RB.lang==='BM'?domBM:domEN);
  if(RB.lang==='EN'){
    if(isEntry) return 'A motivated graduate with a background in '+degree+' specialising in '+field+'. Equipped with skills in '+(s1||'core competencies')+' and '+(s2||'collaboration')+', and a strong drive to grow as a '+title+'. Ready to contribute fresh ideas, energy, and a solid work ethic to a forward-thinking organisation.';
    if(isMgmt) return 'An experienced leader with '+X+' years of proven performance in '+domEN+'. Skilled at leading cross-functional teams, driving growth, and delivering measurable results. Strong command of '+(s1||'strategy')+', '+(s2||'stakeholder management')+', and operational excellence.';
    return 'A dedicated '+title+' with '+X+' years of experience in '+domEN+'. Proficient in '+(s1||'core tools')+', '+(s2||'analysis')+', and '+(s3||'problem solving')+', with a commitment to accuracy and continuous improvement. Eager to contribute to the success and growth of a results-driven organisation.';
  }
  if(isEntry) return 'Graduan bersemangat tinggi dengan latar belakang '+degree+' dalam bidang '+field+'. Dilengkapi kemahiran '+(s1||'teras')+' dan '+(s2||'kerja berpasukan')+' serta keinginan kuat untuk berkembang sebagai '+title+'. Bersedia menyumbang idea baharu, tenaga dan etika kerja yang kukuh kepada organisasi.';
  if(isMgmt) return 'Pemimpin berpengalaman '+X+' tahun dengan rekod prestasi terbukti dalam '+domBM+'. Berkebolehan memimpin pasukan merentas fungsi, memacu pertumbuhan dan menyampaikan hasil yang boleh diukur. Mahir dalam '+(s1||'strategi')+', '+(s2||'pengurusan pihak berkepentingan')+' serta kecemerlangan operasi.';
  return 'Seorang '+title+' berdedikasi dengan '+X+' tahun pengalaman dalam '+domBM+'. Berkemahiran dalam '+(s1||'alat teras')+', '+(s2||'analisis')+' dan '+(s3||'penyelesaian masalah')+', dengan komitmen terhadap ketepatan dan penambahbaikan berterusan. Berupaya menyumbang kepada kejayaan dan pertumbuhan organisasi.';
}

/* ---------- STEP 3 · Experience (repeatable + AI bullets) ---------- */
function rbStep3(){
  let h='<div class="flex items-start justify-between flex-wrap gap-2 mb-4"><h3 class="font-bold text-slate-800">Pengalaman Kerja</h3>'+aiBadge('SEA-LION v4')+'</div>';
  h+=RB.exp.map(function(e,i){ return rbExpBlock(e,i); }).join('');
  h+='<button onclick="rbAddExp()" class="mt-2 text-sm font-semibold text-perkeso border border-perkeso/30 hover:bg-perkeso-light rounded-lg px-4 py-2 transition"><i class="fa-solid fa-plus mr-1.5"></i>Tambah Pengalaman</button>';
  return h;
}
function rbMonthSel(path,val){ return '<select onchange="rbSet(\''+path+'\',this.value)" class="border border-slate-200 rounded-lg px-2 py-2 text-sm outline-none focus:border-perkeso bg-white"><option value="">Bulan</option>'+RB_MONTHS.map(function(m){ return '<option'+(val===m?' selected':'')+'>'+m+'</option>'; }).join('')+'</select>'; }
function rbYearSel(path,val){ return '<select onchange="rbSet(\''+path+'\',this.value)" class="border border-slate-200 rounded-lg px-2 py-2 text-sm outline-none focus:border-perkeso bg-white"><option value="">Tahun</option>'+rbYears().map(function(y){ return '<option'+(String(val)===String(y)?' selected':'')+'>'+y+'</option>'; }).join('')+'</select>'; }


/* ============================================================================
   ====  REACT MIGRATION LAYER  ===============================================
   Everything below this banner was added or reconstructed during the
   HTML -> React + Express migration. The original demo's source HTML was
   TRUNCATED (it ended mid-function inside rbExpBlock), so the handlers in the
   "RECONSTRUCTED" section did not exist in the source and were rebuilt from
   the CSS / markup contracts already present in the file. The original demo
   logic above this banner is preserved verbatim.
   ============================================================================ */

/* ----------------------------------------------------------------------------
   ROUTER BRIDGE
   The original SPA toggled `.screen.active` via showScreen(). Under React
   Router each screen is its own route, so showScreen() now drives navigation.
   <NavBridge> (App.jsx) assigns window.__perkesoNav = useNavigate().
   --------------------------------------------------------------------------*/
let __pendingSeekerQuery = null;

function showScreen(id) {
  const path = (id === 'home') ? '/' : '/' + id;
  // Keep the floating BotCounsellor bubble hidden on the chat screen
  const bubble = document.getElementById('botBubble');
  if (bubble) bubble.style.display = (id === 'chat') ? 'none' : 'flex';
  if (typeof window.__perkesoNav === 'function') {
    window.__perkesoNav(path);
  } else {
    window.location.hash = path; // fallback before the bridge mounts
  }
}

/* Sync the persistent header's active-tab underline + scroll on every route
   change. Called by <NavBridge> with the current screen id. */
function syncChrome(id) {
  document.querySelectorAll('.nav-tab').forEach(function (t) {
    t.classList.toggle('nav-active', t.getAttribute('data-target') === id);
  });
  const bubble = document.getElementById('botBubble');
  if (bubble) bubble.style.display = (id === 'chat') ? 'none' : 'flex';
  try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch (e) {}
}

/* homeQuickSearch — original chained showScreen+showSubTab+runJobMatch
   synchronously; under the router the seeker screen mounts asynchronously, so
   we stash the query and let initSeeker() run the match once mounted. */
function homeQuickSearch() {
  const el = document.getElementById('homeSearch');
  __pendingSeekerQuery = (el && el.value.trim()) ? el.value.trim() : '';
  // carry the home smart-filter chips into the seeker filter sheet
  const gv = function (id) { const e = document.getElementById(id); return e ? e.value : ''; };
  window.__psf = { filterLoc: gv('homeLoc'), filterSalary: gv('homeSalary'), filterCat: gv('homeCat'), filterMode: gv('homeMode') };
  showScreen('seeker');
}

/* ----------------------------------------------------------------------------
   PER-SCREEN INIT  (replaces the original single DOMContentLoaded bootstrap)
   Each React page calls its init() in a mount effect.
   --------------------------------------------------------------------------*/
function mountChrome() {
  try { if (typeof seedUsers === 'function') seedUsers(); } catch (e) {}
  try { if (typeof initAuth === 'function') initAuth(); } catch (e) {}
  try { if (typeof initImageFades === 'function') initImageFades(); } catch (e) {}
  try { seedNotifs(); } catch (e) {}
  // Wire modal backdrop-close here (the original did this at top level, before
  // the modal existed in the DOM; under React the modal mounts with the layout).
  const m = document.getElementById('modal');
  if (m && !m.__perkesoWired) {
    m.__perkesoWired = true;
    m.addEventListener('click', function (e) { if (e.target.id === 'modal') closeModal(); });
  }
  document.documentElement.style.visibility = 'visible';
}

/* B1 · Trending careers (labour-market insight) + success stories — fill the
   two demo containers on the home page so the sections aren't empty. */
function renderTrendingCareers(){
  var el=document.getElementById('trendingCareers'); if(!el) return;
  var data=[
    {t:'Data Analyst', c:'Data & Analitik', g:'RM 4,500 – 6,500', up:'+18%', ic:'fa-chart-line', col:'#003087'},
    {t:'Jurutera Perisian', c:'Teknologi', g:'RM 6,000 – 9,000', up:'+24%', ic:'fa-code', col:'#0891b2'},
    {t:'Jururawat', c:'Kesihatan', g:'RM 3,200 – 5,000', up:'+12%', ic:'fa-user-nurse', col:'#15803d'},
    {t:'Eksekutif Kewangan', c:'Kewangan', g:'RM 4,000 – 6,000', up:'+9%', ic:'fa-coins', col:'#ea580c'}
  ];
  el.innerHTML = data.map(function(d){ return '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 lift">'
    +'<div class="flex items-center justify-between mb-3"><div class="w-10 h-10 rounded-xl flex items-center justify-center text-white text-lg" style="background:'+d.col+'"><i class="fa-solid '+d.ic+'"></i></div>'
    +'<span class="text-xs font-bold text-green-600 bg-green-50 rounded-full px-2 py-0.5"><i class="fa-solid fa-arrow-trend-up mr-1"></i>'+d.up+'</span></div>'
    +'<h4 class="font-bold text-slate-800 text-sm leading-tight">'+d.t+'</h4><p class="text-xs text-slate-400 mt-0.5">'+d.c+'</p>'
    +'<p class="text-sm font-semibold text-perkeso mt-2">'+d.g+'</p></div>'; }).join('');
}
function renderSuccessStories(){
  var el=document.getElementById('successStories'); if(!el) return;
  var data=[
    {n:'Siti Nurhaliza', r:'Data Analyst · Maybank', q:'Padanan AI menemukan saya dengan peranan yang tepat dalam 2 minggu. Skor padanan membantu saya faham kekuatan saya.', i:'SN', col:'#003087'},
    {n:'Arjun Kumar', r:'Jurutera Perisian · Grab', q:'Selepas kehilangan kerja, SIP dan latihan semula PERKESO membantu saya kembali bekerja dengan gaji lebih baik.', i:'AK', col:'#0891b2'},
    {n:'Mei Ling Tan', r:'Eksekutif Kewangan · CIMB', q:'Bina Resume AI menjimatkan masa saya — resume ATS-friendly terus meningkatkan panggilan temu duga.', i:'ML', col:'#15803d'}
  ];
  el.innerHTML = data.map(function(d){ return '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">'
    +'<div class="flex items-center gap-3 mb-3"><div class="w-11 h-11 rounded-full text-white flex items-center justify-center font-bold shrink-0" style="background:'+d.col+'">'+d.i+'</div>'
    +'<div class="min-w-0"><p class="font-bold text-slate-800 text-sm truncate">'+d.n+'</p><p class="text-xs text-slate-400 truncate">'+d.r+'</p></div></div>'
    +'<div class="text-gold-dark text-sm mb-2">★★★★★</div>'
    +'<p class="text-sm text-slate-600 leading-relaxed">&ldquo;'+d.q+'&rdquo;</p></div>'; }).join('');
}

function initHome() {
  try { renderTopCompanies(); } catch (e) {}
  try { renderTrendingCareers(); } catch (e) {}
  try { renderSuccessStories(); } catch (e) {}
  if (!window.__perkesoCdTimer) {
    window.__perkesoCdTimer = setInterval(function () { try { tickCountdown(); } catch (e) {} }, 1000);
  }
  try { initCounters(); } catch (e) {}
  try { initSpecialGroups(); } catch (e) {}
  try { initImageFades(); } catch (e) {}
}

function initSeeker() {
  try { renderJobResults(JOBS.slice(0, 4)); } catch (e) {}
  try { renderAppTracker(); } catch (e) {}
  try { animateBars(); } catch (e) {}
  if (__pendingSeekerQuery != null) {
    const inp = document.getElementById('searchInput');
    if (inp && __pendingSeekerQuery) inp.value = __pendingSeekerQuery;
    if (window.__psf) {
      Object.keys(window.__psf).forEach(function (k) { const s = document.getElementById(k); if (s && window.__psf[k] != null) s.value = window.__psf[k]; });
      window.__psf = null;
    }
    __pendingSeekerQuery = null;
    if (typeof runJobMatch === 'function') runJobMatch();
  }
}

function initEmployer() {
  // Post-a-job is the default sub-tab; dashboard charts init on sub-tab switch.
}

function initAdmin() {
  try { renderCaseTable(); } catch (e) {}
  try { renderUserTable(); } catch (e) {}
  try { renderAuditTable(); } catch (e) {}
  try { initAdminCharts(); } catch (e) {}
}

function initChat() {
  const body = document.getElementById('chatBody');
  if (body && !body.children.length && typeof botBubble === 'function') {
    body.innerHTML = botBubble(
      'Hai! Saya <b>BotCounsellor</b>, pembantu kerjaya AI PERKESO. ' +
      'Tanya saya tentang padanan kerja, laluan kerjaya, atau cara tingkatkan resume anda. ' +
      '<span class="block text-xs text-slate-400 mt-1">Demo · jawapan adalah contoh sahaja</span>'
    );
  }
}

function initArchitecture() {}

function initProfile() { try { renderProfile(); } catch (e) {} }

function initClaimant() { try { sub_claimant_recovery(); } catch (e) {} }

function initStudent() { try { sub_student_explore(); } catch (e) {} }

function initEvents() { try { renderEvents(); } catch (e) {} }
function initCommunity() { try { renderCommunity(); } catch (e) {} }
function initHelp() { try { renderHelp(); } catch (e) {} }
function initEmployerProfileScreen() { try { renderEmployerProfile(window.__employerProfileName); } catch (e) {} }

/* ----------------------------------------------------------------------------
   RECONSTRUCTED HANDLERS  (absent from the truncated source)
   Rebuilt from the stylesheet / markup contracts:
   html.a11y-lg/xl/reduce/contrast/simple , .pop.pop-open , #offlineBar.translate-y-full
   --------------------------------------------------------------------------*/

/* C1 · Notification centre */
function seedNotifs() {
  const list = document.getElementById('notifList');
  if (!list || list.getAttribute('data-seeded')) return;
  list.setAttribute('data-seeded', '1');
  const items = [
    { ic: 'fa-circle-check', col: 'text-green-600', t: 'Permohonan dilihat', d: 'Maybank Berhad melihat permohonan Data Analyst anda.', when: '2 minit lalu', unread: true },
    { ic: 'fa-wand-magic-sparkles', col: 'text-perkeso', t: '3 padanan AI baharu', d: 'Enjin Padanan menemui 3 jawatan baharu yang sepadan dengan profil anda.', when: '1 jam lalu', unread: true },
    { ic: 'fa-calendar-day', col: 'text-gold-dark', t: 'Karnival Kerjaya MITEC', d: 'Acara yang anda daftar bermula dalam 14 hari.', when: 'Semalam', unread: true }
  ];
  list.innerHTML = items.map(function (n) {
    return '<div ' + (n.unread ? 'data-unread="1" ' : '') + 'class="px-4 py-3 flex gap-3 ' + (n.unread ? 'bg-perkeso-light/40' : '') + '">' +
      '<i class="fa-solid ' + n.ic + ' ' + n.col + ' mt-0.5"></i>' +
      '<div class="min-w-0 flex-1"><p class="text-sm font-semibold text-slate-800">' + n.t + '</p>' +
      '<p class="text-xs text-slate-500">' + n.d + '</p>' +
      '<p class="text-[11px] text-slate-400 mt-0.5">' + n.when + '</p></div></div>';
  }).join('');
}

function toggleNotif() {
  const p = document.getElementById('notifPanel');
  const a = document.getElementById('a11yPanel');
  if (a) a.classList.remove('pop-open');
  if (p) { const open = p.classList.toggle('pop-open'); if (open) seedNotifs(); }
}

function markAllRead() {
  document.querySelectorAll('#notifList [data-unread]').forEach(function (el) {
    el.removeAttribute('data-unread');
    el.classList.remove('bg-perkeso-light/40');
  });
  const dot = document.getElementById('notifDot');
  if (dot) dot.style.display = 'none';
  toast('Semua notifikasi ditanda sebagai dibaca');
}

/* C3 · Accessibility toolbar */
function toggleA11y() {
  const p = document.getElementById('a11yPanel');
  const n = document.getElementById('notifPanel');
  if (n) n.classList.remove('pop-open');
  if (p) p.classList.toggle('pop-open');
}

function setTextSize(sz) {
  const h = document.documentElement;
  h.classList.remove('a11y-lg', 'a11y-xl');
  if (sz) h.classList.add('a11y-' + sz);
  document.querySelectorAll('.a11y-size').forEach(function (b) {
    b.classList.toggle('bg-perkeso-light', (b.getAttribute('data-size') || '') === (sz || ''));
  });
}

function toggleContrast(on) { document.documentElement.classList.toggle('a11y-contrast', !!on); }
function toggleReduceMotion(on) { document.documentElement.classList.toggle('a11y-reduce', !!on); }

function setPwdMode(mode) {
  const h = document.documentElement;
  h.classList.remove('a11y-lg', 'a11y-xl', 'a11y-contrast', 'a11y-reduce', 'a11y-simple');
  if (mode === 'lowvision') { h.classList.add('a11y-xl', 'a11y-contrast'); toast('Mod penglihatan rendah diaktifkan'); }
  else if (mode === 'simple') { h.classList.add('a11y-simple'); toast('Mod ringkas (kognitif) diaktifkan'); }
  else { toast('Tetapan kebolehcapaian ditetapkan semula'); }
}

/* C4 · Offline / PWA banner */
function toggleOfflineDemo(on) {
  const bar = document.getElementById('offlineBar');
  if (bar) bar.classList.toggle('translate-y-full', !on);
}

/* A8 · MyDigital ID single sign-on (demo) */
function loginMyDigitalId() {
  if (typeof seedUsers === 'function') seedUsers();
  const u = (typeof findUser === 'function') ? findUser('jobseeker@demo.com') : null;
  if (u && typeof lsSet === 'function') lsSet(LS_SESSION, u);
  if (typeof onAuthSuccess === 'function') onAuthSuccess();
  toast('Log masuk dengan MyDigital ID (demo)');
}

/* B2 · AI-matches vs all-jobs toggle */
function setJobView(view) {
  const ai = document.getElementById('toggleAImatch');
  const all = document.getElementById('toggleAlljobs');
  if (ai && all) {
    if (view === 'all') { all.className = 'px-3 py-1.5 bg-perkeso text-white'; ai.className = 'px-3 py-1.5 text-slate-600'; }
    else { ai.className = 'px-3 py-1.5 bg-perkeso text-white'; all.className = 'px-3 py-1.5 text-slate-600'; }
  }
  let list = JOBS.slice();
  if (view === 'ai') list = list.filter(function (j) { return j.score >= 70; });
  list.sort(function (a, b) { return b.score - a.score; });
  if (typeof renderJobResults === 'function') renderJobResults(list);
  const rc = document.getElementById('resultCount');
  if (rc) rc.textContent = list.length + (view === 'all' ? ' kerja' : ' padanan teratas');
  toast(view === 'all' ? 'Memaparkan semua kerja' : 'Memaparkan padanan AI');
}

function saveSearchAlert() {
  toast('Carian disimpan · anda akan dimaklumkan tentang padanan baharu (demo)');
}

/* B1 · Employer microsite (reconstructed; original renderEmployerProfile was missing) */
function renderEmployerProfile(name) {
  const c = document.getElementById('employerProfileContent');
  if (!c) return;
  const co = (typeof COMPANIES !== 'undefined' && COMPANIES.find(function (x) { return x.name === name; }))
    || { name: name || 'Maybank Berhad', initial: (name || 'M')[0], color: 'bg-perkeso-light text-perkeso', rating: 4.6, sector: 'Perbankan', culture: 'Keseimbangan kerja-hidup baik, peluang kemajuan tinggi' };
  const openJobs = (typeof JOBS !== 'undefined') ? JOBS.filter(function (j) { return j.company === co.name; }) : [];
  c.innerHTML =
    '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">' +
      '<div class="bg-gradient-to-r from-perkeso to-perkeso-darker text-white p-6 flex items-center gap-4">' +
        '<div class="w-16 h-16 rounded-2xl bg-white ' + 'flex items-center justify-center text-2xl font-extrabold text-perkeso">' + co.initial + '</div>' +
        '<div><h2 class="text-2xl font-bold">' + escapeHtml(co.name) + '</h2>' +
        '<p class="text-blue-100 text-sm">' + co.sector + ' · <i class="fa-solid fa-star text-gold"></i> ' + co.rating + ' penilaian pekerja</p></div></div>' +
      '<div class="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">' +
        '<div class="lg:col-span-2"><h3 class="font-bold text-slate-800 mb-2">Budaya Syarikat</h3>' +
          '<div class="bg-gold-light border border-gold/30 rounded-xl p-4 text-sm text-slate-700 mb-4"><i class="fa-solid fa-robot text-gold-dark mr-1.5"></i><span class="font-semibold">Ringkasan sentimen AI:</span> ' + escapeHtml(co.culture) + '</div>' +
          '<h3 class="font-bold text-slate-800 mb-2">Jawatan Kosong (' + openJobs.length + ')</h3>' +
          (openJobs.length ? '<div class="space-y-2">' + openJobs.map(function (j) {
            return '<button onclick="jobDetail(' + j.id + ')" class="w-full text-left flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:border-perkeso/40 transition"><span class="font-semibold text-slate-800 text-sm">' + j.title + '</span><span class="text-xs text-slate-500">' + j.loc + ' · ' + j.mode + '</span></button>';
          }).join('') + '</div>' : '<p class="text-sm text-slate-400">Tiada jawatan kosong aktif buat masa ini.</p>') +
        '</div>' +
        '<div><div class="bg-slate-50 rounded-xl p-4 space-y-3 text-sm">' +
          '<div class="flex items-center justify-between"><span class="text-slate-500">Penilaian</span><span class="font-bold text-gold-dark"><i class="fa-solid fa-star text-gold"></i> ' + co.rating + '/5</span></div>' +
          '<div class="flex items-center justify-between"><span class="text-slate-500">Sektor</span><span class="font-semibold text-slate-800">' + co.sector + '</span></div>' +
          '<div class="flex items-center justify-between"><span class="text-slate-500">Jawatan aktif</span><span class="font-semibold text-slate-800">' + openJobs.length + '</span></div>' +
        '</div></div>' +
      '</div></div>';
}
function openEmployerProfile(name) { window.__employerProfileName = name; showScreen('employerprofile'); }

/* B1 · Events discovery (reconstructed; original renderEvents was optional/missing) */
function renderEvents() {
  const c = document.getElementById('eventsContent');
  if (!c) return;
  const events = [
    { t: 'Karnival Kerjaya MYFutureJobs 2026', loc: 'MITEC, Kuala Lumpur', date: '14 hari lagi', tag: 'Karnival', cos: '120+ majikan' },
    { t: 'Hari Terbuka Kerjaya Teknologi', loc: 'Cyberjaya, Selangor', date: '21 hari lagi', tag: 'Sektor', cos: '40+ syarikat tech' },
    { t: 'Bengkel Resume & Temuduga AI', loc: 'Dalam talian', date: '5 hari lagi', tag: 'Bengkel', cos: 'Percuma' },
    { t: 'Sesi Padanan Kerja OKU', loc: 'Pusat MYCEC, Shah Alam', date: '30 hari lagi', tag: 'Inklusif', cos: 'Pemudahcara hadir' }
  ];
  c.innerHTML = '<h2 class="text-2xl font-bold text-slate-800 mb-1">Acara & Karnival Kerjaya</h2>' +
    '<p class="text-slate-500 text-sm mb-5">Cari & daftar acara kerjaya — dalam portal, tanpa pautan luar.</p>' +
    '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' + events.map(function (e) {
      return '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 lift">' +
        '<div class="flex items-center justify-between mb-2"><span class="text-[11px] font-bold uppercase tracking-wide bg-perkeso-light text-perkeso rounded-full px-3 py-1">' + e.tag + '</span><span class="text-xs font-semibold text-gold-dark">' + e.date + '</span></div>' +
        '<h3 class="font-bold text-slate-800">' + e.t + '</h3>' +
        '<p class="text-sm text-slate-500 mt-1"><i class="fa-solid fa-location-dot mr-1"></i>' + e.loc + '</p>' +
        '<p class="text-xs text-slate-400 mt-0.5">' + e.cos + '</p>' +
        '<button onclick="openEventDetail(\'evt\')" class="mt-3 w-full bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-lg py-2 text-sm transition">Daftar Sekarang (dalam portal)</button>' +
        '</div>';
    }).join('') + '</div>';
}
function openEventDetail(id) {
  openModal('<div class="p-6"><button onclick="closeModal()" class="float-right text-slate-400 hover:text-slate-700"><i class="fa-solid fa-xmark text-lg"></i></button>' +
    '<span class="text-[11px] font-bold uppercase tracking-wide bg-gold text-perkeso-darker rounded-full px-3 py-1">Akan Datang</span>' +
    '<h3 class="mt-3 font-bold text-xl text-slate-800">Karnival Kerjaya MYFutureJobs 2026</h3>' +
    '<p class="text-sm text-slate-500 mt-1"><i class="fa-solid fa-location-dot mr-1"></i>MITEC, Kuala Lumpur</p>' +
    '<div class="mt-4 bg-perkeso-light rounded-xl p-4 text-sm text-slate-700 space-y-1.5">' +
    '<p><i class="fa-solid fa-building text-perkeso mr-1.5"></i>120+ majikan mengambil pekerja secara langsung</p>' +
    '<p><i class="fa-solid fa-wand-magic-sparkles text-perkeso mr-1.5"></i>Padanan kerja AI di tempat kejadian</p>' +
    '<p><i class="fa-solid fa-id-card text-perkeso mr-1.5"></i>Daftar dengan MyDigital ID</p></div>' +
    '<button onclick="closeModal();toast(\'Pendaftaran acara disahkan · Demo\')" class="mt-4 w-full bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-lg py-2.5 transition">Sahkan Pendaftaran</button></div>');
}

/* B1/B2 · Community hub + in-person help (reconstructed) */
function renderCommunity() {
  const c = document.getElementById('communityContent');
  if (!c) return;
  const topics = [
    { t: 'Tip temuduga untuk graduan baharu', r: 248, c: 'Kerjaya Awal' },
    { t: 'Beralih ke bidang data — dari mana nak mula?', r: 173, c: 'Tukar Kerjaya' },
    { t: 'Pengalaman guna Resume AI PERKESO', r: 412, c: 'Alat Portal' },
    { t: 'Sokongan rakan sebaya: kembali bekerja selepas PHK', r: 96, c: 'Pemulihan EIS' }
  ];
  c.innerHTML = '<h2 class="text-2xl font-bold text-slate-800 mb-1">Hub Komuniti</h2>' +
    '<p class="text-slate-500 text-sm mb-5">Forum industri, tip mencari kerja & sokongan rakan sebaya.</p>' +
    '<div class="space-y-3">' + topics.map(function (t) {
      return '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex items-center justify-between lift">' +
        '<div><span class="text-[11px] font-bold uppercase tracking-wide bg-perkeso-light text-perkeso rounded-full px-2.5 py-0.5">' + t.c + '</span>' +
        '<h3 class="font-semibold text-slate-800 mt-1.5">' + t.t + '</h3></div>' +
        '<div class="text-right shrink-0 ml-4"><div class="text-lg font-bold text-perkeso">' + t.r + '</div><div class="text-[11px] text-slate-400">balasan</div></div></div>';
    }).join('') + '</div>';
}
function renderHelp() {
  const c = document.getElementById('helpContent');
  if (!c) return;
  const centres = [
    { n: 'Pusat Satelit MYFutureJobs KL Sentral', a: 'KL Sentral, Kuala Lumpur', h: '8:30 pg – 5:30 ptg' },
    { n: 'MYCEC Shah Alam', a: 'Seksyen 14, Shah Alam, Selangor', h: '9:00 pg – 5:00 ptg' },
    { n: 'Pusat Satelit Johor Bahru', a: 'Bandar Baru Uda, Johor Bahru', h: '8:30 pg – 5:30 ptg' },
    { n: 'MYCEC Pulau Pinang', a: 'Bayan Lepas, Pulau Pinang', h: '9:00 pg – 5:00 ptg' }
  ];
  c.innerHTML = '<h2 class="text-2xl font-bold text-slate-800 mb-1">Bantuan Bersemuka · Pusat Satelit / MYCEC</h2>' +
    '<p class="text-slate-500 text-sm mb-5">Cari pusat satelit MYFutureJobs / MYCEC berhampiran anda untuk bantuan bersemuka.</p>' +
    '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' + centres.map(function (x) {
      return '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">' +
        '<div class="w-11 h-11 rounded-xl bg-perkeso-light text-perkeso flex items-center justify-center text-lg mb-3"><i class="fa-solid fa-location-dot"></i></div>' +
        '<h3 class="font-bold text-slate-800">' + x.n + '</h3>' +
        '<p class="text-sm text-slate-500 mt-1"><i class="fa-solid fa-map-pin mr-1.5"></i>' + x.a + '</p>' +
        '<p class="text-sm text-slate-500"><i class="fa-regular fa-clock mr-1.5"></i>' + x.h + '</p>' +
        '<button onclick="toast(\'Tempahan temujanji · Demo\')" class="mt-3 w-full text-sm font-semibold text-perkeso border border-perkeso/30 hover:bg-perkeso-light rounded-lg py-2 transition">Tempah Temujanji</button></div>';
    }).join('') + '</div>';
}

/* Generic on-theme placeholder for the EIS-claimant / student modules, whose
   sub-feature panels did not exist in the (truncated) source. */
function stubScreen(elId, title, body, icon) {
  const el = document.getElementById(elId);
  if (!el || el.getAttribute('data-stubbed')) return;
  el.setAttribute('data-stubbed', '1');
  el.innerHTML = '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 max-w-2xl">' +
    '<div class="w-14 h-14 rounded-xl bg-perkeso-light text-perkeso flex items-center justify-center text-2xl mb-4"><i class="fa-solid ' + (icon || 'fa-layer-group') + '"></i></div>' +
    '<h2 class="text-xl font-bold text-slate-800">' + title + '</h2>' +
    '<p class="text-slate-500 text-sm mt-2 leading-relaxed">' + body + '</p>' +
    '<div class="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-perkeso bg-perkeso-light rounded-full px-3 py-1.5"><i class="fa-solid fa-screwdriver-wrench"></i> Modul demo · antara muka sahaja</div>' +
    '<div class="mt-4 flex gap-2"><button onclick="showScreen(\'seeker\')" class="text-sm font-semibold text-white bg-perkeso hover:bg-perkeso-dark rounded-lg px-4 py-2 transition">Ke Padanan Kerja</button>' +
    '<button onclick="openChat()" class="text-sm font-semibold text-perkeso border border-perkeso/30 hover:bg-perkeso-light rounded-lg px-4 py-2 transition">Tanya BotCounsellor</button></div></div>';
}

/* ----------------------------------------------------------------------------
   RESUME BUILDER · completion of the truncated tail
   The source cut off inside rbExpBlock(); these functions complete the
   5-step wizard (steps 4 & 5, add/remove experience, skill tags, live preview).
   Reconstructed to match the established rbInput/rbLabel/rbSet/RB-state patterns.
   --------------------------------------------------------------------------*/
function rbExpBlock(e, i) {
  return '<div class="border border-slate-200 rounded-xl p-4 mb-3"><div class="flex items-center justify-between mb-3"><span class="text-xs font-bold text-slate-400 uppercase">Pengalaman ' + (i + 1) + '</span>' +
    (RB.exp.length > 1 ? '<button onclick="rbRemoveExp(' + i + ')" class="text-red-400 hover:text-red-600 text-sm"><i class="fa-solid fa-trash-can"></i></button>' : '') + '</div>' +
    '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
    '<div>' + rbLabel('Syarikat') + rbInput('exp.' + i + '.company', e.company, 'cth: Grab Malaysia') + '</div>' +
    '<div>' + rbLabel('Jawatan') + rbInput('exp.' + i + '.title', e.title, 'cth: Software Engineer') + '</div></div>' +
    '<div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 items-end">' +
    '<div>' + rbLabel('Mula') + '<div class="mt-1">' + rbMonthSel('exp.' + i + '.startM', e.startM) + '</div></div>' +
    '<div class="mt-1">' + rbYearSel('exp.' + i + '.startY', e.startY) + '</div>' +
    '<div>' + rbLabel('Tamat') + '<div class="mt-1">' + (e.current ? '<span class="text-sm text-slate-400 italic px-2">Kini</span>' : rbMonthSel('exp.' + i + '.endM', e.endM)) + '</div></div>' +
    '<div class="mt-1">' + (e.current ? '' : rbYearSel('exp.' + i + '.endY', e.endY)) + '</div></div>' +
    '<label class="flex items-center gap-2 text-sm text-slate-600 mt-2 cursor-pointer"><input type="checkbox" ' + (e.current ? 'checked' : '') + ' onchange="rbSet(\'exp.' + i + '.current\',this.checked);rbRender()" class="accent-perkeso"> Masih bekerja di sini (Kini)</label>' +
    '<div class="mt-3">' + rbLabel('Tanggungjawab & Pencapaian') +
    '<textarea rows="3" oninput="rbSet(\'exp.' + i + '.resp\',this.value)" placeholder="Satu pencapaian setiap baris…" class="mt-1 w-full border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-perkeso resize-none">' + escapeHtml(e.resp || '') + '</textarea>' +
    '<button id="rbGenBulletsBtn' + i + '" onclick="rbGenBullets(' + i + ')" class="mt-2 text-xs font-semibold text-gold-dark bg-gold-light border border-gold/30 hover:bg-gold/20 rounded-lg px-3 py-1.5 transition"><i class="fa-solid fa-wand-magic-sparkles mr-1"></i>Jana bullet dengan AI</button></div>' +
    '</div>';
}
function rbGenBullets(i) {
  const e=RB.exp[i]; if(!e) return;
  // Loading feedback: spinner in the clicked "Jana bullet" button.
  var btn=document.getElementById('rbGenBulletsBtn'+i);
  if(btn){ btn.disabled=true; btn.classList.add('opacity-60','pointer-events-none'); btn.innerHTML='<i class="fa-solid fa-circle-notch spin mr-1"></i>Menjana bullet…'; }
  import('../api/aiClient.js').then(function(api){
    return api.postJson('/api/ai/resume-writer', { section:'bullets', lang:(RB.lang||'BM'),
      profile:{ title:e.title||RB.p.title, skills:rbTopSkills(3) } });
  }).then(function(d){
    if(d && d.bullets && d.bullets.length){ RB.exp[i].resp=d.bullets.join('\n'); rbRender(); toast('SEA-LION v4 menjana bullet pencapaian'); }
    else { throw new Error('empty'); }
  }).catch(function(){
    const sk=rbTopSkills(2);
    RB.exp[i].resp=['Mengetuai inisiatif '+((e.title||RB.p.title||'profesional').toLowerCase())+' yang meningkatkan kecekapan sebanyak 20%',
      'Menggunakan '+(sk[0]||'kemahiran teras')+' & '+(sk[1]||'kerja berpasukan')+' untuk hasil berkualiti tinggi',
      'Bekerjasama merentas fungsi mencapai sasaran organisasi'].join('\n');
    rbRender();
  });
}
function rbAddExp() {
  RB.exp.push({ company: '', title: '', startM: 'Jan', startY: '', endM: '', endY: '', current: false, resp: '' });
  rbRender();
}
function rbRemoveExp(i) {
  if (RB.exp.length > 1) { RB.exp.splice(i, 1); rbRender(); }
}

/* STEP 4 · Education + skills + certifications */
function rbStep4() {
  const e0 = RB.edu[0] || { institution: '', degree: '', field: '', year: '', cgpa: '' };
  return '<h3 class="font-bold text-slate-800 mb-4">Pendidikan & Kemahiran</h3>' +
    '<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">' +
    '<div>' + rbLabel('Institusi') + rbInput('edu.0.institution', e0.institution, 'cth: Universiti Malaya') + '</div>' +
    '<div>' + rbLabel('Ijazah / Sijil') + rbInput('edu.0.degree', e0.degree, 'cth: Ijazah Sarjana Muda') + '</div>' +
    '<div>' + rbLabel('Bidang Pengajian') + rbInput('edu.0.field', e0.field, 'cth: Sains Komputer') + '</div>' +
    '<div>' + rbLabel('Tahun Tamat') + rbInput('edu.0.year', e0.year, 'cth: 2024') + '</div>' +
    '</div>' +
    '<div class="mb-2 flex items-center justify-between"><label class="text-xs font-semibold text-slate-500 uppercase tracking-wide">Kemahiran</label>' +
    '<span class="ai-badge-sm"><i class="fa-solid fa-gear"></i> spaCy NER</span></div>' +
    '<div class="flex gap-2 mb-2"><input id="rbSkillInput" onkeydown="if(event.key===\'Enter\'){event.preventDefault();rbAddSkill();}" placeholder="Tambah kemahiran & tekan Enter" class="flex-1 border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-perkeso">' +
    '<button onclick="rbAddSkill()" class="bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-xl px-4 py-2.5 text-sm transition">Tambah</button></div>' +
    '<div id="rbSkillTags" class="flex flex-wrap gap-1.5"></div>';
}
function rbAddSkill() {
  const inp = document.getElementById('rbSkillInput');
  if (!inp) return;
  const v = inp.value.trim();
  if (v && RB.skills.indexOf(v) < 0) { RB.skills.push(v); rbRenderSkillTags(); }
  inp.value = '';
}
function rbRemoveSkill(i) { RB.skills.splice(i, 1); rbRenderSkillTags(); }
function rbRenderSkillTags() {
  const wrap = document.getElementById('rbSkillTags');
  if (!wrap) return;
  if (!RB.skills.length) {
    const sug = rbTopSkills(5);
    RB.skills = sug.slice();
  }
  wrap.innerHTML = RB.skills.map(function (s, i) {
    return '<span class="rb-tag inline-flex items-center gap-1.5 bg-perkeso-light text-perkeso font-medium rounded-md px-2.5 py-1 text-xs">' + escapeHtml(s) +
      '<button onclick="rbRemoveSkill(' + i + ')" class="text-perkeso/60 hover:text-perkeso"><i class="fa-solid fa-xmark"></i></button></span>';
  }).join('');
}

/* STEP 5 · Live preview + PDF download */
function rbStep5() {
  return '<div class="flex items-start justify-between flex-wrap gap-2 mb-4"><h3 class="font-bold text-slate-800">Pratonton Resume</h3>' +
    '<button onclick="rbDownloadPDF()" class="bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-xl px-5 py-2.5 text-sm transition flex items-center gap-2"><i class="fa-solid fa-file-arrow-down"></i> Muat Turun PDF</button></div>' +
    '<div id="rbPreview" class="border border-slate-200 rounded-xl bg-white"></div>';
}
function rbRenderPreview() {
  const root = document.getElementById('rbPreview');
  if (!root) return;
  const p = RB.p;
  const exp = RB.exp.filter(function (e) { return e.company || e.title; });
  const edu = RB.edu.filter(function (e) { return e.institution || e.degree; });
  const skills = RB.skills.length ? RB.skills : rbTopSkills(6);
  root.innerHTML =
    '<div class="p-6 sm:p-8">' +
    '<div class="border-b-2 border-perkeso pb-3 mb-3"><h2 class="text-2xl font-extrabold text-slate-800">' + (escapeHtml(p.name) || 'Nama Anda') + '</h2>' +
    '<p class="text-perkeso font-semibold">' + (escapeHtml(p.title) || 'Jawatan Profesional') + '</p>' +
    '<p class="text-xs text-slate-500 mt-1 flex flex-wrap gap-x-3">' +
    (p.email ? '<span><i class="fa-solid fa-envelope mr-1"></i>' + escapeHtml(p.email) + '</span>' : '') +
    (p.phone ? '<span><i class="fa-solid fa-phone mr-1"></i>' + escapeHtml(p.phone) + '</span>' : '') +
    (p.location ? '<span><i class="fa-solid fa-location-dot mr-1"></i>' + escapeHtml(p.location) + '</span>' : '') +
    (p.linkedin ? '<span><i class="fa-brands fa-linkedin mr-1"></i>' + escapeHtml(p.linkedin) + '</span>' : '') +
    '</p></div>' +
    (RB.summary ? '<div class="mb-3"><h3 class="text-xs font-bold uppercase tracking-wide text-perkeso mb-1">Ringkasan</h3><p class="text-sm text-slate-700">' + escapeHtml(RB.summary) + '</p></div>' : '') +
    (exp.length ? '<div class="mb-3"><h3 class="text-xs font-bold uppercase tracking-wide text-perkeso mb-1">Pengalaman</h3>' + exp.map(function (e) {
      return '<div class="mb-2"><div class="flex justify-between"><span class="font-semibold text-slate-800 text-sm">' + escapeHtml(e.title || '') + (e.company ? ' — ' + escapeHtml(e.company) : '') + '</span>' +
        '<span class="text-xs text-slate-500">' + escapeHtml(e.startM || '') + ' ' + escapeHtml(e.startY || '') + ' – ' + (e.current ? 'Kini' : (escapeHtml(e.endM || '') + ' ' + escapeHtml(e.endY || ''))) + '</span></div>' +
        (e.resp ? '<ul class="text-sm text-slate-600 list-disc ml-5 mt-0.5">' + e.resp.split('\n').filter(Boolean).map(function (l) { return '<li>' + escapeHtml(l) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
    }).join('') + '</div>' : '') +
    (edu.length ? '<div class="mb-3"><h3 class="text-xs font-bold uppercase tracking-wide text-perkeso mb-1">Pendidikan</h3>' + edu.map(function (e) {
      return '<p class="text-sm text-slate-700"><span class="font-semibold">' + escapeHtml(e.degree || '') + (e.field ? ', ' + escapeHtml(e.field) : '') + '</span> — ' + escapeHtml(e.institution || '') + (e.year ? ' (' + escapeHtml(e.year) + ')' : '') + '</p>';
    }).join('') + '</div>' : '') +
    (skills.length ? '<div><h3 class="text-xs font-bold uppercase tracking-wide text-perkeso mb-1">Kemahiran</h3><div class="flex flex-wrap gap-1.5">' + skills.map(function (s) { return '<span class="bg-perkeso-light text-perkeso rounded-md px-2.5 py-1 text-xs font-medium">' + escapeHtml(s) + '</span>'; }).join('') + '</div></div>' : '') +
    '</div>';
}
function rbDownloadPDF() {
  if (typeof ensureJsPdf === 'function') {
    try {
      ensureJsPdf().then(function (jsPDFns) {
        const ctor = (jsPDFns && (jsPDFns.jsPDF || (window.jspdf && window.jspdf.jsPDF))) || (window.jspdf && window.jspdf.jsPDF);
        if (!ctor) { toast('Penjana PDF tidak tersedia · Demo'); return; }
        const doc = new ctor({ unit: 'pt', format: 'a4' });
        const p = RB.p; let y = 56;
        doc.setFontSize(20); doc.text(p.name || 'Resume', 40, y); y += 18;
        doc.setFontSize(11); doc.setTextColor(0, 91, 170); doc.text(p.title || '', 40, y); doc.setTextColor(60); y += 16;
        doc.setFontSize(9); doc.text([p.email, p.phone, p.location].filter(Boolean).join('  |  '), 40, y); y += 20;
        if (RB.summary) { doc.setFontSize(10); doc.text(doc.splitTextToSize(RB.summary, 515), 40, y); y += doc.splitTextToSize(RB.summary, 515).length * 12 + 8; }
        (RB.skills.length ? RB.skills : rbTopSkills(6)).length && (function () { doc.setFontSize(11); doc.setTextColor(0, 91, 170); doc.text('Kemahiran', 40, y); doc.setTextColor(60); y += 14; doc.setFontSize(10); doc.text(doc.splitTextToSize((RB.skills.length ? RB.skills : rbTopSkills(6)).join(', '), 515), 40, y); })();
        doc.save((p.name || 'resume').replace(/\s+/g, '_') + '_resume.pdf');
        toast('Resume PDF dimuat turun');
      });
    } catch (e) { toast('Penjana PDF tidak tersedia · Demo'); }
  } else { toast('Penjana PDF tidak tersedia · Demo'); }
}

/* AI CV Parser · orchestrator — the source called cvpRunParse() (button + after
   PDF ingest) but never defined it. Reconstructed to drive the existing
   cvpExtract -> cvpRenderProfile -> cvpBuildMatchPanel pipeline. */
function cvpRunParse(fromFile) {
  if (typeof isLoggedIn === 'function' && !isLoggedIn()) { requireAuth(function () { cvpRunParse(fromFile); }); return; }
  const ta = document.getElementById('cvpText');
  const t = (ta && ta.value ? ta.value : '').trim();
  const out = document.getElementById('cvpOutput');
  const prog = document.getElementById('cvpProgress');
  if (!t) { toast('Sila tampal teks resume atau guna sampel'); return; }
  if (prog) { prog.classList.remove('hidden'); prog.innerHTML = cvpStepHTML(1, {}); }
  if (out) out.innerHTML = '<div class="text-center text-slate-400"><i class="fa-solid fa-circle-notch spin text-perkeso text-3xl"></i><p class="text-sm mt-3 font-medium text-slate-600">AI menganalisis CV\u2026</p><p class="text-xs text-slate-400 mt-1">Docling \u2192 spaCy \u2192 BGE-M3 \u2192 LightGBM</p></div>';
  setTimeout(function () {
    const words = t.split(/\s+/).filter(Boolean).length;
    if (prog) prog.innerHTML = cvpStepHTML(3, { pages: window._cvpPages || 1, words: words, chars: t.length });
    import('../api/aiClient.js').then(function(api){
      return api.postJson('/api/ai/cv-parser', { text: t });
    }).then(function(d){
      window._cvpData = d;
      cvpRenderProfile(d);
      toast('AI mengekstrak ' + (d.skills ? d.skills.length : 0) + ' kemahiran \u00b7 kekuatan CV ' + (d.strength||0) + '%');
    }).catch(function(){
      const d = cvpExtract(t);            // fallback to in-browser parse
      window._cvpData = d; cvpRenderProfile(d);
      toast('AI mengekstrak ' + d.skills.length + ' kemahiran (luar talian)');
    });
  }, 1600);
}

/* ============================================================================
   SPEC-COMPLETION LAYER  (Doc1/Doc2 gaps closed after the verification review)
   Shared A6 primitives — status timeline, placement-probability chip, grounded
   BotCounsellor card, streaming reveal — reused by every screen below. These
   wire the CSS foundations already present in index.css (.tl and .tlv steps,
   .evidence-chip, .stream-caret). All output is SIMULATED demo content and the
   frozen navy/gold theme is preserved (AI surfaces stay in the existing blue
   vocabulary — see Doc2 C5 "no purple gradients, in teal").
   ==========================================================================*/

/* A6 · the four canonical status-timeline stage sets (labels bilingual/BM) */
const STAGES_APPLICATION = ['Dihantar', 'Saringan', 'Temuduga', 'KIV', 'Diterima'];      // Applied→Hired (Rejected via opts.reject)
const STAGES_RECOVERY    = ['Penilaian', 'Analisis Jurang', 'Latihan', 'Padanan Pantas', 'Penempatan', 'Pemulihan'];
const STAGES_CASE        = ['Ditugaskan', 'Dinilai', 'Intervensi', 'Padanan', 'Ditempatkan', 'Ditutup'];
const STAGES_VACANCY     = ['Draf', 'Menunggu Kelulusan', 'Diterbitkan', 'Ditutup'];

/* Horizontal stepper (desktop / summary). stages: [string|{label}], current: idx */
function statusTimeline(stages, current, opts) {
  opts = opts || {};
  return '<div class="tl-wrap">' + stages.map(function (s, i) {
    var label = (typeof s === 'string') ? s : s.label;
    var cls = i < current ? 'tl-done' : (i === current ? (opts.reject ? 'tl-reject' : 'tl-current') : '');
    var dot = i < current ? '<i class="fa-solid fa-check"></i>' : (opts.reject && i === current ? '<i class="fa-solid fa-xmark"></i>' : (i + 1));
    return '<div class="tl-step ' + cls + '"><div class="tl-dot">' + dot + '</div>' +
      '<div class="text-[11px] font-semibold leading-tight px-1 ' + (i <= current ? 'text-slate-700' : 'text-slate-400') + '">' + label + '</div></div>';
  }).join('') + '</div>';
}

/* Vertical stepper (mobile / detail). stages: [string|{label,meta}] */
function statusTimelineV(stages, current) {
  return stages.map(function (s, i) {
    var label = (typeof s === 'string') ? s : s.label;
    var meta = (typeof s === 'object' && s.meta) ? s.meta : '';
    var cls = i < current ? 'tl-done' : (i === current ? 'tl-current' : '');
    var dot = i < current ? '<i class="fa-solid fa-check"></i>' : '';
    return '<div class="tlv-step ' + cls + '"><div class="tlv-dot">' + dot + '</div>' +
      '<p class="text-sm font-semibold ' + (i <= current ? 'text-slate-800' : 'text-slate-400') + '">' + label + '</p>' +
      (meta ? '<p class="text-xs text-slate-400">' + meta + '</p>' : '') + '</div>';
  }).join('');
}

/* A6 · one placement-probability chip — the SAME computed read for claimant,
   caseworker and employer (labelled for the audience). Solid = computed truth. */
function placementBand(pct) {
  if (pct >= 75) return { cls: 'bg-green-600 text-white', t: 'Tinggi' };
  if (pct >= 55) return { cls: 'bg-gold text-perkeso-darker', t: 'Sederhana' };
  return { cls: 'bg-slate-400 text-white', t: 'Rendah' };
}
function placementChip(pct, label) {
  var b = placementBand(pct);
  return '<span class="inline-flex items-center gap-1.5 ' + b.cls + ' text-xs font-extrabold rounded-lg px-2.5 py-1" ' +
    'title="Skor kebarangkalian penempatan — dikira oleh enjin padanan (boleh diaudit)">' +
    '<i class="fa-solid fa-gauge-high"></i>' + (label ? label + ' ' : '') + pct + '%</span>';
}

/* A6 · grounded "BotCounsellor says" card — the generated surface, visibly
   distinct from computed chips, carrying evidence chips + lightweight controls. */
function aiEvidence(chips) {
  if (!chips || !chips.length) return '';
  return '<div class="flex flex-wrap gap-1.5 mt-2">' + chips.map(function (c) {
    return '<span class="evidence-chip"><i class="fa-solid fa-link text-[9px]"></i>' + c + '</span>';
  }).join('') + '</div>';
}
function aiControls() {
  return '<div class="flex flex-wrap items-center gap-1 mt-2.5 pt-2.5 border-t border-slate-100">' +
    '<button onclick="toast(\'Maklum balas direkod · membantu\')" class="text-[11px] font-semibold text-slate-500 hover:text-perkeso px-2 py-1 rounded"><i class="fa-regular fa-thumbs-up mr-1"></i>Membantu</button>' +
    '<button onclick="toast(\'Maklum balas direkod · tidak membantu\')" class="text-[11px] font-semibold text-slate-500 hover:text-perkeso px-2 py-1 rounded"><i class="fa-regular fa-thumbs-down mr-1"></i>Tidak</button>' +
    '<button onclick="toast(\'Menterjemah · BM · EN · 中文 · தமிழ் (demo)\')" class="text-[11px] font-semibold text-slate-500 hover:text-perkeso px-2 py-1 rounded"><i class="fa-solid fa-language mr-1"></i>Terjemah</button>' +
    '<button onclick="toast(\'Membaca kuat · text-to-speech (demo)\')" class="text-[11px] font-semibold text-slate-500 hover:text-perkeso px-2 py-1 rounded"><i class="fa-solid fa-volume-high mr-1"></i>Baca</button>' +
    '</div>';
}
function aiCard(bodyHtml, opts) {
  opts = opts || {};
  return '<div class="ai-reveal bg-white border border-perkeso/20 rounded-2xl shadow-sm overflow-hidden">' +
    '<div class="flex items-center gap-2 bg-perkeso-light px-4 py-2 border-b border-perkeso/10">' +
    '<span class="w-6 h-6 rounded-full bg-perkeso text-white flex items-center justify-center text-xs"><i class="fa-solid fa-robot"></i></span>' +
    '<span class="text-xs font-bold text-perkeso">BotCounsellor</span>' +
    '<span class="ml-auto text-[10px] font-semibold text-slate-400 uppercase tracking-wide">AI · dijana</span></div>' +
    '<div class="p-4 text-sm text-slate-700 leading-relaxed">' + bodyHtml + aiEvidence(opts.evidence) +
    (opts.controls === false ? '' : aiControls()) + '</div></div>';
}

/* Word-by-word streaming into an element, with the blinking caret. */
function streamText(el, text, done) {
  if (!el) { if (done) done(); return; }
  var words = String(text).split(' '); var i = 0;
  el.classList.add('stream-caret'); el.textContent = '';
  var iv = setInterval(function () {
    el.textContent += (i ? ' ' : '') + words[i]; i++;
    if (i >= words.length) { clearInterval(iv); el.classList.remove('stream-caret'); if (done) done(); }
  }, 42);
}

/* Small helpers reused by the new screens */
function miniStat(val, label, col) {
  return '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5"><div class="text-3xl font-extrabold ' + (col || 'text-perkeso') + '">' + val + '</div><div class="text-sm text-slate-500 mt-1">' + label + '</div></div>';
}
function sectionHead(title, sub) {
  return '<div class="mb-5"><h2 class="text-2xl font-bold text-slate-800">' + title + '</h2>' + (sub ? '<p class="text-slate-500 text-sm">' + sub + '</p>' : '') + '</div>';
}
function trustStrip(text) {
  return '<div class="flex items-start gap-2 bg-perkeso-light border border-perkeso/20 rounded-xl px-3 py-2 text-[12px] text-perkeso"><i class="fa-solid fa-shield-halved mt-0.5"></i><span>' + (text || '<span class="font-semibold">Privasi terjamin:</span> diproses di pelayan PERKESO di Malaysia · PII gate default-deny · PDPA dipatuhi.') + '</span></div>';
}

Object.assign(window, {
  statusTimeline, statusTimelineV, placementChip, placementBand,
  aiCard, aiEvidence, aiControls, streamText, miniStat, sectionHead, trustStrip
});

/* ============================================================================
   B1c · EIS CLAIMANT (Loss of Employment · Lindung Kerjaya) — the 5 tabs
   Persona: Zainal bin Abdullah, ex-Production Supervisor (manufacturing
   contracting), assigned to an ESO, pivoting toward logistics.
   ==========================================================================*/
const CLM = {
  name: 'Zainal bin Abdullah', from: 'Penyelia Pengeluaran', sector: 'Pembuatan',
  officer: 'Pn. Aisyah Rahman', office: 'Pejabat PERKESO Shah Alam, Selangor',
  jsa: { level: 'Bulan 2 / 6', amount: 'RM 1,350', next: '7 Julai 2026', pct: 33 },
  step: 3, placement: 78,
  appt: { date: '5 Julai 2026 · 10:00 pg', mode: 'Panggilan video', with: 'Pn. Aisyah Rahman' },
  // transferable-skill pivots into hiring industries
  pivots: [
    { role: 'Penyelia Gudang / Logistik', masco: '4321', score: 88, place: 84, dist: 7.5, why: 'Kemahiran penyeliaan operasi & kawalan inventori anda dipindahkan terus; industri logistik sedang mengambil pekerja secara aktif di Selangor.', ev: ['Padanan kemahiran 8/9', 'Logistik +14% permintaan', '7.5km'] },
    { role: 'Eksekutif Operasi', masco: '3341', score: 81, place: 76, dist: 5.0, why: 'Pengalaman menyelia pasukan pengeluaran memenuhi keperluan koordinasi operasi harian; jurang utama ialah pendedahan ERP.', ev: ['7/9 kemahiran', 'Jurang: ERP', '5.0km'] },
    { role: 'Penyelia Kawalan Kualiti', masco: '3122', score: 74, place: 68, dist: 12, why: 'Latar belakang pengeluaran memberi asas kukuh untuk peranan kualiti; sijil ringkas boleh menutup jurang.', ev: ['6/9 kemahiran', 'Sijil QA disyorkan', '12km'] }
  ]
};

function sub_claimant_recovery() {
  var el = document.getElementById('claimant-recovery'); if (!el) return;
  el.innerHTML =
    '<div class="bg-gradient-to-br from-perkeso to-perkeso-darker text-white rounded-2xl shadow-sm p-6 mb-6">' +
      '<div class="flex items-start justify-between flex-wrap gap-3">' +
        '<div><span class="text-[11px] font-bold uppercase tracking-wide bg-white/15 rounded-full px-3 py-1"><i class="fa-solid fa-life-ring mr-1"></i>Lindung Kerjaya · SIP</span>' +
        '<h2 class="text-2xl font-bold mt-2">Selamat kembali, ' + CLM.name.split(' ')[0] + '</h2>' +
        '<p class="text-blue-100 text-sm max-w-lg">Kami berjalan bersama anda — matlamatnya kembali bekerja secepat dan sesesuai mungkin. Tiada tekanan, satu langkah pada satu masa.</p></div>' +
        '<div class="text-right">' + placementChip(CLM.placement, 'Kebarangkalian penempatan') + '<p class="text-[11px] text-blue-200 mt-1">Dikira · boleh diaudit</p></div>' +
      '</div>' +
    '</div>' +
    '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-6">' +
      '<div class="flex items-center justify-between mb-4"><h3 class="font-bold text-slate-800">Program Penempatan Semula (RPP)</h3><span class="text-xs font-semibold text-gold-dark">Langkah semasa: Padanan Pantas</span></div>' +
      statusTimeline(STAGES_RECOVERY, CLM.step) +
    '</div>' +
    '<div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">' +
      // Next appointment
      '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">' +
        '<div class="w-11 h-11 rounded-xl bg-perkeso-light text-perkeso flex items-center justify-center text-lg mb-3"><i class="fa-solid fa-calendar-check"></i></div>' +
        '<p class="text-[11px] font-bold uppercase tracking-wide text-slate-400">Temujanji Pegawai Seterusnya</p>' +
        '<p class="font-bold text-slate-800 mt-1">' + CLM.appt.date + '</p>' +
        '<p class="text-sm text-slate-500">' + CLM.appt.mode + ' · ' + CLM.appt.with + '</p>' +
        '<div class="flex gap-2 mt-3"><button onclick="showSubTab(\'claimant\',\'officer\')" class="flex-1 text-sm font-semibold text-perkeso border border-perkeso/30 hover:bg-perkeso-light rounded-lg py-2 transition">Sedia untuk temujanji</button></div>' +
      '</div>' +
      // Allowance status
      '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">' +
        '<div class="w-11 h-11 rounded-xl bg-gold-light text-gold-dark flex items-center justify-center text-lg mb-3"><i class="fa-solid fa-hand-holding-dollar"></i></div>' +
        '<p class="text-[11px] font-bold uppercase tracking-wide text-slate-400">Status Elaun (SIP)</p>' +
        '<p class="font-bold text-slate-800 mt-1">Elaun Mencari Pekerjaan · ' + CLM.jsa.amount + '</p>' +
        '<p class="text-sm text-slate-500">' + CLM.jsa.level + ' · bayaran seterusnya ' + CLM.jsa.next + '</p>' +
        '<div class="mt-2 h-2 rounded-full bg-slate-100 overflow-hidden"><div class="h-full bar-gold rounded-full" style="width:' + CLM.jsa.pct + '%"></div></div>' +
        '<p class="text-[11px] text-slate-400 mt-2"><i class="fa-solid fa-circle-info mr-1"></i>Dipapar dari sistem SIP/PERKESO — baca sahaja.</p>' +
      '</div>' +
      // What to do next
      '<div class="bg-perkeso-light border border-perkeso/20 rounded-2xl p-5">' +
        '<div class="w-11 h-11 rounded-xl bg-perkeso text-white flex items-center justify-center text-lg mb-3"><i class="fa-solid fa-bolt"></i></div>' +
        '<p class="text-[11px] font-bold uppercase tracking-wide text-perkeso">Apa Perlu Buat Seterusnya</p>' +
        '<p class="font-bold text-slate-800 mt-1">Semak 3 padanan pantas berhampiran</p>' +
        '<p class="text-sm text-slate-600">Anda berpeluang tinggi ditempatkan dalam peranan ini sekarang.</p>' +
        '<button onclick="showSubTab(\'claimant\',\'fastmatch\')" class="mt-3 w-full bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-lg py-2 text-sm transition">Buka Padanan Pantas</button>' +
      '</div>' +
    '</div>' +
    '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">' +
      '<div class="flex items-center justify-between mb-3"><h3 class="font-bold text-slate-800">Padanan Pantas Teratas</h3><button onclick="showSubTab(\'claimant\',\'fastmatch\')" class="text-xs font-semibold text-perkeso hover:underline">Lihat semua →</button></div>' +
      '<div class="grid grid-cols-1 md:grid-cols-3 gap-3">' + CLM.pivots.map(function (p) {
        return '<div class="border border-slate-200 rounded-xl p-4"><div class="flex items-center justify-between mb-1.5">' + placementChip(p.place) + '<span class="text-xs font-mono text-slate-400">MASCO ' + p.masco + '</span></div>' +
          '<p class="font-bold text-slate-800 text-sm">' + p.role + '</p><p class="text-xs text-slate-500">' + p.dist + 'km · padanan ' + p.score + '%</p></div>';
      }).join('') + '</div>' +
      '<p class="text-xs text-slate-400 mt-3">Selebihnya pengalaman Pencari Kerja penuh (padanan, resume, BotCounsellor) kekal tersedia — <button onclick="showScreen(\'seeker\')" class="text-perkeso font-semibold hover:underline">teruskan ke padanan kerja penuh</button>.</p>' +
    '</div>';
}

function sub_claimant_assessment() {
  var el = document.getElementById('claimant-assessment'); if (!el) return;
  el.innerHTML =
    sectionHead('Penilaian Kebolehgajian & Jurang Kemahiran', 'Di mana anda berdiri sekarang — jujur, menyokong, dan boleh ditindak.') +
    '<div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">' +
      '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 text-center"><p class="text-[11px] font-bold uppercase tracking-wide text-slate-400">Risiko Kebolehgajian</p><p class="text-3xl font-extrabold text-gold-dark mt-1">Sederhana</p><p class="text-xs text-slate-500 mt-1">industri asal mengecil</p></div>' +
      '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 text-center"><p class="text-[11px] font-bold uppercase tracking-wide text-slate-400">Anggaran Masa Kembali Bekerja</p><p class="text-3xl font-extrabold text-perkeso mt-1">6–10 mgg</p><p class="text-xs text-slate-500 mt-1">pekerja serupa di Selangor</p></div>' +
      '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 text-center"><p class="text-[11px] font-bold uppercase tracking-wide text-slate-400">Kebarangkalian Penempatan</p><div class="mt-2">' + placementChip(CLM.placement) + '</div><p class="text-xs text-slate-500 mt-2">selepas pivot ke logistik</p></div>' +
    '</div>' +
    aiCard('<span class="font-semibold">Bacaan kebolehgajian anda:</span> Kemahiran penyeliaan operasi dan kawalan inventori anda kekal <span class="font-semibold">dalam permintaan stabil</span> dalam lingkungan 20km. Industri pembuatan asal anda mengecil, tetapi <span class="font-semibold">logistik &amp; gudang sedang mengambil pekerja secara aktif</span>. Jurang utama untuk peranan bergaji lebih tinggi ialah pendedahan ERP — satu kursus pendek boleh menutupnya.', { evidence: ['Sumber: data padanan + LMI Selangor', 'Logistik +14% jawatan', 'Jurang: ERP'] }) +
    '<div class="mt-6"><div class="flex items-center justify-between mb-3"><h3 class="font-bold text-slate-800">Kemahiran Boleh Pindah → Industri yang Mengambil Pekerja</h3><span class="text-xs text-slate-400">"industri saya mati" → "di sini kemahiran anda menang"</span></div>' +
      '<div class="grid grid-cols-1 lg:grid-cols-3 gap-4">' + CLM.pivots.map(function (p) {
        return '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">' +
          '<div class="flex items-center justify-between mb-2"><span class="text-2xl font-extrabold text-perkeso">' + p.score + '%</span>' + placementChip(p.place) + '</div>' +
          '<p class="font-bold text-slate-800">' + p.role + '</p><p class="text-xs text-slate-500 mb-2">MASCO ' + p.masco + ' · ' + p.dist + 'km</p>' +
          '<div class="bg-perkeso-light/50 border border-perkeso/10 rounded-lg p-2.5 text-[12px] text-slate-600"><i class="fa-solid fa-robot text-perkeso mr-1"></i>' + p.why + '</div>' +
          aiEvidence(p.ev) +
          '<button onclick="showSubTab(\'claimant\',\'fastmatch\')" class="mt-3 w-full bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-lg py-2 text-sm transition">Lihat peranan sepadan</button>' +
        '</div>';
      }).join('') + '</div></div>';
}

function sub_claimant_fastmatch() {
  var el = document.getElementById('claimant-fastmatch'); if (!el) return;
  el.innerHTML =
    sectionHead('Padanan Pantas', 'Enjin padanan dipincang ke arah kebarangkalian penempatan &amp; jarak — peranan berhampiran di mana anda kompetitif sekarang.') +
    '<div class="bg-perkeso-light border border-perkeso/20 rounded-xl p-3.5 mb-5 text-sm text-perkeso flex items-center gap-3"><i class="fa-solid fa-bolt"></i><span>Diutamakan: <span class="font-semibold">kebarangkalian penempatan tinggi</span> + berdekatan. Setiap keputusan boleh dijelaskan.</span></div>' +
    '<div class="space-y-4">' + CLM.pivots.map(function (p) {
      return '<article class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">' +
        '<div class="flex items-start gap-4"><div class="w-12 h-12 rounded-xl bg-perkeso-light text-perkeso flex items-center justify-center text-xl font-bold shrink-0"><i class="fa-solid fa-truck-ramp-box"></i></div>' +
        '<div class="flex-1 min-w-0"><div class="flex items-start justify-between gap-3 flex-wrap">' +
        '<div><h4 class="font-bold text-slate-800">' + p.role + '</h4><p class="text-sm text-slate-500">Pelbagai majikan · ' + p.dist + 'km dari rumah anda · MASCO ' + p.masco + '</p></div>' +
        '<div class="flex items-center gap-2">' + placementChip(p.place, 'Penempatan') + '<span class="text-2xl font-extrabold text-perkeso leading-none">' + p.score + '%</span></div></div>' +
        '<div class="mt-3 bg-slate-50 rounded-lg p-3 text-[13px] text-slate-600"><i class="fa-solid fa-robot text-perkeso mr-1"></i><span class="font-semibold">Kenapa taruhan realistik:</span> ' + p.why + '</div>' +
        aiEvidence(p.ev) +
        '<div class="mt-3 flex justify-end gap-2"><button onclick="openChat()" class="text-sm font-semibold text-perkeso border border-perkeso/30 hover:bg-perkeso-light rounded-lg px-4 py-2 transition">Tanya BotCounsellor</button>' +
        '<button onclick="applyJob(\'' + p.role + '\',\'Majikan logistik\')" class="bg-perkeso hover:bg-perkeso-dark text-white text-sm font-bold rounded-lg px-5 py-2 transition">Mohon sekali klik</button></div>' +
        '</div></div></article>';
    }).join('') + '</div>';
}

function sub_claimant_officer() {
  var el = document.getElementById('claimant-officer'); if (!el) return;
  el.innerHTML =
    sectionHead('Pegawai Saya', 'Sokongan manusia dan alat digital adalah satu pengalaman — bukan automasi.') +
    '<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">' +
      '<div class="lg:col-span-1 space-y-6">' +
        '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 text-center">' +
          '<div class="w-20 h-20 rounded-full bg-gradient-to-br from-perkeso to-perkeso-dark text-white flex items-center justify-center text-2xl font-bold mx-auto shadow">AR</div>' +
          '<h3 class="mt-3 font-bold text-slate-800">' + CLM.officer + '</h3>' +
          '<p class="text-sm text-slate-500">Pegawai Khidmat Pekerjaan (ESO)</p>' +
          '<p class="text-xs text-slate-400 mt-1">' + CLM.office + '</p>' +
          '<div class="flex gap-2 mt-4"><button onclick="toast(\'Panggilan diminta · pegawai akan hubungi anda\')" class="flex-1 text-sm font-semibold text-perkeso border border-perkeso/30 hover:bg-perkeso-light rounded-lg py-2 transition"><i class="fa-solid fa-phone mr-1"></i>Minta hubungi</button></div>' +
        '</div>' +
        '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">' +
          '<h4 class="font-bold text-slate-800 mb-3">Temujanji</h4>' +
          statusTimelineV([{ label: 'Sesi pengenalan & penilaian', meta: '21 Jun 2026 · selesai' }, { label: 'Semakan padanan pantas', meta: '5 Julai 2026 · 10:00 pg (video)' }, { label: 'Susulan penempatan', meta: 'Akan dijadualkan' }], 1) +
        '</div>' +
      '</div>' +
      '<div class="lg:col-span-2 space-y-6">' +
        '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">' +
          '<h4 class="font-bold text-slate-800 mb-3">Perbualan (dikongsi dengan pegawai)</h4>' +
          '<div class="space-y-3 mb-4">' +
            '<div class="flex gap-2.5"><div class="w-8 h-8 rounded-full bg-perkeso text-white flex items-center justify-center text-xs shrink-0">AR</div><div class="bg-slate-50 rounded-2xl rounded-bl-md px-4 py-2.5 text-sm text-slate-700">Salam Encik Zainal, saya lihat 3 peranan logistik sepadan tinggi. Mari bincang dalam sesi video Jumaat ini.</div></div>' +
            '<div class="flex justify-end"><div class="bg-perkeso text-white rounded-2xl rounded-br-md px-4 py-2.5 text-sm max-w-[80%]">Baik, terima kasih. Saya akan sedia dokumen.</div></div>' +
          '</div>' +
          '<div class="flex items-center gap-2 bg-slate-100 rounded-full pl-4 pr-2 py-1.5"><input type="text" placeholder="Taip mesej kepada pegawai anda…" class="flex-1 bg-transparent outline-none text-sm"><button onclick="toast(\'Mesej dihantar kepada pegawai (demo)\')" class="w-9 h-9 rounded-full bg-perkeso text-white flex items-center justify-center"><i class="fa-solid fa-paper-plane text-sm"></i></button></div>' +
        '</div>' +
        aiCard('<span class="font-semibold">Persediaan temujanji:</span> Bawa kad pengenalan, resume terkini, dan senarai kemahiran penyeliaan. Pegawai anda berkemungkinan membincangkan pivot ke logistik dan kursus ERP pendek. Ingin saya jana senarai semak persediaan penuh?', { evidence: ['Berdasarkan: jenis temujanji RPP', 'Profil anda'] }) +
        '<div class="bg-gold-light border border-gold/30 rounded-xl p-4 text-sm text-slate-700"><i class="fa-solid fa-user-shield text-gold-dark mr-1.5"></i>Setiap cadangan AI yang pegawai bertindak ke atasnya <span class="font-semibold">disemak oleh manusia</span>. Anda melihat sokongan, bukan automasi.</div>' +
      '</div>' +
    '</div>';
}

function sub_claimant_activity() {
  var el = document.getElementById('claimant-activity'); if (!el) return;
  var acts = [
    { ic: 'fa-paper-plane', c: 'text-perkeso', t: 'Memohon Penyelia Gudang / Logistik', w: 'Semalam' },
    { ic: 'fa-calendar-check', c: 'text-green-600', t: 'Menghadiri sesi penilaian dengan pegawai', w: '21 Jun' },
    { ic: 'fa-graduation-cap', c: 'text-gold-dark', t: 'Memulakan kursus "Asas Sistem ERP"', w: '19 Jun' },
    { ic: 'fa-magnifying-glass', c: 'text-slate-500', t: '8 carian kerja disimpan sebagai alert', w: '18 Jun' }
  ];
  var commits = [
    { t: 'Mohon sekurang-kurangnya 3 jawatan / minggu', done: true },
    { t: 'Hadiri temujanji pegawai 5 Julai', done: false },
    { t: 'Lengkapkan modul 1 kursus ERP', done: false }
  ];
  el.innerHTML =
    sectionHead('Aktiviti & Komitmen', 'Dibingkai sebagai kemajuan, bukan pemantauan — untuk membantu anda kekal aktif &amp; disokong.') +
    '<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">' +
      '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6"><h3 class="font-bold text-slate-800 mb-4">Aktiviti Mencari Kerja Terkini</h3><div class="space-y-3">' +
        acts.map(function (a) { return '<div class="flex items-start gap-3"><i class="fa-solid ' + a.ic + ' ' + a.c + ' mt-0.5"></i><div class="flex-1"><p class="text-sm font-semibold text-slate-800">' + a.t + '</p><p class="text-xs text-slate-400">' + a.w + '</p></div></div>'; }).join('') +
      '</div></div>' +
      '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6"><h3 class="font-bold text-slate-800 mb-4">Komitmen Program</h3><div class="space-y-3">' +
        commits.map(function (c) { return '<div class="flex items-center gap-3 p-3 rounded-xl border border-slate-100"><span class="w-6 h-6 rounded-full flex items-center justify-center text-xs ' + (c.done ? 'bg-green-100 text-green-600' : 'bg-slate-100 text-slate-400') + '"><i class="fa-solid ' + (c.done ? 'fa-check' : 'fa-hourglass-half') + '"></i></span><span class="text-sm ' + (c.done ? 'text-slate-500 line-through' : 'text-slate-700 font-medium') + '">' + c.t + '</span></div>'; }).join('') +
        '<div class="bg-perkeso-light border border-perkeso/20 rounded-xl p-3 text-[13px] text-perkeso mt-2"><i class="fa-solid fa-circle-info mr-1"></i>Peringatan mesra dihantar melalui pusat notifikasi — untuk membantu anda kekal patuh &amp; disokong.</div>' +
      '</div></div>' +
    '</div>';
}

Object.assign(window, {
  sub_claimant_recovery, sub_claimant_assessment, sub_claimant_fastmatch,
  sub_claimant_officer, sub_claimant_activity
});

/* ============================================================================
   B1d · STUDENT / CAREER EXPLORER — the 5 tabs (Discover→Explore→Build→Upskill)
   Persona: Iman binti Yusof, final-year student, thin work history.
   ==========================================================================*/
const ST_INTERNS = [
  { t: 'Internship: Data Analyst', co: 'Maybank Berhad', loc: 'Kuala Lumpur', dist: 4, score: 82, stipend: 'RM 1,200' },
  { t: 'Graduate Trainee — Finance', co: 'CIMB Group', loc: 'Petaling Jaya', dist: 9, score: 78, stipend: 'RM 2,500' },
  { t: 'Internship: Marketing Assistant', co: 'Shopee Malaysia', loc: 'Kuala Lumpur', dist: 5, score: 74, stipend: 'RM 1,000' },
  { t: 'Junior Software Intern', co: 'Grab Malaysia', loc: 'KL Sentral', dist: 6, score: 71, stipend: 'RM 1,500' }
];
const ST_QUIZ = [
  { q: 'Apa yang paling menarik minat anda?', opts: [['Menganalisis data & corak', 'data'], ['Membantu & berinteraksi dengan orang', 'people'], ['Mencipta & mereka bentuk', 'create'], ['Menyusun & mengurus sistem', 'organise']] },
  { q: 'Dalam projek berkumpulan, anda biasanya…', opts: [['Menyusun angka & hasil', 'data'], ['Menyelaras pasukan', 'organise'], ['Mereka bentuk persembahan', 'create'], ['Membentangkan kepada orang ramai', 'people']] },
  { q: 'Subjek yang anda paling seronok?', opts: [['Matematik / Statistik', 'data'], ['Perniagaan / Pengurusan', 'organise'], ['Seni / Media', 'create'], ['Psikologi / Komunikasi', 'people']] },
  { q: 'Persekitaran kerja ideal anda?', opts: [['Fokus & analitikal', 'data'], ['Berstruktur & teratur', 'organise'], ['Kreatif & fleksibel', 'create'], ['Sosial & bekerjasama', 'people']] },
  { q: 'Kejayaan bermakna…', opts: [['Menyelesaikan masalah rumit', 'data'], ['Sistem berjalan lancar', 'organise'], ['Menghasilkan sesuatu yang unik', 'create'], ['Memberi impak kepada orang lain', 'people']] }
];
const ST_QUIZ_MAP = {
  data: { t: 'Analitikal & Data', careers: ['Data Analyst', 'Business Analyst', 'Akauntan'], key: 'data' },
  organise: { t: 'Pengurusan & Operasi', careers: ['Pengurus Projek', 'Eksekutif Operasi', 'Pentadbir'], key: 'akaun' },
  create: { t: 'Kreatif & Reka Bentuk', careers: ['Graphic Designer', 'Marketing Executive', 'UX Designer'], key: 'default' },
  people: { t: 'Manusia & Komunikasi', careers: ['HR Executive', 'Customer Success', 'Jururawat'], key: 'jururawat' }
};
var stQuiz = { i: 0, scores: {}, target: 'student-quiz' };

function sub_student_explore() {
  var el = document.getElementById('student-explore'); if (!el) return;
  var tiles = [
    { ic: 'fa-chart-line', t: 'Kewangan & Perakaunan', k: 'akaun' }, { ic: 'fa-microchip', t: 'Teknologi & Data', k: 'data' },
    { ic: 'fa-heart-pulse', t: 'Kesihatan', k: 'jururawat' }, { ic: 'fa-palette', t: 'Kreatif & Media', k: 'default' },
    { ic: 'fa-briefcase', t: 'Perniagaan', k: 'akaun' }, { ic: 'fa-circle-question', t: 'Saya belum pasti', k: 'quiz' }
  ];
  el.innerHTML =
    '<div class="bg-gradient-to-br from-green-600 to-emerald-700 text-white rounded-2xl shadow-sm p-6 mb-6">' +
      '<span class="text-[11px] font-bold uppercase tracking-wide bg-white/15 rounded-full px-3 py-1"><i class="fa-solid fa-graduation-cap mr-1"></i>Terokai · Discover</span>' +
      '<h2 class="text-2xl font-bold mt-2">Apa yang anda ingin terokai?</h2>' +
      '<p class="text-green-50 text-sm max-w-lg">Tiada sejarah kerja? Tidak mengapa. Mari mulakan dengan minat anda — BotCounsellor akan pandu selebihnya.</p>' +
      '<div class="flex gap-2 mt-4"><button onclick="openChat()" class="bg-white text-green-700 font-bold rounded-lg px-4 py-2 text-sm"><i class="fa-solid fa-robot mr-1"></i>Tanya BotCounsellor</button>' +
      '<button onclick="showSubTab(\'student\',\'quiz\')" class="bg-white/15 hover:bg-white/25 text-white font-bold rounded-lg px-4 py-2 text-sm">Ambil kuiz minat</button></div>' +
    '</div>' +
    '<h3 class="font-bold text-slate-800 mb-3">Bidang untuk diterokai</h3>' +
    '<div class="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">' + tiles.map(function (t) {
      var act = t.k === 'quiz' ? 'showSubTab(\'student\',\'quiz\')' : 'showScreen(\'seeker\');showSubTab(\'seeker\',\'pathway\');pathChip(\'' + t.t + '\')';
      return '<button onclick="' + act + '" class="lift text-left bg-white rounded-2xl border border-slate-200 p-4 shadow-sm"><div class="w-11 h-11 rounded-xl bg-green-50 text-green-600 flex items-center justify-center text-lg mb-2"><i class="fa-solid ' + t.ic + '"></i></div><p class="font-bold text-slate-800 text-sm">' + t.t + '</p></button>';
    }).join('') + '</div>' +
    '<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">' +
      '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6"><h3 class="font-bold text-slate-800 mb-3">Laluan Kerjaya Disyorkan</h3>' +
        '<div class="space-y-2">' + ['Data Analyst', 'Akauntan', 'Software Engineer'].map(function (c) {
          return '<button onclick="showScreen(\'seeker\');showSubTab(\'seeker\',\'pathway\');pathChip(\'' + c + '\')" class="w-full text-left flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:border-green-400 transition"><span class="font-semibold text-slate-800 text-sm">' + c + '</span><i class="fa-solid fa-arrow-right text-green-600"></i></button>';
        }).join('') + '</div></div>' +
      '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6"><h3 class="font-bold text-slate-800 mb-3">Latihan Industri Berhampiran</h3>' +
        '<div class="space-y-2">' + ST_INTERNS.slice(0, 3).map(function (n) {
          return '<div class="flex items-center justify-between p-3 rounded-xl border border-slate-200"><div><p class="font-semibold text-slate-800 text-sm">' + n.t + '</p><p class="text-xs text-slate-500">' + n.co + ' · ' + n.dist + 'km</p></div><span class="bg-green-100 text-green-700 text-xs font-bold rounded-lg px-2 py-1">' + n.score + '%</span></div>';
        }).join('') + '</div>' +
        '<button onclick="showSubTab(\'student\',\'intern\')" class="mt-3 w-full text-sm font-semibold text-green-700 border border-green-200 hover:bg-green-50 rounded-lg py-2 transition">Lihat semua latihan industri</button></div>' +
    '</div>';
}

/* One quiz/game player (defined for jobseeker B1b, reused by student B1d) —
   renders into stQuiz.target so the same component serves both screens. */
function renderQuizPlayer() {
  var el = document.getElementById(stQuiz.target); if (!el) return;
  if (stQuiz.i < ST_QUIZ.length) {
    var Q = ST_QUIZ[stQuiz.i]; var pct = Math.round(stQuiz.i / ST_QUIZ.length * 100);
    el.innerHTML =
      '<div class="max-w-xl mx-auto">' +
        '<div class="flex items-center justify-between mb-2 text-sm"><span class="font-semibold text-slate-600">Soalan ' + (stQuiz.i + 1) + ' / ' + ST_QUIZ.length + '</span><span class="text-slate-400">Kuiz Minat &amp; Kekuatan</span></div>' +
        '<div class="h-2 rounded-full bg-slate-100 overflow-hidden mb-5"><div class="h-full bar-green rounded-full" style="width:' + pct + '%;transition:width .4s ease"></div></div>' +
        '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 ai-reveal">' +
          '<h3 class="text-lg font-bold text-slate-800 mb-4">' + Q.q + '</h3>' +
          '<div class="space-y-2.5">' + Q.opts.map(function (o) {
            return '<button onclick="stQuizAnswer(\'' + o[1] + '\')" class="w-full text-left px-4 py-3 rounded-xl border border-slate-200 hover:border-green-500 hover:bg-green-50 transition text-sm font-medium text-slate-700">' + o[0] + '</button>';
          }).join('') + '</div>' +
          '<p class="text-center text-xs text-slate-400 mt-4"><i class="fa-solid fa-wand-magic-sparkles mr-1"></i>Tiada jawapan salah — ini membantu menajamkan cadangan anda.</p>' +
        '</div></div>';
  } else {
    var top = Object.keys(stQuiz.scores).sort(function (a, b) { return stQuiz.scores[b] - stQuiz.scores[a]; })[0] || 'data';
    var r = ST_QUIZ_MAP[top];
    el.innerHTML =
      '<div class="max-w-xl mx-auto">' +
        '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 text-center ai-reveal">' +
          '<div class="w-16 h-16 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-2xl mx-auto mb-3"><i class="fa-solid fa-star"></i></div>' +
          '<p class="text-[11px] font-bold uppercase tracking-wide text-slate-400">Kekuatan &amp; Minat Utama Anda</p>' +
          '<h3 class="text-2xl font-bold text-slate-800 mt-1">' + r.t + '</h3>' +
          '<div class="mt-4 text-left">' + aiCard('Berdasarkan jawapan anda, anda cenderung ke arah <span class="font-semibold">' + r.t + '</span>. Kerjaya yang sesuai termasuk ' + r.careers.join(', ') + '. Ini menajamkan padanan &amp; laluan kerjaya yang kami cadangkan kepada anda.', { evidence: ['5 jawapan kuiz', 'Padanan minat'] }) + '</div>' +
          '<div class="mt-4 flex flex-wrap justify-center gap-2">' + r.careers.map(function (c) { return '<button onclick="showScreen(\'seeker\');showSubTab(\'seeker\',\'pathway\');pathChip(\'' + c + '\')" class="bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 rounded-full px-3 py-1.5 text-sm font-semibold transition">' + c + ' →</button>'; }).join('') + '</div>' +
          '<div class="mt-5 flex items-center justify-center gap-3">' +
          '<button onclick="stQuizStart(\'' + stQuiz.target + '\')" class="text-sm font-semibold text-slate-500 hover:text-green-700"><i class="fa-solid fa-rotate-left mr-1"></i>Ambil semula</button>' +
          (stQuiz.target === 'seeker-assessment' ? '<button onclick="sub_seeker_assessment()" class="text-sm font-semibold text-perkeso hover:underline">Kembali ke penilaian</button>' : '') +
          '</div>' +
        '</div></div>';
  }
}
function sub_student_quiz() { if (stQuiz.target !== 'student-quiz') stQuiz = { i: 0, scores: {}, target: 'student-quiz' }; renderQuizPlayer(); }
function stQuizStart(target) { stQuiz = { i: 0, scores: {}, target: target || 'student-quiz' }; renderQuizPlayer(); }
function stQuizAnswer(cat) { stQuiz.scores[cat] = (stQuiz.scores[cat] || 0) + 1; stQuiz.i++; renderQuizPlayer(); }

function sub_student_compare() {
  var el = document.getElementById('student-compare'); if (!el) return;
  var opts = [['data', 'Data Scientist'], ['akaun', 'Pengurus Akaun'], ['software', 'Software Engineer'], ['jururawat', 'Ketua Jururawat']];
  el.innerHTML =
    sectionHead('Banding Kerjaya', 'Lihat dua kerjaya sebelah-menyebelah — gaji, kemahiran &amp; laluan.') +
    '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 mb-5 flex flex-col sm:flex-row items-center gap-3">' +
      '<select id="stCmpA" class="flex-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none">' + opts.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') + '</select>' +
      '<span class="text-slate-400 font-bold">lawan</span>' +
      '<select id="stCmpB" class="flex-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none">' + opts.map(function (o, i) { return '<option value="' + o[0] + '"' + (i === 1 ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
      '<button onclick="stCompareRun()" class="bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl px-5 py-2.5 text-sm transition shrink-0 w-full sm:w-auto">Bandingkan</button>' +
    '</div><div id="stCmpOut"></div>';
  stCompareRun();
}
function stCmpCol(key) {
  var p = PATHWAYS[key] || PATHWAYS['default'];
  return '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">' +
    '<h3 class="font-bold text-slate-800 text-lg mb-1">' + p.goal + '</h3><p class="text-xs text-slate-400 mb-3">Permintaan: <span class="font-semibold text-green-600">' + p.demand + '</span> · ' + p.vac.toLocaleString() + ' jawatan</p>' +
    '<p class="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-1">Laluan &amp; Gaji</p>' +
    '<div class="space-y-1.5 mb-3">' + p.stages.map(function (s) { return '<div class="flex items-center justify-between text-sm"><span class="text-slate-700">' + s.role + '</span><span class="font-semibold text-perkeso text-xs">' + s.sal + '</span></div>'; }).join('') + '</div>' +
    '<p class="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-1">Kemahiran</p><div class="flex flex-wrap gap-1.5">' + p.skills.map(function (s) { return '<span class="bg-green-50 text-green-700 rounded-md px-2 py-0.5 text-xs">' + s + '</span>'; }).join('') + '</div></div>';
}
function stCompareRun() {
  var a = (document.getElementById('stCmpA') || {}).value || 'data';
  var b = (document.getElementById('stCmpB') || {}).value || 'akaun';
  var out = document.getElementById('stCmpOut'); if (!out) return;
  out.innerHTML = '<div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">' + stCmpCol(a) + stCmpCol(b) + '</div>' +
    aiCard('Kedua-dua laluan berdaya maju. Jika anda suka menganalisis, laluan pertama lebih memberi ganjaran awal; jika anda suka struktur &amp; kepimpinan, laluan kedua berkembang mantap ke peranan pengurusan. Ingin saya bandingkan keperluan kemasukan untuk anda?', { evidence: ['Data taksonomi', 'LMI Malaysia'] });
}

function sub_student_readiness() {
  var el = document.getElementById('student-readiness'); if (!el) return;
  var have = ['Excel', 'Komunikasi', 'Kerja Berpasukan'];
  var need = ['SQL', 'Python', 'Data Visualization'];
  el.innerHTML =
    sectionHead('Kesediaan &amp; Laluan Pembelajaran', 'Pasport kemahiran anda bermula kosong dan terisi apabila anda belajar.') +
    '<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">' +
      '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 text-center"><p class="text-[11px] font-bold uppercase tracking-wide text-slate-400">Penunjuk Kesediaan (untuk Data Analyst)</p>' +
        '<div class="relative w-32 h-32 mx-auto my-3"><svg viewBox="0 0 120 120" class="w-full h-full -rotate-90"><circle cx="60" cy="60" r="52" fill="none" stroke="#E2E8F0" stroke-width="12"/><circle cx="60" cy="60" r="52" fill="none" stroke="#16a34a" stroke-width="12" stroke-linecap="round" stroke-dasharray="326" stroke-dashoffset="150"/></svg><div class="absolute inset-0 flex flex-col items-center justify-center"><span class="text-3xl font-extrabold text-slate-800">54%</span><span class="text-[10px] text-slate-400">sedia</span></div></div>' +
        '<p class="text-sm text-slate-600">Satu perkara yang paling meningkatkan kesediaan: <span class="font-semibold text-green-700">belajar SQL</span>.</p></div>' +
      '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6"><h3 class="font-bold text-slate-800 mb-3">Pasport Kemahiran</h3>' +
        '<p class="text-[11px] font-bold uppercase text-slate-400 mb-1.5">Ada</p><div class="flex flex-wrap gap-1.5 mb-3">' + have.map(function (s) { return '<span class="bg-green-100 text-green-700 rounded-md px-2.5 py-1 text-xs font-medium"><i class="fa-solid fa-check text-[9px] mr-1"></i>' + s + '</span>'; }).join('') + '</div>' +
        '<p class="text-[11px] font-bold uppercase text-slate-400 mb-1.5">Perlu (jurang)</p><div class="flex flex-wrap gap-1.5">' + need.map(function (s) { return '<span class="bg-slate-100 text-slate-500 rounded-md px-2.5 py-1 text-xs font-medium border border-dashed border-slate-300">' + s + '</span>'; }).join('') + '</div></div>' +
      '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6"><h3 class="font-bold text-slate-800 mb-3">Laluan Pembelajaran</h3><div class="space-y-2 text-sm">' +
        [['fa-book', 'Asas SQL untuk Analisis Data', 'Kursus · 3 minggu'], ['fa-python', 'Python untuk Pemula', 'Kursus · 4 minggu'], ['fa-certificate', 'Sijil Google Data Analytics', 'Sijil · 3 bulan'], ['fa-briefcase', 'Latihan Industri Data Analyst', 'Latihan · disyorkan']].map(function (c) {
          return '<div class="flex items-center gap-3 p-2.5 rounded-xl border border-slate-100"><i class="fa-solid ' + c[0] + ' text-green-600"></i><div class="flex-1"><p class="font-semibold text-slate-800">' + c[1] + '</p><p class="text-xs text-slate-400">' + c[2] + '</p></div></div>';
        }).join('') + '</div><button onclick="toast(\'Pelan pembelajaran disimpan (demo)\')" class="mt-3 w-full text-sm font-semibold text-green-700 border border-green-200 hover:bg-green-50 rounded-lg py-2 transition">Simpan pelan</button></div>' +
    '</div>';
}

function sub_student_intern() {
  var el = document.getElementById('student-intern'); if (!el) return;
  el.innerHTML =
    sectionHead('Latihan Industri &amp; Peranan Permulaan', 'Padanan dikalibrasi untuk profil baru muncul — dengan label "peranan pertama yang baik".') +
    '<div class="space-y-4">' + ST_INTERNS.map(function (n) {
      var good = n.score >= 78;
      return '<article class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5"><div class="flex items-start gap-4">' +
        '<div class="w-12 h-12 rounded-xl bg-green-50 text-green-600 flex items-center justify-center text-xl font-bold shrink-0">' + n.co.charAt(0) + '</div>' +
        '<div class="flex-1 min-w-0"><div class="flex items-start justify-between gap-3 flex-wrap"><div><h4 class="font-bold text-slate-800">' + n.t + '</h4><p class="text-sm text-slate-500">' + n.co + ' · ' + n.loc + ' · ' + n.dist + 'km · Elaun ' + n.stipend + '</p></div>' +
        '<div class="text-right"><div class="text-2xl font-extrabold text-green-600 leading-none">' + n.score + '%</div>' + (good ? '<span class="text-[10px] font-bold text-green-700 bg-green-100 rounded-full px-2 py-0.5">Peranan pertama yang baik</span>' : '<span class="text-[10px] font-semibold text-slate-400">Regangan</span>') + '</div></div>' +
        '<div class="mt-3 flex justify-end gap-2"><button onclick="openChat()" class="text-sm font-semibold text-green-700 border border-green-200 hover:bg-green-50 rounded-lg px-4 py-2 transition">Bantuan resume pertama</button><button onclick="applyJob(\'' + n.t + '\',\'' + n.co + '\')" class="bg-green-600 hover:bg-green-700 text-white text-sm font-bold rounded-lg px-5 py-2 transition">Mohon</button></div>' +
        '</div></div></article>';
    }).join('') + '</div>';
}

Object.assign(window, {
  sub_student_explore, sub_student_quiz, sub_student_compare, sub_student_readiness, sub_student_intern,
  stQuizStart, stQuizAnswer, stCompareRun
});

/* ============================================================================
   B1b · JOBSEEKER tabs that were blank: Applications, Assessments, Programmes
   ==========================================================================*/
const SEEKER_APPS = [
  { job: 'Data Analyst', co: 'Maybank Berhad', stage: 2, when: '2 hari lalu', interview: { date: '8 Julai 2026 · 3:00 ptg', mode: 'Video · Google Meet' } },
  { job: 'Business Intelligence Analyst', co: 'Petronas Digital', stage: 1, when: '4 hari lalu' },
  { job: 'Junior Data Scientist', co: 'Grab Malaysia', stage: 0, when: 'Semalam' },
  { job: 'Pegawai Kewangan', co: 'CIMB Group', stage: 4, when: '2 minggu lalu', hired: true }
];
function sub_seeker_applications() {
  var el = document.getElementById('seeker-applications'); if (!el) return;
  var filters = ['Semua', 'Aktif', 'Temuduga', 'Tawaran', 'Ditutup'];
  el.innerHTML =
    sectionHead('Permohonan · Applicant Tracking', 'Jejak setiap permohonan melalui peringkat yang jelas — dengan penjadualan temuduga &amp; mesej.') +
    '<div class="flex flex-wrap gap-2 mb-5">' + filters.map(function (f, i) { return '<button class="text-xs font-semibold rounded-full px-3 py-1.5 border ' + (i === 0 ? 'bg-perkeso text-white border-perkeso' : 'bg-white text-slate-600 border-slate-200') + '">' + f + '</button>'; }).join('') + '</div>' +
    '<div class="space-y-4">' + SEEKER_APPS.map(function (a) {
      return '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">' +
        '<div class="flex items-start justify-between gap-3 flex-wrap mb-3"><div class="flex items-center gap-3">' +
        '<div class="w-11 h-11 rounded-xl bg-perkeso-light text-perkeso flex items-center justify-center text-lg font-bold">' + a.co.charAt(0) + '</div>' +
        '<div><h4 class="font-bold text-slate-800">' + a.job + '</h4><p class="text-sm text-slate-500">' + a.co + ' · dimohon ' + a.when + '</p></div></div>' +
        (a.hired ? '<span class="bg-green-100 text-green-700 text-xs font-bold rounded-full px-3 py-1">Diterima 🎉</span>' : '<span class="bg-perkeso-light text-perkeso text-xs font-bold rounded-full px-3 py-1">' + STAGES_APPLICATION[a.stage] + '</span>') +
        '</div>' +
        statusTimeline(STAGES_APPLICATION, a.stage) +
        (a.interview ? '<div class="mt-4 bg-perkeso-light/50 border border-perkeso/10 rounded-xl p-3.5 flex items-center justify-between flex-wrap gap-3"><div class="flex items-center gap-3"><i class="fa-solid fa-calendar-day text-perkeso text-lg"></i><div><p class="text-sm font-semibold text-slate-800">Temuduga: ' + a.interview.date + '</p><p class="text-xs text-slate-500">' + a.interview.mode + '</p></div></div><div class="flex gap-2"><button onclick="toast(\'Ditambah ke kalendar (demo)\')" class="text-xs font-semibold text-perkeso border border-perkeso/30 hover:bg-perkeso-light rounded-lg px-3 py-1.5"><i class="fa-solid fa-calendar-plus mr-1"></i>Kalendar</button><button onclick="openChat()" class="text-xs font-semibold bg-perkeso text-white rounded-lg px-3 py-1.5"><i class="fa-solid fa-robot mr-1"></i>Sedia temuduga</button></div></div>' : '') +
        (a.hired ? '<div class="mt-3"><button onclick="toast(\'Kongsi kisah kejayaan anda (demo)\')" class="text-sm font-semibold text-green-700 border border-green-200 hover:bg-green-50 rounded-lg px-4 py-2 transition"><i class="fa-solid fa-share-nodes mr-1"></i>Kongsi kisah kejayaan</button></div>' : '') +
        '</div>';
    }).join('') + '</div>';
}

function sub_seeker_assessment() {
  var el = document.getElementById('seeker-assessment'); if (!el) return;
  var cards = [
    { ic: 'fa-lightbulb', t: 'Kuiz Minat & Kekuatan', d: '5 soalan pantas untuk menajamkan cadangan kerjaya anda.', run: "stQuizStart('seeker-assessment')" },
    { ic: 'fa-user-gear', t: 'Penilaian Personaliti Kerja', d: 'Fahami gaya kerja anda — analitikal, kreatif, sosial atau berstruktur.', run: "stQuizStart('seeker-assessment')" },
    { ic: 'fa-gamepad', t: 'Permainan Interaktif Kerjaya', d: 'Cara menyeronokkan untuk meneroka bidang yang sesuai dengan anda.', run: "toast('Permainan kerjaya interaktif · demo')" }
  ];
  el.innerHTML =
    sectionHead('Penilaian &amp; Kuiz', 'Penilaian personaliti &amp; minat dan kuiz interaktif yang memberi cadangan lebih tepat.') +
    '<div class="grid grid-cols-1 md:grid-cols-3 gap-4">' + cards.map(function (c) {
      return '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6"><div class="w-12 h-12 rounded-xl bg-perkeso-light text-perkeso flex items-center justify-center text-xl mb-3"><i class="fa-solid ' + c.ic + '"></i></div>' +
        '<h3 class="font-bold text-slate-800">' + c.t + '</h3><p class="text-sm text-slate-500 mt-1 mb-4">' + c.d + '</p>' +
        '<button onclick="' + c.run + '" class="w-full bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-lg py-2 text-sm transition">Mula</button></div>';
    }).join('') + '</div>' +
    '<div class="mt-4 bg-perkeso-light border border-perkeso/20 rounded-xl p-3 text-[13px] text-perkeso"><i class="fa-solid fa-circle-info mr-1"></i>Keputusan penilaian menyuap enjin padanan untuk cadangan kerjaya &amp; latihan yang lebih peribadi.</div>';
}

function sub_seeker_programmes() {
  var el = document.getElementById('seeker-programmes'); if (!el) return;
  var progs = [
    { ic: 'fa-venus', t: 'Wanita Kembali Bekerja', d: 'Sokongan khusus untuk wanita yang kembali ke alam pekerjaan selepas rehat kerjaya.', ac: '#9333ea' },
    { ic: 'fa-wheelchair', t: 'OKU · Pekerjaan Inklusif', d: 'Padanan kerja mesra OKU, mod kebolehcapaian & majikan inklusif.', ac: '#0891b2' },
    { ic: 'fa-leaf', t: 'Orang Asli', d: 'Peluang & sokongan pekerjaan disesuaikan untuk komuniti Orang Asli.', ac: '#15803d' },
    { ic: 'fa-redo', t: 'Peluang Kedua', d: 'Permulaan baharu untuk bekas banduan & individu yang ingin memulakan semula.', ac: '#ea580c' },
    { ic: 'fa-user-clock', t: 'Kerjaya Pertengahan 40+', d: 'Program MYMidCareer40 — peralihan & peningkatan kemahiran untuk 40 tahun ke atas.', ac: '#005BAA' },
    { ic: 'fa-arrow-right-arrow-left', t: 'Transisi Tak Formal → Formal', d: 'Panduan + padanan sektor formal, dengan perlindungan & caruman yang menyusul.', ac: '#003561' }
  ];
  el.innerHTML =
    sectionHead('Program Sokongan', 'Sokongan yang anda layak — dirujuk ke program yang betul, bukan kotak hitam.') +
    '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">' + progs.map(function (p) {
      return '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col"><div class="w-12 h-12 rounded-xl flex items-center justify-center text-xl mb-3" style="background:' + p.ac + '1a;color:' + p.ac + '"><i class="fa-solid ' + p.ic + '"></i></div>' +
        '<h3 class="font-bold text-slate-800">' + p.t + '</h3><p class="text-sm text-slate-500 mt-1 mb-4 flex-1">' + p.d + '</p>' +
        '<button onclick="toast(\'Dirujuk ke program: ' + p.t + ' (demo)\')" class="w-full text-sm font-semibold text-white rounded-lg py-2 transition" style="background:' + p.ac + '">Mula &rarr;</button></div>';
    }).join('') + '</div>';
}

Object.assign(window, { sub_seeker_applications, sub_seeker_assessment, sub_seeker_programmes });

/* ============================================================================
   B2 · EMPLOYER tabs that were blank: Bulk upload, Talent search,
   Interviews & hiring workflow, Company microsite editor
   ==========================================================================*/
const EMP_BULK = [
  { title: 'Finance Executive', loc: 'Kuala Lumpur', sal: 'RM 4,000–5,000', masco: '2411 · Akauntan', bench: 'ok' },
  { title: 'Data Analyst', loc: 'Hibrid · KL', sal: 'RM 4,500–6,500', masco: '2511 · Systems Analyst', bench: 'ok' },
  { title: 'Senior Software Engineer', loc: 'Cyberjaya', sal: 'RM 3,000–4,000', masco: '2512 · Software Developer', bench: 'low' },
  { title: 'Customer Success Exec', loc: 'Kuala Lumpur', sal: 'RM 3,500–5,000', masco: '4222 · Contact Centre', bench: 'ok' },
  { title: 'Ops Lead (kosong)', loc: '—', sal: '—', masco: '—', bench: 'na' },
  { title: 'Mechanical Engineer', loc: 'Shah Alam', sal: 'RM 4,200–6,800', masco: '2144 · Mech. Engineer', bench: 'ok' }
];
function sub_employer_bulk() {
  var el = document.getElementById('employer-bulk'); if (!el) return;
  var bad = EMP_BULK.filter(function (r) { return r.bench === 'na'; }).length;
  var ok = EMP_BULK.length - bad;
  function dot(b) { return b === 'ok' ? '<span class="inline-flex items-center gap-1 text-green-600 text-xs"><span class="w-2 h-2 rounded-full bg-green-500"></span>Kompetitif</span>' : b === 'low' ? '<span class="inline-flex items-center gap-1 text-gold-dark text-xs"><span class="w-2 h-2 rounded-full bg-gold"></span>Bawah aras</span>' : '<span class="text-xs text-slate-300">—</span>'; }
  el.innerHTML =
    sectionHead('Muat Naik Pukal', 'Iklan berbilang jawatan sekali gus — dengan pemetaan MASCO auto &amp; penanda aras gaji setiap baris.') +
    '<div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-5"><div class="lg:col-span-1 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">' +
      trustStrip() +
      '<div class="mt-3 border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-perkeso transition cursor-pointer" onclick="toast(\'Fail contoh dimuatkan · 6 baris\')"><i class="fa-solid fa-file-csv text-3xl text-perkeso mb-2"></i><p class="text-sm font-semibold text-slate-700">Seret CSV / XLSX ke sini</p><p class="text-xs text-slate-400 mt-0.5">atau muat turun templat piawai</p></div>' +
      '<button onclick="toast(\'Templat piawai dimuat turun (demo)\')" class="mt-3 w-full text-sm font-semibold text-perkeso border border-perkeso/30 hover:bg-perkeso-light rounded-lg py-2 transition"><i class="fa-solid fa-download mr-1"></i>Muat turun templat</button>' +
      '<p class="text-[11px] text-slate-400 mt-3"><i class="fa-solid fa-shield-halved text-perkeso mr-1"></i>Tindakan tahan lasak (Temporal) — muat naik besar bertahan jika sambungan terputus.</p></div>' +
      '<div class="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">' +
        '<div class="px-5 py-3 border-b border-slate-100 flex items-center justify-between"><h3 class="font-bold text-slate-800">Semak Baris</h3>' + (bad ? '<span class="text-xs font-bold text-gold-dark bg-gold-light rounded-full px-3 py-1"><i class="fa-solid fa-triangle-exclamation mr-1"></i>' + bad + ' daripada ' + EMP_BULK.length + ' perlu perhatian</span>' : '') + '</div>' +
        '<div class="overflow-x-auto"><table class="w-full text-sm"><thead class="bg-slate-50 text-slate-500 text-xs uppercase"><tr><th class="text-left font-semibold px-4 py-2.5">Jawatan</th><th class="text-left font-semibold px-3 py-2.5">Lokasi</th><th class="text-left font-semibold px-3 py-2.5">Gaji</th><th class="text-left font-semibold px-3 py-2.5">MASCO (auto)</th><th class="text-left font-semibold px-3 py-2.5">Aras Gaji</th><th class="px-3 py-2.5"></th></tr></thead><tbody class="divide-y divide-slate-100">' +
        EMP_BULK.map(function (r) {
          var na = r.bench === 'na';
          return '<tr class="' + (na ? 'bg-gold-light/40' : '') + '"><td class="px-4 py-3 font-semibold text-slate-800">' + r.title + '</td><td class="px-3 py-3 text-slate-600">' + r.loc + '</td><td class="px-3 py-3 text-slate-600">' + r.sal + '</td><td class="px-3 py-3 text-xs font-mono text-perkeso">' + r.masco + '</td><td class="px-3 py-3">' + dot(r.bench) + '</td><td class="px-3 py-3 text-right">' + (na ? '<span class="text-xs font-semibold text-gold-dark"><i class="fa-solid fa-pen mr-1"></i>Betulkan</span>' : '<i class="fa-solid fa-circle-check text-green-500"></i>') + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="px-5 py-4 border-t border-slate-100 flex items-center justify-between flex-wrap gap-3"><p class="text-sm text-slate-600"><span class="font-bold text-slate-800">Terbitkan ' + ok + ' vakansi</span> · ' + bad + ' ditahan sebagai draf</p><button onclick="toast(\'' + ok + ' vakansi dihantar ke aliran kelulusan (demo)\')" class="bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-lg px-5 py-2.5 text-sm transition"><i class="fa-solid fa-paper-plane mr-1.5"></i>Terbitkan melalui aliran kelulusan</button></div>' +
      '</div></div>';
}

function sub_employer_talent() {
  var el = document.getElementById('employer-talent'); if (!el) return;
  el.innerHTML =
    sectionHead('Carian Bakat', 'Cari kumpulan bakat secara proaktif dengan padanan berasaskan kemahiran yang sama — bukan hanya pemohon.') +
    '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 mb-5 flex flex-col sm:flex-row gap-2"><div class="flex-1 flex items-center gap-2 px-3 border border-slate-200 rounded-xl"><i class="fa-solid fa-magnifying-glass text-slate-400"></i><input value="akauntan berpengalaman ERP, Selangor" class="w-full py-2.5 outline-none text-sm text-slate-700"></div><button onclick="toast(\'Enjin padanan menyusun 3.5 juta profil…\')" class="bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-xl px-6 py-2.5 text-sm transition"><i class="fa-solid fa-users-viewfinder text-gold mr-1"></i>Cari bakat</button></div>' +
    '<div class="grid grid-cols-1 gap-4">' + CANDIDATES.map(function (c) {
      return '<article class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5"><div class="flex items-start gap-4"><div class="w-12 h-12 rounded-xl bg-perkeso text-white flex items-center justify-center font-bold shrink-0">' + c.initial + '</div>' +
        '<div class="flex-1 min-w-0"><div class="flex items-start justify-between gap-3 flex-wrap"><div><h4 class="font-bold text-slate-800">' + c.name + '</h4><p class="text-sm text-slate-500">' + c.edu + ' · ' + c.exp + ' · ' + c.loc + '</p></div><div class="flex items-center gap-2">' + placementChip(c.score - 6, 'Suai') + '<span class="text-2xl font-extrabold text-perkeso leading-none">' + c.score + '%</span></div></div>' +
        '<div class="mt-2 flex flex-wrap gap-1.5">' + c.skills.map(function (s) { return '<span class="bg-perkeso-light text-perkeso rounded-md px-2 py-0.5 text-xs">' + s + '</span>'; }).join('') + '</div>' +
        '<div class="mt-2 bg-slate-50 rounded-lg p-2.5 text-[13px] text-slate-600"><i class="fa-solid fa-robot text-perkeso mr-1"></i><span class="font-semibold">Suai:</span> kukuh pada ' + c.skills.slice(0, 2).join(' &amp; ') + '. Jurang: ' + (c.gaps[0] || 'tiada ketara') + '.</div>' +
        '<div class="mt-3 flex justify-end"><button onclick="toast(\'Jemputan memohon dihantar kepada ' + c.name.split(' ')[0] + ' (demo)\')" class="bg-perkeso hover:bg-perkeso-dark text-white text-sm font-bold rounded-lg px-5 py-2 transition">Jemput memohon</button></div>' +
        '</div></div></article>';
    }).join('') + '</div>';
}

function sub_employer_interviews() {
  var el = document.getElementById('employer-interviews'); if (!el) return;
  var pipe = [
    { c: CANDIDATES[0], stage: 2 }, { c: CANDIDATES[1], stage: 1 }, { c: CANDIDATES[2], stage: 3 }
  ];
  el.innerHTML =
    sectionHead('Temuduga &amp; Aliran Pengambilan', 'Uruskan calon disenarai pendek melalui peringkat yang jelas — dengan cadangan AI, tahan lasak (Temporal).') +
    '<div class="space-y-4">' + pipe.map(function (p) {
      return '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">' +
        '<div class="flex items-start justify-between gap-3 flex-wrap mb-3"><div class="flex items-center gap-3"><div class="w-11 h-11 rounded-xl bg-perkeso text-white flex items-center justify-center font-bold">' + p.c.initial + '</div><div><h4 class="font-bold text-slate-800">' + p.c.name + '</h4><p class="text-sm text-slate-500">Finance Executive · padanan ' + p.c.score + '%</p></div></div>' +
        '<div class="flex items-center gap-2">' + placementChip(p.c.score - 4, 'Kebarangkalian ambil') + '</div></div>' +
        statusTimeline(STAGES_APPLICATION, p.stage) +
        '<div class="mt-4 flex flex-wrap gap-2"><button onclick="toast(\'Temuduga dijadualkan · calon dimaklumkan (demo)\')" class="text-sm font-semibold text-perkeso border border-perkeso/30 hover:bg-perkeso-light rounded-lg px-4 py-2 transition"><i class="fa-solid fa-calendar-plus mr-1"></i>Jadual temuduga</button>' +
        '<button onclick="toast(\'Penilaian dihantar (demo)\')" class="text-sm font-semibold text-perkeso border border-perkeso/30 hover:bg-perkeso-light rounded-lg px-4 py-2 transition"><i class="fa-solid fa-list-check mr-1"></i>Hantar penilaian</button>' +
        '<button onclick="interviewQs(\'' + p.c.name.replace(/'/g, '') + '\')" class="text-sm font-semibold bg-perkeso text-white rounded-lg px-4 py-2 transition"><i class="fa-solid fa-robot mr-1"></i>Soalan temuduga AI</button>' +
        '<button onclick="toast(\'Calon dimajukan (demo)\')" class="text-sm font-semibold text-green-700 border border-green-200 hover:bg-green-50 rounded-lg px-4 py-2 transition"><i class="fa-solid fa-arrow-right mr-1"></i>Majukan</button></div>' +
        '</div>';
    }).join('') + '</div>' +
    '<div class="mt-5">' + aiCard('Cadangan fokus temuduga untuk calon teratas: sahkan pendedahan <span class="font-semibold">ERP</span> (jurang dikenal pasti), dan terokai contoh <span class="font-semibold">pelaporan kewangan</span> dunia sebenar. Kekuatan: perincian tinggi. Risiko: pengalaman kepimpinan terhad.', { evidence: ['Sumber: profil calon', 'Jurang: ERP', 'Kebarangkalian ambil 88%'] }) + '</div>';
}

function sub_employer_microsite() {
  var el = document.getElementById('employer-microsite'); if (!el) return;
  var jobs = JOBS.filter(function (j) { return j.company === 'Grab Malaysia'; });
  el.innerHTML =
    sectionHead('Profil Syarikat · Microsite Awam', 'Edit microsite awam yang dilihat pencari kerja — dengan status disahkan &amp; ringkasan ulasan AI.') +
    '<div class="grid grid-cols-1 lg:grid-cols-2 gap-6"><div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">' +
      '<div class="flex items-center gap-2 bg-green-50 border border-green-200 rounded-xl p-3 text-sm text-slate-700"><i class="fa-solid fa-circle-check text-green-600"></i>Disahkan melalui Sistem Caruman PERKESO · lencana "Majikan Disahkan" dipaparkan awam</div>' +
      '<div><label class="text-xs font-semibold text-slate-500 uppercase tracking-wide">Nama Syarikat</label><input value="Grab Malaysia Sdn Bhd" class="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-perkeso"></div>' +
      '<div><label class="text-xs font-semibold text-slate-500 uppercase tracking-wide">Perihal / Budaya</label><textarea rows="3" class="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-perkeso resize-none">Pantas, fleksibel, mesra hibrid. Kami melabur dalam pertumbuhan bakat muda.</textarea></div>' +
      '<div class="grid grid-cols-2 gap-3"><div><label class="text-xs font-semibold text-slate-500 uppercase tracking-wide">Lokasi</label><input value="KL Sentral, Kuala Lumpur" class="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-perkeso"></div><div><label class="text-xs font-semibold text-slate-500 uppercase tracking-wide">Sektor</label><input value="Teknologi" class="mt-1 w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-perkeso"></div></div>' +
      '<button onclick="toast(\'Microsite dikemas kini (demo)\')" class="w-full bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-lg py-2.5 transition"><i class="fa-solid fa-floppy-disk mr-1.5"></i>Simpan microsite</button>' +
    '</div>' +
    '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6"><p class="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-2">Pratonton awam</p>' +
      '<div class="border border-slate-200 rounded-xl overflow-hidden"><div class="bg-gradient-to-r from-perkeso to-perkeso-darker text-white p-4 flex items-center gap-3"><div class="w-12 h-12 rounded-xl bg-white text-perkeso flex items-center justify-center text-xl font-extrabold">G</div><div><h3 class="font-bold">Grab Malaysia Sdn Bhd <i class="fa-solid fa-circle-check text-gold text-sm" title="Disahkan"></i></h3><p class="text-xs text-blue-100">Teknologi · <i class="fa-solid fa-star text-gold"></i> 4.4</p></div></div>' +
      '<div class="p-4"><div class="bg-gold-light border border-gold/30 rounded-lg p-3 text-[13px] text-slate-700 mb-3"><i class="fa-solid fa-robot text-gold-dark mr-1"></i><span class="font-semibold">Ringkasan sentimen AI:</span> Pekerja memuji fleksibiliti &amp; budaya pantas; sesetengah menyebut beban kerja tinggi pada waktu puncak.</div>' +
      '<p class="text-sm font-semibold text-slate-700 mb-1">Jawatan kosong (' + jobs.length + ')</p>' + (jobs.length ? jobs.map(function (j) { return '<div class="flex items-center justify-between text-sm py-1.5 border-b border-slate-100 last:border-0"><span class="text-slate-700">' + j.title + '</span><span class="text-xs text-slate-400">' + j.loc + '</span></div>'; }).join('') : '<p class="text-sm text-slate-400">Tiada jawatan aktif.</p>') +
      '</div></div></div>' +
    '</div>';
}

Object.assign(window, { sub_employer_bulk, sub_employer_talent, sub_employer_interviews, sub_employer_microsite });

/* ============================================================================
   B3 · ADMIN tabs that were blank: Events, Configuration, Moderation,
   Data migration, System health
   ==========================================================================*/
function sub_admin_events() {
  var el = document.getElementById('admin-events'); if (!el) return;
  var events = [
    { t: 'Karnival Kerjaya MYFutureJobs 2026', when: '14 hari lagi', where: 'MITEC, KL', emp: 120, reg: 3840, st: 'Akan datang' },
    { t: 'Hari Terbuka Kerjaya Teknologi', when: '21 hari lagi', where: 'Cyberjaya', emp: 42, reg: 980, st: 'Akan datang' },
    { t: 'Sesi Padanan Kerja OKU', when: 'Hari ini · LANGSUNG', where: 'MYCEC Shah Alam', emp: 18, reg: 260, st: 'Langsung' },
    { t: 'Karnival Kerjaya Johor 2026', when: 'Selesai', where: 'Persada Johor', emp: 88, reg: 5210, st: 'Selesai' }
  ];
  el.innerHTML =
    '<div class="flex items-start justify-between flex-wrap gap-3 mb-5"><div><h2 class="text-2xl font-bold text-slate-800">Pengurusan Acara &amp; Karnival Kerjaya</h2><p class="text-slate-500 text-sm">Seluruh kitaran hayat acara di dalam portal — penciptaan, penerbitan, pendaftaran &amp; hasil.</p></div>' +
      '<button onclick="toast(\'Borang cipta acara dibuka (demo)\')" class="bg-perkeso hover:bg-perkeso-dark text-white font-bold rounded-lg px-4 py-2.5 text-sm transition shrink-0"><i class="fa-solid fa-plus mr-1.5"></i>Cipta Acara</button></div>' +
    '<div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">' + miniStat('7', 'Acara aktif') + miniStat('10,290', 'Jumlah pendaftaran', 'text-gold-dark') + miniStat('268', 'Majikan mengambil bahagian', 'text-perkeso') + miniStat('1,120', 'Temuduga di acara', 'text-green-600') + '</div>' +
    '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-6"><div class="overflow-x-auto"><table class="w-full text-sm"><thead class="bg-slate-50 text-slate-500 text-xs uppercase"><tr><th class="text-left font-semibold px-6 py-3">Acara</th><th class="text-left font-semibold px-4 py-3">Bila</th><th class="text-left font-semibold px-4 py-3">Lokasi</th><th class="text-left font-semibold px-4 py-3">Majikan</th><th class="text-left font-semibold px-4 py-3">Daftar</th><th class="text-left font-semibold px-4 py-3">Status</th></tr></thead><tbody class="divide-y divide-slate-100">' +
      events.map(function (e) { var col = e.st === 'Langsung' ? 'bg-red-100 text-red-600' : e.st === 'Selesai' ? 'bg-slate-100 text-slate-500' : 'bg-perkeso-light text-perkeso'; return '<tr><td class="px-6 py-3 font-semibold text-slate-800">' + e.t + '</td><td class="px-4 py-3 text-slate-600">' + e.when + '</td><td class="px-4 py-3 text-slate-600">' + e.where + '</td><td class="px-4 py-3 text-slate-600">' + e.emp + '</td><td class="px-4 py-3 text-slate-600">' + e.reg.toLocaleString() + '</td><td class="px-4 py-3"><span class="' + col + ' text-xs font-bold rounded-full px-2.5 py-0.5">' + e.st + '</span></td></tr>'; }).join('') +
      '</tbody></table></div></div>' +
    '<div class="grid grid-cols-1 lg:grid-cols-2 gap-6"><div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6"><h3 class="font-bold text-slate-800 mb-3"><i class="fa-solid fa-tower-broadcast text-red-500 mr-1.5"></i>Konsol Langsung — Sesi Padanan OKU</h3><div class="space-y-3">' +
      '<div class="flex items-center justify-between"><span class="text-sm text-slate-500">Daftar vs daftar masuk</span><span class="font-bold text-slate-800">260 / 198</span></div>' +
      '<div class="h-2 rounded-full bg-slate-100 overflow-hidden"><div class="h-full bar-blue rounded-full" style="width:76%"></div></div>' +
      '<div class="flex items-center justify-between"><span class="text-sm text-slate-500">Temuduga direkod hari ini</span><span class="font-bold text-green-600">34</span></div>' +
      '<div class="flex items-center justify-between"><span class="text-sm text-slate-500">Penempatan di tempat</span><span class="font-bold text-perkeso">6</span></div></div></div>' +
      '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6"><h3 class="font-bold text-slate-800 mb-3">Majikan &amp; Showcase</h3><p class="text-sm text-slate-500 mb-3">Kurasi majikan &amp; showcase vakansi langsung; AI mengesyorkan acara kepada pengguna yang betul.</p><div class="space-y-2">' +
      ['Maybank Berhad · 8 vakansi', 'Petronas Digital · 12 vakansi', 'Grab Malaysia · 5 vakansi'].map(function (x) { return '<div class="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 text-sm"><span class="text-slate-700">' + x + '</span><i class="fa-solid fa-star text-gold"></i></div>'; }).join('') +
      '</div></div></div>';
}

function sub_admin_config() {
  var el = document.getElementById('admin-config'); if (!el) return;
  var toggles = [
    { t: 'Padanan AI (Enjin LightGBM)', on: true }, { t: 'BotCounsellor pada landing awam', on: true },
    { t: 'Muat naik pukal majikan', on: true }, { t: 'Mod resume video (Whisper)', on: false },
    { t: 'Terjemahan masa nyata (4 bahasa)', on: true }, { t: 'Pelancaran beransur — Fast-match SIP', on: false }
  ];
  el.innerHTML =
    sectionHead('Pengurusan Konfigurasi', 'PERKESO mengurus konfigurasi operasi tanpa bergantung pada vendor — setiap perubahan dipratonton, disahkan, berversi &amp; boleh dibalikkan.') +
    '<div class="mb-4 inline-flex items-center gap-2 text-xs font-semibold text-perkeso bg-perkeso-light rounded-full px-3 py-1.5"><i class="fa-solid fa-circle-dot text-green-500"></i>Persekitaran: PRODUCTION</div>' +
    '<div class="grid grid-cols-1 lg:grid-cols-2 gap-6"><div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6"><h3 class="font-bold text-slate-800 mb-3">Suis Ciri (Feature Toggles)</h3><div class="space-y-3">' +
      toggles.map(function (t, i) { return '<div class="flex items-center justify-between"><span class="text-sm text-slate-700">' + t.t + '</span><button onclick="toast(\'Suis ditogol · dipratonton &amp; dilog (demo)\')" class="w-11 h-6 rounded-full ' + (t.on ? 'bg-perkeso' : 'bg-slate-300') + ' relative transition"><span class="absolute top-0.5 ' + (t.on ? 'right-0.5' : 'left-0.5') + ' w-5 h-5 bg-white rounded-full shadow"></span></button></div>'; }).join('') +
      '</div></div>' +
      '<div class="space-y-6"><div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6"><h3 class="font-bold text-slate-800 mb-3">Templat Notifikasi</h3><p class="text-xs text-slate-500 mb-2">BM · EN · 中文 · தமிழ் · di sebalik saluran ≤1J e-mel/hari</p><div class="border border-slate-200 rounded-xl p-3 text-sm text-slate-600 bg-slate-50 font-mono text-xs">Hai {{nama}}, temuduga anda untuk {{jawatan}} dijadualkan pada {{tarikh}}.</div><button onclick="toast(\'Templat disimpan · berversi &amp; boleh dibalikkan\')" class="mt-3 text-sm font-semibold text-perkeso border border-perkeso/30 hover:bg-perkeso-light rounded-lg px-4 py-2 transition">Edit &amp; pratonton</button></div>' +
      '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6"><h3 class="font-bold text-slate-800 mb-3">Peraturan Perniagaan &amp; Aliran Kerja</h3><div class="space-y-2 text-sm">' +
      ['Peraturan tugasan kes: Round-robin (sedar beban)', 'Ambang kelulusan iklan: gaji > RM 15k', 'Definisi peringkat permohonan: 6 peringkat'].map(function (x) { return '<div class="flex items-center gap-2 p-2.5 rounded-xl border border-slate-100"><i class="fa-solid fa-diagram-project text-perkeso"></i><span class="text-slate-700">' + x + '</span></div>'; }).join('') +
      '</div></div></div></div>';
}

function sub_admin_moderation() {
  var el = document.getElementById('admin-moderation'); if (!el) return;
  var queue = [
    { t: 'Ulasan majikan mengandungi bahasa kasar', ty: 'Ulasan', by: 'AI safety check', why: 'Toksik (0.86)', sev: 'Tinggi' },
    { t: 'Siaran forum: pautan penipuan disyaki', ty: 'Forum', by: 'Dilapor pengguna ×3', why: 'Spam / penipuan', sev: 'Tinggi' },
    { t: 'Komen komuniti di luar topik', ty: 'Komuniti', by: 'AI safety check', why: 'Kualiti rendah', sev: 'Rendah' }
  ];
  el.innerHTML =
    sectionHead('Moderasi Kandungan', 'Barisan moderasi untuk siaran, forum &amp; ulasan — ditanda AI atau dilapor pengguna. Setiap tindakan dilog &amp; boleh dibalikkan.') +
    '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">' + queue.map(function (q) {
      var col = q.sev === 'Tinggi' ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-500';
      return '<div class="p-5"><div class="flex items-start justify-between gap-3 flex-wrap"><div class="flex-1"><div class="flex items-center gap-2 mb-1"><span class="text-[11px] font-bold uppercase bg-perkeso-light text-perkeso rounded-full px-2 py-0.5">' + q.ty + '</span><span class="' + col + ' text-[11px] font-bold rounded-full px-2 py-0.5">' + q.sev + '</span></div><p class="font-semibold text-slate-800">' + q.t + '</p><p class="text-xs text-slate-500 mt-0.5"><i class="fa-solid fa-robot text-perkeso mr-1"></i>' + q.by + ' · sebab: ' + q.why + '</p></div>' +
        '<div class="flex flex-wrap gap-1.5">' + ['Lulus', 'Sembunyi', 'Buang', 'Amaran'].map(function (a, i) { return '<button onclick="toast(\'' + a + ' · sebab dilog · boleh dibalikkan (demo)\')" class="text-xs font-semibold rounded-lg px-3 py-1.5 border ' + (i === 0 ? 'text-green-700 border-green-200 hover:bg-green-50' : i === 2 ? 'text-red-600 border-red-200 hover:bg-red-50' : 'text-slate-600 border-slate-200 hover:bg-slate-50') + ' transition">' + a + '</button>'; }).join('') + '</div>' +
        '</div></div>';
    }).join('') + '</div>';
}

function sub_admin_migration() {
  var el = document.getElementById('admin-migration'); if (!el) return;
  var batches = [
    { t: 'Pengguna', src: 3512400, mig: 3512400, exc: 0 },
    { t: 'Permohonan kerja (sejarah)', src: 8940120, mig: 8939880, exc: 240 },
    { t: 'Rekod vakansi', src: 1204500, mig: 1204500, exc: 0 },
    { t: 'Data majikan', src: 102840, mig: 102790, exc: 50 },
    { t: 'Rekod kes (SIP)', src: 448200, mig: 447900, exc: 300 }
  ];
  el.innerHTML =
    sectionHead('Migrasi Data — dari MYFutureJobs lama', 'Pandangan pengawasan: kiraan rekod, hasil rekonsiliasi &amp; senarai pengecualian sebelum &amp; selepas go-live.') +
    '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"><div class="overflow-x-auto"><table class="w-full text-sm"><thead class="bg-slate-50 text-slate-500 text-xs uppercase"><tr><th class="text-left font-semibold px-6 py-3">Kelompok</th><th class="text-right font-semibold px-4 py-3">Sumber</th><th class="text-right font-semibold px-4 py-3">Dimigrasi</th><th class="text-right font-semibold px-4 py-3">Pengecualian</th><th class="text-left font-semibold px-4 py-3">Rekonsiliasi</th></tr></thead><tbody class="divide-y divide-slate-100">' +
      batches.map(function (b) { var okp = ((b.mig - b.exc) / b.src * 100); return '<tr><td class="px-6 py-3 font-semibold text-slate-800">' + b.t + '</td><td class="px-4 py-3 text-right text-slate-600">' + b.src.toLocaleString() + '</td><td class="px-4 py-3 text-right text-slate-600">' + b.mig.toLocaleString() + '</td><td class="px-4 py-3 text-right ' + (b.exc ? 'text-gold-dark font-semibold' : 'text-slate-400') + '">' + b.exc + '</td><td class="px-4 py-3">' + (b.exc ? '<span class="text-xs font-semibold text-gold-dark">' + okp.toFixed(2) + '% · semak pengecualian</span>' : '<span class="text-xs font-semibold text-green-600"><i class="fa-solid fa-circle-check mr-1"></i>100% padan</span>') + '</td></tr>'; }).join('') +
      '</tbody></table></div><div class="px-6 py-4 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2"><p class="text-sm text-slate-600">Jumlah pengecualian: <span class="font-bold text-gold-dark">590</span> · sedia untuk semakan sebelum go-live</p><button onclick="toast(\'Senarai pengecualian dieksport (demo)\')" class="text-sm font-semibold text-perkeso border border-perkeso/30 hover:bg-perkeso-light rounded-lg px-4 py-2 transition"><i class="fa-solid fa-file-export mr-1"></i>Eksport pengecualian</button></div></div>';
}

function sub_admin_health() {
  var el = document.getElementById('admin-health'); if (!el) return;
  var svcs = [
    { t: 'DC (Data Centre)', ok: true, m: '99.98% uptime' }, { t: 'STG (Staging)', ok: true, m: 'sihat' }, { t: 'DRC (Disaster Recovery)', ok: true, m: 'sedia · segerak <4j' },
    { t: 'Enjin Padanan (LightGBM)', ok: true, m: 'p95 420ms' }, { t: 'SEA-LION v4 / vLLM', ok: true, m: 'streaming aktif' }, { t: 'Router Qwen3-8B', ok: true, m: 'lane pantas' },
    { t: 'Barisan tanpa-hilang (Kafka)', ok: true, m: 'kedalaman: rendah' }, { t: 'Integrasi Sistem Caruman', ok: true, m: 'disegerak' }, { t: 'MyDigital ID SSO', ok: false, m: 'kependaman tinggi' }
  ];
  el.innerHTML =
    sectionHead('Kesihatan Sistem', 'Status platform merentas DC/STG/DRC, ketersediaan perkhidmatan AI, kedalaman barisan &amp; kesihatan integrasi (Prometheus/Grafana).') +
    '<div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">' + miniStat('99.98%', 'Uptime (30 hari)', 'text-green-600') + miniStat('420ms', 'p95 padanan', 'text-perkeso') + miniStat('Rendah', 'Kedalaman barisan', 'text-perkeso') + miniStat('Tenang', 'Keadaan surge', 'text-green-600') + '</div>' +
    '<div class="grid grid-cols-1 md:grid-cols-3 gap-4">' + svcs.map(function (s) {
      return '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex items-center gap-3"><span class="w-3 h-3 rounded-full ' + (s.ok ? 'bg-green-500' : 'bg-gold') + ' shrink-0"></span><div class="min-w-0 flex-1"><p class="font-semibold text-slate-800 text-sm truncate">' + s.t + '</p><p class="text-xs text-slate-500">' + s.m + '</p></div><i class="fa-solid ' + (s.ok ? 'fa-circle-check text-green-500' : 'fa-triangle-exclamation text-gold-dark') + '"></i></div>';
    }).join('') + '</div>' +
    '<div id="aiTraceLog" class="mt-6"></div>';
  // AI-activity log — the REAL sovereignty proof: every AI request + where it ran (lane).
  fetch('/api/ai/traces').then(function (r) { return r.json(); }).then(function (rows) {
    var box = document.getElementById('aiTraceLog'); if (!box || !Array.isArray(rows) || !rows.length) return;
    box.innerHTML =
      '<div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">'
      + '<h3 class="font-bold text-slate-800 mb-1 flex items-center gap-2"><i class="fa-solid fa-shield-halved text-perkeso"></i> Jejak Aktiviti AI · AI Activity Log</h3>'
      + '<p class="text-xs text-slate-500 mb-4">Setiap permintaan AI &amp; lokasi pemprosesannya. <span class="font-semibold text-green-700">lane = local</span> bermaksud diproses di pelayan PERKESO — bukti kedaulatan data, bukan sekadar janji.</p>'
      + '<div class="overflow-x-auto"><table class="w-full text-sm"><thead class="bg-slate-50 text-slate-500 text-xs uppercase"><tr>'
      + '<th class="text-left font-semibold px-4 py-2.5">Masa</th><th class="text-left font-semibold px-4 py-2.5">Ciri · Feature</th><th class="text-left font-semibold px-4 py-2.5">Lane</th><th class="text-left font-semibold px-4 py-2.5">Model</th><th class="text-left font-semibold px-4 py-2.5">ms</th><th class="text-left font-semibold px-4 py-2.5">Grounded</th></tr></thead>'
      + '<tbody class="divide-y divide-slate-100">'
      + rows.map(function (t) {
          var badge = t.lane === 'local' ? 'bg-green-100 text-green-700' : 'bg-gold-light text-gold-dark';
          return '<tr><td class="px-4 py-2.5 font-mono text-xs text-slate-500">' + (t.ts || '') + '</td>'
            + '<td class="px-4 py-2.5 text-slate-700 font-medium">' + (t.feature || '') + '</td>'
            + '<td class="px-4 py-2.5"><span class="' + badge + ' rounded-full px-2.5 py-0.5 text-xs font-bold uppercase">' + (t.lane || '') + '</span></td>'
            + '<td class="px-4 py-2.5 text-slate-500 font-mono text-xs">' + (t.model || '') + '</td>'
            + '<td class="px-4 py-2.5 text-slate-600">' + (t.ms || '') + '</td>'
            + '<td class="px-4 py-2.5">' + (t.grounded ? '<i class="fa-solid fa-circle-check text-green-500"></i>' : '<span class="text-slate-300">—</span>') + '</td></tr>';
        }).join('')
      + '</tbody></table></div></div>';
  }).catch(function () {});
}

Object.assign(window, { sub_admin_events, sub_admin_config, sub_admin_moderation, sub_admin_migration, sub_admin_health });

/* ============================================================================
   B1a/B1b · SEARCH — predictive typeahead + voice input (spec: router-model
   live suggestions "as they type", microphone icon for voice via Whisper).
   ==========================================================================*/
function searchPool() {
  const titles = JOBS.map(function (j) { return j.title; });
  const extra = ['Data Scientist', 'Software Engineer', 'Pengurus Akaun', 'Business Analyst',
    'Cybersecurity Analyst', 'Marketing Executive', 'Jururawat', 'Remote', 'Hibrid',
    'Kuala Lumpur', 'Selangor', 'Pulau Pinang'];
  return Array.from(new Set(titles.concat(extra)));
}
function searchSuggest(inputId, boxId) {
  const inp = document.getElementById(inputId), box = document.getElementById(boxId);
  if (!inp || !box) return;
  const q = (inp.value || '').trim().toLowerCase();
  if (q.length < 2) { box.classList.add('hidden'); box.innerHTML = ''; return; }
  const hits = searchPool().filter(function (t) { return t.toLowerCase().indexOf(q) >= 0; }).slice(0, 6);
  if (!hits.length) { box.classList.add('hidden'); box.innerHTML = ''; return; }
  box.classList.remove('hidden');
  box.innerHTML = '<p class="px-4 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">Cadangan AI · router</p>' +
    hits.map(function (h) {
      return '<button type="button" onmousedown="pickSuggest(\'' + inputId + '\',\'' + boxId + '\',\'' + h.replace(/'/g, '') + '\')" class="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-perkeso-light flex items-center gap-2"><i class="fa-solid fa-magnifying-glass text-slate-300 text-xs"></i>' + h + '</button>';
    }).join('');
}
function pickSuggest(inputId, boxId, val) {
  const inp = document.getElementById(inputId); if (inp) inp.value = val;
  const box = document.getElementById(boxId); if (box) box.classList.add('hidden');
  if (inputId === 'homeSearch') homeQuickSearch();
  else if (inputId === 'searchInput') runJobMatch();
}
function hideSuggest(boxId) { setTimeout(function () { const b = document.getElementById(boxId); if (b) b.classList.add('hidden'); }, 150); }
/* ===========================================================================
   VOICE CAPTURE — records mic audio in the browser and transcribes it with the
   LOCAL Malaysian Whisper (faster-whisper) on PERKESO's own server. Sovereign:
   audio is POSTed to /api/ai/transcribe, transcribed on-prem and discarded. One
   shared recorder powers three surfaces — BotCounsellor voice input, voice
   search, and voice-résumé recording. Toggle: click to start, click to stop
   (auto-stops after 30s). VOICE ONLY; video résumés stay out of scope.
   ========================================================================== */
var _voice = { mr: null, chunks: [], btn: null, active: false, busy: false, stream: null, timer: null, opts: null, onText: null };

function _voiceBtn(btn, state) {
  if (!btn) return;
  var ic = btn.querySelector('i');
  btn.classList.toggle('voice-recording', state === 'recording');
  if (state === 'recording') { if (ic) ic.className = 'fa-solid fa-stop'; btn.title = 'Klik untuk henti rakaman'; }
  else if (state === 'busy') { if (ic) ic.className = 'fa-solid fa-circle-notch spin'; btn.title = 'Menyalin suara…'; }
  else { if (ic) ic.className = 'fa-solid fa-microphone'; btn.title = 'Input suara · Malaysian Whisper'; }
}

function voiceCapture(btn, onText, opts) {
  opts = opts || {};
  if (_voice.active) { _voiceStop(); return; }       // second click = stop & transcribe
  if (_voice.busy) { return; }                        // a transcription is already in flight
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
    toast('Pelayar ini tidak menyokong rakaman suara'); return;
  }
  navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
    var mr;
    try { mr = new MediaRecorder(stream, { mimeType: 'audio/webm' }); }
    catch (e) {
      try { mr = new MediaRecorder(stream); }
      catch (e2) { toast('Rakaman suara tidak disokong'); stream.getTracks().forEach(function (t) { t.stop(); }); return; }
    }
    _voice.mr = mr; _voice.chunks = []; _voice.btn = btn; _voice.active = true; _voice.stream = stream;
    _voice.opts = opts; _voice.onText = onText;
    mr.ondataavailable = function (e) { if (e.data && e.data.size) _voice.chunks.push(e.data); };
    mr.onstop = function () {
      _voice.active = false;
      if (_voice.timer) { clearTimeout(_voice.timer); _voice.timer = null; }
      try { _voice.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
      var blob = new Blob(_voice.chunks, { type: (mr.mimeType || 'audio/webm') });
      var btn2 = _voice.btn;
      if (_voice.opts && _voice.opts.onBlob) { _voiceBtn(btn2, 'idle'); _voice.opts.onBlob(blob); return; }
      // default path: send audio to the local Malaysian Whisper -> text
      _voice.busy = true; _voiceBtn(btn2, 'busy');
      var handler = _voice.onText;
      var fd = new FormData(); fd.append('file', blob, 'voice.webm');
      fetch('/api/ai/transcribe', { method: 'POST', body: fd })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          _voice.busy = false; _voiceBtn(btn2, 'idle');
          var txt = (d && d.text ? d.text : '').trim();
          if (!txt) { toast('Tiada suara dikesan — cuba lagi'); return; }
          if (handler) handler(txt);
        })
        .catch(function () { _voice.busy = false; _voiceBtn(btn2, 'idle'); toast('Transkripsi suara tidak tersedia'); });
    };
    mr.start();
    _voiceBtn(btn, 'recording');
    toast('Merakam… klik ikon berhenti bila siap');
    _voice.timer = setTimeout(function () { if (_voice.active) _voiceStop(); }, 30000);   // 30s safety cap
  }).catch(function () {
    toast('Akses mikrofon ditolak — benarkan mikrofon untuk guna input suara');
  });
}
function _voiceStop() {
  if (_voice.timer) { clearTimeout(_voice.timer); _voice.timer = null; }
  try { if (_voice.mr && _voice.mr.state !== 'inactive') _voice.mr.stop(); } catch (e) {}
}

/* BotCounsellor voice input: speak -> the transcription lands in the input box for the
   user to READ AND CHECK; they press send themselves. No auto-send. */
function chatVoiceInput(btn) {
  voiceCapture(btn, function (txt) {
    var inp = document.getElementById('chatInput');
    if (inp) { inp.value = txt; inp.focus(); }
    toast('Suara ditranskrip — semak teksnya, kemudian tekan hantar');
  });
}

/* Voice search (home + seeker): speak -> the transcription fills the search box for the
   user to review; they press Enter / search themselves. No auto-search. */
function voiceSearch(inputId, btn) {
  voiceCapture(btn || null, function (txt) {
    var inp = document.getElementById(inputId);
    if (inp) { inp.value = txt; inp.focus(); }
    searchSuggest(inputId, inputId === 'homeSearch' ? 'homeSuggest' : 'seekerSuggest');
    toast('Suara ditranskrip — semak teksnya, kemudian tekan Enter untuk cari');
  });
}

/* Voice résumé: record a spoken résumé -> send the AUDIO through the Layer-2
   pipeline (cv-parse-file transcribes with Malaysian Whisper, then extracts). */
function cvpVoiceRecord(btn) {
  if (typeof isLoggedIn === 'function' && !isLoggedIn()) { requireAuth(function () { cvpVoiceRecord(btn); }); return; }
  voiceCapture(btn, null, { onBlob: function (blob) {
    var f = new File([blob], 'voice-resume.webm', { type: blob.type || 'audio/webm' });
    cvpUploadToServer(f, false);   // reuse Phase-9 Layer 2: Whisper -> spaCy -> SEA-LION
  }});
}
Object.assign(window, { searchSuggest, pickSuggest, hideSuggest, voiceSearch, voiceCapture, chatVoiceInput, cvpVoiceRecord });

/* ----------------------------------------------------------------------------
   PUBLIC API  — the injected markup uses inline onclick="fn(...)" handlers,
   which resolve against the global scope, so expose the engine's public
   functions on window. Internal engine calls use the module-scoped bindings.
   --------------------------------------------------------------------------*/
const __PERKESO_PUBLIC = {
  showScreen, showSubTab, homeQuickSearch, homeChip, runJobMatch, applyJob, jobDetail,
  useSampleCV, parseCV, applyCVtoProfile, writeJD, pathChip, recommendPathway,
  quickAsk, sendChat, matchCandidates, interviewQs, testTaxonomy, openChat,
  openModal, closeModal, openAuth, closeAuth, dismissAuth, requireAuth, authTab,
  fillDemo, doLogin, doRegister, logout, loginMyDigitalId, cycleLang, toast,
  addSkill, removeSkill, saveProfile, changePassword, exploreGroup,
  openCVParser, openResumeBuilder, cvpUseSample, cvpRunParse, cvpToggleCustom,
  cvpApplyToProfile, cvpMatchRun, cvpUpskillFor, cvpRemoveSkill, cvpAddSkill, cvpUploadToServer,
  rbAddExp, rbRemoveExp, rbAddSkill, rbRemoveSkill, rbGenBullets, rbDownloadPDF,
  rbGenSummary, rbGoStep, rbNext, rbPrev, rbSet, rbRender,
  escapeHtml, setJobView, saveSearchAlert, markAllRead, toggleNotif, toggleA11y,
  toggleOfflineDemo, setTextSize, toggleContrast, toggleReduceMotion, setPwdMode,
  openEmployerProfile, openEventDetail, guestSeeMatch, publishJob, jdCopyDraft
};
Object.assign(window, __PERKESO_PUBLIC);

export {
  mountChrome, syncChrome,
  initHome, initSeeker, initEmployer, initAdmin, initChat, initArchitecture,
  initProfile, initClaimant, initStudent, initEvents, initCommunity, initHelp,
  initEmployerProfileScreen
};
