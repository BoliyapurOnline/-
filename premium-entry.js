/* Tusher Nihongo Academy — entry sequence + quick navigation */
(function(){
 'use strict';
 const ENTRY_KEY='tna_entry_seen_v1';
 const reduceMotion=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 function addWelcome(){
  let seen=false;
  try{seen=sessionStorage.getItem(ENTRY_KEY)==='1'}catch(e){}
  if(seen)return;
  const overlay=document.createElement('section');
  overlay.id='tnaWelcome';
  overlay.setAttribute('role','dialog');
  overlay.setAttribute('aria-modal','true');
  overlay.setAttribute('aria-label','Tusher Nihongo Academy welcome');
  overlay.innerHTML=
   '<div class="tna-entry-stars" aria-hidden="true"></div>'+
   '<div class="tna-entry-content">'+
    '<div class="tna-entry-kicker">WELCOME TO JAPAN · 日本へようこそ</div>'+
    '<div class="tna-entry-flag-stage" aria-hidden="true"><span class="tna-entry-halo"></span><span class="tna-entry-flag-pole"></span><div class="tna-entry-flag"></div></div>'+
    '<div class="tna-entry-brand">✦ <span>Powered by Tusher</span> ✦</div>'+
    '<p class="tna-entry-subtitle">Tusher Nihongo Academy · Learn Japanese, step by step.</p>'+
    '<div class="tna-entry-rule"></div>'+
   '</div>'+
   '<button type="button" class="tna-entry-skip" id="tnaEntrySkip">প্রবেশ করুন · Enter Academy ↗</button>'+
   '<div class="tna-entry-progress" aria-hidden="true"></div>';
  document.body.insertBefore(overlay,document.body.firstChild);
  document.documentElement.classList.remove("tna-entry-pending");
  document.body.classList.add('tna-entry-lock');
  let closed=false, portalTimer, closeTimer;
  function onKey(e){if(e.key==='Escape'||e.key==='Enter'){e.preventDefault();finish()}}
  function finish(){
   if(closed)return;closed=true;
   clearTimeout(portalTimer);clearTimeout(closeTimer);
   document.removeEventListener('keydown',onKey);
   try{sessionStorage.setItem(ENTRY_KEY,'1')}catch(e){}
   overlay.classList.add('is-leaving');
   document.body.classList.remove('tna-entry-lock');
   window.setTimeout(()=>overlay.remove(),900);
  }
  overlay.querySelector('#tnaEntrySkip').addEventListener('click',finish);
  document.addEventListener('keydown',onKey);
  if(reduceMotion){closeTimer=window.setTimeout(finish,650)}
  else{
   portalTimer=window.setTimeout(()=>overlay.classList.add('is-portal'),2850);
   closeTimer=window.setTimeout(finish,4050);
  }
 }
 function filterNavigation(sidebar,query){
  const q=String(query||'').trim().toLocaleLowerCase();
  const buttons=[...sidebar.querySelectorAll('.nav')];
  buttons.forEach(button=>{
   const hay=(button.textContent+' '+(button.dataset.view||'')+' '+button.id).toLocaleLowerCase();
   button.hidden=!!q&&!hay.includes(q);
  });
  const labels=[...sidebar.querySelectorAll(':scope > .nav-section-label')];
  labels.forEach(label=>{
   let node=label.nextElementSibling,hasMatch=false;
   while(node&&!node.classList.contains('nav-section-label')){
    if(node.matches('.nav')&&!node.hidden)hasMatch=true;
    if(node.matches('.lesson-nav-disclosure')&&!q)hasMatch=true;
    node=node.nextElementSibling;
   }
   label.hidden=!!q&&!hasMatch;
  });
  const details=sidebar.querySelector('.lesson-nav-disclosure');
  if(details&&q){
   const match=[...details.querySelectorAll('.nav')].some(b=>(b.textContent||'').toLocaleLowerCase().includes(q));
   details.hidden=!match;
   if(match)details.open=true;
  }else if(details){details.hidden=false}
 }
 function setupNavigation(){
  const sidebar=document.querySelector('.sidebar');
  if(!sidebar)return;
  const title=sidebar.querySelector('.learning-menu-title');
  if(!title)return;
  if(!sidebar.querySelector('.tna-mobile-nav-toggle')){
   const toggle=document.createElement('button');
   toggle.type='button';toggle.className='tna-mobile-nav-toggle';
   toggle.setAttribute('aria-expanded','false');
   toggle.textContent='☰  মেনু খুলুন · Browse learning sections';
   title.insertAdjacentElement('afterend',toggle);
   toggle.addEventListener('click',()=>{
    const open=sidebar.classList.toggle('tna-mobile-nav-open');
    sidebar.classList.toggle('tna-mobile-nav-closed',!open);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.textContent=open?'✕  মেনু বন্ধ করুন':'☰  মেনু খুলুন · Browse learning sections';
   });
  }
  if(!sidebar.querySelector('.tna-nav-search')){
   const search=document.createElement('input');
   search.type='search';search.className='tna-nav-search';
   search.placeholder='⌕  মেনুতে Lesson, Notes, Kanji খুঁজুন...';
   search.setAttribute('aria-label','মেনুর ভেতরে বিভাগ খুঁজুন');
   const toggle=sidebar.querySelector('.tna-mobile-nav-toggle');
   toggle.insertAdjacentElement('afterend',search);
   search.addEventListener('input',()=>{filterNavigation(sidebar,search.value);if(mq.matches&&search.value.trim()){sidebar.classList.remove('tna-mobile-nav-closed');sidebar.classList.add('tna-mobile-nav-open');const t=sidebar.querySelector('.tna-mobile-nav-toggle');t.setAttribute('aria-expanded','true');t.textContent='✕  মেনু বন্ধ করুন';}});
  }
  const mq=window.matchMedia('(max-width: 800px)');
  function applyViewport(){
   const toggle=sidebar.querySelector('.tna-mobile-nav-toggle');
   if(mq.matches){
    if(!sidebar.classList.contains('tna-mobile-nav-open'))sidebar.classList.add('tna-mobile-nav-closed');
    toggle.style.display='block';
   }else{
    sidebar.classList.remove('tna-mobile-nav-open','tna-mobile-nav-closed');
    toggle.style.display='none';
   }
  }
  if(mq.addEventListener)mq.addEventListener('change',applyViewport);else mq.addListener(applyViewport);
  applyViewport();
  sidebar.addEventListener('click',e=>{
   const nav=e.target.closest('.nav');
   if(!nav)return;
   if(mq.matches){
    sidebar.classList.remove('tna-mobile-nav-open');
    sidebar.classList.add('tna-mobile-nav-closed');
    const toggle=sidebar.querySelector('.tna-mobile-nav-toggle');
    toggle.setAttribute('aria-expanded','false');
    toggle.textContent='☰  মেনু খুলুন · Browse learning sections';
   }
  });
 }
 function boot(){setupNavigation();addWelcome()}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});
 else boot();
})();