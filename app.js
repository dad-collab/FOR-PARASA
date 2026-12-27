"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={
 get(k,d){try{const v=localStorage.getItem("mti2-"+k);return v?JSON.parse(v):d}catch(e){return d}},
 set(k,v){try{localStorage.setItem("mti2-"+k,JSON.stringify(v))}catch(e){}}
};
let lang=store.get("lang","hg");
if(!store.get("langHinglishV1",false)){lang="hg";store.set("lang","hg");store.set("langHinglishV1",true)}
/* v2: purana template/sample data (purani profile, seeded results/students,
   nakli progress) ek baar saaf — naya login bilkul fresh 0 se shuru hoga. */
if(store.get("dataVersion",0)<2){
 ["profile","doneTopics","progressTopics","planDone","attempts","saved","students",
  "adminSeeded","feePayments","att","notices","customTests","admissions","examDraft","adminPin"]
  .forEach(k=>{try{localStorage.removeItem("mti2-"+k)}catch(e){}});
 store.set("dataVersion",2);
}
function L(hi,en,hg){return lang==="hi"?hi:lang==="en"?en:(hg??en)}
const SYL=window.MTI_SYLLABUS||{classes:["PG","Class 10"],boards:["CBSE","UP Board"],chapters:{},books:{},session:"2026-27"};
const CLASSES=SYL.classes;
const BOARDS=SYL.boards;
function classNum(cls){return cls==="PG"?0:parseInt(String(cls).replace(/\D/g,""),10)||10}
function classLabel(cls){return cls==="PG"?"PG (Play Group)":cls}
function subjectsOf(cls){
 const n=classNum(cls);
 if(n===0)return ["Hindi","English","Maths","Drawing","Rhymes"];
 if(n<=2)return ["Hindi","English","Maths","EVS","Computer"];
 if(n<=5)return ["Hindi","English","Maths","EVS","Computer","GK"];
 return ["Hindi","English","Maths","Science","Social Science","Sanskrit","Computer"];
}
function boardName(b){return b==="UP Board"?(lang==="hi"?"UP बोर्ड (UPMSP)":"UP Board (UPMSP)"):"CBSE"}
const SUB_HI={Hindi:"हिंदी",English:"अंग्रेज़ी",Maths:"गणित",Science:"विज्ञान","Social Science":"सामाजिक विज्ञान",Sanskrit:"संस्कृत",Drawing:"चित्रकला",Rhymes:"कविताएँ",EVS:"पर्यावरण अध्ययन",Computer:"कंप्यूटर",GK:"सामान्य ज्ञान"};
function subName(sub){return lang==="hi"?(SUB_HI[sub]||sub):sub}
function mediumName(m){return lang==="hi"?(m==="Hindi Medium"?"हिंदी माध्यम":"अंग्रेज़ी माध्यम"):m}
const TYPE_HI={Weekly:"साप्ताहिक",Monthly:"मासिक",Early:"प्रारंभिक",Practice:"अभ्यास",Mock:"मॉक"};
function typeName(t){return lang==="hi"?(TYPE_HI[t]||t):t}
function badgeSymbol(sub){const sym=(COLORS[sub]||COLORS.Maths)[2];return lang==="hi"?sym:(sub==="Hindi"?"Hi":sub==="Sanskrit"?"Sa":sym)}
function testTitle(t){return typeName(t.type)+" "+L("परीक्षा","Test","Test")+" — "+subName(t.subject)}
const TEACHERS={};["Hindi","English","Maths","Science","Social Science","Sanskrit","EVS","Computer","GK","Drawing","Rhymes"].forEach(k=>TEACHERS[k]="Mohit Sir");
const COLORS={Maths:["#e8f0ff","#0d4fd1","∑"],Science:["#eef7d2","#4d6b00","⚗"],English:["#ffe9e5","#d63f2b","Aa"],Hindi:["#fff3d6","#8a5b00","अ"],"Social Science":["#e4eaf6","#0b1e3a","◎"],Sanskrit:["#f3e8ff","#6b21a8","ॐ"],EVS:["#e6f7ee","#137333","❀"],Computer:["#e8f0ff","#0d4fd1","⌘"],GK:["#fff3d6","#8a5b00","?"],Drawing:["#ffe9e5","#d63f2b","✎"],Rhymes:["#eef7d2","#4d6b00","♪"]};
function groupOf(c){return c==="PG"?"junior":"senior"}

/* Chapters syllabus-data.js se aate hain (board + class + subject). */
function chapterTopics(sub,titleEn){
 if(["Hindi","English","Sanskrit"].includes(sub))
  return [["Reading and explanation","पठन व व्याख्या"],["Word meanings","शब्दार्थ"],["Question answers","प्रश्न-उत्तर"]];
 if(sub==="Maths")return [["Concepts and formulas","अवधारणाएँ व सूत्र"],["Solved examples","हल किए उदाहरण"],["Exercise practice","अभ्यास प्रश्न"]];
 if(sub==="Science"||sub==="EVS")return [["Key concepts","मुख्य अवधारणाएँ"],["Diagram / activity","चित्र / गतिविधि"],["Question answers","प्रश्न-उत्तर"]];
 if(sub==="Social Science")return [["Key points","मुख्य बिंदु"],["Terms and map work","शब्दावली व मानचित्र कार्य"],["Question answers","प्रश्न-उत्तर"]];
 if(sub==="Computer")return [["Concepts","अवधारणाएँ"],["Practical practice","प्रैक्टिकल अभ्यास"],["Question answers","प्रश्न-उत्तर"]];
 return [["Learn and practise","सीखें व अभ्यास करें"],["Activity","गतिविधि"],["Revision","दोहराव"]];
}
const _chapterCache={};
function chaptersFor(cls,sub,board){
 board=board||(typeof profile!=="undefined"&&profile?profile.board:"CBSE");
 const key=board+"|"+cls+"|"+sub;
 if(_chapterCache[key])return _chapterCache[key];
 const raw=(((SYL.chapters||{})[board]||{})[cls]||{})[sub]||[];
 const out=raw.map(entry=>{
  const parts=String(entry).split("|");
  const en=parts[0].trim(),hi=(parts[1]||parts[0]).trim();
  return [en,hi,...chapterTopics(sub,en)];
 });
 _chapterCache[key]=out;return out;
}
function bookFor(cls,sub,board){
 board=board||(typeof profile!=="undefined"&&profile?profile.board:"CBSE");
 return (((SYL.books||{})[board]||{})[cls]||{})[sub]||"";
}

/* Question bank: [topic, hi, en, hg, options, answerIndex] */
const QBANK={
Maths:[
["Trigonometry","यदि sin θ = 3/5, तो cos θ = ?","If sin θ = 3/5, then cos θ = ?","Agar sin θ = 3/5, to cos θ = ?",["4/5","5/4","3/4","5/3"],0],
["Real Numbers","12 और 18 का HCF है:","HCF of 12 and 18 is:","12 aur 18 ka HCF hai:",["3","6","9","36"],1],
["Polynomials","x² − 5x + 6 के शून्यक हैं:","Zeroes of x² − 5x + 6 are:","x² − 5x + 6 ke zeroes hain:",["2, 3","−2, −3","1, 6","5, 6"],0],
["Coordinate Geometry","बिंदुओं (0,0) और (3,4) के बीच दूरी है:","Distance between (0,0) and (3,4) is:","Points (0,0) aur (3,4) ke beech distance hai:",["5","7","12","25"],0],
["Trigonometry","tan 45° का मान है:","Value of tan 45° is:","tan 45° ki value hai:",["0","1/√3","1","√3"],2],
["Real Numbers","√2 एक संख्या है:","√2 is a number that is:","√2 ek number hai jo hai:",["परिमेय / Rational","अपरिमेय / Irrational","पूर्णांक / Integer","प्राकृत / Natural"],1],
["Polynomials","द्विघात बहुपद के अधिकतम शून्यक होते हैं:","A quadratic polynomial has at most how many zeroes?","Quadratic polynomial ke zyada se zyada kitne zeroes hote hain?",["1","2","3","4"],1],
["Coordinate Geometry","बिंदु (2, −3) किस चतुर्थांश में है?","Point (2, −3) lies in which quadrant?","Point (2, −3) kis quadrant mein hai?",["I","II","III","IV"],3],
["Trigonometry","sin²θ + cos²θ = ?","sin²θ + cos²θ = ?","sin²θ + cos²θ = ?",["0","1","2","tan θ"],1],
["Real Numbers","15 का 20% कितना होता है?","What is 20% of 15?","15 ka 20% kitna hota hai?",["2","3","4","5"],1]],
Science:[
["Light","समतल दर्पण में बना प्रतिबिंब होता है:","Image formed by a plane mirror is:","Plane mirror mein bani image hoti hai:",["वास्तविक / Real","आभासी / Virtual","उल्टा / Inverted","छोटा / Smaller"],1],
["Electricity","ओम का नियम है:","Ohm's law is:","Ohm ka law hai:",["V = IR","I = VR","R = VI","P = IR"],0],
["Chemical Reactions","जल का रासायनिक सूत्र है:","Chemical formula of water is:","Paani ka chemical formula hai:",["CO₂","H₂O","O₂","NaCl"],1],
["Life Processes","पौधों में भोजन बनता है:","Food in plants is made by:","Paudhon mein khana banta hai:",["श्वसन / Respiration","प्रकाश संश्लेषण / Photosynthesis","वाष्पोत्सर्जन / Transpiration","परागण / Pollination"],1],
["Light","प्रकाश की चाल सबसे अधिक होती है:","Speed of light is maximum in:","Light ki speed sabse zyada hoti hai:",["काँच / Glass","पानी / Water","निर्वात / Vacuum","हवा / Air"],2],
["Electricity","विद्युत धारा का मात्रक है:","Unit of electric current is:","Electric current ki unit hai:",["Volt","Ampere","Ohm","Watt"],1],
["Chemical Reactions","लोहे पर जंग लगना है:","Rusting of iron is:","Lohe par jung lagna hai:",["भौतिक परिवर्तन / Physical change","रासायनिक परिवर्तन / Chemical change","कोई परिवर्तन नहीं / No change","उत्क्रमणीय / Reversible"],1],
["Life Processes","मानव हृदय में कक्ष होते हैं:","Human heart has how many chambers?","Human heart mein kitne chambers hote hain?",["2","3","4","5"],2],
["Light","उत्तल लेंस का उपयोग होता है:","Convex lens is used in:","Convex lens ka use hota hai:",["आवर्धक काँच / Magnifying glass","दूरबीन / Telescope","कैमरा / Camera","उपरोक्त सभी / All of these"],3],
["Electricity","श्रेणी क्रम में कुल प्रतिरोध:","In series, total resistance is:","Series mein total resistance hota hai:",["घटता है / Decreases","बढ़ता है / Increases","समान रहता है / Same","शून्य / Zero"],1]],
English:[
["Grammar","Choose the correct sentence:","Choose the correct sentence:","Sahi sentence chunein:",["He go to school.","He goes to school.","He going school.","He gone school."],1],
["Grammar","Past tense of 'teach' is:","Past tense of 'teach' is:","'Teach' ka past tense hai:",["Teached","Taught","Teaching","Teaches"],1],
["Writing Skills","A formal letter begins with:","A formal letter begins with:","Formal letter shuru hota hai:",["Dear friend","Respected Sir/Madam","Hi there","Hello dear"],1],
["A Letter to God","Lencho wrote a letter to:","Lencho wrote a letter to:","Lencho ne letter kisko likha tha?",["Postmaster","God","His wife","A friend"],1],
["Grammar","Synonym of 'happy' is:","Synonym of 'happy' is:","'Happy' ka synonym hai:",["Sad","Joyful","Angry","Tired"],1],
["Nelson Mandela","Nelson Mandela belonged to:","Nelson Mandela belonged to:","Nelson Mandela kahan ke the?",["India","South Africa","America","England"],1],
["Grammar","Plural of 'child' is:","Plural of 'child' is:","'Child' ka plural hai:",["Childs","Children","Childes","Childrens"],1],
["Writing Skills","Notice should be written in:","Notice should be written in:","Notice likha jata hai:",["Long paragraphs","Short and clear lines","Poetry","Dialogue"],1]],
Hindi:[
["व्याकरण","'विद्यालय' में संधि है:","'विद्यालय' में संधि है:","'Vidyalaya' mein sandhi hai:",["दीर्घ संधि","गुण संधि","वृद्धि संधि","यण संधि"],0],
["सूरदास के पद","सूरदास किसके भक्त थे?","सूरदास किसके भक्त थे?","Surdas kiske bhakt the?",["राम","कृष्ण","शिव","विष्णु"],1],
["व्याकरण","'आँख का तारा' मुहावरे का अर्थ है:","'आँख का तारा' मुहावरे का अर्थ है:","'Aankh ka tara' muhavare ka matlab hai:",["बहुत प्यारा","बहुत दूर","बहुत तेज़","बहुत बड़ा"],0],
["लेखन","औपचारिक पत्र में संबोधन होता है:","औपचारिक पत्र में संबोधन होता है:","Formal letter mein sambodhan hota hai:",["प्रिय मित्र","महोदय","प्यारे भाई","हैलो"],1],
["व्याकरण","संज्ञा के कितने भेद हैं?","संज्ञा के कितने भेद हैं?","Sangya ke kitne bhed hain?",["3","4","5","6"],2],
["राम-लक्ष्मण-परशुराम संवाद","यह संवाद किस ग्रंथ से है?","यह संवाद किस ग्रंथ से है?","Ye samvad kis granth se hai?",["महाभारत","रामचरितमानस","गीता","वेद"],1],
["व्याकरण","'राम ने खाना खाया' में कारक है:","'राम ने खाना खाया' में कारक है:","'Ram ne khana khaya' mein karak hai:",["कर्ता","कर्म","करण","संबंध"],0],
["लेखन","अनुच्छेद में विचार होते हैं:","अनुच्छेद में विचार होते हैं:","Anuchhed mein vichar hote hain:",["बिखरे हुए","एक ही विषय पर","बिना क्रम के","बहुत लंबे"],1]],
"Social Science":[
["Nationalism in India","असहयोग आंदोलन शुरू हुआ:","Non-cooperation movement started in:","Asahyog andolan shuru hua:",["1919","1920","1930","1942"],1],
["Federalism","भारत में सरकार के स्तर हैं:","Levels of government in India:","Bharat mein sarkar ke levels hain:",["1","2","3","4"],2],
["Resources and Development","काली मृदा उपयुक्त है:","Black soil is suitable for:","Kaali mitti upyukt hai:",["कपास / Cotton","चाय / Tea","कॉफ़ी / Coffee","धान / Paddy"],0],
["Sectors of Economy","शिक्षक किस क्षेत्रक में आता है?","A teacher belongs to which sector?","Teacher kis sector mein aata hai?",["प्राथमिक / Primary","द्वितीयक / Secondary","तृतीयक / Tertiary","कोई नहीं / None"],2],
["Nationalism in India","'भारत छोड़ो' आंदोलन हुआ:","Quit India movement was in:","'Bharat Chhodo' andolan hua:",["1920","1930","1942","1947"],2],
["Federalism","पंचायती राज संबंधित है:","Panchayati Raj is related to:","Panchayati Raj sambandhit hai:",["स्थानीय शासन / Local government","सेना / Army","न्यायालय / Court","रेलवे / Railways"],0]]
};

const PG_QBANK={
Hindi:[["स्वर","हिंदी का पहला स्वर कौन-सा है?","Which is the first Hindi vowel?","Hindi ka pehla swar kaun-sa hai?",["अ","क","म","र"],0],
["व्यंजन","'क' से शुरू होने वाला शब्द है:","Which word starts with 'क'?","'क' se shuru hone wala shabd hai:",["कमल","मछली","रोटी","घर"],0],
["शब्द","लाल रंग का फल है:","Which fruit is red?","Laal rang ka phal hai:",["सेब","केला","अंगूर","नाशपाती"],0],
["स्वर","'आ' के बाद कौन-सा स्वर आता है?","Which vowel comes after 'आ'?","'आ' ke baad kaun-sa swar aata hai?",["इ","उ","ए","ओ"],0],
["शब्द","आसमान का रंग है:","Colour of the sky is:","Aasman ka rang hai:",["नीला","हरा","पीला","काला"],0],
["कहानी व कविता","'मछली जल की ___ है'","'मछली जल की ___ है'","'Machhli jal ki ___ hai'",["रानी","राजा","दोस्त","बहन"],0]],
English:[["Alphabet","Which letter comes after A?","Which letter comes after A?","A ke baad kaun-sa letter aata hai?",["B","C","D","E"],0],
["Words","Apple is a:","Apple is a:","Apple ek hai:",["Fruit","Animal","Colour","Vehicle"],0],
["Phonics","Ball starts with the sound:","Ball starts with the sound:","Ball kis sound se shuru hota hai?",["B","C","D","F"],0],
["Alphabet","Small letter of 'G' is:","Small letter of 'G' is:","'G' ka small letter hai:",["g","q","p","b"],0],
["Words","Colour of a banana is:","Colour of a banana is:","Kele ka rang hai:",["Yellow","Red","Blue","Black"],0],
["Rhymes and Stories","Twinkle twinkle little:","Twinkle twinkle little:","Twinkle twinkle little:",["Star","Moon","Sun","Cloud"],0]],
Maths:[["Numbers 1–20","2 के बाद कौन-सी संख्या आती है?","Which number comes after 2?","2 ke baad kaun-si sankhya aati hai?",["3","4","5","1"],0],
["Numbers 1–20","कुल कितनी उँगलियाँ एक हाथ में होती हैं?","How many fingers are there in one hand?","Ek haath mein kitni ungliyan hoti hain?",["5","4","6","10"],0],
["Shapes","गोले जैसा आकार है:","Which shape is round?","Gole jaisa aakar hai:",["Circle","Square","Triangle","Rectangle"],0],
["More and Less","कौन-सी संख्या बड़ी है?","Which number is bigger?","Kaun-si sankhya badi hai?",["9","4","2","1"],0],
["Numbers 1–20","10 से पहले कौन-सी संख्या आती है?","Which number comes before 10?","10 se pehle kaun-si sankhya aati hai?",["9","8","11","12"],0],
["Shapes","त्रिभुज में कितनी भुजाएँ होती हैं?","How many sides does a triangle have?","Tribhuj mein kitni bhujaen hoti hain?",["3","4","5","2"],0]],
Drawing:[["Colours","लाल और पीला मिलाने से बनता है:","Red and yellow make:","Laal aur peela milane se banta hai:",["नारंगी / Orange","हरा / Green","नीला / Blue","काला / Black"],0],
["Lines and Shapes","सीधी रेखा कौन-सी है?","Which is a straight line?","Seedhi rekha kaun-si hai?",["—","~","○","△"],0],
["Colours","पत्तों का रंग होता है:","Colour of leaves is:","Patton ka rang hota hai:",["हरा / Green","लाल / Red","नीला / Blue","पीला / Yellow"],0],
["Nature Drawing","सूरज किस समय निकलता है?","When does the sun rise?","Suraj kis samay nikalta hai?",["सुबह / Morning","रात / Night","शाम / Evening","दोपहर / Afternoon"],0]],
Rhymes:[["Twinkle Twinkle","Twinkle twinkle little ___","Twinkle twinkle little ___","Twinkle twinkle little ___",["Star","Moon","Sun","Cloud"],0],
["Hindi Kavita","मछली जल की ___ है","मछली जल की ___ है","Machhli jal ki ___ hai",["रानी","राजा","दोस्त","बहन"],0],
["Counting Rhymes","1, 2, 3 के बाद आता है:","After 1, 2, 3 comes:","1, 2, 3 ke baad aata hai:",["4","5","6","7"],0],
["Johny Johny","Johny Johny, yes ___","Johny Johny, yes ___","Johny Johny, yes ___",["Papa","Mama","Teacher","Friend"],0]]};
function shuffleOpts(q,seed){
 const seen=new Set(),uniq=[];
 q[4].forEach((o,i)=>{const k=String(o).trim().toLowerCase();
  if(i===q[5]||!seen.has(k)){seen.add(k);uniq.push({o,ok:i===q[5]})}});
 while(uniq.length<4)uniq.push({o:"Revision "+uniq.length,ok:false});
 const opts=uniq.slice(0,4);
 for(let i=opts.length-1;i>0;i--){const j=(seed*(i+3)+i*7)%(i+1);[opts[i],opts[j]]=[opts[j],opts[i]]}
 return [q[0],q[1],q[2],q[3],opts.map(x=>x.o),opts.findIndex(x=>x.ok)];
}
function generatedQuestions(subject,cls,board){
 const chs=chaptersFor(cls,subject,board),n=classNum(cls),qs=[];
 const titles=chs.map(c=>c[0]);
 const otherSubs=subjectsOf(cls).filter(x=>x!==subject);
 const distract=[];
 otherSubs.forEach(os=>chaptersFor(cls,os,board).slice(0,2).forEach(c=>distract.push(c[0])));
 titles.slice(0,4).forEach((t,i)=>{
  const wrong=[distract[i*2],distract[i*2+1],titles[(i+4)%Math.max(titles.length,1)]].filter(Boolean);
  while(wrong.length<3)wrong.push("Revision");
  qs.push([t,
   `${cls} ${board} ${subName(subject)} ke syllabus mein kaun-sa chapter hai?`,
   `Which chapter is in the ${cls} ${board} ${subject} syllabus?`,
   `${cls} ${board} ${subject} ke syllabus mein kaun-sa chapter hai?`,
   [t,...wrong.slice(0,3)],0]);
 });
 if(subject==="Maths"){
  const a=3+n,b=4+n;
  qs.push(["Arithmetic",`${a} × ${b} = ?`,`${a} × ${b} = ?`,`${a} × ${b} = ?`,[String(a*b),String(a*b+a),String(a+b),String(a*b-b)],0]);
  qs.push(["Arithmetic",`${a*b} ÷ ${a} = ?`,`${a*b} ÷ ${a} = ?`,`${a*b} ÷ ${a} = ?`,[String(b),String(a),String(a+b),String(b+2)],0]);
  if(n>=5)qs.push(["Percentage",`${20+n*10} ka 10% kitna hai?`,`What is 10% of ${20+n*10}?`,`${20+n*10} ka 10% kitna hai?`,[String(2+n),String(4+n),String(10+n),String(n)],0]);
  if(n>=6)qs.push(["Algebra",`Agar x + ${n} = ${n+7}, to x = ?`,`If x + ${n} = ${n+7}, then x = ?`,`Agar x + ${n} = ${n+7}, to x = ?`,["7",String(n),"14",String(n+7)],0]);
 }
 const FACTS={
  English:[["Grammar","Choose the correct sentence:",["She goes to school.","She go to school.","She going school.","She gone school."],0],
           ["Grammar","Past tense of 'write' is:",["Wrote","Written","Writes","Writing"],0]],
  Hindi:[["व्याकरण","'विद्यालय' शब्द में संधि है:",["दीर्घ संधि","गुण संधि","वृद्धि संधि","यण संधि"],0],
         ["व्याकरण","संज्ञा किसे कहते हैं?",["किसी व्यक्ति, वस्तु या स्थान का नाम","काम का नाम","विशेषण का नाम","सर्वनाम का नाम"],0]],
  Science:[["Science","Paani ka chemical formula hai:",["H₂O","CO₂","O₂","NaCl"],0],
           ["Science","Paudhe khana banate hain:",["Photosynthesis se","Respiration se","Transpiration se","Pollination se"],0]],
  EVS:[["EVS","Humein paani kyun bachana chahiye?",["Paani jeevan ke liye zaroori hai","Paani bekaar hai","Paani sirf khel ke liye hai","Koi wajah nahi"],0],
       ["EVS","Ped humein dete hain:",["Oxygen aur chhaon","Sirf lakdi","Sirf phal","Kuch nahi"],0]],
  "Social Science":[["Civics","Bharat ka Samvidhan lagu hua:",["26 January 1950","15 August 1947","2 October 1869","26 November 1949"],0],
           ["Geography","Bharat ki rajdhani hai:",["New Delhi","Mumbai","Kolkata","Chennai"],0]],
  Sanskrit:[["संस्कृत","'अहम्' ka arth hai:",["मैं","तुम","वह","हम"],0],
           ["संस्कृत","'पुस्तकम्' ka arth hai:",["किताब","कलम","विद्यालय","घर"],0]],
  Computer:[["Computer","Computer ka dimaag kise kehte hain?",["CPU","Mouse","Monitor","Keyboard"],0],
           ["Computer","Typing ke liye use hota hai:",["Keyboard","Printer","Speaker","Scanner"],0]],
  GK:[["GK","Bharat ka rashtriya pashu hai:",["Bengal Tiger","Sher","Haathi","Ghoda"],0],
      ["GK","Ek saal mein mahine hote hain:",["12","10","11","13"],0]],
  Drawing:[["Colours","Laal aur peela milane se banta hai:",["Narangi","Hara","Neela","Kaala"],0]],
  Rhymes:[["Rhymes","Twinkle twinkle little ___",["Star","Moon","Sun","Cloud"],0]]
 };
 (FACTS[subject]||[]).forEach(f=>qs.push([f[0],f[1],f[1],f[1],f[2],f[3]]));
 return qs.slice(0,10).map((q,i)=>shuffleOpts(q,i+cls.length+subject.length));
}
function questionsFor(subject,cls,board){
 board=board||(typeof profile!=="undefined"&&profile?profile.board:"CBSE");
 if(cls==="PG"&&PG_QBANK[subject])return PG_QBANK[subject];
 if(cls==="Class 10"&&QBANK[subject])return QBANK[subject];
 return generatedQuestions(subject,cls,board);
}

const today=new Date(); const fmtDate=d=>d.toLocaleDateString(lang==="hi"?"hi-IN":"en-IN",{day:"numeric",month:"short",year:"numeric"});
function offsetDate(n){const d=new Date(today);d.setDate(d.getDate()+n);return d}
function buildTests(cls,board){
 const subs=subjectsOf(cls),n=classNum(cls);
 const pick=i=>subs[i%subs.length];
 const syl=(sub,count)=>chaptersFor(cls,sub,board).slice(0,count).map(c=>lang==="hi"?c[1]:c[0]);
 const dur=n===0?15:n<=5?20:n<=8?30:45;
 const marks=n===0?30:n<=8?40:50;
 const mk=(type,sub,status,days,extra)=>({
  id:(board+"-"+cls+"-"+type+"-"+sub).toLowerCase().replace(/[^a-z0-9]+/g,"-"),
  cls,board,type,subject:sub,syllabus:syl(sub,extra||3),
  duration:type==="Mock"?dur+30:dur,marks:type==="Mock"?marks+30:marks,
  date:offsetDate(days),status});
 return [
  mk("Weekly",pick(2),"available",2),
  mk("Practice",pick(3),"available",0),
  mk("Weekly",pick(0),"available",4),
  mk("Monthly",pick(1),"upcoming",7,4),
  mk("Mock",pick(2),"available",5,6),
  mk("Early",pick(0),"completed",-6),
  mk("Monthly",pick(2),"completed",-13,4)
 ];
}
let profile=store.get("profile",null);
if(!profile||!profile.loggedIn||!profile.name)
 profile={name:"",cls:"Class 10",board:"CBSE",medium:"Hindi Medium",loggedIn:false};
if(profile.cls==="PG 2")profile.cls="PG"; /* purana naam migrate */
if(!CLASSES.includes(profile.cls))profile.cls="Class 10";
if(!BOARDS.includes(profile.board))profile.board="CBSE";
/* Har bachhe ka data alag — naya login = fresh progress 0 se. */
function userKey(){
 return (profile.name.trim().toLowerCase()+"|"+profile.board+"|"+profile.cls)
  .replace(/[^a-z0-9\u0900-\u097F]+/gi,"-");
}
let doneTopics={},progressTopics={},planDone={},attempts=[],saved=[];
function loadUserData(){
 const all=store.get("userData",{});
 const d=(profile.loggedIn&&all[userKey()])||{};
 doneTopics=d.doneTopics||{};progressTopics=d.progressTopics||{};
 planDone=d.planDone||{};attempts=d.attempts||[];saved=d.saved||[];
}
function persistUserData(){
 if(!profile.loggedIn)return;
 const all=store.get("userData",{});
 all[userKey()]={doneTopics,progressTopics,planDone,attempts,saved};
 store.set("userData",all);
}
loadUserData();
let curPage=profile.loggedIn?"dashboard":"login", curClass=profile.cls, courseFilter="All", courseQuery="", openChapter=null;
let exam=null, examTimer=null, selectedResult=null;
let adminTab="overview", adminQuery="", adminClassFilter="All";
let loginBoard=profile.board||"CBSE";

function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("show"),2600)}
function celebrate(){const c=$("#celebrate");c.innerHTML="";const colors=["#1769ff","#b7e33d","#ff6b57","#0b1e3a","#f2c94c"];
 for(let i=0;i<42;i++){const p=document.createElement("i");p.style.left=Math.random()*100+"%";p.style.background=colors[i%colors.length];p.style.animationDelay=(Math.random()*.35)+"s";p.style.transform=`rotate(${Math.random()*180}deg)`;c.appendChild(p)}
 setTimeout(()=>c.innerHTML="",2200)}
function progressBar(pct,color){return `<div class="progress"><i style="width:${pct}%;${color?`background:${color}`:""}"></i></div>`}
function topicKey(cls,subject,ci,ti){return `${profile.board}|${cls}|${subject}|${ci}|${ti}`}
function topicDone(cls,subject,ci,ti){return topicStatus(cls,subject,ci,ti)==="done"}
function topicStatus(cls,subject,ci,ti){
 const k=topicKey(cls,subject,ci,ti);
 if(doneTopics[k])return "done";
 if(progressTopics[k])return "progress";
 return "pending"; /* fresh login: sab 0 se, koi nakli progress nahi */
}
function syllabusCounts(cls){
 let done=0,progress=0,pending=0;
 subjectsOf(cls).forEach(sub=>chaptersFor(cls,sub).forEach((ch,ci)=>ch.slice(2).forEach((_,ti)=>{
  const st=topicStatus(cls,sub,ci,ti);st==="done"?done++:st==="progress"?progress++:pending++;})));
 return {done,progress,pending,total:done+progress+pending};
}
function courseProgress(cls,subject){
 const chs=chaptersFor(cls,subject);let done=0,total=0;
 chs.forEach((ch,ci)=>ch.slice(2).forEach((_,ti)=>{total++;if(topicDone(cls,subject,ci,ti))done++}));
 return {done,total,pct:total?Math.round(done/total*100):0};
}
function nextTopic(cls,subject){
 const chs=chaptersFor(cls,subject);
 for(let ci=0;ci<chs.length;ci++)for(let ti=0;ti<chs[ci].length-2;ti++)
  if(!topicDone(cls,subject,ci,ti))return {chapter:chs[ci],topic:chs[ci][ti+2]};
 return null;
}
function overallProgress(cls){
 const subs=subjectsOf(cls);let d=0,t=0;
 subs.forEach(s=>{const p=courseProgress(cls,s);d+=p.done;t+=p.total});
 return {done:d,total:t,pct:t?Math.round(d/t*100):0};
}
function allResults(){return attempts.filter(r=>r.cls===profile.cls&&r.board===profile.board).sort((a,b)=>new Date(b.date)-new Date(a.date))}
function classTests(){
 const custom=store.get("customTests",[])
  .filter(t=>t.cls===profile.cls&&(t.board||"CBSE")===profile.board)
  .map(t=>({...t,date:new Date(t.date),custom:true}));
 return [...custom,...buildTests(profile.cls,profile.board)];
}
function findTest(id){return classTests().find(t=>t.id===id)}
function testAttempts(id){return attempts.filter(a=>a.testId===id)}
function notices(){return store.get("notices",[])}
const NAV=[
 ["dashboard","M4 11 12 4l8 7M6 9.5V20h12V9.5",()=>L("डैशबोर्ड","Dashboard","Dashboard")],
 ["myclass","M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 1 2-2h13",()=>L("मेरी कक्षा","My Class","My Class")],
 ["courses","M5 4h14v16H5zM9 8h6M9 12h6M9 16h4",()=>L("विषय","Courses","Courses")],
 ["tests","M6 3h9l4 4v14H6zM9 13l2 2 4-4",()=>L("परीक्षा","Tests","Tests")],
 ["results","M5 20V10M12 20V4M19 20v-7",()=>L("परिणाम","Results","Results")],
 ["profile","M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9c1.5-4 4.5-6 8-6s6.5 2 8 6",()=>L("प्रोफ़ाइल","Profile","Profile")]
];
function renderNav(){
 $("#bottomNav").innerHTML=NAV.map(([id,path,label])=>
  `<button data-page="${id}" class="${curPage===id||(id==="tests"&&curPage==="exam")?"on":""}" onclick="showPage('${id}')">
   <svg viewBox="0 0 24 24"><path d="${path}"/></svg><span>${label()}</span></button>`).join("");
}
function showPage(id){
 if(!profile.loggedIn&&id!=="admin"&&id!=="login")id="login";
 if(curPage==="exam"&&id!=="exam"&&exam&&!exam.submitted){
   openModal(`<h2>${L("परीक्षा छोड़ दें?","Leave the test?","Test chhod dein?")}</h2>
   <p class="muted">${L("आपके जवाब सहेजे हुए हैं — वापस आकर वहीं से जारी रख सकते हैं।","Your answers are saved — you can resume from where you left off.","Aapke jawab save hain — wapas aakar wahin se jaari rakh sakte hain.")}</p>
   <div class="btn-row"><button class="btn outline grow" onclick="closeModal()">${L("परीक्षा जारी रखें","Continue test","Test jaari rakhein")}</button>
   <button class="btn coral grow" onclick="closeModal();stopExam();showPage('${id}')">${L("छोड़ दें","Leave","Chhod dein")}</button></div>`);
   return;
 }
 curPage=id;
 $$(".page").forEach(p=>p.classList.toggle("on",p.id==="page-"+id));
 const pg=$("#page-"+id);pg.classList.remove("enter");void pg.offsetWidth;pg.classList.add("enter");
 window.scrollTo({top:0,behavior:"smooth"});
 render();
}
function render(){
 if(!profile.loggedIn&&curPage!=="admin")curPage="login";
 document.body.classList.toggle("admin-mode",curPage==="admin");
 document.body.classList.toggle("login-mode",curPage==="login");
 $("#brandSub").textContent=curPage==="admin"
  ?L("प्रबंधक पैनल","Admin Panel","Admin Panel")
  :profile.loggedIn
   ?`${classLabel(profile.cls)} · ${boardName(profile.board)} · ${SYL.session}`
   :L("PG (Play Group) से Class 10 · CBSE / UP Board","PG (Play Group) to Class 10 · CBSE / UP Board","PG (Play Group) se Class 10 · CBSE / UP Board");
 $("#avatarInitial").textContent=(profile.name||"M").trim()[0].toUpperCase();
 $$(".lang button").forEach(b=>b.classList.toggle("on",b.dataset.lang===lang));
 document.documentElement.lang=lang==="hi"?"hi":"en";
 const _sp=$("#splashText");if(_sp)_sp.textContent=L("पढ़ाई शुरू करते हैं…","Let’s start studying…","Padhai shuru karte hain…");
 $$(".page").forEach(pg=>pg.classList.toggle("on",pg.id==="page-"+curPage));
 renderNav();
 ({login:renderLogin,dashboard:renderDashboard,myclass:renderMyClass,courses:renderCourses,tests:renderTests,exam:renderExam,results:renderResults,profile:renderProfile,admin:renderAdmin,admission:renderAdmission}[curPage]||renderDashboard)();
 observeReveals();
}
function pageHead(eyebrow,title,sub){return `<div class="page-head"><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p class="sub">${sub}</p></div>`}

function setLoginBoard(b){loginBoard=b;renderLogin();observeReveals()}
function renderLogin(){
 $("#page-login").innerHTML=`
 <div class="login-wrap"><form class="login-card form" id="studentLogin">
  <img class="login-logo" src="logo.svg" alt="">
  <p class="eyebrow" style="text-align:center">${SYL.session} · CBSE / UP Board</p>
  <h1>${L("विद्यार्थी लॉगिन","Student Login","Student Login")}</h1>
  <p class="sub">${L("अपना नाम, बोर्ड और कक्षा चुनें — आपका डैशबोर्ड आपके नाम से खुलेगा।","Enter your name and choose your board and class — your dashboard will open with your name.","Apna naam, board aur class chunein — dashboard aapke naam se khulega.")}</p>
  <label>${L("बच्चे का पूरा नाम *","Student full name *","Student ka poora naam *")}</label>
  <input id="loginName" required minlength="2" autocomplete="name" value="${esc(profile.name||"")}"
   placeholder="${L("जैसे: राहुल कुमार","Example: Rahul Kumar","Jaise: Rahul Kumar")}">
  <label>${L("बोर्ड चुनें *","Choose board *","Board chunein *")}</label>
  <div class="board-grid">
   <button type="button" class="${loginBoard==="CBSE"?"on":""}" onclick="setLoginBoard('CBSE')">CBSE<small>NCERT · ${SYL.session}</small></button>
   <button type="button" class="${loginBoard==="UP Board"?"on":""}" onclick="setLoginBoard('UP Board')">UP Board<small>UPMSP · ${SYL.session}</small></button>
  </div>
  <label>${L("कक्षा चुनें *","Choose class *","Class chunein *")}</label>
  <select id="loginClass">${CLASSES.map(c=>`<option value="${c}" ${c===profile.cls?"selected":""}>${classLabel(c)}</option>`).join("")}</select>
  <p class="sub" style="margin:4px 0 0">${L("PG मतलब Play Group — छोटे बच्चों की class, Nursery से पहले।","PG means Play Group — the class for small children, before Nursery.","PG matlab Play Group — chhote bachcho ki class, Nursery se pehle.")}</p>
  <label>${L("माध्यम","Medium","Medium")}</label>
  <select id="loginMedium">${["Hindi Medium","English Medium"].map(m=>`<option ${m===profile.medium?"selected":""}>${m}</option>`).join("")}</select>
  <p id="loginError" class="admin-error" role="alert" style="color:#d63f2b"></p>
  <button class="btn primary wide">${L("लॉगिन करके शुरू करें","Login and start","Login karke shuru karein")} →</button>
  <button type="button" class="login-admin-link" onclick="showPage('admin')">${L("अध्यापक / प्रबंधक लॉगिन","Teacher / Admin login","Teacher / Admin login")}</button>
 </form></div>`;
 $("#studentLogin").onsubmit=e=>{
  e.preventDefault();
  const name=$("#loginName").value.trim().replace(/\s+/g," ");
  if(name.length<2){$("#loginError").textContent=L("कृपया बच्चे का नाम लिखें।","Please enter the student name.","Kripya student ka naam likhein.");return}
  profile={name,cls:$("#loginClass").value,board:loginBoard,medium:$("#loginMedium").value,loggedIn:true};
  curClass=profile.cls;store.set("profile",profile);loadUserData();
  curPage="dashboard";render();celebrate();
  toast(L("स्वागत है","Welcome","Swagat hai")+", "+name.split(" ")[0]+" ✓");
 };
}
function studentLogout(){
 profile={...profile,loggedIn:false};store.set("profile",profile);
 exam=null;curPage="login";loginBoard=profile.board;render();
 toast(L("लॉगआउट हो गया","Logged out","Logout ho gaya"));
}
function setBoard(b){
 profile.board=b;loginBoard=b;store.set("profile",profile);loadUserData();render();
 toast(boardName(b)+" "+L("चुना गया","selected","selected"));
}
function boardChips(){
 return `<div class="chips">${BOARDS.map(b=>`<button class="${b===profile.board?"on":""}" onclick="setBoard('${b}')">${boardName(b)}</button>`).join("")}</div>`;
}
function classChips(){
 return `<div class="chips scroll">${CLASSES.map(c=>`<button class="${c===profile.cls?"on":""}" onclick="setMyClass('${c}')">${classLabel(c)}</button>`).join("")}</div>`;
}
function renderDashboard(){
 const p=overallProgress(profile.cls), res=allResults(), last=res[0];
 const upcoming=classTests().find(t=>t.status==="available")||classTests()[0];
 const planSubs=subjectsOf(profile.cls).slice(0,4);
 const plan=planSubs.map((sub,i)=>{
  const nx=nextTopic(profile.cls,sub);
  const topic=nx?(lang==="hi"?nx.chapter[1]:nx.chapter[0]):L("दोहराव","Revision","Revision");
  return ["plan-"+profile.board+"-"+profile.cls+"-"+sub,
   subName(sub)+" — "+topic, ["4:00 PM","4:45 PM","5:30 PM","6:15 PM"][i]];
 });
 const doneCount=plan.filter(([k])=>planDone[k]).length;
 $("#page-dashboard").innerHTML=`
 <div class="greet reveal"><p class="eyebrow">${fmtDate(today)} · ${classLabel(profile.cls)} · ${boardName(profile.board)} · ${mediumName(profile.medium)}</p>
 <h1>${L("नमस्ते","Hello","Namaste")}, ${esc(profile.name.split(" ")[0])} 👋</h1>
 <p class="sub">${L("आज थोड़ी-सी मेहनत, कल बड़ा परिणाम। चलो शुरू करते हैं।","A little effort today, a big result tomorrow. Let’s begin.","Aaj thodi-si mehnat, kal bada result. Chalo shuru karte hain.")}</p></div>

 <article class="hero-erp reveal"><span class="pill lime">${L("पाठ्यक्रम प्रगति","Syllabus progress","Syllabus progress")}</span>
 <h1 style="font-size:30px">${classLabel(profile.cls)} · ${boardName(profile.board)} — ${p.pct}% ${L("पूरा","complete","complete")}</h1>
 <p>${p.done}/${p.total} ${L("टॉपिक पूरे हो गए हैं। ऐसे ही आगे बढ़ते रहो।","topics completed. Keep going.","topics complete ho gaye hain. Aise hi aage badhte raho.")}</p>
 ${progressBar(p.pct)}
 <div class="btn-row"><button class="btn primary" onclick="showPage('courses')">${L("पढ़ाई जारी रखें","Continue learning","Padhai jaari rakhein")}</button>
 <button class="btn outline" onclick="showPage('myclass')">${L("मेरी कक्षा देखें","View My Class","My Class dekhein")}</button></div></article>

 <div class="kpi-row reveal">
  <div class="kpi"><strong>${attempts.length}</strong><small>${L("परीक्षाएँ दीं","tests taken","tests diye")}</small></div>
  <div class="kpi"><strong>${p.done}</strong><small>${L("टॉपिक पूरे","topics done","topics done")}</small></div>
  <div class="kpi"><strong>${last?Math.round(last.score/last.marks*100)+"%":"—"}</strong><small>${L("आखिरी परीक्षा","last test","aakhri test")}</small></div>
  <div class="kpi"><strong>${classTests().filter(t=>t.status==="available").length}</strong><small>${L("परीक्षाएँ उपलब्ध","tests available","tests available")}</small></div>
 </div>

 <div class="section-head"><h2>${L("आज की योजना","Today’s plan","Aaj ka plan")}</h2><span>${doneCount}/${plan.length} ${L("पूरे","done","done")}</span></div>
 <div class="plan reveal">${plan.map(([k,text,when])=>`
  <button class="plan-item ${planDone[k]?"done":""}" onclick="togglePlan('${k}')">
   <span class="check">✓</span><span><strong>${text}</strong></span><span class="when">${when}</span></button>`).join("")}</div>

 <div class="grid2" style="margin-top:26px">
  <article class="info-card reveal"><span class="badge amber">${L("आगामी परीक्षा","Upcoming test","Upcoming test")}</span>
   <h3 style="margin-top:12px">${testTitle(upcoming)}</h3>
   <p class="muted">${upcoming.syllabus.join(", ")}<br>${fmtDate(upcoming.date)} · ${upcoming.duration} min · ${upcoming.marks} ${L("अंक","marks","marks")}</p>
   <button class="btn dark" onclick="showPage('tests')">${L("परीक्षाएँ देखें","View tests","Tests dekhein")}</button></article>
  <article class="progress-card reveal"><div class="ring" style="--p:${p.pct}"><strong>${p.pct}%</strong><small>${profile.cls}</small></div>
   <div><h3>${L("आपकी प्रगति","Your progress","Aapki progress")}</h3>
   <p class="muted">${L("कमज़ोर टॉपिक पर ध्यान दें — परिणाम में दोहराव योजना मिलेगी।","Focus on weak topics — find a revision plan in Results.","Weak topic par dhyan dein — Results mein revision plan milega.")}</p>
   <button class="btn outline" onclick="showPage('results')">${L("परिणाम देखें","View results","Results dekhein")}</button></div></article>
 </div>

 ${notices()[0]?`<article class="announce reveal"><span class="announce-icon"><svg viewBox="0 0 24 24"><path d="M4 11v3l11 4V7L4 11Zm0 0v5a2 2 0 0 0 2 2h1M18 9a4 4 0 0 1 0 7"/></svg></span>
 <div><strong>${L("घोषणा","Announcement","Announcement")}</strong><p>${esc(notices()[0])}</p></div></article>`:""}

 <div class="section-head"><h2>${L("जल्दी पहुँचें","Quick access","Quick access")}</h2></div>
 <div class="quick reveal">
  <button onclick="showPage('tests')"><span class="qic blue"><svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6zM9 13l2 2 4-4"/></svg></span><strong>${L("परीक्षाएँ","Tests","Tests")}</strong><small>${typeName("Weekly")} · ${typeName("Mock")}</small></button>
  <button onclick="showPage('courses')"><span class="qic coral"><svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 1 2-2h13"/></svg></span><strong>${L("पाठ्यक्रम","Syllabus","Syllabus")}</strong><small>${profile.cls}</small></button>
  <button onclick="showPage('results')"><span class="qic lime"><svg viewBox="0 0 24 24"><path d="M5 20V10M12 20V4M19 20v-7"/></svg></span><strong>${L("परिणाम","Results","Results")}</strong><small>${L("अंक और दोहराव","Score & revision","Score aur revision")}</small></button>
  <button onclick="showPage('admission')"><span class="qic navy"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span><strong>${L("प्रवेश","Admission","Admission")}</strong><small>${L("Form भरें","Fill the form","Form bharein")}</small></button>
 </div>`;
}
function togglePlan(k){planDone[k]=!planDone[k];persistUserData();renderDashboard();observeReveals();
 if(planDone[k])toast(L("बहुत बढ़िया! एक काम पूरा ✓","Well done! One task complete ✓","Bahut badhiya! Ek kaam complete ✓"))}

function renderMyClass(){
 const cls=profile.cls, subs=subjectsOf(cls);
 const tt=[["7:00 AM",subs[2]||"Maths"],["7:45 AM",subs[0]],["8:30 AM",subs[1]],["4:00 PM",subs[3]||subs[0]],["5:00 PM",subs[4]||subs[1]],["6:00 PM",L("परीक्षा / शंका समाधान","Test / Doubt session","Test / Doubt session")]];
 $("#page-myclass").innerHTML=`
 ${pageHead(L("मेरी कक्षा","My class","Meri class"),cls+" · "+boardName(profile.board)+" · "+mediumName(profile.medium),
   L("मेरे विषय, प्रगति, गृहकार्य और आगामी परीक्षाएँ — सब एक जगह।","My subjects, progress, homework and upcoming tests — all in one place.","Mere subjects, progress, homework aur upcoming tests — sab ek jagah."))}
 ${boardChips()}${classChips()}
 <div class="kpi-row">
  <div class="kpi"><strong>${overallProgress(cls).pct}%</strong><small>${L("पाठ्यक्रम प्रगति","syllabus progress","syllabus progress")}</small></div>
  <div class="kpi"><strong>${subs.length}</strong><small>${L("मेरे विषय","my subjects","mere subjects")}</small></div>
  <div class="kpi"><strong>${classTests().filter(t=>t.status!=="completed").length}</strong><small>${L("आगामी परीक्षाएँ","upcoming tests","upcoming tests")}</small></div>
  <div class="kpi"><strong>${Math.min(3,subs.length)}</strong><small>${L("आज का गृहकार्य","homework today","aaj ka homework")}</small></div>
 </div>
 <article class="card"><h2>${L("कक्षा अध्यापक","Class teacher","Class teacher")}</h2>
  <p class="teacher"><span class="mini-avatar">M</span> Mohit Sir <span class="muted">· ${L("सुबह 7–9, शाम 4–8 (सोमवार–शनिवार)","7–9 AM, 4–8 PM (Mon–Sat)","Subah 7–9, shaam 4–8 (Mon–Sat)")}</span></p>
  <p class="muted">${L("रविवार: साप्ताहिक परीक्षा","Sunday: Weekly Test","Sunday: Weekly Test")} · ${boardName(profile.board)} · ${SYL.session}</p></article>
 <div class="section-head"><h2>${L("मेरे विषय","My subjects","Mere subjects")}</h2><span>${mediumName(profile.medium)}</span></div>
 <div class="stack">${subs.map(sub=>{const p=courseProgress(cls,sub),col=COLORS[sub]||COLORS.Maths;
  return `<button class="list-row" onclick="showPage('courses');setTimeout(()=>openSyllabus('${cls}','${sub}'),60)">
   <span class="course-badge" style="background:${col[0]};color:${col[1]};width:46px;height:46px;border-radius:14px">${badgeSymbol(sub)}</span>
   <span style="flex:1;min-width:0"><strong>${subName(sub)}</strong><small>${TEACHERS[sub]} · ${p.done}/${p.total} ${L("टॉपिक पूरे","topics done","topics done")}</small>${progressBar(p.pct)}</span>
   <span class="end"><strong>${p.pct}%</strong><small>${L("पाठ्यक्रम देखें ›","View syllabus ›","Syllabus dekhein ›")}</small></span></button>`}).join("")}</div>
 <div class="section-head"><h2>${L("आज की समय-सारणी","Today’s timetable","Aaj ka timetable")}</h2></div>
 <div class="timetable">${tt.map(([time,sub])=>`<div class="tt-row"><span class="time">${time}</span>
  <span><strong>${esc(sub)}</strong><small>${TEACHERS[sub]||"Mohit Sir"}</small></span>
  <span class="badge grey" style="margin-left:auto">45 min</span></div>`).join("")}</div>
 <div class="grid2" style="margin-top:22px">
  <article class="card" style="margin:0"><h2>${L("आज का गृहकार्य","Today’s homework","Aaj ka homework")}</h2>
   <ul>${subs.slice(0,3).map(sub=>{const nx=nextTopic(cls,sub);
     return `<li>${subName(sub)} — ${nx?esc(lang==="hi"?nx.chapter[1]:nx.chapter[0]):L("दोहराव","Revision","Revision")}</li>`}).join("")}</ul></article>
  <article class="card" style="margin:0"><h2>${L("आगामी परीक्षाएँ","Upcoming tests","Upcoming tests")}</h2>
   ${classTests().filter(t=>t.status!=="completed").slice(0,3).map(t=>`
   <div class="up-test"><div><strong>${testTitle(t)}</strong>
    <small>${fmtDate(t.date)} · ${t.duration} ${L("मिनट","minutes","minutes")} · ${t.marks} ${L("अंक","marks","marks")}</small></div>
    ${statusBadge(t.status)}</div>`).join("")}
   <button class="btn primary wide" style="margin-top:12px" onclick="showPage('tests')">${L("सभी परीक्षाएँ देखें","View all tests","Sab tests dekhein")}</button>
   <h3 style="margin-top:18px">${L("सूचनाएँ","Notices","Notices")}</h3>
   <ul>${notices().slice(0,3).map(n=>`<li>${esc(n)}</li>`).join("")}</ul></article>
 </div>`;
}
function setMyClass(c){profile.cls=c;curClass=c;store.set("profile",profile);loadUserData();syllabusSel=null;render();toast(c+" "+L("चुनी गई","selected","selected"))}

function renderCourses(){
 const cls=profile.cls, counts=syllabusCounts(cls);
 const filters=["All","Hindi","English","Maths","Other"];
 let rows=subjectsOf(cls).map(sub=>({cls,sub})).filter(({sub})=>{
   if(courseFilter!=="All"&&sub!==courseFilter&&!(courseFilter==="Other"&&!["Hindi","English","Maths"].includes(sub)))return false;
   const hay=(cls+" "+sub+" "+TEACHERS[sub]).toLowerCase();
   return !courseQuery||hay.includes(courseQuery.toLowerCase());
 });
 $("#page-courses").innerHTML=`
 ${pageHead(cls+" · "+boardName(profile.board)+" · "+mediumName(profile.medium),L("विषय और पाठ्यक्रम","Courses & Syllabus","Courses & Syllabus"),
  L("आपकी कक्षा के विषय, अध्याय और टॉपिक। टॉपिक पर छूकर स्थिति बदलें — बाकी, चल रहा है, हो गया।","Your class subjects, chapters and topics. Tap a topic to change its status — pending, in progress, done.","Aapki class ke subjects, chapters aur topics. Topic par tap karke status badlein — pending, in progress, done."))}
 ${boardChips()}${classChips()}
 <div class="source-note"><strong>${boardName(profile.board)} · ${cls} · ${SYL.session}</strong><br>
 ${profile.board==="CBSE"
  ?L("अध्याय NCERT किताबों व CBSE पाठ्यक्रम 2026-27 के अनुसार हैं।","Chapters follow NCERT textbooks and the CBSE curriculum 2026-27.","Chapters NCERT books aur CBSE curriculum 2026-27 ke hisaab se hain.")
  :L("अध्याय UPMSP (UP Board) पाठ्यक्रम 2026-27 के अनुसार हैं; Class 9-10 गणित/विज्ञान/अंग्रेज़ी NCERT-आधारित हैं, हिंदी UP Board की किताब से है। Class 1-8 में school के हिसाब से NCERT/SCERT किताब चल सकती है — किताब school से confirm करें।","Chapters follow the UPMSP (UP Board) syllabus 2026-27; Class 9-10 Maths/Science/English are NCERT-based, Hindi follows the UP Board book. Classes 1-8 may follow NCERT or SCERT books by school — confirm the book with your school.","Chapters UPMSP (UP Board) syllabus 2026-27 ke hisaab se hain; Class 9-10 Maths/Science/English NCERT-based hain, Hindi UP Board ki book se hai. Class 1-8 mein school ke hisaab se NCERT/SCERT book chal sakti hai — book school se confirm karein.")}</div>
 <article class="card" style="margin-top:0"><h2>${L("पूरा Syllabus — स्थिति","Full syllabus — status","Full syllabus — status")}</h2>
  <div class="kpi-row" style="margin-bottom:0">
   <div class="kpi"><strong>${counts.done}</strong><small>${L("पूरे हुए","Completed","Completed")}</small></div>
   <div class="kpi"><strong>${counts.progress}</strong><small>${L("चल रहे हैं","In progress","In progress")}</small></div>
   <div class="kpi"><strong>${counts.pending}</strong><small>${L("बाकी","Remaining","Remaining")}</small></div>
   <div class="kpi"><strong>${counts.total?Math.round(counts.done/counts.total*100):0}%</strong><small>${L("कुल प्रगति","Overall progress","Overall progress")}</small></div>
  </div>${progressBar(counts.total?Math.round(counts.done/counts.total*100):0,"var(--lime)")}</article>
 <label class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
 <input id="courseSearch" type="search" value="${esc(courseQuery)}" placeholder="${L("विषय या अध्यापक खोजें…","Search subject or teacher…","Subject ya teacher search karein…")}"></label>
 <div class="chips">${filters.map(f=>`<button class="${courseFilter===f?"on":""}" onclick="courseFilter='${f}';renderCourses();observeReveals()">${f==="All"?L("सभी विषय","All subjects","Sab subjects"):f==="Other"?L("बाकी विषय","Other subjects","Baaki subjects"):subName(f)}</button>`).join("")}</div>
 <div class="course-list">${rows.map(({cls,sub})=>{
   const p=courseProgress(cls,sub),nx=nextTopic(cls,sub),col=COLORS[sub]||COLORS.Maths;
   return `<button class="course" onclick="openSyllabus('${cls}','${sub}')">
    <span class="course-badge" style="background:${col[0]};color:${col[1]}">${badgeSymbol(sub)}</span>
    <span class="course-main"><h3>${subName(sub)} · ${cls}</h3>
    <p>${TEACHERS[sub]}${bookFor(cls,sub)?" · "+esc(bookFor(cls,sub)):""} · ${boardName(profile.board)}</p>${progressBar(p.pct)}
    <span class="next-lesson">${nx?L("अगला टॉपिक","Next topic","Agla topic")+": "+esc(lang==="hi"?nx.topic[1]:nx.topic[0]):L("सभी टॉपिक पूरे ✓","All topics complete ✓","Sab topics complete ✓")}</span></span>
    <span class="course-side"><strong>${p.pct}%</strong><span>${p.done}/${p.total}</span></span></button>`}).join("")}</div>
 ${rows.length?"":`<div class="empty"><span>⌕</span><h3>${L("कुछ नहीं मिला","Nothing found","Kuch nahi mila")}</h3><p>${L("दूसरा विषय लिखकर देखें, जैसे गणित या हिंदी।","Try another subject, like Maths or Hindi.","Doosra subject likhkar dekhein, jaise Maths ya Hindi.")}</p></div>`}
 <div id="syllabusBox"></div>`;
 const inp=$("#courseSearch");
 inp.addEventListener("input",()=>{courseQuery=inp.value;const pos=inp.selectionStart;renderCourses();const n=$("#courseSearch");n.focus();n.setSelectionRange(pos,pos)});
 if(syllabusSel&&syllabusSel.cls===cls)renderSyllabus(false);
}
let syllabusSel=null;
function openSyllabus(cls,sub){syllabusSel={cls,sub};openChapter=0;renderSyllabus(true)}
function renderSyllabus(scroll){
 const box=$("#syllabusBox");if(!box||!syllabusSel)return;
 const {cls,sub}=syllabusSel,p=courseProgress(cls,sub),chs=chaptersFor(cls,sub);
 box.innerHTML=`<div class="section-head"><h2>${subName(sub)} · ${cls} · ${boardName(profile.board)} — ${L("पाठ्यक्रम","Syllabus","Syllabus")}</h2><span>${p.done}/${p.total} · ${p.pct}%</span></div>
 ${progressBar(p.pct)}
 <div style="height:14px"></div>
 ${chs.map((ch,ci)=>{
  const topics=ch.slice(2),done=topics.filter((_,ti)=>topicDone(cls,sub,ci,ti)).length;
  return `<div class="chapter ${openChapter===ci?"open":""}">
   <button class="chapter-head" onclick="openChapter=openChapter===${ci}?null:${ci};renderSyllabus(false)">
    <span class="num">${ci+1}</span>
    <span><strong>${esc(lang==="hi"?ch[1]:ch[0])}</strong>
    <small>${done}/${topics.length} ${L("टॉपिक पूरे","topics done","topics done")} · ${TEACHERS[sub]}</small></span>
    <span class="chev">›</span></button>
   <div class="chapter-body">${topics.map((tp,ti)=>{const st=topicStatus(cls,sub,ci,ti);
    return `<button class="topic ${st==="done"?"done":""}" onclick="toggleTopic('${cls}','${sub}',${ci},${ti})">
     <span class="check">${st==="done"?"✓":st==="progress"?"◐":""}</span><span>${esc(lang==="hi"?tp[1]:tp[0])}</span>
     <span class="badge ${st==="done"?"green":st==="progress"?"amber":"grey"}" style="margin-left:auto">${st==="done"?L("हो गया","Completed","Completed"):st==="progress"?L("चल रहा है","In progress","In progress"):L("बाकी","Remaining","Remaining")}</span>
    </button>`}).join("")}
    <div class="btn-row">
     <button class="btn outline" onclick="openResource('${cls}','${sub}',${ci},'notes')">📝 ${L("अध्याय नोट्स","Chapter notes","Chapter notes")}</button>
     <button class="btn outline" onclick="openResource('${cls}','${sub}',${ci},'practice')">✎ ${L("अभ्यास पत्र","Practice sheet","Practice sheet")}</button>
    </div></div></div>`}).join("")}`;
 if(scroll)box.scrollIntoView({behavior:"smooth",block:"start"});
}
function toggleTopic(cls,sub,ci,ti){
 const k=topicKey(cls,sub,ci,ti),st=topicStatus(cls,sub,ci,ti);
 if(st==="pending"){doneTopics[k]=false;progressTopics[k]=true;toast(L("टॉपिक शुरू — चल रहा है ◐","Topic started — in progress ◐","Topic shuru — in progress ◐"))}
 else if(st==="progress"){doneTopics[k]=true;progressTopics[k]=false;toast(L("टॉपिक पूरा ✓ बहुत बढ़िया!","Topic complete ✓ Well done!","Topic complete ✓ Bahut badhiya!"))}
 else{doneTopics[k]=false;progressTopics[k]=false;toast(L("टॉपिक फिर से बाकी में डाल दिया","Topic moved back to remaining","Topic phir se remaining mein daal diya"))}
 persistUserData();
 renderCourses();observeReveals();
 if(doneTopics[k]&&courseProgress(cls,sub).pct===100)celebrate();
}
function openResource(cls,sub,ci,kind){
 const ch=chaptersFor(cls,sub)[ci];if(!ch)return;
 const title=lang==="hi"?ch[1]:ch[0],topics=ch.slice(2).map(tp=>lang==="hi"?tp[1]:tp[0]);
 openModal(`<p class="eyebrow">${cls} · ${sub}</p><h2>${esc(title)}</h2>
 <p class="muted">${kind==="notes"
   ?L("पढ़ने के लिए मुख्य बिंदु:","Key points to study:","Padhne ke liye main points:")
   :L("घर पर अभ्यास के लिए:","For practice at home:","Ghar par practice ke liye:")}</p>
 <ul>${topics.map(tp=>`<li><strong>${esc(tp)}</strong> — ${kind==="notes"
   ?L("पहले किताब से पढ़ें, फिर अपने शब्दों में लिखें।","read from the book first, then write in your own words.","pehle book se padhein, phir apne shabdon mein likhein.")
   :L("इस टॉपिक के 5 सवाल कॉपी में हल करें।","solve 5 questions from this topic in your notebook.","is topic ke 5 sawal copy mein solve karein.")}</li>`).join("")}</ul>
 <p class="muted small">${TEACHERS[sub]} · ${L("शंका हो तो कक्षा में पूछें।","Ask in class if you have a doubt.","Doubt ho to class mein poochhein.")}</p>
 <button class="btn primary wide" onclick="closeModal()">${L("समझ गया","Got it","Samajh gaya")}</button>`);
}

function statusBadge(s){
 return s==="available"?`<span class="badge green">${L("उपलब्ध","Available","Available")}</span>`
 :s==="upcoming"?`<span class="badge amber">${L("आगामी","Upcoming","Upcoming")}</span>`
 :`<span class="badge grey">${L("पूरा हुआ","Completed","Completed")}</span>`;
}
let testFilter="All";
function renderTests(){
 const types=["All","Weekly","Monthly","Early","Practice","Mock"];
 const list=classTests().filter(t=>testFilter==="All"||t.type===testFilter);
 $("#page-tests").innerHTML=`
 ${pageHead(profile.cls+" · "+boardName(profile.board)+" · Weekly · Monthly · Early · Practice · Mock",L("परीक्षाएँ","Tests","Tests"),
  L("हर परीक्षा का विषय, पाठ्यक्रम, समय, अंक और तारीख़ नीचे है। उपलब्ध परीक्षा अभी दे सकते हैं।","Each test shows subject, syllabus, duration, marks and date. Available tests can be taken now.","Har test ka subject, syllabus, time, marks aur date neeche hai. Available test abhi de sakte hain."))}
 <div class="chips scroll">${types.map(f=>`<button class="${testFilter===f?"on":""}" onclick="testFilter='${f}';renderTests();observeReveals()">${f==="All"?L("सभी परीक्षाएँ","All tests","Sab tests"):typeName(f)}</button>`).join("")}</div>
 <div class="stack">${list.map(t=>{const hist=testAttempts(t.id),lastAtt=hist[0];
  return `
  <article class="test-card2 reveal">
   <div style="display:flex;align-items:center;gap:10px"><h3 style="margin:0">${testTitle(t)}</h3><span style="margin-left:auto">${statusBadge(t.status)}</span></div>
   <div class="test-meta">
    <span><small>${L("Class · Subject","Class · Subject","Class · Subject")}</small>${t.cls} · ${boardName(t.board||profile.board)} · ${subName(t.subject)}</span>
    <span><small>${L("तारीख़","Date","Date")}</small>${fmtDate(t.date)}</span>
    <span><small>${L("समय","Duration","Duration")}</small>${t.duration} ${L("मिनट","minutes","minutes")}</span>
    <span><small>${L("कुल अंक","Total marks","Total marks")}</small>${t.marks} · ${questionsFor(t.subject,t.cls,t.board||profile.board).length} ${L("सवाल","questions","questions")}</span>
    <span style="grid-column:1/-1"><small>Syllabus</small>${t.syllabus.join(", ")}</span>
    <span style="grid-column:1/-1"><small>${L("पिछले प्रयास","Attempt history","Attempt history")}</small>${hist.length
      ?hist.length+" "+L("बार दिया","attempt(s)","attempt(s)")+" · "+L("आखिरी अंक","last score","last score")+" "+lastAtt.score+"/"+lastAtt.marks+" · "+fmtDate(new Date(lastAtt.date))
      :L("अभी तक नहीं दिया","Not attempted yet","Abhi tak nahi diya")}</span>
   </div>
   ${t.status==="available"?`<button class="btn primary wide" onclick="startExam('${t.id}')">${hist.length?L("फिर से परीक्षा दें","Retake test","Phir se test dein"):L("परीक्षा शुरू करें","Start test","Test shuru karein")}</button>`
    :t.status==="completed"?`<button class="btn outline wide" onclick="showPage('results')">${L("परिणाम देखें","View result","Result dekhein")}</button>`
    :`<button class="btn outline wide" disabled style="opacity:.55">${L("तारीख़ पर उपलब्ध होगा","Available on the date","Date par available hoga")}</button>`}
  </article>`}).join("")}</div>
 ${list.length?"":`<div class="empty"><span>✎</span><h3>${L("इस प्रकार की परीक्षा नहीं है","No test of this type","Is type ka test nahi hai")}</h3><p>${L("ऊपर से दूसरा प्रकार चुनें।","Pick another type above.","Upar se doosra type chunein.")}</p></div>`}`;
}
function saveExamDraft(){
 if(!exam||exam.submitted)return;
 store.set("examDraft",{testId:exam.test.id,answers:exam.answers,review:[...exam.review],
  current:exam.current,deadline:Date.now()+exam.secs*1000,savedAt:Date.now()});
 const el=$("#saveStatus");
 if(el)el.textContent=L("जवाब सहेजे गए ✓","Answers saved ✓","Jawab save ho gaye ✓");
}
function startExam(id){
 const t=findTest(id);if(!t)return;
 const qs=questionsFor(t.subject,t.cls,t.board||profile.board);
 const draft=store.get("examDraft",null);
 if(draft&&draft.testId===t.id&&Array.isArray(draft.answers)&&draft.answers.length===qs.length){
  const left=Math.round((draft.deadline-Date.now())/1000);
  exam={test:t,questions:qs,answers:draft.answers,review:new Set(draft.review||[]),
   current:Math.min(draft.current||0,qs.length-1),secs:Math.max(1,left),submitted:false,resumed:true};
 }else{
  exam={test:t,questions:qs,answers:Array(qs.length).fill(-1),review:new Set(),current:0,secs:t.duration*60,submitted:false};
 }
 saveExamDraft();
 curPage="exam";
 $$(".page").forEach(p=>p.classList.toggle("on",p.id==="page-exam"));
 window.scrollTo({top:0});
 renderNav();renderExam();
 clearInterval(examTimer);
 examTimer=setInterval(()=>{if(!exam||exam.submitted)return;exam.secs--;
   const el=$("#examTimer");if(el){el.textContent=fmtClock(exam.secs);el.classList.toggle("low",exam.secs<=60)}
   const ct=$("#confirmTimer");if(ct)ct.textContent=fmtClock(exam.secs);
   if(exam.secs<=0)submitExam(true);},1000);
}
function fmtClock(s){s=Math.max(0,s);return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")}
function stopExam(){clearInterval(examTimer);exam=null}
function renderExam(){
 const box=$("#page-exam");
 if(!exam){box.innerHTML=`<div class="empty"><span>✎</span><h3>${L("कोई परीक्षा चल नहीं रही","No test in progress","Koi test chal nahi raha")}</h3>
  <p><button class="btn primary" onclick="showPage('tests')">${L("परीक्षाएँ देखें","View tests","Tests dekhein")}</button></p></div>`;return}
 const {test:t,questions:qs,current:i}=exam,q=qs[i];
 const answered=exam.answers.filter(a=>a>=0).length;
 box.innerHTML=`
 <div class="exam-top"><div><strong>${testTitle(t)}</strong>
  <div class="muted small">${L("सवाल","Question","Question")} ${i+1}/${qs.length} · ${answered} ${L("उत्तर दिए","answered","answered")} · ${qs.length-answered} ${L("बाकी","left","baaki")}</div>
  <div class="save-status" id="saveStatus">${exam.resumed?L("पिछले जवाब वापस लाए गए ✓","Previous answers restored ✓","Pichhle jawab wapas laaye gaye ✓"):L("जवाब अपने आप सहेजे जाते हैं","Answers save automatically","Jawab apne aap save hote hain")}</div></div>
  <div class="exam-timer ${exam.secs<=60?"low":""}" id="examTimer">${fmtClock(exam.secs)}</div></div>
 ${progressBar(Math.round(answered/qs.length*100))}
 <article class="card"><span class="pill">${esc(q[0])}</span>
  <p class="q-text">${i+1}. ${esc(lang==="hi"?q[1]:lang==="en"?q[2]:q[3])}</p>
  ${q[4].map((opt,oi)=>`<button class="opt ${exam.answers[i]===oi?"sel":""}" onclick="pickAnswer(${oi})"><b>${"ABCD"[oi]}</b><span>${esc(opt)}</span></button>`).join("")}
  <div class="btn-row">
   <button class="btn outline" onclick="clearAnswer()">${L("उत्तर हटाएँ","Clear answer","Answer hatayein")}</button>
   <button class="btn ${exam.review.has(i)?"coral":"outline"}" onclick="toggleReview()">${exam.review.has(i)?"★ ":"☆ "}${L("दोहराव के लिए चिह्नित करें","Mark for review","Review ke liye mark")}</button>
  </div></article>
 <div class="btn-row">
  <button class="btn outline grow" ${i===0?"disabled style='opacity:.5'":""} onclick="gotoQ(${i-1})">← ${L("पिछला","Previous","Previous")}</button>
  ${i<qs.length-1?`<button class="btn primary grow" onclick="gotoQ(${i+1})">${L("अगला","Next","Next")} →</button>`
   :`<button class="btn primary grow" onclick="confirmSubmit()">${L("जमा करें","Submit","Submit karein")}</button>`}
 </div>
 <article class="card"><h2>${L("प्रश्न सूची","Question palette","Question palette")}</h2>
  <div class="palette">${qs.map((_,qi)=>`<button class="${exam.answers[qi]>=0?"answered":""} ${exam.review.has(qi)?"review":""} ${qi===i?"current":""}" onclick="gotoQ(${qi})">${qi+1}</button>`).join("")}</div>
  <div class="legend"><span><i class="a"></i>${L("उत्तर दिया","Answered","Answered")}</span>
  <span><i class="r"></i>${L("दोहराव","Review","Review")}</span>
  <span><i></i>${L("बाकी","Not answered","Not answered")}</span></div>
  <button class="btn coral wide" style="margin-top:18px" onclick="confirmSubmit()">${L("परीक्षा जमा करें","Submit test","Test submit karein")}</button>
 </article>`;
}
function pickAnswer(oi){exam.answers[exam.current]=oi;saveExamDraft();renderExam();saveExamDraft()}
function clearAnswer(){exam.answers[exam.current]=-1;saveExamDraft();renderExam();saveExamDraft()}
function toggleReview(){exam.review.has(exam.current)?exam.review.delete(exam.current):exam.review.add(exam.current);saveExamDraft();renderExam();saveExamDraft()}
function gotoQ(i){if(i<0||i>=exam.questions.length)return;exam.current=i;saveExamDraft();renderExam();saveExamDraft();window.scrollTo({top:0,behavior:"smooth"})}
function openModal(html){$("#modalCard").innerHTML=html;$("#modal").hidden=false}
function closeModal(){$("#modal").hidden=true}
$("#modal").addEventListener("click",e=>{if(e.target.id==="modal")closeModal()});
function confirmSubmit(){
 const total=exam.questions.length,answered=exam.answers.filter(a=>a>=0).length;
 openModal(`<h2>${L("परीक्षा जमा करें?","Submit the test?","Test submit karein?")}</h2>
 <div class="test-meta">
  <span><small>${L("कुल सवाल","Total questions","Total questions")}</small>${total}</span>
  <span><small>${L("उत्तर दिए","Answered","Answered")}</small>${answered}</span>
  <span><small>${L("उत्तर नहीं दिए","Unanswered","Jawab nahi diye")}</small>${total-answered}</span>
  <span><small>${L("दोहराव के लिए चिह्नित","Marked for review","Review ke liye mark")}</small>${exam.review.size}</span>
  <span><small>${L("बचा समय","Time left","Bacha time")}</small><span id="confirmTimer">${fmtClock(exam.secs)}</span></span>
  <span><small>${L("जवाब सहेजना","Answer saving","Answer saving")}</small>${L("सभी जवाब सहेजे गए ✓","All answers saved ✓","Sab jawab save ho gaye ✓")}</span>
 </div>
 ${total-answered?`<p class="confirm-warn">${L("ध्यान दें:","Note:","Dhyan dein:")} ${total-answered} ${L("सवाल बिना उत्तर के हैं।","question(s) are unanswered.","sawal bina jawab ke hain.")}</p>`:""}
 <p class="muted">${L("जमा करने के बाद जवाब बदले नहीं जा सकेंगे।","Answers cannot be changed after submitting.","Submit ke baad jawab badle nahi ja sakenge.")}</p>
 <div class="btn-row"><button class="btn outline grow" onclick="closeModal()">${L("वापस जाएँ","Go back","Wapas jayein")}</button>
 <button class="btn primary grow" onclick="closeModal();submitExam(false)">${L("हाँ, जमा करें","Yes, submit","Haan, submit karein")}</button></div>`);
}
function submitExam(auto){
 if(!exam||exam.submitted)return;
 exam.submitted=true;clearInterval(examTimer);
 const t=exam.test,qs=exam.questions;
 let correct=0;const topics={};
 qs.forEach((q,i)=>{const topic=q[0];topics[topic]=topics[topic]||[0,0];topics[topic][1]++;
   if(exam.answers[i]===q[5]){correct++;topics[topic][0]++}});
 const score=Math.round(correct/qs.length*t.marks);
 const review=qs.map((q,i)=>({topic:q[0],q:[q[1],q[2],q[3]],options:q[4],your:exam.answers[i],correct:q[5]}));
 const attempt={id:"att-"+Date.now(),testId:t.id,cls:t.cls,board:t.board||profile.board,student:profile.name,type:t.type,subject:t.subject,date:new Date().toISOString(),
   score,marks:t.marks,correct,total:qs.length,topics,review};
 attempts.unshift(attempt);persistUserData();store.set("examDraft",null);
 selectedResult=attempt.id;exam=null;
 curPage="results";
 $$(".page").forEach(p=>p.classList.toggle("on",p.id==="page-results"));
 window.scrollTo({top:0});renderNav();renderResults();observeReveals();
 celebrate();
 toast(auto?L("समय पूरा — परीक्षा जमा हो गई","Time up — test submitted","Time up — test submit ho gaya")
           :L("परीक्षा जमा हो गई ✓","Test submitted ✓","Test submit ho gaya ✓"));
}

function renderResults(){
 const res=allResults();
 const sel=res.find(r=>r.id===selectedResult)||res[0];
 if(!sel){$("#page-results").innerHTML=pageHead("Results",L("परिणाम","Results","Results"),"")+
  `<div class="empty"><span>▥</span><h3>${L("अभी कोई परिणाम नहीं","No results yet","Abhi koi result nahi")}</h3>
   <p>${L("एक परीक्षा दें, परिणाम यहाँ दिखेगा।","Take a test and your result will appear here.","Ek test dein, result yahan dikhega.")}</p>
   <p><button class="btn primary" onclick="showPage('tests')">${L("परीक्षा दें","Take a test","Test dein")}</button></p></div>`;return}
 const pct=Math.round(sel.score/sel.marks*100);
 const topicRows=Object.entries(sel.topics).map(([topic,[c,t]])=>({topic,c,t,p:t?Math.round(c/t*100):0}))
   .sort((a,b)=>b.p-a.p);
 const strong=topicRows.filter(r=>r.p>=70),weak=topicRows.filter(r=>r.p<70);
 $("#page-results").innerHTML=`
 ${pageHead(L("अंक, विषयवार विश्लेषण और दोहराव","Score, topic-wise analysis and revision","Score, topic-wise analysis aur revision"),
  L("परिणाम","Results","Results"),
  L("कहाँ मज़बूत हो और कहाँ दोहराव चाहिए — साफ़-साफ़।","See where you are strong and where revision is needed.","Kahan strong ho aur kahan revision chahiye — saaf-saaf."))}
 <div class="chips scroll">${res.map(r=>`<button class="${r.id===sel.id?"on":""}" onclick="selectedResult='${r.id}';renderResults();observeReveals()">${typeName(r.type)} · ${subName(r.subject)} · ${Math.round(r.score/r.marks*100)}%</button>`).join("")}</div>
 <article class="score-hero reveal"><span class="pill lime">${testTitle(sel)}</span>
  <div class="big">${sel.score}<span style="font-size:26px;color:#c6d3ea">/${sel.marks}</span></div>
  <p>${pct}% · ${sel.correct}/${sel.total} ${L("सवाल सही","questions correct","questions correct")} · ${fmtDate(new Date(sel.date))}</p>
  <p><strong>${pct>=80?L("शानदार! ऐसे ही जारी रखो 🎉","Excellent! Keep it up 🎉","Shandaar! Aise hi jaari rakho 🎉")
    :pct>=60?L("अच्छा किया! थोड़ा दोहराव और पक्का हो जाएगा।","Good work! A little revision will make it solid.","Achha kiya! Thoda revision aur pakka ho jayega.")
    :L("कोई बात नहीं — नीचे दोहराव योजना है, वहीं से शुरू करो।","No worries — start with the revision plan below.","Koi baat nahi — neeche revision plan hai, wahin se shuru karo.")}</strong></p>
 </article>
 <article class="card"><h2>${L("विषयवार प्रदर्शन","Topic-wise performance","Topic-wise performance")}</h2>
  ${topicRows.map(r=>`<div class="topic-bar"><div class="row"><strong>${esc(r.topic)}</strong>
   <span>${r.c}/${r.t} · ${r.p}% <span class="badge ${r.p>=70?"green":r.p>=40?"amber":"coral"}">${r.p>=70?L("मजबूत","Strong","Strong"):r.p>=40?L("ठीक","Average","Average"):L("कमज़ोर","Weak","Weak")}</span></span></div>
   ${progressBar(r.p,r.p>=70?"var(--lime)":r.p>=40?"#f2c94c":"var(--coral)")}</div>`).join("")}
 </article>
 <div class="grid2">
  <article class="card" style="margin:0"><h2>💪 ${L("मज़बूत विषय","Strong topics","Strong topics")}</h2>
   ${strong.length?`<ul>${strong.map(r=>`<li>${esc(r.topic)} — ${r.p}%</li>`).join("")}</ul>`
    :`<p class="muted">${L("इस परीक्षा में कोई टॉपिक 70% से ऊपर नहीं गया।","No topic crossed 70% in this test.","Is test mein koi topic 70% se upar nahi gaya.")}</p>`}</article>
  <article class="card" style="margin:0"><h2>🎯 ${L("दोहराव योजना","Revision plan","Revision plan")}</h2>
   ${weak.length?`<ul>${weak.map(r=>`<li><strong>${esc(r.topic)}</strong> — ${L("पहले नोट्स पढ़ें, फिर 10 अभ्यास सवाल करें।","read the notes first, then do 10 practice questions.","pehle notes padhein, phir 10 practice questions karein.")}</li>`).join("")}</ul>
    <button class="btn primary" onclick="showPage('courses')">${L("पाठ्यक्रम में दोहराव करें","Revise from syllabus","Syllabus mein revision karein")}</button>`
    :`<p>${L("सभी टॉपिक मज़बूत हैं। अब मॉक परीक्षा देकर तैयारी परखें।","All topics are strong. Take a Mock Test to check your preparation.","Sab topics strong hain. Ab Mock Test dekar taiyari parkhein.")}</p>
    <button class="btn primary" onclick="showPage('tests')">${L("मॉक परीक्षा दें","Take Mock Test","Mock Test dein")}</button>`}</article>
 </div>
 <article class="card"><h2>${L("जवाबों की समीक्षा","Answer review","Answer review")}</h2>
  ${sel.review?sel.review.map((r,i)=>{const ok=r.your===r.correct;
   return `<div class="topic-bar"><p class="q-text" style="font-size:16px;margin:4px 0 8px">${i+1}. ${esc(lang==="hi"?r.q[0]:lang==="en"?r.q[1]:r.q[2])}
    <span class="badge ${ok?"green":r.your<0?"grey":"coral"}">${ok?L("सही ✓","Correct ✓","Correct ✓"):r.your<0?L("छोड़ा","Skipped","Skipped"):L("गलत ✗","Wrong ✗","Wrong ✗")}</span></p>
   <p class="muted" style="margin:2px 0">${L("आपका जवाब","Your answer","Aapka jawab")}: <strong>${r.your>=0?esc(r.options[r.your]):"—"}</strong></p>
   ${ok?"":`<p style="margin:2px 0">${L("सही जवाब","Correct answer","Sahi jawab")}: <strong>${esc(r.options[r.correct])}</strong></p>`}
   <p class="muted small" style="margin:2px 0">${L("टॉपिक","Topic","Topic")}: ${esc(r.topic)} · ${L("दोहराव: इस टॉपिक के नोट्स पढ़ें और 5 अभ्यास सवाल करें।","Revision: read this topic's notes and do 5 practice questions.","Revision: is topic ke notes padhein aur 5 practice questions karein.")}</p></div>`}).join("")
  :`<p class="muted">${L("इस पुराने result की जवाब-समीक्षा उपलब्ध नहीं है। नया test देने पर हर जवाब यहाँ दिखेगा।","Answer review is not available for this older result. Take a new test and every answer will show here.","Is purane result ki answer review available nahi hai. Naya test dene par har jawab yahan dikhega.")}</p>`}
 </article>
 <div class="section-head"><h2>${L("पिछले परिणाम","Past results","Pichhle results")}</h2></div>
 <div class="stack">${res.map(r=>`<button class="list-row" onclick="selectedResult='${r.id}';renderResults();window.scrollTo({top:0,behavior:'smooth'})">
   <span><strong>${testTitle(r)}</strong><small>${fmtDate(new Date(r.date))} · ${r.correct}/${r.total} ${L("सही","correct","correct")}</small></span>
   <span class="end"><strong>${r.score}/${r.marks}</strong><small>${Math.round(r.score/r.marks*100)}%</small></span></button>`).join("")}</div>`;
}

function renderProfile(){
 const p=overallProgress(profile.cls),res=allResults(),last=res[0];
 $("#page-profile").innerHTML=`
 <div class="profile-head reveal"><span class="big-avatar">${esc((profile.name||"S").trim()[0].toUpperCase())}</span>
 <div><h1>${esc(profile.name)}</h1><p class="muted">${profile.cls} · ${boardName(profile.board)} · ${mediumName(profile.medium)} · Mohit Teaching Institute</p></div></div>
 <div class="stat-row reveal">
  <article><strong>${attempts.length}</strong><small>${L("परीक्षाएँ दीं","tests taken","tests diye")}</small></article>
  <article><strong>${p.done}/${p.total}</strong><small>${L("टॉपिक पूरे","topics done","topics done")}</small></article>
  <article><strong>${last?Math.round(last.score/last.marks*100)+"%":"—"}</strong><small>${L("आखिरी परीक्षा","last test","aakhri test")}</small></article>
 </div>
 <article class="card"><h2>${L("विषय प्रगति","Course progress","Course progress")}</h2>
  ${subjectsOf(profile.cls).map(sub=>{const cp=courseProgress(profile.cls,sub);
   return `<div class="profile-course"><div class="row"><strong>${subName(sub)}</strong><span>${cp.done}/${cp.total} · ${cp.pct}%</span></div>${progressBar(cp.pct)}</div>`}).join("")}
 </article>
 <article class="card form"><h2>${L("सेटिंग","Settings","Settings")}</h2>
  <label>${L("आपका नाम","Your name","Aapka naam")}</label><input id="setName" value="${esc(profile.name)}" autocomplete="name">
  <label>${L("बोर्ड","Board","Board")}</label><select id="setBoard">${BOARDS.map(b=>`<option value="${b}" ${b===profile.board?"selected":""}>${boardName(b)}</option>`).join("")}</select>
  <label>${L("कक्षा","Class","Class")}</label><select id="setClass">${CLASSES.map(c=>`<option value="${c}" ${c===profile.cls?"selected":""}>${classLabel(c)}</option>`).join("")}</select>
  <label>${L("माध्यम","Medium","Medium")}</label><select id="setMedium">${["Hindi Medium","English Medium"].map(m=>`<option ${m===profile.medium?"selected":""}>${m}</option>`).join("")}</select>
  <label>${L("भाषा","Language","Bhasha")}</label>
  <select id="setLang">
   <option value="hi" ${lang==="hi"?"selected":""}>हिंदी</option>
   <option value="en" ${lang==="en"?"selected":""}>English</option>
   <option value="hg" ${lang==="hg"?"selected":""}>Hinglish</option></select>
  <button class="btn primary" onclick="saveSettings()">${L("सहेजें","Save","Save karein")}</button>
  <div class="settings-links">
   <button onclick="showPage('admission')">${L("प्रवेश फ़ॉर्म","Admission form","Admission form")}</button>
   <button onclick="showPage('admin')">${L("अध्यापक / प्रबंधक","Teacher / Admin","Teacher / Admin")}</button>
   <button onclick="studentLogout()">${L("लॉगआउट / विद्यार्थी बदलें","Logout / change student","Logout / student badlein")}</button>
   <button id="installBtn2" ${deferredPrompt&&!appInstalled()?"":"hidden"} onclick="installApp()">${L("ऐप इंस्टॉल करें","Install the app","App install karein")}</button>
  </div></article>
 <footer class="foot">Mohit Teaching Institute · PG – Class 10 · CBSE / UP Board · ${SYL.session}</footer>`;
}
function saveSettings(){
 profile={name:$("#setName").value.trim()||profile.name,cls:$("#setClass").value,board:$("#setBoard").value,medium:$("#setMedium").value,loggedIn:true};
 curClass=profile.cls;store.set("profile",profile);loadUserData();
 const nl=$("#setLang").value;
 if(nl!==lang){lang=nl;store.set("lang",lang)}
 render();toast(L("सेटिंग सहेज गई ✓","Settings saved ✓","Settings save ho gayin ✓"));
}

/* Admin panel — student layout se alag dark management layout (localStorage) */
function adminStudents(){return store.get("students",[])}
function adminFees(){return store.get("feePayments",[])}
function classFee(cls,student){
 if(student&&Number(student.fee)>=0&&student.fee!=="")return Number(student.fee)||0;
 const n=classNum(cls);return n<=5?500:n<=8?700:1000;
}
function adminAuthed(){return sessionStorage.getItem("mti-admin")==="1"}
async function adminLogout(){
 sessionStorage.removeItem("mti-admin");adminTab="overview";
 try{if(window.MTI_BACKEND&&MTI_BACKEND.enabled)await MTI_BACKEND.signOut()}catch(e){}
 render();toast(L("Admin logout हो गया","Admin logged out","Admin logout ho gaya"));
}
function adminGo(tab){adminTab=tab;renderAdmin();observeReveals();window.scrollTo({top:0,behavior:"smooth"})}
function money(n){return "₹"+Number(n||0).toLocaleString("en-IN")}
const ADMIN_TABS=[
 ["overview","M4 11 12 4l8 7M6 9.5V20h12V9.5",()=>L("डैशबोर्ड","Overview","Overview")],
 ["students","M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm13 10v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",()=>L("विद्यार्थी","Students","Students")],
 ["fees","M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M7 15h4",()=>L("फ़ीस","Fees","Fees")],
 ["attendance","M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11",()=>L("हाज़िरी","Attendance","Attendance")],
 ["tests","M6 3h9l4 4v14H6zM9 13l2 2 4-4",()=>L("परीक्षाएँ","Tests","Tests")],
 ["notices","M3 11l14-5v12L3 13zM7 13v5a2 2 0 0 0 4 0v-4",()=>L("सूचनाएँ","Notices","Notices")],
 ["results","M5 20V10M12 20V4M19 20v-7",()=>L("परिणाम","Results","Results")]
];
function adminShell(content){
 return `<div class="admin-shell">
  <aside class="admin-side">
   <div class="admin-id"><img src="logo.svg" alt="" width="48" height="48">
    <div><strong>Mohit Sir</strong><small>${L("प्रबंधक","Administrator","Administrator")}</small></div>
    <span class="admin-live">${L("लाइव","Live","Live")}</span></div>
   <nav class="admin-nav" aria-label="Admin">${ADMIN_TABS.map(([id,path,label])=>
    `<button class="${adminTab===id?"on":""}" onclick="adminGo('${id}')"><svg viewBox="0 0 24 24"><path d="${path}"/></svg><span>${label()}</span></button>`).join("")}</nav>
   <div class="admin-side-foot">
    <button onclick="showPage('dashboard')">← ${L("विद्यार्थी ऐप","Student app","Student app")}</button>
    <button class="admin-logout" onclick="adminLogout()">${L("लॉगआउट","Logout","Logout")}</button>
   </div>
  </aside>
  <div class="admin-main">${content}</div>
 </div>`;
}
function adminHead(title,sub,action=""){
 return `<div class="admin-head"><div><p class="eyebrow">${L("प्रबंधक पैनल","Admin Panel","Admin Panel")} · ${fmtDate(today)}</p>
 <h1>${title}</h1><p class="sub">${sub}</p></div>${action}</div>`;
}
function renderAdmin(){
 const page=$("#page-admin");
 if(!adminAuthed()){
  const backendOn=!!(window.MTI_BACKEND&&MTI_BACKEND.enabled);
  page.innerHTML=`<div class="admin-login-wrap">
   <button class="back" onclick="showPage(profile.loggedIn?'profile':'login')">← ${L("वापस","Back","Wapas")}</button>
   <form class="admin-login" id="adminLogin">
    <img class="admin-login-logo" src="logo.svg" alt="" width="76" height="76">
    <span class="pill lime">${L("केवल प्रबंधक के लिए","Admin only","Admin only")}</span>
    <h1>${L("प्रबंधक लॉगिन","Admin Login","Admin Login")}</h1>
    <p>${L("सिर्फ़ institute के admin email से पैनल खुलेगा। कोई और अपना PIN बनाकर admin नहीं बन सकता।","Only the institute admin email can open this panel. Nobody else can create a PIN and become admin.","Sirf institute ke admin email se panel khulega. Koi aur apna PIN banakar admin nahi ban sakta.")}</p>
    <label>Admin Email</label>
    <input id="adminEmail" type="email" autocomplete="username" required placeholder="admin@example.com">
    <label>Password</label>
    <input id="adminPassword" type="password" autocomplete="current-password" required placeholder="••••••••">
    <p id="adminLoginError" class="admin-error" role="alert"></p>
    <button class="btn primary wide" id="adminLoginBtn" ${backendOn?"":"disabled style='opacity:.55'"}>${L("पैनल खोलें","Open panel","Panel kholein")}</button>
    <small>${backendOn
      ?L("विद्यार्थी, फ़ीस, हाज़िरी, परीक्षाएँ, सूचनाएँ और परिणाम — सब एक जगह।","Students, fees, attendance, tests, notices and results — all in one place.","Students, fees, attendance, tests, notices aur results — sab ek jagah.")
      :L("Backend (Supabase) config नहीं मिला — admin login बंद है। supabase-config.js जाँचें।","Backend (Supabase) config not found — admin login is disabled. Check supabase-config.js.","Backend (Supabase) config nahi mila — admin login band hai. supabase-config.js check karein.")}</small>
   </form></div>`;
  $("#adminLogin").onsubmit=async e=>{
   e.preventDefault();
   const err=$("#adminLoginError"),btn=$("#adminLoginBtn");
   if(!backendOn){err.textContent=L("Backend config नहीं है।","Backend config missing.","Backend config nahi hai.");return}
   btn.disabled=true;btn.textContent=L("जाँच हो रही है…","Checking…","Check ho raha hai…");
   try{
    const {profile:p}=await MTI_BACKEND.signIn($("#adminEmail").value.trim(),$("#adminPassword").value);
    if(!p||p.role!=="admin"){
     await MTI_BACKEND.signOut().catch(()=>{});
     err.textContent=L("ये email admin नहीं है। सिर्फ़ institute admin login कर सकता है।","This email is not the admin. Only the institute admin can log in.","Ye email admin nahi hai. Sirf institute admin login kar sakta hai.");
     btn.disabled=false;btn.textContent=L("पैनल खोलें","Open panel","Panel kholein");return;
    }
    sessionStorage.setItem("mti-admin","1");adminTab="overview";render();
    toast(L("प्रबंधक पैनल खुल गया ✓","Admin panel opened ✓","Admin panel khul gaya ✓"));
   }catch(ex){
    err.textContent=L("Email या password गलत है। फिर से कोशिश करें।","Wrong email or password. Please try again.","Email ya password galat hai. Phir se try karein.");
    btn.disabled=false;btn.textContent=L("पैनल खोलें","Open panel","Panel kholein");
   }
  };
  return;
 }
 const views={overview:adminOverview,students:adminStudentsView,fees:adminFeesView,attendance:adminAttendanceView,
  tests:adminTestsView,notices:adminNoticesView,results:adminResultsView};
 page.innerHTML=adminShell((views[adminTab]||adminOverview)());
 bindAdminForms();
}
function adminStats(){
 const students=adminStudents(),fees=adminFees(),att=store.get("att",{});
 const present=students.filter((_,i)=>att[i]).length;
 const collected=fees.reduce((a,f)=>a+Number(f.amount||0),0);
 const expected=students.reduce((a,s)=>a+classFee(s.cls,s),0);
 return {students,fees,att,present,collected,expected,due:Math.max(0,expected-collected)};
}
function adminOverview(){
 const s=adminStats(),allRes=attempts.sort((a,b)=>new Date(b.date)-new Date(a.date));
 const avg=allRes.length?Math.round(allRes.reduce((a,r)=>a+r.score/r.marks*100,0)/allRes.length):0;
 return `${adminHead(L("प्रबंधन डैशबोर्ड","Management Dashboard","Management Dashboard"),
  L("आज institute में क्या चल रहा है — एक नज़र में।","What is happening at the institute today — at a glance.","Aaj institute mein kya chal raha hai — ek nazar mein."),
  `<button class="btn primary" onclick="adminGo('students')">+ ${L("विद्यार्थी जोड़ें","Add student","Student jodein")}</button>`)}
 <div class="admin-kpis">
  <button onclick="adminGo('students')"><small>${L("कुल विद्यार्थी","Total students","Total students")}</small><strong>${s.students.length}</strong>
   <span>CBSE: ${s.students.filter(x=>(x.board||"CBSE")==="CBSE").length} · UP Board: ${s.students.filter(x=>x.board==="UP Board").length}</span></button>
  <button onclick="adminGo('fees')"><small>${L("फ़ीस जमा","Fees collected","Fees collected")}</small><strong>${money(s.collected)}</strong>
   <span>${money(s.due)} ${L("बाकी","pending","pending")}</span></button>
  <button onclick="adminGo('attendance')"><small>${L("आज उपस्थित","Present today","Present today")}</small><strong>${s.present}/${s.students.length}</strong>
   <span>${s.students.length?Math.round(s.present/s.students.length*100):0}% ${L("हाज़िरी","attendance","attendance")}</span></button>
  <button onclick="adminGo('results')"><small>${L("औसत परिणाम","Average result","Average result")}</small><strong>${avg}%</strong>
   <span>${allRes.length} ${L("परीक्षाएँ दर्ज","tests recorded","tests recorded")}</span></button>
 </div>
 <div class="admin-grid">
  <article class="admin-card"><div class="admin-card-head"><h2>${L("आगामी परीक्षाएँ","Upcoming tests","Upcoming tests")}</h2>
   <button onclick="adminGo('tests')">${L("सभी देखें","View all","Sab dekhein")} →</button></div>
   ${classTests().filter(t=>t.status!=="completed").slice(0,4).map(t=>`<div class="admin-row">
    <span class="admin-date">${fmtDate(t.date)}</span><span><strong>${testTitle(t)}</strong>
    <small>${t.cls} · ${boardName(t.board||profile.board)} · ${t.duration} min · ${t.marks} ${L("अंक","marks","marks")}</small></span>
    <span class="badge ${t.status==="available"?"green":"amber"}">${t.status==="available"?L("उपलब्ध","Available","Available"):L("आगामी","Upcoming","Upcoming")}</span></div>`).join("")}
  </article>
  <article class="admin-card"><div class="admin-card-head"><h2>${L("ताज़ा परिणाम","Recent results","Recent results")}</h2>
   <button onclick="adminGo('results')">${L("सभी देखें","View all","Sab dekhein")} →</button></div>
   ${allRes.slice(0,4).map(r=>`<div class="admin-row"><span class="admin-score">${Math.round(r.score/r.marks*100)}%</span>
    <span><strong>${testTitle(r)}</strong><small>${esc(r.student||"")} · ${r.cls} · ${boardName(r.board||"CBSE")} · ${fmtDate(new Date(r.date))}</small></span>
    <strong>${r.score}/${r.marks}</strong></div>`).join("")}
  </article>
  <article class="admin-card"><div class="admin-card-head"><h2>${L("त्वरित काम","Quick actions","Quick actions")}</h2></div>
   <div class="admin-actions">
    <button onclick="adminGo('fees')">₹<span>${L("फ़ीस लें","Collect fees","Fees lein")}</span></button>
    <button onclick="adminGo('attendance')">✓<span>${L("हाज़िरी लगाएँ","Mark attendance","Attendance lagayein")}</span></button>
    <button onclick="adminGo('tests')">▤<span>${L("परीक्षा बनाएँ","Create test","Test banayein")}</span></button>
    <button onclick="adminGo('notices')">◉<span>${L("सूचना भेजें","Post notice","Notice bhejein")}</span></button>
   </div></article>
  <article class="admin-card"><div class="admin-card-head"><h2>${L("ताज़ा सूचनाएँ","Latest notices","Latest notices")}</h2>
   <button onclick="adminGo('notices')">${L("प्रबंधन","Manage","Manage")} →</button></div>
   ${notices().slice(0,3).map(n=>`<div class="admin-row"><span class="admin-dot"></span><span>${esc(n)}</span></div>`).join("")}
  </article>
 </div>`;
}
function adminStudentsView(){
 const all=adminStudents();
 const list=all.map((s,i)=>({...s,i})).filter(s=>
  (adminClassFilter==="All"||s.cls===adminClassFilter)&&
  (s.name+" "+s.cls+" "+(s.phone||"")).toLowerCase().includes(adminQuery.toLowerCase()));
 return `${adminHead(L("विद्यार्थी","Students","Students"),
  L("PG से Class 10 तक, CBSE और UP Board के सभी विद्यार्थी एक जगह।","All students from PG to Class 10, CBSE and UP Board, in one place.","PG se Class 10 tak, CBSE aur UP Board ke sab students ek jagah."))}
 <div class="admin-toolbar"><label class="search admin-search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
  <input id="adminStudentSearch" value="${esc(adminQuery)}" placeholder="${L("नाम, कक्षा या फ़ोन खोजें","Search name, class or phone","Naam, class ya phone search karein")}"></label>
  <div class="chips" style="margin:0">${["All",...CLASSES].map(c=>
   `<button class="${adminClassFilter===c?"on":""}" onclick="adminClassFilter='${c}';renderAdmin();observeReveals()">${c==="All"?L("सभी","All","All"):c}</button>`).join("")}</div></div>
 <div class="admin-grid wide-left">
  <article class="admin-card"><div class="admin-card-head"><h2>${list.length} ${L("विद्यार्थी","students","students")}</h2></div>
   ${list.length?list.map(s=>`<div class="admin-row student-row">
    <span class="mini-avatar">${esc(s.name.trim()[0].toUpperCase())}</span>
    <span><strong>${esc(s.name)}</strong><small>${s.cls} · ${boardName(s.board||"CBSE")} · ${esc(s.phone||"-")}${s.guardian?" · "+esc(s.guardian):""}</small></span>
    <span class="badge">${money(classFee(s.cls,s))}/${L("माह","month","month")}</span>
    <button class="del" onclick="delStudent(${s.i})">${L("हटाएँ","Remove","Hatayein")}</button></div>`).join("")
   :`<div class="empty"><span>⌕</span><h3>${L("कोई विद्यार्थी नहीं मिला","No student found","Koi student nahi mila")}</h3></div>`}
  </article>
  <form class="admin-card form" id="addStudent"><h2>${L("नया विद्यार्थी जोड़ें","Add new student","Naya student jodein")}</h2>
   <label>${L("नाम *","Name *","Naam *")}</label><input required name="name" placeholder="Rahul Kumar">
   <label>${L("बोर्ड","Board","Board")}</label><select name="board">${BOARDS.map(b=>`<option value="${b}">${boardName(b)}</option>`).join("")}</select>
   <label>${L("कक्षा","Class","Class")}</label><select name="cls">${CLASSES.map(c=>`<option value="${c}">${classLabel(c)}</option>`).join("")}</select>
   <label>${L("मासिक फ़ीस (₹)","Monthly fee (₹)","Monthly fee (₹)")}</label><input name="fee" type="number" min="0" placeholder="1000">
   <label>${L("अभिभावक का नाम","Guardian name","Guardian ka naam")}</label><input name="guardian" placeholder="Ramesh Kumar">
   <label>${L("फ़ोन","Phone","Phone")}</label><input name="phone" inputmode="tel" placeholder="Mobile number">
   <button class="btn primary wide">+ ${L("विद्यार्थी जोड़ें","Add student","Student jodein")}</button></form>
 </div>`;
}
function adminFeesView(){
 const s=adminStats();
 const paidBy={};s.fees.forEach(f=>paidBy[f.student]=(paidBy[f.student]||0)+Number(f.amount||0));
 return `${adminHead(L("फ़ीस प्रबंधन","Fees Management","Fees Management"),
  L("फ़ीस जमा करें, रसीद बनाएँ और बाकी रकम देखें।","Collect fees, make receipts and see pending amounts.","Fees jama karein, receipt banayein aur pending amount dekhein."))}
 <div class="admin-kpis three">
  <div><small>${L("अपेक्षित फ़ीस","Expected fees","Expected fees")}</small><strong>${money(s.expected)}</strong><span>${s.students.length} ${L("विद्यार्थी","students","students")}</span></div>
  <div><small>${L("जमा हुई","Collected","Collected")}</small><strong>${money(s.collected)}</strong><span>${s.fees.length} ${L("रसीदें","receipts","receipts")}</span></div>
  <div><small>${L("बाकी","Pending","Pending")}</small><strong>${money(s.due)}</strong><span>${L("इस महीने","this month","is month")}</span></div>
 </div>
 <div class="admin-grid wide-left">
  <article class="admin-card"><div class="admin-card-head"><h2>${L("विद्यार्थीवार फ़ीस","Student-wise fees","Student-wise fees")}</h2></div>
   ${s.students.map(st=>{const paid=Math.min(paidBy[st.name]||0,classFee(st.cls,st)),due=classFee(st.cls,st)-paid;
    return `<div class="admin-row"><span class="mini-avatar">${esc(st.name.trim()[0])}</span>
     <span><strong>${esc(st.name)}</strong><small>${st.cls} · ${boardName(st.board||"CBSE")} · ${money(paid)} / ${money(classFee(st.cls,st))}</small>
     ${progressBar(classFee(st.cls,st)?Math.round(paid/classFee(st.cls,st)*100):0,"var(--lime)")}</span>
     <span class="badge ${due?"amber":"green"}">${due?money(due)+" "+L("बाकी","due","due"):L("पूरी जमा ✓","Paid ✓","Paid ✓")}</span></div>`}).join("")}
   ${s.fees.length?`<h2 style="margin-top:22px">${L("ताज़ा रसीदें","Recent receipts","Recent receipts")}</h2>
    ${s.fees.slice().reverse().slice(0,5).map(f=>`<div class="admin-row"><span><strong>${esc(f.student)}</strong>
     <small>${esc(f.month||"")} · ${fmtDate(new Date(f.date))}</small></span><strong>${money(f.amount)}</strong></div>`).join("")}`:""}
  </article>
  <form class="admin-card form" id="feeForm"><h2>${L("फ़ीस जमा करें","Collect fees","Fees collect karein")}</h2>
   <label>${L("विद्यार्थी","Student","Student")}</label>
   <select name="student">${s.students.map(st=>`<option value="${esc(st.name)}">${esc(st.name)} (${st.cls})</option>`).join("")}</select>
   <label>${L("महीना","Month","Month")}</label><input name="month" value="${today.toLocaleDateString("en-IN",{month:"long",year:"numeric"})}">
   <label>${L("रकम (₹)","Amount (₹)","Amount (₹)")}</label><input required name="amount" type="number" min="1" placeholder="1000">
   <label>${L("भुगतान का तरीका","Payment mode","Payment mode")}</label>
   <select name="mode"><option>Cash</option><option>UPI</option><option>Bank</option></select>
   <button class="btn primary wide">${L("जमा करके रसीद बनाएँ","Collect & make receipt","Collect karke receipt banayein")}</button>
   <div id="receipt" class="receipt"></div></form>
 </div>`;
}
function adminAttendanceView(){
 const s=adminStats();
 return `${adminHead(L("आज की हाज़िरी","Today’s Attendance","Aaj ki Attendance"),
  `${fmtDate(today)} · ${s.present}/${s.students.length} ${L("विद्यार्थी उपस्थित","students present","students present")}`,
  `<button class="btn primary" onclick="markAllPresent()">${L("सभी को उपस्थित करें","Mark all present","Sabko present karein")}</button>`)}
 <article class="admin-card">
  ${s.students.length?s.students.map((st,i)=>`<div class="admin-row">
   <span class="mini-avatar">${esc(st.name.trim()[0])}</span>
   <span><strong>${esc(st.name)}</strong><small>${st.cls} · ${boardName(st.board||"CBSE")}</small></span>
   <button class="att-toggle ${s.att[i]?"present":""}" onclick="toggleAtt(${i})">${s.att[i]?L("उपस्थित ✓","Present ✓","Present ✓"):L("अनुपस्थित","Absent","Absent")}</button></div>`).join("")
  :`<div class="empty"><span>✓</span><h3>${L("पहले विद्यार्थी जोड़ें","Add students first","Pehle students jodein")}</h3></div>`}
 </article>`;
}
function adminTestsView(){
 const custom=store.get("customTests",[]);
 const all=[...custom.map(t=>({...t,date:new Date(t.date),custom:true})),...buildTests(profile.cls,profile.board)];
 return `${adminHead(L("परीक्षा प्रबंधन","Test Management","Test Management"),
  L("Weekly, Monthly, Early, Practice और Mock परीक्षाएँ देखें और नई बनाएँ।","View and create Weekly, Monthly, Early, Practice and Mock tests.","Weekly, Monthly, Early, Practice aur Mock tests dekhein aur naye banayein."))}
 <div class="admin-grid wide-left">
  <div class="stack">${all.map((t,i)=>`<article class="admin-card" style="margin:0">
   <div class="admin-row" style="border:0;padding:0"><span><strong>${testTitle(t)}</strong>
   <small>${t.cls} · ${boardName(t.board||profile.board)} · ${(t.syllabus||[]).join(", ")}<br>${fmtDate(t.date)} · ${t.duration} min · ${t.marks} ${L("अंक","marks","marks")}</small></span>
   <span class="badge ${t.status==="available"?"green":t.status==="upcoming"?"amber":"grey"}">${t.status==="available"?L("उपलब्ध","Available","Available"):t.status==="upcoming"?L("आगामी","Upcoming","Upcoming"):L("पूरी हुई","Completed","Completed")}</span>
   ${t.custom?`<button class="del" onclick="delCustomTest(${i})">${L("हटाएँ","Remove","Hatayein")}</button>`:""}</div></article>`).join("")}</div>
  <form class="admin-card form" id="testForm"><h2>${L("नई परीक्षा बनाएँ","Create new test","Naya test banayein")}</h2>
   <label>${L("बोर्ड","Board","Board")}</label><select name="board">${BOARDS.map(b=>`<option value="${b}">${boardName(b)}</option>`).join("")}</select>
   <label>${L("कक्षा","Class","Class")}</label><select name="cls" id="adminTestClass">${CLASSES.map(c=>`<option value="${c}">${classLabel(c)}</option>`).join("")}</select>
   <label>${L("परीक्षा का प्रकार","Test type","Test type")}</label>
   <select name="type">${["Weekly","Monthly","Early","Practice","Mock"].map(t=>`<option value="${t}">${typeName(t)}</option>`).join("")}</select>
   <label>${L("विषय","Subject","Subject")}</label><select name="subject" id="adminTestSubject"></select>
   <label>${L("पाठ्यक्रम / अध्याय","Syllabus / chapters","Syllabus / chapters")}</label>
   <input required name="syllabus" placeholder="Trigonometry, Real Numbers">
   <label>${L("तारीख़","Date","Date")}</label><input required name="date" type="date" value="${offsetDate(3).toISOString().slice(0,10)}">
   <label>${L("समय (मिनट)","Duration (minutes)","Duration (minutes)")}</label><input required name="duration" type="number" min="5" value="30">
   <label>${L("कुल अंक","Total marks","Total marks")}</label><input required name="marks" type="number" min="1" value="50">
   <button class="btn primary wide">+ ${L("परीक्षा बनाएँ","Create test","Test banayein")}</button></form>
 </div>`;
}
function adminNoticesView(){
 const list=notices();
 return `${adminHead(L("सूचनाएँ","Notices","Notices"),
  L("विद्यार्थियों को दिखने वाली सूचनाएँ यहाँ से लगाएँ।","Post notices that students will see.","Students ko dikhne wali notices yahan se lagayein."))}
 <div class="admin-grid wide-left">
  <article class="admin-card"><div class="admin-card-head"><h2>${list.length} ${L("सूचनाएँ","notices","notices")}</h2></div>
   ${list.map((n,i)=>`<div class="admin-row"><span class="admin-dot"></span><span>${esc(n)}</span>
    <button class="del" onclick="delNotice(${i})">${L("हटाएँ","Remove","Hatayein")}</button></div>`).join("")}</article>
  <form class="admin-card form" id="noticeForm"><h2>${L("नई सूचना लगाएँ","Post new notice","Nayi notice lagayein")}</h2>
   <label>${L("सूचना लिखें","Write the notice","Notice likhein")}</label>
   <textarea required name="text" rows="4" placeholder="${L("कल Weekly Test है…","Weekly Test tomorrow…","Kal Weekly Test hai…")}"></textarea>
   <button class="btn primary wide">${L("सूचना लगाएँ","Post notice","Notice lagayein")}</button></form>
 </div>`;
}
function adminResultsView(){
 const all=attempts.sort((a,b)=>new Date(b.date)-new Date(a.date));
 const avg=all.length?Math.round(all.reduce((a,r)=>a+r.score/r.marks*100,0)/all.length):0;
 const top=all.slice().sort((a,b)=>b.score/b.marks-a.score/a.marks)[0];
 return `${adminHead(L("परिणाम रिपोर्ट","Results Report","Results Report"),
  L("सभी कक्षाओं और दोनों बोर्ड के परीक्षा परिणाम।","Test results for all classes and both boards.","Sab classes aur dono boards ke test results."))}
 <div class="admin-kpis three">
  <div><small>${L("कुल परीक्षाएँ","Total tests","Total tests")}</small><strong>${all.length}</strong><span>PG – Class 10 · CBSE / UP Board</span></div>
  <div><small>${L("औसत अंक","Average score","Average score")}</small><strong>${avg}%</strong><span>${L("सभी परिणाम","all results","sab results")}</span></div>
  <div><small>${L("सर्वश्रेष्ठ परिणाम","Best result","Best result")}</small><strong>${top?Math.round(top.score/top.marks*100)+"%":"—"}</strong>
   <span>${top?testTitle(top):""}</span></div>
 </div>
 <article class="admin-card"><div class="table-wrap"><table>
  <tr><th>${L("परीक्षा","Test","Test")}</th><th>${L("कक्षा","Class","Class")}</th><th>${L("तारीख़","Date","Date")}</th>
  <th>${L("सही जवाब","Correct","Correct")}</th><th>${L("अंक","Score","Score")}</th><th>%</th></tr>
  ${all.map(r=>`<tr><td><strong>${testTitle(r)}</strong></td><td>${esc(r.student||"")} · ${r.cls} · ${boardName(r.board||"CBSE")}</td>
   <td>${fmtDate(new Date(r.date))}</td><td>${r.correct}/${r.total}</td><td>${r.score}/${r.marks}</td>
   <td><span class="badge ${r.score/r.marks>=.7?"green":r.score/r.marks>=.4?"amber":"coral"}">${Math.round(r.score/r.marks*100)}%</span></td></tr>`).join("")}
 </table></div></article>`;
}
function bindAdminForms(){
 const search=$("#adminStudentSearch");
 if(search)search.oninput=e=>{adminQuery=e.target.value;const pos=e.target.selectionStart;renderAdmin();
  const next=$("#adminStudentSearch");next.focus();next.setSelectionRange(pos,pos)};
 const add=$("#addStudent");
 if(add)add.onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);
  const l=adminStudents();l.push({name:f.get("name"),board:f.get("board"),cls:f.get("cls"),fee:f.get("fee"),phone:f.get("phone"),guardian:f.get("guardian")});
  store.set("students",l);renderAdmin();toast(L("विद्यार्थी जुड़ गया ✓","Student added ✓","Student jud gaya ✓"))};
 const fee=$("#feeForm");
 if(fee)fee.onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);
  const rec={student:f.get("student"),month:f.get("month"),amount:Number(f.get("amount")),mode:f.get("mode"),date:new Date().toISOString()};
  const l=adminFees();l.push(rec);store.set("feePayments",l);renderAdmin();observeReveals();
  const r=$("#receipt");if(r){r.classList.add("show");
   r.innerHTML=`<strong>Mohit Teaching Institute</strong><br>${L("फ़ीस रसीद","Fees receipt","Fees receipt")}<br>
   ${L("विद्यार्थी","Student","Student")}: ${esc(rec.student)}<br>${L("महीना","Month","Month")}: ${esc(rec.month)}<br>
   ${L("रकम","Amount","Amount")}: ${money(rec.amount)} (${esc(rec.mode)})<br>${L("तारीख़","Date","Date")}: ${fmtDate(new Date())}`}
  toast(L("फ़ीस जमा हो गई ✓","Fees collected ✓","Fees collect ho gayi ✓"))};
 const notice=$("#noticeForm");
 if(notice)notice.onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);
  const n=notices();n.unshift(f.get("text"));store.set("notices",n);renderAdmin();
  toast(L("सूचना लग गई ✓","Notice posted ✓","Notice lag gayi ✓"))};
 const clsSel=$("#adminTestClass"),subSel=$("#adminTestSubject");
 if(clsSel&&subSel){
  const fill=()=>{subSel.innerHTML=subjectsOf(clsSel.value).map(s=>`<option value="${s}">${subName(s)}</option>`).join("")};
  clsSel.onchange=fill;fill();
 }
 const test=$("#testForm");
 if(test)test.onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);
  const date=new Date(f.get("date")+"T10:00:00");
  const l=store.get("customTests",[]);
  l.unshift({id:"custom-"+Date.now(),board:f.get("board"),cls:f.get("cls"),type:f.get("type"),subject:f.get("subject"),
   syllabus:String(f.get("syllabus")).split(",").map(x=>x.trim()).filter(Boolean),
   duration:Number(f.get("duration")),marks:Number(f.get("marks")),date:date.toISOString(),
   status:date<=today?"available":"upcoming"});
  store.set("customTests",l);renderAdmin();toast(L("परीक्षा बन गई ✓","Test created ✓","Test ban gaya ✓"))};
}
function delStudent(i){const l=adminStudents();l.splice(i,1);store.set("students",l);renderAdmin()}
function toggleAtt(i){const a=store.get("att",{});a[i]=!a[i];store.set("att",a);renderAdmin()}
function markAllPresent(){const a={};adminStudents().forEach((_,i)=>a[i]=true);store.set("att",a);renderAdmin();
 toast(L("सभी उपस्थित दर्ज हो गए ✓","Everyone marked present ✓","Sab present mark ho gaye ✓"))}
function delNotice(i){const n=notices();n.splice(i,1);store.set("notices",n);renderAdmin()}
function delCustomTest(i){const l=store.get("customTests",[]);l.splice(i,1);store.set("customTests",l);renderAdmin()}


function renderAdmission(){
 $("#page-admission").innerHTML=`
 <button class="back" onclick="showPage('dashboard')">← ${L("Dashboard पर वापस","Back to dashboard","Dashboard par wapas")}</button>
 ${pageHead(L("Admissions open","Admissions open","Admissions open"),L("Admission form","Admission form","Admission form"),
  L("Form भरें, institute आपसे संपर्क करेगा।","Fill the form and the institute will contact you.","Form bharein, institute aapse sampark karega."))}
 <form class="card form" id="admForm">
  <label>${L("बच्चे का नाम *","Student name *","Student ka naam *")}</label><input required name="name" autocomplete="name">
  <label>Board *</label><select name="board">${BOARDS.map(b=>`<option value="${b}">${boardName(b)}</option>`).join("")}</select>
  <label>Class *</label><select name="cls">${CLASSES.map(c=>`<option value="${c}">${classLabel(c)}</option>`).join("")}</select>
  <label>Medium</label><select name="medium"><option>Hindi Medium</option><option>English Medium</option></select>
  <label>${L("माता/पिता का फ़ोन *","Parent phone *","Parent ka phone *")}</label>
  <input required name="phone" inputmode="tel" pattern="[0-9+ ]{10,15}" placeholder="Mobile number">
  <label>${L("पता","Address","Address")}</label><textarea name="address" rows="2"></textarea>
  <button class="btn primary wide">${L("Form भेजें","Submit form","Form bhejein")}</button>
  <p id="admMsg" class="result" role="status"></p></form>`;
 $("#admForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);
  const apps=store.get("admissions",[]);apps.push(Object.fromEntries(f));store.set("admissions",apps);
  $("#admMsg").textContent=L("धन्यवाद! आपका form मिल गया है। Institute आपसे संपर्क करेगा।",
   "Thank you! Your form has been received. The institute will contact you.",
   "Dhanyavaad! Aapka form mil gaya hai. Institute aapse sampark karega.");
  e.target.reset();celebrate()};
}

/* Language, PWA, motion, init */
$$(".lang button").forEach(b=>b.onclick=()=>{lang=b.dataset.lang;store.set("lang",lang);render()});
let deferredPrompt=null;
function isStandaloneApp(){return window.matchMedia("(display-mode: standalone)").matches||window.matchMedia("(display-mode: fullscreen)").matches||window.navigator.standalone===true}
function appInstalled(){return isStandaloneApp()||store.get("appInstalled",false)===true}
function syncInstallButtons(){
 const show=!!deferredPrompt&&!appInstalled();
 const b=$("#installBtn");if(b)b.hidden=!show;
 const b2=$("#installBtn2");if(b2)b2.hidden=!show;
}
function markAppInstalled(){store.set("appInstalled",true);deferredPrompt=null;syncInstallButtons()}
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();if(appInstalled()){deferredPrompt=null;syncInstallButtons();return}deferredPrompt=e;syncInstallButtons()});
async function installApp(){
 if(!deferredPrompt||appInstalled()){syncInstallButtons();return}
 const promptEvent=deferredPrompt;deferredPrompt=null;
 promptEvent.prompt();
 const choice=await promptEvent.userChoice.catch(()=>null);
 if(choice&&choice.outcome==="accepted")markAppInstalled();else syncInstallButtons();
 render();
}
$("#installBtn").onclick=installApp;
window.addEventListener("appinstalled",()=>{markAppInstalled();render();toast(L("ऐप इंस्टॉल हो गया ✓","App installed ✓","App install ho gaya ✓"))});
if(isStandaloneApp())markAppInstalled();else syncInstallButtons();
window.matchMedia("(display-mode: standalone)").addEventListener?.("change",()=>{if(isStandaloneApp())markAppInstalled();else syncInstallButtons()});
if("serviceWorker" in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("sw.js").catch(()=>{});
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.1});
function observeReveals(){$$(".reveal:not(.in)").forEach((el,i)=>{el.style.transitionDelay=(i%5*55)+"ms";io.observe(el)})}
render();
setTimeout(()=>$("#splash").classList.add("hide"),850);
