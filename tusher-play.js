(function(){
'use strict';
var CATS=[
 ['all','✦','すべて · All'],
 ['movie','🎬','Japanese Movies'],
 ['series','📺','Japanese Series'],
 ['jdrama','🎭','Japanese Drama'],
 ['anime','🎌','Anime'],
 ['music','🎵','Japanese Music'],
 ['concert','🎤','Live Concerts'],
 ['variety','📡','TV & Variety Shows'],
 ['documentary','🌸','Japan Documentary & Culture'],
 ['shorts','🎞️','Trailers & Shorts'],
 ['learning','📚','Japanese Learning']
];
var active='all',query='',sort='recent',detailId=null,activeMusicId=null;
function el(id){return document.getElementById(id)}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function store(k,d){try{var v=JSON.parse(localStorage.getItem('tplay_'+k));return v==null?d:v}catch(e){return d}}
function save(k,v){try{localStorage.setItem('tplay_'+k,JSON.stringify(v))}catch(e){}}
function items(){return Array.isArray(window.TUSHER_PLAY_ITEMS)?window.TUSHER_PLAY_ITEMS:[]}
function catName(id){var c=CATS.find(function(x){return x[0]===id});return c?c[2]:'Japan Content'}
function embed(raw){try{var u=new URL(raw);if(u.hostname==='drive.google.com'){var m=u.pathname.match(/\/file\/d\/([^/]+)/);return m?'https://drive.google.com/file/d/'+m[1]+'/preview':raw}if(u.hostname.indexOf('youtube.com')>=0){var id=u.searchParams.get('v');return id?'https://www.youtube.com/embed/'+id:raw.replace('watch?v=','embed/')}if(u.hostname==='youtu.be')return 'https://www.youtube.com/embed/'+u.pathname.slice(1);if(u.hostname.indexOf('vimeo.com')>=0)return 'https://player.vimeo.com/video/'+u.pathname.split('/').filter(Boolean).pop();return raw}catch(e){return ''}}
function ordered(list){var a=list.slice();if(sort==='az')a.sort(function(x,y){return x.title.localeCompare(y.title)});else if(sort==='oldest')a.reverse();else a.sort(function(x,y){return String(y.addedAt||'').localeCompare(String(x.addedAt||''))});return a}
function card(x){var fav=store('favorites',[]).indexOf(x.id)>=0;var isMusic=x.category==='music',isPlaying=isMusic&&activeMusicId===x.id;var poster=x.poster?'<img loading="lazy" src="'+esc(x.poster)+'" alt="'+esc(x.title)+' poster">':'<span class="tp-poster-placeholder">'+((CATS.find(function(c){return c[0]===x.category})||CATS[0])[1])+'</span>';return '<article class="tp-card '+(isPlaying?'tp-music-playing':'')+'" data-detail="'+esc(x.id)+'" tabindex="0" role="button" aria-label="Details for '+esc(x.title)+'"><div class="tp-poster">'+poster+'<span class="tp-card-badge">'+esc(x.badge||catName(x.category))+'</span>'+(isMusic?'<button class="tp-music-toggle '+(isPlaying?'on':'')+'" data-music="'+esc(x.id)+'">'+(isPlaying?'Ⅱ':'▶')+'</button>':'')+'<button class="tp-fav '+(fav?'on':'')+'" data-fav="'+esc(x.id)+'" aria-label="Add to My List">'+(fav?'♥':'＋')+'</button><span class="tp-card-play">▶</span></div><div class="tp-card-title">'+esc(x.title)+'</div><div class="tp-card-meta">'+esc(x.year||'')+(x.language?' · '+esc(x.language):' · 日本語')+'</div></article>'}
function section(title,list,sub){return '<section class="tp-section"><div class="tp-section-head"><div><h3>'+esc(title)+'</h3>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</div><small>'+list.length+' titles</small></div>'+(list.length?'<div class="tp-grid">'+list.map(card).join('')+'</div>':'<div class="tp-empty"><strong>এই বিভাগে এখনো কোনো কনটেন্ট নেই</strong>তুমি শুধু নাম ও Drive link পাঠালেই এখানে সাজানো হবে।</div>')+'</section>'}
function navBtn(id,label){return '<button class="tp-nav '+(active===id?'active':'')+'" data-category="'+id+'">'+label+'</button>'}
function render(){
 var root=el('tusherPlayRoot');if(!root)return;
 var all=items(),favIds=store('favorites',[]),recentIds=store('recent',[]);
 var found=ordered(all.filter(function(x){return(active==='all'||active==='mylist'&&favIds.indexOf(x.id)>=0||x.category===active)&&(!query||[x.title,x.description,x.language,x.genre,catName(x.category)].join(' ').toLowerCase().indexOf(query)>=0)}));
 var featured=all.find(function(x){return x.featured})||all[0];
 var hero=featured?'<div class="tp-hero" style="'+(featured.backdrop?'background-image:linear-gradient(90deg,#080b12 8%,#080b12d9 45%,#080b1240),url(&quot;'+esc(featured.backdrop)+'&quot;)':'')+'"><div class="tp-hero-copy"><div class="tp-kicker">TUSHER PLAY ORIGINAL COLLECTION · 日本</div><h2>'+esc(featured.title)+'</h2><p>'+esc(featured.description||'জাপানি বিনোদনের বাছাই করা সংগ্রহ।')+'</p><div class="tp-hero-meta">'+esc(featured.year||'')+'　·　'+esc(featured.language||'Japanese')+'　·　'+esc(catName(featured.category))+'</div><div class="tp-hero-actions"><button class="tp-primary" data-detail="'+esc(featured.id)+'">▶ Details & Play</button><button class="tp-secondary" data-fav="'+esc(featured.id)+'">＋ My List</button></div></div></div>':'<div class="tp-hero tp-hero-empty"><div class="tp-hero-copy"><div class="tp-kicker">日本のエンターテインメント</div><h2>Japan, on your screen.</h2><p>জাপানি সিনেমা, সিরিজ, ড্রামা, অ্যানিমে, মিউজিক ও সংস্কৃতি—সব এক জায়গায়, তোমার নিজস্ব লাইব্রেরিতে।</p><div class="tp-hero-actions"><button class="tp-primary" id="tpExplore">Explore Japan Collection</button></div></div></div>';
 var html='<div class="tplay"><header class="tp-top"><div class="tp-brand"><div class="tp-mark">▶</div><div><strong>TUSHER PLAY</strong><small>JAPANESE ENTERTAINMENT UNIVERSE</small></div></div><div class="tp-top-actions"><label class="tp-search-wrap">⌕ <input id="tpSearch" class="tp-search" placeholder="Search Japanese titles…" value="'+esc(query)+'" aria-label="Search Japanese entertainment"></label><button class="tp-pill" data-category="mylist">♥ My List</button></div></header><nav class="tp-main-nav">'+navBtn('all','Home')+navBtn('movie','Movies')+navBtn('series','Series')+navBtn('anime','Anime')+navBtn('mylist','My List')+'</nav>'+hero+'<div class="tp-category-head"><div><div class="tp-kicker">EXPLORE BY COLLECTION</div><h3>Discover Japanese Entertainment</h3></div><span class="tp-library-count">'+all.length+' titles</span></div><div class="tp-category-strip">'+CATS.map(function(c){return '<button class="tp-chip '+(active===c[0]?'active':'')+'" data-category="'+c[0]+'">'+c[1]+' '+c[2]+'</button>'}).join('')+'</div>';
 if(active==='all'&&!query){html+=CATS.slice(1).map(function(c){return section(c[2],ordered(all.filter(function(x){return x.category===c[0]})),'日本の作品・コンテンツ')}).join('')}else{html+=section(active==='mylist'?'My List':query?'Search Results':catName(active),found,active==='mylist'?'তোমার সংরক্ষিত কনটেন্ট':'জাপানকেন্দ্রিক সংগ্রহ')}
 var recent=recentIds.map(function(id){return all.find(function(x){return x.id===id})}).filter(Boolean).slice(0,10);
 var favs=favIds.map(function(id){return all.find(function(x){return x.id===id})}).filter(Boolean);
 if(recent.length)html+=section('Recently Opened · 最近見た作品',recent,'সম্প্রতি খোলা শিরোনাম');
 if(favs.length&&active!=='mylist')html+=section('My List · お気に入り',favs,'তোমার পছন্দের তালিকা');
 html+='<p class="tp-footnote">TUSHER PLAY একটি নিজস্ব Japanese entertainment library। ভিডিও চালানো যাবে যখন উৎসের Embed ও Sharing অনুমতি থাকবে। কিছু উৎসে playback progress স্বয়ংক্রিয়ভাবে পড়া যায় না।</p><div class="tp-detail-modal" id="tpDetailModal" role="dialog" aria-modal="true"><div class="tp-detail-box"><button class="tp-close tp-detail-close" id="tpDetailClose">✕</button><div class="tp-detail-backdrop" id="tpDetailBackdrop"></div><div class="tp-detail-content"><div class="tp-kicker" id="tpDetailCategory"></div><h2 id="tpDetailTitle"></h2><div class="tp-detail-meta" id="tpDetailMeta"></div><p id="tpDetailDescription"></p><div class="tp-hero-actions"><button class="tp-primary" id="tpDetailPlay">▶ Play Now</button><button class="tp-secondary" id="tpDetailFav">＋ My List</button></div></div></div></div><div class="tp-modal" id="tpModal" role="dialog" aria-modal="true"><div class="tp-modal-box"><div class="tp-modal-head"><strong id="tpModalTitle">Now Playing</strong><button class="tp-close" id="tpClose">✕ Close</button></div><iframe class="tp-frame" id="tpFrame" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe><div class="tp-detail" id="tpModalDetail"></div></div></div></div>';
 root.innerHTML=html;
 updateMusicDock();
 el('tpSearch').addEventListener('input',function(e){query=e.target.value.toLowerCase().trim();render();var n=el('tpSearch');n.focus();n.setSelectionRange(query.length,query.length)});
}
function ensureMusicDock(){
 var dock=el('tpMusicDock');if(dock)return dock;
 dock=document.createElement('aside');dock.id='tpMusicDock';dock.className='tp-music-dock';
 dock.innerHTML='<div class="tp-music-dock-head" id="tpMusicDragHandle"><span class="tp-music-live">⠿ ♫ BACKGROUND MUSIC · DRAG</span><button type="button" id="tpMusicClose" class="tp-music-close" aria-label="Close music player" title="Close">×</button></div><div class="tp-music-dock-title" id="tpMusicDockTitle">কোনো গান চলছে না</div><div class="tp-music-track-count" id="tpMusicTrackCount">Japanese Music Playlist</div><audio id="tpMusicAudio" controls preload="none" playsinline></audio><iframe id="tpMusicDrivePreview" title="Google Drive music player" allow="autoplay" referrerpolicy="no-referrer" style="display:none;width:100%;height:132px;border:0;border-radius:10px;background:#111"></iframe><div class="tp-music-controls"><button type="button" id="tpMusicPrev" class="tp-music-nav" aria-label="Play previous song" title="Play previous song">⏮ আগের</button><button type="button" id="tpMusicPause" class="tp-music-pause" aria-label="Pause music" title="Pause">Ⅱ</button><button type="button" id="tpMusicStop" class="tp-music-stop" aria-label="Stop music" title="Stop">■</button><button type="button" id="tpMusicNext" class="tp-music-nav" aria-label="Play next song" title="Play next song">পরের ⏭</button></div><p class="tp-music-hint" id="tpMusicHint">উপরের অংশ ধরে টেনে যেকোনো জায়গায় রাখো। নিচের ডান কোণ ধরে আকার ছোট-বড় করো।</p><div class="tp-music-resize" id="tpMusicResize" role="separator" aria-label="Resize music player" title="টেনে প্লেয়ারের আকার পরিবর্তন করো"><span>⤢</span></div>';
 document.body.appendChild(dock);
 var bubble=document.createElement('button');bubble.type='button';bubble.id='tpMusicBubble';bubble.className='tp-music-bubble';bubble.setAttribute('aria-label','Open background music player');bubble.innerHTML='<span class="tp-bubble-avatar"><span class="tp-bubble-note">♫</span><span class="tp-bubble-bars"><i></i><i></i><i></i></span></span><span class="tp-bubble-status"></span><span class="tp-bubble-pulse"></span>';document.body.appendChild(bubble);
 bubble.addEventListener('click',function(){if(bubble.dataset.dragged==='1'){bubble.dataset.dragged='0';return;}expandMusicDock();});
 setupMusicBubbleDrag(bubble);
 var audio=dock.querySelector('#tpMusicAudio');
 dock.querySelector('#tpMusicPause').addEventListener('click',toggleMusicPause);
 dock.querySelector('#tpMusicStop').addEventListener('click',stopBackgroundMusic);
 dock.querySelector('#tpMusicPrev').addEventListener('click',function(){stepBackgroundMusic(-1)});
 dock.querySelector('#tpMusicNext').addEventListener('click',function(){stepBackgroundMusic(1)});
 dock.querySelector('#tpMusicClose').addEventListener('click',closeMusicDock);
 audio.addEventListener('play',updateMusicPauseButton);
 audio.addEventListener('pause',updateMusicPauseButton);
 audio.addEventListener('ended',function(){stepBackgroundMusic(1)});
 audio.addEventListener('error',function(){fallbackToDrivePreview()});
 setupMusicDockGeometry(dock);
 return dock;
}
function setupMusicDockGeometry(dock){
 var key='tplay_music_dock_geometry_v1',saved=null;
 try{saved=JSON.parse(localStorage.getItem(key)||'null')}catch(e){}
 if(saved&&typeof saved==='object'){
  if(Number.isFinite(saved.left))dock.style.left=saved.left+'px';
  if(Number.isFinite(saved.top))dock.style.top=saved.top+'px';
  if(Number.isFinite(saved.width))dock.style.width=saved.width+'px';
  if(Number.isFinite(saved.height))dock.style.height=saved.height+'px';
  dock.style.right='auto';dock.style.bottom='auto';
 }
 function clamp(){
  var r=dock.getBoundingClientRect(),w=Math.min(r.width,window.innerWidth-12),h=Math.min(r.height,window.innerHeight-12);
  var left=Math.max(6,Math.min(r.left,window.innerWidth-w-6)),top=Math.max(6,Math.min(r.top,window.innerHeight-h-6));
  dock.style.width=w+'px';dock.style.height=h+'px';dock.style.left=left+'px';dock.style.top=top+'px';dock.style.right='auto';dock.style.bottom='auto';
 }
 function save(){var r=dock.getBoundingClientRect();try{localStorage.setItem(key,JSON.stringify({left:Math.round(r.left),top:Math.round(r.top),width:Math.round(r.width),height:Math.round(r.height)}))}catch(e){}}
 function dragStart(e){
  if(e.target.closest('button'))return;
  e.preventDefault();var r=dock.getBoundingClientRect(),sx=e.clientX,sy=e.clientY,ox=r.left,oy=r.top;
  dock.classList.add('is-dragging');
  function move(ev){dock.style.left=Math.max(6,Math.min(ox+ev.clientX-sx,window.innerWidth-dock.offsetWidth-6))+'px';dock.style.top=Math.max(6,Math.min(oy+ev.clientY-sy,window.innerHeight-dock.offsetHeight-6))+'px';}
  function up(){dock.classList.remove('is-dragging');document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',up);save();}
  document.addEventListener('pointermove',move);document.addEventListener('pointerup',up,{once:true});
 }
 function resizeStart(e){
  e.preventDefault();e.stopPropagation();
  var r=dock.getBoundingClientRect(),sx=e.clientX,sy=e.clientY;
  var ow=r.width,oh=r.height,ol=r.left,ot=r.top;
  var anchorRight=(ol+ow/2)>window.innerWidth/2;
  var anchorBottom=(ot+oh/2)>window.innerHeight/2;
  function move(ev){
   var maxW=Math.max(220,window.innerWidth-12),maxH=Math.max(190,window.innerHeight-12);
   var wantedW=ow+ev.clientX-sx,wantedH=oh+ev.clientY-sy;
   var nw=Math.max(Math.min(280,maxW),Math.min(maxW,wantedW));
   var nh=Math.max(Math.min(230,maxH),Math.min(maxH,wantedH));
   var nl=anchorRight?ol+ow-nw:ol;
   var nt=anchorBottom?ot+oh-nh:ot;
   nl=Math.max(6,Math.min(nl,window.innerWidth-nw-6));
   nt=Math.max(6,Math.min(nt,window.innerHeight-nh-6));
   dock.style.width=nw+'px';dock.style.height=nh+'px';
   dock.style.left=nl+'px';dock.style.top=nt+'px';
   dock.style.right='auto';dock.style.bottom='auto';
  }
  function up(){document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',up);save();}
  document.addEventListener('pointermove',move);document.addEventListener('pointerup',up,{once:true});
 }
 dock.querySelector('#tpMusicDragHandle').addEventListener('pointerdown',dragStart);
 dock.querySelector('#tpMusicResize').addEventListener('pointerdown',resizeStart);
 window.addEventListener('resize',clamp);
 if(!saved){dock.style.left='auto';dock.style.top='auto';dock.style.right='18px';dock.style.bottom='18px';}
}
function minimizeMusicDock(){
 var dock=el('tpMusicDock'),bubble=el('tpMusicBubble');if(!dock||!bubble)return;
 var r=dock.getBoundingClientRect();bubble.style.left=Math.max(6,Math.min(r.left,window.innerWidth-66))+'px';bubble.style.top=Math.max(6,Math.min(r.top,window.innerHeight-66))+'px';bubble.style.right='auto';bubble.style.bottom='auto';
 dock.classList.remove('is-visible');dock.classList.add('is-minimized');bubble.classList.add('is-visible');saveMusicBubblePosition(bubble);
}
function expandMusicDock(){
 var dock=el('tpMusicDock'),bubble=el('tpMusicBubble');if(!dock||!bubble)return;
 /* Reveal first: a display:none dock has zero dimensions, so never position it while hidden. */
 dock.classList.remove('is-minimized');dock.classList.add('is-playing','is-visible');
 bubble.classList.remove('is-visible');
 var vw=window.innerWidth,vh=window.innerHeight;
 var maxW=Math.max(180,vw-12),maxH=Math.max(180,vh-12);
 var targetW=Math.min(390,maxW),targetH=Math.min(310,maxH);
 dock.style.boxSizing='border-box';
 dock.style.width=targetW+'px';dock.style.height=targetH+'px';
 dock.style.minWidth=Math.min(280,maxW)+'px';dock.style.minHeight=Math.min(230,maxH)+'px';
 dock.style.maxWidth=maxW+'px';dock.style.maxHeight=maxH+'px';
 var r=bubble.getBoundingClientRect(),dw=dock.getBoundingClientRect().width,dh=dock.getBoundingClientRect().height;
 var rightSide=r.left+r.width/2>vw/2;
 var left=rightSide?r.right-dw:r.left;
 var top=r.top-12;
 left=Math.max(6,Math.min(left,vw-dw-6));
 top=Math.max(6,Math.min(top,vh-dh-6));
 dock.style.left=left+'px';dock.style.top=top+'px';
 dock.style.right='auto';dock.style.bottom='auto';
}
function saveMusicBubblePosition(bubble){var r=bubble.getBoundingClientRect();try{localStorage.setItem('tplay_music_bubble_position_v1',JSON.stringify({left:Math.round(r.left),top:Math.round(r.top)}))}catch(e){}}
function setupMusicBubbleDrag(bubble){
 var saved=null,dropTarget=null,dragging=false,overDrop=false;
 try{saved=JSON.parse(localStorage.getItem('tplay_music_bubble_position_v1')||'null')}catch(e){}
 if(saved&&Number.isFinite(saved.left)&&Number.isFinite(saved.top)){bubble.style.left=saved.left+'px';bubble.style.top=saved.top+'px';bubble.style.right='auto';bubble.style.bottom='auto';}
 function clampToScreen(){
  var r=bubble.getBoundingClientRect(),size=bubble.offsetWidth||62;
  bubble.style.left=Math.max(6,Math.min(r.left,window.innerWidth-size-6))+'px';
  bubble.style.top=Math.max(6,Math.min(r.top,window.innerHeight-size-6))+'px';
  bubble.style.right='auto';bubble.style.bottom='auto';
 }
 function ensureDropTarget(){
  if(dropTarget)return dropTarget;
  dropTarget=document.createElement('div');dropTarget.id='tpMusicDropTarget';dropTarget.className='tp-music-drop-target';
  dropTarget.innerHTML='<span class="tp-drop-icon">×</span><span class="tp-drop-label">বন্ধ করুন</span>';
  document.body.appendChild(dropTarget);return dropTarget;
 }
 function updateDropTarget(){
  var target=ensureDropTarget(),a=bubble.getBoundingClientRect(),b=target.getBoundingClientRect();
  var cx=a.left+a.width/2,cy=a.top+a.height/2;
  overDrop=cx>=b.left-18&&cx<=b.right+18&&cy>=b.top-18&&cy<=b.bottom+18;
  target.classList.toggle('is-active',overDrop);
 }
 function hideDropTarget(){if(dropTarget){dropTarget.classList.remove('is-active');dropTarget.classList.remove('is-visible');}}
 bubble.addEventListener('pointerdown',function(e){
  if(e.button!==undefined&&e.button!==0)return;
  e.preventDefault();
  var sx=e.clientX,sy=e.clientY,r=bubble.getBoundingClientRect(),ox=r.left,oy=r.top,moved=false;
  dragging=true;overDrop=false;
  var target=ensureDropTarget();target.classList.add('is-visible');
  function move(ev){
   var dx=ev.clientX-sx,dy=ev.clientY-sy;
   if(Math.abs(dx)+Math.abs(dy)>5)moved=true;
   bubble.style.left=Math.max(6,Math.min(ox+dx,window.innerWidth-bubble.offsetWidth-6))+'px';
   bubble.style.top=Math.max(6,Math.min(oy+dy,window.innerHeight-bubble.offsetHeight-6))+'px';
   bubble.style.right='auto';bubble.style.bottom='auto';
   updateDropTarget();
  }
  function up(){
   document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',up);
   dragging=false;hideDropTarget();
   if(moved&&overDrop){
    bubble.classList.remove('is-visible');
    var dock=el('tpMusicDock');if(dock){dock.classList.remove('is-visible','is-minimized','is-playing');}
    stopBackgroundMusic();
    bubble.dataset.dragged='1';
   }else if(moved){
    var r=bubble.getBoundingClientRect(),mid=r.left+r.width/2;
    bubble.style.left=(mid<window.innerWidth/2?6:window.innerWidth-r.width-6)+'px';
    bubble.dataset.dragged='1';saveMusicBubblePosition(bubble);
   }else bubble.dataset.dragged='0';
   overDrop=false;
  }
  document.addEventListener('pointermove',move);document.addEventListener('pointerup',up,{once:true});
 });
 window.addEventListener('resize',function(){clampToScreen();saveMusicBubblePosition(bubble);});
}
function updateMusicPauseButton(){
 var dock=el('tpMusicDock');if(!dock)return;var audio=dock.querySelector('#tpMusicAudio'),btn=dock.querySelector('#tpMusicPause'),paused=!audio||audio.paused;
 btn.textContent=paused?'▶':'Ⅱ';btn.title=paused?'Play':'Pause';btn.setAttribute('aria-label',paused?'Play music':'Pause music');btn.classList.toggle('is-paused',paused);
}
function fallbackToDrivePreview(){
 var dock=el('tpMusicDock'),audio=el('tpMusicAudio');if(!dock||!audio||!activeMusicId)return;
 var x=items().find(function(v){return v.id===activeMusicId});var m=x&&String(x.url||'').match(/\/file\/d\/([^/]+)/);if(!m)return;
 audio.pause();audio.style.display='none';audio.controls=false;
 var frame=dock.querySelector('#tpMusicDrivePreview');frame.src='https://drive.google.com/file/d/'+m[1]+'/preview?autoplay=1';frame.style.display='block';
 var pause=dock.querySelector('#tpMusicPause');pause.disabled=true;pause.style.display='none';
 frame.style.height='160px';
 dock.querySelector('#tpMusicHint').textContent='এই গানের ক্ষেত্রে Google Drive-এর নিজস্ব Player চলছে। গান থামাতে নিচের Drive Player-এর ▶/Ⅱ Pause বোতাম চাপো; আবার চালাতে একই বোতাম চাপো। এই মোডে বাইরের Pause বোতাম কাজ করে না।';
}
function toggleMusicPause(){
 var audio=el('tpMusicAudio'),frame=el('tpMusicDrivePreview');if(!audio)return;
 if(frame&&frame.style.display==='block'){var h=el('tpMusicHint');if(h)h.textContent='Google Drive-এর নিজস্ব Player-এর Pause/Play বোতাম ব্যবহার করো।';return;}
 if(audio.paused){var p=audio.play();if(p&&p.catch)p.catch(function(){var h=el('tpMusicHint');if(h)h.textContent='Play শুরু হয়নি। নিচের Audio Player-এর নিজস্ব ▶ বোতাম চাপো অথবা Drive Sharing permission পরীক্ষা করো।'});}
 else audio.pause();
 updateMusicPauseButton();
}
function musicItems(){return items().filter(function(v){if(v.category!=='music')return false;try{var u=new URL(v.url);return u.hostname==='drive.google.com'&&u.pathname.indexOf('/file/d/')===0}catch(e){return false}})}
function updateMusicDock(){var dock=ensureMusicDock(),list=musicItems(),x=items().find(function(v){return v.id===activeMusicId}),index=list.findIndex(function(v){return v.id===activeMusicId});dock.classList.toggle('is-playing',!!x&&!dock.classList.contains('is-minimized'));if(x&&dock.classList.contains('is-minimized')){var bubble=el('tpMusicBubble');if(bubble)bubble.classList.add('is-visible');}dock.querySelector('#tpMusicDockTitle').textContent=x?x.title+' · '+(x.badge||'Japanese Music'):'কোনো গান চলছে না';dock.querySelector('#tpMusicTrackCount').textContent=x?'গান '+(index+1)+' / '+list.length:'Japanese Music Playlist · '+list.length+' গান';dock.querySelector('#tpMusicHint').textContent=x?'গান চলছে। Pause দিয়ে থামাও; প্লেয়ার সরানো বা ছোট-বড় করলেও গান চলবে।':'একটি গান নির্বাচন করো।';dock.querySelector('#tpMusicPrev').disabled=list.length<2;dock.querySelector('#tpMusicNext').disabled=list.length<2;updateMusicPauseButton()}
function loadBackgroundMusic(id){var x=items().find(function(v){return v.id===id&&v.category==='music'});if(!x)return;activeMusicId=id;var playerDock=ensureMusicDock();playerDock.classList.remove('is-minimized');playerDock.classList.add('is-visible');var musicBubble=el('tpMusicBubble');if(musicBubble)musicBubble.classList.remove('is-visible');var audio=playerDock.querySelector('#tpMusicAudio'),m=String(x.url||'').match(/\/file\/d\/([^/]+)/);if(!m){el('tpMusicHint').textContent='এই গানটির Google Drive file ID পাওয়া যায়নি।';return;}var frame=el('tpMusicDrivePreview'),pauseBtn=el('tpMusicPause');if(frame){frame.src='about:blank';frame.style.display='none';}audio.style.display='block';audio.controls=true;pauseBtn.disabled=false;pauseBtn.style.display='grid';var src='https://docs.google.com/uc?export=open&id='+encodeURIComponent(m[1]);if(audio.dataset.trackId!==m[1]||audio.src!==src){audio.pause();audio.dataset.trackId=m[1];audio.src=src;audio.load();}updateMusicDock();var promise=audio.play();if(promise&&promise.catch)promise.catch(function(){fallbackToDrivePreview()});render()}
function stepBackgroundMusic(direction){var list=musicItems();if(!list.length)return;var index=list.findIndex(function(v){return v.id===activeMusicId});if(index<0){index=direction>0?-1:0}var next=(index+direction+list.length)%list.length;loadBackgroundMusic(list[next].id)}
function stopBackgroundMusic(){activeMusicId=null;var audio=el('tpMusicAudio');if(audio){audio.pause();try{audio.currentTime=0}catch(e){}}var dock=el('tpMusicDock');if(dock){var frame=dock.querySelector('#tpMusicDrivePreview');if(frame){frame.src='about:blank';frame.style.display='none';}if(audio){audio.style.display='block';audio.controls=true;}var pause=dock.querySelector('#tpMusicPause');if(pause){pause.disabled=false;pause.style.display='grid';}dock.classList.remove('is-playing');dock.querySelector('#tpMusicDockTitle').textContent='মিউজিক বন্ধ';updateMusicPauseButton();}if(el('tusherPlayRoot'))render()}
function closeMusicDock(){stopBackgroundMusic();var dock=el('tpMusicDock'),bubble=el('tpMusicBubble');if(dock)dock.classList.remove('is-visible','is-minimized','is-playing');if(bubble)bubble.classList.remove('is-visible');}
function toggleBackgroundMusic(id){if(activeMusicId===id){stopBackgroundMusic();return}loadBackgroundMusic(id)}
function showDetail(id){var x=items().find(function(v){return v.id===id});if(!x)return;detailId=id;el('tpDetailCategory').textContent=catName(x.category)+' · '+(x.language||'Japanese');el('tpDetailTitle').textContent=x.title;el('tpDetailMeta').textContent=[x.year,x.genre,x.duration].filter(Boolean).join(' · ');el('tpDetailDescription').textContent=x.description||'এই শিরোনামের বিস্তারিত তথ্য এখনো যোগ করা হয়নি।';var b=el('tpDetailBackdrop');b.style.backgroundImage=x.backdrop?'linear-gradient(0deg,#101722,transparent),url("'+x.backdrop.replace(/"/g,'')+'")':'';var fav=store('favorites',[]).indexOf(id)>=0;el('tpDetailFav').textContent=fav?'♥ Added to My List':'＋ Add to My List';el('tpDetailModal').classList.add('open')}
function play(id){var x=items().find(function(v){return v.id===id});if(!x)return;var url=embed(x.url);if(!url){alert('এই লিংকের প্লেয়ার URL তৈরি করা যায়নি।');return}var r=store('recent',[]).filter(function(v){return v!==id});r.unshift(id);save('recent',r.slice(0,40));el('tpModalTitle').textContent=x.title;el('tpModalDetail').innerHTML='<small>'+esc(catName(x.category))+(x.language?' · '+esc(x.language):'')+'</small><p>'+esc(x.description||'')+'</p>';el('tpFrame').src=url;el('tpModal').classList.add('open');document.body.style.overflow='hidden'}
function closePlayer(){if(el('tpFrame'))el('tpFrame').src='';if(el('tpModal'))el('tpModal').classList.remove('open');document.body.style.overflow=''}
function closeDetail(){if(el('tpDetailModal'))el('tpDetailModal').classList.remove('open');detailId=null}
function fav(id){var a=store('favorites',[]);save('favorites',a.indexOf(id)>=0?a.filter(function(v){return v!==id}):a.concat(id));render();if(detailId===id&&el('tpDetailModal')){var added=store('favorites',[]).indexOf(id)>=0;el('tpDetailFav').textContent=added?'♥ Added to My List':'＋ Add to My List'}}
document.addEventListener('click',function(e){var t=e.target.closest('[data-music],[data-category],[data-detail],[data-fav],#tpClose,#tpDetailClose,#tpDetailPlay,#tpDetailFav,#tpExplore');if(!t)return;if(t.dataset.music){e.preventDefault();e.stopPropagation();toggleBackgroundMusic(t.dataset.music)}else if(t.dataset.category){active=t.dataset.category;query='';render()}else if(t.dataset.fav){e.stopPropagation();fav(t.dataset.fav)}else if(t.dataset.detail){var item=items().find(function(v){return v.id===t.dataset.detail});if(item&&item.category==='music')toggleBackgroundMusic(item.id);else showDetail(t.dataset.detail)}else if(t.id==='tpClose')closePlayer();else if(t.id==='tpDetailClose')closeDetail();else if(t.id==='tpDetailPlay'){var id=detailId;closeDetail();play(id)}else if(t.id==='tpDetailFav'){if(detailId)fav(detailId)}else if(t.id==='tpExplore'){active='all';query='';render()}});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){closePlayer();closeDetail()}if((e.key==='Enter'||e.key===' ')&&e.target.matches('.tp-card')){e.preventDefault();var item=items().find(function(v){return v.id===e.target.dataset.detail});if(item&&item.category==='music')toggleBackgroundMusic(item.id);else showDetail(e.target.dataset.detail)}});
window.renderTusherPlay=render;
})();