"use strict";
/* Mohit Teaching Institute — tuition app
   Student: updates (chutti/announcement), book jaise chapter notes + PDF,
   sirf admin ke lagaye test. Koi prebuilt test nahi hai.
   Admin (sirf Aman ka email): announcement, PDF upload, test banana. */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>\"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={
 get(k,d){try{const v=localStorage.getItem("mti2-"+k);return v?JSON.parse(v):d}catch(e){return d}},
 set(k,v){try{localStorage.setItem("mti2-"+k,JSON.stringify(v))}catch(e){}}
};
let lang=store.get("lang","hg");
function L(hi,en,hg){return lang==="hi"?hi:lang==="en"?en:(hg??en)}
const SYL=window.MTI_SYLLABUS||{classes:["PG","Class 10"],boards:["CBSE","UP Board"],chapters:{},books:{},session:"2026-27"};
const CLASSES=SYL.classes, BOARDS=SYL.boards;
function classNum(c){return c==="PG"?0:parseInt(String(c).replace(/\D/g,""),10)||10}
function classLabel(c){return c==="PG"?"PG (Play Group)":c}
function subjectsOf(cls){const n=classNum(cls);
 if(n===0)return["Hindi","English","Maths","Drawing","Rhymes"];
 if(n<=2)return["Hindi","English","Maths","EVS","Computer"];
 if(n<=5)return["Hindi","English","Maths","EVS","Computer","GK"];
 return["Hindi","English","Maths","Science","Social Science","Sanskrit","Computer"];}
const SUB_HI={Hindi:"हिंदी",English:"अंग्रेज़ी",Maths:"गणित",Science:"विज्ञान","Social Science":"सामाजिक विज्ञान",Sanskrit:"संस्कृत",Drawing:"चित्रकला",Rhymes:"कविताएँ",EVS:"पर्यावरण अध्ययन",Computer:"कंप्यूटर",GK:"सामान्य ज्ञान"};
function subName(s){return lang==="hi"?(SUB_HI[s]||s):s}
function chaptersFor(cls,sub,board){
 const raw=(((SYL.chapters||{})[board]||{})[cls]||{})[sub]||[];
 return raw.map(e=>{const p=String(e).split("|");return{en:p[0].trim(),hi:(p[1]||p[0]).trim()}});
}
function bookFor(cls,sub,board){return(((SYL.books||{})[board]||{})[cls]||{})[sub]||""}
function chapterTitle(ch){return lang==="hi"?ch.hi:ch.en}
function chapterLabel(n){return L(`अध्याय ${n}`,`Chapter ${n}`,`Chapter ${n}`)}

let profile=store.get("profile",null);
let admission=store.get("admission",null);
let admissionEdit=false;
let curPage=profile?"dashboard":(admission&&admission.status==="approved"?"login":"admission");
let loginBoard=profile?profile.board:"CBSE";
let notesSubject=null, notesChapter=null;
let announcements=store.get("announcementsCache",[]);
let notesFiles=store.get("notesCache",[]);
let adminTests=store.get("testsCache",[]);
let attempts=store.get("attempts",[]);
let exam=null, examTimer=null;
let adminTab="overview", adminQCount=1;
let admissionRequests=[];

function userAttempts(){return profile?attempts.filter(a=>a.name===profile.name&&a.cls===profile.cls&&a.board===profile.board):[]}
function myAnnouncements(){if(!profile)return[];
 return announcements.filter(a=>a.published!==false&&(!a.class_name||a.class_name===profile.cls)&&(!a.board||a.board===profile.board));}
function myNotes(){if(!profile)return[];
 return notesFiles.filter(n=>n.class_name===profile.cls&&n.board===profile.board);}
function myTests(){if(!profile)return[];
 return adminTests.filter(t=>t.class_name===profile.cls&&t.board===profile.board&&["available","upcoming"].includes(t.status));}
function noteForChapter(subject,chapterEn){return myNotes().find(n=>n.subject===subject&&String(n.chapter||"").toLowerCase()===String(chapterEn).toLowerCase())}

async function refreshBackend(){
 const B=window.MTI_BACKEND;
 if(!B||!B.enabled)return;
 try{
  const [ann,notes,tests]=await Promise.all([B.announcements(),B.notesList(),B.testsList()]);
  announcements=ann||[];notesFiles=notes||[];adminTests=tests||[];
  store.set("announcementsCache",announcements);store.set("notesCache",notesFiles);store.set("testsCache",adminTests);
 }catch(e){}
 if(["dashboard","notes","tests"].includes(curPage))render();
}

/* Summary notes — apne shabdon mein, book ki copy nahi. Diagram bhi apna banaya SVG. */
function diagramSVG(subject){
 const c='viewBox="0 0 320 180" role="img" aria-label="diagram"';
 if(subject==="Maths")return`<svg ${c}><rect width="320" height="180" rx="16" fill="#e8f0ff"/><path d="M55 150 H285 M55 150 V30" stroke="#0b1e3a" stroke-width="4" stroke-linecap="round"/><path d="M70 135 C130 130 165 95 205 70 C235 52 260 45 278 42" fill="none" stroke="#0d4fd1" stroke-width="5" stroke-linecap="round"/><circle cx="130" cy="118" r="7" fill="#ff6b57"/><circle cx="205" cy="70" r="7" fill="#7fbf2a"/><text x="238" y="168" font-size="15" font-weight="700" fill="#0b1e3a">x</text><text x="38" y="40" font-size="15" font-weight="700" fill="#0b1e3a">y</text><text x="120" y="55" font-size="15" font-weight="700" fill="#0d4fd1">Graph</text></svg>`;
 if(subject==="Science"||subject==="EVS")return`<svg ${c}><rect width="320" height="180" rx="16" fill="#eef7d2"/><circle cx="70" cy="45" r="24" fill="#f2c94c"/><path d="M160 155 V85" stroke="#4d6b00" stroke-width="7"/><path d="M160 105 C120 105 105 80 108 58 C138 60 158 78 160 105Z" fill="#7fbf2a"/><path d="M160 95 C200 95 215 70 212 48 C182 50 162 68 160 95Z" fill="#a8d94e"/><path d="M95 158 H230" stroke="#8a5b00" stroke-width="7" stroke-linecap="round"/><text x="105" y="176" font-size="14" font-weight="700" fill="#0b1e3a">Sunlight + Water + Air</text></svg>`;
 if(subject==="Social Science")return`<svg ${c}><rect width="320" height="180" rx="16" fill="#e4eaf6"/><path d="M55 35 L125 22 L195 42 L268 28 V145 L195 158 L125 138 L55 150Z" fill="#fff" stroke="#0b1e3a" stroke-width="4"/><path d="M125 22 V138 M195 42 V158" stroke="#bcd4ff" stroke-width="4"/><circle cx="160" cy="88" r="13" fill="#ff6b57"/><path d="M160 101 L148 126 H172Z" fill="#ff6b57"/><text x="128" y="174" font-size="14" font-weight="700" fill="#0b1e3a">Map / Place</text></svg>`;
 if(subject==="Computer")return`<svg ${c}><rect width="320" height="180" rx="16" fill="#e8f0ff"/><rect x="72" y="32" width="176" height="104" rx="12" fill="#0b1e3a"/><rect x="86" y="46" width="148" height="76" rx="8" fill="#fff"/><path d="M102 68 h70 M102 88 h105 M102 108 h48" stroke="#1769ff" stroke-width="7" stroke-linecap="round"/><path d="M130 156 h60 M160 136 v20" stroke="#0b1e3a" stroke-width="7" stroke-linecap="round"/></svg>`;
 if(["Hindi","English","Sanskrit","Rhymes"].includes(subject))
  return`<svg ${c}><rect width="320" height="180" rx="16" fill="#fff3d6"/><path d="M160 42 C130 25 92 24 58 36 V142 C92 130 130 131 160 148 C190 131 228 130 262 142 V36 C228 24 190 25 160 42Z" fill="#fff" stroke="#8a5b00" stroke-width="4"/><path d="M160 42 V148" stroke="#e8c66a" stroke-width="4"/><path d="M78 62 h58 M78 84 h58 M78 106 h42 M184 62 h58 M184 84 h58 M184 106 h42" stroke="#c9a44a" stroke-width="6" stroke-linecap="round"/></svg>`;
 return`<svg ${c}><rect width="320" height="180" rx="16" fill="#ffe9e5"/><circle cx="110" cy="78" r="42" fill="#ff6b57"/><rect x="178" y="38" width="82" height="82" rx="14" fill="#1769ff"/><path d="M82 152 L150 104 L218 152Z" fill="#b7e33d"/></svg>`;
}
function detailedNotes(cls,subject,ch){
 const title=ch.en,hi=ch.hi,text=(title+" "+hi).toLowerCase();
 const topics=(window.MTI_NOTE_TOPICS||[]).filter(t=>!t.s||t.s.includes(subject));
 const scored=[];
 for(const t of topics){
  try{const m=text.match(new RegExp(t.k,"i"));if(m)scored.push({t,len:(t.k||"").length})}catch(e){}
 }
 scored.sort((a,b)=>b.len-a.len);
 const picked=scored.slice(0,2).map(x=>x.t);
 const n=classNum(cls);
 const junior=n<=5;
 if(picked.length){
  const about=picked.map(t=>t.about).filter(Boolean).join(" ");
  const defs=picked.flatMap(t=>t.defs||[]);
  const points=picked.flatMap(t=>t.points||[]);
  const formulas=picked.flatMap(t=>t.formulas||[]);
  const examples=picked.flatMap(t=>t.examples||[]);
  const mistakes=picked.flatMap(t=>t.mistakes||[]);
  return{about,defs,points,formulas,examples,mistakes,matched:true,
   revision:revisionFor(subject,title,junior),
   practice:practiceFor(subject,title,defs)};
 }
 /* Fallback: chapter ke naam ke saath poora study-notes dhacha, apne shabdon mein */
 const fb=fallbackNotes(cls,subject,ch,junior);
 fb.matched=false;
 return fb;
}
function revisionFor(subject,title,junior){
 if(lang==="en"){
  if(junior)return["Read the chapter aloud once more","Write the difficult words in your copy and learn them","Tell the chapter's main points to your parents or a friend","Understand it by drawing a picture or an example"];
  const base=[`Write the main points of "${title}" in your copy without looking`,
   "Say the definitions in your own words",
   "Solve the examples yourself again, then match the answers",
   "Read the common-mistakes list so you do not repeat those mistakes"];
  if(subject==="Maths")base.push("Write all formulas on one page and revise for 5 minutes daily");
  if(subject==="Science")base.push("Draw the diagram once yourself with labels");
  if(["Hindi","English","Sanskrit"].includes(subject))base.push("Write the summary in 5-6 lines in your own words");
  if(subject==="Social Science")base.push("Learn important names, places and years separately");
  return base;
 }
 if(lang==="hi"){
  if(junior)return["अध्याय को एक बार फिर ज़ोर से पढ़ो","मुश्किल शब्द copy में लिखकर याद करो","मम्मी-पापा या दोस्त को अध्याय की बातें सुनाओ","Drawing या उदाहरण बनाकर समझो"];
  const base=[`"${title}" के मुख्य बिंदु बिना देखे copy में लिखो`,
   "परिभाषाएँ अपने शब्दों में बोलकर देखो",
   "उदाहरण दोबारा खुद हल करके देखो, जवाब बाद में मिलाओ",
   "गलतियों वाली सूची पढ़कर वही गलती दोबारा न करो"];
  if(subject==="Maths")base.push("सूत्र एक पेज पर लिखकर रोज़ 5 मिनट दोहराओ");
  if(subject==="Science")base.push("Diagram नाम के साथ एक बार खुद बनाओ");
  if(["Hindi","English","Sanskrit"].includes(subject))base.push("पाठ का सार 5-6 पंक्तियों में अपने शब्दों में लिखो");
  if(subject==="Social Science")base.push("महत्त्वपूर्ण नाम, जगह और साल अलग से याद करो");
  return base;
 }
 if(junior)return["Chapter ko ek baar phir zor se padho","Mushkil shabd copy mein likhkar yaad karo","Mummy-papa ya dost ko chapter ki baatein sunao","Drawing ya example banakar samjho"];
 const base=[`"${title}" ke main points bina dekhe copy mein likho`,
  "Definitions apne shabdon mein bolkar dekho",
  "Examples dobara khud hal karke dekho, jawab baad mein milao",
  "Galtiyon wali list padhkar wahi galti dobara na karo"];
 if(subject==="Maths")base.push("Formula ek page par likhkar roz 5 minute dohrao");
 if(subject==="Science")base.push("Diagram label ke saath ek baar khud banao");
 if(["Hindi","English","Sanskrit"].includes(subject))base.push("Path ka saar 5-6 line mein apne shabdon mein likho");
 if(subject==="Social Science")base.push("Important naam, jagah aur saal alag se yaad karo");
 return base;
}
function practiceFor(subject,title,defs){
 if(lang==="en"){
  const qs=[`Write the main idea of "${title}" in your own words.`];
  (defs||[]).slice(0,3).forEach(d=>qs.push(`What is "${d[0]}"? Explain with an example.`));
  if(subject==="Maths")qs.push("Write this chapter's formulas and make one question yourself and solve it.");
  else if(subject==="Science")qs.push("Draw this chapter's diagram and label its parts.");
  else if(["Hindi","English","Sanskrit"].includes(subject))qs.push("Write the summary and the lesson of the chapter in your own words.");
  else qs.push("Make 3 exam questions from this chapter yourself and write their answers.");
  return qs;
 }
 if(lang==="hi"){
  const qs=[`"${title}" अध्याय की सबसे मुख्य बात अपने शब्दों में लिखो।`];
  (defs||[]).slice(0,3).forEach(d=>qs.push(`"${d[0]}" किसे कहते हैं? उदाहरण के साथ समझाओ।`));
  if(subject==="Maths")qs.push("इस अध्याय के सूत्र लिखो और एक सवाल खुद बनाकर हल करो।");
  else if(subject==="Science")qs.push("इस अध्याय का diagram बनाकर उसके हिस्सों के नाम लिखो।");
  else if(["Hindi","English","Sanskrit"].includes(subject))qs.push("पाठ का सार और उससे मिली सीख अपने शब्दों में लिखो।");
  else qs.push("इस अध्याय से परीक्षा में आने वाले 3 सवाल खुद बनाओ और जवाब लिखो।");
  return qs;
 }
 const qs=[`"${title}" chapter ki sabse main baat apne shabdon mein likho.`];
 (defs||[]).slice(0,3).forEach(d=>qs.push(`"${d[0]}" kise kehte hain? Example ke saath samjhao.`));
 if(subject==="Maths")qs.push("Is chapter ke formula likho aur ek sawal khud banakar hal karo.");
 else if(subject==="Science")qs.push("Is chapter ka diagram banakar uske hisso ke naam likho.");
 else if(["Hindi","English","Sanskrit"].includes(subject))qs.push("Path ka saar aur usse mili seekh apne shabdon mein likho.");
 else qs.push("Is chapter se exam mein aane wale 3 sawal khud banao aur jawab likho.");
 return qs;
}
function fallbackNotes(cls,subject,ch,junior){
 const title=ch.en,hi=ch.hi;
 const name=lang==="hi"?hi:title;
 const bySub={
  Maths:{about:`Is chapter ka topic hai "${name}". Maths mein koi bhi chapter teen hisso mein samajh aata hai — pehle matlab (definition), phir niyam/formula, phir practice. Ye notes usi order mein hain.`,
   defs:[["Given","Sawal mein jo jaankari di gayi hai"],["Formula","Woh niyam jisse jawab nikalta hai"],["Check","Jawab ko ulta karke jaanchna ki sahi hai ya nahi"]],
   points:["Pehle chapter ke saare naye shabd aur unka matlab samjho, bina matlab samjhe sawal mat karo.","Har niyam ko ek asaan example se samjho, phir mushkil sawal par jao.","Sawal padhkar pehle given values alag line mein likho.","Kaun sa formula lagega, ye sawal ke shabdon se pehchano.","Calculation step-by-step karo, ek step mein do kaam mat karo.","Unit (cm, m, kg, rupaye) jawab ke saath zaroor likho.","Aakhir mein jawab ka andaza lagao — kya itna bada/chhota jawab ho sakta hai?"],
   examples:[["Tareeka","Sawal → Given likho → Formula chuno → Values rakho → Hal karo → Check karo. Har sawal isi order mein karo."]],
   mistakes:["Formula yaad kiye bina seedha number rakh dena","Beech ke step chhod dena, phir galti pakad mein nahi aati","Unit likhna bhool jana"]},
  Science:{about:`Is chapter ka topic hai "${name}". Science mein har topic par chaar sawal poochho — kya hota hai, kyun hota hai, kaise hota hai, aur hamari zindagi mein kahan kaam aata hai.`,
   defs:[["Observation","Dhyaan se dekhna aur jo dikha woh likhna"],["Process","Ek ke baad ek hone wale steps"],["Diagram","Tasveer banakar hisso ke naam likhna"]],
   points:["Chapter ko pehle poora padho, mushkil shabd underline karo.","Har mushkil shabd ki definition apne shabdon mein likho.","Jo process hai, uske steps sahi order mein yaad karo.","Diagram banao aur har hisse ka naam saaf likho — exam mein diagram ke alag number milte hain.","Chapter ki baat ko roz ki zindagi ke example se jodo.","'Kyun' wale sawalon ke jawab khaas taur par taiyaar karo."],
   examples:[["Tareeka","Kya → Kyun → Kaise → Example. Har topic ko in chaar hisso mein baantkar padho, yaad pakka hoga."]],
   mistakes:["Sirf ratta marna, matlab na samajhna","Diagram mein label na likhna","Definition mein important shabd chhod dena"]},
  "Social Science":{about:`Is chapter ka topic hai "${name}". Social Science mein har baat ko jagah, samay aur kaaran se jodkar yaad karo — kahan hua, kab hua, kyun hua, aur uska asar kya pada.`,
   defs:[["Kaaran","Koi baat kyun hui"],["Asar/Parinaam","Us baat ke baad kya badla"],["Srot","Jaankari kahan se mili — book, map, purani cheez"]],
   points:["Pehle chapter ki main baat ek line mein likho.","Important naam, jagah aur saal alag list mein yaad karo.","Kaaran aur asar ko jodkar samjho, alag-alag ratta mat maro.","Map wala hissa hai to jagah map par dhoondhkar practice karo.","Answer points mein likho, har point nayi line se shuru karo.","Aaj ke samay se jodo — ye baat aaj kahan dikhti hai?"],
   examples:[["Tareeka","Kahan + Kab + Kyun + Asar — har bade topic ke ye chaar jawab taiyaar karo."]],
   mistakes:["Saal aur naam aapas mein mila dena","Answer ek bade paragraph mein likhna, points na banana","Map practice na karna"]},
  Hindi:{about:`Is path ka naam hai "${hi}". Path ko samajhne ka sahi tareeka hai — pehle poora padho, phir mushkil shabd, phir saar, aur aakhir mein path se mili seekh.`,
   defs:[["Saar","Poore path ki main baat chhote mein"],["Kathin shabd","Jin shabdon ka arth na aata ho"],["Seekh","Path se hamein kya samajh aaya"]],
   points:["Path ko pehle bina ruke poora padho, kahani/vaishay samjho.","Dusri baar padhte hue mushkil shabd underline karke arth likho.","Kahani hai to ghatnayein order mein likho — pehle kya, phir kya, aakhir mein kya.","Kavita hai to har band (stanza) ki main baat ek line mein likho.","Lekhak/kavi kya kehna chahta hai, ye apne shabdon mein likho.","Path se mili seekh ek-do line mein zaroor taiyaar karo, exam mein poochhi jaati hai."],
   examples:[["Tareeka","Padho → Shabd-arth → Saar → Seekh. Har path isi order mein taiyaar karo."]],
   mistakes:["Path padhe bina sirf prashn-uttar ratna","Saar mein poori kahani dobara likh dena","Mushkil shabdon ke arth na likhna"]},
  English:{about:`This chapter is "${title}". Read it in four steps — full reading, difficult words, summary, and the message of the chapter.`,
   defs:[["Summary","The main story/idea in short, in your own words"],["Difficult words","Words whose meaning you do not know"],["Theme","The main idea or message of the chapter"]],
   points:["Read the full chapter once without stopping, just to understand the story/idea.","Read again and underline difficult words; write their meanings in your copy.","Note the main characters and what each one does.","Write the summary in 5-6 lines in your own words — do not copy lines from the book.","Write the theme/message in one or two lines.","Learn answers in points so you can write them quickly in the exam."],
   examples:[["Method","Read → Word meanings → Summary → Theme. Prepare every chapter in this order."]],
   mistakes:["Memorising answers without reading the chapter","Copying book lines in the summary","Not writing word meanings"]},
  Sanskrit:{about:`Is path ka naam hai "${hi}". Sanskrit mein pehle sahi uchchaaran, phir shabd-arth, phir anuvaad — isi order mein path pakka hota hai.`,
   defs:[["Shabd-arth","Sanskrit shabd ka Hindi arth"],["Anuvaad","Sanskrit vaakya ko Hindi mein kehna"],["Uchchaaran","Shabd ko sahi awaaz mein bolna"]],
   points:["Path ko zor se, sahi uchchaaran ke saath padho.","Har mushkil shabd ka Hindi arth copy mein likho.","Vaakya ka anuvaad apne shabdon mein karo.","Shabd-roop aur dhatu-roop alag se dohrao.","Shlok hai to uska bhaav (matlab) apne shabdon mein likho."],
   examples:[["Tareeka","Uchchaaran → Shabd-arth → Anuvaad → Bhaav."]],
   mistakes:["Arth samjhe bina ratta marna","Uchchaaran par dhyaan na dena","Vibhakti ke chinh bhool jana"]},
  Computer:{about:`Is chapter ka topic hai "${name}". Computer mein pehle concept samjho, phir steps yaad karo, phir khud karke dekho — bina practice ke yaad nahi rehta.`,
   defs:[["Hardware","Computer ke woh hisse jinhe chhoo sakte hain"],["Software","Program jinse computer kaam karta hai"],["Shortcut","Keyboard se jaldi kaam karne ka tareeka"]],
   points:["Pehle samjho ye cheez hai kya aur kaam kya aati hai.","Steps ko sahi order mein likhkar yaad karo.","Important terms aur shortcut keys alag se likho.","Ghar/school ke computer par khud try karo.","Internet par apni jaankari (naam, photo, password) kisi ko mat do."],
   examples:[["Tareeka","Samjho → Steps likho → Khud karo → Dobara bina dekhe karo."]],
   mistakes:["Steps ka order bhool jana","Bina save kiye file band kar dena","Password sabko bata dena"]},
  EVS:{about:`Is chapter ka topic hai "${name}". EVS hamare aas-paas ki duniya hai — ghar, school, ped-paudhe, jaanwar, paani aur hawa. Apni zindagi se jodkar padho.`,
   defs:[["Paryavaran","Hamare aas-paas ki sab cheezein"],["Aadat","Roz kiya jaane wala kaam"]],
   points:["Chapter ki baat ko apne ghar aur school mein dhoondho.","Drawing banakar hisso ke naam likho.","Ped, jaanwar aur paani ki raksha kyun zaroori hai, ye samjho.","Safai aur achhi aadatein roz apnao.","Jo dekha, woh apne shabdon mein bolo aur likho."],
   examples:[["Tareeka","Dekho → Samjho → Drawing banao → Apne shabdon mein likho."]],
   mistakes:["Sirf book ratna, aas-paas na dekhna","Drawing mein naam na likhna"]}
 };
 const d=bySub[subject]||{about:`Is chapter ka topic hai "${name}". Pehle poora padho, main baatein likho, phir revision karo.`,
  defs:[["Main baat","Chapter ki sabse zaroori baat"]],
  points:["Chapter poora dhyaan se padho.","Main points copy mein likho.","Mushkil shabdon ke matlab likho.","Apne shabdon mein saar likho."],
  examples:[["Tareeka","Padho → Points likho → Saar likho → Revision karo."]],
  mistakes:["Bina padhe ratta marna"]};
 return{about:d.about,defs:d.defs,points:d.points,formulas:d.formulas||[],examples:d.examples,mistakes:d.mistakes,
  revision:revisionFor(subject,title,junior),practice:practiceFor(subject,title,d.defs)};
}
const NAV=[
 ["dashboard","Dashboard","डैशबोर्ड",'<path d="M4 11 12 4l8 7v9h-6v-6h-4v6H4z"/>'],
 ["notes","Notes","नोट्स",'<path d="M6 3h9l5 5v13H6z"/><path d="M15 3v5h5M9 13h7M9 17h7"/>'],
 ["tests","Test","टेस्ट",'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>'],
 ["results","Result","रिज़ल्ट",'<path d="M5 20V10M12 20V4M19 20v-8"/>'],
 ["profile","Profile","प्रोफ़ाइल",'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 5-6 8-6s6.5 2 8 6"/>']
];
function renderNav(){
 const nav=$("#bottomNav");
 nav.style.display=(!profile||["login","admission","admin","exam","reader"].includes(curPage))?"none":"";
 nav.innerHTML=NAV.map(([id,en,hi,icon])=>`<button class="${curPage===id?"on":""}" onclick="showPage('${id}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icon}</svg><span>${L(hi,en,en)}</span></button>`).join("");
 $("#avatarInitial").textContent=profile?profile.name.trim().charAt(0).toUpperCase():"A";
 $$(".lang button").forEach(b=>b.classList.toggle("on",b.dataset.lang===lang));
 const bs=$("#brandSub");if(bs)bs.textContent=L("PG (Play Group) से Class 10 · CBSE / UP Board","PG (Play Group) to Class 10 · CBSE / UP Board","PG (Play Group) se Class 10 · CBSE / UP Board");
 document.documentElement.lang=lang==="hi"?"hi":"en";
}
function showPage(id){
 if(id!=="exam")stopExam();
 curPage=id;render();window.scrollTo({top:0});
 if(["dashboard","notes","tests"].includes(id))refreshBackend();
}
function render(){
 $$(".page").forEach(p=>p.classList.remove("on"));
 const el=$("#page-"+curPage);if(el)el.classList.add("on");
 document.body.classList.toggle("admin-mode",curPage==="admin");
 renderNav();
 ({admission:renderAdmission,login:renderLogin,dashboard:renderDashboard,notes:renderNotes,reader:renderReader,tests:renderTests,exam:renderExam,results:renderResults,profile:renderProfile,admin:renderAdmin}[curPage]||renderDashboard)();
 observeReveals();
}
function pageHead(t,sub){return`<div class="page-head"><h1>${t}</h1><p class="sub">${sub}</p></div>`}
function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("show");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("show"),2800)}
function fmtDate(d){if(!d)return"";const x=new Date(d);return isNaN(x)?String(d):x.toLocaleDateString(lang==="hi"?"hi-IN":"en-IN",{day:"numeric",month:"short",year:"numeric"})}


/* ---- Admission: form -> admin approve -> app khulega ---- */
function newToken(){
 const a=new Uint8Array(24);
 if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(a);
 else for(let i=0;i<a.length;i++)a[i]=Math.floor(Math.random()*256);
 return[...a].map(x=>x.toString(16).padStart(2,"0")).join("");
}
async function refreshAdmission(){
 if(!admission||!admission.token)return;
 const B=window.MTI_BACKEND;
 if(!B||!B.enabled||!B.admissionStatus)return;
 try{
  const row=await B.admissionStatus(admission.token);
  if(row){
   admission={...admission,status:row.status,name:row.student_name,cls:row.class_name,board:row.board,note:row.admin_note||""};
   store.set("admission",admission);
   if(row.status==="approved"&&!profile){
    profile={name:row.student_name,cls:row.class_name,board:row.board};
    store.set("profile",profile);curPage="dashboard";render();refreshBackend();return;
   }
  }
 }catch(e){}
 if(curPage==="admission")renderAdmission();
}
function renderAdmission(){
 const el=$("#page-admission");
 const status=admission&&!admissionEdit?admission.status:null;
 if(status==="pending"){
  el.innerHTML=`<div class="login-wrap"><div class="login-card">
   <img class="login-logo-wide" src="logo.png" alt="Mohit Teaching Institute">
   <div class="adm-status pending"><span class="adm-dot"></span>
   <h2>${L("Admission request bhej di hai","Admission request sent","Admission request bhej di hai")}</h2>
   <p>${L("सर approve करेंगे, तब app खुलेगा। थोड़ी देर बाद फिर check करो।","Sir will approve it, then the app will open. Check again after some time.","Sir approve karenge, tab app khulega. Thodi der baad phir check karo.")}</p>
   <p class="muted"><strong>${esc(admission.name||"")}</strong> · ${esc(classLabel(admission.cls||""))} · ${esc(admission.board||"")}</p></div>
   <button class="btn primary wide" onclick="refreshAdmission()">${L("Status check करो","Check status","Status check karo")}</button>
   <button class="login-admin-link" onclick="showPage('admin')">Admin login</button>
  </div></div>`;
  return;
 }
 if(status==="rejected"){
  el.innerHTML=`<div class="login-wrap"><div class="login-card">
   <img class="login-logo-wide" src="logo.png" alt="Mohit Teaching Institute">
   <div class="adm-status rejected"><span class="adm-dot"></span>
   <h2>${L("Admission approve नहीं हुआ","Admission not approved","Admission approve nahi hua")}</h2>
   <p>${L("सर से tuition पर मिलकर बात करो, या सही जानकारी के साथ फिर form भरो।","Please meet sir at the tuition, or fill the form again with correct details.","Sir se tuition par milkar baat karo, ya sahi jaankari ke saath phir form bharo.")}</p>
   ${admission.note?`<p class="muted">${esc(admission.note)}</p>`:""}</div>
   <button class="btn primary wide" onclick="admissionEdit=true;renderAdmission()">${L("फिर form भरो","Fill the form again","Phir form bharo")}</button>
   <button class="login-admin-link" onclick="showPage('admin')">Admin login</button>
  </div></div>`;
  return;
 }
 if(status==="approved"){
  el.innerHTML=`<div class="login-wrap"><div class="login-card">
   <img class="login-logo-wide" src="logo.png" alt="Mohit Teaching Institute">
   <div class="adm-status approved"><span class="adm-dot"></span>
   <h2>${L("Admission approve हो गया","Admission approved","Admission approve ho gaya")}</h2>
   <p>${L("बधाई हो! अब app शुरू करो।","Congratulations! Start the app now.","Badhaai ho! Ab app shuru karo.")}</p></div>
   <button class="btn primary wide" onclick="admissionStart()">${L("शुरू करो","Start","Shuru karo")}</button>
  </div></div>`;
  return;
 }
 const a=admission||{};
 el.innerHTML=`<div class="login-wrap"><div class="login-card">
  <img class="login-logo-wide" src="logo.png" alt="Mohit Teaching Institute — Learn, Practice, Excel">
  <h2>${L("Admission form","Admission form","Admission form")}</h2>
  <p>${L("पहले form भरो। सर approve करेंगे, तब app खुलेगा।","Fill this form first. Sir will approve it, then the app will open.","Pehle form bharo. Sir approve karenge, tab app khulega.")}</p>
  <form class="form" id="admForm">
   <label>${L("बच्चे का नाम","Student name","Bachhe ka naam")}<input id="admName" required maxlength="60" placeholder="${L("जैसे राहुल कुमार","For example Rahul Kumar","Jaise Rahul Kumar")}" value="${esc(a.name||"")}"></label>
   <div class="grid2">
    <label>${L("क्लास","Class","Class")}<select id="admClass">${CLASSES.map(c=>`<option ${a.cls===c?"selected":""}>${c}</option>`).join("")}</select></label>
    <label>Board<select id="admBoard">${BOARDS.map(b=>`<option ${a.board===b?"selected":""}>${b}</option>`).join("")}</select></label>
   </div>
   <small class="muted">${L("PG मतलब Play Group — छोटे बच्चों की क्लास, Nursery से पहले।","PG means Play Group — the class for small children, before Nursery.","PG matlab Play Group — chhote bachcho ki class, Nursery se pehle.")}</small>
   <label>${L("माता-पिता / अभिभावक का नाम","Parent / guardian name","Mata-pita / abhibhavak ka naam")}<input id="admGuardian" maxlength="60" value="${esc(a.guardian||"")}"></label>
   <label>${L("Mobile number","Mobile number","Mobile number")}<input id="admMobile" type="tel" inputmode="tel" maxlength="15" placeholder="98XXXXXXXX" value="${esc(a.mobile||"")}"></label>
   <label>${L("School का नाम","School name","School ka naam")}<input id="admSchool" maxlength="120" value="${esc(a.school||"")}"></label>
   <label>${L("पता","Address","Pata")}<textarea id="admAddress" rows="2" maxlength="200">${esc(a.address||"")}</textarea></label>
   <p class="admin-error" id="admErr"></p>
   <button class="btn primary wide" type="submit" id="admSubmit">${L("Admission request भेजो","Send admission request","Admission request bhejo")}</button>
  </form>
  <button class="login-admin-link" onclick="showPage('admin')">Admin login</button>
 </div></div>`;
 $("#admForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const form={student_name:$("#admName").value.trim(),class_name:$("#admClass").value,board:$("#admBoard").value,
   guardian_name:$("#admGuardian").value.trim(),mobile:$("#admMobile").value.trim(),
   school_name:$("#admSchool").value.trim(),address:$("#admAddress").value.trim()};
  if(form.mobile&&!/^[0-9+ -]{10,15}$/.test(form.mobile)){
   $("#admErr").textContent=L("Mobile number सही लिखो (10 अंक)।","Write a correct mobile number (10 digits).","Mobile number sahi likho (10 ank).");return}
  const token=(admission&&admission.token)||newToken();
  const btn=$("#admSubmit");btn.disabled=true;
  btn.textContent=L("भेज रहे हैं…","Sending…","Bhej rahe hain…");
  try{
   const B=window.MTI_BACKEND;
   if(!B||!B.enabled||!B.submitAdmission)throw new Error("backend-off");
   await B.submitAdmission(token,form);
   admission={token,status:"pending",name:form.student_name,cls:form.class_name,board:form.board,
    guardian:form.guardian_name,mobile:form.mobile,school:form.school_name,address:form.address};
   admissionEdit=false;store.set("admission",admission);renderAdmission();
  }catch(ex){
   btn.disabled=false;btn.textContent=L("Admission request भेजो","Send admission request","Admission request bhejo");
   $("#admErr").textContent=L("Request नहीं जा पाई। Internet check करके फिर कोशिश करो, या सर को बताओ।","The request could not be sent. Check your internet and try again, or tell sir.","Request nahi ja payi. Internet check karke phir koshish karo, ya sir ko batao.");
  }
 });
}
function admissionStart(){
 if(!admission)return;
 profile={name:admission.name,cls:admission.cls,board:admission.board};
 store.set("profile",profile);curPage="dashboard";render();refreshBackend();
}

function setLoginBoard(b){loginBoard=b;renderLogin()}
function renderLogin(){
 $("#page-login").innerHTML=`<div class="login-wrap"><div class="login-card">
  <img class="login-logo-wide" src="logo.png" alt="Mohit Teaching Institute — Learn, Practice, Excel">
  <p>${L("अपना नाम, बोर्ड और क्लास चुनकर शुरू करो।","Choose your name, board and class to start.","Apna naam, board aur class chuno, phir shuru karo.")}</p>
  <form class="form" id="loginForm">
   <label>${L("बच्चे का नाम","Student name","Bachhe ka naam")}<input id="loginName" required maxlength="60" placeholder="${L("जैसे राहुल कुमार","For example Rahul Kumar","Jaise Rahul Kumar")}" value="${profile?esc(profile.name):""}"></label>
   <label>Board</label>
   <div class="chips">${BOARDS.map(b=>`<button type="button" class="${loginBoard===b?"on":""}" onclick="setLoginBoard('${b}')">${b}</button>`).join("")}</div>
   <label>${L("क्लास","Class","Class")}<select id="loginClass">${CLASSES.map(c=>`<option ${profile&&profile.cls===c?"selected":""}>${c}</option>`).join("")}</select></label>
   <small class="muted">${L("PG मतलब Play Group — छोटे बच्चों की क्लास, Nursery से पहले।","PG means Play Group — the class for small children, before Nursery.","PG matlab Play Group — chhote bachcho ki class, Nursery se pehle.")}</small>
   <button class="btn primary wide" type="submit">${L("शुरू करो","Start","Shuru karo")}</button>
  </form>
  <button class="login-admin-link" onclick="showPage('admin')">Admin login</button>
 </div></div>`;
 $("#loginForm").addEventListener("submit",e=>{e.preventDefault();
  const name=$("#loginName").value.trim();if(!name)return;
  profile={name,board:loginBoard,cls:$("#loginClass").value};
  store.set("profile",profile);curPage="dashboard";render();refreshBackend();});
}
function studentLogout(){profile=null;store.set("profile",null);curPage=(admission&&admission.status==="approved")?"login":"admission";render()}

function announceCard(a){
 const cat=a.category||"update";
 const label=cat==="chutti"?L("छुट्टी","Holiday","Chutti"):cat==="test"?L("टेस्ट सूचना","Test update","Test suchna"):L("सूचना","Update","Suchna");
 return`<article class="announce reveal"><div class="announce-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 11v3l11 5V6L4 11zM15 9a4 4 0 0 1 0 6"/></svg></div>
 <div><span class="badge ${cat==="chutti"?"coral":cat==="test"?"amber":"green"}">${label}</span> <small class="muted">${fmtDate(a.event_date||a.created_at)}</small>
 <h3>${esc(a.title)}</h3><p>${esc(a.body)}</p></div></article>`;
}
function renderDashboard(){
 if(!profile){curPage="login";renderLogin();return}
 const ann=myAnnouncements(),tests=myTests(),notes=myNotes();
 $("#page-dashboard").innerHTML=`
 <section class="hero-erp reveal"><p class="eyebrow">${esc(profile.board)} · ${esc(classLabel(profile.cls))}</p>
 <h1>${L("नमस्ते","Hello","Namaste")}, ${esc(profile.name.split(" ")[0])}</h1>
 <p>${L("यहाँ सर की सूचना, छुट्टी और टेस्ट की जानकारी मिलेगी।","Sir's updates, holidays and test information will appear here.","Yahan sir ki suchna, chutti aur test ki jaankari milegi.")}</p>
 <div class="btn-row"><button class="btn primary" onclick="showPage('notes')">${L("नोट्स पढ़ो","Read notes","Notes padho")}</button>
 <button class="btn outline" onclick="showPage('tests')">${L("टेस्ट देखो","View tests","Test dekho")}</button></div></section>
 <div class="section-head"><h2>${L("सर की सूचना","Sir's updates","Sir ki suchna")}</h2></div>
 ${ann.length?ann.map(announceCard).join(""):`<div class="empty reveal"><strong>${L("अभी कोई सूचना नहीं है","No update yet","Abhi koi suchna nahi hai")}</strong><p>${L("छुट्टी या कोई सूचना होगी तो यहाँ दिखेगी।","Holiday or other updates will appear here.","Chutti ya koi suchna hogi to yahan dikhegi.")}</p></div>`}
 <div class="grid2" style="margin-top:16px">
  <article class="info-card reveal"><h3>${L("आने वाले टेस्ट","Upcoming tests","Aane wale test")}</h3>
  ${tests.length?tests.slice(0,3).map(t=>`<p><strong>${esc(t.title)}</strong><br><small class="muted">${esc(t.subject)} · ${fmtDate(t.scheduled_at)}</small></p>`).join(""):`<p class="muted">${L("सर ने अभी कोई टेस्ट नहीं लगाया।","Sir has not set any test yet.","Sir ne abhi koi test nahi lagaya.")}</p>`}
  <button class="btn outline" onclick="showPage('tests')">${L("टेस्ट खोलो","Open tests","Test kholo")}</button></article>
  <article class="info-card reveal"><h3>${L("मेरे नोट्स","My notes","Mere notes")}</h3>
  <p class="muted">${notes.length} PDF · ${subjectsOf(profile.cls).length} ${L("विषय","subjects","subjects")}</p>
  <button class="btn outline" onclick="showPage('notes')">${L("नोट्स खोलो","Open notes","Notes kholo")}</button></article>
 </div>`;
}

function renderNotes(){
 if(!profile){curPage="login";renderLogin();return}
 const subs=subjectsOf(profile.cls);
 if(!notesSubject||!subs.includes(notesSubject))notesSubject=subs[0];
 const chapters=chaptersFor(profile.cls,notesSubject,profile.board);
 const book=bookFor(profile.cls,notesSubject,profile.board);
 $("#page-notes").innerHTML=pageHead(L("नोट्स","Notes","Notes"),
  `${esc(profile.board)} · ${esc(classLabel(profile.cls))}${book?" · "+esc(book):""}`)+`
 <div class="chips scroll">${subs.map(s=>`<button class="${notesSubject===s?"on":""}" onclick="notesSubject='${s}';renderNotes();observeReveals()">${esc(subName(s))}</button>`).join("")}</div>
 <div class="book-index reveal"><div class="book-cover"><img src="logo-mark.png" alt="" width="54" height="54"><div><strong>${esc(subName(notesSubject))}</strong><small>${esc(book||profile.board)} · ${esc(classLabel(profile.cls))}</small></div></div>
 ${chapters.length?chapters.map((ch,i)=>{const pdf=noteForChapter(notesSubject,ch.en);return`
  <div class="chapter-row"><span class="num">${i+1}</span>
   <div class="chapter-main"><span class="chapter-label">${chapterLabel(i+1)}</span><strong>${esc(chapterTitle(ch))}</strong><small>${pdf?L("पूरे नोट्स + PDF","Full notes + PDF","Poore notes + PDF"):L("पूरे नोट्स","Full notes","Poore notes")}</small></div>
   <button class="btn outline small" onclick="openChapter(${i})">${L("पढ़ो","Read","Padho")}</button>
   ${pdf?`<a class="btn primary small" href="${esc(pdf.file_url)}" target="_blank" rel="noopener" download>PDF</a>`:""}
  </div>`}).join(""):`<div class="empty"><strong>${L("इस विषय के अध्याय अभी नहीं हैं","No chapters for this subject yet","Is subject ke chapter abhi nahi hain")}</strong></div>`}
 </div>
 <p class="source-note">${L("हर अध्याय के पूरे नोट्स अपने शब्दों में हैं — परिभाषा, उदाहरण, सूत्र और revision के साथ। किताब की copy नहीं है। सर PDF डालेंगे तो अध्याय के साथ असली PDF भी मिलेगा।","Every chapter has full notes in our own words — definitions, examples, formulas and revision. Not a copy of the book. When sir uploads a PDF, it will appear with the chapter.","Har chapter ke poore notes apne shabdon mein hain — definition, example, formula, revision ke saath. Book ki copy nahi hai. Sir PDF dalenge to chapter ke saath asli PDF bhi milega.")}</p>`;
}
function openChapter(i){notesChapter={subject:notesSubject,index:i};showPage("reader")}
function renderReader(){
 if(!profile||!notesChapter){curPage="notes";renderNotes();return}
 const {subject,index}=notesChapter;
 const chapters=chaptersFor(profile.cls,subject,profile.board);
 const ch=chapters[index];if(!ch){curPage="notes";renderNotes();return}
 const pdf=noteForChapter(subject,ch.en);
 const notes=detailedNotes(profile.cls,subject,ch);
 $("#page-reader").innerHTML=`
 <button class="back" onclick="showPage('notes')">← ${L("सभी अध्याय","All chapters","Sab chapter")}</button>
 <article class="book-page reveal" id="printArea">
  <p class="eyebrow">${chapterLabel(index+1)} · ${esc(subName(subject))} · ${esc(classLabel(profile.cls))} · ${esc(profile.board)}</p>
  <h1><span class="reader-chapter-label">${chapterLabel(index+1)}:</span> ${esc(chapterTitle(ch))}</h1>
  ${lang!=="hi"&&ch.hi!==ch.en?`<p class="muted">${esc(ch.hi)}</p>`:""}
  <div class="diagram">${diagramSVG(subject)}</div>
  ${notes.about?`<h2>${L("अध्याय में क्या है","About this chapter","Chapter mein kya hai")}</h2><p class="note-about">${esc(notes.about)}</p>`:""}
  ${notes.defs&&notes.defs.length?`<h2>${L("परिभाषा और मुख्य शब्द","Definitions and key words","Definition aur main shabd")}</h2>
  <dl class="def-list">${notes.defs.map(d=>`<div><dt>${esc(d[0])}</dt><dd>${esc(d[1])}</dd></div>`).join("")}</dl>`:""}
  <h2>${L("मुख्य बातें — पूरे नोट्स","Main points — full notes","Main baatein — poora notes")}</h2>
  <ul class="note-points">${notes.points.map(p=>`<li>${esc(p)}</li>`).join("")}</ul>
  ${notes.formulas&&notes.formulas.length?`<h2>${L("सूत्र / नियम","Formulas / Rules","Formula / Niyam")}</h2>
  <div class="formula-box">${notes.formulas.map(f=>`<p>${esc(f)}</p>`).join("")}</div>`:""}
  ${notes.examples&&notes.examples.length?`<h2>${L("उदाहरण","Examples","Example")}</h2>
  ${notes.examples.map(e=>`<div class="example-card"><strong>${esc(e[0])}</strong><p>${esc(e[1])}</p></div>`).join("")}`:""}
  ${notes.mistakes&&notes.mistakes.length?`<h2>${L("आम गलतियाँ — ये मत करना","Common mistakes — avoid these","Aam galtiyan — ye mat karna")}</h2>
  <div class="mistake-box"><ul class="note-points">${notes.mistakes.map(p=>`<li>${esc(p)}</li>`).join("")}</ul></div>`:""}
  ${notes.practice&&notes.practice.length?`<h2>${L("खुद अभ्यास करो","Practice yourself","Khud practice karo")}</h2>
  <ol class="note-points">${notes.practice.map(p=>`<li>${esc(p)}</li>`).join("")}</ol>`:""}
  <h2>${L("Revision की सूची","Revision checklist","Revision checklist")}</h2>
  <ul class="check-list">${notes.revision.map(p=>`<li><label><input type="checkbox"> ${esc(p)}</label></li>`).join("")}</ul>
  <p class="source-note">${L("ये नोट्स अपने शब्दों में पूरे नोट्स हैं, किताब की copy नहीं। सर PDF डालेंगे तो अध्याय के साथ असली PDF भी मिलेगा।","These are full notes in our own words, not a copy of the book. When sir uploads a PDF, it will appear with the chapter.","Ye notes apne shabdon mein poore notes hain, book ki copy nahi. Sir PDF dalenge to chapter ke saath asli PDF bhi milega.")}</p>
 </article>
 <div class="btn-row sticky-actions">
  ${pdf?`<a class="btn primary grow" href="${esc(pdf.file_url)}" target="_blank" rel="noopener" download>${L("सर का PDF download करो","Download sir's PDF","Sir ka PDF download karo")}</a>`:""}
  <button class="btn ${pdf?"outline":"primary"} grow" onclick="downloadNotesPDF()">${L("नोट्स PDF download करो","Download notes PDF","Notes PDF download karo")}</button>
 </div>
 <div class="btn-row" style="margin-top:12px">
  ${index>0?`<button class="btn outline grow" onclick="openChapter(${index-1})">← ${L(`पिछला अध्याय ${index}`,`Previous Chapter ${index}`,`Pichla Chapter ${index}`)}</button>`:""}
  ${index<chapters.length-1?`<button class="btn outline grow" onclick="openChapter(${index+1})">${L(`अगला अध्याय ${index+2}`,`Next Chapter ${index+2}`,`Agla Chapter ${index+2}`)} →</button>`:""}
 </div>`;
}
function downloadNotesPDF(){toast(L("PDF के लिए Save/Print चुनो","Choose Save/Print for the PDF","PDF ke liye Save/Print chuno"));setTimeout(()=>window.print(),350)}

function renderTests(){
 if(!profile){curPage="login";renderLogin();return}
 const tests=myTests();
 $("#page-tests").innerHTML=pageHead(L("टेस्ट","Test","Test"),
  L("सिर्फ सर के लगाए टेस्ट यहाँ दिखेंगे।","Only tests set by sir will appear here.","Sirf sir ke lagaye test yahan dikhenge."))+
 (tests.length?`<div class="stack">${tests.map(t=>{
   const done=userAttempts().some(a=>a.testId===t.id);
   const qn=Array.isArray(t.questions)?t.questions.length:0;
   return`<article class="test-card2 reveal"><span class="badge ${t.status==="available"?"green":"amber"}">${t.status==="available"?L("शुरू कर सकते हो","You can start","Shuru kar sakte ho"):L("आने वाला है","Coming soon","Aane wala hai")}</span>
   <h3>${esc(t.title)}</h3><p class="muted">${esc(subName(t.subject))} · ${qn} ${L("सवाल","questions","sawal")} · ${t.duration_minutes||30} min${t.scheduled_at?" · "+fmtDate(t.scheduled_at):""}</p>
   ${t.syllabus?`<p>${esc(t.syllabus)}</p>`:""}
   ${t.status==="available"&&qn?`<button class="btn primary wide" onclick="startExam('${t.id}')">${done?L("फिर से दो","Take again","Phir se do"):L("टेस्ट शुरू करो","Start test","Test shuru karo")}</button>`
    :`<button class="btn outline wide" disabled>${L("अभी शुरू नहीं हुआ","Not started yet","Abhi shuru nahi hua")}</button>`}
   </article>`}).join("")}</div>`
 :`<div class="empty reveal"><strong>${L("सर ने अभी कोई टेस्ट नहीं लगाया","Sir has not set any test yet","Sir ne abhi koi test nahi lagaya")}</strong><p>${L("टेस्ट लगेगा तो यहाँ दिखेगा।","When a test is set, it will appear here.","Test lagega to yahan dikhega.")}</p></div>`);
}
function normQuestions(t){
 return (Array.isArray(t.questions)?t.questions:[]).map(q=>({
  q:q.q||q.question||"",options:q.options||q.choices||[],
  answer:Number(q.answer??q.correct??0)})).filter(q=>q.q&&q.options.length>=2);
}
function startExam(id){
 const t=myTests().find(x=>x.id===id);if(!t)return;
 const qs=normQuestions(t);if(!qs.length){toast(L("इस टेस्ट में सवाल नहीं हैं","This test has no questions","Is test mein sawal nahi hain"));return}
 exam={test:t,questions:qs,answers:Array(qs.length).fill(-1),current:0,seconds:(t.duration_minutes||30)*60};
 curPage="exam";render();
 clearInterval(examTimer);
 examTimer=setInterval(()=>{if(!exam)return;exam.seconds--;
  const el=$("#examClock");if(el){el.textContent=fmtClock(exam.seconds);el.classList.toggle("low",exam.seconds<60)}
  if(exam.seconds<=0)submitExam(true);},1000);
}
function fmtClock(s){s=Math.max(0,s);return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")}
function stopExam(){clearInterval(examTimer);exam=null}
function renderExam(){
 if(!exam){curPage="tests";renderTests();return}
 const q=exam.questions[exam.current];
 const answered=exam.answers.filter(a=>a>=0).length;
 $("#page-exam").innerHTML=`
 <div class="exam-top"><div><strong>${esc(exam.test.title)}</strong><small class="muted" style="display:block">${L("सवाल","Question","Sawal")} ${exam.current+1}/${exam.questions.length} · ${answered} ${L("जवाब दिए","answered","jawab diye")}</small></div>
 <div class="exam-timer" id="examClock">${fmtClock(exam.seconds)}</div></div>
 <article class="card reveal"><p class="q-text">${esc(q.q)}</p>
 <div class="stack">${q.options.map((o,i)=>`<button class="opt ${exam.answers[exam.current]===i?"sel":""}" onclick="pickAnswer(${i})"><b>${"ABCD"[i]||i+1}</b> ${esc(o)}</button>`).join("")}</div></article>
 <div class="palette" style="margin:14px 0">${exam.questions.map((_,i)=>`<button class="${exam.answers[i]>=0?"answered":""} ${i===exam.current?"current":""}" onclick="gotoQ(${i})">${i+1}</button>`).join("")}</div>
 <div class="btn-row">
  ${exam.current>0?`<button class="btn outline grow" onclick="gotoQ(${exam.current-1})">← ${L("पिछला","Previous","Pichla")}</button>`:""}
  ${exam.current<exam.questions.length-1?`<button class="btn primary grow" onclick="gotoQ(${exam.current+1})">${L("अगला","Next","Agla")} →</button>`
   :`<button class="btn primary grow" onclick="confirmSubmit()">${L("Submit करो","Submit","Submit karo")}</button>`}
 </div>
 ${exam.current<exam.questions.length-1?`<button class="btn outline wide" style="margin-top:10px" onclick="confirmSubmit()">${L("Submit करो","Submit","Submit karo")}</button>`:""}`;
}
function pickAnswer(i){exam.answers[exam.current]=i;renderExam()}
function gotoQ(i){exam.current=i;renderExam();window.scrollTo({top:0,behavior:"smooth"})}
function openModal(h){$("#modalCard").innerHTML=h;$("#modal").hidden=false}
function closeModal(){$("#modal").hidden=true}
function confirmSubmit(){
 const answered=exam.answers.filter(a=>a>=0).length,total=exam.questions.length;
 openModal(`<h2>${L("Submit कर दें?","Submit the test?","Submit kar dein?")}</h2><p>${L("जवाब दिए","Answered","Jawab diye")}: <strong>${answered}/${total}</strong> · ${L("बचे","Left","Bache")}: <strong>${total-answered}</strong></p>
 <div class="btn-row"><button class="btn outline grow" onclick="closeModal()">${L("वापस जाओ","Go back","Wapas jao")}</button>
 <button class="btn primary grow" onclick="closeModal();submitExam(false)">${L("हाँ, submit करो","Yes, submit","Haan, submit karo")}</button></div>`);
}
function submitExam(auto){
 if(!exam)return;
 const qs=exam.questions;
 const score=qs.reduce((s,q,i)=>s+(exam.answers[i]===q.answer?1:0),0);
 attempts.unshift({testId:exam.test.id,title:exam.test.title,subject:exam.test.subject,
  name:profile.name,cls:profile.cls,board:profile.board,score,total:qs.length,
  answers:exam.answers.slice(),date:new Date().toISOString()});
 store.set("attempts",attempts);stopExam();curPage="results";render();
 toast(auto?L("समय खत्म — टेस्ट submit हो गया","Time over — test submitted","Samay khatm — test submit ho gaya"):L("टेस्ट submit हो गया","Test submitted","Test submit ho gaya"));
}
function renderResults(){
 if(!profile){curPage="login";renderLogin();return}
 const list=userAttempts();
 $("#page-results").innerHTML=pageHead(L("रिज़ल्ट","Result","Result"),L("तुम्हारे दिए टेस्ट का रिज़ल्ट यहाँ है।","Results of tests you have taken are here.","Tumhare diye test ka result yahan hai."))+
 (list.length?`<div class="stack">${list.map(a=>{const pct=a.total?Math.round(a.score/a.total*100):0;return`
  <article class="test-card2 reveal"><div class="score-hero"><div class="big">${a.score}/${a.total}</div><p>${pct}%</p></div>
  <h3>${esc(a.title)}</h3><p class="muted">${esc(subName(a.subject||""))} · ${fmtDate(a.date)}</p></article>`}).join("")}</div>`
 :`<div class="empty reveal"><strong>${L("अभी कोई रिज़ल्ट नहीं है","No results yet","Abhi koi result nahi hai")}</strong><p>${L("सर का टेस्ट दोगे तो रिज़ल्ट यहाँ आएगा।","Take sir's test and the result will appear here.","Sir ka test doge to result yahan aayega.")}</p></div>`);
}
function renderProfile(){
 if(!profile){curPage="login";renderLogin();return}
 $("#page-profile").innerHTML=pageHead(L("प्रोफ़ाइल","Profile","Profile"),"")+`
 <article class="card reveal"><div class="profile-head"><span class="big-avatar">${esc(profile.name.charAt(0).toUpperCase())}</span>
 <div><h2>${esc(profile.name)}</h2><p class="muted">${esc(profile.board)} · ${esc(classLabel(profile.cls))}</p></div></div>
 <form class="form" id="profileForm">
  <label>${L("नाम","Name","Naam")}<input id="pfName" value="${esc(profile.name)}" required maxlength="60"></label>
  <label>Board<select id="pfBoard">${BOARDS.map(b=>`<option ${profile.board===b?"selected":""}>${b}</option>`).join("")}</select></label>
  <label>${L("क्लास","Class","Class")}<select id="pfClass">${CLASSES.map(c=>`<option ${profile.cls===c?"selected":""}>${c}</option>`).join("")}</select></label>
  <button class="btn primary wide" type="submit">${L("Save करो","Save","Save karo")}</button>
 </form></article>
 <div class="stack" style="margin-top:14px">
  <button class="btn outline wide" id="installBtn2" onclick="installApp()">${L("App install करो","Install the app","App install karo")}</button>
  <button class="btn outline wide" onclick="studentLogout()">${L("Logout / बच्चा बदलो","Logout / change student","Logout / bachha badlo")}</button>
  <button class="login-admin-link" onclick="showPage('admin')">Admin login</button>
 </div>`;
 $("#profileForm").addEventListener("submit",e=>{e.preventDefault();
  profile={name:$("#pfName").value.trim(),board:$("#pfBoard").value,cls:$("#pfClass").value};
  store.set("profile",profile);notesSubject=null;render();toast(L("Save हो गया","Saved","Save ho gaya"));refreshBackend();});
 syncInstallButtons();
}

function adminAuthed(){return sessionStorage.getItem("mti-admin")==="1"}
async function adminLogout(){try{await window.MTI_BACKEND.signOut()}catch(e){}
 sessionStorage.removeItem("mti-admin");curPage=profile?"dashboard":"login";render()}
function adminGo(tab){adminTab=tab;renderAdmin();observeReveals()}
function classOptions(sel){return CLASSES.map(c=>`<option ${sel===c?"selected":""}>${c}</option>`).join("")}
function boardOptions(sel){return BOARDS.map(b=>`<option ${sel===b?"selected":""}>${b}</option>`).join("")}
const ALL_SUBJECTS=["Hindi","English","Maths","Science","Social Science","Sanskrit","EVS","Computer","GK","Drawing","Rhymes"];
function renderAdmin(){
 const page=$("#page-admin");
 if(!adminAuthed()){
  const ready=window.MTI_BACKEND&&window.MTI_BACKEND.enabled;
  page.innerHTML=`<div class="admin-login-wrap"><div class="admin-login">
   <img class="admin-login-logo-wide" src="logo.png" alt="Mohit Teaching Institute">
   <span class="badge green">Admin only</span><h1>Admin Login</h1>
   <p>Sirf institute admin ka email panel kholega.</p>
   <form id="adminLoginForm">
    <label>Admin Email<input type="email" id="adminEmail" required placeholder="admin@example.com" autocomplete="username"></label>
    <label>Password<input type="password" id="adminPass" required placeholder="••••••••" autocomplete="current-password"></label>
    <p class="admin-error" id="adminErr"></p>
    <button class="btn primary wide" type="submit" ${ready?"":"disabled"}>Panel open</button>
   </form>
   ${ready?"":`<small>Backend config nahi mila — supabase-config.js check karo.</small>`}
   <button class="login-admin-link" onclick="showPage('${profile?"dashboard":"login"}')">← Student app</button>
  </div></div>`;
  const f=$("#adminLoginForm");
  if(f)f.addEventListener("submit",async e=>{e.preventDefault();
   const err=$("#adminErr");err.textContent="Login ho raha hai…";
   try{
    const {profile:p}=await window.MTI_BACKEND.signIn($("#adminEmail").value.trim(),$("#adminPass").value);
    if(!p||p.role!=="admin"){await window.MTI_BACKEND.signOut();err.textContent="This email is not the admin. Only the institute admin can log in.";return}
    sessionStorage.setItem("mti-admin","1");adminTab="overview";renderAdmin();refreshBackend();loadAdmissions();
   }catch(ex){err.textContent=ex.message||"Login nahi hua. Email/password check karo."}});
  return;
 }
 const tabs=[["overview","Dashboard"],["admissions","Admission"+(admissionRequests.filter(r=>r.status==="pending").length?" ("+admissionRequests.filter(r=>r.status==="pending").length+")":"")],["announce","Suchna / Chutti"],["notes","Notes PDF"],["tests","Test banao"]];
 page.innerHTML=`<div class="admin-shell">
  <aside class="admin-side"><div class="admin-id"><img src="logo-mark.png" alt="" width="44" height="44"><div><strong>Mohit Sir</strong><small>Admin Panel</small></div><span class="admin-live">LIVE</span></div>
  <nav class="admin-nav">${tabs.map(([id,label])=>`<button class="${adminTab===id?"on":""}" onclick="adminGo('${id}')">${label}</button>`).join("")}</nav>
  <div class="admin-side-foot"><button onclick="showPage('${profile?"dashboard":"login"}')">Student app dekho</button>
  <button onclick="adminLogout()">Logout</button></div></aside>
  <div class="admin-main">${({overview:adminOverview,admissions:adminAdmissionsView,announce:adminAnnounce,notes:adminNotes,tests:adminTestsView}[adminTab]||adminOverview)()}</div>
 </div>`;
 bindAdminForms();
}
function adminHead(t,sub){return`<div class="admin-head"><div><h1>${t}</h1><p class="muted">${sub}</p></div></div>`}

async function loadAdmissions(){
 const B=window.MTI_BACKEND;
 if(!B||!B.enabled||!B.adminAdmissions)return;
 try{admissionRequests=await B.adminAdmissions()||[]}catch(e){}
 if(curPage==="admin")renderAdmin();
}
function adminAdmissionsView(){
 const pend=admissionRequests.filter(r=>r.status==="pending");
 const done=admissionRequests.filter(r=>r.status!=="pending");
 const card=r=>`<article class="admin-card">
  <span class="badge ${r.status==="pending"?"amber":r.status==="approved"?"green":"coral"}">${r.status==="pending"?"Pending":r.status==="approved"?"Approved":"Rejected"}</span>
  <h3>${esc(r.student_name)}</h3>
  <p class="muted">${esc(classLabel(r.class_name))} · ${esc(r.board)} · ${fmtDate(r.created_at)}</p>
  ${r.guardian_name?`<p>Abhibhavak: ${esc(r.guardian_name)}</p>`:""}
  ${r.mobile?`<p>Mobile: <a href="tel:${esc(r.mobile)}">${esc(r.mobile)}</a></p>`:""}
  ${r.school_name?`<p>School: ${esc(r.school_name)}</p>`:""}
  ${r.address?`<p>Pata: ${esc(r.address)}</p>`:""}
  ${r.status==="pending"?`<div class="btn-row" style="margin-top:10px">
   <button class="btn primary grow" onclick="decideAdmission('${r.id}','approved')">Approve karo</button>
   <button class="btn outline grow" onclick="decideAdmission('${r.id}','rejected')">Reject karo</button></div>`:""}
 </article>`;
 return adminHead("Admission requests","Bachha form bharta hai, tum approve karoge tab uska app khulega.")+`
 <div class="kpi-row"><div class="kpi"><strong>${pend.length}</strong><small>Pending</small></div>
 <div class="kpi"><strong>${admissionRequests.filter(r=>r.status==="approved").length}</strong><small>Approved</small></div>
 <div class="kpi"><strong>${admissionRequests.filter(r=>r.status==="rejected").length}</strong><small>Rejected</small></div></div>
 <button class="btn outline wide" onclick="loadAdmissions()" style="margin-bottom:14px">List refresh karo</button>
 ${pend.length?`<div class="stack">${pend.map(card).join("")}</div>`
  :`<div class="empty"><strong>Koi pending request nahi hai</strong><p>Naya bachha form bharega to yahan dikhega.</p></div>`}
 ${done.length?`<div class="section-head"><h2>Pehle ke faisle</h2></div><div class="stack">${done.map(card).join("")}</div>`:""}`;
}
async function decideAdmission(id,status){
 if(status==="rejected"&&!confirm("Is bachhe ki admission request reject kar dein?"))return;
 try{
  await window.MTI_BACKEND.adminDecideAdmission(id,status);
  toast(status==="approved"?"Approve ho gaya — bachhe ka app khul jayega":"Reject ho gaya");
  await loadAdmissions();
 }catch(e){toast("Faisla save nahi hua: "+(e.message||"error"))}
}

function adminOverview(){
 return adminHead("Admin Dashboard","Suchna, notes PDF aur test — sab yahin se student tak jayega.")+`
 <div class="kpi-row">
  <div class="kpi"><strong>${admissionRequests.filter(r=>r.status==="pending").length}</strong><small>Admission pending</small></div>
  <div class="kpi"><strong>${announcements.length}</strong><small>Suchna</small></div>
  <div class="kpi"><strong>${notesFiles.length}</strong><small>Notes PDF</small></div>
  <div class="kpi"><strong>${adminTests.length}</strong><small>Test</small></div>
  <div class="kpi"><strong>${adminTests.filter(t=>t.status==="available").length}</strong><small>Live test</small></div>
 </div>
 <div class="grid2">
  <article class="admin-card"><h3>Admission requests</h3><p class="muted">Naye bachhe approve/reject karo.</p><button class="btn primary" onclick="adminGo('admissions')">Admission dekho</button></article>
  <article class="admin-card"><h3>Chutti / suchna bhejo</h3><p class="muted">Student ke dashboard par dikhegi.</p><button class="btn primary" onclick="adminGo('announce')">Suchna likho</button></article>
  <article class="admin-card"><h3>Notes PDF upload</h3><p class="muted">Class, board, subject, chapter chunke PDF dalo.</p><button class="btn primary" onclick="adminGo('notes')">PDF upload karo</button></article>
  <article class="admin-card"><h3>Apna test lagao</h3><p class="muted">Sawal tum banaoge, wahi student ko dikhenge.</p><button class="btn primary" onclick="adminGo('tests')">Test banao</button></article>
 </div>`;
}
function adminAnnounce(){
 return adminHead("Suchna / Chutti","Chutti, timing change ya koi bhi update student ko bhejo.")+`
 <article class="admin-card"><form class="form" id="annForm">
  <label>Suchna ki type<select id="annCat"><option value="chutti">Chutti</option><option value="update">Aam suchna</option><option value="test">Test suchna</option></select></label>
  <label>Title<input id="annTitle" required maxlength="120" placeholder="Jaise: Kal chutti rahegi"></label>
  <label>Poori baat<textarea id="annBody" required rows="3" placeholder="Jaise: Kal barish ki wajah se tuition band rahega."></textarea></label>
  <div class="grid2"><label>Class<select id="annClass"><option value="">Sab class</option>${classOptions()}</select></label>
  <label>Board<select id="annBoard"><option value="">Dono board</option>${boardOptions()}</select></label></div>
  <label>Date<input type="date" id="annDate"></label>
  <button class="btn primary wide" type="submit">Suchna bhejo</button>
 </form></article>
 <div class="stack" style="margin-top:14px">${announcements.length?announcements.map(a=>`
  <article class="admin-card"><span class="badge ${a.category==="chutti"?"coral":"green"}">${esc(a.category||"update")}</span>
  <h3>${esc(a.title)}</h3><p>${esc(a.body)}</p><small class="muted">${esc(a.class_name||"Sab class")} · ${esc(a.board||"Dono board")} · ${fmtDate(a.event_date||a.created_at)}</small>
  <div class="btn-row" style="margin-top:10px"><button class="btn outline" onclick="deleteAnnouncement('${a.id}')">Delete</button></div></article>`).join("")
 :`<div class="empty"><strong>Abhi koi suchna nahi bheji</strong></div>`}</div>`;
}
function adminNotes(){
 return adminHead("Notes PDF upload","PDF class/board/subject/chapter ke saath student ko milega, download bhi hoga.")+`
 <article class="admin-card"><form class="form" id="noteForm">
  <label>Notes ka title<input id="noteTitle" required maxlength="140" placeholder="Jaise: Real Numbers notes"></label>
  <div class="grid2"><label>Class<select id="noteClass">${classOptions("Class 10")}</select></label>
  <label>Board<select id="noteBoard">${boardOptions()}</select></label></div>
  <div class="grid2"><label>Subject<select id="noteSubject">${ALL_SUBJECTS.map(s=>`<option>${s}</option>`).join("")}</select></label>
  <label>Chapter ka naam<input id="noteChapter" required maxlength="160" placeholder="Book wala chapter naam"></label></div>
  <label>PDF file<input type="file" id="noteFile" accept="application/pdf" required></label>
  <p class="muted" id="noteStatus"></p>
  <button class="btn primary wide" type="submit">PDF upload karo</button>
 </form></article>
 <div class="stack" style="margin-top:14px">${notesFiles.length?notesFiles.map(n=>`
  <article class="admin-card"><h3>${esc(n.title)}</h3>
  <p class="muted">${esc(n.class_name)} · ${esc(n.board)} · ${esc(n.subject)} · ${esc(n.chapter)}</p>
  <div class="btn-row"><a class="btn outline" href="${esc(n.file_url)}" target="_blank" rel="noopener">PDF kholo</a>
  <button class="btn outline" onclick="deleteNote('${n.id}')">Delete</button></div></article>`).join("")
 :`<div class="empty"><strong>Abhi koi PDF upload nahi hai</strong><p>Upar se pehla notes PDF dalo.</p></div>`}</div>`;
}
function questionBlock(i){
 return`<fieldset class="qblock"><legend>Sawal ${i+1}</legend>
 <label>Sawal<textarea class="q-text-in" rows="2" required placeholder="Sawal likho"></textarea></label>
 <div class="grid2">${[0,1,2,3].map(o=>`<label>Option ${"ABCD"[o]}<input class="q-opt" required placeholder="Option ${"ABCD"[o]}"></label>`).join("")}</div>
 <label>Sahi jawab<select class="q-ans">${[0,1,2,3].map(o=>`<option value="${o}">${"ABCD"[o]}</option>`).join("")}</select></label>
 </fieldset>`;
}
function adminTestsView(){
 return adminHead("Test banao","Sawal tum likhoge — app apne se koi test nahi lagayega.")+`
 <article class="admin-card"><form class="form" id="testForm">
  <label>Test ka naam<input id="testTitle" required maxlength="140" placeholder="Jaise: Maths Weekly Test"></label>
  <div class="grid2"><label>Class<select id="testClass">${classOptions("Class 10")}</select></label>
  <label>Board<select id="testBoard">${boardOptions()}</select></label></div>
  <div class="grid2"><label>Subject<select id="testSubject">${ALL_SUBJECTS.map(s=>`<option>${s}</option>`).join("")}</select></label>
  <label>Time (minute)<input id="testDuration" type="number" min="1" max="300" value="30" required></label></div>
  <label>Syllabus / chapter<input id="testSyllabus" maxlength="200" placeholder="Jaise: Chapter 1-2"></label>
  <div class="grid2"><label>Date<input id="testDate" type="date"></label>
  <label>Status<select id="testStatus"><option value="available">Abhi live karo</option><option value="upcoming">Aane wala (upcoming)</option><option value="draft">Draft (student ko nahi dikhega)</option></select></label></div>
  <div id="qBlocks">${Array.from({length:adminQCount},(_,i)=>questionBlock(i)).join("")}</div>
  <button class="btn outline wide" type="button" onclick="addQuestionBlock()">+ Ek sawal aur jodo</button>
  <button class="btn primary wide" type="submit">Test lagao</button>
 </form></article>
 <div class="stack" style="margin-top:14px">${adminTests.length?adminTests.map(t=>`
  <article class="admin-card"><span class="badge ${t.status==="available"?"green":"amber"}">${esc(t.status)}</span>
  <h3>${esc(t.title)}</h3><p class="muted">${esc(t.class_name)} · ${esc(t.board)} · ${esc(t.subject)} · ${Array.isArray(t.questions)?t.questions.length:0} sawal · ${fmtDate(t.scheduled_at)}</p>
  <button class="btn outline" onclick="deleteAdminTest('${t.id}')">Delete</button></article>`).join("")
 :`<div class="empty"><strong>Abhi koi test nahi lagaya</strong></div>`}</div>`;
}
function addQuestionBlock(){
 const blocks=$$("#qBlocks .qblock").map(b=>({q:b.querySelector(".q-text-in").value,
  opts:[...b.querySelectorAll(".q-opt")].map(o=>o.value),ans:b.querySelector(".q-ans").value}));
 adminQCount++;
 $("#qBlocks").innerHTML=Array.from({length:adminQCount},(_,i)=>questionBlock(i)).join("");
 $$("#qBlocks .qblock").forEach((b,i)=>{if(!blocks[i])return;
  b.querySelector(".q-text-in").value=blocks[i].q;
  b.querySelectorAll(".q-opt").forEach((o,j)=>o.value=blocks[i].opts[j]||"");
  b.querySelector(".q-ans").value=blocks[i].ans;});
}
function bindAdminForms(){
 const ann=$("#annForm");
 if(ann)ann.addEventListener("submit",async e=>{e.preventDefault();
  try{await window.MTI_BACKEND.adminPostAnnouncement({
   category:$("#annCat").value,title:$("#annTitle").value.trim(),body:$("#annBody").value.trim(),
   class_name:$("#annClass").value||null,board:$("#annBoard").value||null,
   event_date:$("#annDate").value||null,published:true});
   toast("Suchna bhej di");await refreshBackend();renderAdmin();
  }catch(ex){toast("Suchna nahi gayi: "+(ex.message||"error"))}});
 const note=$("#noteForm");
 if(note)note.addEventListener("submit",async e=>{e.preventDefault();
  const file=$("#noteFile").files[0];const st=$("#noteStatus");if(!file)return;
  if(file.type!=="application/pdf"){st.textContent="Sirf PDF file chalegi.";return}
  if(file.size>20*1024*1024){st.textContent="PDF 20 MB se bada hai, chhota karo.";return}
  st.textContent="Upload ho raha hai…";
  try{await window.MTI_BACKEND.adminUploadNote(file,{
   title:$("#noteTitle").value.trim(),class_name:$("#noteClass").value,board:$("#noteBoard").value,
   subject:$("#noteSubject").value,chapter:$("#noteChapter").value.trim()});
   toast("Notes PDF upload ho gaya");await refreshBackend();renderAdmin();
  }catch(ex){st.textContent="Upload nahi hua: "+(ex.message||"error")+" — SQL wala step check karo."}});
 const test=$("#testForm");
 if(test)test.addEventListener("submit",async e=>{e.preventDefault();
  const questions=$$("#qBlocks .qblock").map(b=>({
   q:b.querySelector(".q-text-in").value.trim(),
   options:[...b.querySelectorAll(".q-opt")].map(o=>o.value.trim()),
   answer:Number(b.querySelector(".q-ans").value)}));
  try{await window.MTI_BACKEND.adminCreateTest({
   title:$("#testTitle").value.trim(),class_name:$("#testClass").value,board:$("#testBoard").value,
   subject:$("#testSubject").value,test_type:"practice",syllabus:$("#testSyllabus").value.trim()||null,
   duration_minutes:Number($("#testDuration").value)||30,total_marks:questions.length,
   scheduled_at:$("#testDate").value?new Date($("#testDate").value+"T09:00:00").toISOString():null,
   status:$("#testStatus").value,questions});
   adminQCount=1;toast("Test lag gaya");await refreshBackend();renderAdmin();
  }catch(ex){toast("Test nahi laga: "+(ex.message||"error"))}});
}
async function deleteAnnouncement(id){if(!confirm("Ye suchna delete kar dein?"))return;
 try{await window.MTI_BACKEND.adminDeleteAnnouncement(id);await refreshBackend();renderAdmin()}catch(e){toast("Delete nahi hua")}}
async function deleteNote(id){if(!confirm("Ye notes PDF delete kar dein?"))return;
 try{await window.MTI_BACKEND.adminDeleteNote(id);await refreshBackend();renderAdmin()}catch(e){toast("Delete nahi hua")}}
async function deleteAdminTest(id){if(!confirm("Ye test delete kar dein?"))return;
 try{await window.MTI_BACKEND.adminDeleteTest(id);await refreshBackend();renderAdmin()}catch(e){toast("Delete nahi hua")}}

function toggleTheme(){const n=document.documentElement.dataset.theme==="dark"?"light":"dark";
 document.documentElement.dataset.theme=n;store.set("theme",n)}
let deferredPrompt=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredPrompt=e;syncInstallButtons()});
window.addEventListener("appinstalled",()=>{store.set("appInstalled",true);deferredPrompt=null;syncInstallButtons()});
function isStandalone(){return matchMedia("(display-mode: standalone)").matches||navigator.standalone===true}
function appInstalled(){return isStandalone()||store.get("appInstalled",false)===true}
function syncInstallButtons(){
 const hide=appInstalled();
 const b=$("#installBtn");if(b)b.hidden=hide||!deferredPrompt;
 const b2=$("#installBtn2");if(b2)b2.style.display=hide?"none":"";
}
async function installApp(){
 if(appInstalled()){toast("App pehle se install hai");return}
 if(deferredPrompt){deferredPrompt.prompt();const r=await deferredPrompt.userChoice;
  if(r.outcome==="accepted")store.set("appInstalled",true);deferredPrompt=null;syncInstallButtons();return}
 toast("Browser menu se 'Install app' / 'Add to Home screen' chuno");
}
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)e.target.classList.add("in")}),{threshold:.08});
function observeReveals(){$$(".reveal:not(.in)").forEach((el,i)=>{el.style.transitionDelay=(i%5*55)+"ms";io.observe(el)})}

$$(".lang button").forEach(b=>b.addEventListener("click",()=>{lang=b.dataset.lang;store.set("lang",lang);render()}));
const ib=$("#installBtn");if(ib)ib.addEventListener("click",installApp);
syncInstallButtons();
render();
refreshBackend();
if(admission&&admission.status==="pending")refreshAdmission();
setTimeout(()=>{const s=$("#splash");if(s)s.classList.add("hide")},700);
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
