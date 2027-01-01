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
 if(n===3)return["Hindi","English","Maths","EVS","Art","PE"];
 if(n<=5)return["Hindi","English","Maths","EVS","Computer","GK"];
 const core=["Hindi","English","Maths","Science","Social Science","Sanskrit","Computer"];
 if(board==="UP Board"&&n>=9)return core.concat(["Home Science","Commerce","Agriculture","Drawing"]);
 return core;}
const SUB_HI={Hindi:"हिंदी",English:"अंग्रेज़ी",Maths:"गणित",Science:"विज्ञान","Social Science":"सामाजिक विज्ञान",Sanskrit:"संस्कृत",Drawing:"चित्रकला",Rhymes:"कविताएँ",EVS:"पर्यावरण अध्ययन",Computer:"कंप्यूटर",GK:"सामान्य ज्ञान",Art:"कला",PE:"खेल-कूद","Home Science":"गृह विज्ञान",Commerce:"वाणिज्य",Agriculture:"कृषि विज्ञान"};
function subjLang(board,subject){if(subject==="Hindi")return"hi";if(board==="UP Board")return subject==="English"?"en":"hi";if(board==="CBSE")return"en";return lang}
function subName(s,board){const b=board||(profile?profile.board:"");return subjLang(b,s)==="hi"?(SUB_HI[s]||s):s}
function chaptersFor(cls,sub,board){
 if(sub==="Art"&&cls==="Class 3")return Array.from({length:20},(_,i)=>({en:"Chapter "+(i+1),hi:"अध्याय "+(i+1)}));
 if(sub==="PE"&&cls==="Class 3")return Array.from({length:7},(_,i)=>({en:"Chapter "+(i+1),hi:"अध्याय "+(i+1)}));
 if(sub==="EVS"&&cls==="Class 3"&&board==="UP Board")return Array.from({length:24},(_,i)=>({en:"Chapter "+(i+1),hi:"अध्याय "+(i+1)}));
 const raw=(((SYL.chapters||{})[board]||{})[cls]||{})[sub]||[];
 return raw.map(e=>{const p=String(e).split("|");return{en:p[0].trim(),hi:(p[1]||p[0]).trim()}});
}
function bookFor(cls,sub,board){return(((SYL.books||{})[board]||{})[cls]||{})[sub]||""}
/* Book ka naam: official book ho to wahi, warna saaf sach —
   PG/LKG/UKG ki board book hoti hi nahi (institute plan hai),
   Computer/GK/extra subject school ki book se chalte hain. */
function bookLabel(cls,sub,board){const b=bookFor(cls,sub,board);if(b)return b;
 if(classNum(cls)<=0)return L("Institute ka pre-primary plan","Institute pre-primary plan","Institute ka pre-primary plan");
 return L("School ki book ke hisaab se","As per the school textbook","School ki book ke hisaab se")}
function chapterTitle(ch,board,subject){const b=board||(profile?profile.board:"");const s=subject||(typeof notesSubject!=="undefined"?notesSubject:"");return subjLang(b,s)==="hi"?ch.hi:ch.en}
function chapterLabel(n){return L(`अध्याय ${n}`,`Chapter ${n}`,`Chapter ${n}`)}

let profile=store.get("profile",null);
let admission=store.get("admission",null);
/* Demo/test placeholder text profile mein dikhe to saaf kar do */
function cleanDemoText(o){if(!o)return o;["school","name"].forEach(k=>{if(o[k]&&/\b(demo|sample|test school|dummy)\b/i.test(o[k]))o[k]=k==="name"?"":o[k].replace(/\b(demo|sample|test school|dummy)\b/gi,"").trim()});return o}
profile=cleanDemoText(profile);admission=cleanDemoText(admission);
let admissionEdit=false;
let curPage=profile?"dashboard":(admission&&admission.status==="approved"?"login":"admission");
let loginBoard=profile?profile.board:"CBSE";
let notesSubject=null, notesChapter=null, notesTab="notes";
let announcements=store.get("announcementsCache",[]);
let notesFiles=store.get("notesCache",[]);
let adminTests=store.get("testsCache",[]);
let attempts=store.get("attempts",[]);
let exam=null, examTimer=null;
let adminTab="overview", adminQCount=1, adminSylCls="Class 1", adminSylBoard="CBSE", adminSylSubject="";
let admissionRequests=[];
let feeRecords=[];
let adminResults=[];
let myFee=store.get("myFee",null);

/* ---- Notifications: har update (suchna/test/notes PDF/fees) par alert ----
   Sach ye hai: app khula ho ya background tab mein ho, tab har minute
   backend check karke naya update milte hi in-app notification (bell +
   toast) aur permission mili ho to phone/browser notification (logo ke
   saath) jata hai. App poori tarah band ho to notification bhejne ke
   liye alag backend push server (VAPID) chahiye hota hai — woh abhi
   nahi hai, isliye band app par push ka jhootha vaada nahi karte.
   Service worker mein push handler taiyaar rakha hai taaki kal ko
   backend push lage to yahi chal jaye. */
let notifOn=true; /* setting nahi hai — notification hamesha on */
let notifInbox=store.get("notifInbox",[]);
let notifSeen=store.get("notifSeen",null);
function notifSupported(){return "Notification" in window}
function notifPermission(){return notifSupported()?Notification.permission:"unsupported"}
function notifUnread(){return notifInbox.filter(n=>!n.read).length}
function syncNotifBell(){
 const b=$("#notifBell");if(!b)return;
 const show=!!profile&&curPage!=="admin";
 b.style.display=show?"":"none";
 const c=$("#notifCount"),n=notifUnread();
 if(c){c.textContent=n>9?"9+":String(n);c.hidden=!n}
}
async function browserNotify(title,body,page,tag){
 if(!notifOn||notifPermission()!=="granted")return;
 const opts={body,icon:"logo-mark.png",badge:"icon-192.png",tag:tag||"mti-update",data:{page:page||"dashboard"}};
 try{
  if("serviceWorker" in navigator){
   const reg=await navigator.serviceWorker.getRegistration();
   if(reg&&reg.showNotification){await reg.showNotification(title,opts);return}
  }
 }catch(e){}
 try{const n=new Notification(title,opts);n.onclick=()=>{window.focus();showPage(page||"dashboard");n.close()}}catch(e){}
}
function pushNotif(type,title,body,page){
 const item={id:Date.now()+"-"+Math.random().toString(36).slice(2,7),type,title,body,page:page||"dashboard",at:new Date().toISOString(),read:false};
 notifInbox=[item,...notifInbox].slice(0,30);
 store.set("notifInbox",notifInbox);
 syncNotifBell();
 if(notifOn){
  toast(title);
  browserNotify(title,body,page,"mti-"+type+"-"+item.id);
 }
 return item;
}
function notifIds(list,keyFn){return list.map(keyFn)}
function detectUpdates(){
 if(!profile)return;
 const ann=myAnnouncements(),tests=myTests(),notes=myNotes();
 const annIds=notifIds(ann,a=>String(a.id??(a.title+"|"+(a.created_at||a.event_date||""))));
 const testIds=notifIds(tests,t=>String(t.id??(t.title+"|"+(t.subject||""))));
 const noteIds=notifIds(notes,n=>String(n.id??(n.subject+"|"+(n.chapter||"")+"|"+(n.file_name||n.title||""))));
 if(!notifSeen||!notifSeen.init){
  /* Pehli baar purane update par notification ki baarish nahi —
     abhi jo hai use 'dekha hua' maan lo, iske baad ka naya hi alert karega. */
  notifSeen={init:true,ann:annIds,tests:testIds,notes:noteIds,feeInit:(notifSeen&&notifSeen.feeInit)||false,feeSig:(notifSeen&&notifSeen.feeSig)||""};
  store.set("notifSeen",notifSeen);return;
 }
 const fresh=[];
 ann.forEach((a,i)=>{if(!notifSeen.ann.includes(annIds[i]))fresh.push(["announcement",
   (a.category==="chutti"?L("छुट्टी की सूचना","Holiday update","Chutti ki suchna"):L("सर की नई सूचना","New update from Sir","Sir ki nayi suchna"))+" — "+(a.title||""),
   a.body||"","dashboard"])});
 tests.forEach((t,i)=>{if(!notifSeen.tests.includes(testIds[i]))fresh.push(["test",
   L("नया टेस्ट लग गया","New test is set","Naya test lag gaya")+" — "+(t.title||""),
   testScopeLabel(t).replace(/<[^>]+>/g,""),"tests"])});
 notes.forEach((n,i)=>{if(!notifSeen.notes.includes(noteIds[i]))fresh.push(["notes",
   L("नए नोट्स PDF आए","New notes PDF added","Naye notes PDF aaye"),
   subName(n.subject||"")+(n.chapter?" · "+n.chapter:""),"notes"])});
 notifSeen.ann=[...new Set([...notifSeen.ann,...annIds])].slice(-200);
 notifSeen.tests=[...new Set([...notifSeen.tests,...testIds])].slice(-200);
 notifSeen.notes=[...new Set([...notifSeen.notes,...noteIds])].slice(-200);
 store.set("notifSeen",notifSeen);
 fresh.slice(0,5).forEach(f=>pushNotif(f[0],f[1],f[2],f[3]));
 if(fresh.length>5)pushNotif("update",L(`${fresh.length} नए update आए`,`${fresh.length} new updates`,`${fresh.length} naye update aaye`),"","dashboard");
}
function detectFeeUpdate(){
 if(!profile)return;
 const sig=myFee?JSON.stringify([myFee.total_amount,myFee.paid_amount,myFee.due_date||"",myFee.note||""]):"none";
 if(!notifSeen)notifSeen={init:false,ann:[],tests:[],notes:[],feeInit:false,feeSig:""};
 if(!notifSeen.feeInit){notifSeen.feeInit=true;notifSeen.feeSig=sig;store.set("notifSeen",notifSeen);return}
 if(notifSeen.feeSig===sig)return;
 notifSeen.feeSig=sig;store.set("notifSeen",notifSeen);
 if(myFee){
  const rem=feeRemaining(myFee);
  pushNotif("fees",L("फ़ीस की जानकारी update हुई","Fees details updated","Fees ki jaankari update hui"),
   rem>0?L(`बची फ़ीस ${fmtMoney(rem)}${myFee.due_date?" · आख़िरी तारीख़ "+fmtDate(myFee.due_date):""}`,
           `Remaining fees ${fmtMoney(rem)}${myFee.due_date?" · due date "+fmtDate(myFee.due_date):""}`,
           `Bachi fees ${fmtMoney(rem)}${myFee.due_date?" · aakhri date "+fmtDate(myFee.due_date):""}`)
        :L("फ़ीस पूरी दे दी गई है।","Fees are fully paid.","Fees poori de di gayi hai."),
   "dashboard");
 }
}
async function enableNotifications(){
 if(!notifSupported()){
  toast(L("इस browser में notification नहीं चलता — app के अंदर bell में update मिलेगा।",
          "This browser does not support notifications — updates will show in the bell inside the app.",
          L("इस browser में notification नहीं चलता — app के अंदर bell में update मिलेगा।","Notifications do not work in this browser — updates will appear in the app bell.","Is browser mein notification nahi chalta — app ke andar bell mein update milega.")));
  notifOn=true;store.set("notifOn",true);render();return;
 }
 let perm=Notification.permission;
 if(perm==="default"){try{perm=await Notification.requestPermission()}catch(e){}}
 notifOn=true;store.set("notifOn",true);
 if(perm==="granted"){
  toast(L("Notification चालू हो गया","Notifications are on","Notification chalu ho gaya"));
  browserNotify("Mohit Teaching Institute",
   L("अब सर की सूचना, टेस्ट और फ़ीस update पर notification आएगा।",
     "You will now get a notification for Sir's updates, tests and fees changes.",
     "Ab Sir ki suchna, test aur fees update par notification aayega."),
   "dashboard","mti-welcome");
 }else if(perm==="denied"){
  toast(L("Notification बंद है — browser की site setting से allow करो। तब तक app के bell में update मिलेगा।",
          "Notifications are blocked — allow them in the browser site settings. Till then, updates will show in the bell inside the app.",
          L("Notification बंद है — browser की site setting से allow करो। तब तक app के bell में update मिलेगा।","Notifications are off — allow them from the browser site settings. Until then, updates will appear in the app bell.","Notification band hai — browser ki site setting se allow karo. Tab tak app ke bell mein update milega.")));
 }
 render();
}
function toggleNotifications(){
 if(notifOn&&notifPermission()==="granted"){
  notifOn=false;store.set("notifOn",false);
  toast(L("Notification बंद कर दिया","Notifications turned off","Notification band kar diya"));
  render();return;
 }
 enableNotifications();
}
/* App download/install karte hi, ya pehli baar app kholkar kahin tap
   karte hi notification permission maango — setting mein jaane ki
   zaroorat nahi. Browser bina tap ke permission nahi deta, isliye
   pehle tap par maangna hi sahi tareeka hai. */
/* Student ko notification ka sirf EK hi option milega — Allow.
   App ke andar koi Skip / Baad mein / Band karo button nahi hai.
   Jab tak Allow nahi karega, ye screen har baar app khulne par aayegi.
   (Phone/browser ke apne permission box mein Allow/Block browser
   deta hai — woh box browser ka hai, app use badal nahi sakta.) */
function askNotifPermission(){
 if(!profile||curPage==="admin"||!notifSupported())return;
 if(Notification.permission==="granted")return;
 const denied=Notification.permission==="denied";
 openModal(`<div style="text-align:center;padding:6px 2px">
  <h2>${L("Notification Allow करो","Allow notifications","Notification Allow karo")}</h2>
  <p>${L("सर की सूचना, छुट्टी, नया टेस्ट और फ़ीस reminder तुम्हारे phone पर आएगा। इसके लिए notification Allow करना ज़रूरी है।","Sir's updates, holidays, new tests and fees reminders will reach your phone. Allowing notifications is necessary for this.","Sir ki suchna, chutti, naya test aur fees reminder tumhare phone par aayega. Iske liye notification Allow karna zaroori hai.")}</p>
  ${denied?`<p class="source-note">${L("Notification browser में बंद है। Browser की site setting (taala wala icon) से Notifications को Allow करो, फिर app दोबारा खोलो।","Notifications are blocked in the browser. Allow Notifications from the browser site settings (lock icon), then reopen the app.","Notification browser mein band hai. Browser ki site setting (tala wala icon) se Notifications ko Allow karo, phir app dobara kholo.")}</p>`:""}
  <button class="btn primary wide" style="margin-top:12px" onclick="allowNotificationsOnly()">${L("Allow करो","Allow","Allow karo")}</button>
 </div>`);
}
/* Band app par notification ke liye phone ka push address backend
   mein save karo. Permission milte hi aur har app open par (agar
   permission pehle se hai) ye chalega. */
async function ensurePushSubscription(){
 try{
  const B=window.MTI_BACKEND;
  if(!B||!B.enabled||!B.savePushSubscription||!admission||!admission.token)return;
  if(!("serviceWorker" in navigator)||!("PushManager" in window))return;
  if(notifPermission()!=="granted")return;
  const reg=await navigator.serviceWorker.ready;
  let sub=await reg.pushManager.getSubscription();
  if(!sub){
   const key=B.vapidPublicKey;
   const raw=atob(key.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-key.length%4)%4));
   const arr=new Uint8Array([...raw].map(c=>c.charCodeAt(0)));
   sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:arr});
  }
  await B.savePushSubscription(admission.token,sub);
 }catch(e){/* push setup na ho to bell/card wala reminder chalega hi */}
}
async function allowNotificationsOnly(){
 if(!notifSupported()){closeModal();return}
 let perm=Notification.permission;
 if(perm==="default"){try{perm=await Notification.requestPermission()}catch(e){}}
 if(perm==="granted"){
  closeModal();ensurePushSubscription();
  toast(L("Notification चालू हो गया","Notifications are on","Notification chalu ho gaya"));
  browserNotify("Mohit Teaching Institute",
   L("अब सर की सूचना, टेस्ट और फ़ीस reminder पर notification आएगा।","You will now get notifications for Sir's updates, tests and fees reminders.","Ab Sir ki suchna, test aur fees reminder par notification aayega."),
   "dashboard","mti-welcome");
 }else{
  /* Allow nahi kiya to wahi ek-Option wali screen phir dikhegi */
  askNotifPermission();
 }
}
function testNotification(){
 pushNotif("test",L("Test notification","Test notification","Test notification"),
  L("ऐसे ही हर update पर notification आएगा।","This is how every update notification will look.","Aise hi har update par notification aayega."),
  "dashboard");
}
function openNotifications(){
 const icons={announcement:"Suchna",test:"Test",notes:"Notes",fees:"Fees",update:"Update"};
 const list=notifInbox.length?notifInbox.map(n=>`
  <button type="button" class="notif-item ${n.read?"":"unread"}" onclick="openNotifItem('${n.id}')">
   <span class="notif-ico" aria-hidden="true">${icons[n.type]||"Update"}</span>
   <span class="notif-main"><strong>${esc(n.title)}</strong>${n.body?`<small>${esc(n.body)}</small>`:""}
   <small class="muted">${fmtDate(n.at)}</small></span>
  </button>`).join("")
  :`<div class="empty"><strong>${L("अभी कोई notification नहीं है","No notifications yet","Abhi koi notification nahi hai")}</strong>
    <p>${L("सर सूचना भेजेंगे, टेस्ट लगाएंगे या फ़ीस update करेंगे तो यहाँ आएगा।",
            "When Sir sends an update, sets a test or updates fees, it will appear here.",
            "Sir suchna bhejenge, test lagayenge ya fees update karenge to yahan aayega.")}</p></div>`;
 openModal(`<div class="notif-head"><h2>${L("Notification","Notifications","Notifications")}</h2>
  <button type="button" class="btn outline" onclick="closeModal()">${L("बंद करो","Close","Band karo")}</button></div>
  <div class="notif-list">${list}</div>`);
}
function openNotifItem(id){
 const n=notifInbox.find(x=>x.id===id);
 if(n){n.read=true;store.set("notifInbox",notifInbox);syncNotifBell()}
 closeModal();
 if(n)showPage(n.page||"dashboard");
}
function notifSettingsHTML(){return""}

function userAttempts(){return profile?attempts.filter(a=>a.name===profile.name&&a.cls===profile.cls&&a.board===profile.board):[]}
function myAnnouncements(){if(!profile)return[];
 return announcements.filter(a=>a.published!==false&&(!a.class_name||a.class_name===profile.cls)&&(!a.board||a.board===profile.board));}
function myNotes(){if(!profile)return[];
 return notesFiles.filter(n=>n.class_name===profile.cls&&n.board===profile.board);}
function myTests(){if(!profile)return[];
 return adminTests.filter(t=>(!t.class_name||t.class_name===profile.cls||/all|sab/i.test(t.class_name))&&(!t.board||t.board===profile.board||/both|dono|all/i.test(t.board))&&["available","upcoming"].includes(t.status));}
function testScopeLabel(t){const allC=!t.class_name||/all|sab/i.test(t.class_name),allB=!t.board||/both|dono|all/i.test(t.board);
 return `${allC?L("सब क्लास के लिए","For all classes","Sab class ke liye"):esc(classLabel(t.class_name))} · ${allB?L("दोनों बोर्ड","Both boards","Dono board"):esc(t.board)} · ${esc(subName(t.subject||""))}`}
function noteForChapter(subject,chapterEn){return myNotes().find(n=>n.subject===subject&&String(n.chapter||"").toLowerCase()===String(chapterEn).toLowerCase())}

let backendSyncAt=0,backendSyncBusy=false;
async function refreshBackend(poll){
 const B=window.MTI_BACKEND;
 if(!B||!B.enabled||backendSyncBusy)return;
 const now=Date.now();
 if(poll&&now-backendSyncAt<40000)return;
 backendSyncBusy=true;backendSyncAt=now;
 try{
  const [ann,notes,tests]=await Promise.all([B.announcements(),B.notesList(),B.testsList()]);
  announcements=ann||[];notesFiles=notes||[];adminTests=tests||[];
  store.set("announcementsCache",announcements);store.set("notesCache",notesFiles);store.set("testsCache",adminTests);
  detectUpdates();
  /* Admin ne result remove kiya ho to bachhe ke phone se bhi hat jaye */
  if(profile&&B.myResults){try{
   const mine=await B.myResults(profile.name,profile.cls,profile.board);
   const ids=new Set((mine||[]).map(r=>r.id));
   const before=attempts.length;
   attempts=attempts.filter(x=>!x.backendId||ids.has(x.backendId));
   if(attempts.length!==before){store.set("attempts",attempts);if(curPage==="results")render()}
  }catch(e){}}
 }catch(e){}
 finally{backendSyncBusy=false}
 if(["dashboard","notes","tests"].includes(curPage))render();
}

/* ---- Fees: admin likhta hai, bachhe ko dashboard par dikhti hai ---- */
function feeOf(admissionId){return feeRecords.find(f=>f.admission_id===admissionId)||null}
function feeRemaining(f){return f?Math.max(0,(+f.total_amount||0)-(+f.paid_amount||0)):0}
function fmtMoney(n){return "₹"+Number(n||0).toLocaleString("en-IN",{maximumFractionDigits:2})}
function feeDueState(f){
 if(!f||feeRemaining(f)<=0)return "paid";
 if(!f.due_date)return "due";
 const today=new Date();today.setHours(0,0,0,0);
 const due=new Date(f.due_date+"T00:00:00");
 if(isNaN(due))return "due";
 if(due<today)return "overdue";
 if(due-today<=7*86400000)return "soon";
 return "due";
}
function feeBadge(f){
 const st=feeDueState(f);
 if(st==="paid")return`<span class="badge green">${L("फ़ीस पूरी दे दी","Fees fully paid","Fees poori de di")}</span>`;
 if(st==="overdue")return`<span class="badge coral">${L("आख़िरी तारीख़ निकल गई","Due date passed","Aakhri date nikal gayi")}</span>`;
 if(st==="soon")return`<span class="badge amber">${L("आख़िरी तारीख़ पास है","Due date is near","Aakhri date paas hai")}</span>`;
 return`<span class="badge amber">${L("फ़ीस बाकी है","Fees remaining","Fees baki hai")}</span>`;
}

function feeReminderText(msg){
 const m=String(msg||"").match(/₹[\d,]+/);const d=String(msg||"").match(/\d{1,2} [A-Za-z]{3,} \d{4}|\d{4}-\d{2}-\d{2}/);
 if(!m)return msg||"";
 const amt=m[0],date=d?d[0]:"";
 const up=profile&&profile.board==="UP Board";
 if(up||lang==="hi")return `फ़ीस reminder: बची फ़ीस ${amt}${date?" · आख़िरी तारीख़ "+date:""}। कृपया फ़ीस जमा कर दें। — Mohit Teaching Institute`;
 if(lang==="en")return `Fees reminder: remaining fees ${amt}${date?" · due date "+date:""}. Please deposit the fees. — Mohit Teaching Institute`;
 return msg;
}
function feeReminderCardHTML(){
 const r=notifInbox.find(n=>n.type==="fees"&&!n.read);
 if(!r)return"";
 return`<article class="info-card reveal" style="border:2px solid #b3261e">
  <h3>${L("फ़ीस reminder","Fees reminder","Fees reminder")}</h3>
  <p>${esc(feeReminderText(r.body||""))}</p>
  <button class="btn primary wide" onclick="openNotifItem('${r.id}')">${L("समझ गया","Got it","Samajh gaya")}</button>
 </article>`;
}
function feeCardHTML(){
 if(!myFee)return`<article class="info-card reveal"><h3>${L("मेरी फ़ीस","My fees","Meri fees")}</h3>
  <p class="muted">${L("सर ने अभी तुम्हारी फ़ीस की जानकारी नहीं डाली है। डालेंगे तो यहाँ दिखेगी — कुल कितनी है, कितनी दे दी, कितनी बची है और आख़िरी तारीख़ कब है।","Sir has not added your fees details yet. Once he does, you will see the total, how much is paid, how much remains and the due date here.","Sir ne abhi tumhari fees ki jaankari nahi dali hai. Dalenge to yahan dikhegi — kul kitni hai, kitni de di, kitni bachi hai aur aakhri date kab hai.")}</p></article>`;
 const rem=feeRemaining(myFee);
 return`<article class="info-card reveal"><h3>${L("मेरी फ़ीस","My fees","Meri fees")} ${feeBadge(myFee)}</h3>
  <div class="fee-grid">
   <div><small class="muted">${L("कुल फ़ीस","Total fees","Kul fees")}</small><strong>${fmtMoney(myFee.total_amount)}</strong></div>
   <div><small class="muted">${L("दे दी","Paid","De di")}</small><strong>${fmtMoney(myFee.paid_amount)}</strong></div>
   <div><small class="muted">${L("बची है","Remaining","Bachi hai")}</small><strong>${fmtMoney(rem)}</strong></div>
   <div><small class="muted">${L("आख़िरी तारीख़","Due date","Aakhri date")}</small><strong>${myFee.due_date?fmtDate(myFee.due_date):"—"}</strong></div>
  </div>
  ${rem>0&&myFee.due_date?`<p class="muted">${L(`बची फ़ीस ${fmtDate(myFee.due_date)} तक देनी है।`,`Remaining fees are due by ${fmtDate(myFee.due_date)}.`,`Bachi fees ${fmtDate(myFee.due_date)} tak deni hai.`)}</p>`:""}
  ${myFee.note?`<p class="muted">${esc(myFee.note)}</p>`:""}
 </article>`;
}
let feeSyncBusy=false;
async function refreshMyFee(){
 if(!admission||!admission.token||admission.status!=="approved"||feeSyncBusy)return;
 const B=window.MTI_BACKEND;
 if(!B||!B.enabled||!B.studentFees)return;
 feeSyncBusy=true;
 try{
  const row=await B.studentFees(admission.token);
  const next=row?{total_amount:+row.total_amount||0,paid_amount:+row.paid_amount||0,due_date:row.due_date||null,note:row.note||"",updatedAt:row.updated_at||""}:null;
  if(JSON.stringify(next)!==JSON.stringify(myFee)){
   myFee=next;store.set("myFee",myFee);
   detectFeeUpdate();
   if(curPage==="dashboard"||curPage==="profile")render();
  }else detectFeeUpdate();
  /* Admin ka fees reminder aaya ho to bell + phone notification */
  if(B.studentFeeReminders){try{
   const rems=await B.studentFeeReminders(admission.token);
   const seen=store.get("feeReminderSeen",[]);
   (rems||[]).slice().reverse().forEach(r=>{
    if(!seen.includes(r.id)){seen.push(r.id);
     pushNotif("fees",L("फ़ीस reminder","Fees reminder","Fees reminder"),feeReminderText(r.message||""),"dashboard")}
   });
   store.set("feeReminderSeen",seen.slice(-50));
  }catch(e){}}
 }catch(e){/* SQL na chala ho to purani jaankari hi dikhegi, error nahi */}
 finally{feeSyncBusy=false}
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
/* Class 1 chapter-specific notes: kahani/activity/example/asli sawal,
   generic guidance nahi. Apne shabdon mein, book ki copy nahi. */
function class1Notes(subject,ch){
 const title=chapterTitle(ch), text=(ch.en+" "+ch.hi).toLowerCase();
 const T=(hi,en,hg)=>L(hi,en,hg);
 /* har entry: [keyword regex, kahani hi/en/hg, shabd, activity, sawal] */
 const H=[
  [/परिवार|family/,["मीना अपने परिवार के साथ रहती है। घर में मम्मी, पापा, दादा-दादी और भाई-बहन एक-दूसरे की मदद करते हैं।","Meena lives with her family. Mummy, Papa, grandparents and brother-sister help each other at home.","Meena apne parivaar ke saath rehti hai. Ghar mein Mummy, Papa, Dada-Dadi aur bhai-behen ek dusre ki madad karte hain."],
   ["मम्मी","पापा","दादा","दादी"],["घर के हर सदस्य का नाम बोलो और बताओ वह तुम्हारे लिए क्या करता है।","Say each family member's name and what they do for you.","Ghar ke har member ka naam bolo aur batao woh tumhare liye kya karta hai."],
   ["मीना के परिवार में कौन-कौन है?","तुम्हारे घर में सबसे पहले कौन उठता है?","परिवार के लोग एक-दूसरे की मदद कैसे करते हैं?"]],
  [/दादा-दादी|grandparent/,["दादा-दादी बच्चों को कहानी सुनाते हैं और अच्छी बातें सिखाते हैं। बच्चे उनके साथ खेलते हैं और उनकी बात मानते हैं।","Grandparents tell stories and teach good habits. Children play with them and listen to them.","Dada-Dadi bachcho ko kahani sunate hain aur achhi baatein sikhate hain. Bachche unke saath khelte hain."],
   ["दादा","दादी","कहानी","प्यार"],["दादा या दादी से एक छोटी कहानी सुनो और दो लाइन में सुनाओ।","Listen to a short story from your grandparents and retell it in two lines.","Dada ya Dadi se ek chhoti kahani suno aur do line mein sunao."],
   ["दादा-दादी बच्चों को क्या सुनाते हैं?","तुम दादा-दादी के साथ क्या खेलते हो?"]],
  [/रीना का दिन|my day|दिन/,["रीना सुबह उठती है, दाँत साफ़ करती है, नाश्ता करती है और स्कूल जाती है। शाम को वह खेलती है और रात को सो जाती है।","Reena wakes up, brushes her teeth, eats breakfast and goes to school. She plays in the evening and sleeps at night.","Reena subah uthti hai, daant saaf karti hai, nashta karti hai aur school jaati hai. Shaam ko khelti hai, raat ko so jaati hai."],
   ["सुबह","नाश्ता","स्कूल","रात"],["अपने दिन की चार बातें क्रम से बोलो — सुबह, स्कूल, खेल, सोना।","Say four things from your day in order — morning, school, play, sleep.","Apne din ki chaar baatein order mein bolo — subah, school, khel, sona."],
   ["रीना सुबह उठकर सबसे पहले क्या करती है?","स्कूल के बाद रीना क्या करती है?"]],
  [/मिठाई|sweet/,["मिठाई मीठी होती है और सबको पसंद आती है। मिठाई बाँटकर खाने से मज़ा दुगुना हो जाता है, पर ज़्यादा मिठाई दाँत खराब करती है।","Sweets are tasty and everyone likes them. Sharing sweets doubles the fun, but too many sweets harm teeth.","Mithai meethi hoti hai aur sabko pasand aati hai. Baantkar khane se maza duguna hota hai, par zyada mithai daant kharab karti hai."],
   ["मिठाई","मीठा","बाँटना","दाँत"],["अपनी पसंद की मिठाई का चित्र बनाओ और नाम लिखो।","Draw your favourite sweet and write its name.","Apni pasand ki mithai ki drawing banao aur naam likho."],
   ["मिठाई बाँटकर क्यों खानी चाहिए?","ज़्यादा मिठाई खाने से क्या होता है?"]],
  [/तीन साथी|three friends|साथी/,["तीन साथी मिलकर खेलते हैं और एक-दूसरे की मदद करते हैं। जब कोई साथी गिरता है, बाकी उसे उठाते हैं — यही सच्ची दोस्ती है।","Three friends play together and help each other. When one falls, the others lift him — that is true friendship.","Teen saathi milkar khelte hain aur ek dusre ki madad karte hain. Koi girta hai to baaki use uthate hain — yahi sachhi dosti hai."],
   ["साथी","दोस्त","मदद","खेल"],["अपने दो दोस्तों के नाम बोलो और बताओ तुम उनकी मदद कैसे करते हो।","Say two friends' names and how you help them.","Apne do doston ke naam bolo aur batao tum unki madad kaise karte ho."],
   ["सच्चा साथी कैसा होता है?","साथी गिर जाए तो क्या करना चाहिए?"]],
  [/घोड़े|horse/,["घोड़ा तेज़ दौड़ता है। उसके चार पैर, लंबी पूँछ और गर्दन पर बाल होते हैं। घोड़ा घास खाता है और 'हिनहिन' की आवाज़ निकालता है।","A horse runs fast. It has four legs, a long tail and hair on its neck. It eats grass and neighs.","Ghoda tez daudta hai. Uske chaar pair, lambi poonchh aur gardan par baal hote hain. Ghoda ghaas khata hai."],
   ["घोड़ा","दौड़","घास","पूँछ"],["घोड़े की आवाज़ निकालो और उसके चार पैर गिनकर बोलो।","Make a horse sound and count its four legs aloud.","Ghode ki awaaz nikalo aur uske chaar pair ginkar bolo."],
   ["घोड़ा क्या खाता है?","घोड़े के कितने पैर होते हैं?"]],
  [/साँप|snake/,["साँप बिना पैर के रेंगता है। साँप से दूर रहना चाहिए और उसे छेड़ना नहीं चाहिए। साँप खेत में चूहे खाकर फसल बचाता है।","A snake crawls without legs. Stay away from snakes and never tease them. Snakes eat rats and save crops.","Saanp bina pair ke rengta hai. Saanp se door rehna chahiye, use chhedna nahi chahiye. Saanp choohe khakar fasal bachata hai."],
   ["साँप","रेंगना","खेत","चूहा"],["हाथ को साँप की तरह लहराकर दिखाओ और बोलो — साँप रेंगता है।","Wave your hand like a snake and say — a snake crawls.","Haath ko saanp ki tarah lehrkar dikhao aur bolo — saanp rengta hai."],
   ["साँप कैसे चलता है?","साँप दिखे तो क्या करना चाहिए?"]],
  [/आलू|potato/,["आलू ज़मीन के नीचे उगता है। आलू से सब्ज़ी, पराठा और चिप्स बनते हैं। आलू गोल-मटोल होता है और सबको पसंद आता है।","Potato grows under the ground. We make sabzi, paratha and chips from it.","Aalu zameen ke neeche ugta hai. Aalu se sabzi, paratha aur chips bante hain."],
   ["आलू","सब्ज़ी","पराठा","ज़मीन"],["आलू का गोल चित्र बनाओ और उस पर आँख-नाक बनाकर मज़ेदार चेहरा बनाओ।","Draw a round potato and make a funny face on it.","Aalu ki gol drawing banao aur uspar funny chehra banao."],
   ["आलू कहाँ उगता है?","आलू से क्या-क्या बनता है?"]],
  [/झूल|swing/,["झूला आगे-पीछे झूलता है। झूले पर बैठकर हवा लगती है और बहुत मज़ा आता है। झूला धीरे झूलना चाहिए ताकि गिरें नहीं।","A swing moves forward and back. Sitting on it feels breezy and fun. Swing slowly so you do not fall.","Jhoola aage-peechhe jhoolta hai. Jhoole par hawa lagti hai aur bahut maza aata hai. Dheere jhoolna chahiye."],
   ["झूला","आगे","पीछे","हवा"],["हाथ आगे-पीछे करके झूले की तरह झूलकर दिखाओ।","Move your hands forward and back like a swing.","Haath aage-peechhe karke jhoole ki tarah dikhao."],
   ["झूला कैसे झूलता है?","झूला तेज़ क्यों नहीं झूलना चाहिए?"]],
  [/भुट्टे|corn/,["भुट्टा मक्के का होता है। भुट्टे को आग पर सेंककर नमक-नींबू लगाकर खाते हैं। बरसात में गरम भुट्टा बहुत स्वाद लगता है।","Corn is roasted on fire and eaten with salt and lemon. Hot corn tastes great in the rain.","Bhutta makke ka hota hai. Aag par sekkar namak-neembu lagakar khate hain. Barsaat mein garam bhutta bahut swaad lagta hai."],
   ["भुट्टा","मक्का","नमक","नींबू"],["भुट्टे के दाने गिनने का खेल खेलो — 1 से 10 तक बोलो।","Play counting corn grains — say 1 to 10.","Bhutta ke daane ginne ka khel khelo — 1 se 10 tak bolo."],
   ["भुट्टा किसका होता है?","भुट्टे पर क्या लगाकर खाते हैं?"]],
  [/रोटी|roti/,["रोटी आटे से बनती है। मम्मी आटा गूँधती हैं, बेलती हैं और तवे पर सेंकती हैं। गरम रोटी फूल जाती है।","Roti is made from flour dough. Mummy kneads, rolls and roasts it on a tawa. Hot roti puffs up.","Roti aate se banti hai. Mummy aata goondhti hain, belti hain aur tawe par senkti hain. Garam roti phool jaati hai."],
   ["रोटी","आटा","तवा","गरम"],["हाथ से रोटी बेलने का अभिनय करो और बोलो — रोटी गोल है।","Act rolling a roti and say — roti is round.","Haath se roti belne ki acting karo aur bolo — roti gol hai."],
   ["रोटी किससे बनती है?","रोटी कहाँ सेंकी जाती है?"]],
  [/मेला|fair/,["मेले में झूले, खिलौने और मिठाई की दुकानें होती हैं। बच्चे गुब्बारे लेते हैं और झूला झूलते हैं। मेले में भीड़ होती है, बड़ों का हाथ पकड़कर चलना चाहिए।","A fair has swings, toys and sweet shops. Children buy balloons and ride swings. Hold elders' hands in the crowd.","Mele mein jhoole, khilone aur mithai ki dukaanen hoti hain. Bachche gubbare lete hain. Bheed mein badon ka haath pakadkar chalna chahiye."],
   ["मेला","झूला","गुब्बारा","खिलौना"],["मेले में दिखने वाली चार चीज़ों के नाम बोलो।","Say four things you see at a fair.","Mele mein dikhne wali chaar cheezon ke naam bolo."],
   ["मेले में क्या-क्या होता है?","मेले में बड़ों का हाथ क्यों पकड़ना चाहिए?"]],
  [/बरखा|मेघा|rain/,["बरखा यानी बारिश। बादल गरजते हैं, बिजली चमकती है और पानी बरसता है। बारिश में पेड़-पौधे हरे हो जाते हैं और मोर नाचता है।","Barkha means rain. Clouds thunder, lightning flashes and water falls. Trees turn green and the peacock dances.","Barkha matlab baarish. Baadal garajte hain, bijli chamakti hai aur paani barasta hai. Ped hare ho jaate hain, mor naachta hai."],
   ["बरखा","बादल","बिजली","मोर"],["बारिश की आवाज़ मुँह से निकालो — टिप-टिप, टिप-टिप।","Make rain sounds — tip-tip, tip-tip.","Baarish ki awaaz nikalo — tip-tip, tip-tip."],
   ["बरखा का मतलब क्या है?","बारिश में मोर क्या करता है?"]],
  [/होली|holi/,["होली रंगों का त्योहार है। बच्चे पिचकारी से रंग खेलते हैं और गुझिया खाते हैं। रंग आँखों में न जाए, इसका ध्यान रखना चाहिए।","Holi is the festival of colours. Children play with pichkaris and eat gujiya. Keep colours away from eyes.","Holi rangon ka tyohaar hai. Bachche pichkari se rang khelte hain aur gujhiya khate hain. Rang aankhon mein na jaye."],
   ["होली","रंग","पिचकारी","गुझिया"],["अपने पसंद के तीन रंगों के नाम बोलो।","Say three colours you like.","Apne pasand ke teen rangon ke naam bolo."],
   ["होली किसका त्योहार है?","होली खेलते समय किस बात का ध्यान रखें?"]],
  [/पेड़|tree|जन्मदिवस/,["जन्मदिन पर पेड़ लगाना सबसे अच्छा उपहार है। पेड़ हमें छाया, फल और साफ़ हवा देते हैं। लगाए पेड़ को रोज़ पानी देना चाहिए।","Planting a tree on a birthday is the best gift. Trees give shade, fruits and clean air. Water your tree daily.","Janmdin par ped lagana sabse achha uphaar hai. Ped chhaaya, fal aur saaf hawa dete hain. Ped ko roz paani dena chahiye."],
   ["पेड़","छाया","फल","हवा"],["एक पेड़ का चित्र बनाओ और उसमें फल बनाकर गिनो।","Draw a tree and count the fruits you draw.","Ek ped ki drawing banao aur fal gino."],
   ["पेड़ हमें क्या देते हैं?","लगाए हुए पेड़ की देखभाल कैसे करें?"]],
  [/हवा|air/,["हवा हमें दिखती नहीं, पर महसूस होती है। हवा से पतंग उड़ती है और पेड़ हिलते हैं। साफ़ हवा में साँस लेना सेहत के लिए अच्छा है।","We cannot see air, but we feel it. Air flies kites and moves trees. Clean air is good for health.","Hawa dikhti nahi, par mehsoos hoti hai. Hawa se patang udti hai aur ped hilte hain. Saaf hawa sehat ke liye achhi hai."],
   ["हवा","पतंग","साँस","पेड़"],["मुँह से फूँक मारकर कागज़ हिलाओ — यही हवा है।","Blow and move a paper — that is air.","Moonh se phoonk maarkar kaagaz hilao — yahi hawa hai."],
   ["हवा दिखती क्यों नहीं?","हवा से पतंग कैसे उड़ती है?"]],
  [/चाँद|moon/,["चाँद रात को आसमान में चमकता है। चाँद कभी गोल, कभी आधा दिखता है। चाँद की रोशनी ठंडी और प्यारी लगती है।","The moon shines in the night sky. Sometimes it looks round, sometimes half. Its light feels cool and lovely.","Chaand raat ko aasmaan mein chamakta hai. Chaand kabhi gol, kabhi aadha dikhta hai. Uski roshni thandi lagti hai."],
   ["चाँद","रात","आसमान","तारे"],["गोल चाँद और आधा चाँद बनाकर दिखाओ।","Draw a full moon and a half moon.","Gol chaand aur aadha chaand banakar dikhao."],
   ["चाँद कब दिखता है?","चाँद के आकार कैसे बदलते हैं?"]],
  [/रानी भी/,["रानी भी सबके साथ खेलना चाहती है। लड़का हो या लड़की, सब बच्चे बराबर हैं और सबको खेलने का हक़ है।","Rani also wants to play with everyone. Boy or girl, all children are equal and everyone can play.","Rani bhi sabke saath khelna chahti hai. Ladka ho ya ladki, sab bachche barabar hain."],
   ["रानी","खेल","बराबर","साथ"],["सब दोस्तों को साथ खेलने के लिए बुलाओ और नाम बोलो।","Call all friends to play together and say their names.","Sab doston ko saath khelne bulao aur naam bolo."],
   ["रानी क्या चाहती है?","खेल में सबको शामिल क्यों करना चाहिए?"]],
  [/दुनिया|world/,["यह दुनिया बहुत प्यारी है — पेड़, नदी, पहाड़, जानवर और लोग। हमें दुनिया की हर चीज़ से प्यार करना चाहिए।","This world is lovely — trees, rivers, mountains, animals and people. We should love everything in it.","Ye duniya bahut pyaari hai — ped, nadi, pahaad, jaanwar aur log. Humein sabse pyaar karna chahiye."],
   ["दुनिया","नदी","पहाड़","जानवर"],["दुनिया की चार प्यारी चीज़ों के नाम बोलो।","Say four lovely things in the world.","Duniya ki chaar pyaari cheezon ke naam bolo."],
   ["दुनिया में क्या-क्या प्यारा है?","हमें जानवरों से कैसा व्यवहार करना चाहिए?"]]
 ];
 const E=[
  [/hands/,["We have two little hands. We clap, wave and hold things with our hands. Wash your hands before eating.","We have two little hands. We clap, wave and hold things with our hands. Wash your hands before eating.","Hamare do chhote haath hain. Hum taali bajate hain, haath hilate hain. Khane se pehle haath dhoyein."],
   ["hand","clap","wave","wash"],["Clap five times and count — 1, 2, 3, 4, 5.","Clap five times and count — 1, 2, 3, 4, 5.","Paanch baar taali bajao aur gino — 1, 2, 3, 4, 5."],
   ["How many hands do you have?","What do you do with your hands?"]],
  [/greeting/,["We say Hello and Good morning when we meet someone. We say Thank you and Please to be polite.","We say Hello and Good morning when we meet someone. We say Thank you and Please to be polite.","Milne par Hello aur Good morning bolte hain. Thank you aur Please bolna achhi aadat hai."],
   ["hello","good morning","thank you","please"],["Say Good morning to your teacher and Hello to your friend.","Say Good morning to your teacher and Hello to your friend.","Teacher ko Good morning aur dost ko Hello bolo."],
   ["What do you say in the morning?","When do you say Thank you?"]],
  [/cap-seller|monkey/,["A cap-seller slept under a tree. Monkeys took his caps and wore them. He threw his cap down, and the monkeys copied him and threw all caps down.","A cap-seller slept under a tree. Monkeys took his caps and wore them. He threw his cap down, and the monkeys copied him.","Topi wala ped ke neeche so gaya. Bandaron ne topiyan pehen li. Usne apni topi phenki, bandaron ne bhi saari topiyan phenk di."],
   ["cap","monkey","tree","copy"],["Act like a monkey and copy your friend's actions.","Act like a monkey and copy your friend's actions.","Bandar ki acting karo aur dost ki nakal karo."],
   ["Who took the caps?","How did the cap-seller get his caps back?"]],
  [/farm/,["On a farm we see cows, hens, ducks and goats. The farmer grows crops and feeds the animals.","On a farm we see cows, hens, ducks and goats. The farmer grows crops and feeds the animals.","Khet par gaay, murgi, batakh aur bakri hoti hain. Kisaan fasal ugata hai."],
   ["cow","hen","duck","farmer"],["Make sounds of cow, hen and duck one by one.","Make sounds of cow, hen and duck one by one.","Gaay, murgi aur batakh ki awaaz ek-ek karke nikalo."],
   ["Which animals are on a farm?","What does a farmer do?"]],
  [/food/,["We eat rice, roti, dal, sabzi, fruits and milk. Good food makes us strong and healthy. Wash fruits before eating.","We eat rice, roti, dal, sabzi, fruits and milk. Good food makes us strong and healthy.","Hum chaawal, roti, daal, sabzi, fal aur doodh khate hain. Achha khana humein mazboot banata hai."],
   ["rice","roti","milk","fruit"],["Say the names of three foods you ate today.","Say the names of three foods you ate today.","Aaj khaye teen khanon ke naam bolo."],
   ["What food makes us strong?","Why should we wash fruits?"]],
  [/season/,["There are four seasons — summer is hot, rainy brings rain, winter is cold and spring has flowers.","There are four seasons — summer is hot, rainy brings rain, winter is cold and spring has flowers.","Chaar mausam hote hain — garmi, barsaat, sardi aur basant."],
   ["summer","rainy","winter","spring"],["Act shivering in winter and fanning in summer.","Act shivering in winter and fanning in summer.","Sardi mein kaanpne aur garmi mein pankha karne ki acting karo."],
   ["Which season is hot?","In which season does it rain?"]],
  [/rainbow/,["After rain, a rainbow comes in the sky. It has seven colours — red, orange, yellow, green, blue, indigo and violet.","After rain, a rainbow comes in the sky. It has seven colours.","Baarish ke baad aasmaan mein indradhanush aata hai. Usmein saat rang hote hain."],
   ["rainbow","red","green","blue"],["Draw a rainbow and colour it.","Draw a rainbow and colour it.","Indradhanush banao aur rang bharo."],
   ["When does a rainbow come?","How many colours are in a rainbow?"]],
  [/picture/,["Look at the picture carefully. Name the people, animals and things you see. Pictures tell a story without words.","Look at the picture carefully. Name the people, animals and things you see.","Tasveer dhyaan se dekho. Usmein dikhne wale log, jaanwar aur cheezon ke naam bolo."],
   ["picture","look","name","story"],["Look around and name five things you see.","Look around and name five things you see.","Aas-paas dekho aur paanch cheezon ke naam bolo."],
   ["What do you see in the picture?","How does a picture tell a story?"]]
 ];
 const M=[
  [/furry cat|बिल्ली/,["बिल्ली कहाँ छिपी है? ऊपर, नीचे, पीछे या आगे — जगह बताने वाले शब्द सीखो: ऊपर-नीचे, आगे-पीछे, अंदर-बाहर।","Where is the cat hiding? Learn position words: up-down, front-back, inside-outside.","Billi kahan chhipi hai? Jagah wale shabd seekho: upar-neeche, aage-peechhe, andar-baahar."],
   ["ऊपर","नीचे","आगे","पीछे"],["किताब मेज़ के ऊपर, फिर नीचे रखकर बोलो।","Put your book on, then under the table and say it.","Kitaab mez ke upar, phir neeche rakhkar bolo."],
   ["बिल्ली मेज़ के ऊपर है या नीचे?","तुम्हारा बस्ता कहाँ है — आगे या पीछे?"]],
  [/long|round|लंबा|गोल/,["कुछ चीज़ें लंबी होती हैं जैसे पेंसिल, कुछ गोल होती हैं जैसे गेंद। लंबी चीज़ लुढ़कती नहीं, गोल चीज़ लुढ़कती है।","Some things are long like a pencil, some are round like a ball. Round things roll.","Kuch cheezein lambi hoti hain jaise pencil, kuch gol jaise gend. Gol cheez ludhakti hai."],
   ["लंबा","गोल","गेंद","पेंसिल"],["गेंद लुढ़काओ और पेंसिल लुढ़काकर देखो — कौन लुढ़कता है?","Roll a ball and a pencil — which one rolls?","Gend aur pencil ludhakakar dekho — kaun ludhakta hai?"],
   ["गेंद गोल है या लंबी?","कौन-सी चीज़ लुढ़कती है?"]],
  [/mango|आम की दावत/,["आम गिनो — 1, 2, 3… 9 तक। हर आम पर उंगली रखकर गिनो ताकि कोई आम दो बार न गिना जाए।","Count mangoes 1 to 9. Touch each mango while counting.","Aam gino — 1 se 9 tak. Har aam par ungli rakhkar gino."],
   ["1","2","3","गिनती"],["अपनी उंगलियाँ गिनो — एक हाथ में कितनी हैं?","Count your fingers on one hand.","Ek haath ki ungliyan gino — kitni hain?"],
   ["5 के बाद कौन-सी संख्या आती है?","3 आम और 2 आम कुल कितने हुए?"]],
  [/making 10|10 बनाओ/,["10 बनाने के लिए जोड़ो — 7 और 3 मिलकर 10, 6 और 4 मिलकर 10। 10 के बाद 11, 12… 20 तक गिनती आती है।","Make 10 by adding — 7+3=10, 6+4=10. After 10 comes 11 to 20.","10 banane ke liye jodo — 7+3=10, 6+4=10. 10 ke baad 11 se 20 tak."],
   ["7+3=10","6+4=10","11","20"],["दोनों हाथों की उंगलियाँ गिनकर 10 बनाओ।","Count fingers of both hands to make 10.","Dono haathon ki ungliyan ginkar 10 banao."],
   ["8 में कितना जोड़ें कि 10 हो जाए?","10 के बाद कौन-सी संख्या आती है?"]],
  [/how many|कितने हैं/,["कितने हैं — गिनकर बताओ। ज़्यादा और कम भी पहचानो: 5 आम, 3 आम से ज़्यादा हैं।","How many? Count and tell. Also learn more and less: 5 is more than 3.","Kitne hain — ginkar batao. Zyada aur kam bhi pehchano: 5, 3 se zyada hai."],
   ["ज़्यादा","कम","गिनती","कुल"],["कॉपी में 4 गोले और 6 गोले बनाओ — कौन ज़्यादा है?","Draw 4 circles and 6 circles — which is more?","4 gole aur 6 gole banao — kaun zyada hai?"],
   ["6 और 4 में कौन ज़्यादा है?","तुम्हारे पास कितनी पेंसिल हैं?"]],
  [/vegetable|सब्ज़ी का खेत/,["सब्ज़ी के खेत में गाजर, मूली, टमाटर उगते हैं। सब्ज़ियाँ गिनो और रंग के हिसाब से छाँटो — लाल टमाटर, नारंगी गाजर।","Carrots, radish and tomatoes grow in the vegetable farm. Count and sort by colour.","Sabzi ke khet mein gaajar, mooli, tamaatar ugte hain. Sabziyan gino aur rang se chhaanto."],
   ["गाजर","टमाटर","मूली","खेत"],["तीन सब्ज़ियों के नाम और रंग बोलो।","Say three vegetables and their colours.","Teen sabziyon ke naam aur rang bolo."],
   ["गाजर का रंग क्या है?","खेत में कौन-सी सब्ज़ियाँ उगती हैं?"]],
  [/family|परिवार/,["लीना के परिवार में कितने लोग हैं — गिनो। दादा सबसे बड़े, बच्चा सबसे छोटा। बड़ा-छोटा और लंबा-नाटा पहचानो।","Count people in Lina's family. Grandfather is eldest, baby is youngest. Learn big-small, tall-short.","Leena ke parivaar mein kitne log hain — gino. Bada-chhota aur lamba-naata pehchano."],
   ["बड़ा","छोटा","लंबा","नाटा"],["घर में सबसे लंबे और सबसे छोटे सदस्य का नाम बोलो।","Name the tallest and shortest person at home.","Ghar ke sabse lambe aur sabse chhote member ka naam bolo."],
   ["परिवार में सबसे बड़ा कौन है?","तुमसे लंबा कौन है?"]],
  [/fun with numbers|21|संख्याओं/,["21 से 99 तक संख्याएँ दहाई से बनती हैं — 2 दहाई और 1 इकाई मिलकर 21। 10-10 के समूह बनाकर गिनना आसान होता है।","Numbers 21-99 are made of tens and ones — 2 tens and 1 one make 21.","21 se 99 tak sankhyayein dahai se banti hain — 2 dahai aur 1 ikai = 21."],
   ["दहाई","इकाई","21","99"],["10-10 करके 30 तक गिनो — 10, 20, 30।","Count in tens to 30 — 10, 20, 30.","10-10 karke 30 tak gino — 10, 20, 30."],
   ["35 में कितनी दहाई हैं?","40 के बाद 10 जोड़ने पर क्या आएगा?"]],
  [/pattern|पैटर्न|utsav/,["पैटर्न मतलब दोहराव — लाल, नीला, लाल, नीला… आगे क्या आएगा? त्योहार की सजावट में भी पैटर्न बनता है।","A pattern repeats — red, blue, red, blue… what comes next?","Pattern matlab dohraav — laal, neela, laal, neela… aage kya aayega?"],
   ["पैटर्न","दोहराव","आगे","क्रम"],["ताली, चुटकी, ताली, चुटकी — आगे क्या? करके दिखाओ।","Clap, snap, clap, snap — what next? Show it.","Taali, chutki, taali, chutki — aage kya? Karke dikhao."],
   ["1, 2, 1, 2 के बाद क्या आएगा?","गोल, चौकोर, गोल के बाद क्या आएगा?"]],
  [/spend my day|मेरा दिन/,["दिन का समय — सुबह, दोपहर, शाम, रात। घड़ी में छोटी सुई घंटा बताती है। उठने, स्कूल और सोने का समय पहचानो।","Time of day — morning, afternoon, evening, night. The short hand shows the hour.","Din ka samay — subah, dopahar, shaam, raat. Ghadi ki chhoti sui ghanta batati hai."],
   ["सुबह","दोपहर","शाम","रात"],["बताओ तुम सुबह कितने बजे उठते हो और रात को कब सोते हो।","Tell when you wake up and when you sleep.","Batao tum subah kab uthte ho aur raat ko kab sote ho."],
   ["दोपहर के बाद क्या आता है?","घड़ी की छोटी सुई क्या बताती है?"]],
  [/how many times|कितनी बार/,["कितनी बार — दोहराकर जोड़ना। 2 को 3 बार जोड़ो: 2+2+2=6। यही गुणा की शुरुआत है।","How many times — repeated addition. 2 added 3 times: 2+2+2=6.","Kitni baar — dohraakar jodna. 2 ko 3 baar jodo: 2+2+2=6."],
   ["2+2+2=6","बार","जोड़","कुल"],["3 को 2 बार जोड़कर बताओ — 3+3 कितना हुआ?","Add 3 two times — 3+3 is how much?","3 ko 2 baar jodkar batao — 3+3 kitna hua?"],
   ["2+2+2 कितना होता है?","5 को 2 बार जोड़ने पर क्या आएगा?"]],
  [/spend|खर्च|रुपये/,["पैसे गिनो — 1, 2, 5, 10 रुपये के सिक्के। 10 रुपये में 5 रुपये की चीज़ लो तो 5 रुपये बचते हैं।","Count money — 1, 2, 5, 10 rupee coins. Buy a 5 rupee thing from 10, 5 rupees remain.","Paise gino — 1, 2, 5, 10 rupaye ke sikke. 10 mein se 5 kharch to 5 bache."],
   ["रुपया","सिक्का","बचा","खर्च"],["10 रुपये में से 2 रुपये की टॉफ़ी लो — कितने बचे?","Buy a 2 rupee toffee from 10 rupees — how much is left?","10 rupaye mein se 2 ki toffee lo — kitne bache?"],
   ["5 और 5 रुपये कुल कितने हुए?","10 में से 3 खर्च हुए तो कितने बचे?"]],
  [/toys|खिलौने/,["खिलौने गिनो और छाँटो — गेंद गोल, ब्लॉक चौकोर। कौन-से खिलौने ज़्यादा हैं, कौन-से कम?","Count and sort toys — ball is round, block is square. Which toys are more?","Khilone gino aur chhaanto — gend gol, block chaukor. Kaun se khilone zyada hain?"],
   ["गेंद","ब्लॉक","गोल","चौकोर"],["अपने खिलौने गिनो और सबसे पसंदीदा का नाम बोलो।","Count your toys and name your favourite.","Apne khilone gino aur sabse pasandeeda ka naam bolo."],
   ["गेंद का आकार कैसा है?","तुम्हारे पास कुल कितने खिलौने हैं?"]]
 ];
 const C=[
  [/parts|भाग/,["कंप्यूटर के भाग देखो — Monitor पर तस्वीर दिखती है, Keyboard से अक्षर लिखते हैं, Mouse से तीर हिलाते हैं और CPU कंप्यूटर का दिमाग़ है।","See computer parts — Monitor shows pictures, Keyboard types letters, Mouse moves the arrow, CPU is the brain.","Computer ke parts dekho — Monitor par tasveer dikhti hai, Keyboard se akshar likhte hain, Mouse se teer hilate hain, CPU computer ka dimaag hai."],
   ["Monitor","Keyboard","Mouse","CPU"],["हर भाग की ओर उंगली दिखाकर नाम बोलो — Monitor, Keyboard, Mouse, CPU।","Point to each part and say its name.","Har part ki taraf ungli dikhakar naam bolo."],
   ["तस्वीर किस भाग पर दिखती है?","अक्षर किससे लिखते हैं?","Mouse से क्या हिलता है?"]],
  [/mouse|keyboard|माउस|कीबोर्ड/,["Mouse पकड़कर तीर हिलाओ और click करो। Keyboard पर A, B, C अक्षर और 1, 2, 3 अंक होते हैं — दबाने से अक्षर screen पर आता है।","Hold the mouse, move the arrow and click. Keyboard has A, B, C and 1, 2, 3 keys.","Mouse pakadkar teer hilao aur click karo. Keyboard par A, B, C aur 1, 2, 3 hote hain."],
   ["Mouse","Click","Keyboard","A B C"],["Keyboard पर अपने नाम का पहला अक्षर ढूँढो।","Find the first letter of your name on the keyboard.","Keyboard par apne naam ka pehla akshar dhoondho."],
   ["Click किससे करते हैं?","Keyboard पर कौन-से अक्षर होते हैं?"]],
  [/paint|drawing|पेंट|ड्रॉइंग/,["Paint में mouse से चित्र बनाते हैं और रंग भरते हैं। Brush से रेखा, Bucket से रंग और Eraser से मिटाते हैं।","In Paint we draw and colour with the mouse. Brush draws, Bucket fills colour, Eraser rubs.","Paint mein mouse se drawing banate hain. Brush se line, Bucket se rang, Eraser se mitaate hain."],
   ["Paint","Brush","रंग","Eraser"],["Paint में एक गोल सूरज बनाकर पीला रंग भरो।","Draw a round sun in Paint and fill yellow colour.","Paint mein gol sooraj banakar peela rang bharo."],
   ["रंग किससे भरते हैं?","गलती किससे मिटाते हैं?"]],
  [/habits|आदत/,["कंप्यूटर की अच्छी आदतें — सीधे बैठो, screen से दूर रहो, खाने-पीने की चीज़ पास न रखो और बड़ों से पूछकर चलाओ।","Good computer habits — sit straight, stay away from screen, keep food away, ask elders first.","Computer ki achhi aadatein — seedhe baitho, screen se door raho, khana paas na rakho."],
   ["सीधे बैठो","दूर रहो","पूछकर चलाओ"],["कंप्यूटर के सामने सीधे बैठकर दिखाओ।","Sit straight in front of the computer and show.","Computer ke saamne seedhe baithkar dikhao."],
   ["कंप्यूटर के पास खाना क्यों नहीं रखना चाहिए?","कंप्यूटर चलाने से पहले किससे पूछना चाहिए?"]]
 ];
 const list=subject==="Hindi"?H:subject==="English"?E:subject==="Maths"?M:C;
 const hit=list.find(e=>e[0].test(text));
 if(!hit)return null;
 const story=T(hit[1][0],hit[1][1],hit[1][2]);
 const activity=T(hit[3][0],hit[3][1],hit[3][2]);
 return{matched:true,paras:[story],about:story,
  defs:hit[2].map(w=>[w,T("इस अध्याय का शब्द — बोलकर याद करो","A word from this chapter — say it aloud","Is chapter ka shabd — bolkar yaad karo")]),
  points:[story,activity],
  formulas:[],examples:[[T("Activity","Activity","Activity"),activity]],
  qa:hit[4].map(q=>[q,""]),mistakes:[],
  mcq:[],revision:revisionFor(subject,title,true),
  practice:hit[4]};
}
/* Chapter ke naam se asli topic pack match — catch-all (".") pack
   generic hai, woh asli chapter content nahi mana jayega. */
function topicMatches(subject,text){
 const topics=(window.MTI_NOTE_TOPICS||[]).filter(t=>t.k!=="."&&(!t.s||t.s.includes(subject)));
 const scored=[];
 for(const t of topics){
  try{const m=text.match(new RegExp(t.k,"i"));if(m&&m[0].length>=4)scored.push({t,len:m[0].length})}catch(e){}
 }
 return scored;
}
function chapterNote(cls,subject,ch){
 const all=window.MTI_CHAPTER_NOTES||{};
 const board=profile?profile.board:"CBSE";
 const idx=chaptersFor(cls,subject,board).findIndex(x=>x.en===ch.en);
 if(idx<0)return null;
 return all[board+"|"+cls+"|"+subject+"|"+idx]||all[cls+"|"+subject+"|"+idx]||null;
}

/* Sir ke diye hue asli notes (PDF, chitra sahit jaise hain vaise).
   Class 1: Hindi + English dono board, Maths board ke hisaab se.
   In chapters mein hamare banaye notes nahi dikhenge. */
const USER_PDF_NOTES={"Class 1": {"hindi": ["1vexExhEoMXPP_YqeE79pDuo4whaPoVNY", "1FgBHfnvbzq6ZptqNPaEWhI1Q9UA9tRjg", "1-oewOc0xpRswQX8J2qKnOSyETHpD2ro7", "1DJmExLbU7s1MwccTw4K-EF2GASwzWkpb", "1uNaMpWTixx__zCeDhahSJ1eDDjMvXHdQ", "1sBWmMRPBIFuaOd1sgSBILGKK7zWIbBcO", "1NZX5n-rRyMVty-3TABcnHmiYuNi58SP9", "1nBr7yREFUYVtyfAdUNQws-dGMxbr5XWI", "16WvzS2s3l5xBjooqjm-RLCOgDV3I3GU6", "1khwUL_J3NadGKOt8JHpJMhXgib0YinWW", "16LdpiTFW-wn6y6JlwBBIs39I840mhXm2", "1AkySSRXszOE5HiCgLec0eMk4OLH3IPkn", "1cuvCY25FkOI2wMiC3DfBUNx8ghWb7Bpb", "1aimi4md8b5p1E4sJoVaxb5R_BjFuOcr4", "1swPwQXqZUvvYyuKjaTG7isUQqTP99s3i", "1qMCUFvjflNFMHUUKwZ3ONe7ZB7YM6qP9", "1gAmFHf_dKXUyWqIqfE-z6mVAXtYvE7NR", "1RFa3PTHhHtl_cdgwmZxKIj7l43_fvQge", "1EW_38cthV7sdc-1tACZpGdR3DLN98enk"], "english": ["14Je6SGbLaU0unrtifQKo7f6BDlIKQSx-", "1dX8_gy7D7hOFckIYbCdOjZk-r6ykMlmt", "1WtW5Zw6BAYu3WQdqAWRiOiqRdIJmRMl2", "112eOwxGBHzS_i0ESxiuTc3WGUY0nlB7C", "1iV29Ej_0iimUEyJJqI5yaelJ9ETk70O7", "16NM-7Vb57bOHBgbuy7aT2OBF8JtR2RfB", "1vX5Sqmort_Eg7TCGJoiQleyaIdnizEGz", "1Ur9rdu9S5Wv8rkWFfDo_JFammQA1DFLE", "1ink-ZwCVwgabo6xQpbE0Jc5xdlDjYz--"], "maths_cbse": ["1EqAR_jxFt6rnPMBVMGL75FOXpT0xSv-q", "1nkx4MT2wo_kRfjNDicSGHPrRg-OZAtbs", "1h2NqhqkDracrM_G-SEuc_jLDpLBcLsUy", "1NGL3q3ja6_6oSHPd5W-SoL9anudloWEb", "1YsNtnNNLYFFPyXvx2YaEK7p5Fwty5iD4", "1RrIKX3S-qTYz_9lwgmWhgiigfKk6cBDU", "1wMpyvOHkg5-hy-ZfXYnYlp-qB0XG__Ys", "1MJToAyut5Vkgd2pBSZTZjXwJwbwVBQ-u", "1qQJ-cRbZIPf2y4IYQimMRmBKIR6gi6i9", "1pf2F-tSHKdVBLyFHafegb55pxq0ie3l2", "1f483YARI70rzt71vrtF4cX7_yWqRpTtY", "1Y-u7Xgo8C6shemcFy04em0_gI6JFCkot", "1QWH31FnkE4pvE8udCPUTE-OWpIyeF10y"], "maths_up": ["1CA0BVj-No6ePOFTUQxOl7IDA7J6syQLz", "1G19oRSt0L74L2LUAjEMD2-u-X95h6U6v", "1DTrzSVtt-wDQhkWaCGWKFSZcRW44KXks", "1n2ok34z-NdMFI-ip272jYZl5YxzUR7Hh", "1VFEMw2M5e6deFl00rjdM_piymmkAwg3N", "1XcWPozR__qzEFr4ZbH141QQQZQYeWvuC", "1_pVWr2Th0AnuTcPpPF4aO6cZ0c1-qrV8", "1Gm_GbgxQOvzpjq2kz-uOXqJsGBvCY0YD", "1BvmIf8t4c7eIYjtmjzbYwRSifVv_2qlN", "1m752BVFHhGghIg0h2XTefyGBQp4ibMC4", "1TFMrwFBZj9mRZCNbMnu477qNC7fvrVhm", "1Wi0b0fxuluWwFlDTU34fLophjhz7EPop", "1EQr4Zo-NZBoFcEqu_x0yfII7u5G0jE5y"]}, "Class 2": {"hindi": ["1JptNBMiUp-NOPNkIR57ljzSLtULcJnOF", "1f0G4G7Q_rCK6KUSF_zogFGAtYBeWef1c", "1LNQ9Jh-SDzneOB37GbqoprKHmkDYeUri", "1IM32M2v0q1UUtyBVsUaqRIu0BS7tjbJB", "1lzU6M5diEG5ht_PQQMxt1PKY3uVHxCOs", "1E5qXHA5JNA99B7T_eiTcPiSjrYPereJc", "1r4XPzezuF1GLZupsotAH7JjGNdxvLa4I", "140LBfr-TCKHZkO5TAaoJv7bsLFJzduc-", "1PTZzsMnZ8Oi9RB3004nE90VR_R13SvQs", "115ZNCDKd_6SMjfEhxPyjZ7_ysPdmhYGV", "1Whw6jQqwWBsLADD8tf7rzOQ8H9QXvSAk", "1gqi2o56bA-0v4Mf0kGJt0_p89H1TH9ZV", "19uryCW3rpPyDTHWPC0cVPBHpVO1rnt2i", "1zEELD1SYxYuorzZj99x5KHNKhYChCHRt", "1hRUUMpMwtNh52YRNm5a6feKvSm0P1tGu", "1r3k4eRd7SxEsmdP-jwMvjs2AyErW717u", "1yahMZDPfdCxQfPfxYdXcJYHAIaCMdmnj", "11H87E0Cw-ByP-sXYm76Yvy0kRpZfsZCm", "1qboFWOUXLMCMPoaza4V_C7YpcRwJEKqz", "1vVvBZBCoVKocyVF2hucWY0ewtzCYu68T", "1n2ZgsqtV-WTqotC5g0kMPKgKJzySbTo5", "1iNo-8K459C-oisu5ntABttuP_h6Bcu4-", "1TyKScF_4ptVDXAkQbtYeN_mk-ULRo4IP", "1vqtF2w5Je85z4-auPj3DsTWpl4DbaPS7", "1YA9MyDnWxmbjgNAxJLKA0ENeF_7atlBK", "1KpxYsBgr6-fRR5YLjBuNB0NWoRoIxDOy"], "english": ["1c7wzAPuSP0wV14iuSOQ-pMdIkxSnp6au", "1sXwkomwScZfn5IBdzcEGVhLx4vPn5gTw", "1C1tMyin3BJa5q9RSq2qahnz1BB1iv1PL", "1IpAxyZt--Gt8CsQh881iT4xoT_AMXEcy", "1Ojf-FFmKK9liiwkjTIWid-1EUUsWwygd", "1P9ckZHsQH-NBdhDV_ffbo7XWtNZbBpXO", "1w1d9nBYRRBY6-QmoOBgZt80bc484x1XK", "1vZ_wXjARJ6mmr4m3e5F1ahGyK8a9wYM9", "1M-4GyMf6PQwyxsQUbpHOIorqEU_Fv1B0", "1-oaD52L451Th0ih5cpFgCmfHTsVjJbgc", "1e9-Tj3evAWLOFSZsMS9eB2Pqd6ND-YKw", "1H2o92_P4S6h3UwVMJac8ek0XIwQ7WTxT", "1mCAmXU3TIT9qyLLWpCTDA1GCbP-n3inU"], "maths_cbse": ["11lqSJTZBE9i4PCQpOeV1Pxxbsjyhdn3S", "1KWngKEvp_rnN8lkvS-nxq4w5SJj03hop", "1Zzv2552SjxurUniNXr0USaEjWf4-C7bg", "19mLaAzOQF-Yhpc001Jy73_-vRyhDvWut", "1lktz9Atkg4QtLP5dBrqwlQdsVX8dLaVk", "1FXn3xw5Mbu_pM8apqRydDTdlrgKnI-NK", "1BdFfQyaZnzUcW1WczHfFtE_vEgvWWK05", "1ThcZRdTK68Lq-g9C7neR4wQcLJNrArFp", "1wkG7noXmOcDk8o2BUxJnAzmGfy_4yCAL", "1OzD-1-9NlcLpztPgUw397sv2vf17YKmS", "1FV59KElsr47QrA7wa2W6gi3nG1VQrgaR"], "maths_up": ["bhjm101", "1XDPF3dwf87W6si_y9gspf6yVcG-F_uPo", "1x_ntwmoyvJ_GGlAEnGZ8iHAA46OzaTb5", "1OC3P54JCFXDQYpVMQCKnE9uVoEN992tp", "1xXpggglZB8OnpsTEVOg5L6XZqV903skZ", "1IvMfPenNHCXtovQz-qE68jKEtNlvZgfC", "1vdobLr3NaDpArL8ZNzSVJjpi_2ssTb-w", "1QrekeCmtxMpOijS7VhwG5EN5exbHlYYV", "1TblhTDM677A1OrjAj12KV1nLP4PaLWcR", "1fIo8oJmHtb-lxSFhHZDWd4LN2uU_s8Vd", "19qyprBMVpUbRnjSoyXQ9P6P-LFJ01Ts6"]}, "Class 3": {"hindi": ["1Hf0cStLkZXowF8AG9aLfpy89MJauF3y-", "1PXqgcENMMRTBzBPnCqD4FOKyFrB8ebia", "1UA-KTnqyBQLMH6LdGsp9iDfrr05BJ7RT", "1n50As8E0c3lc9ctW8clExpfqcLuvZbEG", "1g_1SEfq_s-8X_7-9AZjCyMS1wtaVHgFv", "1b2VYK0Io7Ef8Dpdq7EFTZfERnaxM8xYH", "10w0x2Libd0qUYO-jkYxOq3bNyXhA6NIS", "1VtQkx2wR3K1AsQdRKtOMX24yhSaiSjnd", "1uLQ-aCMUFh873dAyxVdQRDDx8i0s7tmR", "1GuMO8dWWMF5TtfmMNCMScSAl0CeQj_t7", "1C2bUczbJMSAQGY8jFwOTuZyvvYStlGub", "1iDDwMz-Z01cRSgd85oOyeNbrQ7k93qwF", "1HFZIJM7crIyfDlDrfMP7WD5d-4DFMDsm", "1GLk0vjVNkEP5gG8sXNSaR_aN1i4ZIqTX", "1HFVg-ySVAQOhawlcRMXx6UZ9seawmYr4", "1ieOd6oUVcsSRh1zrgiiAnSOmDrZIbVzH", "1CtwT9N4LPKAsOkDPzqGt_f8dPzPT7dk3", "1r-9oCeRPB7vsa3CT96clxOAmfGPHryFE"], "english": ["138h1q6gvwspgmRyzcu6-neJraNt6K_U8", "1qtWayl5ww-6WlzLv8_OAA4ridgZIsanI", "1HnaUwQucSezGTiEuoc9gqnzCRGYUKt4b", "1YvGQ8va5v6gMKp1kdL8QD109T77PcU2w", "1VP7BwE1A_qv14jbK9Do4vp6k9qXiEQbR", "1yCEPFPnYTigfaEzyCvTVgYL99S0izlrC", "1YkPLui88SWirtkYA-3o_BFB_o6VRU3ZN", "15Iky3J0FELb--a6utDDzyNH_OK6zaiCy", "1D7SntNKXJdwGY9c2eGS9EPBsUin7dEo2", "1h3ae5SOErB7Wy_1jaOhu1vMae4atwxx4", "1o7BRwNy5T9W6r_Beqmfm64Lp4K7H8YHY", "1K7hF3rwK5SVBAXKLTVC1bIOgPKGcTod2"], "maths_up": ["1Ns39VjQkdSN1OHvhoi3qe3EVTiK_QKhP", "1HIdGW-G6ZiwM2PePx4unWciYBS5OiU5v", "1WIQWreZKpX_WsTLYPwoF5pNkYrsAFOKV", "11_WaZG-kBGCgogX2QDP3poH3_vZDAXjI", "1voGQdXUNA1Edo6Ls3uem-B27i3vG30d-", "11UCmPfiyxlscen-v5_DdVVw7QaSf6aqX", "1m4vfNHkPUR3pgtUih9YzpN_LweGyGD_I", "chmm108", "1qW_mytV6PafhKtBU2VIro2DNwsBIHtdS", "1ST2JJiv8Q_RTxga1aoJR_sDWuND32Lc7", "1xRa7x9rrIJvzuU8r2k56w_A6lshML8Ga", "1yjfRQzTWk6KOyukT0AcVPq_z_QFzsuo7", "15yXRnbOCHkh27enKGzNhkgCmKNdojn1F", "1DMuuBzZraRPjvI-chMRYZ15Usk4wlRKP"], "maths_cbse": ["cemm101", "cemm102", "cemm103", "cemm104", "cemm105", "cemm106", "cemm107", "cemm108", "cemm109", "cemm110", "cemm111", "cemm112", "cemm113", "cemm114"], "pe_cbse": ["1KKq-2bsB7oKJiywjCJuQ7QFu10uVLBfW", "1UKu4ML3Q0UzRQ75ozI137zlinwEMZOnS", "1NqnYqjNEbyMxbIN89409iVIjT-IKuxUX", "1PV9zYXKJWitR9EjQxH-Sg3I1KUGnhGXj", "1v7lwdyuMRLwB69ZnZG-ciEWrSaHG7hAV", "1s08Wq5-mXwstThBvoMyjssIfvthcmAWg", "1q8plnh-0NW9p4ae_Y4AHoSO-Bghawrf-"], "art_cbse": ["1hhpetXS7g7dX7A6kq1azCPRZcKhLe84y", "1XuH85GeGr-ilNBeRQ4i2CP_j5i3v3I2z", "1K4gv7gUrTfrawPRaMy21aeFfvovM5pNs", "1a9MLGsoy_0y_d7s3vAJrJUYZZ4uiWtHf", "1JPp3KUh3V8n_lPOwWUnp-f6rC7sChn16", "1pdoacsInWfK0mRXwduNhdyKP6RVrE7IB", "1bD4QVvTgM5ohx3qkU49TUPugl0WWGLsa", "1x_QFH8C88TD9uTQKwUmaidZ_XD6P3wC4", "15I6KczZ3ukYHPlDm6GHataLDZw_8XBX5", "1_ZBD70fpmyrq4tQdt7X6OrxezNLj-5BN", "1gO3NzhclijRDsfHqTsRK39ey3M-fzrdp", "17vwHIXr1Kf39B6O3C1V3pivCZ2KJ7JaD", "1N8I99zdUI3RSEs2tLk3tU0TKYFQD_tmr", "1XU9HfXt_kmLU0WIN0mpEcG_8k0mpAlOQ", "1RoNWz8I_cG_qlV60slzj5i1j9XLL3tRR", "1V9c_f1-6XSp_Uej8mRbpLRNryaKxOlsM", "1kAllVcipmBD51qYl4eHpFvcTMiAfZWJt", "1P1Qc4H2rfsx6eLkag2bcq8kvnlUS8-k5", "1obU_2umUQ51IWvfjp7_yvQJzohHumLDA", "1wXnmwAY7QulV4GACaGycl1oSWn2Cw_8r"], "art_up": ["1QRhQyVqZ45-P9mzLMjBaGWEAyHiXfeaO", "1ol_9MARcpqe6yyD9xrmUrXoiU6qiDiRH", "1j9-QsMxw_VA9BkSLxPDdHqJF6mopaC9U", "11BgMmwOL9PQ-ijkTKQH9n8ZxH336Kv-X", "19jlUB3xZFxCeId3K1VepfkdcgZYCrI5q", "1PjWTMji7hZJp3os6eWpGBBMClFYzqrjG", "1GHWN7ULMNsKN8JUVFopu7knoALiwPj04", "1ve7mLgxyqgGL1ILqNzQgUrtfS3OPdumI", "1c-VbHGkiXEbl6vpk1vWpcrXIot2Fp4PK", "1uO_vQzbTXtKHhQG4RUoGUI_-oZpiHJoY", "1fkDdtaYeDglAiYoqKFBkp4MTdAMJPkHT", "1KyoFkJU7oRNUCaYruyfI1C-EgWwZAVwa", "1FqxkCl4rM0D7SomkDAI_h_c9Cp_v-l2z", "16-zoyAaUxzFjY3wqhhjB20G50hbfbaSb", "1ycR6WB9XOpzIiZ6FjCbbQ41uKO1FWK9Y", "1Rzq96varnTu0w8NDy5GtlqZjWb8UpdTV", "1zfCGI5qPmDVkvidQz1lOyx-0ud67Sk-N", "1NOZ-BgUh0EXIHiRBdCfrOaaNPruK2_2o", "1pJB1pnLlk12DloJTrPuA3ZU5xtH5liwF", "1Z1-93XoX85uuzlBIezACwBaldg1xVzw8"], "evs_up": ["1_1qFL3yIbJssPP2FgfPdKHD3q_H_NMEA", "1WVijvtkXGPRptxaFi2ZNHJKVcnFMnXwm", "1p9-1ZZVwCCZaTQAgnlvsldAxlT68gZmE", "1HnaSXyR6az7C-9bEr-kIvsaPtdz9pM1n", "1PE5pq78CXrWzS3DfJD0RBxTLvK0zFHdK", "1lTi1NvMGO1n3zXjtrzvOXzWeeSvTAZnj", "1TG1K0I8fC-EqUV0CPyapX9gUiINR-gQU", "1_VJWj_W5-CnatlZGQOyMiAsesrHd7p50", "11At52WTNjYgspDa5PLYm6nNbSbrN2Rtd", "1OlronT-s_I-EZWN4BjnAZC6H_CLNwnao", "1WsFaQsoC9SVH9NlIxvTM_BXScDtOKwNp", "1ZNGEHIXX5TWnL8RxDRTQEII6KdRuZjEg", "17qx4oo3fdaHC4FFVOKTJuq5PO0TxaLXH", "13caCR9HjR2Hv23uXQHe8aVuU8NppJp1Q", "1o89toqYqyG-mQ-RvyYn5javdQnf6HKEe", "1MmE8E-Fpgrq1W5IdnZGbzFU11az77jLP", "1w9SAJjeT31edLcdK4qIzx593JL6vnKAW", "10goT55jvjwWGyOP3TQsFGtfgMabHsmjB", "1XdB_sG123SVrkvlt6wSTaiHd2E0x1Q5a", "1BG7qr5Q1hlddxeoxio9q6vtpXsqU7gi7", "1hkCK6GG6MAF26CXr_iQJTjDX2oStTuPy", "1vEs6nN4YpuYouYVhpXAMW-d7M2s1X8GN", "1QLSC6sTLFz41dw1J9TGZuJOjlddRl9fm", "1zj6KJMUbYhhiu5v6guwUbGVVFXbgUXRP"], "pe_up": ["1S-MWmEMlpcrruHBYiOias5s_THpygKg3", "1F9h3LPTj1W1y-IY0BTf5DMQ3FqDsK4lH", "1Ba5Kqm0ngAcYdJobzlKH3jvZtEyWNLb0", "11E_SK3WVxtTJyCR-wpj9ijJfkDyp2ck6", "1y7lphJlIef1FjUKHmHTPW5IcPAO4369r", "1BK7oJdGWHtqH4FofJl3xpC2mQv-WwBAg", "1i-_gYIl2HThYQo3a2de0j38yktVv1vYb"], "evs_cbse": ["ceev101", "ceev102", "ceev103", "ceev104", "ceev105", "ceev106", "ceev107", "ceev108", "ceev109", "ceev110", "ceev111", "ceev112"]}};
function userPdfFor(cls,subject,index){
 const byClass=USER_PDF_NOTES[cls];if(!byClass)return null;
 let arr=null;
 if(subject==="Hindi")arr=byClass.hindi;
 else if(subject==="English")arr=byClass.english;
 else if(subject==="Maths")arr=(profile&&profile.board==="UP Board")?(byClass.maths_up||byClass.maths):(byClass.maths_cbse||byClass.maths);
 else if(subject==="Art")arr=(profile&&profile.board==="UP Board")?(byClass.art_up||byClass.art):(byClass.art_cbse||byClass.art);
 else if(subject==="PE")arr=(profile&&profile.board==="UP Board")?byClass.pe_up:byClass.pe_cbse;
 else if(subject==="EVS")arr=(profile&&profile.board==="UP Board")?byClass.evs_up:byClass.evs_cbse;
 if(!arr||!arr[index])return null;
 return "https://drive.google.com/file/d/"+arr[index]+"/view";
}
function userPdfHTML(subject,ch,index){
 const cls=profile.cls;
 const key=subject==="Hindi"?"hindi":subject==="English"?"english":subject==="Art"?(profile.board==="UP Board"?"art_up":"art_cbse"):subject==="PE"?(profile.board==="UP Board"?"pe_up":"pe_cbse"):subject==="EVS"?(profile.board==="UP Board"?"evs_up":"evs_cbse"):(profile.board==="UP Board"?"maths_up":"maths_cbse");
 const folder="c"+classNum(cls)+"-strip";
 const src=folder+"/"+key+"/ch"+(index+1)+".jpg";
 return `<img src="${src}" alt="${esc(chapterTitle(ch))}" style="width:100%;height:auto;display:block;border-radius:10px;background:#fff" loading="lazy" onerror="this.outerHTML='<div class=empty><span>!</span><h3>Page nahi khule</h3><p>Net check karke phir chapter kholo.</p></div>'">`;
}
function hasChapterContent(cls,subject,ch){
 if(USER_PDF_NOTES[cls]){
  const idx=chaptersFor(cls,subject,profile?profile.board:"CBSE").findIndex(x=>x.en===ch.en);
  if(userPdfFor(cls,subject,idx))return true;
  if(classNum(cls)===1)return false;
  if(classNum(cls)===2&&["Hindi","English","Maths"].includes(subject))return false;
  if(classNum(cls)===3&&["Hindi","English","Maths","Art","PE","EVS"].includes(subject))return false;
 }
 if(chapterNote(cls,subject,ch))return true;
 if(classNum(cls)<=0)return true; /* PG/LKG/UKG activity notes */
 if(classNum(cls)===1&&["Hindi","English","Maths","Computer"].includes(subject)&&class1Notes(subject,ch))return true;
 return topicMatches(subject,(ch.en+" "+ch.hi).toLowerCase()).length>0;
}
function detailedNotes(cls,subject,ch){
 if(classNum(cls)===1||(classNum(cls)===2&&["Hindi","English","Maths"].includes(subject))||(classNum(cls)===3&&["Hindi","English","Maths","Art","PE","EVS"].includes(subject)))return{paras:[],about:"",defs:[],points:[],formulas:[],examples:[],qa:[],mistakes:[],matched:false,mcq:[],revision:[],practice:[]};
 const title=ch.en,hi=ch.hi,text=(title+" "+hi).toLowerCase();
 /* Chapter ka apna taiyaar content ho to wahi — sabse pehle */
 const own=chapterNote(cls,subject,ch);
 if(own){
  const src=own[subjLang(profile?profile.board:"",subject)]||own.hg, junior=classNum(cls)<=5;
  return{paras:src.paras||[],about:(src.paras||[]).join("\n\n"),defs:src.defs||[],
   points:src.points||[],formulas:src.formulas||[],examples:src.examples||[],
   qa:src.qa||[],mistakes:src.mistakes||[],matched:true,
   mcq:mcqFor(src.defs||[],src.points||[]),
   revision:revisionFor(subject,chapterTitle(ch),junior),
   practice:practiceFor(subject,chapterTitle(ch),src.defs||[])};
 }
 if(classNum(cls)===1&&["Hindi","English","Maths","Computer"].includes(subject)){
  const c1=class1Notes(subject,ch); if(c1)return c1;
 }
 const scored=topicMatches(subject,text);
 scored.sort((a,b)=>b.len-a.len);
 const n=classNum(cls);
 const picked=scored.filter((x,i)=>i===0||x.len>=4).slice(0,n<=5?1:2).map(x=>x.t);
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
 /* Is chapter ka asli content abhi nahi hai — generic/doosri class ka
    content notes kehkar nahi dikhayenge, saaf Content coming soon. */
 return{paras:[],about:"",defs:[],points:[],formulas:[],examples:[],qa:[],
  mistakes:[],matched:false,mcq:[],revision:[],practice:[]};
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
 syncNotifBell();
 $$("[data-lang]").forEach(b=>{const on=b.dataset.lang===lang;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on?"true":"false")});
 const bs=$("#brandSub");if(bs)bs.textContent=L("PG, LKG, UKG से Class 10 · CBSE / UP Board","PG, LKG, UKG to Class 10 · CBSE / UP Board","PG, LKG, UKG se Class 10 · CBSE / UP Board");
 document.documentElement.lang=lang==="hi"?"hi":"en";
}
function showPage(id){
 if(id!=="exam")stopExam();
 curPage=id;render();window.scrollTo({top:0});
 if(["dashboard","notes","tests"].includes(id))refreshBackend();
 if(id!=="admin"){refreshAdmission();refreshMyFee()}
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
 setTimeout(()=>$$(".page.on .reveal:not(.in)").forEach(el=>el.classList.add("in")),650);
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
  if(!row){
   /* Admin ne data delete kar diya — app turant band */
   admission={...admission,status:"removed"};store.set("admission",admission);
   profile=null;store.set("profile",null);myFee=null;store.set("myFee",null);
   if(curPage!=="admin"&&curPage!=="exam"){curPage="admission";render()}
   return;
  }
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
    refreshMyFee();
    return;
   }
   if(myFee){myFee=null;store.set("myFee",null)}
   /* Admin ne approve wapas liya / reject / remove kiya to app turant band. */
   if(profile){profile=null;store.set("profile",null)}
   if(curPage!=="admin"&&curPage!=="exam"&&curPage!=="admission"){
    curPage="admission";render();
   }
   return;
  }
 }catch(e){}
 finally{admissionSyncBusy=false}
 if(curPage==="admission"&&admission&&admission.status!=="approved")renderAdmission();
}

async function passHash(mobile,pass){
 const buf=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("mti|"+String(mobile).replace(/\D/g,"").slice(-10)+"|"+pass));
 return[...new Uint8Array(buf)].map(x=>x.toString(16).padStart(2,"0")).join("");
}
async function setMyPassword(){
 const pass=prompt(L("Apna password banao (kam se kam 4 akshar). Logout ke baad mobile number + is password se wapas login hoga.","Create your password (at least 4 characters). After logout, log in again with your mobile number + this password.","Apna password banao (kam se kam 4 akshar). Logout ke baad mobile number + is password se wapas login hoga."));
 if(pass===null)return;
 if(pass.length<4){toast(L("Password kam se kam 4 akshar ka rakho","Keep the password at least 4 characters","Password kam se kam 4 akshar ka rakho"));return}
 try{
  await window.MTI_BACKEND.setStudentPassword(admission.token,await passHash(admission.mobile,pass));
  toast(L("Password ban gaya — yaad rakhna","Password created — remember it","Password ban gaya — yaad rakhna"));
 }catch(e){toast(L("Password nahi bana — sir ko batao","Password was not created — tell sir","Password nahi bana — sir ko batao"))}
}
async function studentPasswordLogin(){
 const mobile=document.getElementById("loginMobile").value.trim();
 const pass=document.getElementById("loginPass").value;
 const err=document.getElementById("loginErr");
 try{
  const row=await window.MTI_BACKEND.studentLogin(mobile,await passHash(mobile,pass));
  if(!row){err.textContent=L("Mobile number ya password galat hai","Wrong mobile number or password","Mobile number ya password galat hai");return}
  admission={token:row.device_token,status:row.status,name:row.student_name,cls:row.class_name,board:row.board,
   school:row.school_name||"",guardian:row.guardian_name||"",mobile:row.mobile||mobile,address:row.address||"",note:row.admin_note||""};
  store.set("admission",admission);
  if(row.status==="approved"){admissionStart()}else{curPage="admission";render()}
 }catch(e){err.textContent=L("Login nahi hua — internet check karo","Login failed — check your internet","Login nahi hua — internet check karo")}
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
 if(status==="removed"){
  el.innerHTML=`<div class="login-wrap"><div class="login-card">
   <img class="login-logo-wide" src="logo.png" alt="Mohit Teaching Institute">
   <div class="adm-status rejected"><span class="adm-dot"></span>
   <h2>${L("सर ने तुम्हें हटा दिया है","Sir has removed you","Sir ne tumhe hata diya hai")}</h2>
   <p>${L("तुम्हारा app बंद कर दिया गया है। बात करनी हो तो सर से tuition पर मिलो।","Your app access has been closed. To talk about it, meet sir at the tuition.","Tumhara app band kar diya gaya hai. Baat karni ho to sir se tuition par milo.")}</p>
   ${admission.note?`<p class="muted">${esc(admission.note)}</p>`:""}</div>
   <button class="btn primary wide" onclick="startNewAccount()">${L("दूसरा account बनाओ","Create another account","Dusra account banao")}</button>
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
   <label>${L("Password banao","Create a password","Password banao")}<input id="admPass" type="password" minlength="4" maxlength="30" placeholder="${L("Logout ke baad isi se login hoga","You will log in with this after logout","Logout ke baad isi se login hoga")}"></label>
   <p class="admin-error" id="admErr"></p>
   <button class="btn primary wide" type="submit" id="admSubmit">${L("Admission request भेजो","Send admission request","Admission request bhejo")}</button>
  </form>
  <div style="margin-top:18px;border-top:1px solid var(--line,#ddd);padding-top:14px">
   <h3>${L("Pehle se account hai?","Already have an account?","Pehle se account hai?")}</h3>
   <div class="form">
    <label>${L("Mobile number","Mobile number","Mobile number")}<input id="loginMobile" type="tel" inputmode="tel" maxlength="15" placeholder="98XXXXXXXX"></label>
    <label>Password<input id="loginPass" type="password" maxlength="30"></label>
    <p class="admin-error" id="loginErr"></p>
    <button class="btn outline wide" onclick="studentPasswordLogin()">${L("Login karo","Log in","Login karo")}</button>
   </div>
  </div>
  <button class="login-admin-link" onclick="showPage('admin')">Admin login</button>
 </div></div>`;
 $("#admForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const form={student_name:$("#admName").value.trim(),class_name:$("#admClass").value,board:$("#admBoard").value,
   guardian_name:$("#admGuardian").value.trim(),mobile:$("#admMobile").value.trim(),
   school_name:$("#admSchool").value.trim(),address:$("#admAddress").value.trim()};
  const admPass=$("#admPass").value;
  if(!form.mobile||!/^[0-9+ -]{10,15}$/.test(form.mobile)){
   $("#admErr").textContent=L("Mobile number sahi likho (10 अंक)।","Write a correct mobile number (10 digits).","Mobile number sahi likho (10 ank).");return}
  if(admPass.length<4){
   $("#admErr").textContent=L("Password kam se kam 4 akshar ka banao.","Create a password of at least 4 characters.","Password kam se kam 4 akshar ka banao.");return}
  if(false){
   $("#admErr").textContent=L("Mobile number सही लिखो (10 अंक)।","Write a correct mobile number (10 digits).","Mobile number sahi likho (10 ank).");return}
  const token=(admission&&admission.token)||newToken();
  const btn=$("#admSubmit");btn.disabled=true;
  btn.textContent=L("भेज रहे हैं…","Sending…","Bhej rahe hain…");
  try{
   const B=window.MTI_BACKEND;
   if(!B||!B.enabled||!B.submitAdmission)throw new Error("backend-off");
   await B.submitAdmission(token,form);
   try{await B.setStudentPassword(token,await passHash(form.mobile,admPass))}catch(e){}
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
 <div class="quick-tiles reveal">
  <button onclick="showPage('notes')"><span class="qt-ico"><svg viewBox="0 0 24 24"><path d="M6 3h9l5 5v13H6z"/><path d="M15 3v5h5M9 13h7M9 17h7"/></svg></span><span>${L("नोट्स","Notes","Notes")}<small>${L("अध्याय के नोट्स और सिलेबस","Chapter notes and syllabus","Chapter notes aur syllabus")}</small></span></button>
  <button onclick="showPage('tests')"><span class="qt-ico"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg></span><span>${L("टेस्ट","Test","Test")}<small>${L("सर के लगाए टेस्ट","Tests set by Sir","Sir ke lagaye test")}</small></span></button>
  <button onclick="showPage('results')"><span class="qt-ico"><svg viewBox="0 0 24 24"><path d="M5 20V10M12 20V4M19 20v-8"/></svg></span><span>${L("रिज़ल्ट","Result","Result")}<small>${L("अपना स्कोर देखो","See your score","Apna score dekho")}</small></span></button>
  <button onclick="showPage('profile')"><span class="qt-ico"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 5-6 8-6s6.5 2 8 6"/></svg></span><span>${L("प्रोफ़ाइल","Profile","Profile")}<small>${L("सेटिंग्स, मदद और फीस","Settings, help and fees","Settings, help aur fees")}</small></span></button>
 </div>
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
  ${tests.length?tests.slice(0,3).map(t=>`<p><strong>${esc(t.title)}</strong><br><small class="muted">${testScopeLabel(t)} · ${fmtDate(t.scheduled_at)}</small></p>`).join(""):`<p class="muted">${L("सर ने अभी कोई टेस्ट नहीं लगाया।","Sir has not set any test yet.","Sir ne abhi koi test nahi lagaya.")}</p>`}
  <button class="btn outline" onclick="showPage('tests')">${L("टेस्ट खोलो","Open tests","Test kholo")}</button></article>
  <article class="info-card reveal"><h3>${L("मेरे नोट्स","My notes","Mere notes")}</h3>
  <p class="muted">${notes.length} ${L("अपलोड किए PDF","uploaded PDFs","uploaded PDFs")} · ${subjectsOf(profile.cls,profile.board).length} ${L("विषय","subjects","subjects")}<br>${L("अध्याय के नोट्स नोट्स वाले हिस्से में हैं।","Chapter notes are in the Notes section.","Chapter ke notes Notes wale hisse mein hain.")}</p>
  <button class="btn outline" onclick="showPage('notes')">${L("नोट्स खोलो","Open notes","Notes kholo")}</button></article>
 </div>
 <div style="margin-top:16px">${feeReminderCardHTML()}${feeCardHTML()}</div>`;
 refreshMyFee();
}

/* Notes section 2026-12-28 ko Under Maintenance karke band kiya tha,
   2026-12-30 ko Aman ke kehne par wapas chalu kar diya.
   Phir band karna ho to bas NOTES_DOWN ko true kar do — student ko
   Under Maintenance screen dikhegi, admin ka Notes PDF upload
   band nahi hoga aur notes ka data delete nahi hoga. */
const NOTES_DOWN=false;
function renderNotes(){
 if(!profile){curPage="login";renderLogin();return}
 renderNav(); /* syllabus screen par neeche wala label bhi Syllabus ho jata hai */
 if(NOTES_DOWN){
  $("#page-notes").innerHTML=pageHead(L("नोट्स","Notes","Notes"),
   L("नोट्स सेक्शन Under Maintenance है","The notes section is under maintenance","Notes section Under Maintenance hai"))
  +`<div class="empty reveal"><span>!</span><h3>${L("Under Maintenance","Under Maintenance","Under Maintenance")}</h3>
   <p>${L("नोट्स सेक्शन पर काम चल रहा है, जल्द ही वापस आएगा। तब तक डैशबोर्ड पर सूचना देखो और टेस्ट दो।","Work is going on in the notes section, it will be back soon. Until then, check updates on the dashboard and take your tests.","Notes section par kaam chal raha hai, jaldi hi wapas aayega. Tab tak dashboard par suchna dekho aur test do.")}</p>
   <div class="btn-row" style="justify-content:center"><button class="btn primary" onclick="showPage('dashboard')">${L("डैशबोर्ड खोलो","Open dashboard","Dashboard kholo")}</button>
   <button class="btn outline" onclick="showPage('tests')">${L("टेस्ट खोलो","Open tests","Test kholo")}</button></div></div>`;
  return;
 }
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
 /* Hindi subject ki chapter list bhi Hindi mein dikhe */
 const _savedLang=lang; if(notesSubject==="Hindi"&&notesTab==="notes")lang="hi";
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
   const inner=`<strong>${esc(subName(s))} <span class="pdf-badge">PDF</span></strong><small>${n} ${L("अध्याय","chapters","chapters")}${b?" · "+esc(b):""}</small><small class="pdf-hint">${url?L("दबाओ — syllabus PDF browser में खुलेगा","Tap — syllabus PDF will open in the browser","Dabao — syllabus PDF browser mein khulega"):L("दबाओ — syllabus PDF browser में खुलेगा","Tap — syllabus PDF will open in the browser","Dabao — syllabus PDF browser mein khulega")}</small>${vedantuMain.length?`<span class="syllabus-tag">${main?L("मुख्य विषय","Main subject","Main subject"):L("अतिरिक्त विषय","Extra subject","Extra subject")}</span>`:""}`;
   return url?`<a class="syllabus-subject ${notesSubject===s?"on":""}" href="${esc(url)}" target="_blank" rel="noopener noreferrer" onclick="toast(L('Syllabus PDF browser mein khul raha hai…','Syllabus PDF is opening in the browser…','Syllabus PDF browser mein khul raha hai…'))" aria-label="${esc(subName(s))} PDF">${inner}</a>`:`<button type="button" class="syllabus-subject ${notesSubject===s?"on":""}" onclick="openSyllabusPDF('${s}')" aria-label="${esc(subName(s))} PDF">${inner}</button>`};
  body=`<div class="book-index reveal"><div class="book-cover"><img src="logo-mark.png" alt="" width="54" height="54"><div><strong>${esc(profile.board)} ${L("पाठ्यक्रम","Syllabus","Syllabus")} ${esc(SYL.session||"2026-27")}</strong><small>${esc(classLabel(profile.cls))} · ${stage} · ${subs.length} ${L("विषय","subjects","subjects")} · ${total} ${L("अध्याय","chapters","chapters")}</small></div></div>
  ${officialSyllabusLink()}<div class="syllabus-subjects">${ordered.map(subjectBtn).join("")}</div>
  <h3 class="syllabus-head">${esc(subName(notesSubject))}${book?" · "+esc(book):""}</h3>
  ${chapters.length?chapters.map((ch,i)=>`
   <div class="chapter-row"><span class="num">${i+1}</span>
    <div class="chapter-main"><span class="chapter-label">${chapterLabel(i+1)}</span><strong>${esc(chapterTitle(ch))}</strong></div>
   </div>`).join(""):`<div class="empty"><strong>${L("इस विषय का पाठ्यक्रम अभी नहीं है","No syllabus for this subject yet","Is subject ka syllabus abhi nahi hai")}</strong></div>`}
  </div>
  <p class="source-note">${profile.board==="UP Board"
   ?L("Class 9-10 का syllabus official UPMSP website (upmsp.edu.in) के Board Syllabus page से लिया गया है। किसी विषय पर दबाओ, उसका syllabus PDF सीधा खुलेगा।","The Class 9-10 syllabus is taken from the official UPMSP website (upmsp.edu.in) Board Syllabus page. Tap any subject to open its syllabus PDF directly.","Class 9-10 ka syllabus official UPMSP website (upmsp.edu.in) ke Board Syllabus page se liya gaya hai. Kisi subject par dabao, uska syllabus PDF seedha khulega.")
   :L("CBSE Class 3-10 के विषयों का क्रम Vedantu के class-wise, subject-wise structure से मिलाया गया है; अध्याय CBSE Academic और NCERT किताबों पर आधारित हैं। किसी भी विषय पर दबाने से उसका syllabus PDF सीधा खुलेगा। PG, LKG, UKG और Class 1-2 का पाठ्यक्रम institute का pre-primary/primary plan है।","For CBSE Classes 3-10, the subject order follows the class-wise, subject-wise structure used by Vedantu; chapters are based on CBSE Academic and NCERT textbooks. Tapping any subject opens its syllabus PDF directly. PG, LKG, UKG and Classes 1-2 follow the institute pre-primary/primary plan.","CBSE Class 3-10 ke subjects ka order Vedantu ke class-wise, subject-wise structure se milaya gaya hai; chapter CBSE Academic aur NCERT book par based hain. Kisi bhi subject par dabane se uska syllabus PDF seedha khulega. PG, LKG, UKG aur Class 1-2 ka syllabus institute ka pre-primary/primary plan hai.")}</p>`;
 }else{
  body=`<div class="book-index reveal"><div class="book-cover"><img src="logo-mark.png" alt="" width="54" height="54"><div><strong>${esc(subName(notesSubject))}</strong><small>${esc(bookLabel(profile.cls,notesSubject,profile.board))} · ${esc(classLabel(profile.cls))}</small></div></div>
  ${chapters.length?chapters.map((ch,i)=>{const pdf=noteForChapter(notesSubject,ch.en);return`
   <div class="chapter-row"><span class="num">${i+1}</span>
    <div class="chapter-main"><span class="chapter-label">${chapterLabel(i+1)}</span><strong>${esc(chapterTitle(ch))}</strong><small>${classNum(profile.cls)<=0?(pdf?L("Activity नोट्स तैयार हैं + सर का PDF","Activity notes ready + sir's PDF","Activity notes taiyaar hain + sir ka PDF"):L("Activity नोट्स तैयार हैं — पढ़ो दबाओ","Activity notes ready — tap Read","Activity notes taiyaar hain — Padho dabao")):(pdf?L("नोट्स तैयार हैं + सर का PDF","Notes ready + sir's PDF","Notes taiyaar hain + sir ka PDF"):hasChapterContent(profile.cls,notesSubject,ch)?L("नोट्स तैयार हैं — explanation, example, practice","Notes ready — explanation, examples, practice","Notes taiyaar hain — explanation, example, practice"):L("Content coming soon — जल्द आएगा","Content coming soon","Content coming soon — jald aayega"))}</small></div>
    <button class="btn outline small" onclick="openChapter(${i})">${L("पढ़ो","Read","Padho")}</button>
    ${pdf?`<a class="btn primary small" href="${esc(pdf.file_url)}" target="_blank" rel="noopener" download>PDF</a>`:""}
   </div>`}).join(""):`<div class="empty"><strong>${L("इस विषय के अध्याय अभी नहीं हैं","No chapters for this subject yet","Is subject ke chapter abhi nahi hain")}</strong></div>`}
  </div>
  <p class="source-note">${classNum(profile.cls)<=0?L("छोटी कक्षा के नोट्स activity वाले हैं — तस्वीर देखना, बोलना, tracing और छोटी practice। बड़े सवाल नहीं हैं।","Early-class notes are activity notes — looking at pictures, speaking, tracing and short practice. There are no big questions.","Chhoti class ke notes activity wale hain — tasveer dekhna, bolna, tracing aur chhoti practice. Bade sawal nahi hain."):L("जिन अध्यायों पर 'नोट्स तैयार हैं' लिखा है, उनके नोट्स अपने शब्दों में हैं — किताब की copy नहीं। बाकी अध्यायों पर Content coming soon दिखेगा, गलत या दूसरी class का content नहीं। सर PDF डालेंगे तो अध्याय के साथ असली PDF भी मिलेगा।","Chapters marked 'Notes ready' have notes in our own words — not a copy of the book. Other chapters show Content coming soon, never wrong or another class's content. When sir uploads a PDF, it will appear with the chapter.","Jin chapter par 'Notes taiyaar hain' likha hai, unke notes apne shabdon mein hain — book ki copy nahi. Baaki chapter par Content coming soon dikhega, galat ya doosri class ka content nahi. Sir PDF dalenge to chapter ke saath asli PDF bhi milega.")}</p>`;
 }
 lang=_savedLang;
 const isSyl=notesTab==="syllabus";
 $("#page-notes").innerHTML=pageHead(isSyl?L("पाठ्यक्रम","Syllabus","Syllabus"):L("नोट्स","Notes","Notes"),
  `${esc(profile.board)} · ${esc(classLabel(profile.cls))} · ${esc(bookLabel(profile.cls,notesSubject,profile.board))}`)+tabs+(isSyl?"":chips)+body;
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
 return `<p class="syllabus-pdf-note">${L("किसी विषय पर दबाओ — उसका syllabus PDF सीधा खुलेगा।","Tap any subject — its syllabus PDF will open directly.","Kisi subject par dabao — uska syllabus PDF seedha khulega.")}</p>`;
}
/* Subject click = seedha asli PDF open (print sheet nahi).
   Har class/board/subject ke liye app khud syllabus ka PDF bana kar
   browser ke PDF viewer mein kholta hai — bahari site ke PDF par
   nirbhar nahi, isliye phone par blank/print screen nahi aata. */
function openSyllabusPDF(subject){
 notesSubject=subject;
 try{
  const official=syllabusPdfUrl(subject);
  if(official){const w=window.open(official,"_blank","noopener,noreferrer");toast(w?L("Syllabus PDF browser में खुल गया","Syllabus PDF opened in the browser","Syllabus PDF browser mein khul gaya"):L("PDF नहीं खुला — browser popup allow करो","PDF did not open — allow browser popups","PDF nahi khula — browser popup allow karo"));return}
  const blob=makeSyllabusPdf(subject);
  const url=URL.createObjectURL(blob);
  const win=window.open(url,"_blank");
  if(!win){const a=document.createElement("a");a.href=url;a.target="_blank";a.rel="noopener noreferrer";document.body.appendChild(a);a.click();a.remove()}
  toast(L("Syllabus PDF browser में खुल गया","Syllabus PDF opened in the browser","Syllabus PDF browser mein khul gaya"));
  setTimeout(()=>URL.revokeObjectURL(url),300000);
 }catch(e){
  toast(L("PDF नहीं खुला, फिर दबाओ","PDF did not open, tap again","PDF nahi khula, phir dabao"));
 }
 setTimeout(()=>{if(curPage==="notes"&&notesTab==="syllabus"){renderNotes();observeReveals()}},400);
}
function makeSyllabusPdf(subject){
 const chapters=chaptersFor(profile.cls,subject,profile.board);
 const book=bookFor(profile.cls,subject,profile.board);
 const official=syllabusPdfUrl(subject);
 const W=1240,H=1754,M=90; /* A4 @150dpi */
 const pages=[];let cv,ctx,y;
 const wrap=(text,maxW)=>{const words=String(text).split(/\s+/);const lines=[];let line="";
  for(const w of words){const t=line?line+" "+w:w;if(ctx.measureText(t).width>maxW&&line){lines.push(line);line=w}else line=t}
  if(line)lines.push(line);return lines};
 const newPage=(first)=>{
  cv=document.createElement("canvas");cv.width=W;cv.height=H;ctx=cv.getContext("2d");
  ctx.fillStyle="#ffffff";ctx.fillRect(0,0,W,H);
  ctx.fillStyle="#03122e";ctx.fillRect(0,0,W,first?250:120);
  ctx.fillStyle="#f5b921";ctx.fillRect(0,first?250:120,W,10);
  ctx.fillStyle="#ffffff";ctx.textBaseline="top";
  if(first){
   ctx.font="700 34px system-ui,sans-serif";
   ctx.fillText("MOHIT TEACHING INSTITUTE",M,48);
   ctx.font="800 58px system-ui,sans-serif";
   wrap(`${subName(subject)} ${L("पाठ्यक्रम","Syllabus","Syllabus")}`,W-M*2).slice(0,2)
    .forEach((ln,i)=>ctx.fillText(ln,M,102+i*66));
   y=310;
   ctx.fillStyle="#33415c";ctx.font="600 36px system-ui,sans-serif";
   const meta=`${profile.board} · ${classLabel(profile.cls)}${book?" · "+book:""} · ${SYL.session||"2026-27"} · ${chapters.length} ${L("अध्याय","chapters","chapters")}`;
   wrap(meta,W-M*2).forEach(ln=>{ctx.fillText(ln,M,y);y+=48});
   y+=26;
  }else{
   ctx.font="700 34px system-ui,sans-serif";
   ctx.fillText(`${subName(subject)} ${L("पाठ्यक्रम","Syllabus","Syllabus")} · ${classLabel(profile.cls)}`,M,42);
   y=180;
  }
  pages.push(cv);
 };
 newPage(true);
 if(!chapters.length){
  ctx.fillStyle="#33415c";ctx.font="600 40px system-ui,sans-serif";
  wrap(L("इस विषय का पाठ्यक्रम अभी नहीं है।","No syllabus for this subject yet.","Is subject ka syllabus abhi nahi hai."),W-M*2)
   .forEach(ln=>{ctx.fillText(ln,M,y);y+=54});
 }
 chapters.forEach((ch,i)=>{
  ctx.font="700 38px system-ui,sans-serif";
  const titleLines=wrap(chapterTitle(ch),W-M*2-110);
  const need=titleLines.length*50+44;
  if(y+need>H-140)newPage(false);
  ctx.fillStyle="#e8f0ff";
  ctx.beginPath();ctx.roundRect(M,y,72,72,18);ctx.fill();
  ctx.fillStyle="#0b3d91";ctx.font="800 36px system-ui,sans-serif";ctx.textAlign="center";
  ctx.fillText(String(i+1),M+36,y+16);ctx.textAlign="left";
  ctx.fillStyle="#2f6fed";ctx.font="800 27px system-ui,sans-serif";
  ctx.fillText(chapterLabel(i+1).toUpperCase(),M+104,y);
  ctx.fillStyle="#101828";ctx.font="700 40px system-ui,sans-serif";
  titleLines.forEach((ln,j)=>ctx.fillText(ln,M+104,y+38+j*50));
  y+=need;
  ctx.strokeStyle="#dbe3f0";ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(M,y-16);ctx.lineTo(W-M,y-16);ctx.stroke();
 });
 if(official){
  if(y+150>H-140)newPage(false);
  ctx.fillStyle="#33415c";ctx.font="600 30px system-ui,sans-serif";
  wrap(`${L("आधिकारिक PDF","Official PDF","Official PDF")}: ${official}`,W-M*2)
   .forEach(ln=>{ctx.fillText(ln,M,y);y+=42});
 }
 pages.forEach((p,i)=>{
  const c=p.getContext("2d");c.fillStyle="#7a8699";c.font="600 28px system-ui,sans-serif";
  c.fillText(`Mohit Teaching Institute · ${i+1} / ${pages.length}`,M,H-78);
 });
 return imagesToPdf(pages.map(p=>p.toDataURL("image/jpeg",0.92)),W,H);
}
/* Canvas pages (JPEG) ko asli multi-page PDF mein bandho. */
function imagesToPdf(dataUrls,W,H){
 const enc=new TextEncoder();const chunks=[];let len=0;const offsets=[];
 const push=b=>{chunks.push(b);len+=b.length};
 const pushText=t=>push(enc.encode(t));
 const jpegs=dataUrls.map(u=>{
  const bin=atob(u.split(",")[1]);const bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);return bytes});
 const pageIds=jpegs.map((_,i)=>3+i*3);
 pushText("%PDF-1.4\n");
 const obj=(id,body)=>{offsets[id]=len;pushText(`${id} 0 obj\n`);body();pushText("\nendobj\n")};
 obj(1,()=>pushText("<< /Type /Catalog /Pages 2 0 R >>"));
 obj(2,()=>pushText(`<< /Type /Pages /Kids [${pageIds.map(id=>id+" 0 R").join(" ")}] /Count ${pageIds.length} >>`));
 jpegs.forEach((jpg,i)=>{
  const pid=pageIds[i],cid=pid+1,iid=pid+2;
  obj(pid,()=>pushText(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im${i} ${iid} 0 R >> >> /Contents ${cid} 0 R >>`));
  const content=`q 595 0 0 842 0 0 cm /Im${i} Do Q`;
  obj(cid,()=>{pushText(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`)});
  obj(iid,()=>{pushText(`<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`);push(jpg);pushText("\nendstream")});
 });
 const xref=len;const count=3+jpegs.length*3;
 pushText(`xref\n0 ${count}\n0000000000 65535 f \n`);
 for(let id=1;id<count;id++)pushText(String(offsets[id]).padStart(10,"0")+" 00000 n \n");
 pushText(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
 return new Blob(chunks,{type:"application/pdf"});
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

/* PG asli tasveer (apni banayi SVG drawing) — emoji nahi */
function earlyPic(kind){
 const c='viewBox="0 0 120 100" role="img" aria-label="picture" style="width:92px;height:76px"';
 if(kind==="anaar")return`<svg ${c}><circle cx="60" cy="58" r="34" fill="#c62828"/><path d="M48 28 L54 12 L62 24 L70 12 L74 30 Z" fill="#8e1414"/><circle cx="48" cy="50" r="5" fill="#ef9a9a"/><circle cx="66" cy="62" r="5" fill="#ef9a9a"/><circle cx="56" cy="72" r="5" fill="#ffcdd2"/></svg>`;
 if(kind==="aam")return`<svg ${c}><path d="M60 22 C92 22 100 52 88 74 C76 94 40 94 30 72 C20 50 32 22 60 22Z" fill="#f9a825"/><path d="M60 22 C58 12 64 6 74 6 C72 16 66 22 60 22Z" fill="#43a047"/><ellipse cx="48" cy="48" rx="12" ry="18" fill="#ffca28"/></svg>`;
 if(kind==="imli")return`<svg ${c}><path d="M30 78 C34 48 58 24 92 16 C96 34 78 66 44 84 C36 88 28 86 30 78Z" fill="#6d4c41"/><path d="M40 74 C48 52 66 34 88 24" stroke="#8d6e63" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M88 18 C92 8 102 6 108 10 C104 18 96 22 88 18Z" fill="#43a047"/></svg>`;
 if(kind==="seb")return`<svg ${c}><path d="M60 34 C44 20 18 34 22 60 C26 84 46 94 60 88 C74 94 94 84 98 60 C102 34 76 20 60 34Z" fill="#d32f2f"/><path d="M60 32 C60 20 66 14 74 12" stroke="#5d4037" stroke-width="5" fill="none"/><path d="M74 14 C84 4 98 8 100 10 C94 22 82 24 74 14Z" fill="#43a047"/></svg>`;
 if(kind==="kutta")return`<svg ${c}><ellipse cx="58" cy="62" rx="34" ry="24" fill="#a1887f"/><circle cx="92" cy="44" r="20" fill="#bcaaa4"/><path d="M80 30 L72 12 L92 22Z" fill="#8d6e63"/><circle cx="98" cy="42" r="3.5" fill="#263238"/><ellipse cx="108" cy="52" rx="7" ry="5" fill="#4e342e"/><path d="M26 54 C14 48 10 36 16 28" stroke="#8d6e63" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M42 82 V94 M74 82 V94" stroke="#8d6e63" stroke-width="7" stroke-linecap="round"/></svg>`;
 if(kind==="billi")return`<svg ${c}><ellipse cx="56" cy="64" rx="32" ry="22" fill="#ffb74d"/><circle cx="90" cy="46" r="19" fill="#ffcc80"/><path d="M76 34 L72 16 L88 26Z M100 32 L106 16 L92 26Z" fill="#fb8c00"/><circle cx="84" cy="44" r="3" fill="#263238"/><circle cx="96" cy="44" r="3" fill="#263238"/><path d="M26 56 C12 52 8 38 16 30" stroke="#fb8c00" stroke-width="7" fill="none" stroke-linecap="round"/></svg>`;
 if(kind==="haathi")return`<svg ${c}><ellipse cx="54" cy="56" rx="36" ry="27" fill="#90a4ae"/><circle cx="90" cy="46" r="21" fill="#b0bec5"/><path d="M104 54 C112 66 110 80 102 88" stroke="#90a4ae" stroke-width="10" fill="none" stroke-linecap="round"/><ellipse cx="82" cy="44" rx="11" ry="15" fill="#78909c"/><circle cx="94" cy="42" r="3" fill="#263238"/><path d="M36 78 V94 M68 78 V94" stroke="#78909c" stroke-width="9" stroke-linecap="round"/></svg>`;
 if(kind==="ghar")return`<svg ${c}><path d="M18 52 L60 18 L102 52Z" fill="#c62828"/><rect x="30" y="52" width="60" height="40" fill="#ffe0b2"/><rect x="52" y="66" width="16" height="26" fill="#6d4c41"/><rect x="36" y="60" width="12" height="12" fill="#81d4fa"/><rect x="74" y="60" width="12" height="12" fill="#81d4fa"/></svg>`;
 if(kind==="taara")return`<svg ${c}><path d="M60 8 L72 40 L106 42 L79 63 L88 96 L60 76 L32 96 L41 63 L14 42 L48 40Z" fill="#fbc02d" stroke="#f57f17" stroke-width="3"/></svg>`;
 if(kind==="chaand")return`<svg ${c}><path d="M82 12 A42 42 0 1 0 82 88 A34 34 0 1 1 82 12Z" fill="#fdd835"/></svg>`;
 if(kind==="machhli")return`<svg ${c}><path d="M14 52 C36 26 74 26 96 52 C74 78 36 78 14 52Z" fill="#29b6f6"/><path d="M92 52 L112 32 V72Z" fill="#0288d1"/><circle cx="36" cy="46" r="4.5" fill="#263238"/><path d="M52 34 C58 46 58 58 52 70" stroke="#0288d1" stroke-width="4" fill="none"/></svg>`;
 return`<svg ${c}><circle cx="60" cy="50" r="34" fill="#ffe082"/></svg>`;
}
function earlyNotesHTML(subject,ch,index){
 const title=chapterTitle(ch), text=(ch.en+" "+ch.hi).toLowerCase();
 const T=(hi,en,hg)=>L(hi,en,hg);
 let cards=null,trace="",activity="";
 const C=(big,hi,en,hg,pic)=>({big,label:T(hi,en,hg),pic});
 if(subject==="Hindi"){
  if(/swar|स्वर/.test(text)&&!/vyanjan|व्यंजन/.test(text)){cards=[C("अ","अ — अनार","a — Anaar (pomegranate)","a — Anaar","anaar"),C("आ","आ — आम","aa — Aam (mango)","aa — Aam","aam"),C("इ","इ — इमली","i — Imli (tamarind)","i — Imli","imli")];trace="अ आ इ ई"}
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
 /* Chapter ka apna taiyaar content (notes-early.js) ho to wahi chalega */
 const _early=(window.MTI_EARLY||{})[(profile?profile.cls:"")+"|"+subject+"|"+index];
 let _example=null,_practice=null;
 if(_early){
  cards=_early.c.map(c=>C(c[0],c[1],c[2],c[3]));
  trace=_early.t; activity=T(_early.a[0],_early.a[1],_early.a[2]);
  _example=T(_early.e[0],_early.e[1],_early.e[2]);
  _practice=_early.p.map(q=>T(q[0],q[1],q[2]));
 }
 if(!activity)activity=T("ऊपर की तस्वीरों को उंगली से दिखाओ, नाम ज़ोर से बोलो, फिर कॉपी में वही रंग या आकार बनाओ।",
  "Point to the pictures above, say each name aloud, then draw the same colour or shape in your copy.",
  "Upar ki tasveeron ko ungli se dikhao, naam zor se bolo, phir copy mein wahi rang ya aakar banao.");
 const matchOrder=cards.map((c,i)=>cards[(i+1)%cards.length]);
 let n=0;const sec=(hi,en,hg,body)=>revSection(++n,hi,en,hg,body);
 return`<p class="rev-badge">${T("छोटी कक्षा Activity Notes — देखो, बोलो, बनाओ","Early-class Activity Notes — look, say, make","Chhoti class Activity Notes — dekho, bolo, banao")}</p>
 ${sec("आज क्या सीखेंगे","What we will learn today","Aaj kya seekhenge",
  `<p class="note-about">${T(`आज हम सिर्फ़ एक बात सीखेंगे — ${esc(title)}। तस्वीर देखो और मेरे साथ बोलो।`,`Today we will learn just one thing — ${esc(title)}. Look at the pictures and say it with me.`,`Aaj hum sirf ek baat seekhenge — ${esc(title)}. Tasveer dekho aur mere saath bolo.`)}</p>
   <div class="early-cards">${cards.map(c=>`<div class="early-card">${c.pic?earlyPic(c.pic):`<span class="early-big">${esc(c.big)}</span>`}<strong>${esc(c.label)}</strong></div>`).join("")}</div>`)}
 ${sec("उंगली से tracing करो","Trace with your finger","Ungli se tracing karo",
  `<div class="early-trace" aria-label="${esc(trace)}">${esc(trace)}</div>
   <p>${T("पहले हवा में उंगली से बनाओ, फिर कॉपी में धीरे-धीरे लिखो या बनाओ।","First make it in the air with your finger, then slowly write or draw it in your copy.","Pehle hawa mein ungli se banao, phir copy mein dheere-dheere likho ya banao.")}</p>`)}
 ${sec("तस्वीर मिलाओ","Match the picture","Tasveer milao",
  `<div class="early-match">${cards.map((c,i)=>`<div class="early-match-row">${c.pic?earlyPic(c.pic):`<span class="early-big small">${esc(c.big)}</span>`}<span class="early-line" aria-hidden="true"></span><strong>${esc(matchOrder[i].label)}</strong></div>`).join("")}</div>
   <p>${T("बाईं तस्वीर को सही नाम से उंगली से मिलाओ।","Join each picture on the left to its correct name with your finger.","Baayein tasveer ko sahi naam se ungli se milao.")}</p>`)}
 ${sec("बोलकर practice करो","Say it aloud","Bolkar practice karo",
  `<ul class="check-list">${cards.map(c=>`<li><label><input type="checkbox"> ${T("मेरे साथ बोलो","Say with me","Mere saath bolo")}: <strong>${esc(c.label)}</strong></label></li>`).join("")}</ul>`)}
 ${sec("छोटी activity","Small activity","Chhoti activity",
  `<div class="example-card"><p>${esc(activity)}</p></div>`)}
 ${_example?sec("पहले देखो — हल किया हुआ उदाहरण","Watch first — solved example","Pehle dekho — hal kiya hua example",
  `<div class="example-card"><p>${esc(_example)}</p></div>`):""}
 ${_practice?sec("बोलकर जवाब दो — practice सवाल","Say the answer — practice questions","Bolkar jawab do — practice sawal",
  `<ul class="check-list">${_practice.map(q=>`<li><label><input type="checkbox"> ${esc(q)}</label></li>`).join("")}</ul>`):""}`;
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
 return`<p class="rev-badge">${L("Revision Notes — अपने शब्दों में","Revision Notes — in our own words","Revision Notes — apne shabdon mein")}</p>${learn}${overview}${concepts}${definitions}${formulaSec}${diagram}${exampleSec}${questions}${mcqSec}${mistakeSec}${quick}`;
}
function openChapter(i){notesChapter={subject:notesSubject,index:i};showPage("reader");
 const el=$("#page-reader");if(el&&!el.textContent.trim()){toast(L("अध्याय नहीं खुला, फिर दबाओ","Chapter did not open, tap again","Chapter nahi khula, phir dabao"));showPage("notes");return}
 window.scrollTo({top:0});const h=$("#page-reader h1");if(h){h.setAttribute("tabindex","-1");h.focus({preventScroll:true})}}
function renderReader(){
 if(!profile||!notesChapter){curPage="notes";renderNotes();return}
 const {subject,index}=notesChapter;
 /* Hindi subject khule to content Hindi mein hi aaye — app ka medium
    Hinglish/English ho tab bhi. Baaki subjects medium ke hisaab se. */
 const _savedLang=lang; if(subject==="Hindi")lang="hi";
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
  ${userPdfFor(profile.cls,subject,index)?userPdfHTML(subject,ch,index):early?earlyNotesHTML(subject,ch,index):(notes&&!notes.matched&&!pdf)?`<div class="empty"><span>!</span><h3>${L("Content coming soon","Content coming soon","Content coming soon")}</h3><p>${L("इस अध्याय के नोट्स अभी तैयार नहीं हैं। गलत या दूसरी class/board का content नहीं दिखाया जाएगा — नोट्स बनते ही यहाँ आ जाएँगे।","Notes for this chapter are not ready yet. Wrong or another class/board content will not be shown — the notes will appear here as soon as they are ready.","Is chapter ke notes abhi taiyaar nahi hain. Galat ya doosri class/board ka content nahi dikhaya jayega — notes bante hi yahan aa jayenge.")}</p></div>`:revisionNotesHTML(subject,ch,index,notes)}
  <p class="source-note">${(!early&&notes&&!notes.matched&&!pdf)?L("Chapter list official syllabus के order में है। नोट्स तैयार होते ही इसी chapter में आ जाएँगे।","The chapter list follows the official syllabus order. Notes will appear in this chapter as soon as they are ready.","Chapter list official syllabus ke order mein hai. Notes taiyaar hote hi isi chapter mein aa jayenge."):early?L("ये छोटी कक्षा की activity है — तस्वीर, बोलना और tracing। सर PDF डालेंगे तो अध्याय के साथ असली PDF भी मिलेगा।","This is an early-class activity — pictures, speaking and tracing. When sir uploads a PDF, it will appear with the chapter.","Ye chhoti class ki activity hai — tasveer, bolna aur tracing. Sir PDF dalenge to chapter ke saath asli PDF bhi milega."):L("ये revision notes अपने शब्दों में हैं, किताब या किसी website की copy नहीं। सर PDF डालेंगे तो अध्याय के साथ असली PDF भी मिलेगा।","These revision notes are in our own words, not a copy of the book or any website. When sir uploads a PDF, it will appear with the chapter.","Ye revision notes apne shabdon mein hain, book ya kisi website ki copy nahi. Sir PDF dalenge to chapter ke saath asli PDF bhi milega.")}</p>
 </article>
 <div class="btn-row" style="margin-top:12px">
  ${index>0?`<button class="btn outline grow" onclick="openChapter(${index-1})">← ${L(`पिछला अध्याय ${index}`,`Previous Chapter ${index}`,`Pichla Chapter ${index}`)}</button>`:""}
  ${index<chapters.length-1?`<button class="btn outline grow" onclick="openChapter(${index+1})">${L(`अगला अध्याय ${index+2}`,`Next Chapter ${index+2}`,`Agla Chapter ${index+2}`)} →</button>`:""}
 </div>
 <div class="btn-row reader-download-bottom">

 </div>`;
 lang=_savedLang;
}
function downloadNotesPDF(){toast(L("PDF के लिए Save/Print चुनो","Choose Save/Print for the PDF","PDF ke liye Save/Print chuno"));setTimeout(()=>window.print(),350)}

function renderTests(){
 if(!profile){curPage="login";renderLogin();return}
 const tests=myTests();
 $("#page-tests").innerHTML=pageHead(L("टेस्ट","Test","Test"),
  L("सिर्फ सर के लगाए टेस्ट यहाँ दिखेंगे।","Only tests set by sir will appear here.","Sirf sir ke lagaye test yahan dikhenge."))+
 (tests.length?`<div class="stack">${tests.map(t=>{
   const done=userAttempts().some(a=>String(a.testId)===String(t.id));
   const qn=Array.isArray(t.questions)?t.questions.length:0;
   return`<article class="test-card2 reveal"><span class="badge ${done?"amber":t.status==="available"?"green":"amber"}">${done?L("Submit हो गया","Submitted","Submit ho gaya"):t.status==="available"?L("शुरू कर सकते हो","You can start","Shuru kar sakte ho"):L("आने वाला है","Coming soon","Aane wala hai")}</span>
   <h3>${esc(t.title)}</h3><p class="muted">${testScopeLabel(t)}<br>${qn} ${L("सवाल","questions","sawal")} · ${t.duration_minutes||30} min${t.scheduled_at?" · "+fmtDate(t.scheduled_at):""}</p>
   ${t.syllabus?`<p>${esc(t.syllabus)}</p>`:""}
   ${done?`<button class="btn outline wide" disabled>${L("Submit हो गया — दोबारा नहीं दे सकते","Submitted — you cannot take it again","Submit ho gaya — dobara nahi de sakte")}</button>`:t.status==="available"&&qn?`<button class="btn primary wide" onclick="startExam('${t.id}')">${L("टेस्ट शुरू करो","Start test","Test shuru karo")}</button>`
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
 if(userAttempts().some(a=>String(a.testId)===String(t.id))){toast(L("ये टेस्ट submit हो चुका है, दोबारा नहीं दे सकते","This test is already submitted, you cannot take it again","Ye test submit ho chuka hai, dobara nahi de sakte"));return}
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
 if(userAttempts().some(a=>String(a.testId)===String(exam.test.id))){store.set("examDraft",null);stopExam();curPage="results";render();return}
 const qs=exam.questions;
 const score=qs.reduce((s,q,i)=>s+(exam.answers[i]===q.answer?1:0),0);
 attempts.unshift({testId:exam.test.id,title:exam.test.title,subject:exam.test.subject,
  name:profile.name,cls:profile.cls,board:profile.board,score,total:qs.length,
  answers:exam.answers.slice(),date:new Date().toISOString()});
 store.set("attempts",attempts);store.set("examDraft",null);stopExam();curPage="results";render();
 /* Result backend mein bhi bhejo taaki admin dekh aur remove kar sake */
 (async()=>{try{const B=window.MTI_BACKEND;if(!B||!B.enabled||!B.submitResult)return;
  const row=await B.submitResult(attempts[0]);
  if(row&&row.id){attempts[0].backendId=row.id;store.set("attempts",attempts)}
 }catch(e){}})();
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
function openHelpChat(){
 if(window.MTI_HELP&&window.MTI_HELP.open){window.MTI_HELP.open();return}
 toast(L("मदद चैट अभी नहीं खुली — ऐप दोबारा खोलो।","Help Chat could not open — reopen the app.","Help Chat abhi nahi khuli — app dobara kholo."));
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
  ${locked?`<p class="source-note">${L("क्लास, board और school admin के पास lock हैं — बच्चा नहीं बदल सकता। बदलाव सिर्फ़ सर admin panel से करेंगे।","Class, board and school are locked with the admin — the student cannot change them. Only sir can change them from the admin panel.","Class, board aur school admin ke paas lock hain — bachha nahi badal sakta. Badlav sirf sir admin panel se karenge.")}</p>`:""}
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
  ${notifSettingsHTML()}
  <p class="settings-label settings-label-gap">${L("मदद चाहिए?","Need help?","Need help?")}</p>
  <button type="button" class="btn outline wide help-chat-btn" onclick="openHelpChat()">
   <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
   ${L("मदद चैट — सवाल पूछो","Help Chat — ask a question","Help Chat — sawal poochho")}
  </button>
  <div class="sir-contact">
   <span class="sir-contact-avatar" aria-hidden="true">M</span>
   <div><strong>Mohit Massey</strong><small>${L("सर से संपर्क करें","Contact Sir","Sir se contact karo")} · 96349 03083</small></div>
  </div>
  <div class="contact-actions">
   <a class="btn primary" href="tel:+919634903083">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
    ${L("कॉल करो","Call","Call karo")}
   </a>
   <a class="btn whatsapp" href="https://wa.me/919634903083?text=${encodeURIComponent(L("नमस्ते सर, मैं मोहित टीचिंग इंस्टीट्यूट ऐप से लिख रहा हूँ।","Namaste Sir, I am writing from the Mohit Teaching Institute app.","Namaste Sir, main Mohit Teaching Institute app se likh raha hun."))}" target="_blank" rel="noopener">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>
    WhatsApp
   </a>
  </div>
 </article>
 <div class="stack" style="margin-top:14px">
  <button class="btn outline wide" id="installBtn2" onclick="installApp()">${L("App install करो","Install the app","App install karo")}</button>
  <button class="btn outline wide" style="margin-bottom:10px" onclick="setMyPassword()">${L("Password banao / badlo","Create / change password","Password banao / badlo")}</button>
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
function adminGo(tab){adminTab=tab;if(tab==="fees"||tab==="admissions"){loadAdmissions();loadFees()}if(tab==="results")loadAdminResults();renderAdmin();observeReveals()}
async function loadAdminResults(){
 const B=window.MTI_BACKEND;
 if(!B||!B.enabled||!B.adminResults)return;
 try{adminResults=await B.adminResults()||[]}catch(e){}
 if(curPage==="admin"&&adminTab==="results")renderAdmin();
}
function adminResultsView(){
 const local=attempts.filter(x=>!x.backendId);
 const card=(r,isLocal)=>{const pct=r.total?Math.round(r.score/r.total*100):0;return`<article class="admin-card">
  <span class="badge ${pct>=40?"green":"coral"}">${r.score}/${r.total} · ${pct}%</span>
  <h3>${esc(r.student_name||r.name||"")}</h3>
  <p class="muted">${esc(classLabel(r.class_name||r.cls||""))} · ${esc(r.board||"")} · ${fmtDate(r.created_at||r.date)}</p>
  <p>${esc(r.title||"")}${r.subject?" · "+esc(subName(r.subject)):""}</p>
  <button class="btn danger wide" style="margin-top:10px" onclick="removeResult('${isLocal?"local":"backend"}','${esc(String(r.id||r.testId))}')">${L("ये result हटाओ (Remove)","Remove this result","Ye result hatao (Remove)")}</button>
 </article>`};
 return adminHead(L("छात्रों के रिज़ल्ट","Student results","Students ke result"),
  L("किसी का result हटाओगे तो उसके app से भी हट जाएगा और वह test दोबारा दे सकेगा।","Removing a result also removes it from the student's app, and they can take the test again.","Kisi ka result hataoge to uske app se bhi hat jayega aur woh test dobara de sakega."))+
 (adminResults.length?`<div class="grid2">${adminResults.map(r=>card(r,false)).join("")}</div>`
  :`<div class="empty"><strong>${L("अभी कोई result नहीं है","No results yet","Abhi koi result nahi hai")}</strong><p>${L("बच्चा test submit करेगा तो result यहाँ आएगा। अगर result न आए तो पहले supabase-results-remove.sql चलाओ।","When a student submits a test, the result will appear here. If results do not appear, first run supabase-results-remove.sql.","Bachha test submit karega to result yahan aayega. Agar result na aaye to pehle supabase-results-remove.sql chalao.")}</p></div>`)+
 (local.length?`<h2 style="margin-top:18px">${L("इस phone के पुराने result","Old results on this phone","Is phone ke purane result")}</h2><div class="grid2">${local.map(r=>card(r,true)).join("")}</div>`:"");
}
async function removeResult(kind,id){
 const r=kind==="backend"?adminResults.find(x=>String(x.id)===String(id)):attempts.find(x=>String(x.testId)===String(id));
 const name=r?(r.student_name||r.name||""):"";
 if(!confirm(L(`क्या ${name} का ये result हटा दें? उसके app से भी हट जाएगा और वह test दोबारा दे सकेगा।`,`Remove this result of ${name}? It will also be removed from their app and they can take the test again.`,`Kya ${name} ka ye result hata dein? Uske app se bhi hat jayega aur woh test dobara de sakega.`)))return;
 try{
  if(kind==="backend"){await window.MTI_BACKEND.adminDeleteResult(id);adminResults=adminResults.filter(x=>String(x.id)!==String(id))}
  attempts=attempts.filter(x=>kind==="backend"?String(x.backendId)!==String(id):String(x.testId)!==String(id));
  store.set("attempts",attempts);
  toast(L("Result हटा दिया","Result removed","Result hata diya"));
  renderAdmin();
 }catch(e){toast(L("Result नहीं हटा — पहले supabase-results-remove.sql चलाओ। ","Result was not removed — first run supabase-results-remove.sql. ","Result nahi hata — pehle supabase-results-remove.sql chalao. ")+(e.message||""))}
}
function classOptions(sel){return CLASSES.map(c=>`<option ${sel===c?"selected":""}>${c}</option>`).join("")}
function boardOptions(sel){return BOARDS.map(b=>`<option ${sel===b?"selected":""}>${b}</option>`).join("")}
const ALL_SUBJECTS=["Hindi","English","Maths","Science","Social Science","Sanskrit","EVS","Computer","GK","Drawing","Rhymes"];
function subjectOptions(){return ALL_SUBJECTS.map(x=>`<option value="${x}">${subName(x)}</option>`).join("")}
function statusLabel(st){return st==="pending"?L("लंबित","Pending","Pending"):st==="approved"?L("स्वीकृत","Approved","Approved"):st==="rejected"?L("अस्वीकृत","Rejected","Rejected"):st==="available"?L("लाइव","Live","Live"):st==="upcoming"?L("आने वाला","Upcoming","Upcoming"):st==="draft"?L("ड्राफ्ट","Draft","Draft"):st==="removed"?L("हटाया गया","Removed","Hataya gaya"):st}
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
    sessionStorage.setItem("mti-admin","1");adminTab="overview";renderAdmin();refreshBackend();loadAdmissions();loadFees();
   }catch(ex){err.textContent=ex.message||L("लॉगिन नहीं हुआ। ईमेल/पासवर्ड जाँचो।","Login failed. Check the email/password.","Login nahi hua. Email/password check karo.")}});
  return;
 }
 const tabs=[["overview",L("डैशबोर्ड","Dashboard","Dashboard")],["admissions",L("एडमिशन","Admission","Admission")+(admissionRequests.filter(r=>r.status==="pending").length?" ("+admissionRequests.filter(r=>r.status==="pending").length+")":"")],["fees",L("फ़ीस","Fees","Fees")],["announce",L("सूचना / छुट्टी","Updates / Holidays","Suchna / Chutti")],["tests",L("टेस्ट बनाओ","Create Test","Test banao")],["results",L("रिज़ल्ट","Results","Result")],["syllabus",L("पाठ्यक्रम","Syllabus","Syllabus")]];
 page.innerHTML=`<div class="admin-shell">
  <aside class="admin-side"><div class="admin-id"><img src="logo-mark.png" alt="" width="44" height="44"><div><strong>${L("मोहित सर","Mohit Sir","Mohit Sir")}</strong><small>${L("एडमिन पैनल","Admin Panel","Admin Panel")}</small></div><span class="admin-live">LIVE</span></div>
  <nav class="admin-nav">${tabs.map(([id,label])=>`<button class="${adminTab===id?"on":""}" onclick="adminGo('${id}')">${label}</button>`).join("")}</nav>
  <div class="admin-side-foot"><button onclick="showPage(studentHomePage())">${L("छात्र ऐप देखो","View student app","Student app dekho")}</button>
  <button onclick="adminLogout()">${L("लॉगआउट","Logout","Logout")}</button></div></aside>
  <div class="admin-main">${({overview:adminOverview,admissions:adminAdmissionsView,fees:adminFeesView,announce:adminAnnounce,tests:adminTestsView,results:adminResultsView,syllabus:adminSyllabusView}[adminTab]||adminOverview)()}</div>
 </div>`;
 bindAdminForms();
}

function adminSylClassPopup(){
 openModal(`<h3>${L("क्लास चुनो","Choose class","Class chuno")}</h3>
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px">
 ${CLASSES.map(c=>`<button class="btn ${adminSylCls===c?"primary":"outline"}" onclick="adminSylCls='${c}';adminSylSubject='';closeModal();renderAdmin()">${esc(classLabel(c))}</button>`).join("")}
 </div>
 <button class="btn outline wide" style="margin-top:14px" onclick="closeModal()">${L("बंद करो","Close","Band karo")}</button>`);
}
function adminSyllabusView(){
 const subs=subjectsOf(adminSylCls,adminSylBoard);
 if(!adminSylSubject||!subs.includes(adminSylSubject))adminSylSubject=subs[0]||"";
 const chapters=adminSylSubject?chaptersFor(adminSylCls,adminSylSubject,adminSylBoard):[];
 const book=adminSylSubject?bookFor(adminSylCls,adminSylSubject,adminSylBoard):"";
 const total=subs.reduce((n,s)=>n+chaptersFor(adminSylCls,s,adminSylBoard).length,0);
 return adminHead(L("पाठ्यक्रम","Syllabus","Syllabus"),
  L("क्लास चुनो, उस क्लास का syllabus सीधा यहाँ दिखेगा।","Select a class to see its syllabus directly here.","Class chuno, us class ka syllabus seedha yahan dikhega."))+`
 <button class="btn primary wide" onclick="adminSylClassPopup()">${esc(classLabel(adminSylCls))} — ${L("क्लास बदलो","Change class","Class badlo")}</button>
 <div class="chips scroll" style="margin-top:10px">${BOARDS.map(b=>`<button class="${adminSylBoard===b?"on":""}" onclick="adminSylBoard='${b}';adminSylSubject='';renderAdmin()">${esc(b)}</button>`).join("")}
 ${subs.map(s=>`<button class="${adminSylSubject===s?"on":""}" onclick="adminSylSubject='${s}';renderAdmin()">${esc(subName(s,adminSylBoard))}</button>`).join("")}</div>
 <div class="book-index" style="margin-top:14px">
  <div class="book-cover"><img src="logo-mark.png" alt="" width="54" height="54"><div>
  <strong>${esc(adminSylBoard)} ${L("पाठ्यक्रम","Syllabus","Syllabus")} ${esc(SYL.session||"2026-27")}</strong>
  <small>${esc(classLabel(adminSylCls))} · ${subs.length} ${L("विषय","subjects","subjects")} · ${total} ${L("अध्याय","chapters","chapters")}</small></div></div>
  <h3 class="syllabus-head">${esc(subName(adminSylSubject,adminSylBoard))}${book?" · "+esc(book):""}</h3>
  ${chapters.length?chapters.map((ch,i)=>`
   <div class="chapter-row"><span class="num">${i+1}</span>
    <div class="chapter-main"><span class="chapter-label">${chapterLabel(i+1)}</span><strong>${esc(chapterTitle(ch))}</strong></div>
   </div>`).join(""):`<div class="empty"><strong>${L("इस विषय का पाठ्यक्रम अभी नहीं है","No syllabus for this subject yet","Is subject ka syllabus abhi nahi hai")}</strong></div>`}
 </div>`;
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
  ${r.status==="removed"
   ?`<button class="btn primary wide" style="margin-top:10px" onclick="decideAdmission('${r.id}','approved')">${L("वापस approve करो — app फिर खुलेगा","Approve again — the app will reopen","Wapas approve karo — app phir khulega")}</button>`
   :`<button class="btn danger wide" style="margin-top:10px" onclick="removeStudent('${r.id}')">${L("इस student को हटाओ (Remove)","Remove this student","Is student ko hatao (Remove)")}</button>`}
  <button class="btn danger wide" style="margin-top:8px" onclick="deleteStudent('${r.id}')">${L("इसका सारा data delete करो","Delete all data of this student","Iska saara data delete karo")}</button>
 </article>`;
 return adminHead(L("एडमिशन अनुरोध","Admission requests","Admission requests"),L("बच्चा form भरता है, तुम स्वीकार करोगे तब उसका ऐप खुलेगा।","The student fills the form; the app opens after you approve it.","Bachha form bharta hai, tum approve karoge tab uska app khulega."))+`
 <div class="kpi-row"><div class="kpi"><strong>${pend.length}</strong><small>${statusLabel("pending")}</small></div>
 <div class="kpi"><strong>${admissionRequests.filter(r=>r.status==="approved").length}</strong><small>${statusLabel("approved")}</small></div>
 <div class="kpi"><strong>${admissionRequests.filter(r=>r.status==="rejected").length}</strong><small>${statusLabel("rejected")}</small></div>
 <div class="kpi"><strong>${admissionRequests.filter(r=>r.status==="removed").length}</strong><small>${statusLabel("removed")}</small></div></div>
 <button class="btn outline wide" onclick="loadAdmissions();loadFees()" style="margin-bottom:14px">${L("सूची ताज़ा करो","Refresh list","List refresh karo")}</button>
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

async function loadFees(){
 const B=window.MTI_BACKEND;
 if(!B||!B.enabled||!B.adminFees)return;
 try{feeRecords=await B.adminFees()||[]}catch(e){}
 if(curPage==="admin"&&(adminTab==="fees"||adminTab==="overview"))renderAdmin();
}
function adminFeesView(){
 const students=admissionRequests.filter(r=>r.status==="approved");
 const totalBaki=students.reduce((sum,r)=>sum+feeRemaining(feeOf(r.id)),0);
 const bakiCount=students.filter(r=>feeRemaining(feeOf(r.id))>0).length;
 const overdueCount=students.filter(r=>feeDueState(feeOf(r.id))==="overdue").length;
 const noFeeCount=students.filter(r=>!feeOf(r.id)).length;
 const card=r=>{
  const f=feeOf(r.id);
  return`<article class="admin-card">
   <div class="admin-card-head"><h3>${esc(r.student_name)}</h3>${f?feeBadge(f):`<span class="badge grey">${L("फ़ीस नहीं डाली","No fees added","Fees nahi dali")}</span>`}</div>
   <p class="muted">${esc(classLabel(r.class_name))} · ${esc(r.board)}${r.mobile?" · "+esc(r.mobile):""}</p>
   ${f?`<p><strong>${L("बची है","Remaining","Bachi hai")}: ${fmtMoney(feeRemaining(f))}</strong>${f.due_date?` · ${L("आख़िरी तारीख़","Due date","Aakhri date")}: ${fmtDate(f.due_date)}`:""}</p>`:""}
   <div class="form" style="margin-top:10px">
    <div class="grid2">
     <label>${L("कुल फ़ीस (₹)","Total fees (₹)","Kul fees (₹)")}<input id="feeTotal-${r.id}" type="number" min="0" step="any" inputmode="decimal" placeholder="1000" value="${f?esc(f.total_amount):""}" oninput="feePreview('${r.id}')"></label>
     <label>${L("दे दी (₹)","Paid (₹)","De di (₹)")}<input id="feePaid-${r.id}" type="number" min="0" step="any" inputmode="decimal" placeholder="0" value="${f?esc(f.paid_amount):""}" oninput="feePreview('${r.id}')"></label>
    </div>
    <div class="grid2">
     <label>${L("आख़िरी तारीख़ (कब तक देनी है)","Due date (pay by)","Aakhri date (kab tak deni hai)")}<input id="feeDue-${r.id}" type="date" value="${f&&f.due_date?esc(String(f.due_date).slice(0,10)):""}"></label>
     <label>${L("नोट (चाहो तो)","Note (optional)","Note (chaho to)")}<input id="feeNote-${r.id}" maxlength="200" placeholder="${L("जैसे: हर महीने की 10 तारीख़","For example: 10th of every month","Jaise: har mahine ki 10 date")}" value="${f?esc(f.note||""):""}"></label>
    </div>
    <p class="fee-preview" id="feePrev-${r.id}">${f?L(`बची फ़ीस: ${fmtMoney(feeRemaining(f))}`,`Remaining fees: ${fmtMoney(feeRemaining(f))}`,`Bachi fees: ${fmtMoney(feeRemaining(f))}`):""}</p>
    <button class="btn primary wide" onclick="saveFee('${r.id}')">${L("फ़ीस save करो — student को दिखेगी","Save fees — the student will see it","Fees save karo — student ko dikhegi")}</button>
    <button class="btn outline wide" style="margin-top:10px" onclick="sendFeeReminders('${r.id}')">${L("इसको fees reminder भेजो","Send fees reminder to this student","Isko fees reminder bhejo")}</button>
    <button class="btn danger wide" style="margin-top:10px" onclick="removeStudent('${r.id}')">${L("इस student को हटाओ (Remove)","Remove this student","Is student ko hatao (Remove)")}</button>
   </div>
  </article>`;
 };
 return adminHead(L("फ़ीस","Fees","Fees"),L("हर student की कुल फ़ीस, दे दी और आख़िरी तारीख़ लिखो — बची फ़ीस अपने आप निकलेगी और student के dashboard पर दिखेगी।","Write each student's total fees, paid amount and due date — the remaining amount is calculated automatically and shown on the student's dashboard.","Har student ki kul fees, de di aur aakhri date likho — bachi fees apne aap niklegi aur student ke dashboard par dikhegi."))+`
 <div class="kpi-row">
  <div class="kpi"><strong>${fmtMoney(totalBaki)}</strong><small>${L("कुल बची फ़ीस","Total remaining","Kul bachi fees")}</small></div>
  <div class="kpi"><strong>${bakiCount}</strong><small>${L("student की फ़ीस बाकी","students with fees due","student ki fees baki")}</small></div>
  <div class="kpi"><strong>${overdueCount}</strong><small>${L("तारीख़ निकल गई","due date passed","date nikal gayi")}</small></div>
  <div class="kpi"><strong>${noFeeCount}</strong><small>${L("फ़ीस नहीं डाली","fees not added","fees nahi dali")}</small></div>
 </div>
 <button class="btn primary wide" onclick="sendFeeReminders()" style="margin-bottom:10px">${L("सबको fees reminder भेजो (जिनकी बाकी है)","Send fees reminder to all (with dues)","Sabko fees reminder bhejo (jinki baki hai)")}</button>
 <button class="btn outline wide" onclick="loadAdmissions();loadFees()" style="margin-bottom:14px">${L("सूची ताज़ा करो","Refresh list","List refresh karo")}</button>
 ${students.length?`<div class="stack">${students.map(card).join("")}</div>`
  :`<div class="empty"><strong>${L("अभी कोई approved student नहीं है","No approved student yet","Abhi koi approved student nahi hai")}</strong><p>${L("Admission approve करोगे तो student यहाँ आएगा और उसकी फ़ीस डाल पाओगे।","Approve an admission and the student will appear here for fees.","Admission approve karoge to student yahan aayega aur uski fees daal paoge.")}</p></div>`}`;
}
function feePreview(id){
 const total=parseFloat(document.getElementById("feeTotal-"+id).value)||0;
 const paid=parseFloat(document.getElementById("feePaid-"+id).value)||0;
 const el=document.getElementById("feePrev-"+id);
 if(el)el.textContent=L(`बची फ़ीस: ${fmtMoney(Math.max(0,total-paid))}`,`Remaining fees: ${fmtMoney(Math.max(0,total-paid))}`,`Bachi fees: ${fmtMoney(Math.max(0,total-paid))}`);
}
async function saveFee(id){
 const total=parseFloat(document.getElementById("feeTotal-"+id).value);
 const paid=parseFloat(document.getElementById("feePaid-"+id).value)||0;
 if(isNaN(total)||total<0){toast(L("कुल फ़ीस सही लिखो","Write the correct total fees","Kul fees sahi likho"));return}
 if(paid<0){toast(L("दे दी रकम सही लिखो","Write the correct paid amount","De di rakam sahi likho"));return}
 if(paid>total){toast(L("दे दी रकम कुल फ़ीस से ज़्यादा है — जाँच लो","Paid amount is more than total fees — please check","De di rakam kul fees se zyada hai — check kar lo"));return}
 try{
  await window.MTI_BACKEND.adminSaveFee(id,{
   total_amount:total,paid_amount:paid,
   due_date:document.getElementById("feeDue-"+id).value||null,
   note:document.getElementById("feeNote-"+id).value.trim()||null});
  toast(L("फ़ीस save हो गई — student के dashboard पर दिखेगी","Fees saved — it will show on the student's dashboard","Fees save ho gayi — student ke dashboard par dikhegi"));
  await loadFees();
 }catch(e){toast(L("फ़ीस save नहीं हुई — पहले supabase-fees-remove.sql चलाओ। ","Fees were not saved — first run supabase-fees-remove.sql. ","Fees save nahi hui — pehle supabase-fees-remove.sql chalao. ")+(e.message||""))}
}
async function sendFeeReminders(onlyId){
 const students=admissionRequests.filter(r=>r.status==="approved"&&(!onlyId||r.id===onlyId)&&feeRemaining(feeOf(r.id))>0);
 if(!students.length){toast(L("किसी की फ़ीस बाकी नहीं है — reminder भेजने की ज़रूरत नहीं","No one has fees due — no reminder needed","Kisi ki fees baki nahi hai — reminder bhejne ki zaroorat nahi"));return}
 if(!confirm(L(`${students.length} student को fees reminder भेज दें?`,`Send a fees reminder to ${students.length} student(s)?`,`${students.length} student ko fees reminder bhej dein?`)))return;
 const rows=students.map(r=>{const f=feeOf(r.id);return{admission_id:r.id,
  message:r.board==="UP Board"?`फ़ीस reminder: बची फ़ीस ${fmtMoney(feeRemaining(f))}${f&&f.due_date?" · आख़िरी तारीख़ "+fmtDate(f.due_date):""}। कृपया फ़ीस जमा कर दें। — Mohit Teaching Institute`:`Fees reminder: remaining fees ${fmtMoney(feeRemaining(f))}${f&&f.due_date?" · due date "+fmtDate(f.due_date):""}. Please deposit the fees. — Mohit Teaching Institute`}});
 try{
  await window.MTI_BACKEND.adminSendFeeReminders(rows);
  /* Band app par bhi notification — push setup ho to jayega */
  try{
   const pr=await window.MTI_BACKEND.adminSendPush(students.map(r=>r.id),
    L("फ़ीस reminder","Fees reminder","Fees reminder"),
    rows[0].message);
   setTimeout(()=>toast(pr&&pr.error
    ? L("Band app notification nahi gaya: ","Closed-app notification failed: ","Band app notification nahi gaya: ")+pr.error
    : L("Band app notification gaya: ","Closed-app notification sent: ","Band app notification gaya: ")+((pr&&pr.sent)||0)),900);
  }catch(e){
   setTimeout(()=>toast(L("Band app notification nahi gaya: ","Closed-app notification failed: ","Band app notification nahi gaya: ")+(e.message||e)),900);
  }
  toast(L(`${students.length} student को fees reminder भेज दिया`,`Fees reminder sent to ${students.length} student(s)`,`${students.length} student ko fees reminder bhej diya`));
 }catch(e){toast(L("Reminder नहीं गया — पहले supabase-fees-reminder.sql चलाओ। ","Reminder was not sent — first run supabase-fees-reminder.sql. ","Reminder nahi gaya — pehle supabase-fees-reminder.sql chalao. ")+(e.message||""))}
}
async function removeStudent(id){
 const r=admissionRequests.find(x=>x.id===id);
 const name=r?r.student_name:"";
 if(!confirm(L(`क्या ${name} को हटा दें? उसका app तुरंत बंद हो जाएगा। ग़लती हो तो बाद में वापस approve कर सकते हो।`,`Remove ${name}? Their app will close immediately. If it is a mistake, you can approve them again later.`,`Kya ${name} ko hata dein? Uska app turant band ho jayega. Galti ho to baad mein wapas approve kar sakte ho.`)))return;
 try{
  await window.MTI_BACKEND.adminRemoveStudent(id);
  toast(L(`${name} हटा दिया — उसका app बंद हो जाएगा`,`${name} removed — their app will close`,`${name} hata diya — uska app band ho jayega`));
  await loadAdmissions();await loadFees();
 }catch(e){toast(L("हटाया नहीं गया — पहले supabase-fees-remove.sql चलाओ। ","Could not remove — first run supabase-fees-remove.sql. ","Hataya nahi gaya — pehle supabase-fees-remove.sql chalao. ")+(e.message||""))}
}

async function deleteStudent(id){
 const r=admissionRequests.find(x=>x.id===id);const name=r?r.student_name:"";
 if(!confirm(L(`क्या ${name} का सारा data delete कर दें? Admission, fees, सब हट जाएगा और वापस नहीं आएगा।`,`Delete all data of ${name}? Admission, fees, everything will be removed and cannot come back.`,`Kya ${name} ka saara data delete kar dein? Admission, fees, sab hat jayega aur wapas nahi aayega.`)))return;
 try{
  await window.MTI_BACKEND.adminDeleteStudent(id);
  admissionRequests=admissionRequests.filter(x=>x.id!==id);
  toast(L("Data delete हो गया","Data deleted","Data delete ho gaya"));
  await loadAdmissions();await loadFees();renderAdmin();
 }catch(e){toast(L("Delete नहीं हुआ — SQL चलाना होगा","Delete failed — the SQL must be run","Delete nahi hua — SQL chalana hoga"))}
}

function adminOverview(){
 return adminHead(L("एडमिन डैशबोर्ड","Admin Dashboard","Admin Dashboard"),L("सूचना, नोट्स PDF और टेस्ट — सब यहीं से छात्र तक जाएगा।","Updates, notes PDFs and tests — everything reaches students from here.","Suchna, notes PDF aur test — sab yahin se student tak jayega."))+`
 <div class="kpi-row">
  <div class="kpi"><strong>${admissionRequests.filter(r=>r.status==="pending").length}</strong><small>${L("एडमिशन लंबित","Pending admissions","Admission pending")}</small></div>
  <div class="kpi"><strong>${announcements.length}</strong><small>${L("सूचना","Updates","Suchna")}</small></div>
  <div class="kpi"><strong>${adminTests.length}</strong><small>${L("टेस्ट","Tests","Test")}</small></div>
  <div class="kpi"><strong>${adminTests.filter(t=>t.status==="available").length}</strong><small>${L("लाइव टेस्ट","Live tests","Live test")}</small></div>
  <div class="kpi"><strong>${fmtMoney(admissionRequests.filter(r=>r.status==="approved").reduce((sum,r)=>sum+feeRemaining(feeOf(r.id)),0))}</strong><small>${L("कुल बची फ़ीस","Total fees remaining","Kul bachi fees")}</small></div>
  <div class="kpi"><strong>${adminResults.length}</strong><small>${L("टेस्ट result","Test results","Test result")}</small></div>
  <div class="kpi"><strong>${admissionRequests.filter(r=>r.status==="approved").length}</strong><small>${L("कुल student","Total students","Kul student")}</small></div>
 </div>
 <div class="grid2">
  <article class="admin-card"><h3>${L("एडमिशन अनुरोध","Admission requests","Admission requests")}</h3><p class="muted">${L("नए बच्चों को स्वीकार/अस्वीकार करो।","Approve or reject new students.","Naye bachhe approve/reject karo.")}</p><button class="btn primary" onclick="adminGo('admissions')">${L("एडमिशन देखो","View admissions","Admission dekho")}</button></article>
  <article class="admin-card"><h3>${L("फ़ीस देखो / लिखो","View / add fees","Fees dekho / likho")}</h3><p class="muted">${L("किसकी कितनी फ़ीस बची है और आख़िरी तारीख़ कब है।","Whose fees remain and what the due date is.","Kiski kitni fees bachi hai aur aakhri date kab hai.")}</p><button class="btn primary" onclick="adminGo('fees')">${L("फ़ीस खोलो","Open fees","Fees kholo")}</button></article>
  <article class="admin-card"><h3>${L("छुट्टी / सूचना भेजो","Send holiday / update","Chutti / suchna bhejo")}</h3><p class="muted">${L("छात्र के डैशबोर्ड पर दिखेगी।","It will appear on the student dashboard.","Student ke dashboard par dikhegi.")}</p><button class="btn primary" onclick="adminGo('announce')">${L("सूचना लिखो","Write update","Suchna likho")}</button></article>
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
  <div class="grid2"><label>${L("क्लास","Class","Class")}<select id="testClass"><option value="All Classes">${L("सब क्लास","All classes","Sab class")}</option>${classOptions("Class 10")}</select></label>
  <label>Board<select id="testBoard"><option value="Both Boards">${L("दोनों बोर्ड","Both boards","Dono board")}</option>${boardOptions()}</select></label></div>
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
window.addEventListener("appinstalled",()=>{window.__mtiInstalledNow=true;askNotifPermission();try{localStorage.removeItem("mti2-appInstalled")}catch(e){}deferredPrompt=null;syncInstallButtons()});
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
  if(r.outcome==="accepted"){window.__mtiInstalledNow=true;askNotifPermission()}deferredPrompt=null;syncInstallButtons();return}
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
/* Badi notes files (PG-Class 10 content) app khulne ke BAAD background
   mein load hoti hain taaki loading screen par app atke nahi.
   Load hote hi Notes page khula ho to dobara render. */
(function loadNotesContent(){
 let done=0;
 ["notes-early.js","notes-content.js"].forEach(src=>{
  const s=document.createElement("script");s.src=src;
  s.onload=s.onerror=()=>{if(++done===2&&["notes","chapter"].includes(curPage))render()};
  document.body.appendChild(s);
 });
})();
setTimeout(()=>{askNotifPermission();ensurePushSubscription()},600);
refreshBackend();
refreshAdmission(true);
/* Live sync: har 15 second (screen dikh rahi ho tab), app par wapas
   aane par aur internet wapas aane par admin ka badlav turant milega. */
setInterval(()=>{if(!document.hidden)refreshAdmission()},15000);
/* Notification check: app khula/background tab mein har minute naya
   suchna/test/notes/fees dekho; app par wapas aate hi bhi check karo. */
setInterval(()=>{if(!document.hidden){refreshBackend(true);refreshMyFee()}},15000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden){refreshAdmission(true);refreshBackend(true);refreshMyFee()}});
window.addEventListener("focus",()=>{refreshAdmission();refreshBackend(true)});
window.addEventListener("pageshow",()=>{refreshAdmission(true);refreshBackend(true)});
window.addEventListener("online",()=>{refreshAdmission(true);refreshBackend(true);refreshMyFee()});
setTimeout(()=>{const s=$("#splash");if(s)s.classList.add("hide")},700);
if("serviceWorker" in navigator){
 navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).catch(()=>{});
 navigator.serviceWorker.addEventListener("message",e=>{
  if(e.data&&e.data.type==="mti-open-page"&&profile)showPage(e.data.page||"dashboard");
 });
}
