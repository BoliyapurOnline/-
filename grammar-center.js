/* TUSHER NIHONGO ACADEMY — Premium Bengali Grammar Studio */
(function(){
"use strict";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const sectors=[
{id:1,title:"Foundation & Everyday Basics",bn:"মৌলিক ভিত্তি ও দৈনন্দিন কথাবার্তা",range:"LESSON 01–12",level:"N5",desc:"পরিচয়, সময়, স্থান, দৈনন্দিন কাজ, adjective, অবস্থান ও তুলনা।",start:1,end:12,groups:["পরিচয় ও নির্দেশক শব্দ","সময়, স্থান ও যাতায়াত","Adjective, পছন্দ ও অবস্থান","Counter, অতীত ও তুলনা"]},
{id:2,title:"Core Verb Forms & Conditions",bn:"মূল Verb Form, কাজের ধারা ও শর্ত",range:"LESSON 13–25",level:"N5",desc:"ইচ্ছা, て-form, ない-form, Plain form, অভিজ্ঞতা, উদ্ধৃতি, দেওয়া-নেওয়া ও শর্ত।",start:13,end:25,groups:["ইচ্ছা, অনুরোধ ও অনুমতি","Verb conjugation ও কাজের ক্রম","অভিজ্ঞতা ও Plain form","উদ্ধৃতি, দেওয়া-নেওয়া ও শর্ত"]},
{id:3,title:"Nuance, Ability & Reporting",bn:"অর্থের সূক্ষ্মতা, সামর্থ্য ও অন্যের কথা বলা",range:"LESSON 26–33",level:"N4",desc:"ব্যাখ্যা, সম্ভাবনা, perception, অভ্যাস, অবস্থা, প্রস্তুতি, পরিকল্পনা ও indirect speech।",start:26,end:33,groups:["ব্যাখ্যা ও বিনীত অনুরোধ","সামর্থ্য ও perception","অভ্যাস, অবস্থা ও প্রস্তুতি","ইচ্ছা, উপদেশ ও উদ্ধৃতি"]},
{id:4,title:"Clauses, Purpose & Giving/Receiving",bn:"উপবাক্য, উদ্দেশ্য এবং দেওয়া-নেওয়া",range:"LESSON 34–42",level:"N4",desc:"Manner clause, conditional, পরিবর্তন, passive, nominalization, কারণ, embedded question ও purpose।",start:34,end:42,groups:["কাজের ক্রম ও conditional","অভ্যাস/অবস্থার পরিবর্তন","Passive ও nominalizer","কারণ, প্রশ্ন ও উদ্দেশ্য"]},
{id:5,title:"Modality, Causative & Keigo",bn:"অনুমান, করানো এবং সম্মানসূচক ভাষা",range:"LESSON 43–50",level:"N4",desc:"দেখে অনুমান, অতিরিক্ততা, পরিস্থিতি, সময়ের পর্যায়, hearsay, causative এবং Keigo।",start:43,end:50,groups:["অনুমান ও অনুরোধ","মাত্রা ও পরিস্থিতি","সময়, hearsay ও sensory expression","Causative, Sonkeigo ও Kenjougo"]}
];
const legacy={
26:["～んです／～んですか","Vていただけませんか","Vたらいいですか","Nは好き／嫌い／上手／下手／あります"],
27:["Potential verbs","見えます／聞こえます","できます／しか／Nは"],
28:["Vます-stem ながら","Vています (habit)","～し、～し"],
29:["Intransitive Vています","Vてしまいます"],
30:["Vてあります","Vておきます"],
31:["Volitional form","～つもりです","～予定です","まだVていません"],
32:["～ほうがいいです","～でしょう","～かもしれません"],
33:["Imperative／Prohibitive","～と書いてあります／と読みます","～と言っていました"],
34:["～とおりに","～あとで","～ないで"],
35:["ば conditional","～ばいいですか","Nなら"],
36:["～ように","～ようになります","～ようにします"],
37:["Passive form","Indirect／suffering passive","～から／～で作られます"],
38:["Vるのは／のが","Vるのを忘れました","Plain form のはNです"],
39:["Vて／Adjくて (reason)","～ので","途中で"],
40:["Embedded question ～か","～かどうか","Vてみます"],
41:["いただきます／くださいます","Vてくださいませんか","NにV"],
42:["～ために","Vるのに","Quantifier は／も"],
43:["～そうです (appearance)","Vて来ます","Vてくれませんか"],
44:["～すぎます","～やすい／～にくい","～く／～にします"],
45:["～場合は","～なのに"],
46:["～ところです","～たばかりです","～はずです"],
47:["～そうです (hearsay)","～ようです","Nがします"],
48:["Causative form","Causative + ていただけませんか"],
49:["尊敬語 Sonkeigo","Respectful special verbs","Formal expressions"],
50:["謙譲語 I","謙譲語 II","Humble verbs"]
};
function lessons(){
 const raw=window.TNA_GRAMMAR?.lessonMap||[];
 return raw.map((entry,i)=>({lesson:i+1,level:i<25?"N5":"N4",points:Array.isArray(entry)?entry:(entry?.points||[])}));
}
function progress(){try{return JSON.parse(localStorage.getItem("tna_gc_completed_v2")||"{}")}catch(e){return {}}}
function saveProgress(obj){try{localStorage.setItem("tna_gc_completed_v2",JSON.stringify(obj))}catch(e){}}
window.tnaGcToggle=function(id){const el=document.getElementById(id);if(!el)return;el.classList.toggle("is-open");const b=document.querySelector('[data-gc-toggle="'+id+'"]');if(b)b.setAttribute("aria-expanded",el.classList.contains("is-open")?"true":"false")};
window.tnaGcMark=function(n){const p=progress();p[n]=!p[n];saveProgress(p);render()};
window.tnaGcSector=function(n){const input=document.getElementById("grammarCenterSearch");if(input)input.value="";window.__tnaGcSector=n;render()};

function lessonVocabulary(n){
 const lesson=window.JAPANESE_DATA?.lessons?.find(x=>Number(x.number)===Number(n));
 if(!lesson||!Array.isArray(lesson.entries))return [];
 return lesson.entries.map((entry,index)=>{
  const lines=(entry?.lines||[]).map(x=>String(x||"").trim()).filter(Boolean);
  const v=entry?.vocab||{};
  const first=lines[0]||"";
  if(!v.japanese&&(!/^\s*[0-9০-৯]+[.)।]/.test(first)||!/[—–]/.test(first)))return null;
  let japanese=v.japanese||"",reading=v.reading||"",romaji=v.romaji||"",english=v.english||"",bangla=v.bangla||"";
  if(!japanese){
   const raw=first.replace(/^\s*[0-9০-৯]+[.)।]\s*/,"").trim();
   const parts=raw.split(/\s+[—–]\s+/);
   const head=(parts.shift()||raw).trim();
   english=english||parts[0]||"";
   bangla=bangla||parts.slice(1).join(" — ")||"";
   japanese=head.replace(/\s*\[[^\]]+\]/g,"").replace(/\s*\([^)]*\)/g,"").trim()||head;
   const paren=head.match(/[（(]([^）)]+)[）)]/);
   if(paren){
    const inner=paren[1].split(/[／/]/).map(x=>x.trim());
    const kana=inner.find(x=>/[ぁ-ゖァ-ヺ]/.test(x));
    const latin=inner.find(x=>/[A-Za-z]/.test(x));
    reading=reading||kana||"";
    romaji=romaji||latin||"";
    if(!/[ぁ-ゖァ-ヺ一-龯]/.test(japanese))japanese=head.split(/[（(]/)[0].trim();
   }
   if(!reading){const cue=head.match(/\[([^\]]+)\]/);if(cue)reading=cue[1];}
  }
  const explanation=lines.find(x=>/^(?:🔹\s*)?ব্যাখ্যা[:：]/.test(x))?.replace(/^(?:🔹\s*)?ব্যাখ্যা[:：]\s*/,"")||lines.slice(1).find(x=>x.length>12&&!/^(?:🔹\s*)?(?:ব্যবহার|উদাহরণ|অর্থ|মনে রাখো)[:：]/.test(x))||"";
  let example=lines.find(x=>/^(?:🔹\s*)?ব্যবহার[:：]/.test(x))?.replace(/^(?:🔹\s*)?ব্যবহার[:：]\s*/,"")||"";
  if(!example){const ex=lines.find(x=>/^(?:উদাহরণ|Example)[:：]/i.test(x));if(ex)example=ex.replace(/^(?:উদাহরণ|Example)[:：]\s*/i,"");}
  if(!example){const j=lines.findIndex(x=>/^(?:🔹\s*)?ব্যবহার[:：]/.test(x));if(j>=0)example=lines.slice(j+1,j+3).join(" ");}
  let translation=lines.find(x=>/^(?:—|অর্থ[:：])/.test(x))||"";
  translation=translation.replace(/^অর্থ[:：]\s*/,"").replace(/^—\s*/,"");
  const tip=lines.find(x=>/^(?:💡\s*)?মনে রাখো[:：]/.test(x))?.replace(/^(?:💡\s*)?মনে রাখো[:：]\s*/,"")||"";
  return {id:index,japanese,reading,romaji,english,bangla,explanation,example,translation,tip};
 }).filter(Boolean);
}
function vocabularyHTML(n){
 const words=lessonVocabulary(n);if(!words.length)return "";
 const id="tnaGcVocab"+n;
 return '<section class="tna-gc-vocab"><div class="tna-gc-vocab-head"><div><span>📚 LESSON VOCABULARY · শব্দভান্ডার</span><h5>এই Lesson-এর প্রয়োজনীয় শব্দ</h5><p>শব্দে ক্লিক করে ব্যাখ্যা, ব্যবহার ও উদাহরণ দেখো।</p></div><strong>'+words.length+'<small>WORDS</small></strong></div><div class="tna-gc-vocab-grid">'+words.map((w,i)=>'<details class="tna-gc-vocab-card"><summary><span class="tna-gc-vocab-no">'+String(i+1).padStart(2,"0")+'</span><span class="tna-gc-vocab-main"><b class="jp">'+esc(w.japanese||"শব্দ")+'</b>'+(w.reading?'<small>よみ · '+esc(w.reading)+'</small>':'')+'<em>'+esc(w.bangla||w.english||"অর্থ দেখো")+'</em></span><span class="tna-gc-vocab-arrow">＋</span></summary><div class="tna-gc-vocab-body">'+(w.romaji?'<p><b>Romaji:</b> '+esc(w.romaji)+'</p>':'')+(w.english?'<p><b>English:</b> '+esc(w.english)+'</p>':'')+(w.bangla?'<p><b>বাংলা অর্থ:</b> '+esc(w.bangla)+'</p>':'')+(w.explanation?'<p><b>🔍 ব্যাখ্যা:</b> '+esc(w.explanation)+'</p>':'')+(w.example?'<p><b>🗣️ ব্যবহার:</b> <span class="jp">'+esc(w.example)+'</span></p>':'')+(w.translation?'<p><b>বাংলা অনুবাদ:</b> '+esc(w.translation)+'</p>':'')+(w.tip?'<p class="tna-gc-vocab-tip">💡 '+esc(w.tip)+'</p>':'')+'</div></details>').join("")+'</div></section>';
}
function pointHTML(p,i){
 return '<article class="tna-gc-point"><div class="tna-gc-point-top"><span class="tna-gc-point-no">GRAMMAR '+String(i+1).padStart(2,"0")+'</span><span class="tna-gc-point-tag">KEY PATTERN</span></div><h5>'+esc(p.pattern)+'</h5><p class="tna-gc-meaning">'+esc(p.meaning)+'</p><div class="tna-gc-formula"><small>গঠন / FORMULA</small><code>'+esc(p.formula)+'</code></div><div class="tna-gc-example"><div class="tna-gc-example-label">JAPANESE EXAMPLE · 日本語</div><div class="tna-gc-jp">'+esc(p.kanji||p.kana)+'</div><div class="tna-gc-kana">'+esc(p.kana)+'</div><div class="tna-gc-romaji">'+esc(p.romaji)+'</div><div class="tna-gc-english"><span>ENGLISH EXAMPLE</span><p>'+esc(p.english||"English example is being prepared.")+'</p></div><div class="tna-gc-translation"><span>বাংলা অর্থ</span><p>'+esc(p.bn)+'</p></div></div><div class="tna-gc-breakdown"><b>🔍 বাক্য ভেঙে বোঝো</b><p>'+esc(p.breakdown)+'</p></div><div class="tna-gc-tip"><b>💡 Sensei Tip</b><p>'+esc(p.tip)+'</p></div></article>';
}
function render(){
 const host=document.getElementById("grammarCenterContent");if(!host)return;
 const map=lessons(),library=window.TNA_PREMIUM_GRAMMAR?.lessons||{},q=(document.getElementById("grammarCenterSearch")?.value||"").trim().toLocaleLowerCase(),done=progress(),completed=Object.values(done).filter(Boolean).length;
 const selected=window.__tnaGcSector||0;
 const totalPoints=Object.values(library).reduce((a,x)=>a+(x.points?.length||0),0);
 const stats='<div class="tna-gc-stats"><div><strong>50</strong><span>CURRICULUM LESSONS</span></div><div><strong>5</strong><span>LEARNING SECTORS</span></div><div><strong>'+totalPoints+'</strong><span>EXPLAINED PATTERNS</span></div><div><strong>'+completed+'/50</strong><span>LESSONS COMPLETED</span></div></div>';
 const sectorTabs='<div class="tna-gc-tabs"><button class="'+(!selected?"active":"")+'" onclick="tnaGcSector(0)">সব Lesson <span>50</span></button>'+sectors.map(s=>'<button class="'+(selected===s.id?"active":"")+'" onclick="tnaGcSector('+s.id+')">Sector 0'+s.id+' <span>'+ (s.end-s.start+1)+'</span></button>').join("")+'</div>';
 const blocks=sectors.filter(s=>!selected||s.id===selected).map(sec=>{
  const items=map.filter(x=>x.lesson>=sec.start&&x.lesson<=sec.end);
  const visible=items.map(item=>{
   const n=item.lesson,pack=library[n],points=pack?.points||[],keypoints=legacy[n]||item.points||[];
   const searchText=["lesson "+n,"lesson "+String(n).padStart(2,"0"),sec.title,sec.bn,sec.desc,sec.level,pack?.intro,keypoints.join(" "),points.map(p=>[p.pattern,p.meaning,p.formula,p.kana,p.kanji,p.romaji,p.english,p.bn,p.breakdown,p.tip].join(" ")).join(" ")].join(" ").toLocaleLowerCase();
   if(q&&!searchText.includes(q))return "";
   const cardId="tnaGcLesson"+n;
   const vocab=vocabularyHTML(n); const expanded=points.length?'<div class="tna-gc-classroom"><div class="tna-gc-classroom-intro"><span>বাংলা Grammar Class · '+String(n).padStart(2,"0")+'</span><p>'+esc(pack?.intro||"এই Lesson-এর Grammar Point উদাহরণসহ শিখে নাও।")+'</p></div>'+vocab+points.map(pointHTML).join("")+'</div>':'<div class="tna-gc-classroom">'+vocab+'<div class="tna-gc-no-detail">এই Lesson-এর বিস্তারিত Grammar ব্যাখ্যা প্রস্তুত হচ্ছে।</div></div>';
   return '<article class="tna-gc-lesson '+(done[n]?"is-done":"")+'"><div class="tna-gc-lesson-head"><div><span class="tna-gc-number">LESSON '+String(n).padStart(2,"0")+'</span><span class="tna-gc-level">'+item.level+'</span></div><button class="tna-gc-complete" onclick="tnaGcMark('+n+')" title="পড়া শেষ চিহ্নিত করো">'+(done[n]?"✓ সম্পন্ন":"○ Mark complete")+'</button></div><h4>'+esc(keypoints[0]||("Lesson "+n))+'</h4><div class="tna-gc-keypoints">'+keypoints.map((x,i)=>'<div><span>'+(i+1)+'</span>'+esc(x)+'</div>').join("")+'</div><button class="tna-gc-expand" data-gc-toggle="'+cardId+'" aria-expanded="false" onclick="tnaGcToggle(\''+cardId+'\')"><span>📚 Vocabulary + বাংলা Grammar ব্যাখ্যা + Example শিখি</span><b>＋</b></button><div id="'+cardId+'" class="tna-gc-expanded">'+expanded+'</div><button type="button" class="tna-gc-full" onclick="switchView(\'lessons\');goToLesson('+(n-1)+')">পূর্ণ Grammar Unit ও Quiz খোলো <span>→</span></button></article>';
  }).filter(Boolean).join("");
  if(q&&!visible)return "";
  return '<section class="tna-gc-sector"><div class="tna-gc-sector-top"><div><span class="tna-gc-kicker">SECTOR 0'+sec.id+' · '+sec.range+' · '+sec.level+'</span><h3>'+esc(sec.title)+'</h3><p class="tna-gc-bn">'+esc(sec.bn)+'</p><p>'+esc(sec.desc)+'</p></div><div class="tna-gc-sector-count">'+(sec.end-sec.start+1)+'<small>LESSONS</small></div></div><div class="tna-gc-sector-pills">'+sec.groups.map((g,i)=>'<span><i>0'+(i+1)+'</i>'+esc(g)+'</span>').join("")+'</div><div class="tna-gc-grid">'+visible+'</div></section>';
 }).join("");
 host.innerHTML=stats+sectorTabs+(blocks||'<div class="tna-gc-empty"><strong>কোনো Grammar Point পাওয়া যায়নি</strong><p>অন্য শব্দ, Japanese pattern অথবা Lesson number দিয়ে খুঁজে দেখো।</p></div>')+'<section class="tna-gc-sources"><h4>📚 শেখার সূত্র ও Reference</h4><p>Grammar sequencing ও ব্যবহার যাচাইয়ে Japan Foundation-এর learning materials, বিশ্ববিদ্যালয়ের Minna no Nihongo syllabus এবং reference grammar index অনুসরণ করা হয়েছে। উদাহরণ বাক্যগুলো একাডেমির নিজস্ব অনুশীলনের জন্য লেখা।</p><div>'+((window.TNA_PREMIUM_GRAMMAR?.sourceNotes)||[]).map(s=>'<a href="'+esc(s.url)+'" target="_blank" rel="noopener">'+esc(s.label)+' ↗</a>').join("")+'</div></section>';
 const meter=document.getElementById("tnaGcProgress");if(meter)meter.textContent=completed+" / 50 Lesson";
}
window.renderGrammarCenter=render;window.TNA_GRAMMAR_SECTORS=sectors;
const style=document.createElement("style");style.textContent=`
.tna-gc-vocab{margin:16px 0 20px;padding:17px;border:1px solid #e6e1d7;border-radius:17px;background:linear-gradient(145deg,#fffdf8,#f7f9fc)}
.tna-gc-vocab-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:13px}
.tna-gc-vocab-head span{font:800 10px/1.4 Arial,sans-serif;letter-spacing:1.5px;color:#9a7538}
.tna-gc-vocab-head h5{font-size:19px;margin:4px 0;color:#203252}
.tna-gc-vocab-head p{font-size:13px;color:#66758e;margin:0}
.tna-gc-vocab-head>strong{display:grid;place-items:center;min-width:56px;min-height:56px;border-radius:14px;background:#f2ead8;color:#263858;font-size:22px}
.tna-gc-vocab-head>strong small{font:800 8px Arial,sans-serif;letter-spacing:1px;color:#987747}
.tna-gc-vocab-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.tna-gc-vocab-card{min-width:0;border:1px solid #e6e9ee;border-radius:12px;background:#fff;overflow:hidden}
.tna-gc-vocab-card summary{display:flex;align-items:center;gap:10px;padding:11px;cursor:pointer;list-style:none}
.tna-gc-vocab-card summary::-webkit-details-marker{display:none}
.tna-gc-vocab-no{display:grid;place-items:center;flex:0 0 28px;height:28px;border-radius:8px;background:#f3efe5;color:#8e7142;font-size:11px;font-weight:800}
.tna-gc-vocab-main{display:flex;flex:1;min-width:0;flex-direction:column;gap:2px}
.tna-gc-vocab-main b{font-size:20px;color:#1c3153;overflow-wrap:anywhere}
.tna-gc-vocab-main small{font-size:11px;color:#718097}
.tna-gc-vocab-main em{font-style:normal;font-size:13px;color:#28624f;font-weight:700}
.tna-gc-vocab-arrow{color:#9b7a43;font-size:18px}
.tna-gc-vocab-card[open] .tna-gc-vocab-arrow{transform:rotate(45deg)}
.tna-gc-vocab-body{padding:0 13px 12px;border-top:1px solid #edf0f2}
.tna-gc-vocab-body p{font-size:13px;line-height:1.7;color:#46536a;margin:9px 0 0;overflow-wrap:anywhere}
.tna-gc-vocab-body b{color:#263b5d}
.tna-gc-vocab-body .jp{font-size:16px;color:#193c76}
.tna-gc-vocab-tip{padding:8px 10px;border-radius:9px;background:#f8f3e8;color:#785e30!important}
@media(max-width:680px){.tna-gc-vocab{padding:12px}.tna-gc-vocab-grid{grid-template-columns:1fr}.tna-gc-vocab-main b{font-size:18px}}

.tna-gc-english{margin:13px 0 0;padding:13px 14px;border:1px solid #e6d8b8;border-left:3px solid #bd9858;border-radius:11px;background:linear-gradient(110deg,#fffaf0,#fff 72%);color:#263653}
.tna-gc-english>span,.tna-gc-translation>span{display:block;margin-bottom:5px;font:800 9px/1.4 Arial,sans-serif;letter-spacing:1.5px;color:#9a7538}
.tna-gc-english p,.tna-gc-translation p{margin:0;font:600 15px/1.6 Georgia,'Times New Roman',serif;color:#23314c}
.tna-gc-translation{margin-top:9px}
.tna-gc-translation>span{font-family:'Hind Siliguri',sans-serif;font-size:11px;letter-spacing:.2px;color:#66758e}
.tna-gc-translation p{font:500 14px/1.65 'Hind Siliguri',sans-serif;color:#46536a}
@media(prefers-color-scheme:dark){.tna-gc-english{background:#202a3b;border-color:#62543b;color:#f3e7cd}.tna-gc-english p{color:#f5e9cf}.tna-gc-translation p{color:#d9e0ec}}

#grammarView{--gc-ink:#172544;--gc-muted:#69758b;--gc-gold:#bd9858;--gc-line:#e9e3d8}
.tna-gc-hero{position:relative;overflow:hidden;padding:clamp(22px,4vw,42px);border-radius:24px;background:radial-gradient(circle at 82% 15%,#d5b87955,transparent 27%),radial-gradient(circle at 5% 110%,#3b568f88,transparent 38%),linear-gradient(125deg,#101a36 0%,#1b315b 58%,#273f6b 100%);color:#fff;box-shadow:0 18px 48px #14264a24;margin-bottom:17px}
.tna-gc-hero:after{content:"文法";position:absolute;right:5%;bottom:-35px;font:700 clamp(90px,17vw,190px)/1 "Noto Sans JP",sans-serif;color:#fff;opacity:.055;pointer-events:none}
.tna-gc-hero small{letter-spacing:2.5px;color:#e6c98f;font:700 10px Arial,sans-serif}.tna-gc-hero h2{font-size:clamp(27px,4vw,40px);line-height:1.15;margin:11px 0 10px;letter-spacing:-.5px}.tna-gc-hero p{line-height:1.85;color:#e8edf8;margin:0;max-width:760px;font-size:15px}
.tna-gc-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:14px 0 18px}.tna-gc-stats>div{border:1px solid #e8e4dc;background:linear-gradient(145deg,#fff,#faf8f3);border-radius:15px;padding:13px 15px;box-shadow:0 5px 20px #15254a08}.tna-gc-stats strong{display:block;font:700 25px/1.1 Arial,sans-serif;color:#20375f}.tna-gc-stats span{display:block;margin-top:7px;font:700 9px Arial,sans-serif;letter-spacing:1px;color:#9a7946}
.tna-gc-search{display:flex;gap:10px;margin:14px 0 12px}.tna-gc-search input{width:100%;min-height:52px;border:1px solid #e1e5ec;border-radius:15px;padding:12px 16px;background:#fff;color:#1b2540;font:16px 'Hind Siliguri';box-shadow:0 5px 20px #15254a08;outline:none;transition:border .2s,box-shadow .2s}.tna-gc-search input:focus{border-color:#b99559;box-shadow:0 0 0 4px #c8a86b20}
.tna-gc-tabs{display:flex;gap:8px;overflow-x:auto;padding:3px 1px 12px;scrollbar-width:thin}.tna-gc-tabs button{flex:0 0 auto;border:1px solid #e7e1d6;background:#fff;color:#4c5870;border-radius:999px;padding:9px 13px;font:600 13px 'Hind Siliguri';cursor:pointer;transition:.2s}.tna-gc-tabs button span{margin-left:5px;color:#9a7946;font:700 10px Arial}.tna-gc-tabs button.active,.tna-gc-tabs button:hover{background:#18294b;color:#fff;border-color:#18294b;box-shadow:0 5px 14px #18294b24}
.tna-gc-sector{border:1px solid #e7e5df;border-radius:22px;background:linear-gradient(150deg,#fff,#fcfbf8);margin:16px 0 22px;padding:clamp(14px,2.5vw,22px);box-shadow:0 9px 28px #1b2b4c0a;scroll-margin-top:20px}.tna-gc-sector-top{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}.tna-gc-kicker{font:800 10px Arial,sans-serif;letter-spacing:1.5px;color:#a17b3e}.tna-gc-sector h3{font-size:clamp(20px,2.7vw,26px);margin:7px 0 2px;color:#1d3155;line-height:1.3}.tna-gc-sector-top p{margin:4px 0;color:#667188;line-height:1.7;font-size:14px}.tna-gc-sector-top .tna-gc-bn{font-weight:700;color:#384b6c}.tna-gc-sector-count{flex:0 0 auto;min-width:67px;text-align:center;padding:10px;border-radius:15px;background:#f6f0e5;color:#8b6832;font:700 24px Arial}.tna-gc-sector-count small{display:block;font:700 8px Arial;letter-spacing:1px;margin-top:4px}
.tna-gc-sector-pills{display:flex;flex-wrap:wrap;gap:7px;margin:13px 0 16px}.tna-gc-sector-pills span{display:flex;align-items:center;gap:6px;padding:6px 9px;border:1px solid #eee7da;border-radius:9px;background:#fbf8f2;color:#6c5a3e;font-size:11px}.tna-gc-sector-pills i{font:700 9px Arial;color:#ad8b52}
.tna-gc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}.tna-gc-lesson{border:1px solid #e7eaf0;border-radius:17px;padding:15px;min-width:0;background:#fff;transition:transform .2s,box-shadow .2s,border-color .2s}.tna-gc-lesson:hover{transform:translateY(-2px);border-color:#d6c39e;box-shadow:0 10px 26px #1725440d}.tna-gc-lesson.is-done{border-color:#a9cbbd;background:linear-gradient(150deg,#fff,#f6fbf8)}.tna-gc-lesson-head{display:flex;justify-content:space-between;align-items:center;gap:8px}.tna-gc-number{font:800 10px Arial,sans-serif;letter-spacing:1.2px;color:#9b7841}.tna-gc-level{display:inline-block;margin-left:8px;border-radius:20px;padding:3px 8px;background:#edf2fa;color:#36527c;font:700 10px Arial}.tna-gc-complete{border:0;background:transparent;color:#768197;font:600 11px 'Hind Siliguri';cursor:pointer;padding:4px}.tna-gc-lesson.is-done .tna-gc-complete{color:#187b59}.tna-gc-lesson h4{margin:9px 0 10px;color:#20365d;font-size:17px;line-height:1.4}.tna-gc-keypoints{display:grid;gap:6px}.tna-gc-keypoints>div{display:flex;align-items:flex-start;gap:8px;color:#59667c;font-size:13px;line-height:1.6}.tna-gc-keypoints>div span{flex:0 0 18px;height:18px;border-radius:6px;background:#f6f0e5;color:#9a7844;text-align:center;font:700 10px/18px Arial;margin-top:2px}
.tna-gc-expand{display:flex;justify-content:space-between;align-items:center;width:100%;margin-top:13px;padding:10px 12px;border:1px solid #e8dfce;border-radius:11px;background:linear-gradient(100deg,#fbf7ef,#fff);color:#765a2e;font:700 13px 'Hind Siliguri';cursor:pointer;transition:.2s}.tna-gc-expand:hover{border-color:#c8a86b;background:#f8f1e4}.tna-gc-expand b{font:700 18px Arial}.tna-gc-expanded{display:none;padding-top:10px}.tna-gc-expanded.is-open{display:block;animation:gcIn .25s ease}@keyframes gcIn{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}.tna-gc-classroom-intro{padding:12px 13px;border-radius:12px;background:#f5f7fb;border:1px solid #e8edf5;margin-bottom:11px}.tna-gc-classroom-intro span{font:800 9px Arial;letter-spacing:1.2px;color:#9a7844}.tna-gc-classroom-intro p{margin:5px 0 0;color:#53617a;font-size:13px;line-height:1.7}
.tna-gc-point{border:1px solid #e8eaf0;border-radius:14px;padding:13px;margin:10px 0;background:#fff}.tna-gc-point-top{display:flex;justify-content:space-between;gap:8px}.tna-gc-point-no{font:800 9px Arial;letter-spacing:1px;color:#a17c43}.tna-gc-point-tag{font:700 8px Arial;letter-spacing:1px;color:#8491a6}.tna-gc-point h5{font:700 16px 'Noto Sans JP','Hind Siliguri',sans-serif;color:#20365d;margin:8px 0 2px;overflow-wrap:anywhere}.tna-gc-meaning{margin:0 0 10px;color:#6d778b;font-size:12px}.tna-gc-formula{padding:9px 10px;border-radius:9px;background:#f6f7fa;border:1px solid #eceef3}.tna-gc-formula small{display:block;color:#8993a4;font:700 8px Arial;letter-spacing:1px;margin-bottom:5px}.tna-gc-formula code{white-space:normal;color:#293e65;font:600 12px 'Noto Sans JP',monospace}.tna-gc-example{margin-top:10px;padding:12px;border-radius:11px;background:linear-gradient(140deg,#182b50,#253e68);color:#fff}.tna-gc-example-label{font:700 8px Arial;letter-spacing:1.4px;color:#e2c48b}.tna-gc-jp{font:600 20px/1.7 'Noto Sans JP',sans-serif;margin-top:7px;overflow-wrap:anywhere}.tna-gc-kana{font:500 12px 'Noto Sans JP',sans-serif;color:#d8e2f2}.tna-gc-romaji{font:italic 11px Arial,sans-serif;color:#d7c49d;margin-top:5px}.tna-gc-translation{font:600 14px 'Hind Siliguri';margin-top:6px;color:#fff}.tna-gc-breakdown,.tna-gc-tip{margin-top:9px;padding:10px 11px;border-radius:10px;background:#f7f8fb}.tna-gc-breakdown b,.tna-gc-tip b{font-size:12px;color:#34496c}.tna-gc-breakdown p,.tna-gc-tip p{margin:4px 0 0;color:#5d6980;font-size:12px;line-height:1.7}.tna-gc-tip{background:#fbf7ef}.tna-gc-tip b{color:#8b6832}
.tna-gc-full{display:flex;justify-content:space-between;align-items:center;width:100%;margin-top:10px;border:0;border-radius:10px;padding:10px 12px;background:#1b3157;color:#fff;font:600 12px 'Hind Siliguri';cursor:pointer;transition:background .2s}.tna-gc-full:hover{background:#294a7e}.tna-gc-full span{font:18px Arial}.tna-gc-empty{padding:35px 15px;text-align:center;border:1px dashed #d7dce6;border-radius:16px;background:#fff;color:#475875}.tna-gc-empty p{color:#7b8799}.tna-gc-sources{padding:17px;border:1px solid #e9e5dc;border-radius:16px;background:#fff;margin:20px 0}.tna-gc-sources h4{margin:0 0 7px;color:#263b60}.tna-gc-sources p{margin:0 0 12px;color:#68758b;font-size:12px;line-height:1.8}.tna-gc-sources>div{display:flex;flex-wrap:wrap;gap:8px}.tna-gc-sources a{font-size:11px;color:#80602d;text-decoration:none;border:1px solid #eee5d5;padding:7px 9px;border-radius:8px;background:#fcfaf5}.tna-gc-sources a:hover{text-decoration:underline;border-color:#c7a86c}
@media(max-width:720px){.tna-gc-grid{grid-template-columns:1fr}.tna-gc-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.tna-gc-sector-top{gap:8px}.tna-gc-sector h3{font-size:20px}.tna-gc-sector-count{min-width:58px;font-size:21px}.tna-gc-lesson{padding:13px}.tna-gc-jp{font-size:18px}}
@media(prefers-reduced-motion:reduce){.tna-gc-lesson,.tna-gc-expand,.tna-gc-full{transition:none}.tna-gc-expanded.is-open{animation:none}}
body.dark-mode .tna-gc-sector,body.dark-mode .tna-gc-lesson,body.dark-mode .tna-gc-sources{background:#1a2741;border-color:#354764;color:#e7edf9}body.dark-mode .tna-gc-sector h3,body.dark-mode .tna-gc-lesson h4,body.dark-mode .tna-gc-sources h4{color:#edf2ff}body.dark-mode .tna-gc-sector-top p,body.dark-mode .tna-gc-keypoints>div,body.dark-mode .tna-gc-sources p{color:#c3cde0}body.dark-mode .tna-gc-point{background:#202f4d;border-color:#3a4b6a}body.dark-mode .tna-gc-point h5{color:#f2f5fb}body.dark-mode .tna-gc-formula,body.dark-mode .tna-gc-breakdown{background:#273754;border-color:#3a4b6a}body.dark-mode .tna-gc-breakdown p,body.dark-mode .tna-gc-tip p{color:#d1daeb}body.dark-mode .tna-gc-classroom-intro{background:#263653;border-color:#3a4b6a}body.dark-mode .tna-gc-classroom-intro p{color:#d1daeb}body.dark-mode .tna-gc-expand{background:#2b3b57;border-color:#5a4b31;color:#f1d9ac}body.dark-mode .tna-gc-stats>div{background:#202f4d;border-color:#3a4b6a}body.dark-mode .tna-gc-stats strong{color:#f1f4fa}body.dark-mode .tna-gc-tabs button{background:#202f4d;border-color:#3a4b6a;color:#e4eaf5}body.dark-mode .tna-gc-tabs button.active{background:#d1b177;color:#1c2a47}
`;
document.head.appendChild(style);
})();