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
let curPage=profile?"dashboard":"login";
let loginBoard=profile?profile.board:"CBSE";
let notesSubject=null, notesChapter=null;
let announcements=store.get("announcementsCache",[]);
let notesFiles=store.get("notesCache",[]);
let adminTests=store.get("testsCache",[]);
let attempts=store.get("attempts",[]);
let exam=null, examTimer=null;
let adminTab="overview", adminQCount=1;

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
function summaryNotes(cls,subject,ch){
 const title=ch.en,hi=ch.hi;
 const bySub={
  Maths:[`Is chapter ka main topic hai: ${title}. Pehle definition aur formula samjho, phir solved example dekho.`,"Har sawal mein given values alag likho, phir sahi formula lagao.","Calculation step-by-step karo, aakhir mein answer check zaroor karo."],
  Science:[`Is chapter mein ${title} padhna hai — kya hota hai, kyun hota hai, aur kahan kaam aata hai.`,"Diagram ke labels yaad karo, exam mein diagram se number milte hain.","Important terms ki definition apne shabdon mein likhna seekho."],
  "Social Science":[`Is chapter ka topic hai: ${title}. Pehle main baat samjho — kahan, kab aur kyun.`,"Dates, names aur places alag se yaad karo.","Map work aur points mein answer likhne ki practice karo."],
  Hindi:[`Is path ka naam hai: ${hi}. Pehle poora path dhyaan se padho.`,"Kathin shabdon ke arth copy mein likho.","Path ka saar apne shabdon mein 5-6 line mein likho."],
  English:[`This chapter is: ${title}. Read the full chapter slowly first.`,"Write difficult word meanings in your copy.","Write the summary in your own words in 5-6 lines."],
  Sanskrit:[`Is path ka naam hai: ${hi}. Pehle sahi uchchaaran se padho.`,"Shabdon ke arth Hindi mein likho.","Anuvaad apne shabdon mein likhne ki practice karo."],
  Computer:[`Is chapter ka topic hai: ${title}. Pehle concept samjho, phir practical mein try karo.`,"Important terms aur shortcut yaad karo.","Steps ko sahi order mein likhna seekho."],
  EVS:[`Is chapter mein ${title} — aas-paas ki cheezon ko samajhna hai.`,"Apne ghar aur school se example jodo.","Drawing aur label ke saath answer likho."]
 };
 return{points:bySub[subject]||[`Is chapter ka topic hai: ${title}.`,"Main points copy mein likho.","Revision mein ye notes dobara padho."],
  terms:[title,subject,classLabel(cls)],
  revision:["Chapter ek baar phir padho","Main points bina dekhe bolo","Important baatein copy mein likho"]};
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
 nav.style.display=(!profile||["login","admin","exam","reader"].includes(curPage))?"none":"";
 nav.innerHTML=NAV.map(([id,en,hi,icon])=>`<button class="${curPage===id?"on":""}" onclick="showPage('${id}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icon}</svg><span>${L(hi,en,en)}</span></button>`).join("");
 $("#avatarInitial").textContent=profile?profile.name.trim().charAt(0).toUpperCase():"A";
 $$(".lang button").forEach(b=>b.classList.toggle("on",b.dataset.lang===lang));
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
 ({login:renderLogin,dashboard:renderDashboard,notes:renderNotes,reader:renderReader,tests:renderTests,exam:renderExam,results:renderResults,profile:renderProfile,admin:renderAdmin}[curPage]||renderDashboard)();
 observeReveals();
}
function pageHead(t,sub){return`<div class="page-head"><h1>${t}</h1><p class="sub">${sub}</p></div>`}
function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("show");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("show"),2800)}
function fmtDate(d){if(!d)return"";const x=new Date(d);return isNaN(x)?String(d):x.toLocaleDateString(lang==="hi"?"hi-IN":"en-IN",{day:"numeric",month:"short",year:"numeric"})}

function setLoginBoard(b){loginBoard=b;renderLogin()}
function renderLogin(){
 $("#page-login").innerHTML=`<div class="login-wrap"><div class="login-card">
  <img class="login-logo-wide" src="logo.png" alt="Mohit Teaching Institute — Learn, Practice, Excel">
  <p>${L("अपना नाम, बोर्ड और क्लास चुनकर शुरू करो।","Choose your name, board and class to start.","Apna naam, board aur class chuno, phir shuru karo.")}</p>
  <form class="form" id="loginForm">
   <label>${L("बच्चे का नाम","Student name","Bachhe ka naam")}<input id="loginName" required maxlength="60" placeholder="Jaise Rahul Kumar" value="${profile?esc(profile.name):""}"></label>
   <label>Board</label>
   <div class="chips">${BOARDS.map(b=>`<button type="button" class="${loginBoard===b?"on":""}" onclick="setLoginBoard('${b}')">${b}</button>`).join("")}</div>
   <label>${L("क्लास","Class","Class")}<select id="loginClass">${CLASSES.map(c=>`<option ${profile&&profile.cls===c?"selected":""}>${c}</option>`).join("")}</select></label>
   <small class="muted">PG matlab Play Group — chhote bachcho ki class, Nursery se pehle.</small>
   <button class="btn primary wide" type="submit">${L("शुरू करो","Start","Shuru karo")}</button>
  </form>
  <button class="login-admin-link" onclick="showPage('admin')">Admin login</button>
 </div></div>`;
 $("#loginForm").addEventListener("submit",e=>{e.preventDefault();
  const name=$("#loginName").value.trim();if(!name)return;
  profile={name,board:loginBoard,cls:$("#loginClass").value};
  store.set("profile",profile);curPage="dashboard";render();refreshBackend();});
}
function studentLogout(){profile=null;store.set("profile",null);curPage="login";render()}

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
 <h1>Namaste, ${esc(profile.name.split(" ")[0])}</h1>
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
  <p class="muted">${notes.length} PDF · ${subjectsOf(profile.cls).length} subjects</p>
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
   <div class="chapter-main"><span class="chapter-label">${chapterLabel(i+1)}</span><strong>${esc(chapterTitle(ch))}</strong><small>${pdf?"PDF available hai":"Summary notes"}</small></div>
   <button class="btn outline small" onclick="openChapter(${i})">${L("पढ़ो","Read","Padho")}</button>
   ${pdf?`<a class="btn primary small" href="${esc(pdf.file_url)}" target="_blank" rel="noopener" download>PDF</a>`:""}
  </div>`}).join(""):`<div class="empty"><strong>Is subject ke chapter abhi nahi hain</strong></div>`}
 </div>
 <p class="source-note">${L("नोट्स अपने शब्दों में सारांश हैं, किताब की copy नहीं। सर PDF डालेंगे तो chapter के साथ PDF भी मिलेगा।","Notes are summaries in our own words, not a copy of the book. When sir uploads a PDF, it will appear with the chapter.","Notes apne shabdon mein summary hain, book ki copy nahi. Sir PDF dalenge to chapter ke saath PDF bhi milega.")}</p>`;
}
function openChapter(i){notesChapter={subject:notesSubject,index:i};showPage("reader")}
function renderReader(){
 if(!profile||!notesChapter){curPage="notes";renderNotes();return}
 const {subject,index}=notesChapter;
 const chapters=chaptersFor(profile.cls,subject,profile.board);
 const ch=chapters[index];if(!ch){curPage="notes";renderNotes();return}
 const pdf=noteForChapter(subject,ch.en);
 const notes=summaryNotes(profile.cls,subject,ch);
 $("#page-reader").innerHTML=`
 <button class="back" onclick="showPage('notes')">← ${L("सभी chapter","All chapters","Sab chapter")}</button>
 <article class="book-page reveal" id="printArea">
  <p class="eyebrow">${chapterLabel(index+1)} · ${esc(subName(subject))} · ${esc(classLabel(profile.cls))} · ${esc(profile.board)}</p>
  <h1><span class="reader-chapter-label">${chapterLabel(index+1)}:</span> ${esc(chapterTitle(ch))}</h1>
  ${lang!=="hi"&&ch.hi!==ch.en?`<p class="muted">${esc(ch.hi)}</p>`:""}
  <div class="diagram">${diagramSVG(subject)}</div>
  <h2>${L("मुख्य बातें","Main points","Main baatein")}</h2>
  <ul class="note-points">${notes.points.map(p=>`<li>${esc(p)}</li>`).join("")}</ul>
  <h2>${L("याद रखने वाले शब्द","Words to remember","Yaad rakhne wale shabd")}</h2>
  <div class="chips">${notes.terms.map(t=>`<span class="badge">${esc(t)}</span>`).join("")}</div>
  <h2>Revision checklist</h2>
  <ul class="note-points">${notes.revision.map(p=>`<li>${esc(p)}</li>`).join("")}</ul>
 </article>
 <div class="btn-row sticky-actions">
  ${pdf?`<a class="btn primary grow" href="${esc(pdf.file_url)}" target="_blank" rel="noopener" download>Sir ka PDF download karo</a>`:""}
  <button class="btn ${pdf?"outline":"primary"} grow" onclick="downloadNotesPDF()">Notes PDF download karo</button>
 </div>
 <div class="btn-row" style="margin-top:12px">
  ${index>0?`<button class="btn outline grow" onclick="openChapter(${index-1})">← ${L(`पिछला अध्याय ${index}`,`Previous Chapter ${index}`,`Pichla Chapter ${index}`)}</button>`:""}
  ${index<chapters.length-1?`<button class="btn outline grow" onclick="openChapter(${index+1})">${L(`अगला अध्याय ${index+2}`,`Next Chapter ${index+2}`,`Agla Chapter ${index+2}`)} →</button>`:""}
 </div>`;
}
function downloadNotesPDF(){toast("PDF ke liye Save/Print chuno");setTimeout(()=>window.print(),350)}

function renderTests(){
 if(!profile){curPage="login";renderLogin();return}
 const tests=myTests();
 $("#page-tests").innerHTML=pageHead(L("टेस्ट","Test","Test"),
  L("सिर्फ सर के लगाए टेस्ट यहाँ दिखेंगे।","Only tests set by sir will appear here.","Sirf sir ke lagaye test yahan dikhenge."))+
 (tests.length?`<div class="stack">${tests.map(t=>{
   const done=userAttempts().some(a=>a.testId===t.id);
   const qn=Array.isArray(t.questions)?t.questions.length:0;
   return`<article class="test-card2 reveal"><span class="badge ${t.status==="available"?"green":"amber"}">${t.status==="available"?"Shuru kar sakte ho":"Aane wala hai"}</span>
   <h3>${esc(t.title)}</h3><p class="muted">${esc(subName(t.subject))} · ${qn} sawal · ${t.duration_minutes||30} min${t.scheduled_at?" · "+fmtDate(t.scheduled_at):""}</p>
   ${t.syllabus?`<p>${esc(t.syllabus)}</p>`:""}
   ${t.status==="available"&&qn?`<button class="btn primary wide" onclick="startExam('${t.id}')">${done?"Phir se do":"Test shuru karo"}</button>`
    :`<button class="btn outline wide" disabled>Abhi shuru nahi hua</button>`}
   </article>`}).join("")}</div>`
 :`<div class="empty reveal"><strong>${L("सर ने अभी कोई टेस्ट नहीं लगाया","Sir has not set any test yet","Sir ne abhi koi test nahi lagaya")}</strong><p>Test lagega to yahan dikhega.</p></div>`);
}
function normQuestions(t){
 return (Array.isArray(t.questions)?t.questions:[]).map(q=>({
  q:q.q||q.question||"",options:q.options||q.choices||[],
  answer:Number(q.answer??q.correct??0)})).filter(q=>q.q&&q.options.length>=2);
}
function startExam(id){
 const t=myTests().find(x=>x.id===id);if(!t)return;
 const qs=normQuestions(t);if(!qs.length){toast("Is test mein sawal nahi hain");return}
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
 <div class="exam-top"><div><strong>${esc(exam.test.title)}</strong><small class="muted" style="display:block">Sawal ${exam.current+1}/${exam.questions.length} · ${answered} jawab diye</small></div>
 <div class="exam-timer" id="examClock">${fmtClock(exam.seconds)}</div></div>
 <article class="card reveal"><p class="q-text">${esc(q.q)}</p>
 <div class="stack">${q.options.map((o,i)=>`<button class="opt ${exam.answers[exam.current]===i?"sel":""}" onclick="pickAnswer(${i})"><b>${"ABCD"[i]||i+1}</b> ${esc(o)}</button>`).join("")}</div></article>
 <div class="palette" style="margin:14px 0">${exam.questions.map((_,i)=>`<button class="${exam.answers[i]>=0?"answered":""} ${i===exam.current?"current":""}" onclick="gotoQ(${i})">${i+1}</button>`).join("")}</div>
 <div class="btn-row">
  ${exam.current>0?`<button class="btn outline grow" onclick="gotoQ(${exam.current-1})">← Pichla</button>`:""}
  ${exam.current<exam.questions.length-1?`<button class="btn primary grow" onclick="gotoQ(${exam.current+1})">Agla →</button>`
   :`<button class="btn primary grow" onclick="confirmSubmit()">Submit karo</button>`}
 </div>
 ${exam.current<exam.questions.length-1?`<button class="btn outline wide" style="margin-top:10px" onclick="confirmSubmit()">Submit karo</button>`:""}`;
}
function pickAnswer(i){exam.answers[exam.current]=i;renderExam()}
function gotoQ(i){exam.current=i;renderExam();window.scrollTo({top:0,behavior:"smooth"})}
function openModal(h){$("#modalCard").innerHTML=h;$("#modal").hidden=false}
function closeModal(){$("#modal").hidden=true}
function confirmSubmit(){
 const answered=exam.answers.filter(a=>a>=0).length,total=exam.questions.length;
 openModal(`<h2>Submit kar dein?</h2><p>Jawab diye: <strong>${answered}/${total}</strong> · Bache: <strong>${total-answered}</strong></p>
 <div class="btn-row"><button class="btn outline grow" onclick="closeModal()">Wapas jao</button>
 <button class="btn primary grow" onclick="closeModal();submitExam(false)">Haan, submit karo</button></div>`);
}
function submitExam(auto){
 if(!exam)return;
 const qs=exam.questions;
 const score=qs.reduce((s,q,i)=>s+(exam.answers[i]===q.answer?1:0),0);
 attempts.unshift({testId:exam.test.id,title:exam.test.title,subject:exam.test.subject,
  name:profile.name,cls:profile.cls,board:profile.board,score,total:qs.length,
  answers:exam.answers.slice(),date:new Date().toISOString()});
 store.set("attempts",attempts);stopExam();curPage="results";render();
 toast(auto?"Samay khatm — test submit ho gaya":"Test submit ho gaya");
}
function renderResults(){
 if(!profile){curPage="login";renderLogin();return}
 const list=userAttempts();
 $("#page-results").innerHTML=pageHead(L("रिज़ल्ट","Result","Result"),"Tumhare diye test ka result yahan hai.")+
 (list.length?`<div class="stack">${list.map(a=>{const pct=a.total?Math.round(a.score/a.total*100):0;return`
  <article class="test-card2 reveal"><div class="score-hero"><div class="big">${a.score}/${a.total}</div><p>${pct}%</p></div>
  <h3>${esc(a.title)}</h3><p class="muted">${esc(subName(a.subject||""))} · ${fmtDate(a.date)}</p></article>`}).join("")}</div>`
 :`<div class="empty reveal"><strong>Abhi koi result nahi hai</strong><p>Sir ka test doge to result yahan aayega.</p></div>`);
}
function renderProfile(){
 if(!profile){curPage="login";renderLogin();return}
 $("#page-profile").innerHTML=pageHead(L("प्रोफ़ाइल","Profile","Profile"),"")+`
 <article class="card reveal"><div class="profile-head"><span class="big-avatar">${esc(profile.name.charAt(0).toUpperCase())}</span>
 <div><h2>${esc(profile.name)}</h2><p class="muted">${esc(profile.board)} · ${esc(classLabel(profile.cls))}</p></div></div>
 <form class="form" id="profileForm">
  <label>Naam<input id="pfName" value="${esc(profile.name)}" required maxlength="60"></label>
  <label>Board<select id="pfBoard">${BOARDS.map(b=>`<option ${profile.board===b?"selected":""}>${b}</option>`).join("")}</select></label>
  <label>Class<select id="pfClass">${CLASSES.map(c=>`<option ${profile.cls===c?"selected":""}>${c}</option>`).join("")}</select></label>
  <button class="btn primary wide" type="submit">Save karo</button>
 </form></article>
 <div class="stack" style="margin-top:14px">
  <button class="btn outline wide" id="installBtn2" onclick="installApp()">App install karo</button>
  <button class="btn outline wide" onclick="studentLogout()">Logout / bachha badlo</button>
  <button class="login-admin-link" onclick="showPage('admin')">Admin login</button>
 </div>`;
 $("#profileForm").addEventListener("submit",e=>{e.preventDefault();
  profile={name:$("#pfName").value.trim(),board:$("#pfBoard").value,cls:$("#pfClass").value};
  store.set("profile",profile);notesSubject=null;render();toast("Save ho gaya");refreshBackend();});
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
    sessionStorage.setItem("mti-admin","1");adminTab="overview";renderAdmin();refreshBackend();
   }catch(ex){err.textContent=ex.message||"Login nahi hua. Email/password check karo."}});
  return;
 }
 const tabs=[["overview","Dashboard"],["announce","Suchna / Chutti"],["notes","Notes PDF"],["tests","Test banao"]];
 page.innerHTML=`<div class="admin-shell">
  <aside class="admin-side"><div class="admin-id"><img src="logo-mark.png" alt="" width="44" height="44"><div><strong>Mohit Sir</strong><small>Admin Panel</small></div><span class="admin-live">LIVE</span></div>
  <nav class="admin-nav">${tabs.map(([id,label])=>`<button class="${adminTab===id?"on":""}" onclick="adminGo('${id}')">${label}</button>`).join("")}</nav>
  <div class="admin-side-foot"><button onclick="showPage('${profile?"dashboard":"login"}')">Student app dekho</button>
  <button onclick="adminLogout()">Logout</button></div></aside>
  <div class="admin-main">${({overview:adminOverview,announce:adminAnnounce,notes:adminNotes,tests:adminTestsView}[adminTab]||adminOverview)()}</div>
 </div>`;
 bindAdminForms();
}
function adminHead(t,sub){return`<div class="admin-head"><div><h1>${t}</h1><p class="muted">${sub}</p></div></div>`}
function adminOverview(){
 return adminHead("Admin Dashboard","Suchna, notes PDF aur test — sab yahin se student tak jayega.")+`
 <div class="kpi-row">
  <div class="kpi"><strong>${announcements.length}</strong><small>Suchna</small></div>
  <div class="kpi"><strong>${notesFiles.length}</strong><small>Notes PDF</small></div>
  <div class="kpi"><strong>${adminTests.length}</strong><small>Test</small></div>
  <div class="kpi"><strong>${adminTests.filter(t=>t.status==="available").length}</strong><small>Live test</small></div>
 </div>
 <div class="grid2">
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
setTimeout(()=>{const s=$("#splash");if(s)s.classList.add("hide")},700);
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
