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
const SYL=window.MTI_SYLLABUS||{classes:["PG","LKG","UKG","Class 10"],boards:["CBSE","UP Board"],chapters:{},books:{},session:"2026-27"};
const CLASSES=SYL.classes, BOARDS=SYL.boards;
function classNum(c){return c==="PG"?-2:c==="LKG"?-1:c==="UKG"?0:parseInt(String(c).replace(/\D/g,""),10)||10}
function classLabel(c){return c==="PG"?"PG (Play Group)":c==="LKG"?"LKG (Lower Kindergarten)":c==="UKG"?"UKG (Upper Kindergarten)":c}
function subjectsOf(cls,board){const n=classNum(cls);
 if(n<=0)return["Hindi","English","Maths","Drawing","Rhymes"];
 if(n<=2)return["Hindi","English","Maths","EVS","Computer"];
 if(n<=5)return["Hindi","English","Maths","EVS","Computer","GK"];
 const core=["Hindi","English","Maths","Science","Social Science","Sanskrit","Computer"];
 if(board==="UP Board"&&n>=9)return core.concat(["Home Science","Commerce","Agriculture","Drawing"]);
 return core;}
const SUB_HI={Hindi:"हिंदी",English:"अंग्रेज़ी",Maths:"गणित",Science:"विज्ञान","Social Science":"सामाजिक विज्ञान",Sanskrit:"संस्कृत",Drawing:"चित्रकला",Rhymes:"कविताएँ",EVS:"पर्यावरण अध्ययन",Computer:"कंप्यूटर",GK:"सामान्य ज्ञान","Home Science":"गृह विज्ञान",Commerce:"वाणिज्य",Agriculture:"कृषि विज्ञान"};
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
let notesSubject=null, notesChapter=null, notesTab="notes";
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
 if(subject==="Maths")return`<svg ${c}><rect width="320" height="180" rx="16" fill="#e8f0ff"/><path d="M55 150 H285 M55 150 V30" stroke="#0b1e3a" stroke-width="4" stroke-linecap="round"/><path d="M70 135 C130 130 165 95 205 70 C235 52 260 45 278 42" fill="none" stroke="#0d4fd1" stroke-width="5" stroke-linecap="round"/><circle cx="130" cy="118" r="7" fill="#ff6b57"/><circle cx="205" cy="70" r="7" fill="#7fbf2a"/><text x="238" y="168" font-size="15" font-weight="700" fill="#0b1e3a">x</text><text x="38" y="40" font-size="15" font-weight="700" fill="#0b1e3a">y</text><text x="120" y="55" font-size="15" font-weight="700" fill="#0d4fd1">${L("आलेख","Graph","Graph")}</text></svg>`;
 if(subject==="Science"||subject==="EVS")return`<svg ${c}><rect width="320" height="180" rx="16" fill="#eef7d2"/><circle cx="70" cy="45" r="24" fill="#f2c94c"/><path d="M160 155 V85" stroke="#4d6b00" stroke-width="7"/><path d="M160 105 C120 105 105 80 108 58 C138 60 158 78 160 105Z" fill="#7fbf2a"/><path d="M160 95 C200 95 215 70 212 48 C182 50 162 68 160 95Z" fill="#a8d94e"/><path d="M95 158 H230" stroke="#8a5b00" stroke-width="7" stroke-linecap="round"/><text x="105" y="176" font-size="14" font-weight="700" fill="#0b1e3a">${L("धूप + पानी + हवा","Sunlight + Water + Air","Dhoop + Paani + Hawa")}</text></svg>`;
 if(subject==="Social Science")return`<svg ${c}><rect width="320" height="180" rx="16" fill="#e4eaf6"/><path d="M55 35 L125 22 L195 42 L268 28 V145 L195 158 L125 138 L55 150Z" fill="#fff" stroke="#0b1e3a" stroke-width="4"/><path d="M125 22 V138 M195 42 V158" stroke="#bcd4ff" stroke-width="4"/><circle cx="160" cy="88" r="13" fill="#ff6b57"/><path d="M160 101 L148 126 H172Z" fill="#ff6b57"/><text x="128" y="174" font-size="14" font-weight="700" fill="#0b1e3a">${L("मानचित्र / स्थान","Map / Place","Map / Jagah")}</text></svg>`;
 if(subject==="Computer")return`<svg ${c}><rect width="320" height="180" rx="16" fill="#e8f0ff"/><rect x="72" y="32" width="176" height="104" rx="12" fill="#0b1e3a"/><rect x="86" y="46" width="148" height="76" rx="8" fill="#fff"/><path d="M102 68 h70 M102 88 h105 M102 108 h48" stroke="#1769ff" stroke-width="7" stroke-linecap="round"/><path d="M130 156 h60 M160 136 v20" stroke="#0b1e3a" stroke-width="7" stroke-linecap="round"/></svg>`;
 if(["Hindi","English","Sanskrit","Rhymes"].includes(subject))
  return`<svg ${c}><rect width="320" height="180" rx="16" fill="#fff3d6"/><path d="M160 42 C130 25 92 24 58 36 V142 C92 130 130 131 160 148 C190 131 228 130 262 142 V36 C228 24 190 25 160 42Z" fill="#fff" stroke="#8a5b00" stroke-width="4"/><path d="M160 42 V148" stroke="#e8c66a" stroke-width="4"/><path d="M78 62 h58 M78 84 h58 M78 106 h42 M184 62 h58 M184 84 h58 M184 106 h42" stroke="#c9a44a" stroke-width="6" stroke-linecap="round"/></svg>`;
 return`<svg ${c}><rect width="320" height="180" rx="16" fill="#ffe9e5"/><circle cx="110" cy="78" r="42" fill="#ff6b57"/><rect x="178" y="38" width="82" height="82" rx="14" fill="#1769ff"/><path d="M82 152 L150 104 L218 152Z" fill="#b7e33d"/></svg>`;
}
/* Chapter-wise original diagrams: chapter title/topic dekhkar alag SVG banta hai.
   Kisi website/book ki image ya text copy nahi hai. */
function visualKind(subject,ch){
 const t=(ch.en+" "+ch.hi).toLowerCase();
 const has=(...ws)=>ws.some(w=>t.includes(w));
 if(subject==="Maths"){
  if(has("trigonometry","height","distance","त्रिकोणमिति"))return"trigonometry";
  if(has("mensuration","surface area","volume","area","perimeter","क्षेत्रफल","आयतन"))return"mensuration";
  if(has("fraction","decimal","rational","भिन्न","दशमलव"))return"fraction";
  if(has("triangle","circle","geometry","angle","line","quadrilateral","polygon","mensuration","area","perimeter","surface","volume","coordinate","त्रिभुज","वृत्त","ज्यामिति","कोण"))return"geometry";
  if(has("data","graph","statistics","pictograph","bar","आँकड़े","आलेख"))return"data";
  if(has("probability","chance","प्रायिकता"))return"probability";
  if(has("algebra","equation","polynomial","quadratic","linear","arithmetic progression","बीज","समीकरण","बहुपद"))return"algebra";
  if(has("number","integer","whole","real number","factor","multiple","संख्या","पूर्णांक","गुणनखंड"))return"number";
  return"geometry";
 }
 if(subject==="Science"||subject==="EVS"){
  if(has("cell","microorganism","bacteria","virus","कोशिका","सूक्ष्मजीव"))return"cell";
  if(has("food","nutrition","crop","farming","भोजन","पोषण","फसल"))return"food";
  if(has("heat","temperature","thermometer","ऊष्मा","ताप"))return"heat";
  if(has("sound","vibration","ध्वनि","कंपन"))return"sound";
  if(has("electric","circuit","current","magnet","विद्युत","परिपथ","चुंबक"))return"circuit";
  if(has("light","mirror","lens","reflection","refraction","प्रकाश","दर्पण","लेंस"))return"light";
  if(has("water","rain","river","जल","पानी","वर्षा","नदी"))return"water";
  if(has("earth","solar","moon","sun","planet","space","पृथ्वी","सूर्य","चंद्र","ग्रह"))return"space";
  if(has("body","health","disease","organ","human","शरीर","स्वास्थ्य","रोग"))return"body";
  if(has("matter","acid","base","salt","chemical","reaction","metal","carbon","atom","molecule","पदार्थ","अम्ल","क्षार","रासायनिक","धातु"))return"matter";
  if(has("force","motion","friction","pressure","sound","energy","बल","गति","घर्षण","दाब","ध्वनि","ऊर्जा"))return"force";
  return"plant";
 }
 if(subject==="Social Science"){
  if(has("river","mountain","climate","soil","forest","नदी","पर्वत","जलवायु","मिट्टी","वन"))return"geography";
  if(has("history","empire","kingdom","movement","revolt","ancient","medieval","modern","इतिहास","साम्राज्य","आंदोलन"))return"timeline";
  if(has("government","constitution","democracy","parliament","election","civics","सरकार","संविधान","लोकतंत्र","चुनाव"))return"civics";
  if(has("economy","market","industry","agriculture","resource","अर्थ","बाज़ार","उद्योग","कृषि","संसाधन"))return"economy";
  return"map";
 }
 if(subject==="Computer")return has("internet","network","web","online")?"network":"computer";
 if(["Hindi","English","Sanskrit"].includes(subject))return has("grammar","verb","noun","sentence","tense","व्याकरण","संज्ञा","क्रिया","वाक्य")?"grammar":"story";
 if(subject==="Drawing")return"art";
 if(subject==="GK")return"map";
 return"concept";
}
function chapterDiagramSVG(subject,ch,index){
 const kind=visualKind(subject,ch);
 const c=`viewBox="0 0 360 210" role="img" aria-label="${esc(chapterLabel(index+1)+" diagram")}"`;
 const bg={fraction:"#e8f0ff",geometry:"#e8f0ff",data:"#e8f0ff",probability:"#fff3d6",algebra:"#e8f0ff",number:"#e8f0ff",plant:"#eef7d2",water:"#e3f4ff",circuit:"#fff3d6",light:"#fff8db",space:"#e8ecff",body:"#ffe9e5",matter:"#eef7d2",force:"#ffe9e5",map:"#e4eaf6",timeline:"#fff3d6",civics:"#e8f0ff",economy:"#eef7d2",computer:"#e8f0ff",network:"#e8f0ff",grammar:"#fff3d6",story:"#fff3d6",art:"#ffe9e5",concept:"#e8f0ff",trigonometry:"#e8f0ff",mensuration:"#fff3d6",cell:"#eef7d2",food:"#fff3d6",heat:"#ffe9e5",sound:"#e8ecff",geography:"#e3f4ff"}[kind]||"#e8f0ff";
 const ink="#0b1e3a",blue="#1769ff",red="#ff6b57",green="#65a30d",gold="#d99a00";
 const T=(x,y,s,size=14,fill=ink,anchor="middle")=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="700" fill="${fill}">${esc(s)}</text>`;
 let art="";
 if(kind==="fraction")art=`<circle cx="105" cy="105" r="68" fill="#fff" stroke="${ink}" stroke-width="4"/><path d="M105 105 L105 37 A68 68 0 0 1 173 105Z" fill="${blue}"/><path d="M105 105 L173 105 A68 68 0 0 1 105 173Z" fill="#b7e33d"/><path d="M105 105 L105 173 A68 68 0 0 1 37 105Z" fill="${red}"/><path d="M205 62h120v34h-120zM205 62h60v34h-60zM205 118h120v34h-120zM205 118h40v34h-40z" fill="#fff" stroke="${ink}" stroke-width="3"/><rect x="205" y="62" width="60" height="34" fill="${blue}"/><rect x="205" y="118" width="40" height="34" fill="${red}"/>${T(235,50,"1/2")}${T(225,110,"1/3")}`;
 else if(kind==="geometry")art=`<path d="M45 165 L130 45 L215 165Z" fill="#dbeafe" stroke="${ink}" stroke-width="4"/><path d="M130 45 V165" stroke="${red}" stroke-width="3" stroke-dasharray="7 6"/>${T(130,35,"A")}${T(38,185,"B")}${T(222,185,"C")}${T(145,112,"h",15,red)}<circle cx="292" cy="105" r="52" fill="#fff" stroke="${ink}" stroke-width="4"/><path d="M292 105 L337 78" stroke="${blue}" stroke-width="4"/><circle cx="292" cy="105" r="5" fill="${red}"/>${T(318,82,"r",16,blue)}`;
 else if(kind==="data")art=`<path d="M55 175 H330 M55 175 V30" stroke="${ink}" stroke-width="4"/><rect x="82" y="112" width="38" height="63" fill="${blue}"/><rect x="145" y="72" width="38" height="103" fill="${red}"/><rect x="208" y="92" width="38" height="83" fill="#b7e33d"/><rect x="271" y="48" width="38" height="127" fill="${gold}"/>${T(101,102,"5")}${T(164,62,"9")}${T(227,82,"7")}${T(290,38,"12")}`;
 else if(kind==="probability")art=`<circle cx="180" cy="105" r="78" fill="#fff" stroke="${ink}" stroke-width="4"/><path d="M180 105 L180 27 A78 78 0 0 1 248 144Z" fill="${blue}"/><path d="M180 105 L248 144 A78 78 0 0 1 112 144Z" fill="${red}"/><path d="M180 105 L112 144 A78 78 0 0 1 180 27Z" fill="#b7e33d"/><path d="M180 12 l14 28 h-28Z" fill="${ink}"/><circle cx="180" cy="105" r="8" fill="#fff" stroke="${ink}" stroke-width="3"/>`;
 else if(kind==="algebra")art=`<path d="M180 35 V150 M70 70 H290" stroke="${ink}" stroke-width="6" stroke-linecap="round"/><path d="M70 70 L35 125 H105Z M290 70 L255 125 H325Z" fill="#dbeafe" stroke="${ink}" stroke-width="3"/><rect x="48" y="92" width="44" height="28" rx="6" fill="${blue}"/>${T(70,112,"x+3",15,"#fff")}${T(290,112,"7",18,red)}<path d="M135 178 h90" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>${T(180,165,"x = 4",18,blue)}`;
 else if(kind==="number")art=`<path d="M35 112 H330" stroke="${ink}" stroke-width="5" stroke-linecap="round"/><path d="M330 112 l-18-10 v20Z" fill="${ink}"/>${[-3,-2,-1,0,1,2,3].map((n,i)=>`<circle cx="${65+i*42}" cy="112" r="${n===0?9:7}" fill="${n===0?red:blue}"/>${T(65+i*42,145,String(n))}`).join("")}${T(180,70,L("ऋणात्मक ← 0 → धनात्मक","Negative ← 0 → Positive","Negative ← 0 → Positive"),16,blue)}`;
 else if(kind==="plant")art=`<circle cx="65" cy="48" r="27" fill="#f2c94c"/><path d="M92 62 L145 92 M65 82 V112 M38 62 L18 88" stroke="${gold}" stroke-width="5" stroke-linecap="round"/><path d="M180 182 V92" stroke="#4d6b00" stroke-width="8"/><path d="M180 122 C132 122 112 92 116 62 C152 64 176 88 180 122Z" fill="#7fbf2a"/><path d="M180 108 C228 108 248 78 244 48 C208 50 184 74 180 108Z" fill="#a8d94e"/><path d="M105 188 H260" stroke="#8a5b00" stroke-width="8" stroke-linecap="round"/><path d="M292 92 q28-28 48 0 q-20 28-48 0Z" fill="${red}"/><circle cx="326" cy="88" r="4" fill="#fff"/>${T(180,205,L("धूप + पानी + हवा","Sunlight + Water + Air","Dhoop + Paani + Hawa"),14)}`;
 else if(kind==="water")art=`<ellipse cx="105" cy="58" rx="58" ry="30" fill="#fff" stroke="${blue}" stroke-width="4"/><path d="M72 98 l-12 28 M112 98 l-12 28 M152 98 l-12 28" stroke="${blue}" stroke-width="5" stroke-linecap="round"/><path d="M35 168 C90 145 135 188 190 165 C245 142 290 182 335 160 V198 H35Z" fill="#7dd3fc"/><path d="M268 150 C250 105 278 72 315 55" fill="none" stroke="${red}" stroke-width="5" marker-end="url(#arr)"/><circle cx="318" cy="42" r="24" fill="#f2c94c"/>${T(105,64,L("बादल","Cloud","Badal"))}${T(180,190,L("वर्षा → जल","Rain → Water","Barish → Paani"))}`;
 else if(kind==="circuit")art=`<rect x="55" y="45" width="250" height="120" rx="14" fill="none" stroke="${ink}" stroke-width="5"/><rect x="82" y="88" width="18" height="36" fill="${ink}"/><rect x="106" y="96" width="10" height="20" fill="${red}"/>${T(99,145,"+",18,red)}<circle cx="245" cy="45" r="27" fill="#fff7ae" stroke="${gold}" stroke-width="5"/><path d="M232 32 l26 26 M258 32 l-26 26" stroke="${gold}" stroke-width="4"/><path d="M160 165 L205 132" stroke="${blue}" stroke-width="6" stroke-linecap="round"/><circle cx="160" cy="165" r="6" fill="${blue}"/><circle cx="212" cy="165" r="6" fill="${blue}"/>${T(245,92,L("बल्ब","Bulb","Bulb"))}${T(185,190,L("स्विच","Switch","Switch"))}`;
 else if(kind==="light")art=`<path d="M180 25 V185" stroke="${ink}" stroke-width="7"/><path d="M188 35 l18 14 M188 70 l18 14 M188 105 l18 14 M188 140 l18 14" stroke="#94a3b8" stroke-width="4"/><path d="M55 55 L180 105 L55 155" fill="none" stroke="${gold}" stroke-width="6"/><path d="M105 75 l-18-2 8 16 M105 135 l-18 2 8-16" fill="none" stroke="${gold}" stroke-width="5"/><path d="M80 105 H180" stroke="${red}" stroke-width="3" stroke-dasharray="7 6"/>${T(72,42,L("आपतित किरण","Incident ray","Aane wali ray"),13)}${T(72,180,L("परावर्तित किरण","Reflected ray","Wapas jaane wali ray"),13)}${T(232,110,L("दर्पण","Mirror","Mirror"))}`;
 else if(kind==="space")art=`<circle cx="82" cy="105" r="48" fill="#f2c94c"/><ellipse cx="205" cy="105" rx="128" ry="72" fill="none" stroke="${blue}" stroke-width="3" stroke-dasharray="8 7"/><circle cx="292" cy="72" r="27" fill="#38bdf8"/><path d="M275 62 q18-12 34 2 q-15 14-34-2Z" fill="#65a30d"/><circle cx="338" cy="42" r="12" fill="#cbd5e1"/>${T(82,112,L("सूर्य","Sun","Suraj"),15)}${T(292,118,L("पृथ्वी","Earth","Dharti"))}${T(338,72,L("चंद्रमा","Moon","Chaand"),12)}`;
 else if(kind==="body")art=`<circle cx="180" cy="38" r="24" fill="#ffd6c2" stroke="${ink}" stroke-width="3"/><path d="M180 62 V128 M112 88 L180 76 L248 88 M180 128 L138 190 M180 128 L222 190" stroke="${ink}" stroke-width="10" stroke-linecap="round"/><circle cx="163" cy="96" r="17" fill="${red}"/><circle cx="198" cy="96" r="17" fill="#fb7185"/><ellipse cx="180" cy="126" rx="24" ry="16" fill="${gold}"/>${T(112,96,L("फेफड़े","Lungs","Fefde"),13)}${T(248,126,L("पेट","Stomach","Pet"),13)}`;
 else if(kind==="matter")art=`${[0,1,2].map(i=>`<rect x="${35+i*112}" y="48" width="92" height="112" rx="12" fill="#fff" stroke="${ink}" stroke-width="3"/>`).join("")}${[62,88,114].map(x=>[78,108,138].map(y=>`<circle cx="${x}" cy="${y}" r="10" fill="${blue}"/>`).join("")).join("")}${[[170,82],[198,96],[222,78],[178,126],[210,132],[196,112]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="10" fill="${red}"/>`).join("")}${[[282,68],[318,92],[292,126],[326,142],[270,104]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="9" fill="${green}"/>`).join("")}${T(81,185,L("ठोस","Solid","Thos"))}${T(193,185,L("द्रव","Liquid","Drav"))}${T(305,185,L("गैस","Gas","Gas"))}`;
 else if(kind==="force")art=`<rect x="138" y="82" width="84" height="62" rx="10" fill="#dbeafe" stroke="${ink}" stroke-width="4"/><path d="M35 113 H128 M325 113 H232" stroke="${red}" stroke-width="7"/><path d="M128 113 l-20-12 v24Z M232 113 l20-12 v24Z" fill="${red}"/><path d="M85 168 H285" stroke="${ink}" stroke-width="5"/><path d="M105 168 l18 14 M155 168 l18 14 M205 168 l18 14 M255 168 l18 14" stroke="#94a3b8" stroke-width="4"/>${T(75,92,L("धक्का","Push","Dhakka"))}${T(285,92,L("खिंचाव","Pull","Khinchaav"))}${T(180,202,L("घर्षण","Friction","Gharsan"))}`;
 else if(kind==="timeline")art=`<path d="M35 112 H330" stroke="${ink}" stroke-width="6" stroke-linecap="round"/><path d="M330 112 l-18-10 v20Z" fill="${ink}"/>${[70,145,220,295].map((x,i)=>`<circle cx="${x}" cy="112" r="15" fill="${[blue,red,green,gold][i]}"/><path d="M${x} 97 V${i%2?62:48}" stroke="${ink}" stroke-width="3"/>${T(x,i%2?52:38,String(i+1),16)}`).join("")}${T(180,165,L("समय → घटनाएँ क्रम से","Time → events in order","Samay → ghatnayein order se"),15,blue)}`;
 else if(kind==="civics"||kind==="economy")art=`${[35,140,245].map((x,i)=>`<rect x="${x}" y="72" width="82" height="66" rx="14" fill="${["#dbeafe","#ffe4e0","#e7f6c5"][i]}" stroke="${ink}" stroke-width="3"/>`).join("")}<path d="M117 105 H132 M222 105 H237" stroke="${ink}" stroke-width="5"/><path d="M132 105 l-12-8 v16Z M237 105 l-12-8 v16Z" fill="${ink}"/>${kind==="civics"?T(76,110,L("नागरिक","Citizens","Nagarik"),13)+T(181,110,L("प्रतिनिधि","Representatives","Pratinidhi"),12)+T(286,110,L("सरकार","Government","Sarkar"),13):T(76,110,L("उत्पादन","Production","Utpadan"),13)+T(181,110,L("बाज़ार","Market","Bazaar"),13)+T(286,110,L("उपभोक्ता","Consumer","Upbhokta"),13)}`;
 else if(kind==="network")art=`<circle cx="180" cy="105" r="34" fill="${blue}"/>${T(180,112,"WWW",16,"#fff")}${[[65,48],[295,48],[65,165],[295,165]].map(p=>`<path d="M180 105 L${p[0]} ${p[1]}" stroke="#94a3b8" stroke-width="4"/><rect x="${p[0]-30}" y="${p[1]-22}" width="60" height="44" rx="9" fill="#fff" stroke="${ink}" stroke-width="3"/><circle cx="${p[0]}" cy="${p[1]}" r="7" fill="${red}"/>`).join("")}`;
 else if(kind==="computer")art=`${[25,140,255].map((x,i)=>`<rect x="${x}" y="72" width="82" height="66" rx="14" fill="${["#dbeafe","#fff3d6","#e7f6c5"][i]}" stroke="${ink}" stroke-width="3"/>`).join("")}<path d="M107 105 H132 M222 105 H247" stroke="${ink}" stroke-width="5"/><path d="M132 105 l-12-8 v16Z M247 105 l-12-8 v16Z" fill="${ink}"/>${T(66,110,"Input",15)}${T(181,110,"Process",15)}${T(296,110,"Output",15)}${T(180,175,L("कंप्यूटर का काम","How a computer works","Computer ka kaam"),15,blue)}`;
 else if(kind==="grammar")art=`<rect x="128" y="28" width="104" height="42" rx="12" fill="${blue}"/>${T(180,55,L("वाक्य","Sentence","Vaakya"),16,"#fff")}<path d="M180 70 L82 112 M180 70 V112 M180 70 L278 112" stroke="${ink}" stroke-width="4"/>${[[35,L("संज्ञा","Noun","Sangya")],[140,L("क्रिया","Verb","Kriya")],[245,L("विशेषण","Adjective","Visheshan")]].map((x,i)=>`<rect x="${x[0]}" y="112" width="82" height="48" rx="12" fill="${["#ffe4e0","#e7f6c5","#fff3d6"][i]}" stroke="${ink}" stroke-width="3"/>${T(x[0]+41,141,x[1],14)}`).join("")}`;
 else if(kind==="story")art=`<path d="M55 160 C110 80 160 150 205 82 C235 38 282 58 318 42" fill="none" stroke="${gold}" stroke-width="6" stroke-dasharray="10 8"/>${[[55,160,L("आरंभ","Beginning","Shuruaat")],[180,122,L("मध्य","Middle","Beech")],[318,42,L("अंत","End","Ant")]].map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="25" fill="${[blue,red,green][i]}"/>${T(p[0],p[1]+6,String(i+1),17,"#fff")}${T(p[0],p[1]+48,p[2],14)}`).join("")}`;
 else if(kind==="art")art=`<circle cx="82" cy="82" r="48" fill="${red}"/><rect x="155" y="35" width="92" height="92" rx="14" fill="${blue}"/><path d="M65 190 L180 128 L295 190Z" fill="#b7e33d"/><path d="M292 52 l10 24 26 3-19 17 6 25-23-14-23 14 6-25-19-17 26-3Z" fill="${gold}"/>`;
 else if(kind==="trigonometry")art=`<path d="M55 175 H320 M55 175 L290 45 V175Z" fill="#dbeafe" stroke="${ink}" stroke-width="4"/><path d="M255 175 v-35 h35" fill="none" stroke="${red}" stroke-width="4"/><path d="M105 175 A50 50 0 0 0 92 142" fill="none" stroke="${green}" stroke-width="4"/>${T(82,162,"θ",20,green)}${T(170,195,L("आधार","Base","Base"))}${T(312,115,L("लंब","Height","Height"),13)}${T(165,92,L("कर्ण","Hypotenuse","Hypotenuse"),13,blue)}`;
 else if(kind==="mensuration")art=`<path d="M85 70 L185 35 L285 70 L185 105Z" fill="#dbeafe" stroke="${ink}" stroke-width="4"/><path d="M85 70 V150 L185 185 V105 M285 70 V150 L185 185" fill="#fff" stroke="${ink}" stroke-width="4"/><path d="M85 150 L185 185 L285 150" fill="#e7f6c5" stroke="${ink}" stroke-width="3"/>${T(185,78,"l × b",16,blue)}${T(300,120,"h",16,red)}${T(185,205,L("आयतन = l × b × h","Volume = l × b × h","Volume = l × b × h"),14)}`;
 else if(kind==="cell")art=`<ellipse cx="180" cy="105" rx="135" ry="78" fill="#e7f6c5" stroke="${green}" stroke-width="6"/><circle cx="180" cy="105" r="38" fill="#c4b5fd" stroke="${ink}" stroke-width="3"/><circle cx="180" cy="105" r="15" fill="${red}"/>${[[95,70],[265,68],[105,145],[260,145],[180,48]].map(q=>`<circle cx="${q[0]}" cy="${q[1]}" r="13" fill="#f2c94c" stroke="${ink}" stroke-width="2"/>`).join("")}${T(180,110,L("केंद्रक","Nucleus","Nucleus"),13,"#fff")}${T(180,205,L("कोशिका झिल्ली","Cell membrane","Cell membrane"),13)}`;
 else if(kind==="food")art=`<path d="M55 155 H305" stroke="#8a5b00" stroke-width="8" stroke-linecap="round"/>${[90,150,210,270].map(x=>`<path d="M${x} 155 V82" stroke="${green}" stroke-width="6"/><ellipse cx="${x}" cy="62" rx="18" ry="30" fill="#f2c94c" stroke="${gold}" stroke-width="3"/><path d="M${x} 120 C${x-34} 118 ${x-42} 96 ${x-38} 82 C${x-14} 84 ${x-2} 98 ${x} 120Z" fill="#7fbf2a"/>`).join("")}<circle cx="52" cy="42" r="24" fill="#f2c94c"/>${T(180,192,L("फसल → भोजन","Crop → Food","Fasal → Khana"),15,blue)}`;
 else if(kind==="heat")art=`<rect x="160" y="25" width="34" height="125" rx="17" fill="#fff" stroke="${ink}" stroke-width="4"/><rect x="170" y="70" width="14" height="82" fill="${red}"/><circle cx="177" cy="165" r="28" fill="${red}" stroke="${ink}" stroke-width="4"/>${[45,75,105,135].map(y=>`<path d="M205 ${y} h28" stroke="${ink}" stroke-width="3"/>`).join("")}${T(275,80,"°C",22,red)}${T(95,105,L("तापमान","Temperature","Temperature"),14)}`;
 else if(kind==="sound")art=`<path d="M55 75 L105 55 V155 L55 135Z" fill="${blue}"/><rect x="35" y="92" width="24" height="28" rx="6" fill="${ink}"/>${[0,1,2].map(i=>`<path d="M${135+i*48} 55 A62 62 0 0 1 ${135+i*48} 155" fill="none" stroke="${[red,gold,green][i]}" stroke-width="7" stroke-linecap="round"/>`).join("")}${T(215,195,L("ध्वनि तरंगें","Sound waves","Sound waves"),15,blue)}`;
 else if(kind==="geography")art=`<path d="M25 165 L105 55 L160 125 L225 38 L335 165Z" fill="#dbeafe" stroke="${ink}" stroke-width="4"/><path d="M225 38 L198 78 L225 92 L252 78Z" fill="#fff"/><path d="M160 125 C185 150 150 168 180 195" fill="none" stroke="${blue}" stroke-width="8" stroke-linecap="round"/><circle cx="315" cy="42" r="24" fill="#f2c94c"/>${T(105,190,L("पर्वत","Mountain","Pahad"),13)}${T(255,190,L("नदी","River","Nadi"),13,blue)}`;
 else art=`<circle cx="180" cy="105" r="42" fill="${blue}"/>${T(180,112,chapterLabel(index+1),15,"#fff")}${[[65,48],[295,48],[65,165],[295,165]].map((p,i)=>`<path d="M180 105 L${p[0]} ${p[1]}" stroke="#94a3b8" stroke-width="4"/><circle cx="${p[0]}" cy="${p[1]}" r="27" fill="${[red,green,gold,blue][i]}"/>${T(p[0],p[1]+6,String(i+1),17,"#fff")}`).join("")}`;
 let seed=0;for(const ch2 of (subject+"|"+ch.en+"|"+index))seed=(seed*33+ch2.charCodeAt(0))>>>0;
 const dots=Array.from({length:7},(_,i)=>`<circle cx="${24+((seed*(i+3))%312)}" cy="${20+((seed*(i+7))%150)}" r="${3+(i%3)*2}" fill="${[blue,red,green,gold][(seed+i)%4]}" opacity=".5"/>`).join("");
 const stripCols=["#0b1e3a","#14532d","#7c2d12","#312e81","#831843"];
 const strip=stripCols[seed%stripCols.length];
 const ttl=chapterTitle(ch);const ttlShort=ttl.length>34?ttl.slice(0,33)+"…":ttl;
 return`<svg ${c}><defs><marker id="arr" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L7 3 L0 6Z" fill="${red}"/></marker></defs><rect width="360" height="210" rx="18" fill="${bg}"/>${dots}<g transform="translate(14,-8) scale(0.92)">${art}</g><rect x="0" y="182" width="360" height="28" fill="${strip}"/><text x="180" y="201" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">${esc(chapterLabel(index+1))} · ${esc(ttlShort)}</text><circle cx="330" cy="30" r="20" fill="${ink}"/><text x="330" y="37" text-anchor="middle" font-size="16" font-weight="800" fill="#fff">${index+1}</text></svg>`;
}
function topicHash(str){let h=0;for(const c of String(str))h=(h*33+c.charCodeAt(0))>>>0;return h}
/* Dusra diagram har chapter ka apna: chapter ke asli shabd (definitions/main points)
   label bante hain, layout aur rang chapter ke naam se badalte hain — ek hi diagram sab mein nahi. */
function topicMapSVG(subject,ch,index,notes){
 const c=`viewBox="0 0 360 210" role="img" aria-label="${esc(chapterLabel(index+1)+" topic diagram")}"`;
 const title=chapterTitle(ch);
 const words=((notes.defs||[]).map(d=>d[0]).filter(Boolean).length>=3?(notes.defs||[]).map(d=>d[0]):(notes.points||[]).map(x=>String(x).split(/[.,;:]/)[0])).slice(0,5);
 const labels=(words.length?words:[title]).map(w=>{w=String(w).replace(/\s*\([^)]*\)/g,"").trim();return w.length>17?w.slice(0,16)+"…":w});
 const h=topicHash(subject+"|"+ch.en+"|"+index);
 const layout=h%4;
 const palettes=[["#ff6b57","#65a30d","#d99a00","#1769ff","#7c3aed"],["#0ea5e9","#f59e0b","#22c55e","#ef4444","#6366f1"],["#db2777","#0891b2","#65a30d","#ea580c","#2563eb"],["#059669","#7c3aed","#dc2626","#d97706","#0284c7"]];
 const cols=palettes[h%palettes.length];
 const bgs=["#eef4ff","#fff7e6","#eef7d2","#ffeef2","#e6f7ff"];
 const bg=bgs[h%bgs.length];
 const T=(x,y,t,size=12,fill="#0b1e3a",w=700)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="${w}" fill="${fill}">${esc(t)}</text>`;
 const short=title.length>26?title.slice(0,25)+"…":title;
 let art="";
 if(layout===0){ /* radial */
  const pts=[[62,46],[298,46],[62,168],[298,168],[180,34]];
  art=labels.map((w,i)=>{const q=pts[i%pts.length];return`<path d="M180 112 L${q[0]} ${q[1]}" stroke="#94a3b8" stroke-width="3.5"/><rect x="${q[0]-52}" y="${q[1]-17}" width="104" height="34" rx="17" fill="${cols[i%cols.length]}"/>${T(q[0],q[1]+4,w,10,"#fff",800)}`}).join("")
   +`<circle cx="180" cy="112" r="42" fill="#0b1e3a"/>${T(180,106,chapterLabel(index+1),13,"#fff",800)}${T(180,126,short.slice(0,14),9,"#b7e33d",700)}`;
 }else if(layout===1){ /* chain steps */
  art=T(180,30,short,14,"#0b1e3a",800)+labels.map((w,i)=>{const x=38+i*62;return`${i?`<path d="M${x-14} 112 H${x-2}" stroke="#0b1e3a" stroke-width="4"/><path d="M${x} 112 l-10-6 v12Z" fill="#0b1e3a"/>`:""}<circle cx="${x+24}" cy="88" r="21" fill="${cols[i%cols.length]}"/>${T(x+24,95,String(i+1),16,"#fff",800)}<rect x="${x-6}" y="122" width="60" height="52" rx="10" fill="#fff" stroke="${cols[i%cols.length]}" stroke-width="3"/>${T(x+24,144,w.slice(0,11),10)}${T(x+24,160,w.slice(11,22),10)}`}).join("");
 }else if(layout===2){ /* pyramid */
  const rows=[[180,42],[118,102],[242,102],[72,164],[180,164],[288,164]];
  art=`<path d="M180 18 L332 192 H28Z" fill="#ffffff88" stroke="#0b1e3a" stroke-width="3"/>`
   +labels.map((w,i)=>{const q=rows[i%rows.length];return`<rect x="${q[0]-50}" y="${q[1]-15}" width="100" height="30" rx="15" fill="${cols[i%cols.length]}"/>${T(q[0],q[1]+4,w.slice(0,18),10,"#fff",800)}`}).join("")
   +T(180,206,short,11,"#0b1e3a",800);
 }else{ /* cycle */
  const pts=[[180,38],[292,92],[248,172],[112,172],[68,92]];
  art=`<circle cx="180" cy="108" r="74" fill="none" stroke="#94a3b8" stroke-width="4" stroke-dasharray="9 7"/>`
   +labels.map((w,i)=>{const q=pts[i%pts.length];return`<circle cx="${q[0]}" cy="${q[1]}" r="30" fill="${cols[i%cols.length]}"/>${T(q[0],q[1]-2,String(i+1),14,"#fff",800)}${T(q[0],q[1]+14,w.slice(0,13),9,"#fff",700)}`}).join("")
   +T(180,104,chapterLabel(index+1),13,"#0b1e3a",800)+T(180,124,short.slice(0,20),10,"#1769ff",700);
 }
 return`<svg ${c}><rect width="360" height="210" rx="18" fill="${bg}"/>${art}</svg>`;
}
function chapterVisuals(subject,ch,index,notes){
 const legend=((notes.defs&&notes.defs.length?notes.defs.map(d=>d[0]):notes.points)||[]).slice(0,4);
 return`<section class="chapter-visuals" aria-label="${esc(L("अध्याय के चित्र","Chapter images","Chapter ki images"))}">
  <h2>${L("चित्र से समझो","Understand with pictures","Image se samjho")}</h2>
  <div class="visual-grid">
   <figure class="visual-card">${chapterDiagramSVG(subject,ch,index)}<figcaption>${esc(chapterLabel(index+1))} · ${esc(chapterTitle(ch))} — ${L("नाम सहित diagram","Labelled diagram","Label wala diagram")}</figcaption></figure>
   <figure class="visual-card">${topicMapSVG(subject,ch,index,notes)}<figcaption>${esc(chapterTitle(ch))} — ${L("इस अध्याय के मुख्य शब्द","Key words of this chapter","Is chapter ke main shabd")}</figcaption></figure>
  </div>
  ${legend.length?`<ol class="visual-legend">${legend.map(x=>`<li>${esc(String(x).slice(0,110))}</li>`).join("")}</ol>`:""}
 </section>`;
}
function detailedNotes(cls,subject,ch){
 const title=ch.en,hi=ch.hi,text=(title+" "+hi).toLowerCase();
 const topics=(window.MTI_NOTE_TOPICS||[]).filter(t=>!t.s||t.s.includes(subject));
 const scored=[];
 for(const t of topics){
  try{const m=text.match(new RegExp(t.k,"i"));if(m)scored.push({t,len:(t.k||"").length})}catch(e){}
 }
 scored.sort((a,b)=>b.len-a.len);
 const n=classNum(cls);
 const picked=scored.slice(0,n<=5?1:2).map(x=>x.t);
 const junior=n<=5;
 if(picked.length){
  const loc=t=>t[lang]||t.hg||t;
  const paras=picked.flatMap(t=>loc(t).paras||(loc(t).about?[loc(t).about]:[]));
  const defs=picked.flatMap(t=>loc(t).defs||[]);
  const points=picked.flatMap(t=>loc(t).points||[]);
  const formulas=picked.flatMap(t=>loc(t).formulas||[]);
  const examples=picked.flatMap(t=>loc(t).examples||[]);
  const qa=picked.flatMap(t=>loc(t).qa||[]);
  const mistakes=picked.flatMap(t=>loc(t).mistakes||[]);
  return{paras,about:paras.join("\n\n"),defs,points,formulas,examples,qa,mistakes,matched:true,
   mcq:mcqFor(defs,points),
   revision:revisionFor(subject,title,junior),
   practice:practiceFor(subject,title,defs)};
 }
 /* Fallback: chapter ke naam ke saath poora study-notes dhacha, apne shabdon mein */
 const fb=fallbackNotes(cls,subject,ch,junior);
 fb.matched=false;
 return fb;
}
/* MCQ: sirf sawal aur options dikhenge — sahi jawab/tick nahi rakha gaya hai */
function mcqFor(defs,points){
 const pool=(defs||[]).filter(d=>d[0]&&d[1]);
 if(pool.length<2)return[];
 const hash=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h};
 const qText=term=>L(`"${term}" किसे कहते हैं?`,`What is "${term}"?`,`"${term}" kise kehte hain?`);
 return pool.slice(0,6).map((d,i)=>{
  const others=pool.filter((x,j)=>j!==i).map(x=>x[1]);
  const opts=[d[1],...others.slice(0,3)];
  const seed=hash(d[0]+d[1]);
  const shuffled=opts.map((o,j)=>({o,k:hash(seed+"-"+j)})).sort((a,b)=>a.k-b.k).map(x=>x.o);
  return{q:qText(d[0]),options:shuffled};
 }).filter(m=>m.options.length>=2);
}
function revisionFor(subject,title,junior){
 if(lang==="en"){
  if(junior)return["Read the chapter aloud once more","Write the difficult words in your copy and learn them","Tell the chapter's main points to your parents or a friend","Understand it by drawing a picture or an example"];
  const base=[`Write the main points of "${title}" in your copy without looking`,
   "Say the definitions in your own words",
   "Solve the examples yourself again",
   "Read the common-mistakes list so you do not repeat those mistakes"];
  if(subject==="Maths")base.push("Write all formulas on one page and revise for 5 minutes daily");
  if(subject==="Science")base.push("Draw the diagram once yourself with labels");
  if(["Hindi","English","Sanskrit"].includes(subject))base.push("Write the summary in 5-6 lines in your own words");
  if(subject==="Social Science")base.push("Learn important names, places and years separately");
  return base;
 }
 if(lang==="hi"){
  if(junior)return["अध्याय को एक बार फिर ज़ोर से पढ़ो","मुश्किल शब्द कॉपी में लिखकर याद करो","मम्मी-पापा या दोस्त को अध्याय की बातें सुनाओ","चित्र या उदाहरण बनाकर समझो"];
  const base=[`"${title}" के मुख्य बिंदु बिना देखे कॉपी में लिखो`,
   "परिभाषाएँ अपने शब्दों में बोलकर देखो",
   "उदाहरण दोबारा खुद हल करके देखो",
   "गलतियों वाली सूची पढ़कर वही गलती दोबारा न करो"];
  if(subject==="Maths")base.push("सूत्र एक पेज पर लिखकर रोज़ 5 मिनट दोहराओ");
  if(subject==="Science")base.push("चित्र (diagram) नाम के साथ एक बार खुद बनाओ");
  if(["Hindi","English","Sanskrit"].includes(subject))base.push("पाठ का सार 5-6 पंक्तियों में अपने शब्दों में लिखो");
  if(subject==="Social Science")base.push("महत्त्वपूर्ण नाम, जगह और साल अलग से याद करो");
  return base;
 }
 if(junior)return["Chapter ko ek baar phir zor se padho","Mushkil shabd copy mein likhkar yaad karo","Mummy-papa ya dost ko chapter ki baatein sunao","Drawing ya example banakar samjho"];
 const base=[`"${title}" ke main points bina dekhe copy mein likho`,
  "Definitions apne shabdon mein bolkar dekho",
  "Examples dobara khud hal karke dekho",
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
  else qs.push("Make 3 exam questions from this chapter yourself.");
  return qs;
 }
 if(lang==="hi"){
  const qs=[`"${title}" अध्याय की सबसे मुख्य बात अपने शब्दों में लिखो।`];
  (defs||[]).slice(0,3).forEach(d=>qs.push(`"${d[0]}" किसे कहते हैं? उदाहरण के साथ समझाओ।`));
  if(subject==="Maths")qs.push("इस अध्याय के सूत्र लिखो और एक सवाल खुद बनाकर हल करो।");
  else if(subject==="Science")qs.push("इस अध्याय का चित्र बनाकर उसके हिस्सों के नाम लिखो।");
  else if(["Hindi","English","Sanskrit"].includes(subject))qs.push("पाठ का सार और उससे मिली सीख अपने शब्दों में लिखो।");
  else qs.push("इस अध्याय से परीक्षा में आने वाले 3 सवाल खुद बनाओ।");
  return qs;
 }
 const qs=[`"${title}" chapter ki sabse main baat apne shabdon mein likho.`];
 (defs||[]).slice(0,3).forEach(d=>qs.push(`"${d[0]}" kise kehte hain? Example ke saath samjhao.`));
 if(subject==="Maths")qs.push("Is chapter ke formula likho aur ek sawal khud banakar hal karo.");
 else if(subject==="Science")qs.push("Is chapter ka diagram banakar uske hisso ke naam likho.");
 else if(["Hindi","English","Sanskrit"].includes(subject))qs.push("Path ka saar aur usse mili seekh apne shabdon mein likho.");
 else qs.push("Is chapter se exam mein aane wale 3 sawal khud banao.");
 return qs;
}
function fallbackNotes(cls,subject,ch,junior){
 const title=ch.en,hi=ch.hi;
 const name=lang==="hi"?hi:title;
 const T={
 Maths:{
  en:{paras:[`This chapter is about "${name}". Every Maths chapter becomes easy when you learn it in three steps: first the meaning of the new words, then the rule or formula, and finally enough practice. If you only memorise formulas without understanding what they mean, questions that look slightly different will stop you in the exam. So read this chapter slowly, underline every new term, and write its meaning in your own words in your copy.`,
   `After the meanings are clear, look at the rule carefully and ask yourself why it works. A good way is to test the rule on a very small, easy number first. When the small example works, try the book's examples one by one, covering the solution with your hand and solving on your own before you check. Always write the given values in a separate line, choose the formula, put the values in, and solve step by step without skipping steps, because most marks are lost in skipped steps, not in the final answer.`,
   `In the last stage, practise mixed questions and check every answer by working backwards or by estimating whether the answer can really be that big or that small. Write the unit — cm, m, kg, rupees — with every answer. Keep one page in your copy only for this chapter's formulas and revise it for five minutes daily; within a week the whole chapter will feel easy and you will be ready for the test.`],
   defs:[["Given","The information already provided in the question"],["Formula","The rule used to find the answer"],["Check","Verifying the answer by working backwards"]],
   points:["First learn every new word and its meaning; do not start questions without understanding the meaning.","Understand every rule with one easy example, then move to harder questions.","After reading a question, write the given values in a separate line.","Decide which formula fits by reading the words of the question carefully.","Solve step by step; never do two things in one step.","Always write the unit (cm, m, kg, rupees) with the answer.","At the end, estimate whether such a big or small answer is really possible."],
   examples:[["Method","Question → Write the given values → Choose the formula → Put in the values → Solve → Check. Do every question in this order."]],
   qa:[["How should I start any question of this chapter?","First read the question slowly and write down what is given and what has to be found. Then decide which rule or formula connects the two. Only after that put in the numbers and solve step by step. Starting with numbers before understanding is the most common reason for wrong answers."],
    ["Why is checking the answer important?","Checking catches small calculation slips that cost full marks. You can check by working backwards, by estimating the size of the answer, or by solving with a second method. If both ways give the same answer, you can be confident."],
    ["What should I do if I forget a formula in the exam?","Do not panic. Recall one easy example where the formula was used and rebuild the rule from it. Writing the meanings of the terms often brings the formula back. This is why understanding matters more than memorising."],
    ["How much practice is enough for this chapter?","Solve the book examples yourself first, then at least ten mixed questions without looking at solutions. When you can solve a new question of the same type in one try, the chapter is ready. Revise the formula page daily for five minutes."],
    ["Why do we write units with answers?","The unit tells what the number means — length, weight, money or area. An answer without a unit is incomplete and can lose marks even when the number is correct. Always match the unit to what the question asked."]],
   mistakes:["Putting numbers in without learning the formula","Skipping middle steps, so the mistake cannot be found later","Forgetting to write the unit"]},
  hi:{paras:[`इस अध्याय का विषय है "${name}"। गणित का हर अध्याय तीन चरणों में आसान हो जाता है — पहले नए शब्दों का अर्थ, फिर नियम या सूत्र, और अंत में पर्याप्त अभ्यास। यदि आप अर्थ समझे बिना केवल सूत्र रटेंगे, तो परीक्षा में थोड़ा-सा बदला हुआ प्रश्न आपको रोक देगा। इसलिए इस अध्याय को धीरे-धीरे पढ़िए, हर नए शब्द को रेखांकित कीजिए और उसका अर्थ अपने शब्दों में copy में लिखिए।`,
   `अर्थ स्पष्ट हो जाने के बाद नियम को ध्यान से देखिए और स्वयं से पूछिए कि यह नियम काम क्यों करता है। अच्छा तरीका है कि पहले नियम को किसी बहुत छोटे और आसान अंक पर जाँचिए। जब छोटा उदाहरण सही हो जाए, तो किताब के उदाहरण एक-एक करके स्वयं हल कीजिए — हल को हाथ से ढककर पहले खुद कीजिए, फिर मिलाइए। हर प्रश्न में दी गई जानकारी अलग पंक्ति में लिखिए, सूत्र चुनिए, मान रखिए और चरण-दर-चरण हल कीजिए; चरण छोड़ने से ही सबसे अधिक अंक कटते हैं।`,
   `अंतिम चरण में मिले-जुले प्रश्नों का अभ्यास कीजिए और हर उत्तर को उल्टी गणना से या अनुमान से जाँचिए कि उत्तर सचमुच इतना बड़ा या छोटा हो सकता है या नहीं। हर उत्तर के साथ इकाई — cm, m, kg, रुपये — अवश्य लिखिए। Copy में एक पेज केवल इस अध्याय के सूत्रों के लिए रखिए और रोज़ पाँच मिनट दोहराइए; एक सप्ताह में पूरा अध्याय आसान लगने लगेगा।`],
   defs:[["दिया गया (Given)","प्रश्न में पहले से दी गई जानकारी"],["सूत्र","वह नियम जिससे उत्तर निकलता है"],["जाँच","उत्तर को उल्टा करके सत्यापित करना"]],
   points:["पहले हर नया शब्द और उसका अर्थ समझिए; अर्थ समझे बिना प्रश्न शुरू मत कीजिए।","हर नियम को एक आसान उदाहरण से समझिए, फिर कठिन प्रश्नों पर जाइए।","प्रश्न पढ़कर दी गई जानकारी अलग पंक्ति में लिखिए।","प्रश्न के शब्द ध्यान से पढ़कर तय कीजिए कि कौन-सा सूत्र लगेगा।","चरण-दर-चरण हल कीजिए; एक चरण में दो काम मत कीजिए।","उत्तर के साथ इकाई (cm, m, kg, रुपये) अवश्य लिखिए।","अंत में अनुमान लगाइए कि इतना बड़ा या छोटा उत्तर संभव है या नहीं।"],
   examples:[["तरीका","प्रश्न → दी गई जानकारी लिखो → सूत्र चुनो → मान रखो → हल करो → जाँच करो। हर प्रश्न इसी क्रम में कीजिए।"]],
   qa:[["इस अध्याय का कोई भी प्रश्न कैसे शुरू करूँ?","पहले प्रश्न धीरे-धीरे पढ़िए और लिखिए कि क्या दिया गया है और क्या ज्ञात करना है। फिर तय कीजिए कि दोनों को कौन-सा नियम या सूत्र जोड़ता है। उसके बाद ही अंक रखकर चरण-दर-चरण हल कीजिए। समझे बिना अंकों से शुरू करना गलत उत्तर का सबसे आम कारण है।"],
    ["उत्तर की जाँच क्यों ज़रूरी है?","जाँच से छोटी गणना-भूलें पकड़ में आती हैं जिनसे पूरे अंक कट जाते हैं। आप उल्टी गणना से, उत्तर के आकार के अनुमान से, या दूसरी विधि से जाँच सकते हैं। दोनों तरीकों से एक ही उत्तर आए तो आत्मविश्वास पक्का होता है।"],
    ["परीक्षा में सूत्र भूल जाऊँ तो क्या करूँ?","घबराइए मत। वह आसान उदाहरण याद कीजिए जिसमें सूत्र लगा था और उसी से नियम दोबारा बनाइए। शब्दों के अर्थ लिखने से अक्सर सूत्र याद आ जाता है। इसीलिए समझना रटने से अधिक महत्त्वपूर्ण है।"],
    ["इस अध्याय के लिए कितना अभ्यास पर्याप्त है?","पहले किताब के उदाहरण स्वयं हल कीजिए, फिर बिना हल देखे कम से कम दस मिले-जुले प्रश्न कीजिए। जब उसी प्रकार का नया प्रश्न एक बार में हो जाए, तो अध्याय तैयार है। सूत्र वाला पेज रोज़ पाँच मिनट दोहराइए।"],
    ["उत्तर के साथ इकाई क्यों लिखते हैं?","इकाई बताती है कि अंक का अर्थ क्या है — लंबाई, भार, धन या क्षेत्रफल। बिना इकाई का उत्तर अधूरा होता है और अंक सही होने पर भी नंबर कट सकते हैं। इकाई हमेशा प्रश्न के अनुसार रखिए।"]],
   mistakes:["सूत्र सीखे बिना सीधे अंक रख देना","बीच के चरण छोड़ देना, फिर गलती पकड़ में नहीं आती","इकाई लिखना भूल जाना"]},
  hg:{paras:[`Is chapter ka topic hai "${name}". Maths ka har chapter teen hisso mein asaan ho jata hai — pehle naye shabdon ka matlab, phir niyam ya formula, aur aakhir mein khoob practice. Agar matlab samjhe bina sirf formula ratoge, to exam mein thoda sa badla hua sawal tumhe rok dega. Isliye chapter ko dheere-dheere padho, har naya shabd underline karo aur uska matlab apne shabdon mein copy mein likho.`,
   `Matlab saaf ho jane ke baad niyam ko dhyaan se dekho aur khud se poochho ki ye niyam kaam kyun karta hai. Achha tareeka hai pehle niyam ko kisi bahut chhote aur asaan number par jaanchna. Jab chhota example sahi ho jaye, to book ke examples ek-ek karke khud hal karo — hal ko haath se dhakkar pehle khud karo, phir milao. Har sawal mein given values alag line mein likho, formula chuno, values rakho aur step-by-step hal karo; step chhodne se hi sabse zyada number katte hain.`,
   `Aakhri hisse mein mile-jule sawalon ki practice karo aur har jawab ko ulti ginati se ya andaze se jaancho ki jawab sach mein itna bada ya chhota ho sakta hai ya nahi. Har jawab ke saath unit — cm, m, kg, rupaye — zaroor likho. Copy mein ek page sirf is chapter ke formulas ke liye rakho aur roz paanch minute dohrao; ek hafte mein poora chapter asaan lagne lagega.`],
   defs:[["Given","Sawal mein pehle se di gayi jaankari"],["Formula","Woh niyam jisse jawab nikalta hai"],["Check","Jawab ko ulta karke jaanchna"]],
   points:["Pehle har naya shabd aur uska matlab samjho; matlab samjhe bina sawal shuru mat karo.","Har niyam ko ek asaan example se samjho, phir mushkil sawalon par jao.","Sawal padhkar given values alag line mein likho.","Sawal ke shabd dhyaan se padhkar tay karo ki kaun sa formula lagega.","Step-by-step hal karo; ek step mein do kaam mat karo.","Jawab ke saath unit (cm, m, kg, rupaye) zaroor likho.","Aakhir mein andaza lagao ki itna bada ya chhota jawab ho sakta hai ya nahi."],
   examples:[["Tareeka","Sawal → Given likho → Formula chuno → Values rakho → Hal karo → Check karo. Har sawal isi order mein karo."]],
   qa:[["Is chapter ka koi bhi sawal kaise shuru karun?","Pehle sawal dheere-dheere padho aur likho ki kya diya gaya hai aur kya nikalna hai. Phir tay karo ki dono ko kaun sa niyam ya formula jodta hai. Uske baad hi number rakhkar step-by-step hal karo. Samjhe bina number se shuru karna galat jawab ki sabse aam wajah hai."],
    ["Jawab ki jaanch kyun zaroori hai?","Jaanch se chhoti calculation ki bhool pakad mein aati hai jisse poore number kat jate hain. Tum ulti ginati se, jawab ke size ke andaze se, ya dusre tareeke se jaanch sakte ho. Dono tareekon se ek hi jawab aaye to bharosa pakka hota hai."],
    ["Exam mein formula bhool jaun to kya karun?","Ghabrao mat. Woh asaan example yaad karo jisme formula laga tha aur usi se niyam dobara banao. Shabdon ke matlab likhne se aksar formula yaad aa jata hai. Isiliye samajhna ratne se zyada zaroori hai."],
    ["Is chapter ke liye kitni practice kaafi hai?","Pehle book ke examples khud hal karo, phir bina hal dekhe kam se kam das mile-jule sawal karo. Jab usi type ka naya sawal ek baar mein ho jaye, to chapter taiyaar hai. Formula wala page roz paanch minute dohrao."],
    ["Jawab ke saath unit kyun likhte hain?","Unit batati hai ki number ka matlab kya hai — lambai, wazan, paisa ya kshetrafal. Bina unit ka jawab adhoora hota hai aur number sahi hone par bhi marks kat sakte hain. Unit hamesha sawal ke hisaab se rakho."]],
   mistakes:["Formula seekhe bina seedha number rakh dena","Beech ke step chhod dena, phir galti pakad mein nahi aati","Unit likhna bhool jana"]}},
 Science:{
  en:{paras:[`This chapter is about "${name}". In Science, ask four questions about every topic: what happens, why it happens, how it happens step by step, and where we see it in daily life. If you can answer these four questions in your own words, you have understood the chapter; if you can only repeat the book's lines, the understanding is not yet complete. Read the chapter once fully, then read it again underlining the difficult words.`,
   `Write the definition of every difficult word in your own words, because examiners give marks for correct meaning, not for copied lines. Where there is a process, learn its steps in the correct order and understand what each step does. Draw the diagram yourself with neat labels — in Science, a labelled diagram often carries separate marks and also helps you remember the whole topic at a glance.`,
   `Finally, connect the chapter to daily life with one or two examples from your home, school or surroundings, and prepare the "why" questions specially, because they are asked most in exams. Revise by closing the book and speaking the main points aloud; wherever you stop, open the book only for that part. This way the chapter stays in memory for a long time.`],
   defs:[["Observation","Watching carefully and writing what you see"],["Process","Steps that happen one after another"],["Diagram","A drawing with the names of its parts written"]],
   points:["Read the whole chapter first and underline difficult words.","Write the definition of every difficult word in your own words.","Learn the steps of any process in the correct order.","Draw the diagram and label every part neatly — diagrams carry separate marks.","Connect the chapter with examples from daily life.","Prepare the 'why' questions specially."],
   examples:[["Method","What → Why → How → Example. Divide every topic into these four parts and it will stay in memory."]],
   qa:[["How should I learn the definitions of this chapter?","First understand the meaning, then write the definition in your own simple words and give one example with it. A definition with an example is remembered longer and earns better marks than a memorised line."],
    ["Why is the diagram important in Science?","A labelled diagram shows the parts and their positions clearly, carries separate marks in the exam, and helps you recall the whole process quickly during revision. Always draw it yourself once instead of only looking at it."],
    ["How do I prepare 'why' questions?","For every fact in the chapter, ask why it happens and find the reason in the text. Write the reason in two or three lines in your own words. Most long-answer questions in Science are built on these reasons."],
    ["What is the best way to revise this chapter?","Close the book and speak the main points aloud in order. Wherever you get stuck, open the book only for that part and read it again. Repeat after two days; this spacing makes memory strong."],
    ["How is this chapter useful in daily life?","Look for the chapter's ideas in your home, kitchen, garden or school and note two examples. Examiners often ask application questions, and your own examples make such answers easy and original."]],
   mistakes:["Only memorising without understanding the meaning","Not labelling the diagram","Leaving out important words in definitions"]},
  hi:{paras:[`इस अध्याय का विषय है "${name}"। विज्ञान में हर विषय पर चार प्रश्न पूछिए — क्या होता है, क्यों होता है, चरण-दर-चरण कैसे होता है, और रोज़ के जीवन में यह कहाँ दिखाई देता है। यदि आप इन चारों प्रश्नों के उत्तर अपने शब्दों में दे सकते हैं, तो अध्याय समझ आ गया है; यदि केवल किताब की पंक्तियाँ दोहरा सकते हैं, तो समझ अभी अधूरी है। अध्याय को एक बार पूरा पढ़िए, फिर मुश्किल शब्दों को रेखांकित करते हुए दोबारा पढ़िए।`,
   `हर मुश्किल शब्द की परिभाषा अपने शब्दों में लिखिए, क्योंकि परीक्षक सही अर्थ के अंक देता है, नकल की पंक्तियों के नहीं। जहाँ कोई प्रक्रिया है, उसके चरण सही क्रम में सीखिए और समझिए कि हर चरण क्या करता है। Diagram नामों के साथ स्वयं बनाइए — विज्ञान में नाम सहित diagram के अलग अंक मिलते हैं और उससे पूरा विषय एक नज़र में याद भी हो जाता है।`,
   `अंत में अध्याय को घर, विद्यालय या आस-पास के एक-दो उदाहरणों से रोज़ के जीवन से जोड़िए, और "क्यों" वाले प्रश्न विशेष रूप से तैयार कीजिए, क्योंकि परीक्षा में वही सबसे अधिक पूछे जाते हैं। किताब बंद करके मुख्य बिंदु ज़ोर से बोलकर दोहराइए; जहाँ अटकें, केवल वही हिस्सा खोलकर पढ़िए। इस प्रकार अध्याय लंबे समय तक याद रहता है।`],
   defs:[["अवलोकन (Observation)","ध्यान से देखना और जो दिखा वह लिखना"],["प्रक्रिया (Process)","एक के बाद एक होने वाले चरण"],["Diagram","चित्र बनाकर उसके हिस्सों के नाम लिखना"]],
   points:["अध्याय पहले पूरा पढ़िए और मुश्किल शब्द रेखांकित कीजिए।","हर मुश्किल शब्द की परिभाषा अपने शब्दों में लिखिए।","किसी भी प्रक्रिया के चरण सही क्रम में सीखिए।","Diagram बनाकर हर हिस्से का नाम साफ़ लिखिए — diagram के अलग अंक मिलते हैं।","अध्याय को रोज़ के जीवन के उदाहरणों से जोड़िए।","'क्यों' वाले प्रश्न विशेष रूप से तैयार कीजिए।"],
   examples:[["तरीका","क्या → क्यों → कैसे → उदाहरण। हर विषय को इन चार हिस्सों में बाँटिए, याद पक्का होगा।"]],
   qa:[["इस अध्याय की परिभाषाएँ कैसे सीखूँ?","पहले अर्थ समझिए, फिर परिभाषा अपने सरल शब्दों में लिखिए और साथ में एक उदाहरण दीजिए। उदाहरण सहित परिभाषा अधिक समय तक याद रहती है और रटी हुई पंक्ति से अच्छे अंक दिलाती है।"],
    ["विज्ञान में diagram क्यों महत्त्वपूर्ण है?","नाम सहित diagram हिस्सों और उनकी स्थिति को स्पष्ट दिखाता है, परीक्षा में उसके अलग अंक मिलते हैं, और दोहराते समय पूरी प्रक्रिया शीघ्र याद आ जाती है। उसे केवल देखने के बजाय एक बार स्वयं अवश्य बनाइए।"],
    ["'क्यों' वाले प्रश्न कैसे तैयार करूँ?","अध्याय के हर तथ्य पर पूछिए कि ऐसा क्यों होता है और कारण पाठ में खोजिए। कारण को अपने शब्दों में दो-तीन पंक्तियों में लिखिए। विज्ञान के अधिकांश दीर्घ-उत्तरीय प्रश्न इन्हीं कारणों पर बनते हैं।"],
    ["इस अध्याय को दोहराने का सबसे अच्छा तरीका क्या है?","किताब बंद करके मुख्य बिंदु क्रम से ज़ोर से बोलिए। जहाँ अटकें, केवल वही हिस्सा खोलकर फिर पढ़िए। दो दिन बाद फिर दोहराइए; यह अंतराल स्मृति को मज़बूत करता है।"],
    ["यह अध्याय रोज़ के जीवन में कैसे उपयोगी है?","अध्याय के विचारों को अपने घर, रसोई, बगीचे या विद्यालय में खोजिए और दो उदाहरण नोट कीजिए। परीक्षक अक्सर अनुप्रयोग वाले प्रश्न पूछता है, और अपने उदाहरण ऐसे उत्तरों को आसान और मौलिक बनाते हैं।"]],
   mistakes:["अर्थ समझे बिना केवल रटना","Diagram में नाम न लिखना","परिभाषा में महत्त्वपूर्ण शब्द छोड़ देना"]},
  hg:{paras:[`Is chapter ka topic hai "${name}". Science mein har topic par chaar sawal poochho — kya hota hai, kyun hota hai, step-by-step kaise hota hai, aur roz ki zindagi mein ye kahan dikhta hai. Agar tum in chaaron sawalon ke jawab apne shabdon mein de sakte ho, to chapter samajh aa gaya hai; agar sirf book ki line dohra sakte ho, to samajh abhi adhoori hai. Chapter ko ek baar poora padho, phir mushkil shabd underline karte hue dobara padho.`,
   `Har mushkil shabd ki definition apne shabdon mein likho, kyunki examiner sahi matlab ke number deta hai, copy ki line ke nahi. Jahan koi process hai, uske steps sahi order mein seekho aur samjho ki har step kya karta hai. Diagram label ke saath khud banao — Science mein label wale diagram ke alag number milte hain aur usse poora topic ek nazar mein yaad bhi ho jata hai.`,
   `Aakhir mein chapter ko ghar, school ya aas-paas ke ek-do examples se roz ki zindagi se jodo, aur "kyun" wale sawal khaas taur par taiyaar karo, kyunki exam mein wahi sabse zyada poochhe jate hain. Book band karke main points zor se bolkar dohrao; jahan atko, sirf wahi hissa kholkar padho. Is tareeke se chapter lambe samay tak yaad rehta hai.`],
   defs:[["Observation","Dhyaan se dekhna aur jo dikha woh likhna"],["Process","Ek ke baad ek hone wale steps"],["Diagram","Tasveer banakar hisso ke naam likhna"]],
   points:["Chapter pehle poora padho aur mushkil shabd underline karo.","Har mushkil shabd ki definition apne shabdon mein likho.","Kisi bhi process ke steps sahi order mein seekho.","Diagram banakar har hisse ka naam saaf likho — diagram ke alag number milte hain.","Chapter ko roz ki zindagi ke examples se jodo.","'Kyun' wale sawal khaas taur par taiyaar karo."],
   examples:[["Tareeka","Kya → Kyun → Kaise → Example. Har topic ko in chaar hisso mein baanto, yaad pakka hoga."]],
   qa:[["Is chapter ki definitions kaise seekhun?","Pehle matlab samjho, phir definition apne asaan shabdon mein likho aur saath mein ek example do. Example ke saath wali definition zyada der yaad rehti hai aur rati hui line se achhe number dilati hai."],
    ["Science mein diagram kyun important hai?","Label wala diagram hisso aur unki jagah ko saaf dikhata hai, exam mein uske alag number milte hain, aur revision ke samay poora process jaldi yaad aa jata hai. Use sirf dekhne ke bajaye ek baar khud zaroor banao."],
    ["'Kyun' wale sawal kaise taiyaar karun?","Chapter ki har baat par poochho ki aisa kyun hota hai aur kaaran text mein dhoondho. Kaaran ko apne shabdon mein do-teen line mein likho. Science ke zyadatar bade sawal inhi kaaranon par bante hain."],
    ["Is chapter ko dohrane ka sabse achha tareeka kya hai?","Book band karke main points order mein zor se bolo. Jahan atko, sirf wahi hissa kholkar phir padho. Do din baad phir dohrao; ye gap yaad ko mazboot karta hai."],
    ["Ye chapter roz ki zindagi mein kaise kaam ka hai?","Chapter ki baaton ko apne ghar, rasoi, bagiche ya school mein dhoondho aur do example note karo. Examiner aksar istemal wale sawal poochhta hai, aur apne example aise jawabon ko asaan aur asli banate hain."]],
   mistakes:["Matlab samjhe bina sirf ratna","Diagram mein label na likhna","Definition mein important shabd chhod dena"]}}
 };
 const generic={
  en:{paras:[`This chapter is about "${name}". Read it first in full, without stopping, so that the whole idea becomes clear in your mind. Then read it a second time slowly, underlining difficult words and writing their meanings in your copy. Learning any chapter in this two-reading way is far better than memorising answers directly, because once the idea is clear, answers can be written in your own words for any form of question.`,
   `Next, divide the chapter into small parts and write the main point of each part in one or two lines. Note important names, terms and facts separately, and think about why each thing happens or why the writer says it. Wherever possible, connect the chapter with an example from daily life; such connections make memory strong and help in application questions in the exam.`,
   `Finally, prepare answers in points, practise writing the summary in five or six lines in your own words, and revise by speaking the main points aloud with the book closed. Repeat the revision after two days. If you follow this method for every chapter, revision before the exam becomes quick and you will not need to memorise anything at the last moment.`],
   defs:[["Main point","The most important idea of the chapter"],["Summary","The whole chapter in short, in your own words"]],
   points:["Read the chapter fully once to understand the whole idea.","Read again and underline difficult words; write their meanings.","Write the main point of each part in one or two lines.","Note important names, terms and facts separately.","Connect the chapter with a daily-life example.","Prepare answers in points and revise with the book closed."],
   examples:[["Method","Read → Word meanings → Main points → Summary → Revision. Prepare every chapter in this order."]],
   qa:[["How should I start studying this chapter?","Read it fully once without stopping so the whole idea becomes clear. Then read it again slowly, underlining difficult words and writing their meanings. Only after this should you look at questions and answers."],
    ["How do I write a good answer from this chapter?","Write in points, begin with the main idea, and support it with reasons or examples from the chapter in your own words. Avoid copying book lines; examiners reward clear understanding written simply."],
    ["Why should I write the summary in my own words?","A summary in your own words proves you have understood the chapter and helps you answer any question form. Copying lines only shows memorising and fails when the question is asked differently."],
    ["How should I revise this chapter?","Close the book and speak the main points aloud in order. Wherever you stop, open only that part and read it again. Repeat after two days to make the memory lasting."],
    ["What should I note separately while studying?","Note difficult words with meanings, important names and facts, and one daily-life example. This one page becomes your quick revision sheet before the test."]],
   mistakes:["Memorising answers without reading the chapter","Copying book lines instead of writing in your own words","Not revising after two days"]},
  hi:{paras:[`इस अध्याय का विषय है "${name}"। पहले इसे बिना रुके पूरा पढ़िए, ताकि पूरी बात मन में स्पष्ट हो जाए। फिर दूसरी बार धीरे-धीरे पढ़िए, मुश्किल शब्दों को रेखांकित कीजिए और उनके अर्थ copy में लिखिए। किसी भी अध्याय को इस दो बार पढ़ने की विधि से सीखना सीधे उत्तर रटने से कहीं बेहतर है, क्योंकि बात स्पष्ट हो जाने पर किसी भी प्रकार के प्रश्न का उत्तर अपने शब्दों में लिखा जा सकता है।`,
   `इसके बाद अध्याय को छोटे हिस्सों में बाँटिए और हर हिस्से की मुख्य बात एक-दो पंक्तियों में लिखिए। महत्त्वपूर्ण नाम, शब्द और तथ्य अलग से नोट कीजिए, और सोचिए कि हर बात क्यों होती है या लेखक ऐसा क्यों कहता है। जहाँ संभव हो, अध्याय को रोज़ के जीवन के उदाहरण से जोड़िए; ऐसे संबंध स्मृति को मज़बूत करते हैं और परीक्षा के अनुप्रयोग वाले प्रश्नों में सहायता करते हैं।`,
   `अंत में उत्तर बिंदुओं में तैयार कीजिए, सार पाँच-छह पंक्तियों में अपने शब्दों में लिखने का अभ्यास कीजिए, और किताब बंद करके मुख्य बिंदु ज़ोर से बोलकर दोहराइए। दो दिन बाद फिर दोहराइए। यदि हर अध्याय में यही विधि अपनाएँगे, तो परीक्षा से पहले दोहराना शीघ्र होगा और अंतिम समय में कुछ रटना नहीं पड़ेगा।`],
   defs:[["मुख्य बात","अध्याय का सबसे महत्त्वपूर्ण विचार"],["सार","पूरा अध्याय संक्षेप में, अपने शब्दों में"]],
   points:["पूरी बात समझने के लिए अध्याय एक बार पूरा पढ़िए।","दोबारा पढ़कर मुश्किल शब्द रेखांकित कीजिए; उनके अर्थ लिखिए।","हर हिस्से की मुख्य बात एक-दो पंक्तियों में लिखिए।","महत्त्वपूर्ण नाम, शब्द और तथ्य अलग से नोट कीजिए।","अध्याय को रोज़ के जीवन के उदाहरण से जोड़िए।","उत्तर बिंदुओं में तैयार कीजिए और किताब बंद करके दोहराइए।"],
   examples:[["तरीका","पढ़ो → शब्द-अर्थ → मुख्य बिंदु → सार → दोहराना। हर अध्याय इसी क्रम में तैयार कीजिए।"]],
   qa:[["इस अध्याय की पढ़ाई कैसे शुरू करूँ?","इसे बिना रुके एक बार पूरा पढ़िए ताकि पूरी बात स्पष्ट हो जाए। फिर धीरे-धीरे दोबारा पढ़िए, मुश्किल शब्द रेखांकित कीजिए और उनके अर्थ लिखिए। इसके बाद ही प्रश्न-उत्तर देखिए।"],
    ["इस अध्याय से अच्छा उत्तर कैसे लिखूँ?","बिंदुओं में लिखिए, मुख्य विचार से शुरू कीजिए, और अध्याय के कारणों या उदाहरणों से अपने शब्दों में समर्थन कीजिए। किताब की पंक्तियाँ नकल मत कीजिए; परीक्षक सरल भाषा में स्पष्ट समझ के अंक देता है।"],
    ["सार अपने शब्दों में क्यों लिखना चाहिए?","अपने शब्दों का सार सिद्ध करता है कि अध्याय समझ आ गया है और किसी भी प्रकार के प्रश्न का उत्तर देने में सहायता करता है। पंक्तियों की नकल केवल रटना दिखाती है और प्रश्न बदलकर पूछे जाने पर काम नहीं आती।"],
    ["इस अध्याय को कैसे दोहराऊँ?","किताब बंद करके मुख्य बिंदु क्रम से ज़ोर से बोलिए। जहाँ अटकें, केवल वही हिस्सा खोलकर फिर पढ़िए। स्मृति स्थायी करने के लिए दो दिन बाद फिर दोहराइए।"],
    ["पढ़ते समय अलग से क्या नोट करूँ?","मुश्किल शब्द अर्थ सहित, महत्त्वपूर्ण नाम और तथ्य, और रोज़ के जीवन का एक उदाहरण नोट कीजिए। यही एक पेज परीक्षा से पहले शीघ्र दोहराने की sheet बन जाता है।"]],
   mistakes:["अध्याय पढ़े बिना उत्तर रटना","अपने शब्दों के बजाय किताब की पंक्तियाँ नकल करना","दो दिन बाद दोहराना न करना"]},
  hg:{paras:[`Is chapter ka topic hai "${name}". Pehle ise bina ruke poora padho, taaki poori baat mann mein saaf ho jaye. Phir dusri baar dheere-dheere padho, mushkil shabd underline karo aur unke matlab copy mein likho. Kisi bhi chapter ko is do baar padhne wale tareeke se seekhna seedha jawab ratne se kahin behtar hai, kyunki baat saaf ho jane par kisi bhi type ke sawal ka jawab apne shabdon mein likha ja sakta hai.`,
   `Iske baad chapter ko chhote hisso mein baanto aur har hisse ki main baat ek-do line mein likho. Important naam, shabd aur facts alag se note karo, aur socho ki har baat kyun hoti hai ya lekhak aisa kyun kehta hai. Jahan ho sake, chapter ko roz ki zindagi ke example se jodo; aise connection yaad ko mazboot karte hain aur exam ke istemal wale sawalon mein madad karte hain.`,
   `Aakhir mein jawab points mein taiyaar karo, saar paanch-chhah line mein apne shabdon mein likhne ki practice karo, aur book band karke main points zor se bolkar dohrao. Do din baad phir dohrao. Agar har chapter mein yahi tareeka apnaoge, to exam se pehle revision jaldi hoga aur aakhri samay mein kuch ratna nahi padega.`],
   defs:[["Main baat","Chapter ka sabse important vichaar"],["Saar","Poora chapter chhote mein, apne shabdon mein"]],
   points:["Poori baat samajhne ke liye chapter ek baar poora padho.","Dobara padhkar mushkil shabd underline karo; unke matlab likho.","Har hisse ki main baat ek-do line mein likho.","Important naam, shabd aur facts alag se note karo.","Chapter ko roz ki zindagi ke example se jodo.","Jawab points mein taiyaar karo aur book band karke dohrao."],
   examples:[["Tareeka","Padho → Shabd-arth → Main points → Saar → Revision. Har chapter isi order mein taiyaar karo."]],
   qa:[["Is chapter ki padhai kaise shuru karun?","Ise bina ruke ek baar poora padho taaki poori baat saaf ho jaye. Phir dheere-dheere dobara padho, mushkil shabd underline karo aur unke matlab likho. Iske baad hi sawal-jawab dekho."],
    ["Is chapter se achha jawab kaise likhun?","Points mein likho, main vichaar se shuru karo, aur chapter ke kaaranon ya examples se apne shabdon mein support karo. Book ki line copy mat karo; examiner asaan bhasha mein saaf samajh ke number deta hai."],
    ["Saar apne shabdon mein kyun likhna chahiye?","Apne shabdon ka saar dikhata hai ki chapter samajh aa gaya hai aur kisi bhi type ke sawal ka jawab dene mein madad karta hai. Line copy karna sirf ratna dikhata hai aur sawal badalkar poochhe jane par kaam nahi aata."],
    ["Is chapter ko kaise dohraun?","Book band karke main points order mein zor se bolo. Jahan atko, sirf wahi hissa kholkar phir padho. Yaad pakki karne ke liye do din baad phir dohrao."],
    ["Padhte samay alag se kya note karun?","Mushkil shabd matlab ke saath, important naam aur facts, aur roz ki zindagi ka ek example note karo. Yahi ek page test se pehle jaldi revision ki sheet ban jata hai."]],
   mistakes:["Chapter padhe bina jawab ratna","Apne shabdon ke bajaye book ki line copy karna","Do din baad revision na karna"]}};
 const src=(T[subject==="EVS"?"Science":subject]||generic)[lang]||(T[subject]||generic).hg;
 return{paras:src.paras,about:src.paras.join("\n\n"),defs:src.defs,points:src.points,formulas:src.formulas||[],
  examples:src.examples,qa:src.qa||[],mistakes:src.mistakes,mcq:mcqFor(src.defs,src.points),
  revision:revisionFor(subject,title,junior),practice:practiceFor(subject,title,src.defs)};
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
 const inSyllabus=curPage==="notes"&&notesTab==="syllabus";
 nav.innerHTML=NAV.map(([id,en,hi,icon])=>{const label=(id==="notes"&&inSyllabus)?L("पाठ्यक्रम","Syllabus","Syllabus"):L(hi,en,en);return`<button class="${curPage===id?"on":""}" onclick="showPage('${id}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icon}</svg><span>${label}</span></button>`}).join("");
 $("#avatarInitial").textContent=profile?profile.name.trim().charAt(0).toUpperCase():"A";
 $$("[data-lang]").forEach(b=>{const on=b.dataset.lang===lang;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on?"true":"false")});
 const bs=$("#brandSub");if(bs)bs.textContent=L("PG, LKG, UKG से Class 10 · CBSE / UP Board","PG, LKG, UKG to Class 10 · CBSE / UP Board","PG, LKG, UKG se Class 10 · CBSE / UP Board");
 document.documentElement.lang=lang==="hi"?"hi":"en";
}
function showPage(id){
 if(id!=="exam")stopExam();
 curPage=id;render();window.scrollTo({top:0});
 if(["dashboard","notes","tests"].includes(id))refreshBackend();
 if(id!=="admin")refreshAdmission();
}
/* Student app par lautne ki sahi jagah: profile hai to dashboard,
   admission approve hai to login/start screen, warna admission form.
   (Pehle bina profile ke "login" bheja jata tha, renderLogin andar se
   admission par bhej deta tha lekin dikhne wala section login hi rehta
   tha — wahi khaali/blank screen thi, reload par hi theek hoti thi.) */
function studentHomePage(){return profile?"dashboard":(admission&&admission.status==="approved"?"login":"admission")}
function render(){
 const startPage=curPage;
 $$(".page").forEach(p=>p.classList.remove("on"));
 const el=$("#page-"+curPage);if(el)el.classList.add("on");
 document.body.classList.toggle("admin-mode",curPage==="admin");
 renderNav();
 ({admission:renderAdmission,login:renderLogin,dashboard:renderDashboard,notes:renderNotes,reader:renderReader,tests:renderTests,exam:renderExam,results:renderResults,profile:renderProfile,admin:renderAdmin}[curPage]||renderDashboard)();
 /* Renderer ne andar se page badal diya ho (jaise login -> admission)
    to dikhne wala section bhi turant usi page ka karo — blank nahi. */
 if(curPage!==startPage){render();return}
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
/* Admin bachhe ki detail badle to student app mein live sync:
   app khulte hi, page badalte hi, phone par wapas aate hi (focus/
   visibility), internet wapas aate hi aur har 15 second mein
   status check hota hai. Pehle ye check sirf 'pending' par chalta
   tha, isliye approved bachhe ko admin ka badlav kabhi milta hi
   nahi tha — yahi asli galti thi. */
let admissionSyncBusy=false, admissionSyncAt=0;
async function refreshAdmission(force){
 if(!admission||!admission.token||admissionSyncBusy)return;
 const now=Date.now();
 if(!force&&now-admissionSyncAt<4000)return;
 const B=window.MTI_BACKEND;
 if(!B||!B.enabled||!B.admissionStatus)return;
 admissionSyncBusy=true;admissionSyncAt=now;
 try{
  const row=await B.admissionStatus(admission.token);
  if(row){
   const prev=admission;
   const next={...admission,status:row.status,name:row.student_name,cls:row.class_name,board:row.board,
    school:(row.school_name!==undefined&&row.school_name!==null)?row.school_name:(admission.school||""),
    guardian:(row.guardian_name!==undefined&&row.guardian_name!==null)?row.guardian_name:(admission.guardian||""),
    mobile:(row.mobile!==undefined&&row.mobile!==null)?row.mobile:(admission.mobile||""),
    address:(row.address!==undefined&&row.address!==null)?row.address:(admission.address||""),
    note:row.admin_note||"",updatedAt:row.updated_at||admission.updatedAt||""};
   const detailChanged=prev.name!==next.name||prev.cls!==next.cls||prev.board!==next.board||
    (prev.school||"")!==(next.school||"")||(prev.guardian||"")!==(next.guardian||"")||
    (prev.mobile||"")!==(next.mobile||"")||(prev.address||"")!==(next.address||"");
   const statusChanged=prev.status!==next.status;
   admission=next;store.set("admission",admission);
   if(row.status==="approved"){
    const profileChanged=!profile||profile.name!==row.student_name||profile.cls!==row.class_name||
     profile.board!==row.board||(profile.school||"")!==(next.school||"");
    if(profileChanged){
     profile={name:row.student_name,cls:row.class_name,board:row.board,school:next.school};
     store.set("profile",profile);
    }
    if((detailChanged||statusChanged)&&curPage!=="admin"){
     if(prev.cls!==next.cls||prev.board!==next.board){notesSubject=null;notesChapter=null}
     if(curPage==="exam"){
      /* Test ke beech screen mat badlo — detail save ho gayi hai,
         test ke baad nayi class/board dikhega. */
      toast(L("सर ने तुम्हारी detail update की है","Sir has updated your details","Sir ne tumhari detail update ki hai"));
     }else if(profileChanged||statusChanged){
      if(["admission","login"].includes(curPage))curPage="dashboard";
      render();refreshBackend();
      if(detailChanged&&!statusChanged)toast(L("सर ने तुम्हारी detail update की है","Sir has updated your details","Sir ne tumhari detail update ki hai"));
     }else if(detailChanged&&curPage==="profile"){
      render();
     }
    }
    return;
   }
   /* Admin ne approve wapas liya / reject kiya to app turant band. */
   if(profile&&(statusChanged||detailChanged)){
    profile=null;store.set("profile",null);
   }
   if((statusChanged||detailChanged)&&curPage!=="admin"&&curPage!=="exam"){
    curPage="admission";render();
   }
   return;
  }
 }catch(e){}
 finally{admissionSyncBusy=false}
 if(curPage==="admission"&&admission&&admission.status!=="approved")renderAdmission();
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
   <p>${L("सर से tuition पर मिलकर बात करो, या दूसरा account बनाने के लिए फिर form भरो।","Please meet sir at the tuition, or fill the form again to create another account.","Sir se tuition par milkar baat karo, ya dusra account banane ke liye phir form bharo.")}</p>
   ${admission.note?`<p class="muted">${esc(admission.note)}</p>`:""}</div>
   <button class="btn primary wide" onclick="startNewAccount()">${L("दूसरा account बनाओ","Create another account","Dusra account banao")}</button>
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
   <small class="muted">${L("PG मतलब Play Group, उसके बाद LKG, फिर UKG, फिर Class 1।","PG means Play Group, then LKG, then UKG, then Class 1.","PG matlab Play Group, uske baad LKG, phir UKG, phir Class 1.")}</small>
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
 profile={name:admission.name,cls:admission.cls,board:admission.board,school:admission.school||""};
 store.set("profile",profile);curPage="dashboard";render();refreshBackend();
}

function startNewAccount(){
 profile=null;admission=null;admissionEdit=false;
 store.set("profile",null);store.set("admission",null);
 curPage="admission";render();
}
function renderLogin(){
 if(admission&&admission.status==="approved"){
  $("#page-login").innerHTML=`<div class="login-wrap"><div class="login-card">
  <img class="login-logo-wide" src="logo.png" alt="Mohit Teaching Institute — Learn, Practice, Excel">
  <h2>${esc(admission.name||"")}</h2>
  <p class="muted">${esc(classLabel(admission.cls||""))} · ${esc(admission.board||"")}${admission.school?" · "+esc(admission.school):""}</p>
  <button class="btn primary wide" onclick="admissionStart()">${L("शुरू करो","Start","Shuru karo")}</button>
  <button class="btn outline wide" style="margin-top:10px" onclick="startNewAccount()">${L("दूसरा account बनाओ","Create another account","Dusra account banao")}</button>
  <button class="login-admin-link" onclick="showPage('admin')">Admin login</button>
  </div></div>`;return;
 }
 curPage="admission";renderAdmission();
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
 ${!ann.length&&!tests.length?`<article class="info-card reveal onboarding"><h3>${L("स्वागत है! शुरू कैसे करें","Welcome! How to start","Welcome! Shuru kaise karein")}</h3>
 <p>${L("सर की सूचना और टेस्ट यहाँ आएंगे — जब सर भेजेंगे या टेस्ट लगाएंगे। तब तक नीचे से नोट्स पढ़ना शुरू करो। टेस्ट देने के बाद रिज़ल्ट रिज़ल्ट वाले हिस्से में आएगा।","Sir's updates and tests will appear here — when Sir sends an update or sets a test. Till then, start reading the notes below. After you take a test, your result will appear in the Result section.","Sir ki suchna aur test yahan aayenge — jab Sir bhejenge ya test lagayenge. Tab tak neeche se notes padhna shuru karo. Test dene ke baad result Result wale hisse mein aayega.")}</p>
 <ol class="onboarding-steps">
 <li>${L("नोट्स में अपना विषय और अध्याय खोलो","Open your subject and chapter in Notes","Notes mein apna subject aur chapter kholo")}</li>
 <li>${L("सिलेबस टैब में देखो क्या-क्या पढ़ना है","See what to study in the Syllabus tab","Syllabus tab mein dekho kya-kya padhna hai")}</li>
 <li>${L("सर टेस्ट लगाएं तो टेस्ट वाले हिस्से से दो","When Sir sets a test, take it from the Test section","Sir test lagayein to Test wale hisse se do")}</li></ol></article>`:""}
 <div class="section-head"><h2>${L("सर की सूचना","Sir's updates","Sir ki suchna")}</h2></div>
 ${ann.length?ann.map(announceCard).join(""):`<div class="empty reveal"><strong>${L("अभी कोई सूचना नहीं है","No update yet","Abhi koi suchna nahi hai")}</strong><p>${L("छुट्टी या कोई सूचना होगी तो यहाँ दिखेगी।","Holiday or other updates will appear here.","Chutti ya koi suchna hogi to yahan dikhegi.")}</p></div>`}
 <div class="grid2" style="margin-top:16px">
  <article class="info-card reveal"><h3>${L("आने वाले टेस्ट","Upcoming tests","Aane wale test")}</h3>
  ${tests.length?tests.slice(0,3).map(t=>`<p><strong>${esc(t.title)}</strong><br><small class="muted">${esc(t.subject)} · ${fmtDate(t.scheduled_at)}</small></p>`).join(""):`<p class="muted">${L("सर ने अभी कोई टेस्ट नहीं लगाया।","Sir has not set any test yet.","Sir ne abhi koi test nahi lagaya.")}</p>`}
  <button class="btn outline" onclick="showPage('tests')">${L("टेस्ट खोलो","Open tests","Test kholo")}</button></article>
  <article class="info-card reveal"><h3>${L("मेरे नोट्स","My notes","Mere notes")}</h3>
  <p class="muted">${notes.length} PDF · ${subjectsOf(profile.cls,profile.board).length} ${L("विषय","subjects","subjects")}</p>
  <button class="btn outline" onclick="showPage('notes')">${L("नोट्स खोलो","Open notes","Notes kholo")}</button></article>
 </div>`;
}

function renderNotes(){
 if(!profile){curPage="login";renderLogin();return}
 renderNav(); /* syllabus screen par neeche wala label bhi Syllabus ho jata hai */
 const subs=subjectsOf(profile.cls,profile.board);
 if(!notesSubject||!subs.includes(notesSubject))notesSubject=subs[0];
 const chapters=chaptersFor(profile.cls,notesSubject,profile.board);
 const book=bookFor(profile.cls,notesSubject,profile.board);
 const tabs=notesTab==="syllabus"
  ?`<div class="notes-tabs" role="tablist">
  <button onclick="notesTab='notes';renderNotes();observeReveals()">← ${L("वापस","Back","Wapas")}</button>
  <button role="tab" aria-selected="true" class="on">${L("पाठ्यक्रम","Syllabus","Syllabus")}</button>
 </div>`
  :`<div class="notes-tabs" role="tablist">
  <button role="tab" aria-selected="true" class="on">${L("नोट्स","Notes","Notes")}</button>
  <button role="tab" aria-selected="false" onclick="notesTab='syllabus';renderNotes();observeReveals()">${L("पाठ्यक्रम","Syllabus","Syllabus")}</button>
 </div>`;
 const chips=`<div class="chips scroll">${subs.map(s=>`<button class="${notesSubject===s?"on":""}" onclick="notesSubject='${s}';renderNotes();observeReveals()">${esc(subName(s))}</button>`).join("")}</div>`;
 let body="";
 if(notesTab==="syllabus"){
  const total=subs.reduce((n,s)=>n+chaptersFor(profile.cls,s,profile.board).length,0);
  const cn=classNum(profile.cls);
  /* Vedantu revision-notes structure: CBSE Class 3-5 Hindi/English/Maths/EVS,
     Class 6-10 Hindi/English/Maths/Social Science/Science — pehle ye main
     subjects, baaki institute ke extra subjects uske baad. Syllabus tab mein
     sirf syllabus hai, notes nahi. */
  const vedantuMain=cn>=3&&cn<=5?["Hindi","English","Maths","EVS"]:cn>=6?["Hindi","English","Maths","Social Science","Science"]:[];
  const ordered=[...vedantuMain.filter(x=>subs.includes(x)),...subs.filter(x=>!vedantuMain.includes(x))];
  const stage=cn<=0?L("Pre-Primary (PG · LKG · UKG)","Pre-Primary (PG · LKG · UKG)","Pre-Primary (PG · LKG · UKG)")
   :cn<=2?L("Primary (Class 1-2)","Primary (Class 1-2)","Primary (Class 1-2)")
   :cn<=5?L("Primary (Class 3-5)","Primary (Class 3-5)","Primary (Class 3-5)")
   :cn<=8?L("Middle School (Class 6-8)","Middle School (Class 6-8)","Middle School (Class 6-8)")
   :L("Secondary (Class 9-10)","Secondary (Class 9-10)","Secondary (Class 9-10)");
  const subjectBtn=s=>{const n=chaptersFor(profile.cls,s,profile.board).length;const b=bookFor(profile.cls,s,profile.board);const main=vedantuMain.includes(s);const url=syllabusPdfUrl(s);
   const inner=`<strong>${esc(subName(s))} <span class="pdf-badge">PDF</span></strong><small>${n} ${L("अध्याय","chapters","chapters")}${b?" · "+esc(b):""}</small><small class="pdf-hint">${url?L("दबाओ — official syllabus PDF खुलेगा","Tap — official syllabus PDF will open","Dabao — official syllabus PDF khulega"):L("दबाओ — syllabus PDF खुलेगा","Tap — syllabus PDF will open","Dabao — syllabus PDF khulega")}</small>${vedantuMain.length?`<span class="syllabus-tag">${main?L("मुख्य विषय","Main subject","Main subject"):L("अतिरिक्त विषय","Extra subject","Extra subject")}</span>`:""}`;
   return url
    ?`<a class="syllabus-subject ${notesSubject===s?"on":""}" href="${url}" target="_blank" rel="noopener" onclick="selectSyllabusSubject('${s}')" aria-label="${esc(subName(s))} PDF">${inner}</a>`
    :`<button type="button" class="syllabus-subject ${notesSubject===s?"on":""}" onclick="openSyllabusPDF('${s}')" aria-label="${esc(subName(s))} PDF">${inner}</button>`};
  body=`<div class="book-index reveal"><div class="book-cover"><img src="logo-mark.png" alt="" width="54" height="54"><div><strong>${esc(profile.board)} ${L("पाठ्यक्रम","Syllabus","Syllabus")} ${esc(SYL.session||"2026-27")}</strong><small>${esc(classLabel(profile.cls))} · ${stage} · ${subs.length} ${L("विषय","subjects","subjects")} · ${total} ${L("अध्याय","chapters","chapters")}</small></div></div>
  ${officialSyllabusLink()}<div class="syllabus-subjects">${ordered.map(subjectBtn).join("")}</div>
  <h3 class="syllabus-head">${esc(subName(notesSubject))}${book?" · "+esc(book):""}</h3>
  ${chapters.length?chapters.map((ch,i)=>`
   <div class="chapter-row"><span class="num">${i+1}</span>
    <div class="chapter-main"><span class="chapter-label">${chapterLabel(i+1)}</span><strong>${esc(chapterTitle(ch))}</strong></div>
   </div>`).join(""):`<div class="empty"><strong>${L("इस विषय का पाठ्यक्रम अभी नहीं है","No syllabus for this subject yet","Is subject ka syllabus abhi nahi hai")}</strong></div>`}
  </div>
  <p class="source-note">${profile.board==="UP Board"
   ?L("Class 9-10 का syllabus official UPMSP website (upmsp.edu.in) के Board Syllabus page से लिया गया है। किसी विषय पर दबाओ, उसका official PDF खुलेगा।","The Class 9-10 syllabus is taken from the official UPMSP website (upmsp.edu.in) Board Syllabus page. Tap any subject to open its official PDF.","Class 9-10 ka syllabus official UPMSP website (upmsp.edu.in) ke Board Syllabus page se liya gaya hai. Kisi subject par dabao, uska official PDF khulega.")
   :L("CBSE Class 3-10 के विषयों का क्रम Vedantu के class-wise, subject-wise structure से मिलाया गया है; अध्याय CBSE Academic और NCERT किताबों पर आधारित हैं। Class 9-10 में विषय दबाने से official CBSE syllabus PDF खुलेगा; बाकी class में syllabus की PDF sheet खुलेगी। PG, LKG, UKG और Class 1-2 का पाठ्यक्रम institute का pre-primary/primary plan है।","For CBSE Classes 3-10, the subject order follows the class-wise, subject-wise structure used by Vedantu; chapters are based on CBSE Academic and NCERT textbooks. In Classes 9-10, tapping a subject opens the official CBSE syllabus PDF; in other classes it opens a syllabus PDF sheet. PG, LKG, UKG and Classes 1-2 follow the institute pre-primary/primary plan.","CBSE Class 3-10 ke subjects ka order Vedantu ke class-wise, subject-wise structure se milaya gaya hai; chapter CBSE Academic aur NCERT book par based hain. Class 9-10 mein subject dabane se official CBSE syllabus PDF khulega; baaki class mein syllabus ki PDF sheet khulegi. PG, LKG, UKG aur Class 1-2 ka syllabus institute ka pre-primary/primary plan hai.")}</p>`;
 }else{
  body=`<div class="book-index reveal"><div class="book-cover"><img src="logo-mark.png" alt="" width="54" height="54"><div><strong>${esc(subName(notesSubject))}</strong><small>${esc(book||profile.board)} · ${esc(classLabel(profile.cls))}</small></div></div>
  ${chapters.length?chapters.map((ch,i)=>{const pdf=noteForChapter(notesSubject,ch.en);return`
   <div class="chapter-row"><span class="num">${i+1}</span>
    <div class="chapter-main"><span class="chapter-label">${chapterLabel(i+1)}</span><strong>${esc(chapterTitle(ch))}</strong><small>${classNum(profile.cls)<=0?(pdf?L("Activity नोट्स + PDF","Activity notes + PDF","Activity notes + PDF"):L("Activity नोट्स","Activity notes","Activity notes")):(pdf?L("पूरे नोट्स + PDF","Full notes + PDF","Poore notes + PDF"):L("पूरे नोट्स","Full notes","Poore notes"))}</small></div>
    <button class="btn outline small" onclick="openChapter(${i})">${L("पढ़ो","Read","Padho")}</button>
    ${pdf?`<a class="btn primary small" href="${esc(pdf.file_url)}" target="_blank" rel="noopener" download>PDF</a>`:""}
   </div>`}).join(""):`<div class="empty"><strong>${L("इस विषय के अध्याय अभी नहीं हैं","No chapters for this subject yet","Is subject ke chapter abhi nahi hain")}</strong></div>`}
  </div>
  <p class="source-note">${classNum(profile.cls)<=0?L("छोटी कक्षा के नोट्स activity वाले हैं — तस्वीर देखना, बोलना, tracing और छोटी practice। बड़े सवाल नहीं हैं।","Early-class notes are activity notes — looking at pictures, speaking, tracing and short practice. There are no big questions.","Chhoti class ke notes activity wale hain — tasveer dekhna, bolna, tracing aur chhoti practice. Bade sawal nahi hain."):L("हर अध्याय के पूरे नोट्स अपने शब्दों में हैं — परिभाषा, उदाहरण, सूत्र और revision के साथ। किताब की copy नहीं है। सर PDF डालेंगे तो अध्याय के साथ असली PDF भी मिलेगा।","Every chapter has full notes in our own words — definitions, examples, formulas and revision. Not a copy of the book. When sir uploads a PDF, it will appear with the chapter.","Har chapter ke poore notes apne shabdon mein hain — definition, example, formula, revision ke saath. Book ki copy nahi hai. Sir PDF dalenge to chapter ke saath asli PDF bhi milega.")}</p>`;
 }
 const isSyl=notesTab==="syllabus";
 $("#page-notes").innerHTML=pageHead(isSyl?L("पाठ्यक्रम","Syllabus","Syllabus"):L("नोट्स","Notes","Notes"),
  `${esc(profile.board)} · ${esc(classLabel(profile.cls))}${book?" · "+esc(book):""}`)+tabs+(isSyl?"":chips)+body;
}

function syllabusPdfUrl(subject){
 const n=classNum(profile.cls);
 if(n!==9&&n!==10)return "";
 if(profile.board==="UP Board"){
  const codes={Hindi:"901-hindi",English:"917-English",Sanskrit:"923-Sanskrit",Maths:"928-Maths","Home Science":"930-Home-Science",Science:"931-Science","Social Science":"932-Social-Science",Commerce:"935-Commerce",Drawing:"936-Art(drawing)",Agriculture:"937-Agriculture",Computer:"941-Computer"};
  if(n===10&&subject==="Home Science")return ""; /* UPMSP ka apna link 404 hai */
  const c=codes[subject]; if(!c)return "";
  const file=n===9?`${c}-Class-9.pdf`.replace("930-Home-Science-Class-9","930-Home-Science-Class-09").replace("932-Social-Science-Class-9","932-Social-Science-Class-09"):`${c}-Class-10.pdf`.replace("901-hindi","901-Hindi");
  return `https://www.upmsp.edu.in/Downloads/Syllabus/Class${n===9?"09":"10"}/${file}`;
 }
 if(profile.board==="CBSE"){
  /* Official CBSE Academic curriculum 2026-27 PDFs (cbseacademic.nic.in) */
  const base="https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart1/";
  const files9={Hindi:"Hindi_SecP1IX_2026-27.pdf",English:"English_LL_SecP1IX_2026-27.pdf",Maths:"Maths_SecP1IX_2026-27.pdf",Science:"ScienceSt_SecP1_2026-27.pdf","Social Science":"SocialScience_SecP1IX_2026-27.pdf",Sanskrit:"Sanskrit_SecP1IX_2026-27.pdf",Computer:"Computer_Applications_SecP1IX_2026-27.pdf"};
  const files10={Hindi:"Hindi_A_SecP1_2026-27.pdf",English:"English_LL_SecP1_2026-27.pdf",Maths:"Maths_SecP1X_2026-27.pdf",Science:"Science_SecP1_2026-27.pdf","Social Science":"SocialScience_SecP1X_2026-27.pdf",Sanskrit:"Sanskrit_SecP1_2026-27.pdf",Computer:"Computer_Applications_SecP1X_2026-27.pdf"};
  const f=(n===9?files9:files10)[subject];
  return f?base+f:"";
 }
 return "";
}
function officialSyllabusLink(){
 const url=syllabusPdfUrl(notesSubject);
 if(!url)return `<p class="syllabus-pdf-note">${L("किसी विषय पर दबाओ — उसका syllabus PDF खुलेगा।","Tap any subject — its syllabus PDF will open.","Kisi subject par dabao — uska syllabus PDF khulega.")}</p>`;
 const boardName=profile.board==="UP Board"?"UPMSP":"CBSE";
 return `<p style="margin:12px 0"><a class="btn primary" href="${url}" target="_blank" rel="noopener">${L(`Official ${boardName} Syllabus PDF खोलो`,`Open official ${boardName} syllabus PDF`,`Official ${boardName} Syllabus PDF kholo`)} · ${esc(subName(notesSubject))}</a></p>`;
}
/* Subject click = syllabus PDF open. Official PDF jahan hai wahan wahi,
   baaki class/board mein app ke syllabus ki saaf PDF sheet (Save/Print). */
function selectSyllabusSubject(subject){
 notesSubject=subject;
 /* Asli link apna kaam karega (PDF naye tab mein). Chapter list
    thodi der baad taaza karo, taaki click ruke nahi. */
 setTimeout(()=>{if(curPage==="notes"&&notesTab==="syllabus"){renderNotes();observeReveals()}},800);
}
/* Subject click = syllabus PDF open. Official PDF asli link se khulta hai;
   baaki class/board mein syllabus sheet app ke andar hi khulti hai
   (pehle naya blank page khulta tha jo phone par blank reh jata tha).
   Sheet par PDF Save/Print button hai. */
function openSyllabusPDF(subject){
 notesSubject=subject;
 renderNotes();observeReveals();
 const chapters=chaptersFor(profile.cls,subject,profile.board);
 const book=bookFor(profile.cls,subject,profile.board);
 const rows=chapters.map((ch,i)=>`<div class="syl-sheet-row"><span class="syl-sheet-no">${i+1}</span><span><small>${chapterLabel(i+1)}</small><strong>${esc(chapterTitle(ch))}</strong></span></div>`).join("");
 openModal(`<div class="syl-sheet">
  <small class="syl-sheet-brand">Mohit Teaching Institute · ${esc(SYL.session||"2026-27")}</small>
  <h2>${esc(subName(subject))} ${L("पाठ्यक्रम","Syllabus","Syllabus")}</h2>
  <p class="muted">${esc(profile.board)} · ${esc(classLabel(profile.cls))}${book?" · "+esc(book):""} · ${chapters.length} ${L("अध्याय","chapters","chapters")}</p>
  <div class="syl-sheet-list">${rows||`<p>${L("इस विषय का पाठ्यक्रम अभी नहीं है।","No syllabus for this subject yet.","Is subject ka syllabus abhi nahi hai.")}</p>`}</div>
  <p class="muted syl-sheet-foot">${L("नीचे वाले button से इस syllabus को PDF में save कर सकते हो।","Use the button below to save this syllabus as a PDF.","Neeche wale button se is syllabus ko PDF mein save kar sakte ho.")}</p>
  <div class="btn-row syl-sheet-actions">
   <button class="btn outline grow" onclick="closeModal()">${L("बंद करो","Close","Band karo")}</button>
   <button class="btn primary grow" onclick="printSyllabusSheet()">${L("PDF Save / Print करो","Save / Print PDF","PDF Save / Print karo")}</button>
  </div>
 </div>`);
}
function printSyllabusSheet(){
 document.body.classList.add("printing-syllabus");
 const done=()=>{document.body.classList.remove("printing-syllabus");window.removeEventListener("afterprint",done)};
 window.addEventListener("afterprint",done);
 setTimeout(()=>{try{window.print()}catch(e){}setTimeout(done,1500)},60);
}

/* Revision-notes format (Vedantu-style structure, apne shabdon mein — copy nahi):
   Overview -> Key Concepts -> Definitions -> Formulas -> Diagram -> Examples
   -> Important Questions (sirf sawal) -> MCQ (sirf sawal) -> Mistakes -> Quick Revision */
function revSection(num,hi,en,hg,body){
 if(!body)return"";
 return`<section class="rev-sec"><h2><span class="rev-num">${num}</span>${L(hi,en,hg)}</h2>${body}</section>`;
}
/* PG/LKG/UKG activity notes — chhoti class ke level ke:
   tasveer dekhna, bolna, tracing, picture matching, chhoti activity.
   Bade sawal, paribhasha, kavi-bhaav, MCQ yahan nahi hain. */
function earlyNotesHTML(subject,ch,index){
 const title=chapterTitle(ch), text=(ch.en+" "+ch.hi).toLowerCase();
 const T=(hi,en,hg)=>L(hi,en,hg);
 let cards=null,trace="",activity="";
 const C=(big,hi,en,hg)=>({big,label:T(hi,en,hg)});
 if(subject==="Hindi"){
  if(/swar|स्वर/.test(text)&&!/vyanjan|व्यंजन/.test(text)){cards=[C("अ","अ — अनार","a — Anaar (pomegranate)","a — Anaar"),C("आ","आ — आम","aa — Aam (mango)","aa — Aam"),C("इ","इ — इमली","i — Imli (tamarind)","i — Imli")];trace="अ आ इ ई"}
  else if(/vyanjan|व्यंजन|swar aur|स्वर और/.test(text)){cards=[C("क","क — कबूतर","ka — Kabootar (pigeon)","ka — Kabootar"),C("ख","ख — खरगोश","kha — Khargosh (rabbit)","kha — Khargosh"),C("ग","ग — गाय","ga — Gaay (cow)","ga — Gaay")];trace="क ख ग"}
  else if(/matra|मात्रा/.test(text)){cards=[C("का","का — काला","kaa — Kaalaa (black)","kaa — Kaalaa"),C("कि","कि — किताब","ki — Kitaab (book)","ki — Kitaab"),C("की","की — कील","kee — Keel (nail)","kee — Keel")];trace="का कि की"}
  else if(/rang|रंग|colour/.test(text)){cards=[C("🔴","लाल रंग","Red colour","Laal rang"),C("🔵","नीला रंग","Blue colour","Neela rang"),C("🟡","पीला रंग","Yellow colour","Peela rang")];trace="○ □ △"}
  else if(/parivar|परिवार|family|ghar|घर|school|स्कूल/.test(text)){cards=[C("👩","मम्मी","Mummy","Mummy"),C("👨","पापा","Papa","Papa"),C("🏠","मेरा घर","My home","Mera ghar")];trace=T("मेरा घर","My home","Mera ghar")}
  else if(/fal|फल|sabzi|सब्ज़ी|fruit|vegetable/.test(text)){cards=[C("🍎","सेब","Apple (seb)","Seb"),C("🥭","आम","Mango (aam)","Aam"),C("🥕","गाजर","Carrot (gaajar)","Gaajar")];trace=T("सेब आम","Seb Aam","Seb Aam")}
  else if(/janwar|जानवर|animal|pakshi|पक्षी/.test(text)){cards=[C("🐶","कुत्ता","Dog (kutta)","Kutta"),C("🐱","बिल्ली","Cat (billi)","Billi"),C("🐘","हाथी","Elephant (haathi)","Haathi")];trace=T("कुत्ता बिल्ली","Kutta Billi","Kutta Billi")}
  else if(/naam|नाम|name/.test(text)){const nm=(profile&&profile.name)||"";cards=[C("✏️",T("मेरा नाम","My name","Mera naam"),"My name","Mera naam"),C("⭐",nm||T("मैं","Me","Main"),nm||"Me",nm||"Main"),C("😊",T("मैं खुश हूँ","I am happy","Main khush hun"),"I am happy","Main khush hun")];trace=nm||"A B C"}
  else if(/shabd|शब्द|word|vakya|वाक्य/.test(text)){cards=[C("🏠","घर","Ghar (home)","Ghar"),C("🚌","बस","Bas (bus)","Bas"),C("🚰","नल","Nal (tap)","Nal")];trace="घर बस नल"}
  else if(/kahani|कहानी|story/.test(text)){cards=[C("🐰","खरगोश","Rabbit","Khargosh"),C("🐢","कछुआ","Tortoise","Kachhua"),C("🌳","पेड़","Tree","Ped")];trace=T("कहानी","Story","Kahani")}
  else{cards=[C("⭐","तारा","Star","Taara"),C("🌙","चाँद","Moon","Chaand"),C("🐟","मछली","Fish","Machhli")];trace="अ आ इ"}
 }else if(subject==="English"){
  if(/small/.test(text)&&!/capital and/.test(text)){cards=[C("a","a — apple","a — apple","a — apple"),C("b","b — ball","b — ball","b — ball"),C("c","c — cat","c — cat","c — cat")];trace="a b c"}
  else if(/cvc|word|sentence|this/.test(text)){cards=[C("🐱","cat","cat","cat"),C("🚌","bus","bus","bus"),C("☀️","sun","sun","sun")];trace="cat bus sun"}
  else if(/colour|shape/.test(text)){cards=[C("🔴","red circle","red circle","red circle"),C("🟦","blue square","blue square","blue square"),C("⭐","yellow star","yellow star","yellow star")];trace="○ □ △"}
  else if(/animal/.test(text)){cards=[C("🐶","dog","dog","dog"),C("🐱","cat","cat","cat"),C("🐘","elephant","elephant","elephant")];trace="dog cat"}
  else if(/fruit|vegetable/.test(text)){cards=[C("🍎","apple","apple","apple"),C("🥭","mango","mango","mango"),C("🍌","banana","banana","banana")];trace="apple mango"}
  else if(/family|name/.test(text)){cards=[C("👩","mother","mother","mother"),C("👨","father","father","father"),C("🏠","my home","my home","my home")];trace="my family"}
  else if(/action/.test(text)){cards=[C("🏃","run","run","run"),C("🤸","jump","jump","jump"),C("👏","clap","clap","clap")];trace="run jump clap"}
  else if(/opposite/.test(text)){cards=[C("🐘","big","big","big"),C("🐭","small","small","small"),C("⬆️","up","up","up")];trace="big small"}
  else if(/day|month|season/.test(text)){cards=[C("☀️","day","day","day"),C("🌙","night","night","night"),C("🌧️","rain","rain","rain")];trace="day night"}
  else{cards=[C("A","A — apple","A — apple","A — apple"),C("B","B — ball","B — ball","B — ball"),C("C","C — cat","C — cat","C — cat")];trace="A B C"}
 }else if(subject==="Maths"){
  if(/shape|आकार/.test(text)){cards=[C("○","गोल (circle)","Circle","Gol (circle)"),C("□","चौकोर (square)","Square","Chaukor (square)"),C("△","तिकोन (triangle)","Triangle","Tikon (triangle)")];trace="○ □ △"}
  else if(/big|small|बड़ा|छोटा|more|less|greater/.test(text)){cards=[C("🐘","बड़ा","Big","Bada"),C("🐭","छोटा","Small","Chhota"),C("🍎🍎🍎","ज़्यादा","More","Zyada")];trace="1 2 3"}
  else if(/addition|जोड़/.test(text)){cards=[C("🍎🍎","2 सेब","2 apples","2 seb"),C("🍎","1 और सेब","1 more apple","1 aur seb"),C("🍎🍎🍎","कुल 3","Total 3","Kul 3")];trace="2 + 1 = 3"}
  else if(/subtraction|घटाव/.test(text)){cards=[C("🍎🍎🍎","3 सेब","3 apples","3 seb"),C("🍎","1 गया","1 taken away","1 gaya"),C("🍎🍎","2 बचे","2 left","2 bache")];trace="3 - 1 = 2"}
  else if(/before|after|between|missing|पहले|बाद|बीच/.test(text)){cards=[C("1","1 के बाद 2","After 1 comes 2","1 ke baad 2"),C("2","2 के बाद 3","After 2 comes 3","2 ke baad 3"),C("3","3 के बाद 4","After 3 comes 4","3 ke baad 4")];trace="1 2 3 4"}
  else if(/day|time|दिन|समय/.test(text)){cards=[C("☀️","दिन","Day","Din"),C("🌙","रात","Night","Raat"),C("🕐","घड़ी","Clock","Ghadi")];trace="1 2 3"}
  else{cards=[C("1","एक — ●","One — ●","Ek — ●"),C("2","दो — ●●","Two — ●●","Do — ●●"),C("3","तीन — ●●●","Three — ●●●","Teen — ●●●")];trace="1 2 3"}
 }else if(subject==="Drawing"){
  cards=[C("🔴","लाल रंग भरो","Colour it red","Laal rang bharo"),C("○","गोल बनाओ","Draw a circle","Gol banao"),C("⭐","तारा बनाओ","Draw a star","Taara banao")];trace="— | ○ □ △";
 }else{ /* Rhymes */
  cards=[C("⭐","तारा चमका","Twinkle star","Taara chamka"),C("🌙","चाँद आया","Moon came","Chaand aaya"),C("🐟","मछली तैरी","Fish swam","Machhli tairi")];trace="⭐ 🌙 🐟";
 }
 if(!activity)activity=T("ऊपर की तस्वीरों को उंगली से दिखाओ, नाम ज़ोर से बोलो, फिर कॉपी में वही रंग या आकार बनाओ।",
  "Point to the pictures above, say each name aloud, then draw the same colour or shape in your copy.",
  "Upar ki tasveeron ko ungli se dikhao, naam zor se bolo, phir copy mein wahi rang ya aakar banao.");
 const matchOrder=[cards[1],cards[2],cards[0]];
 let n=0;const sec=(hi,en,hg,body)=>revSection(++n,hi,en,hg,body);
 return`<p class="rev-badge">${T("छोटी कक्षा Activity Notes — देखो, बोलो, बनाओ","Early-class Activity Notes — look, say, make","Chhoti class Activity Notes — dekho, bolo, banao")}</p>
 ${sec("आज क्या सीखेंगे","What we will learn today","Aaj kya seekhenge",
  `<p class="note-about">${T(`आज हम सिर्फ़ एक बात सीखेंगे — ${esc(title)}। तस्वीर देखो और मेरे साथ बोलो।`,`Today we will learn just one thing — ${esc(title)}. Look at the pictures and say it with me.`,`Aaj hum sirf ek baat seekhenge — ${esc(title)}. Tasveer dekho aur mere saath bolo.`)}</p>
   <div class="early-cards">${cards.map(c=>`<div class="early-card"><span class="early-big">${esc(c.big)}</span><strong>${esc(c.label)}</strong></div>`).join("")}</div>`)}
 ${sec("उंगली से tracing करो","Trace with your finger","Ungli se tracing karo",
  `<div class="early-trace" aria-label="${esc(trace)}">${esc(trace)}</div>
   <p>${T("पहले हवा में उंगली से बनाओ, फिर कॉपी में धीरे-धीरे लिखो या बनाओ।","First make it in the air with your finger, then slowly write or draw it in your copy.","Pehle hawa mein ungli se banao, phir copy mein dheere-dheere likho ya banao.")}</p>`)}
 ${sec("तस्वीर मिलाओ","Match the picture","Tasveer milao",
  `<div class="early-match">${cards.map((c,i)=>`<div class="early-match-row"><span class="early-big small">${esc(c.big)}</span><span class="early-line" aria-hidden="true"></span><strong>${esc(matchOrder[i].label)}</strong></div>`).join("")}</div>
   <p>${T("बाईं तस्वीर को सही नाम से उंगली से मिलाओ।","Join each picture on the left to its correct name with your finger.","Baayein tasveer ko sahi naam se ungli se milao.")}</p>`)}
 ${sec("बोलकर practice करो","Say it aloud","Bolkar practice karo",
  `<ul class="check-list">${cards.map(c=>`<li><label><input type="checkbox"> ${T("मेरे साथ बोलो","Say with me","Mere saath bolo")}: <strong>${esc(c.label)}</strong></label></li>`).join("")}</ul>`)}
 ${sec("छोटी activity","Small activity","Chhoti activity",
  `<div class="example-card"><p>${esc(activity)}</p></div>`)}`;
}
function revisionNotesHTML(subject,ch,index,notes){
 const title=chapterTitle(ch);
 const cn=profile?classNum(profile.cls):10, junior=cn<=5;
 const cap=(a,n)=>junior?(a||[]).slice(0,n):(a||[]);
 const paras=cap(notes.paras&&notes.paras.length?notes.paras:(notes.about?[notes.about]:[]),2);
 const defs=cap(notes.defs,5),points=cap(notes.points,5),formulas=cap(notes.formulas,4),
       examples=cap(notes.examples,3),qa=cap(notes.qa,5),mcq=cap(notes.mcq,4),
       mistakes=cap(notes.mistakes,3),practice=cap(notes.practice,3),revision=notes.revision||[];
 const keyTerms=defs.slice(0,8).map(d=>d[0]);
 const learn=keyTerms.length?`<div class="rev-learn"><strong>${L("इस अध्याय में क्या सीखोगे","What you will learn in this chapter","Is chapter mein kya seekhoge")}</strong><div class="rev-chips">${keyTerms.map(t=>`<span>${esc(t)}</span>`).join("")}</div></div>`:"";
 let n=0;const sec=(hi,en,hg,body)=>body?revSection(++n,hi,en,hg,body):"";
 const overview=sec("अध्याय का परिचय","Chapter overview","Chapter ka parichay",
   paras.length?paras.map(x=>`<p class="note-about">${esc(x)}</p>`).join(""):"");
 const concepts=sec("मुख्य बातें — एक-एक करके समझो","Key concepts — understand one by one","Main baatein — ek-ek karke samjho",
   points.length?points.map((pt,i)=>`<div class="concept-card"><span class="concept-num">${i+1}</span><p>${esc(pt)}</p></div>`).join(""):"");
 const definitions=sec("महत्त्वपूर्ण परिभाषाएँ","Important definitions","Important definitions",
   defs.length?`<dl class="def-list">${defs.map(d=>`<div><dt>${esc(d[0])}</dt><dd>${esc(d[1])}</dd></div>`).join("")}</dl>`:"");
 const formulaSec=sec("सूत्र / नियम — एक जगह","Formulas / rules — in one place","Formula / Niyam — ek jagah",
   formulas.length?`<div class="formula-box">${formulas.map(f=>`<p>${esc(f)}</p>`).join("")}</div>`:"");
 const diagram=sec("चित्र से समझो","Understand with pictures","Image se samjho",chapterVisuals(subject,ch,index,notes));
 const exampleSec=sec("हल किए हुए उदाहरण","Solved examples","Hal kiye hue example",
   examples.length?examples.map(e=>`<div class="example-card"><strong>${esc(e[0])}</strong><p>${esc(e[1])}</p></div>`).join(""):"");
 const extraQ=junior?[]:defs.slice(0,6).map(d=>L(`"${d[0]}" की परिभाषा अपने शब्दों में लिखो और एक उदाहरण दो।`,`Write the definition of "${d[0]}" in your own words and give one example.`,`"${d[0]}" ki definition apne shabdon mein likho aur ek example do.`));
 const allQ=[...qa.map(e=>e[0]),...extraQ,...practice];
 const seen=new Set(),uniqQ=allQ.filter(q=>{const k=String(q).trim().toLowerCase();if(!k||seen.has(k))return false;seen.add(k);return true});
 const questions=sec("महत्त्वपूर्ण प्रश्न — सिर्फ़ प्रश्न, खुद हल करो","Important questions — questions only, solve yourself","Important sawal — sirf sawal, khud hal karo",
   uniqQ.length?uniqQ.map((q,i)=>`<div class="qa-card"><strong>${L(`प्रश्न ${i+1}`,`Question ${i+1}`,`Sawal ${i+1}`)}. ${esc(q)}</strong></div>`).join(""):"");
 const mcqSec=sec("MCQ अभ्यास — सिर्फ़ प्रश्न","MCQ practice — questions only","MCQ practice — sirf sawal",
   mcq.length?mcq.map((m,i)=>`<div class="mcq-q"><strong>${i+1}. ${esc(m.q)}</strong><div class="mcq-opts">${m.options.map((o,j)=>`<div class="mcq-opt"><span class="mcq-letter">${"ABCD"[j]}</span><span class="mcq-text">${esc(o)}</span></div>`).join("")}</div></div>`).join(""):"");
 const mistakeSec=sec("आम गलतियाँ — ये मत करना","Common mistakes — avoid these","Aam galtiyan — ye mat karna",
   mistakes.length?`<div class="mistake-box"><ul class="note-points">${mistakes.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`:"");
 const quickBody=`<div class="quick-rev">
   ${keyTerms.length?`<p><strong>${L("मुख्य शब्द","Key words","Main shabd")}:</strong> ${keyTerms.map(esc).join(" · ")}</p>`:""}
   ${points.length?`<ul class="note-points">${points.slice(0,6).map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}
   ${formulas.length?`<p><strong>${L("सूत्र","Formulas","Formula")}:</strong> ${formulas.map(esc).join(" | ")}</p>`:""}
  </div>
  ${revision.length?`<ul class="check-list">${revision.map(x=>`<li><label><input type="checkbox"> ${esc(x)}</label></li>`).join("")}</ul>`:""}`;
 const quick=sec("झटपट दोहराव — परीक्षा से पहले यही पढ़ो","Quick revision — read this before the exam","Jhatpat revision — exam se pehle yahi padho",quickBody);
 return`<p class="rev-badge">${L("Revision Notes — पूरे नोट्स, अपने शब्दों में","Revision Notes — full notes in our own words","Revision Notes — poore notes, apne shabdon mein")}</p>${learn}${overview}${concepts}${definitions}${formulaSec}${diagram}${exampleSec}${questions}${mcqSec}${mistakeSec}${quick}`;
}
function openChapter(i){notesChapter={subject:notesSubject,index:i};showPage("reader")}
function renderReader(){
 if(!profile||!notesChapter){curPage="notes";renderNotes();return}
 const {subject,index}=notesChapter;
 const chapters=chaptersFor(profile.cls,subject,profile.board);
 const ch=chapters[index];if(!ch){curPage="notes";renderNotes();return}
 const pdf=noteForChapter(subject,ch.en);
 const early=classNum(profile.cls)<=0;
 const notes=early?null:detailedNotes(profile.cls,subject,ch);
 $("#page-reader").innerHTML=`
 <button class="back" onclick="showPage('notes')">← ${L("सभी अध्याय","All chapters","Sab chapter")}</button>
 <article class="book-page" id="printArea">
  <p class="eyebrow">${chapterLabel(index+1)} · ${esc(subName(subject))} · ${esc(classLabel(profile.cls))} · ${esc(profile.board)}</p>
  <h1><span class="reader-chapter-label">${chapterLabel(index+1)}:</span> ${esc(chapterTitle(ch))}</h1>
  ${early?earlyNotesHTML(subject,ch,index):revisionNotesHTML(subject,ch,index,notes)}
  <p class="source-note">${early?L("ये छोटी कक्षा की activity है — तस्वीर, बोलना और tracing। सर PDF डालेंगे तो अध्याय के साथ असली PDF भी मिलेगा।","This is an early-class activity — pictures, speaking and tracing. When sir uploads a PDF, it will appear with the chapter.","Ye chhoti class ki activity hai — tasveer, bolna aur tracing. Sir PDF dalenge to chapter ke saath asli PDF bhi milega."):L("ये revision notes अपने शब्दों में हैं, किताब या किसी website की copy नहीं। सर PDF डालेंगे तो अध्याय के साथ असली PDF भी मिलेगा।","These revision notes are in our own words, not a copy of the book or any website. When sir uploads a PDF, it will appear with the chapter.","Ye revision notes apne shabdon mein hain, book ya kisi website ki copy nahi. Sir PDF dalenge to chapter ke saath asli PDF bhi milega.")}</p>
 </article>
 <div class="btn-row" style="margin-top:12px">
  ${index>0?`<button class="btn outline grow" onclick="openChapter(${index-1})">← ${L(`पिछला अध्याय ${index}`,`Previous Chapter ${index}`,`Pichla Chapter ${index}`)}</button>`:""}
  ${index<chapters.length-1?`<button class="btn outline grow" onclick="openChapter(${index+1})">${L(`अगला अध्याय ${index+2}`,`Next Chapter ${index+2}`,`Agla Chapter ${index+2}`)} →</button>`:""}
 </div>
 <div class="btn-row reader-download-bottom">
  ${pdf?`<a class="btn primary grow" href="${esc(pdf.file_url)}" target="_blank" rel="noopener" download>${L("सर का PDF download करो","Download sir's PDF","Sir ka PDF download karo")}</a>`:""}
  <button class="btn ${pdf?"outline":"primary"} grow" onclick="downloadNotesPDF()">${L("नोट्स PDF download करो","Download notes PDF","Notes PDF download karo")}</button>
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
function saveExamDraft(){if(!exam||!profile)return;store.set("examDraft",{testId:String(exam.test.id),name:profile.name,cls:profile.cls,board:profile.board,answers:exam.answers,current:exam.current,seconds:exam.seconds,savedAt:Date.now()})}
function startExam(id){
 const t=myTests().find(x=>String(x.id)===String(id));if(!t)return;
 const qs=normQuestions(t);if(!qs.length){toast(L("इस टेस्ट में सवाल नहीं हैं","This test has no questions","Is test mein sawal nahi hain"));return}
 const draft=store.get("examDraft",null);
 const restore=draft&&String(draft.testId)===String(t.id)&&profile&&draft.name===profile.name&&draft.cls===profile.cls&&draft.board===profile.board&&Array.isArray(draft.answers)&&draft.answers.length===qs.length;
 exam={test:t,questions:qs,answers:restore?draft.answers.slice():Array(qs.length).fill(-1),
  current:restore?Math.min(Math.max(draft.current||0,0),qs.length-1):0,
  seconds:restore&&draft.seconds>0?draft.seconds:(t.duration_minutes||30)*60,
  saved:!!restore};
 curPage="exam";render();
 clearInterval(examTimer);
 examTimer=setInterval(()=>{if(!exam)return;exam.seconds--;
  const el=$("#examClock");if(el){el.textContent=fmtClock(exam.seconds);el.classList.toggle("low",exam.seconds<60)}
  if(exam.seconds%10===0)saveExamDraft();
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
 <p class="exam-save" role="status">${exam.saved?L("✓ जवाब save हो गए — टेस्ट बंद करके फिर खोलोगे तो जवाब वहीं मिलेंगे","✓ Answers saved — if you close and reopen the test, your answers will still be here","✓ Jawab save ho gaye — test band karke phir khologe to jawab wahin milenge"):L("जवाब चुनते ही अपने आप save हो जाएगा","Your answer will save automatically as soon as you choose it","Jawab chunte hi apne aap save ho jayega")}</p>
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
function pickAnswer(i){exam.answers[exam.current]=i;exam.saved=true;saveExamDraft();renderExam()}
function gotoQ(i){exam.current=i;saveExamDraft();renderExam();window.scrollTo({top:0,behavior:"smooth"})}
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
 store.set("attempts",attempts);store.set("examDraft",null);stopExam();curPage="results";render();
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
 const locked=!!(admission&&admission.status==="approved");
 const school=profile.school||(admission&&admission.school)||"";
 $("#page-profile").innerHTML=pageHead(L("प्रोफ़ाइल","Profile","Profile"),"")+`
 <article class="card reveal"><div class="profile-head"><span class="big-avatar">${esc(profile.name.charAt(0).toUpperCase())}</span>
 <div><h2>${esc(profile.name)}</h2><p class="muted">${esc(profile.board)} · ${esc(classLabel(profile.cls))}${school?" · "+esc(school):""}</p></div></div>
 <form class="form" id="profileForm">
  <label>${L("नाम","Name","Naam")}<input id="pfName" value="${esc(profile.name)}" required maxlength="60"></label>
  <label>Board<select id="pfBoard" ${locked?"disabled":""}>${BOARDS.map(b=>`<option ${profile.board===b?"selected":""}>${b}</option>`).join("")}</select></label>
  <label>${L("क्लास","Class","Class")}<select id="pfClass" ${locked?"disabled":""}>${CLASSES.map(c=>`<option ${profile.cls===c?"selected":""}>${c}</option>`).join("")}</select></label>
  <label>${L("School का नाम","School name","School ka naam")}<input id="pfSchool" value="${esc(school)}" maxlength="120" ${locked?"disabled":""}></label>
  ${locked?`<p class="source-note">🔒 ${L("क्लास, board और school admin के पास lock हैं — बच्चा नहीं बदल सकता। बदलाव सिर्फ़ सर admin panel से करेंगे।","Class, board and school are locked with the admin — the student cannot change them. Only sir can change them from the admin panel.","Class, board aur school admin ke paas lock hain — bachha nahi badal sakta. Badlav sirf sir admin panel se karenge.")}</p>`:""}
  <button class="btn primary wide" type="submit">${L("Save करो","Save","Save karo")}</button>
  <p class="save-msg" id="profileSaveMsg" role="status" aria-live="polite" hidden></p>
 </form></article>
 <article class="card reveal settings-card">
  <h2>${L("सेटिंग्स","Settings","Settings")}</h2>
  <p class="settings-label">${L("भाषा","Language","Language")}</p>
  <div class="settings-lang" role="group" aria-label="${L("भाषा चुनें","Choose language","Language chunein")}">
   <button type="button" class="${lang==="hi"?"on":""}" aria-pressed="${lang==="hi"}" data-lang="hi" onclick="setLang('hi')">हिंदी</button>
   <button type="button" class="${lang==="en"?"on":""}" aria-pressed="${lang==="en"}" data-lang="en" onclick="setLang('en')">English</button>
   <button type="button" class="${lang==="hg"?"on":""}" aria-pressed="${lang==="hg"}" data-lang="hg" onclick="setLang('hg')">Hinglish</button>
  </div>
 </article>
 <div class="stack" style="margin-top:14px">
  <button class="btn outline wide" id="installBtn2" onclick="installApp()">${L("App install करो","Install the app","App install karo")}</button>
  <button class="btn outline wide" onclick="studentLogout()">${L("Logout","Logout","Logout")}</button>
  <button class="login-admin-link" onclick="showPage('admin')">Admin login</button>
 </div>
 <p class="developer-credit">Developer AMAN</p>`;
 $("#profileForm").addEventListener("submit",e=>{e.preventDefault();
  const msg=$("#profileSaveMsg");
  const showMsg=(ok,text)=>{if(msg){msg.hidden=false;msg.className="save-msg "+(ok?"ok":"err");msg.textContent=text}};
  const name=$("#pfName").value.trim();
  if(!name){showMsg(false,L("✗ नाम खाली है — नाम लिखकर फिर Save करो।","✗ Name is empty — type your name, then Save again.","✗ Naam khali hai — naam likhkar phir Save karo."));$("#pfName").focus();return}
  if(locked){
   profile={...profile,name,cls:admission.cls,board:admission.board,school:admission.school||""};
  }else{
   profile={name,board:$("#pfBoard").value,cls:$("#pfClass").value,school:$("#pfSchool").value.trim()};
  }
  store.set("profile",profile);
  const saved=store.get("profile",null);
  if(!saved||saved.name!==name){showMsg(false,L("✗ Save नहीं हुआ — फिर से कोशिश करो।","✗ Could not save — please try again.","✗ Save nahi hua — phir se koshish karo."));return}
  notesSubject=null;render();
  const m2=$("#profileSaveMsg");
  if(m2){m2.hidden=false;m2.className="save-msg ok";m2.textContent=L(`✓ Save हो गया — नाम अब ${name} है।`,`✓ Saved — your name is now ${name}.`,`✓ Save ho gaya — naam ab ${name} hai.`)}
  toast(L("Save हो गया","Saved","Save ho gaya"));refreshBackend();});
 syncInstallButtons();
}

function adminAuthed(){return sessionStorage.getItem("mti-admin")==="1"}
async function adminLogout(){try{await window.MTI_BACKEND.signOut()}catch(e){}
 sessionStorage.removeItem("mti-admin");curPage=studentHomePage();render()}
function adminGo(tab){adminTab=tab;renderAdmin();observeReveals()}
function classOptions(sel){return CLASSES.map(c=>`<option ${sel===c?"selected":""}>${c}</option>`).join("")}
function boardOptions(sel){return BOARDS.map(b=>`<option ${sel===b?"selected":""}>${b}</option>`).join("")}
const ALL_SUBJECTS=["Hindi","English","Maths","Science","Social Science","Sanskrit","EVS","Computer","GK","Drawing","Rhymes"];
function subjectOptions(){return ALL_SUBJECTS.map(x=>`<option value="${x}">${subName(x)}</option>`).join("")}
function statusLabel(st){return st==="pending"?L("लंबित","Pending","Pending"):st==="approved"?L("स्वीकृत","Approved","Approved"):st==="rejected"?L("अस्वीकृत","Rejected","Rejected"):st==="available"?L("लाइव","Live","Live"):st==="upcoming"?L("आने वाला","Upcoming","Upcoming"):st==="draft"?L("ड्राफ्ट","Draft","Draft"):st}
function renderAdmin(){
 const page=$("#page-admin");
 if(!adminAuthed()){
  const ready=window.MTI_BACKEND&&window.MTI_BACKEND.enabled;
  page.innerHTML=`<div class="admin-login-wrap"><div class="admin-login">
   <img class="admin-login-logo-wide" src="logo.png" alt="Mohit Teaching Institute">
   <span class="badge green">${L("केवल एडमिन","Admin only","Admin only")}</span><h1>${L("एडमिन लॉगिन","Admin Login","Admin Login")}</h1>
   <p>${L("केवल संस्थान के एडमिन का ईमेल पैनल खोलेगा।","Only the institute admin email will open the panel.","Sirf institute admin ka email panel kholega.")}</p>
   <form id="adminLoginForm">
    <label>${L("एडमिन ईमेल","Admin Email","Admin Email")}<input type="email" id="adminEmail" required placeholder="admin@example.com" autocomplete="username"></label>
    <label>${L("पासवर्ड","Password","Password")}<input type="password" id="adminPass" required placeholder="••••••••" autocomplete="current-password"></label>
    <p class="admin-error" id="adminErr"></p>
    <button class="btn primary wide" type="submit" ${ready?"":"disabled"}>${L("पैनल खोलो","Open panel","Panel kholo")}</button>
   </form>
   ${ready?"":`<small>${L("बैकएंड कॉन्फ़िग नहीं मिला — supabase-config.js जाँचो।","Backend config not found — check supabase-config.js.","Backend config nahi mila — supabase-config.js check karo.")}</small>`}
   <button class="login-admin-link" onclick="showPage(studentHomePage())">← ${L("छात्र ऐप","Student app","Student app")}</button>
  </div></div>`;
  const f=$("#adminLoginForm");
  if(f)f.addEventListener("submit",async e=>{e.preventDefault();
   const err=$("#adminErr");err.textContent=L("लॉगिन हो रहा है…","Logging in…","Login ho raha hai…");
   try{
    const {profile:p}=await window.MTI_BACKEND.signIn($("#adminEmail").value.trim(),$("#adminPass").value);
    if(!p||p.role!=="admin"){await window.MTI_BACKEND.signOut();err.textContent=L("यह ईमेल एडमिन का नहीं है। केवल संस्थान एडमिन लॉगिन कर सकता है।","This email is not the admin. Only the institute admin can log in.","Ye email admin ka nahi hai. Sirf institute admin login kar sakta hai.");return}
    sessionStorage.setItem("mti-admin","1");adminTab="overview";renderAdmin();refreshBackend();loadAdmissions();
   }catch(ex){err.textContent=ex.message||L("लॉगिन नहीं हुआ। ईमेल/पासवर्ड जाँचो।","Login failed. Check the email/password.","Login nahi hua. Email/password check karo.")}});
  return;
 }
 const tabs=[["overview",L("डैशबोर्ड","Dashboard","Dashboard")],["admissions",L("एडमिशन","Admission","Admission")+(admissionRequests.filter(r=>r.status==="pending").length?" ("+admissionRequests.filter(r=>r.status==="pending").length+")":"")],["announce",L("सूचना / छुट्टी","Updates / Holidays","Suchna / Chutti")],["notes",L("नोट्स PDF","Notes PDF","Notes PDF")],["tests",L("टेस्ट बनाओ","Create Test","Test banao")]];
 page.innerHTML=`<div class="admin-shell">
  <aside class="admin-side"><div class="admin-id"><img src="logo-mark.png" alt="" width="44" height="44"><div><strong>${L("मोहित सर","Mohit Sir","Mohit Sir")}</strong><small>${L("एडमिन पैनल","Admin Panel","Admin Panel")}</small></div><span class="admin-live">LIVE</span></div>
  <nav class="admin-nav">${tabs.map(([id,label])=>`<button class="${adminTab===id?"on":""}" onclick="adminGo('${id}')">${label}</button>`).join("")}</nav>
  <div class="admin-side-foot"><button onclick="showPage(studentHomePage())">${L("छात्र ऐप देखो","View student app","Student app dekho")}</button>
  <button onclick="adminLogout()">${L("लॉगआउट","Logout","Logout")}</button></div></aside>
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
  <span class="badge ${r.status==="pending"?"amber":r.status==="approved"?"green":"coral"}">${statusLabel(r.status)}</span>
  <h3>${esc(r.student_name)}</h3>
  <p class="muted">${esc(classLabel(r.class_name))} · ${esc(r.board)} · ${fmtDate(r.created_at)}</p>
  ${r.guardian_name?`<p>${L("अभिभावक","Guardian","Abhibhavak")}: ${esc(r.guardian_name)}</p>`:""}
  ${r.mobile?`<p>${L("मोबाइल","Mobile","Mobile")}: <a href="tel:${esc(r.mobile)}">${esc(r.mobile)}</a></p>`:""}
  ${r.school_name?`<p>${L("स्कूल","School","School")}: ${esc(r.school_name)}</p>`:""}
  ${r.address?`<p>${L("पता","Address","Pata")}: ${esc(r.address)}</p>`:""}
  <div class="form" style="margin-top:10px">
   <label>${L("बच्चे का नाम","Student name","Bachhe ka naam")}<input id="admName-${r.id}" maxlength="60" value="${esc(r.student_name||"")}"></label>
   <div class="grid2">
    <label>${L("क्लास","Class","Class")}<select id="admCls-${r.id}">${classOptions(r.class_name)}</select></label>
    <label>Board<select id="admBrd-${r.id}">${boardOptions(r.board)}</select></label>
   </div>
   <label>${L("स्कूल","School","School")}<input id="admSch-${r.id}" maxlength="120" value="${esc(r.school_name||"")}"></label>
   <div class="grid2">
    <label>${L("अभिभावक","Guardian","Abhibhavak")}<input id="admGrd-${r.id}" maxlength="60" value="${esc(r.guardian_name||"")}"></label>
    <label>${L("मोबाइल","Mobile","Mobile")}<input id="admMob-${r.id}" type="tel" inputmode="tel" maxlength="15" value="${esc(r.mobile||"")}"></label>
   </div>
   <label>${L("पता","Address","Pata")}<input id="admAdr-${r.id}" maxlength="200" value="${esc(r.address||"")}"></label>
   <button class="btn outline wide" onclick="saveAdmissionEdit('${r.id}')">${L("Detail बदलो (एडमिन) — छात्र ऐप में live जाएगा","Change details (admin) — goes live in the student app","Detail badlo (admin) — student app mein live jayega")}</button>
  </div>
  ${r.status==="pending"?`<div class="btn-row" style="margin-top:10px">
   <button class="btn primary grow" onclick="decideAdmission('${r.id}','approved')">${L("स्वीकार करो","Approve","Approve karo")}</button>
   <button class="btn outline grow" onclick="decideAdmission('${r.id}','rejected')">${L("अस्वीकार करो","Reject","Reject karo")}</button></div>`:""}
 </article>`;
 return adminHead(L("एडमिशन अनुरोध","Admission requests","Admission requests"),L("बच्चा form भरता है, तुम स्वीकार करोगे तब उसका ऐप खुलेगा।","The student fills the form; the app opens after you approve it.","Bachha form bharta hai, tum approve karoge tab uska app khulega."))+`
 <div class="kpi-row"><div class="kpi"><strong>${pend.length}</strong><small>${statusLabel("pending")}</small></div>
 <div class="kpi"><strong>${admissionRequests.filter(r=>r.status==="approved").length}</strong><small>${statusLabel("approved")}</small></div>
 <div class="kpi"><strong>${admissionRequests.filter(r=>r.status==="rejected").length}</strong><small>${statusLabel("rejected")}</small></div></div>
 <button class="btn outline wide" onclick="loadAdmissions()" style="margin-bottom:14px">${L("सूची ताज़ा करो","Refresh list","List refresh karo")}</button>
 ${pend.length?`<div class="stack">${pend.map(card).join("")}</div>`
  :`<div class="empty"><strong>${L("कोई लंबित अनुरोध नहीं है","No pending requests","Koi pending request nahi hai")}</strong><p>${L("नया बच्चा form भरेगा तो यहाँ दिखेगा।","A new student request will appear here.","Naya bachha form bharega to yahan dikhega.")}</p></div>`}
 ${done.length?`<div class="section-head"><h2>${L("पहले के फ़ैसले","Previous decisions","Pehle ke faisle")}</h2></div><div class="stack">${done.map(card).join("")}</div>`:""}`;
}
async function saveAdmissionEdit(id){
 const name=document.getElementById("admName-"+id).value.trim();
 const mobile=document.getElementById("admMob-"+id).value.trim();
 if(name.length<2){toast(L("नाम सही लिखो","Write a correct name","Naam sahi likho"));return}
 if(mobile&&!/^[0-9+ -]{10,15}$/.test(mobile)){toast(L("Mobile number सही लिखो (10 अंक)","Write a correct mobile number (10 digits)","Mobile number sahi likho (10 ank)"));return}
 try{
  const row=await window.MTI_BACKEND.adminUpdateAdmission(id,{
   student_name:name,
   class_name:document.getElementById("admCls-"+id).value,
   board:document.getElementById("admBrd-"+id).value,
   school_name:document.getElementById("admSch-"+id).value.trim()||null,
   guardian_name:document.getElementById("admGrd-"+id).value.trim()||null,
   mobile:mobile||null,
   address:document.getElementById("admAdr-"+id).value.trim()||null});
  /* Admin aur bachha ek hi phone par hon to usi waqt local bhi badal do. */
  if(row&&admission&&row.device_token===admission.token){
   admission={...admission,status:row.status,name:row.student_name,cls:row.class_name,board:row.board,
    school:row.school_name||"",guardian:row.guardian_name||"",mobile:row.mobile||"",address:row.address||""};
   store.set("admission",admission);
   if(row.status==="approved"){
    profile={name:row.student_name,cls:row.class_name,board:row.board,school:row.school_name||""};
    store.set("profile",profile);notesSubject=null;notesChapter=null;
   }
  }
  toast(L("Detail बदल गई — बच्चे के ऐप में live हो जाएगी","Details changed — they will go live in the student app","Detail badal gayi — bachhe ke app mein live ho jayegi"));
  await loadAdmissions();
 }catch(e){toast(L("बदलाव सेव नहीं हुआ: ","Change was not saved: ","Badlav save nahi hua: ")+(e.message||"error"))}
}
async function decideAdmission(id,status){
 if(status==="rejected"&&!confirm(L("क्या इस बच्चे का एडमिशन अनुरोध अस्वीकार कर दें?","Reject this student admission request?","Is bachhe ki admission request reject kar dein?")))return;
 try{
  await window.MTI_BACKEND.adminDecideAdmission(id,status);
  toast(status==="approved"?L("स्वीकार हो गया — बच्चे का ऐप खुल जाएगा","Approved — the student app will open","Approve ho gaya — bachhe ka app khul jayega"):L("अस्वीकार हो गया","Rejected","Reject ho gaya"));
  await loadAdmissions();
 }catch(e){toast(L("फ़ैसला सेव नहीं हुआ: ","Decision was not saved: ","Faisla save nahi hua: ")+(e.message||"error"))}
}

function adminOverview(){
 return adminHead(L("एडमिन डैशबोर्ड","Admin Dashboard","Admin Dashboard"),L("सूचना, नोट्स PDF और टेस्ट — सब यहीं से छात्र तक जाएगा।","Updates, notes PDFs and tests — everything reaches students from here.","Suchna, notes PDF aur test — sab yahin se student tak jayega."))+`
 <div class="kpi-row">
  <div class="kpi"><strong>${admissionRequests.filter(r=>r.status==="pending").length}</strong><small>${L("एडमिशन लंबित","Pending admissions","Admission pending")}</small></div>
  <div class="kpi"><strong>${announcements.length}</strong><small>${L("सूचना","Updates","Suchna")}</small></div>
  <div class="kpi"><strong>${notesFiles.length}</strong><small>${L("नोट्स PDF","Notes PDF","Notes PDF")}</small></div>
  <div class="kpi"><strong>${adminTests.length}</strong><small>${L("टेस्ट","Tests","Test")}</small></div>
  <div class="kpi"><strong>${adminTests.filter(t=>t.status==="available").length}</strong><small>${L("लाइव टेस्ट","Live tests","Live test")}</small></div>
 </div>
 <div class="grid2">
  <article class="admin-card"><h3>${L("एडमिशन अनुरोध","Admission requests","Admission requests")}</h3><p class="muted">${L("नए बच्चों को स्वीकार/अस्वीकार करो।","Approve or reject new students.","Naye bachhe approve/reject karo.")}</p><button class="btn primary" onclick="adminGo('admissions')">${L("एडमिशन देखो","View admissions","Admission dekho")}</button></article>
  <article class="admin-card"><h3>${L("छुट्टी / सूचना भेजो","Send holiday / update","Chutti / suchna bhejo")}</h3><p class="muted">${L("छात्र के डैशबोर्ड पर दिखेगी।","It will appear on the student dashboard.","Student ke dashboard par dikhegi.")}</p><button class="btn primary" onclick="adminGo('announce')">${L("सूचना लिखो","Write update","Suchna likho")}</button></article>
  <article class="admin-card"><h3>${L("नोट्स PDF अपलोड","Upload notes PDF","Notes PDF upload")}</h3><p class="muted">${L("क्लास, बोर्ड, विषय, अध्याय चुनकर PDF डालो।","Choose class, board, subject and chapter, then add the PDF.","Class, board, subject, chapter chunke PDF dalo.")}</p><button class="btn primary" onclick="adminGo('notes')">${L("PDF अपलोड करो","Upload PDF","PDF upload karo")}</button></article>
  <article class="admin-card"><h3>${L("अपना टेस्ट लगाओ","Set your test","Apna test lagao")}</h3><p class="muted">${L("सवाल तुम बनाओगे, वही छात्र को दिखेंगे।","You create the questions students will see.","Sawal tum banaoge, wahi student ko dikhenge.")}</p><button class="btn primary" onclick="adminGo('tests')">${L("टेस्ट बनाओ","Create test","Test banao")}</button></article>
 </div>`;
}
function adminAnnounce(){
 return adminHead(L("सूचना / छुट्टी","Updates / Holidays","Suchna / Chutti"),L("छुट्टी, समय बदलाव या कोई भी अपडेट छात्र को भेजो।","Send holidays, timing changes or any update to students.","Chutti, timing change ya koi bhi update student ko bhejo."))+`
 <article class="admin-card"><form class="form" id="annForm">
  <label>${L("सूचना का प्रकार","Update type","Suchna ki type")}<select id="annCat"><option value="chutti">${L("छुट्टी","Holiday","Chutti")}</option><option value="update">${L("आम सूचना","General update","Aam suchna")}</option><option value="test">${L("टेस्ट सूचना","Test update","Test suchna")}</option></select></label>
  <label>${L("शीर्षक","Title","Title")}<input id="annTitle" required maxlength="120" placeholder="${L("जैसे: कल छुट्टी रहेगी","For example: Holiday tomorrow","Jaise: Kal chutti rahegi")}"></label>
  <label>${L("पूरी बात","Full message","Poori baat")}<textarea id="annBody" required rows="3" placeholder="${L("जैसे: कल बारिश की वजह से ट्यूशन बंद रहेगा।","For example: Tuition will be closed tomorrow due to rain.","Jaise: Kal barish ki wajah se tuition band rahega.")}"></textarea></label>
  <div class="grid2"><label>${L("क्लास","Class","Class")}<select id="annClass"><option value="">${L("सब क्लास","All classes","Sab class")}</option>${classOptions()}</select></label>
  <label>Board<select id="annBoard"><option value="">${L("दोनों बोर्ड","Both boards","Dono board")}</option>${boardOptions()}</select></label></div>
  <label>${L("तारीख़","Date","Date")}<input type="date" id="annDate"></label>
  <button class="btn primary wide" type="submit">${L("सूचना भेजो","Send update","Suchna bhejo")}</button>
 </form></article>
 <div class="stack" style="margin-top:14px">${announcements.length?announcements.map(a=>`
  <article class="admin-card"><span class="badge ${a.category==="chutti"?"coral":"green"}">${a.category==="chutti"?L("छुट्टी","Holiday","Chutti"):a.category==="test"?L("टेस्ट सूचना","Test update","Test suchna"):L("सूचना","Update","Suchna")}</span>
  <h3>${esc(a.title)}</h3><p>${esc(a.body)}</p><small class="muted">${esc(a.class_name||L("सब क्लास","All classes","Sab class"))} · ${esc(a.board||L("दोनों बोर्ड","Both boards","Dono board"))} · ${fmtDate(a.event_date||a.created_at)}</small>
  <div class="btn-row" style="margin-top:10px"><button class="btn outline" onclick="deleteAnnouncement('${a.id}')">${L("हटाओ","Delete","Delete")}</button></div></article>`).join("")
 :`<div class="empty"><strong>${L("अभी कोई सूचना नहीं भेजी","No updates sent yet","Abhi koi suchna nahi bheji")}</strong></div>`}</div>`;
}
function adminNotes(){
 return adminHead(L("नोट्स PDF अपलोड","Upload notes PDF","Notes PDF upload"),L("PDF क्लास/बोर्ड/विषय/अध्याय के साथ छात्र को मिलेगा, डाउनलोड भी होगा।","Students will get the PDF by class/board/subject/chapter and can download it.","PDF class/board/subject/chapter ke saath student ko milega, download bhi hoga."))+`
 <article class="admin-card"><form class="form" id="noteForm">
  <label>${L("नोट्स का शीर्षक","Notes title","Notes ka title")}<input id="noteTitle" required maxlength="140" placeholder="${L("जैसे: Real Numbers नोट्स","For example: Real Numbers notes","Jaise: Real Numbers notes")}"></label>
  <div class="grid2"><label>${L("क्लास","Class","Class")}<select id="noteClass">${classOptions("Class 10")}</select></label>
  <label>Board<select id="noteBoard">${boardOptions()}</select></label></div>
  <div class="grid2"><label>${L("विषय","Subject","Subject")}<select id="noteSubject">${subjectOptions()}</select></label>
  <label>${L("अध्याय का नाम","Chapter name","Chapter ka naam")}<input id="noteChapter" required maxlength="160" placeholder="${L("किताब वाला अध्याय नाम","Chapter name from the book","Book wala chapter naam")}"></label></div>
  <label>${L("PDF फ़ाइल","PDF file","PDF file")}<input type="file" id="noteFile" accept="application/pdf" required></label>
  <p class="muted" id="noteStatus"></p>
  <button class="btn primary wide" type="submit">${L("PDF अपलोड करो","Upload PDF","PDF upload karo")}</button>
 </form></article>
 <div class="stack" style="margin-top:14px">${notesFiles.length?notesFiles.map(n=>`
  <article class="admin-card"><h3>${esc(n.title)}</h3>
  <p class="muted">${esc(n.class_name)} · ${esc(n.board)} · ${esc(subName(n.subject))} · ${esc(n.chapter)}</p>
  <div class="btn-row"><a class="btn outline" href="${esc(n.file_url)}" target="_blank" rel="noopener">${L("PDF खोलो","Open PDF","PDF kholo")}</a>
  <button class="btn outline" onclick="deleteNote('${n.id}')">${L("हटाओ","Delete","Delete")}</button></div></article>`).join("")
 :`<div class="empty"><strong>${L("अभी कोई PDF अपलोड नहीं है","No PDFs uploaded yet","Abhi koi PDF upload nahi hai")}</strong><p>${L("ऊपर से पहला नोट्स PDF डालो।","Add the first notes PDF above.","Upar se pehla notes PDF dalo.")}</p></div>`}</div>`;
}
function questionBlock(i){
 return`<fieldset class="qblock"><legend>${L("सवाल","Question","Sawal")} ${i+1}</legend>
 <label>${L("सवाल","Question","Sawal")}<textarea class="q-text-in" rows="2" required placeholder="${L("सवाल लिखो","Write the question","Sawal likho")}"></textarea></label>
 <div class="grid2">${[0,1,2,3].map(o=>`<label>${L("विकल्प","Option","Option")} ${"ABCD"[o]}<input class="q-opt" required placeholder="${L("विकल्प","Option","Option")} ${"ABCD"[o]}"></label>`).join("")}</div>
 <label>${L("सही जवाब","Correct answer","Sahi jawab")}<select class="q-ans">${[0,1,2,3].map(o=>`<option value="${o}">${"ABCD"[o]}</option>`).join("")}</select></label>
 </fieldset>`;
}
function adminTestsView(){
 return adminHead(L("टेस्ट बनाओ","Create Test","Test banao"),L("सवाल तुम लिखोगे — ऐप अपने से कोई टेस्ट नहीं लगाएगा।","You write the questions — the app will not set any test by itself.","Sawal tum likhoge — app apne se koi test nahi lagayega."))+`
 <article class="admin-card"><form class="form" id="testForm">
  <label>${L("टेस्ट का नाम","Test name","Test ka naam")}<input id="testTitle" required maxlength="140" placeholder="${L("जैसे: Maths Weekly Test","For example: Maths Weekly Test","Jaise: Maths Weekly Test")}"></label>
  <div class="grid2"><label>${L("क्लास","Class","Class")}<select id="testClass">${classOptions("Class 10")}</select></label>
  <label>Board<select id="testBoard">${boardOptions()}</select></label></div>
  <div class="grid2"><label>${L("विषय","Subject","Subject")}<select id="testSubject">${subjectOptions()}</select></label>
  <label>${L("समय (मिनट)","Time (minutes)","Time (minute)")}<input id="testDuration" type="number" min="1" max="300" value="30" required></label></div>
  <label>${L("सिलेबस / अध्याय","Syllabus / chapter","Syllabus / chapter")}<input id="testSyllabus" maxlength="200" placeholder="${L("जैसे: अध्याय 1-2","For example: Chapter 1-2","Jaise: Chapter 1-2")}"></label>
  <div class="grid2"><label>${L("तारीख़","Date","Date")}<input id="testDate" type="date"></label>
  <label>${L("स्थिति","Status","Status")}<select id="testStatus"><option value="available">${L("अभी लाइव करो","Make live now","Abhi live karo")}</option><option value="upcoming">${L("आने वाला","Upcoming","Aane wala (upcoming)")}</option><option value="draft">${L("ड्राफ्ट (छात्र को नहीं दिखेगा)","Draft (hidden from students)","Draft (student ko nahi dikhega)")}</option></select></label></div>
  <div id="qBlocks">${Array.from({length:adminQCount},(_,i)=>questionBlock(i)).join("")}</div>
  <button class="btn outline wide" type="button" onclick="addQuestionBlock()">+ ${L("एक सवाल और जोड़ो","Add another question","Ek sawal aur jodo")}</button>
  <button class="btn primary wide" type="submit">${L("टेस्ट लगाओ","Set test","Test lagao")}</button>
 </form></article>
 <div class="stack" style="margin-top:14px">${adminTests.length?adminTests.map(t=>`
  <article class="admin-card"><span class="badge ${t.status==="available"?"green":"amber"}">${statusLabel(t.status)}</span>
  <h3>${esc(t.title)}</h3><p class="muted">${esc(t.class_name)} · ${esc(t.board)} · ${esc(subName(t.subject))} · ${Array.isArray(t.questions)?t.questions.length:0} ${L("सवाल","questions","sawal")} · ${fmtDate(t.scheduled_at)}</p>
  <button class="btn outline" onclick="deleteAdminTest('${t.id}')">${L("हटाओ","Delete","Delete")}</button></article>`).join("")
 :`<div class="empty"><strong>${L("अभी कोई टेस्ट नहीं लगाया","No tests set yet","Abhi koi test nahi lagaya")}</strong></div>`}</div>`;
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
   toast(L("सूचना भेज दी","Update sent","Suchna bhej di"));await refreshBackend();renderAdmin();
  }catch(ex){toast(L("सूचना नहीं गई: ","Update was not sent: ","Suchna nahi gayi: ")+(ex.message||"error"))}});
 const note=$("#noteForm");
 if(note)note.addEventListener("submit",async e=>{e.preventDefault();
  const file=$("#noteFile").files[0];const st=$("#noteStatus");if(!file)return;
  if(file.type!=="application/pdf"){st.textContent=L("केवल PDF फ़ाइल चलेगी।","Only a PDF file will work.","Sirf PDF file chalegi.");return}
  if(file.size>20*1024*1024){st.textContent=L("PDF 20 MB से बड़ा है, छोटा करो।","The PDF is larger than 20 MB; make it smaller.","PDF 20 MB se bada hai, chhota karo.");return}
  st.textContent=L("अपलोड हो रहा है…","Uploading…","Upload ho raha hai…");
  try{await window.MTI_BACKEND.adminUploadNote(file,{
   title:$("#noteTitle").value.trim(),class_name:$("#noteClass").value,board:$("#noteBoard").value,
   subject:$("#noteSubject").value,chapter:$("#noteChapter").value.trim()});
   toast(L("नोट्स PDF अपलोड हो गया","Notes PDF uploaded","Notes PDF upload ho gaya"));await refreshBackend();renderAdmin();
  }catch(ex){st.textContent=L("अपलोड नहीं हुआ: ","Upload failed: ","Upload nahi hua: ")+(ex.message||"error")+L(" — SQL वाला चरण जाँचो।"," — check the SQL step."," — SQL wala step check karo.")}});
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
   adminQCount=1;toast(L("टेस्ट लग गया","Test set","Test lag gaya"));await refreshBackend();renderAdmin();
  }catch(ex){toast(L("टेस्ट नहीं लगा: ","Test was not set: ","Test nahi laga: ")+(ex.message||"error"))}});
}
async function deleteAnnouncement(id){if(!confirm(L("क्या यह सूचना हटाएँ?","Delete this update?","Ye suchna delete kar dein?")))return;
 try{await window.MTI_BACKEND.adminDeleteAnnouncement(id);await refreshBackend();renderAdmin()}catch(e){toast(L("हटाया नहीं गया","Could not delete","Delete nahi hua"))}}
async function deleteNote(id){if(!confirm(L("क्या यह नोट्स PDF हटाएँ?","Delete this notes PDF?","Ye notes PDF delete kar dein?")))return;
 try{await window.MTI_BACKEND.adminDeleteNote(id);await refreshBackend();renderAdmin()}catch(e){toast(L("हटाया नहीं गया","Could not delete","Delete nahi hua"))}}
async function deleteAdminTest(id){if(!confirm(L("क्या यह टेस्ट हटाएँ?","Delete this test?","Ye test delete kar dein?")))return;
 try{await window.MTI_BACKEND.adminDeleteTest(id);await refreshBackend();renderAdmin()}catch(e){toast(L("हटाया नहीं गया","Could not delete","Delete nahi hua"))}}

function toggleTheme(){const n=document.documentElement.dataset.theme==="dark"?"light":"dark";
 document.documentElement.dataset.theme=n;store.set("theme",n)}
let deferredPrompt=null;
function isPhone(){
 const ua=navigator.userAgent||"";
 const mobileUA=/Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua);
 const w=Math.min(innerWidth||9999,screen.width||9999);
 const touch=(navigator.maxTouchPoints||0)>0||matchMedia("(pointer: coarse)").matches;
 /* Phone hamesha: mobile UA, ya chhoti screen, ya touch wali 900px tak ki screen.
    PC (badi screen, bina touch) par button nahi aayega. */
 return mobileUA||w<=640||(touch&&w<=900);
}
window.addEventListener("beforeinstallprompt",e=>{
 if(!isPhone())return; /* PC par install button nahi dikhana */
 e.preventDefault();deferredPrompt=e;syncInstallButtons();
});
window.addEventListener("appinstalled",()=>{window.__mtiInstalledNow=true;try{localStorage.removeItem("mti2-appInstalled")}catch(e){}deferredPrompt=null;syncInstallButtons()});
window.addEventListener("resize",syncInstallButtons);
window.addEventListener("orientationchange",()=>setTimeout(syncInstallButtons,120));
function isStandalone(){return matchMedia("(display-mode: standalone)").matches||navigator.standalone===true}
function appInstalled(){
 /* Purana localStorage flag button ko hamesha ke liye chhupa deta tha — use saaf karo.
    Asli installed haal sirf standalone mode ya isi session ke appinstalled se mano. */
 try{localStorage.removeItem("mti2-appInstalled")}catch(e){}
 return isStandalone()||window.__mtiInstalledNow===true||window.__mtiRelatedInstalled===true;
}
let relatedCheckDone=false;
function checkRelatedInstalled(){
 if(relatedCheckDone||!navigator.getInstalledRelatedApps)return;
 relatedCheckDone=true;
 navigator.getInstalledRelatedApps().then(apps=>{
  if(apps&&apps.length){window.__mtiRelatedInstalled=true;syncInstallButtons()}
 }).catch(()=>{});
}
function syncInstallButtons(){
 /* Sirf phone par, install hote hi gayab. Prompt aaye ya na aaye, button dikhega. */
 const hide=!isPhone()||appInstalled();
 const b=$("#installBtn");if(b){b.hidden=hide;b.style.display=hide?"none":"inline-flex"}
 const b2=$("#installBtn2");if(b2)b2.style.display=hide?"none":"";
 if(!hide)checkRelatedInstalled();
}
async function installApp(){
 if(!isPhone()||appInstalled()){syncInstallButtons();return}
 if(deferredPrompt){deferredPrompt.prompt();const r=await deferredPrompt.userChoice;
  if(r.outcome==="accepted")window.__mtiInstalledNow=true;deferredPrompt=null;syncInstallButtons();return}
 const ios=/iPhone|iPad|iPod/i.test(navigator.userAgent||"");
 toast(ios
  ?L("Safari mein Share dabao, phir 'Add to Home Screen' चुनो","In Safari tap Share, then choose 'Add to Home Screen'","Safari mein Share dabao, phir 'Add to Home Screen' chuno")
  :L("Chrome menu (⋮) से 'Install app' / 'Add to Home screen' चुनो","Choose 'Install app' / 'Add to Home screen' from the Chrome menu (⋮)","Chrome menu (⋮) se 'Install app' / 'Add to Home screen' chuno"));
}
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)e.target.classList.add("in")}),{threshold:0,rootMargin:"0px 0px -5% 0px"});
function observeReveals(){$$(".reveal:not(.in)").forEach((el,i)=>{el.style.transitionDelay=(i%5*55)+"ms";io.observe(el)})}

function setLang(next){if(!["hi","en","hg"].includes(next))return;lang=next;store.set("lang",lang);render()}
const ib=$("#installBtn");if(ib)ib.addEventListener("click",installApp);
syncInstallButtons();
render();
refreshBackend();
refreshAdmission(true);
/* Live sync: har 15 second (screen dikh rahi ho tab), app par wapas
   aane par aur internet wapas aane par admin ka badlav turant milega. */
setInterval(()=>{if(!document.hidden)refreshAdmission()},15000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshAdmission(true)});
window.addEventListener("focus",()=>refreshAdmission());
window.addEventListener("pageshow",()=>refreshAdmission(true));
window.addEventListener("online",()=>refreshAdmission(true));
setTimeout(()=>{const s=$("#splash");if(s)s.classList.add("hide")},700);
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).catch(()=>{});
