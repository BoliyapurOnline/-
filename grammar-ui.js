/* Grammar Unit UI — Tusher Nihongo Academy */
(function(){
  const DATA=window.TNA_GRAMMAR;
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||JSON.stringify(d))}catch(e){return d}};
  const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  window.tnaGrammarToggle=function(id){
    const el=document.getElementById(id); if(el)el.classList.toggle("is-open");
  };
  window.tnaGrammarHighlight=function(id){
    const all=read("tna_grammar_highlights_v1",{});all[id]=!all[id];write("tna_grammar_highlights_v1",all);
    const el=document.querySelector('[data-grammar-point="'+CSS.escape(id)+'"]');if(el)el.classList.toggle("is-highlighted",!!all[id]);
  };
  window.tnaGrammarMark=function(id){
    const all=read("tna_grammar_progress_v1",{});all[id]=!all[id];write("tna_grammar_progress_v1",all);
    const el=document.querySelector('[data-grammar-point="'+CSS.escape(id)+'"] .tna-gp-done');if(el){el.textContent=all[id]?"✓ পড়া শেষ":"পড়া শেষ চিহ্নিত করো";}
  };
  window.tnaGrammarQuiz=function(lesson){
    const detail=DATA?.lessonDetails?.[lesson],host=document.getElementById("tnaGrammarQuiz"+lesson);if(!detail||!host)return;
    const questions=detail.quiz||[];let idx=0,score=0,answered={};
    const paint=()=>{
      if(idx>=questions.length){host.innerHTML='<div class="tna-quiz-result"><div class="tna-quiz-score">'+score+' / '+questions.length+'</div><h4>পরীক্ষা শেষ!</h4><p>'+Math.round(score/questions.length*100)+'% সঠিক উত্তর</p><button class="btn" onclick="tnaGrammarQuiz('+lesson+')">আবার পরীক্ষা দাও</button></div>';return;}
      const q=questions[idx],chosen=answered[idx];
      host.innerHTML='<div class="tna-quiz-top"><span>প্রশ্ন '+(idx+1)+' / '+questions.length+'</span><span>স্কোর: '+score+'</span></div><div class="tna-quiz-question">'+esc(q.question)+'</div><div class="tna-quiz-options">'+q.options.map((o,i)=>'<button class="tna-quiz-option '+(chosen!==undefined?(i===q.answer?'is-correct':i===chosen?'is-wrong':''):'')+'" '+(chosen!==undefined?'disabled':'')+' onclick="tnaGrammarAnswer('+lesson+','+idx+','+i+')">'+String.fromCharCode(65+i)+'. '+esc(o)+'</button>').join('')+'</div>'+(chosen!==undefined?'<div class="tna-quiz-explain"><b>'+(chosen===q.answer?'সঠিক উত্তর!':'সঠিক উত্তর: '+q.options[q.answer])+'</b><p>'+esc(q.explanation)+'</p><button class="btn" onclick="tnaGrammarNext('+lesson+')">পরের প্রশ্ন →</button></div>':'');
    };
    window.tnaGrammarAnswer=function(l,n,a){const d=DATA.lessonDetails[l],q=d.quiz[n];if(answered[n]!==undefined)return;if(a===q.answer)score++;answered[n]=a;paint();};
    window.tnaGrammarNext=function(){idx++;paint();};
    paint();
  };
  window.tnaGrammarAnswer=window.tnaGrammarAnswer||function(){};
  window.tnaGrammarNext=window.tnaGrammarNext||function(){};
  window.renderGrammarUnit=function(lesson,index){
    if(!DATA||!lesson)return "";
    const num=Number(lesson.number)||((DATA.lessonMap.find(x=>x.level===lesson.level&&x.lesson===index+1)||{}).lesson)||index+1;
    const level=String(lesson.level||"").toUpperCase();
    const map=DATA.lessonMap.find(x=>x.lesson===num);
    const detail=DATA.lessonDetails[num];
    const highlights=read("tna_grammar_highlights_v1",{}),progress=read("tna_grammar_progress_v1",{});
    let body='';
    if(detail){
      body='<div class="tna-grammar-outcomes"><b>এই Lesson শেষে যা শিখবে</b><ul>'+detail.outcomes.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div>'+
      detail.points.map(p=>'<article class="tna-grammar-point '+(highlights[p.id]?'is-highlighted':'')+'" data-grammar-point="'+esc(p.id)+'"><div class="tna-gp-head"><div><span class="tna-gp-number">'+esc(p.id)+'</span><h4>'+esc(p.pattern)+'</h4><p>'+esc(p.reading)+' · '+esc(p.meaning)+'</p></div><button class="tna-gp-highlight" onclick="tnaGrammarHighlight(\''+esc(p.id)+'\')">'+(highlights[p.id]?'★ Highlighted':'☆ Highlight')+'</button></div><div class="tna-gp-section"><h5>গঠন / Formula</h5>'+p.formation.map(x=>'<code>'+esc(x)+'</code>').join('')+'</div><div class="tna-gp-section"><h5>বিস্তারিত ব্যাখ্যা</h5><p>'+esc(p.explanation)+'</p></div><div class="tna-gp-section"><h5>কখন ব্যবহার করবে</h5><ul>'+p.usage.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div><div class="tna-gp-section"><h5>উদাহরণসহ বিশ্লেষণ</h5>'+p.examples.map(x=>'<div class="tna-gp-example"><b>'+esc(x[0])+'</b><span>'+esc(x[1])+'</span><p>'+esc(x[2])+'</p></div>').join('')+'</div><div class="tna-gp-section tna-gp-caution"><h5>⚠️ যে ভুলগুলো এড়িয়ে চলবে</h5><ul>'+p.caution.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div><div class="tna-gp-section"><h5>মিল আছে এমন Grammar থেকে পার্থক্য</h5><p>'+esc(p.compare)+'</p></div><div class="tna-gp-highlight-note">💡 মনে রাখো: '+esc(p.highlight)+'</div><button class="btn secondary tna-gp-done" onclick="tnaGrammarMark(\''+esc(p.id)+'\')">'+(progress[p.id]?'✓ পড়া শেষ':'পড়া শেষ চিহ্নিত করো')+'</button></article>').join('')+
      '<section class="tna-grammar-exam"><div class="tna-grammar-exam-head"><div><span class="tna-grammar-eyebrow">PRACTICE & EXAM</span><h4>Lesson '+num+' Grammar Quiz</h4><p>প্রশ্ন: '+detail.quiz.length+'টি · প্রতিটি উত্তরের সঙ্গে ব্যাখ্যা</p></div><button class="btn" onclick="tnaGrammarQuiz('+num+')">পরীক্ষা শুরু করো</button></div><div id="tnaGrammarQuiz'+num+'" class="tna-grammar-quiz-host"><p>পরীক্ষা শুরু করলে একবারে একটি প্রশ্ন দেখাবে এবং উত্তর দেওয়ার পর ব্যাখ্যা পাওয়া যাবে।</p></div></section>';
    }else{
      body='<div class="tna-grammar-roadmap"><h4>এই Lesson-এর Grammar Syllabus</h4><p>নিচের বিষয়গুলো Minna no Nihongo-এর প্রচলিত Lesson sequence অনুযায়ী সাজানো। পূর্ণ ব্যাখ্যা, উদাহরণ ও যাচাইকৃত প্রশ্ন ধাপে ধাপে যুক্ত হবে—অসম্পূর্ণ ব্যাখ্যাকে সম্পূর্ণ বলে দেখানো হচ্ছে না।</p><ol>'+((map?.points)||[]).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol></div>';
    }
    if(num===50){
      body+='<section class="tna-grammar-exam tna-n3-library"><div class="tna-grammar-exam-head"><div><span class="tna-grammar-eyebrow">JLPT N3 · GRAMMAR LIBRARY</span><h4>N3 Grammar Library</h4><p>'+esc(DATA.n3.note)+'</p></div></div>'+DATA.n3.groups.map((g,i)=>'<div class="tna-n3-group"><h5>'+(i+1)+'. '+esc(g.name)+'</h5><div class="tna-n3-patterns">'+g.patterns.map(p=>'<span>'+esc(p)+'</span>').join('')+'</div></div>').join('')+'</section>';
    }
    return '<section class="tna-grammar-unit"><button class="tna-grammar-toggle" onclick="tnaGrammarToggle(\'tnaGrammarBody'+index+'\')"><span><small>文法 · GRAMMAR UNIT</small><b>এই Lesson-এর Grammar শিখি</b><em>সূত্র · বাংলা ব্যাখ্যা · উদাহরণ · ভুল সংশোধন · Exam</em></span><strong>＋</strong></button><div id="tnaGrammarBody'+index+'" class="tna-grammar-body">'+(detail?'<div class="tna-grammar-hero"><span>'+level+' · LESSON '+num+'</span><h3>'+esc(detail.title)+'</h3><p>বইয়ের মতো ধাপে ধাপে Grammar শেখো, উদাহরণ বিশ্লেষণ করো এবং শেষে পরীক্ষা দাও।</p></div>':'')+body+'</div></section>';
  };
})();
