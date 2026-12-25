/* TUSHER NIHONGO ACADEMY — 5-sector Minna no Nihongo Grammar Center
 * Source curriculum supplied by the academy owner; lesson map is cross-linked to TNA_GRAMMAR.
 * Detailed lesson notes preserve the supplied Lesson 26–50 outline.
 */
(function () {
  "use strict";
  const detailed = {
    26:["V／い-adj／な-adj plain + んです; N + だ→な + んです (ব্যাখ্যা/প্রেক্ষাপট)","Vて-form いただけませんか (বিনীত অনুরোধ)","Vた-formら いいですか (পরামর্শ চাওয়া)","N は 好き／嫌い／上手／下手／あります (বিষয় হাইলাইট)"],
    27:["Potential verbs ও বাক্যে ব্যবহার","見えます／聞こえます (স্বতঃস্ফূর্ত দেখা/শোনা)","できます; しか (শুধু—নেতিবাচকের সঙ্গে); Nは (contrast)"],
    28:["Vます-stem ながら V2 (একসঙ্গে দুটি কাজ)","Vて-form います (অভ্যাস/পুনরাবৃত্তি)","Plain form し、plain form し、〜 (একাধিক কারণ/বৈশিষ্ট্য)","それで ও 〜とき + particle"],
    29:["Vて-form います (অবস্থা)","Vて-form しまいました／しまいます (সম্পূর্ণতা/আক্ষেপ)","N (place) に 行きます／来ます／帰ります","それ／その／そう; ありました; どこかで／どこかに"],
    30:["Vて-form あります (প্রস্তুত করে রাখা অবস্থা)","Vて-form おきます (আগে থেকে করে রাখা)","まだ + affirmative; とか; Particle + も"],
    31:["Volitional form ও ব্যবহার","V dictionary／ない-form つもりです (ইচ্ছা/সংকল্প)","V dictionary form／Nの 予定です (পরিকল্পনা)","まだ Vて-form いません; 帰ります → 帰り"],
    32:["Vた-form／ない-form ほうがいいです (উপদেশ)","Plain form でしょう (সম্ভাবনা/নিশ্চিতকরণ)","Plain form かもしれません (সম্ভাবনা)","Vます-form ましょう; Quantifier で; 何か心配なこと"],
    33:["Imperative ও prohibitive forms","〜と書いてあります／〜と読みます; XはYという意味です","S (Plain form) と言っていました (পরোক্ষ উক্তি)","S (Plain form) と伝えていただけませんか (বার্তা পৌঁছে দেওয়ার অনুরোধ)"],
    34:["V1た-form／Nの とおりに、V2 (যেভাবে বলা/করা হয়েছে)","V1た-form／Nの あとで、V2 (পরে)","V1て-form／ない-form ないで V2 (কাজের পদ্ধতি)"],
    35:["Conditional ば-form তৈরি ও ব্যবহার","V conditional form + いいですか (পরামর্শ চাওয়া)","Nなら、〜; 〜はありませんか"],
    36:["V dictionary／ない-form ように、V2 (লক্ষ্য/উদ্দেশ্য)","V dictionary form ようになります (অভ্যাস/অবস্থার পরিবর্তন)","V dictionary／ない-form ようにします (চেষ্টা/অভ্যাস গড়া)","Adverb রূপান্তর: 早い→早く; 上手な→上手に"],
    37:["Passive verbs ও বাক্য কাঠামো","N1はN2に passive V; N1はN2にN3を passive V","সরাসরি ও পরোক্ষ/ভোগান্তিমূলক Passive","Nから／Nで つくります; N1のN2; この／その／あの N"],
    38:["の as a nominaliser (ক্রিয়াকে Noun-সদৃশ করা)","V dictionary form のは／のが + adjective","V dictionary form のを忘れました","V plain form のを知っていますか; Plain form のはN2です"],
    39:["〜て (で)、〜 (কারণ/পরিণতি)","Plain form ので、〜 (স্বাভাবিক/নরম কারণ)","途中で (পথিমধ্যে/মাঝপথে)"],
    40:["Plain form か、〜 (প্রশ্নকে বাক্যের অংশ করা)","Plain form かどうか、〜 (কিনা তা)","Vて-form みます (চেষ্টা করে দেখা)","い-adj 〜さ; 〜でしょうか (বিনীত প্রশ্ন)"],
    41:["Giving／receiving expressions ও actions (いただきます／くださいます ইত্যাদি)","Vて-form くださいませんか (বিনীত অনুরোধ)","Nに V (প্রাপক/লক্ষ্য চিহ্নিত করা)"],
    42:["V dictionary form／Nの ために、〜 (উদ্দেশ্যে)","V dictionary form のに 〜 (ব্যবহার/কাজে লাগে)","Quantifier は／も; 〜によって (মাধ্যম/নির্ভরতা)"],
    43:["〜そうです (দেখে মনে হওয়া / appearance)","Vて-form 来ます (করে আসা/পরিবর্তন)","Vて-form くれませんか (অনুরোধ)"],
    44:["Vます-stem／い-adj／な-adj すぎます (অতিরিক্ত)","Vます-stem やすいです／にくいです (সহজ/কঠিন)","N1を 〜く／〜に／N2に します; Nにします (পরিবর্তন/পছন্দ নির্ধারণ)"],
    45:["V／ない／た／Adj／Nの 場合は、〜 (ক্ষেত্রে)","Plain form なのに、〜 (সত্ত্বেও/অথচ)"],
    46:["V dictionary／ている／た-form ところです (কাজের পর্যায়/ঠিক এখন)","Vた-form ばかりです (এইমাত্র ঘটেছে)","Plain form／Nの はずです (যুক্তিসঙ্গত প্রত্যাশা)"],
    47:["Plain form そうです (শুনেছি / hearsay)","Plain form ようです (মনে হয় / অনুমান)","声／音／におい／味がします (ইন্দ্রিয়লব্ধ অনুভূতি)"],
    48:["Causative verbs গঠন ও ব্যবহার (করানো/করতে দেওয়া)","Causative verb て-form いただけませんか (অনুমতিসহ বিনীত অনুরোধ)"],
    49:["敬語 (Keigo) — সম্মানসূচক ভাষা","尊敬語 (Sonkeigo) — অন্যের কাজ/অবস্থানকে সম্মান দেখানো","সম্মানসূচক verb ও sentence style; 〜まして／〜ますので ব্যবহারের প্রসঙ্গ"],
    50:["謙譲語 I & II (Kenjougo) — নিজের/নিজ দলের কাজ বিনয়ের সঙ্গে বলা","Humble verbs ও আনুষ্ঠানিক কথোপকথনে ব্যবহার"]
  };
  const sectors = [
    {id:1,title:"Foundation & Everyday Basics",bn:"মৌলিক ভিত্তি ও দৈনন্দিন কথাবার্তা",range:"Lesson 1–12",level:"N5",desc:"মৌলিক বাক্য, পরিচয়, সংখ্যা, সময়, স্থান, দৈনন্দিন কাজ, adjective, অবস্থান ও তুলনা।",groups:["Lesson 1–5: পরিচিতি, সংখ্যা, সময়, স্থান ও যাতায়াত (〜は、〜も、〜の、〜ます)","Lesson 6–8: প্রস্তাব ও আমন্ত্রণ (〜ませんか、〜ましょう), অ্যাডভার্ব (いつも、ときどき、とても), な-adjective ও い-adjective","Lesson 9–10: পছন্দ-অপছন্দ, দক্ষতা, পরিমাণ (たくさん、すこし) ও অবস্থানের Noun","Lesson 11–12: Counter/পরিমাণ (みんな、ぜんぶで), অতীতের তুলনা (いちばん、ずっと、はじめて)"],start:1,end:12},
    {id:2,title:"Core Verb Forms & Conditions",bn:"মূল Verb Form, কাজের ধারা ও শর্ত",range:"Lesson 13–25",level:"N5",desc:"ইচ্ছা, て-form, ない-form, Plain form, অভিজ্ঞতা, উদ্ধৃতি, দেওয়া-নেওয়া ও conditional pattern।",groups:["Lesson 13–14: ইচ্ছা ও উদ্দেশ্য (〜たいです、〜にいきます), সাহায্য ও অনুরোধ (〜ましょうか、〜てください、〜ています)","Lesson 15–16: অনুমতি ও নিষেধ (〜てもいいです、〜てはいけません), কাজের ধারাবাহিকতা (〜てから、〜て〜て)","Lesson 17–19: ない-form (〜ないでください、〜なければなりません、〜なくてもいいです), সামর্থ্য/শখ (〜ことができます、〜ことです、〜まえに), অভিজ্ঞতা (〜たことがあります、〜たり〜たり)","Lesson 20–25: Plain form, মতামত ও উদ্ধৃতি (〜とおもいます、〜といいます、〜でしょう), Noun modification, 〜とき, 〜と, দেওয়া-নেওয়া (〜てあげます／もらいます／くれます), শর্ত (〜たら、〜ても)"],start:13,end:25},
    {id:3,title:"Nuance, Ability & Reporting",bn:"অর্থের সূক্ষ্মতা, সামর্থ্য ও অন্যের কথা বলা",range:"Lesson 26–33",level:"N4",desc:"ব্যাখ্যা, সম্ভাবনা, perception, একসঙ্গে কাজ, অবস্থা, প্রস্তুতি, পরিকল্পনা, উপদেশ ও indirect speech।",start:26,end:33},
    {id:4,title:"Clauses, Purpose & Giving/Receiving",bn:"উপবাক্য, উদ্দেশ্য এবং দেওয়া-নেওয়া",range:"Lesson 34–42",level:"N4",desc:"Manner/sequence clause, conditional, পরিবর্তন, passive, nominalization, কারণ, embedded question ও purpose।",start:34,end:42},
    {id:5,title:"Modality, Causative & Keigo",bn:"অনুমান, করানো এবং সম্মানসূচক ভাষা",range:"Lesson 43–50",level:"N4",desc:"দেখে অনুমান, অতিরিক্ততা, পরিস্থিতি, সময়ের পর্যায়, hearsay, causative এবং Keigo।",start:43,end:50}
  ];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const allLessons = () => window.TNA_GRAMMAR?.lessonMap || [];
  function render() {
    const host = document.getElementById("grammarCenterContent");
    if (!host) return;
    const q = (document.getElementById("grammarCenterSearch")?.value || "").trim().toLocaleLowerCase();
    const map = allLessons();
    host.innerHTML = sectors.map(sec => {
      const lessons = map.filter(x => x.lesson >= sec.start && x.lesson <= sec.end);
      const sectorText = [sec.title,sec.bn,sec.desc,sec.groups?.join(" ")].join(" ").toLocaleLowerCase();
      const cards = lessons.map(item => {
        const extra = detailed[item.lesson] || [];
        const points = extra.length ? extra : item.points;
        const text = ("Lesson "+item.lesson+" "+points.join(" ")).toLocaleLowerCase();
        if (q && !sectorText.includes(q) && !text.includes(q)) return "";
        return '<article class="tna-gc-lesson"><div class="tna-gc-lesson-head"><span class="tna-gc-number">LESSON '+String(item.lesson).padStart(2,"0")+'</span><span class="tna-gc-level">'+esc(item.level)+'</span></div><h4>Lesson '+item.lesson+' Grammar Key Points</h4><ol>'+points.map(p=>'<li>'+esc(p)+'</li>').join("")+'</ol><button type="button" class="btn secondary tna-gc-open" onclick="switchView(\'lessons\');goToLesson('+(item.lesson-1)+')">এই Lesson-এর পূর্ণ Grammar Unit খোলো →</button></article>';
      }).join("");
      if (q && !sectorText.includes(q) && !cards) return "";
      return '<section class="tna-gc-sector"><div class="tna-gc-sector-top"><div><span class="tna-gc-kicker">SECTOR '+sec.id+' · '+esc(sec.range)+' · '+sec.level+'</span><h3>'+esc(sec.title)+'</h3><p class="tna-gc-bn">'+esc(sec.bn)+'</p><p>'+esc(sec.desc)+'</p></div><span class="tna-gc-count">'+lessons.length+' Lessons</span></div>'+(sec.groups?'<div class="tna-gc-groups">'+sec.groups.map(g=>'<p>'+esc(g)+'</p>').join("")+'</div>':'')+'<div class="tna-gc-grid">'+(cards || (q && sectorText.includes(q) ? lessons.map(item=>'<article class="tna-gc-lesson"><span class="tna-gc-number">LESSON '+String(item.lesson).padStart(2,"0")+'</span><h4>Lesson '+item.lesson+'</h4><ol>'+((detailed[item.lesson]||item.points).map(p=>'<li>'+esc(p)+'</li>').join(""))+'</ol><button type="button" class="btn secondary tna-gc-open" onclick="switchView(\'lessons\');goToLesson('+(item.lesson-1)+')">এই Lesson খোলো →</button></article>').join("") : cards))+'</div></section>';
    }).filter(Boolean).join("");
    if (!host.innerHTML) host.innerHTML = '<div class="empty">এই শব্দে কোনো Grammar Point পাওয়া যায়নি। অন্য শব্দ দিয়ে খুঁজে দেখো।</div>';
  }
  window.renderGrammarCenter = render;
  window.TNA_GRAMMAR_SECTORS = sectors;
  const style = document.createElement("style");
  style.textContent = `
  .tna-gc-hero{padding:25px;border-radius:20px;background:radial-gradient(circle at 90% 10%,#c9a96b55,transparent 30%),linear-gradient(125deg,#111d3d,#203d70);color:#fff;margin-bottom:18px}
  .tna-gc-hero small{letter-spacing:2px;color:#e7ce9e;font-weight:700}.tna-gc-hero h2{font-size:clamp(25px,3vw,34px);margin:7px 0}.tna-gc-hero p{line-height:1.8;color:#edf2ff;margin:0}
  .tna-gc-search{display:flex;gap:10px;margin:14px 0 20px}.tna-gc-search input{width:100%;min-height:48px;border:1px solid var(--line);border-radius:12px;padding:11px 14px;font:16px 'Hind Siliguri'}
  .tna-gc-sector{border:1px solid #e5e9f0;border-radius:18px;background:#fff;margin:18px 0;padding:18px;box-shadow:0 7px 24px #16254a0a}
  .tna-gc-sector-top{display:flex;justify-content:space-between;align-items:flex-start;gap:14px}.tna-gc-kicker{font:800 10px Arial,sans-serif;letter-spacing:1.3px;color:#96733b}.tna-gc-sector h3{font-size:23px;margin:6px 0;color:#20345e}.tna-gc-sector-top p{margin:4px 0;color:#59677e;line-height:1.7}.tna-gc-sector-top .tna-gc-bn{font-weight:700;color:#263b68}
  .tna-gc-count{white-space:nowrap;padding:7px 11px;border-radius:30px;background:#f7f0e2;color:#705526;font-size:12px;font-weight:700}
  .tna-gc-groups{margin:13px 0;padding:12px 14px;background:#fbf8f1;border:1px solid #f0e7d5;border-radius:12px}.tna-gc-groups p{margin:5px 0;color:#594b32;line-height:1.7;font-size:14px}
  .tna-gc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:14px}.tna-gc-lesson{border:1px solid #e8ecf3;border-radius:14px;padding:14px;min-width:0;background:linear-gradient(155deg,#fff,#fbfcff)}.tna-gc-lesson-head{display:flex;justify-content:space-between;align-items:center;gap:8px}.tna-gc-number{font:800 10px Arial,sans-serif;letter-spacing:1px;color:#8a6a32}.tna-gc-level{font-size:11px;border-radius:20px;padding:3px 8px;background:#edf2ff;color:#3150a0;font-weight:700}.tna-gc-lesson h4{margin:8px 0;color:#20345e;font-size:17px}.tna-gc-lesson ol{padding-left:20px;margin:8px 0 14px}.tna-gc-lesson li{line-height:1.7;margin:5px 0;color:#46536b;font-size:14px}.tna-gc-open{font-size:13px;padding:8px 11px}
  @media(max-width:650px){.tna-gc-grid{grid-template-columns:1fr}.tna-gc-sector{padding:13px}.tna-gc-sector-top{display:block}.tna-gc-count{display:inline-block;margin-top:8px}.tna-gc-hero{padding:18px}}
  body.dark-mode .tna-gc-sector,body.dark-mode .tna-gc-lesson{background:#1b2741;border-color:#344565;color:#e8edfa}body.dark-mode .tna-gc-sector h3,body.dark-mode .tna-gc-lesson h4{color:#e8edfa}body.dark-mode .tna-gc-sector-top p,body.dark-mode .tna-gc-lesson li{color:#c4cfe4}body.dark-mode .tna-gc-groups{background:#26334d;border-color:#3a4a67}body.dark-mode .tna-gc-groups p{color:#e0d2b4}
  `;
  document.head.appendChild(style);
})();