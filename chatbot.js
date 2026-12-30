"use strict";
/* Mohit Teaching Institute — help chatbot.
   Sirf app/institute ki jaankari deta hai jo app mein hai.
   Sir ka contact user ne diya hai: Mohit Massey, 96349 03083.
   Help sirf Profile Settings se khulti hai — floating button nahi hai. */
(function(){
const get=(k,d)=>{try{const v=localStorage.getItem("mti2-"+k);return v?JSON.parse(v):d}catch(e){return d}};
const lang=()=>{const l=get("lang","hg");return["hi","en","hg"].includes(l)?l:"hg"};
const T={
 hi:{title:"मदद चैट",sub:"ऐप और इंस्टीट्यूट की जानकारी",ph:"अपना सवाल लिखो…",send:"भेजो",
  hello:n=>`नमस्ते${n?", "+n:""}! मैं मोहित टीचिंग इंस्टीट्यूट ऐप की मदद चैट हूँ। एडमिशन, नोट्स, सिलेबस, टेस्ट या सर के बारे में कुछ भी पूछो।`,
  chips:["एडमिशन कैसे होगा?","नोट्स कहाँ मिलेंगे?","टेस्ट कैसे दूँ?","सर के बारे में बताओ","ऐप इंस्टॉल कैसे करूँ?","सर से संपर्क कैसे करूँ?"]},
 en:{title:"Help Chat",sub:"App and institute information",ph:"Type your question…",send:"Send",
  hello:n=>`Hello${n?", "+n:""}! I am the Mohit Teaching Institute app help chat. Ask me about admission, notes, syllabus, tests or Sir.`,
  chips:["How does admission work?","Where are the notes?","How do I take a test?","Tell me about Sir","How do I install the app?","How do I contact Sir?"]},
 hg:{title:"Help Chat",sub:"App aur institute ki jaankari",ph:"Apna sawal likho…",send:"Bhejo",
  hello:n=>`Namaste${n?", "+n:""}! Main Mohit Teaching Institute app ki help chat hun. Admission, notes, syllabus, test ya Sir ke baare mein kuch bhi poochho.`,
  chips:["Admission kaise hoga?","Notes kahan milenge?","Test kaise dun?","Sir ke baare mein batao","App install kaise karun?","Sir se contact kaise karun?"]}
};
function profile(){return get("profile",null)}
function admission(){return get("admission",null)}
const has=(q,...ws)=>ws.some(w=>q.includes(w));

function answer(raw){
 const q=" "+String(raw||"").toLowerCase().trim()+" ";
 const l=lang(), p=profile(), a=admission();
 const pick=(hi,en,hg)=>l==="hi"?hi:l==="en"?en:hg;

 if(has(q,"fees","fee","फ़ीस","फीस","paisa","paise","charge","kitne rupaye","कितने रुपये"))
  {
   const f=get("myFee",null);
   if(f){
    const rem=Math.max(0,(+f.total_amount||0)-(+f.paid_amount||0));
    const money=n=>"₹"+Number(n||0).toLocaleString("en-IN");
    const due=f.due_date?new Date(f.due_date+"T00:00:00").toLocaleDateString(l==="hi"?"hi-IN":"en-IN",{day:"numeric",month:"short",year:"numeric"}):"";
    return pick(`तुम्हारी फ़ीस: कुल ${money(f.total_amount)}, दे दी ${money(f.paid_amount)}, बची है ${money(rem)}${due?", आख़िरी तारीख़ "+due:""}। ये डैशबोर्ड पर 'मेरी फ़ीस' में भी दिखता है।`,
     `Your fees: total ${money(f.total_amount)}, paid ${money(f.paid_amount)}, remaining ${money(rem)}${due?", due date "+due:""}. This also shows under 'My fees' on the Dashboard.`,
     `Tumhari fees: kul ${money(f.total_amount)}, de di ${money(f.paid_amount)}, bachi hai ${money(rem)}${due?", aakhri date "+due:""}. Ye Dashboard par 'Meri fees' mein bhi dikhta hai.`);
   }
   return pick("सर ने अभी तुम्हारी फ़ीस की जानकारी ऐप में नहीं डाली है। डालेंगे तो डैशबोर्ड पर 'मेरी फ़ीस' में कुल, दे दी, बची और आख़िरी तारीख़ दिखेगी। मैं कोई रकम नहीं बना सकता।",
    "Sir has not added your fees details in the app yet. Once he does, the Dashboard 'My fees' card will show the total, paid, remaining and due date. I cannot make up an amount.",
    "Sir ne abhi tumhari fees ki jaankari app mein nahi dali hai. Dalenge to Dashboard par 'Meri fees' mein kul, de di, bachi aur aakhri date dikhegi. Main koi rakam nahi bana sakta.");
  }
 if(has(q,"phone number","mobile number","contact","whatsapp","call kar","फ़ोन","फोन नंबर","संपर्क","number do","number bata","sir se baat"))
  return pick("सर का नाम मोहित मैसी (Mohit Massey) है, नंबर 96349 03083 है। Profile में Settings खोलो — वहाँ 'Need help?' के नीचे Call और WhatsApp दोनों बटन हैं, दबाते ही कॉल/WhatsApp खुल जाएगा।",
   "Sir's name is Mohit Massey, number 96349 03083. Open Settings inside Profile — under 'Need help?' there are Call and WhatsApp buttons; tap one and the call/WhatsApp will open.",
   "Sir ka naam Mohit Massey hai, number 96349 03083 hai. Profile mein Settings kholo — wahan 'Need help?' ke neeche Call aur WhatsApp dono button hain, dabate hi call/WhatsApp khul jayega.");
 if(has(q,"timing","time kya","kitne baje","class kab","समय","कितने बजे","batch"))
  return pick("क्लास का समय ऐप में नहीं दिया गया है। समय में बदलाव होगा तो सर डैशबोर्ड पर सूचना भेजेंगे।",
   "Class timings are not listed in this app. If timings change, Sir will send an update on the Dashboard.",
   "Class ka time app mein nahi diya gaya hai. Time mein badlav hoga to Sir Dashboard par suchna bhejenge.");
 if(has(q,"chutti","chhutti","holiday","छुट्टी","band hai","band rahega"))
  return pick("छुट्टी की सूचना सर डैशबोर्ड पर भेजते हैं। ऐप खोलकर डैशबोर्ड पर 'सर की सूचना' देखो — वही सबसे पक्की जानकारी है।",
   "Sir sends holiday updates on the Dashboard. Open the app and check 'Sir's updates' on the Dashboard — that is the confirmed information.",
   "Chutti ki suchna Sir Dashboard par bhejte hain. App kholkar Dashboard par 'Sir ki suchna' dekho — wahi sabse pakki jaankari hai.");
 if(has(q,"admission","admision","form bhar","एडमिशन","दाखिला","approve","reject","pending","मंज़ूर","नाम लिख"))
  {
   const st=a&&a.status;
   const statusLine=st==="approved"?pick(" तुम्हारा एडमिशन मंज़ूर हो चुका है।", " Your admission is already approved.", " Tumhara admission approve ho chuka hai.")
    :st==="pending"?pick(" तुम्हारा फॉर्म अभी सर के पास मंज़ूरी के लिए है — मंज़ूर होते ही ऐप खुल जाएगा।", " Your form is with Sir for approval — the app will open once approved.", " Tumhara form abhi Sir ke paas approval ke liye hai — approve hote hi app khul jayega.")
    :st==="rejected"?pick(" तुम्हारा फॉर्म मंज़ूर नहीं हुआ था — सही जानकारी से दोबारा फॉर्म भर सकते हो।", " Your form was not approved — you can fill it again with correct details.", " Tumhara form approve nahi hua tha — sahi jaankari se dobara form bhar sakte ho.")
    :st==="removed"?pick(" सर ने तुम्हें हटा दिया है, इसलिए ऐप बंद है — बात करनी हो तो सर से tuition पर मिलो।", " Sir has removed you, so the app is closed — meet Sir at the tuition to talk about it.", " Sir ne tumhe hata diya hai, isliye app band hai — baat karni ho to Sir se tuition par milo."):"";
   return pick("एडमिशन के लिए ऐप खोलते ही फॉर्म भरो — नाम, कक्षा, बोर्ड, अभिभावक का नाम, मोबाइल, स्कूल और पता। फॉर्म सर के पास जाएगा, सर मंज़ूर करेंगे तभी ऐप आगे खुलेगा।",
    "For admission, fill the form when the app opens — name, class, board, guardian name, mobile, school and address. The form goes to Sir, and the app opens only after Sir approves it.",
    "Admission ke liye app khulte hi form bharo — naam, class, board, guardian ka naam, mobile, school aur pata. Form Sir ke paas jayega, Sir approve karenge tabhi app aage khulega.")+statusLine;
  }
 if(has(q,"dusra account","doosra account","second account","naya account","दूसरा अकाउंट","नया अकाउंट","logout","log out","लॉगआउट"))
  return pick("लॉगआउट करने के बाद भी, और फॉर्म मंज़ूर न होने पर भी, 'दूसरा अकाउंट बनाओ' का विकल्प आता है — उससे नया एडमिशन फॉर्म भर सकते हो।",
   "Even after logging out, and even if a form is not approved, the 'Create another account' option appears — you can fill a new admission form from there.",
   "Logout ke baad bhi, aur form approve na hone par bhi, 'Dusra account banao' ka option aata hai — usse naya admission form bhar sakte ho.");
 if(has(q,"class change","school change","कक्षा बदल","स्कूल बदल","board change","galat class"))
  return pick("एडमिशन मंज़ूर होने के बाद कक्षा, बोर्ड और स्कूल बंद (लॉक) हो जाते हैं — छात्र खुद नहीं बदल सकता। बदलाव चाहिए तो सर से कहना होगा, सर एडमिन पैनल से बदल सकते हैं।",
   "After admission is approved, class, board and school are locked — a student cannot change them. For any change, ask Sir; he can change it from the admin panel.",
   "Admission approve hone ke baad class, board aur school lock ho jate hain — student khud nahi badal sakta. Badlav chahiye to Sir se kehna hoga, Sir admin panel se badal sakte hain.");
 if(has(q,"pdf","download","डाउनलोड"))
  return pick("नोट्स में अध्याय खोलो, वहाँ PDF का बटन मिलेगा — उससे अध्याय के नोट्स PDF में सेव/प्रिंट कर सकते हो। सर जो PDF अपलोड करते हैं, वह भी उसी अध्याय के साथ मिलता है।",
   "Open a chapter in Notes and use the PDF button there to save/print the chapter notes as PDF. PDFs uploaded by Sir also appear with that chapter.",
   "Notes mein chapter kholo, wahan PDF ka button milega — usse chapter ke notes PDF mein save/print kar sakte ho. Sir jo PDF upload karte hain, woh bhi usi chapter ke saath milta hai.");
 if(has(q,"syllabus","सिलेबस","pathyakram","पाठ्यक्रम"))
  return pick("नीचे 'नोट्स' में जाओ, ऊपर 'सिलेबस' वाला टैब चुनो — वहाँ तुम्हारे बोर्ड और कक्षा के सभी विषय और अध्याय 1, 2, 3 करके मिलेंगे। UP Board कक्षा 9-10 के लिए आधिकारिक UPMSP सिलेबस PDF का बटन भी है।",
   "Open the Syllabus tab at the top — all subjects and chapters for your board and class are listed there as Chapter 1, 2, 3. Tap any subject and its syllabus PDF opens: the official board PDF in Classes 9-10, and a syllabus sheet you can save as PDF in other classes.",
   "Upar Syllabus wala tab chuno — wahan tumhare board aur class ke sab subject aur Chapter 1, 2, 3 karke milenge. Kisi subject par dabao, uska syllabus PDF khul jayega: Class 9-10 mein official board PDF, baaki class mein syllabus sheet jo PDF mein save ho jati hai.");
 if(has(q,"notes","note","नोट्स","chapter","अध्याय","padhai","पढ़ाई","book","किताब"))
  return pick("नीचे 'नोट्स' में विषय चुनो, फिर अध्याय 1, 2, 3 करके अध्याय खोलो। PG, LKG, UKG में तस्वीर, बोलना, tracing और छोटी activity वाले नोट्स हैं। बड़ी कक्षा में बड़े नोट्स, चित्र/डायग्राम, महत्वपूर्ण सवाल (सिर्फ़ सवाल) और MCQ practice (सिर्फ़ सवाल और विकल्प, जवाब नहीं) मिलते हैं। CBSE और UP Board दोनों के नोट्स हैं।",
   "In Notes below, choose a subject, then open Chapter 1, 2, 3. PG, LKG and UKG have picture, speaking, tracing and small-activity notes. Senior classes get detailed notes, diagrams, important questions (questions only) and MCQ practice (question and options only, no answers). Notes cover both CBSE and UP Board.",
   "Neeche Notes mein subject chuno, phir Chapter 1, 2, 3 karke chapter kholo. PG, LKG, UKG mein tasveer, bolna, tracing aur chhoti activity wale notes hain. Badi class mein bade notes, diagram, important sawal (sirf sawal) aur MCQ practice (sirf sawal aur options, jawab nahi) milte hain. CBSE aur UP Board dono ke notes hain.");
 if(has(q,"result","रिज़ल्ट","रिजल्ट","marks","number aaye","score"))
  return pick("टेस्ट देने के बाद परिणाम 'रिज़ल्ट' वाले हिस्से में दिखता है — कितने अंक आए। परिणाम उसी फ़ोन पर सेव रहता है।",
   "After a test, your result appears in the Result section — marks scored. Results are saved on the same phone.",
   "Test dene ke baad result 'Result' wale hisse mein dikhta hai — kitne marks aaye. Result usi phone par save rehta hai.");
 if(has(q,"test","टेस्ट","exam","परीक्षा","mock","weekly"))
  return pick("टेस्ट सिर्फ़ सर लगाते हैं — ऐप में पहले से कोई टेस्ट नहीं है। सर जब टेस्ट लगाएँगे तो 'टेस्ट' वाले हिस्से में दिखेगा। टेस्ट शुरू करके उत्तर चुनो, समय और सेव की स्थिति ऊपर दिखती है, जमा करने से पहले कितने उत्तर दिए यह भी पूछा जाता है।",
   "Only Sir sets tests — there are no pre-made tests in the app. When Sir sets a test it appears in the Test section. Start it, choose answers, the timer and saving status show at the top, and before submitting you are shown how many questions you answered.",
   "Test sirf Sir lagate hain — app mein pehle se koi test nahi hai. Sir jab test lagayenge to 'Test' wale hisse mein dikhega. Test shuru karke jawab chuno, time aur save ki sthiti upar dikhti hai, submit se pehle kitne jawab diye ye bhi poochha jata hai.");
 if(has(q,"install","इंस्टॉल","home screen","app download"))
  return pick("फ़ोन पर ऊपर 'Install' बटन दबाओ, फिर Install की पुष्टि करो — होम स्क्रीन पर मोहित इंस्टीट्यूट का आइकन बन जाएगा। इंस्टॉल होते ही बटन गायब हो जाएगा। PC पर यह बटन नहीं आता।",
   "On your phone, tap the Install button at the top and confirm — a Mohit Institute icon will appear on your home screen. The button disappears after installing. It does not appear on PC.",
   "Phone par upar Install button dabao, phir Install confirm karo — home screen par Mohit Institute ka icon ban jayega. Install hote hi button gayab ho jayega. PC par ye button nahi aata.");
 if(has(q,"notification","notif","alert","ghanti","bell","नोटिफिकेशन"))
  return pick("Profile → Settings में 'हर update का notification' चालू करो और browser की permission allow करो। फिर सर की सूचना, नया टेस्ट, नोट्स PDF और फ़ीस update पर phone पर notification आएगा, और app के ऊपर bell 🔔 में भी मिलेगा। App पूरी तरह बंद हो तो अगली बार खोलने पर bell में नया update दिखेगा।",
   "Turn on 'Notification for every update' in Profile → Settings and allow the browser permission. Then Sir's updates, new tests, notes PDFs and fees changes will notify you on your phone, and also appear in the bell 🔔 at the top of the app. If the app is fully closed, the new update will show in the bell when you open it next.",
   "Profile → Settings mein 'Har update ka notification' chalu karo aur browser ki permission allow karo. Phir Sir ki suchna, naya test, notes PDF aur fees update par phone par notification aayega, aur app ke upar bell 🔔 mein bhi milega. App poori tarah band ho to agli baar kholne par bell mein naya update dikhega.");
 if(has(q,"language","bhasha","भाषा","hindi kar","english kar","hinglish"))
  return pick("Profile में Settings खोलो, वहाँ हिंदी / English / Hinglish चुन सकते हो — पूरा ऐप उसी भाषा में दिखेगा, और मैं भी उसी भाषा में जवाब दूँगा।",
   "Open Settings inside Profile and choose Hindi / English / Hinglish — the whole app will show in the language you choose, and I will reply in that language too.",
   "Profile ke andar Settings kholo, wahan Hindi / English / Hinglish chun sakte ho — poora app usi bhasha mein dikhega, aur main bhi usi bhasha mein jawab dunga.");
 if(has(q,"sir kaun","mohit sir","सर कौन","teacher","अध्यापक","sir ke baare","sir ke bare","about sir","institute ke baare","institute kya","संस्थान"))
  return pick("यह मोहित टीचिंग इंस्टीट्यूट का ऐप है — 'Learn · Practice · Excel'। सर का नाम मोहित मैसी (Mohit Massey) है, वह खुद अकेले ट्यूशन पढ़ाते हैं। संपर्क: 96349 03083 (Profile → Settings → Need help? से Call/WhatsApp)। PG (प्ले ग्रुप), LKG, UKG से कक्षा 10 तक, CBSE और UP Board दोनों के छात्र यहाँ सूचना, नोट्स, सिलेबस और सर के लगाए टेस्ट पाते हैं।",
   "This is the Mohit Teaching Institute app — 'Learn · Practice · Excel'. Sir's name is Mohit Massey and he teaches tuition himself. Contact: 96349 03083 (Call/WhatsApp from Profile → Settings → Need help?). Students from PG, LKG, UKG to Class 10, CBSE and UP Board, get updates, notes, syllabus and Sir's tests here.",
   "Ye Mohit Teaching Institute ka app hai — 'Learn · Practice · Excel'. Sir ka naam Mohit Massey hai, woh khud akele tuition padhate hain. Contact: 96349 03083 (Profile → Settings → Need help? se Call/WhatsApp). PG, LKG, UKG se Class 10 tak, CBSE aur UP Board dono ke student yahan suchna, notes, syllabus aur Sir ke lagaye test paate hain.");
 if(has(q,"class kitni","kaun si class","कौन सी कक्षा","classes","pg kya","pg matlab","board kaun"))
  return pick("यहाँ PG (प्ले ग्रुप), LKG, UKG से कक्षा 10 तक की पढ़ाई है, CBSE और UP Board दोनों के लिए।",
   "Classes here run from PG (Play Group), LKG and UKG to Class 10, for both CBSE and UP Board.",
   "Yahan PG (Play Group), LKG, UKG se Class 10 tak ki padhai hai, CBSE aur UP Board dono ke liye.");
 if(has(q,"subject","विषय","kaun se subject"))
  {
   const mine=p?pick(` तुम्हारी कक्षा (${p.cls}, ${p.board}) के विषय नोट्स में दिखेंगे।`,` Subjects for your class (${p.cls}, ${p.board}) are shown in Notes.`,` Tumhari class (${p.cls}, ${p.board}) ke subject Notes mein dikhenge.`):"";
   return pick("विषय कक्षा के हिसाब से हैं — छोटी कक्षा में हिंदी, अंग्रेज़ी, गणित, EVS, कंप्यूटर; बड़ी कक्षा में विज्ञान, सामाजिक विज्ञान, संस्कृत भी। UP Board कक्षा 9-10 में गृह विज्ञान, वाणिज्य, कृषि और चित्रकला भी हैं।",
    "Subjects depend on class — Hindi, English, Maths, EVS and Computer in junior classes; Science, Social Science and Sanskrit in senior classes. UP Board Class 9-10 also has Home Science, Commerce, Agriculture and Drawing.",
    "Subject class ke hisaab se hain — chhoti class mein Hindi, English, Maths, EVS, Computer; badi class mein Science, Social Science, Sanskrit bhi. UP Board Class 9-10 mein Home Science, Commerce, Agriculture aur Drawing bhi hain.")+mine;
  }
 if(has(q,"mera naam","my name","meri class","my class","profile","प्रोफ़ाइल"))
  {
   if(p)return pick(`तुम ${p.name} हो, ${p.cls}, ${p.board}। यह जानकारी प्रोफ़ाइल में भी दिखती है।`,
     `You are ${p.name}, ${p.cls}, ${p.board}. This is also shown in your Profile.`,
     `Tum ${p.name} ho, ${p.cls}, ${p.board}. Ye jaankari Profile mein bhi dikhti hai.`);
   return pick("अभी इस फ़ोन पर कोई छात्र लॉगिन नहीं है। एडमिशन मंज़ूर होने के बाद नाम और कक्षा प्रोफ़ाइल में दिखेगी।",
    "No student is logged in on this phone yet. After admission approval, your name and class will show in Profile.",
    "Abhi is phone par koi student login nahi hai. Admission approve hone ke baad naam aur class Profile mein dikhegi.");
  }
 if(has(q,"login","लॉगिन","password","पासवर्ड"))
  return pick("छात्र के लिए अलग पासवर्ड नहीं है — एडमिशन मंज़ूर होने के बाद ऐप तुम्हारे नाम, कक्षा और बोर्ड से खुलता है। एडमिन पैनल सिर्फ़ सर के ईमेल से खुलता है।",
   "Students do not have a separate password — after admission approval the app opens with your name, class and board. The admin panel opens only with Sir's email.",
   "Student ke liye alag password nahi hai — admission approve hone ke baad app tumhare naam, class aur board se khulta hai. Admin panel sirf Sir ke email se khulta hai.");
 if(has(q,"app kya","app ke baare","app mein kya","ऐप क्या","ऐप में क्या","about app","kya hai ye","ye app"))
  return pick("यह मोहित टीचिंग इंस्टीट्यूट के छात्रों का ऐप है। इसमें सर की सूचना/छुट्टी की जानकारी, अध्याय-वार नोट्स और सिलेबस, PDF डाउनलोड, सर के लगाए टेस्ट और परिणाम मिलते हैं। नीचे पाँच हिस्से हैं — डैशबोर्ड, नोट्स, टेस्ट, रिज़ल्ट, प्रोफ़ाइल।",
   "This is the app for Mohit Teaching Institute students. It has Sir's updates and holiday notices, chapter-wise notes and syllabus, PDF download, tests set by Sir, and results. There are five sections below — Dashboard, Notes, Test, Result, Profile.",
   "Ye Mohit Teaching Institute ke students ka app hai. Isme Sir ki suchna/chutti ki jaankari, chapter-wise notes aur syllabus, PDF download, Sir ke lagaye test aur result milte hain. Neeche paanch hisse hain — Dashboard, Notes, Test, Result, Profile.");
 if(has(q,"hello","hi ","namaste","नमस्ते","hii","hey"))
  return T[l].hello(p?p.name:"");
 if(has(q,"thank","dhanyavad","धन्यवाद","shukriya","शुक्रिया"))
  return pick("कोई बात नहीं! और कुछ पूछना हो तो पूछो।","You are welcome! Ask me anything else.","Koi baat nahi! Aur kuch poochhna ho to poochho.");
 return pick("यह जानकारी ऐप में नहीं है, इसलिए मैं अंदाज़ा नहीं लगाऊँगा। तुम एडमिशन, नोट्स, सिलेबस, टेस्ट, परिणाम, इंस्टॉल या सर/इंस्टीट्यूट के बारे में पूछ सकते हो। बाकी बात सर से पूछना सही रहेगा।",
  "That information is not in this app, so I will not guess. You can ask me about admission, notes, syllabus, tests, results, installing the app, or Sir/the institute. For anything else, please ask Sir.",
  "Ye jaankari app mein nahi hai, isliye main andaaza nahi lagaunga. Tum admission, notes, syllabus, test, result, install ya Sir/institute ke baare mein poochh sakte ho. Baaki baat Sir se poochhna sahi rahega.");
}

/* ---- UI ---- */
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const root=document.createElement("div");
root.id="mtiChat";
root.innerHTML=`
<section id="mtiChatPanel" hidden aria-label="Help chat">
 <header>
  <img src="logo-mark.png" alt="" width="38" height="38">
  <div><strong id="mtiChatTitle"></strong><small id="mtiChatSub"></small></div>
  <button id="mtiChatClose" aria-label="Close">✕</button>
 </header>
 <div id="mtiChatMsgs"></div>
 <div id="mtiChatChips"></div>
 <form id="mtiChatForm">
  <input id="mtiChatInput" autocomplete="off" maxlength="300">
  <button type="submit" id="mtiChatSend"></button>
 </form>
</section>`;
document.body.appendChild(root);
const $=s=>root.querySelector(s);
const msgs=$("#mtiChatMsgs");
let greeted=false;
function bubble(text,who){
 const d=document.createElement("div");
 d.className="mti-msg "+who; d.textContent=text;
 msgs.appendChild(d); msgs.scrollTop=msgs.scrollHeight;
}
function ask(text){
 const t=String(text||"").trim(); if(!t)return;
 bubble(t,"me");
 setTimeout(()=>bubble(answer(t),"bot"),260);
}
function paint(){
 const t=T[lang()];
 $("#mtiChatTitle").textContent=t.title;
 $("#mtiChatSub").textContent=t.sub;
 $("#mtiChatInput").placeholder=t.ph;
 $("#mtiChatSend").textContent=t.send;
 const chips=$("#mtiChatChips"); chips.innerHTML="";
 t.chips.forEach(c=>{const b=document.createElement("button");b.type="button";b.textContent=c;
  b.onclick=()=>ask(c);chips.appendChild(b);});
}
function open(){
 $("#mtiChatPanel").hidden=false; paint();
 if(!greeted){greeted=true;const p=profile();bubble(T[lang()].hello(p?p.name:""),"bot");}
 setTimeout(()=>$("#mtiChatInput").focus(),60);
}
function close(){$("#mtiChatPanel").hidden=true;paint();}
window.MTI_HELP={open,close};
$("#mtiChatClose").onclick=close;
$("#mtiChatForm").onsubmit=e=>{e.preventDefault();const i=$("#mtiChatInput");ask(i.value);i.value="";};
document.addEventListener("click",e=>{if(e.target.closest("[data-lang]"))setTimeout(paint,30)});
paint();
})();
