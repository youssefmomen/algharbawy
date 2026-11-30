/* بوابة الأسر والتقارير — منصة مستر يوسف
   للمعلمين فقط: أسر وطلاب وتقارير ومواعيد. كل البيانات في Firestore خلف تسجيل الدخول. */
(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var DEMO=/[?&]demo=1/.test(location.search);
var auth=null,db=null,user=null,role=null;
var FAM=[],STU=[],REP=[],CAL=[];
var calY=0,calM=0,calSel='',curTab='today';
var DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
var MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
var LEVELS=['ممتاز','جيد جدًا','جيد','يحتاج متابعة'];
var ATT={present:'حاضر',absent:'غائب',late:'تأجيل'};
var TYPES={lesson:'حصة',exam:'امتحان',meeting:'اجتماع أو ولي أمر',other:'موعد'};

function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function pad(n){return (n<10?'0':'')+n;}
function iso(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function todayIso(){return iso(new Date());}
function fmtDate(k){if(!k)return '';var p=String(k).slice(0,10).split('-');return (+p[2])+'/'+(+p[1])+'/'+p[0];}
function wd(k){try{return DAYS[new Date(k+'T12:00:00').getDay()];}catch(e){return '';}}
function monName(y,m){return MONTHS[m]+' '+y;}
function normPhone(v){
 var d=String(v||'').replace(/\D/g,'');
 if(d.indexOf('00')===0)d=d.slice(2);
 if(d.length===11&&d.charAt(0)==='0')d='20'+d.slice(1);
 return d;
}
function waText(t){return encodeURIComponent(t||'');}
function waUrl(phone,text){return 'https://wa.me/'+(phone||'')+'?text='+waText(text);}
function waSchemeUrl(phone,text){return 'whatsapp://send?phone='+phone+'&text='+waText(text);}
var WA_UA=navigator.userAgent||'';
var WA_ANDROID=/Android/i.test(WA_UA);
var WA_IOS=/iPhone|iPad|iPod/i.test(WA_UA);
/* أندرويد: intent:// بيفتح التطبيق، ولو مش متسطب بيروح للرابط البديل */
function waIntentUrl(phone,text,pkg){
 var fb=encodeURIComponent(waUrl(phone,text));
 return 'intent://send?phone='+phone+'&text='+waText(text)+'#Intent;scheme=whatsapp;package='+(pkg||'com.whatsapp')+';S.browser_fallback_url='+fb+';end';
}
function waOpenUrl(phone,text){
 if(WA_ANDROID)return waIntentUrl(phone,text,'com.whatsapp');
 if(WA_IOS)return waSchemeUrl(phone,text);
 return waUrl(phone,text);
}
function legacyCopy(t){
 var ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');
 ta.style.position='fixed';ta.style.top='-1000px';document.body.appendChild(ta);
 ta.select();try{document.execCommand('copy');}catch(e){}
 document.body.removeChild(ta);
}
function copyWaText(t){
 var m=$('waMsg'),ta=$('waSel');
 var done=function(){if(m){m.textContent='✓ اتنسخ نص التقرير، الصقه في واتساب.';m.className='adm-msg ok';}};
 if(ta){ta.value=t;ta.style.display='block';try{ta.focus();ta.select();}catch(e){}}
 if(m){m.textContent='النص ظاهر تحت ومحدد. لو النسخ التلقائي مشتغلش، اضغط «نسخ» من قائمة المتصفح.';m.className='adm-msg';}
 try{
  if(navigator.clipboard&&navigator.clipboard.writeText){
   Promise.race([navigator.clipboard.writeText(t),new Promise(function(_,rej){setTimeout(rej,900);})]).then(done,function(){try{legacyCopy(t);done();}catch(e){}});
  }else{legacyCopy(t);done();}
 }catch(e){try{legacyCopy(t);done();}catch(e2){}}
}
/* لوحة تظهر فوراً: فتح واتساب + مشاركة + نسخ */
function waPanel(phone,text){
 var p=normPhone(phone);
 var old=$('waFallback');if(old)old.remove();
 var d=document.createElement('div');d.id='waFallback';d.className='wa-fb';
 var share=navigator.share?'<button type="button" class="pg-wa ghost" id="waShare">مشاركة</button>':'';
 var biz=WA_ANDROID?'<a class="wa-fb-mini" id="waBiz" href="'+waIntentUrl(p,text,'com.whatsapp.w4b')+'">واتساب بزنس</a>':'';
 d.innerHTML='<div class="wa-fb-t">إرسال التقرير على واتساب</div>'+
  '<a class="pg-wa" id="waOpen" href="'+waOpenUrl(p,text)+'">افتح واتساب</a>'+
  share+
  '<button type="button" class="pg-wa ghost" id="waCopy">انسخ نص التقرير</button>'+
  biz+
  '<textarea id="waSel" class="wa-sel" readonly></textarea>'+
  '<div class="adm-msg" id="waMsg"></div>'+
  '<button type="button" class="wa-fb-x" id="waClose" aria-label="إغلاق">✕</button>';
 document.body.appendChild(d);
 $('waCopy').onclick=function(){copyWaText(text);};
 $('waClose').onclick=function(){d.remove();};
 if($('waShare'))$('waShare').onclick=function(){
  navigator.share({text:text}).then(function(){d.remove();},function(e){
   var m=$('waMsg');if(m&&e&&e.name!=='AbortError'){m.textContent='المشاركة مش متاحة هنا، استخدم «افتح واتساب» أو «انسخ».';m.className='adm-msg';}
  });
 };
 return d;
}
function waSend(phone,text){
 var p=normPhone(phone);
 if(!p){alert('الأسرة ملهاش رقم واتساب. ضيفه من «الأسر والطلاب».');return;}
 waPanel(p,text);
}

/* ---------- نص التقرير ---------- */
function reportText(r){
 var L=[];
 L.push('*تقرير مستر يوسف — '+wd(r.date)+' '+fmtDate(r.date)+'*');
 L.push('*الطالب:* '+r.studentName);
 L.push('*الحضور:* '+(ATT[r.attendance]||'حاضر'));
 if(r.level)L.push('*التقييم:* '+r.level);
 if(r.study){L.push('');L.push('📖 *ما دُرس:*');L.push(r.study);}
 if(r.homework){L.push('');L.push('📝 *الواجب:*');L.push(r.homework);}
 if(r.notes){L.push('');L.push('⚠️ *ملاحظات:*');L.push(r.notes);}
 if(r.next){L.push('');L.push('📌 *الخطوة الجاية:*');L.push(r.next);}
 L.push('');L.push('مستر يوسف — منصة اللغة العربية');
 return L.join('\n');
}
function monthLabel(m){if(!m)return '';var p=m.split('-');return MONTHS[(+p[1])-1]+' '+p[0];}
function monthText(stu,month,rows,summary){
 var L=[];
 L.push('*تقرير شهر '+monthLabel(month)+' — مستر يوسف*');
 L.push('*الطالب:* '+stu.name);
 L.push('*عدد الحصص:* '+rows.length);
 var att={present:0,absent:0,late:0};rows.forEach(function(r){att[r.attendance]=(att[r.attendance]||0)+1;});
 L.push('*الحضور:* حاضر '+att.present+' — غياب '+att.absent+' — تأجيل '+att.late);
 var st=rows.filter(function(r){return r.study;}).map(function(r){return '• '+String(r.study).split('\n')[0];});
 if(st.length){L.push('');L.push('📖 *اللي درسناه:*');L.push(st.join('\n'));}
 if(summary){L.push('');L.push('⭐ *خلاصة الشهر:*');L.push(summary);}
 L.push('');L.push('مستر يوسف — منصة اللغة العربية');
 return L.join('\n');
}

/* ---------- الدخول ---------- */
function errMsg(e){var c=(e&&e.code)||'';var m={'auth/invalid-credential':'البيانات غلط. راجع الإيميل وكلمة السر.','auth/wrong-password':'كلمة السر غلط.','auth/user-not-found':'مفيش حساب بالبيانات دي.','auth/invalid-email':'اكتب إيميل صحيح.','auth/too-many-requests':'محاولات كتير. استنى شوية.','auth/network-request-failed':'مفيش إنترنت دلوقتي.','permission-denied':'مفيش صلاحية للعملية دي.','failed-precondition':'قاعدة البيانات محتاجة فهرس. جرّب تاني.'};return m[c]||'حصلت مشكلة. جرّب تاني.';}
function showGate(msg){$('loading').hidden=true;$('app').hidden=true;$('gate').hidden=false;if(msg){$('gMsg').textContent=msg;$('gMsg').className='adm-msg';}}
function resolveRole(u){
 function once(){
  return db.collection('admins').doc(u.uid).get().then(function(d){
   if(d.exists)return {owner:true};
   return db.collection('staff').doc(u.uid).get().then(function(s){return s.exists?{owner:false,name:(s.data()||{}).name||''}:null;});
  });
 }
 /* أول قراءة بعد الدخول ممكن تسبق وصول التوكن، فنجرب تاني مرة قبل ما نقول مفيش صلاحية */
 return once().catch(function(){return new Promise(function(r){setTimeout(r,1200);}).then(once);}).catch(function(){return null;})
  .then(function(r){
   if(r)return r;
   /* زي لوحة المحتوى: المالك معرَّف في config/admin بالإيميل، فنجرب قراءة محتاجة صلاحية مالك */
   return db.collection('staff').limit(1).get().then(function(){return {owner:true};}).catch(function(){return null;});
  });
}
function boot(){
 if(DEMO){
  $('loading').hidden=true;$('gate').hidden=true;$('app').hidden=false;$('demoNote').hidden=false;
  $('whoEmail').textContent='عرض تجريبي';$('whoRole').textContent='معلم';$('whoRole').className='adm-badge owner';
  seedDemo();renderAll();
  var qs=(/[?&]tab=(today|cal|families|report|sent)/.exec(location.search)||[])[1]||'today';
  var pre=(/[?&]stu=([^&]+)/.exec(location.search)||[])[1];
  if(pre){var ps=STU.filter(function(x){return x.id===pre;})[0];if(ps){fillSelectors();$('rFam').value=ps.familyId;fillStuSelect(ps.familyId,ps.id);qs='report';}}
  setTab(qs);return;
 }
 firebase.initializeApp(window.FIREBASE_CONFIG);
 auth=firebase.auth();db=firebase.firestore();
 auth.onAuthStateChanged(function(u){
  if(!u){user=null;role=null;showGate();return;}
  user=u;$('loading').hidden=false;
  resolveRole(u).then(function(r){
   $('loading').hidden=true;
   if(!r){showGate('مش قادرين نتأكد من صلاحية الحساب دلوقتي. اضغط تحديث الصفحة، ولو اتكررت اطلب من إدارة المنصة إضافة الحساب.');return;}
   role=r;$('gate').hidden=true;$('app').hidden=false;
   $('whoEmail').textContent=u.email||'';
   $('whoRole').textContent=r.owner?'مالك':'معلم';
   $('whoRole').className='adm-badge'+(r.owner?' owner':'');
   loadAll();
  });
 });
 $('gGo').onclick=function(){
  var em=$('gEmail').value.trim(),pw=$('gPass').value;
  if(!em||!pw){$('gMsg').textContent='اكتب الإيميل وكلمة السر.';return;}
  $('gGo').disabled=true;$('gMsg').textContent='ثواني…';$('gMsg').className='adm-msg ok';
  auth.signInWithEmailAndPassword(em,pw).catch(function(e){$('gMsg').textContent=errMsg(e);$('gMsg').className='adm-msg';$('gGo').disabled=false;});
 };
 $('gPass').addEventListener('keydown',function(e){if(e.key==='Enter')$('gGo').click();});
 $('gGoogle').onclick=function(){
  $('gGoogle').disabled=true;$('gMsg').textContent='ثواني… بنحوّلك لجوجل';$('gMsg').className='adm-msg ok';
  auth.signInWithRedirect(new firebase.auth.GoogleAuthProvider()).catch(function(e){$('gMsg').textContent=errMsg(e);$('gMsg').className='adm-msg';$('gGoogle').disabled=false;});
 };
 auth.getRedirectResult().catch(function(){});
 $('gForgot').onclick=function(){
  var em=$('gEmail').value.trim();if(!em){$('gMsg').textContent='اكتب إيميلك فوق الأول.';return;}
  auth.sendPasswordResetEmail(em).then(function(){$('gMsg').textContent='بعتنالك لينك تغيير كلمة السر على الإيميل.';$('gMsg').className='adm-msg ok';}).catch(function(e){$('gMsg').textContent=errMsg(e);$('gMsg').className='adm-msg';});
 };
 $('btnOut').onclick=function(){if(auth)auth.signOut();};
}

/* ---------- تحميل ---------- */
function mapDocs(snap){return snap.docs.map(function(d){var x=d.data()||{};x.id=d.id;return x;});}
function loadAll(){
 return Promise.all([
  db.collection('families').get(),
  db.collection('students').get(),
  db.collection('reports').orderBy('date','desc').limit(300).get(),
  db.collection('calendar').get()
 ]).then(function(r){
  FAM=mapDocs(r[0]);STU=mapDocs(r[1]);REP=mapDocs(r[2]);CAL=mapDocs(r[3]);
  sortAll();renderAll();
 }).catch(function(e){
  var msg=((e&&e.code)==='permission-denied')?'قواعد قاعدة البيانات لسه مش منشورة على مشروع Firebase. لازم تتلصق قواعد البوابة وتتنشر من Firebase Console مرة واحدة.':errMsg(e);
  $('todayRemind').innerHTML='<div class="pg-alert red">'+esc(msg)+'</div>';
 });
}
function sortAll(){
 FAM.sort(function(a,b){return String(a.name||'').localeCompare(String(b.name||''),'ar');});
 STU.sort(function(a,b){return String(a.name||'').localeCompare(String(b.name||''),'ar');});
 REP.sort(function(a,b){return String(b.date||'').localeCompare(String(a.date||''));});
 CAL.sort(function(a,b){return (String(a.date||'')+' '+(a.time||'')).localeCompare(String(b.date||'')+' '+(b.time||''));});
}
function renderAll(){renderToday();renderCal();renderFamilies();fillSelectors();renderReports();}

/* ---------- تبويبات ---------- */
function setTab(t){
 curTab=t;
 var map={today:'panelToday',cal:'panelCal',families:'panelFamilies',report:'panelReport',sent:'panelSent'};
 for(var k in map){if($(map[k]))$(map[k]).hidden=(k!==t);}
 Array.prototype.forEach.call($('tabs').querySelectorAll('button'),function(b){b.className=(b.getAttribute('data-tab')===t?'on':'');});
 if(t==='cal')renderCal();
 if(t==='report')renderReportForm();
 window.scrollTo(0,0);
}
$('tabs').onclick=function(e){var b=e.target.closest('button[data-tab]');if(b)setTab(b.getAttribute('data-tab'));};
document.addEventListener('click',function(e){var g=e.target.closest('[data-go]');if(g)setTab(g.getAttribute('data-go'));});

/* ---------- النهاردة ---------- */
function renderToday(){
 var t=todayIso(),h='',late=[],today=[];
 CAL.forEach(function(a){var k=String(a.date||'');if(k===t)today.push(a);else if(k<t&&!a.done)late.push(a);});
 var thisMonth=t.slice(0,7);
 var reps=REP.filter(function(r){return String(r.date||'').slice(0,7)===thisMonth;});
 if(today.length){
  h+='<div class="pg-alert">عندك النهاردة '+today.length+' موعد:<br>'+today.map(function(a){return '• '+esc(a.title)+(a.time?' — '+esc(a.time):'');}).join('<br>')+'</div>';
 }
 if(late.length){
  h+='<div class="pg-alert red">'+late.length+' موعد فات من غير ما يتسجل:<br>'+late.slice(-4).map(function(a){return '• '+esc(a.title)+' — '+fmtDate(a.date);}).join('<br>')+'</div>';
 }
 if(!h)h='<div class="pg-alert">مفيش مواعيد النهاردة. تقدر تضيف موعد من «التقويم».</div>';
 $('todayRemind').innerHTML=h;
 $('tStats').innerHTML=
  '<div class="pg-stat"><b>'+FAM.length+'</b><span>أسرة</span></div>'+
  '<div class="pg-stat"><b>'+STU.length+'</b><span>طالب</span></div>'+
  '<div class="pg-stat"><b>'+reps.length+'</b><span>تقرير الشهر ده</span></div>';
}

/* ---------- التقويم ---------- */
function renderCal(){
 if(!calY){var n=new Date();calY=n.getFullYear();calM=n.getMonth();}
 $('calMonthName').textContent=monName(calY,calM);
 var first=new Date(calY,calM,1),start=first.getDay(),dim=new Date(calY,calM+1,0).getDate();
 var byDay={};CAL.forEach(function(a){var k=String(a.date||'');(byDay[k]=byDay[k]||[]).push(a);});
 var h='';DAYS.forEach(function(d){h+='<div class="hd">'+d+'</div>';});
 for(var i=0;i<start;i++)h+='<div class="pg-day out"></div>';
 var t=todayIso();
 for(var d=1;d<=dim;d++){
  var k=calY+'-'+pad(calM+1)+'-'+pad(d),items=byDay[k]||[];
  h+='<button type="button" class="pg-day'+(k===t?' today':'')+(k===calSel?' sel':'')+(items.length?' has':'')+'" data-day="'+k+'">'+d+
     (items.length?'<i>'+esc(items[0].title||'')+'</i><span class="dot"></span>':'')+'</button>';
 }
 $('calGrid').innerHTML=h;
 $('calDayList').innerHTML=calSel?dayList(calSel,byDay[calSel]||[]):'';
 var up=CAL.filter(function(a){return String(a.date||'')>=t;}).slice(0,8);
 $('calUpcoming').innerHTML=up.length?up.map(function(a){return itemHtml(a,true);}).join(''):'<div class="adm-empty">مفيش مواعيد جاية.</div>';
}
function dayList(k,items){
 var h='<div class="adm-sect"><span class="n">•</span>'+wd(k)+' '+fmtDate(k)+'</div>';
 h+=items.length?items.map(function(a){return itemHtml(a,true);}).join(''):'<div class="adm-empty">مفيش مواعيد في اليوم ده.</div>';
 return h;
}
function itemHtml(a,withActs){
 return '<div class="pg-item"><div class="t"><b>'+esc(a.title||'')+'<span class="pg-chip b">'+esc(TYPES[a.type]||'موعد')+'</span></b>'+
  '<small>'+wd(a.date)+' '+fmtDate(a.date)+(a.time?' — '+esc(a.time):'')+(a.where?' — '+esc(a.where):'')+'</small>'+
  (a.note?'<small>'+esc(a.note)+'</small>':'')+'</div>'+
  (withActs?'<div class="acts"><a class="adm-ib go" href="'+gcalUrl(a)+'" target="_blank" rel="noopener" title="أضف لتقويم جوجل">جوجل</a>'+
  '<button type="button" class="adm-ib warn" data-delcal="'+esc(a.id)+'" title="حذف">✕</button></div>':'')+'</div>';
}
function gcalUrl(a){
 var d=String(a.date||'').replace(/-/g,''),s,e;
 if(a.time){
  var t=String(a.time).replace(':','');
  var dt=new Date(String(a.date)+'T'+a.time+':00');dt.setMinutes(dt.getMinutes()+60);
  s=d+'T'+t+'00';e=iso(dt).replace(/-/g,'')+'T'+pad(dt.getHours())+pad(dt.getMinutes())+'00';
 }else{
  var nx=new Date(String(a.date)+'T12:00:00');nx.setDate(nx.getDate()+1);
  s=d;e=iso(nx).replace(/-/g,'');
 }
 return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(a.title||'موعد')+
  '&dates='+s+'/'+e+'&details='+encodeURIComponent(a.note||'')+'&location='+encodeURIComponent(a.where||'');
}
$('calGrid').onclick=function(e){var b=e.target.closest('[data-day]');if(!b)return;calSel=b.getAttribute('data-day');renderCal();};
$('calPrev').onclick=function(){calM--;if(calM<0){calM=11;calY--;}calSel='';renderCal();};
$('calNext').onclick=function(){calM++;if(calM>11){calM=0;calY++;}calSel='';renderCal();};
$('calToday').onclick=function(){var n=new Date();calY=n.getFullYear();calM=n.getMonth();calSel='';renderCal();};
$('cAdd').onclick=function(){
 var t=$('cTitle').value.trim(),d=$('cDate').value;
 if(!t){$('cMsg').textContent='اكتب عنوان الموعد.';return;}
 if(!d){$('cMsg').textContent='اختار التاريخ.';return;}
 var doc={title:t,date:d,time:$('cTime').value||'',type:$('cType').value,where:$('cWhere').value.trim(),note:$('cNote').value.trim(),done:false};
 $('cMsg').textContent='بنحفظ…';$('cMsg').className='adm-msg ok';
 saveCal(doc).then(function(){
  $('cMsg').textContent='✓ اتضاف الموعد.';$('cMsg').className='adm-msg ok';
  $('cTitle').value='';$('cTime').value='';$('cWhere').value='';$('cNote').value='';
  calSel=d;calY=+d.slice(0,4);calM=(+d.slice(5,7))-1;renderCal();renderToday();
 }).catch(function(e){$('cMsg').textContent=errMsg(e);$('cMsg').className='adm-msg';});
};
function saveCal(doc){
 if(DEMO){doc.id='d'+Date.now();CAL.push(doc);sortAll();return Promise.resolve();}
 doc.createdAt=firebase.firestore.FieldValue.serverTimestamp();doc.by=(user&&user.email)||'';
 return db.collection('calendar').add(doc).then(function(ref){doc.id=ref.id;CAL.push(doc);sortAll();});
}
document.addEventListener('click',function(e){
 var b=e.target.closest('[data-delcal]');if(!b)return;
 if(!confirm('حذف الموعد؟'))return;
 var id=b.getAttribute('data-delcal');
 if(DEMO){CAL=CAL.filter(function(a){return a.id!==id;});renderCal();renderToday();return;}
 db.collection('calendar').doc(id).delete().then(function(){CAL=CAL.filter(function(a){return a.id!==id;});renderCal();renderToday();}).catch(function(){alert('تعذر الحذف.');});
});
$('calIcs').onclick=function(){
 var L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Mr Youssef//Portal//AR','CALSCALE:GREGORIAN'];
 CAL.forEach(function(a){
  var d=String(a.date||'').replace(/-/g,'');if(!d)return;
  L.push('BEGIN:VEVENT');L.push('UID:'+(a.id||Math.random())+'@mr-youssef');
  if(a.time){var t=String(a.time).replace(':','');L.push('DTSTART:'+d+'T'+t+'00');
   var dt=new Date(String(a.date)+'T'+a.time+':00');dt.setMinutes(dt.getMinutes()+60);
   L.push('DTEND:'+iso(dt).replace(/-/g,'')+'T'+pad(dt.getHours())+pad(dt.getMinutes())+'00');
  }else{L.push('DTSTART;VALUE=DATE:'+d);L.push('DTEND;VALUE=DATE:'+d);}
  L.push('SUMMARY:'+String(a.title||'موعد').replace(/[\r\n]/g,' '));
  if(a.note)L.push('DESCRIPTION:'+String(a.note).replace(/[\r\n]/g,' '));
  if(a.where)L.push('LOCATION:'+String(a.where).replace(/[\r\n]/g,' '));
  L.push('END:VEVENT');
 });
 L.push('END:VCALENDAR');
 var blob=new Blob([L.join('\r\n')],{type:'text/calendar;charset=utf-8'});
 var a2=document.createElement('a');a2.href=URL.createObjectURL(blob);a2.download='مواعيد-مستر-يوسف.ics';document.body.appendChild(a2);a2.click();a2.remove();
};

/* ---------- الأسر والطلاب ---------- */
function famStudents(fid){return STU.filter(function(s){return s.familyId===fid;});}
function renderFamilies(){
 var q=($('famQ').value||'').trim();
 var list=FAM.filter(function(f){
  if(!q)return true;
  var kids=famStudents(f.id).map(function(s){return s.name;}).join(' ');
  return (String(f.name||'')+' '+(f.phone||'')+' '+kids).indexOf(q)>-1;
 });
 $('famCount').textContent=FAM.length?('('+FAM.length+')'):'';
 $('famList').innerHTML=list.length?list.map(famHtml).join(''):'<div class="adm-empty">'+(FAM.length?'مفيش نتيجة للبحث.':'مفيش أسر لسه. ابدأ بإضافة أسرة فوق.')+'</div>';
}
function famHtml(f){
 var kids=famStudents(f.id);
 var ph=normPhone(f.phone);
 return '<div class="pg-fam"><h3>'+esc(f.name||'')+'</h3>'+
  '<div class="ph">'+(ph?'+'+esc(ph):'مفيش رقم واتساب')+(f.note?' — '+esc(f.note):'')+'</div>'+
  (kids.length?kids.map(function(s){
    return '<div class="pg-kid"><div class="k">'+esc(s.name||'')+(s.code?' <small>'+esc(s.code)+'</small>':'')+(s.grade?'<small>'+esc(s.grade)+'</small>':'')+'</div>'+
     '<button type="button" class="adm-ib" data-rep="'+esc(s.id)+'" title="تقرير">✎</button>'+
     '<button type="button" class="adm-ib warn" data-delstu="'+esc(s.id)+'" title="حذف الطالب">✕</button></div>';
   }).join(''):'<div class="adm-kv" style="padding:6px 0">مفيش طلاب في الأسرة دي.</div>')+
  '<div class="pg-addkid"><input type="text" data-kn="'+esc(f.id)+'" placeholder="اسم الطالب"><input type="text" class="code" data-kc="'+esc(f.id)+'" placeholder="كود"><input type="text" class="code" data-kg="'+esc(f.id)+'" placeholder="الصف"><button type="button" class="adm-ib go" data-addkid="'+esc(f.id)+'">+</button></div>'+
  '<div class="pg-addkid"><button type="button" class="adm-btn dan" data-delfam="'+esc(f.id)+'" style="font-size:12px;padding:7px 14px">حذف الأسرة</button></div>'+
  '</div>';
}
$('famQ').addEventListener('input',renderFamilies);
$('fAdd').onclick=function(){
 var n=$('fName').value.trim(),p=$('fPhone').value.trim();
 if(!n){$('fMsg').textContent='اكتب اسم ولي الأمر.';return;}
 var ph=normPhone(p);
 if(p&&(ph.length<10||ph.length>15)){$('fMsg').textContent='رقم الواتساب شكله غلط. اكتبه بالرمز الدولي أو 01…';return;}
 var doc={name:n,phone:ph,note:$('fNote').value.trim()};
 $('fMsg').textContent='بنحفظ…';$('fMsg').className='adm-msg ok';
 saveFam(doc).then(function(){$('fMsg').textContent='✓ اتضافت الأسرة.';$('fMsg').className='adm-msg ok';$('fName').value='';$('fPhone').value='';$('fNote').value='';renderFamilies();fillSelectors();renderToday();})
  .catch(function(e){$('fMsg').textContent=errMsg(e);$('fMsg').className='adm-msg';});
};
function saveFam(doc){
 if(DEMO){doc.id='f'+Date.now();FAM.push(doc);sortAll();return Promise.resolve();}
 doc.createdAt=firebase.firestore.FieldValue.serverTimestamp();doc.by=(user&&user.email)||'';
 return db.collection('families').add(doc).then(function(ref){doc.id=ref.id;FAM.push(doc);sortAll();});
}
function saveStu(doc){
 if(DEMO){doc.id='s'+Date.now();STU.push(doc);sortAll();return Promise.resolve();}
 doc.createdAt=firebase.firestore.FieldValue.serverTimestamp();doc.by=(user&&user.email)||'';
 return db.collection('students').add(doc).then(function(ref){doc.id=ref.id;STU.push(doc);sortAll();});
}
document.addEventListener('click',function(e){
 var ak=e.target.closest('[data-addkid]');
 if(ak){
  var fid=ak.getAttribute('data-addkid');
  var ni=document.querySelector('[data-kn="'+fid+'"]'),ci=document.querySelector('[data-kc="'+fid+'"]'),gi=document.querySelector('[data-kg="'+fid+'"]');
  var nm=(ni&&ni.value||'').trim();
  if(!nm){alert('اكتب اسم الطالب.');return;}
  saveStu({familyId:fid,name:nm,code:(ci&&ci.value||'').trim(),grade:(gi&&gi.value||'').trim()}).then(function(){renderFamilies();fillSelectors();renderToday();}).catch(function(er){alert(errMsg(er));});
  return;
 }
 var ds=e.target.closest('[data-delstu]');
 if(ds){if(!confirm('حذف الطالب؟'))return;var sid=ds.getAttribute('data-delstu');
  if(DEMO){STU=STU.filter(function(s){return s.id!==sid;});renderFamilies();fillSelectors();renderToday();return;}
  db.collection('students').doc(sid).delete().then(function(){STU=STU.filter(function(s){return s.id!==sid;});renderFamilies();fillSelectors();renderToday();}).catch(function(){alert('تعذر الحذف.');});
  return;
 }
 var df=e.target.closest('[data-delfam]');
 if(df){if(!confirm('حذف الأسرة وطلابها؟ التقارير المحفوظة تفضل موجودة.'))return;var fid2=df.getAttribute('data-delfam');
  var kids=famStudents(fid2);
  if(DEMO){FAM=FAM.filter(function(f){return f.id!==fid2;});STU=STU.filter(function(s){return s.familyId!==fid2;});renderFamilies();fillSelectors();renderToday();return;}
  Promise.all(kids.map(function(s){return db.collection('students').doc(s.id).delete();})).then(function(){return db.collection('families').doc(fid2).delete();})
   .then(function(){FAM=FAM.filter(function(f){return f.id!==fid2;});STU=STU.filter(function(s){return s.familyId!==fid2;});renderFamilies();fillSelectors();renderToday();})
   .catch(function(){alert('تعذر الحذف.');});
  return;
 }
 var rp=e.target.closest('[data-rep]');
 if(rp){var s2=STU.filter(function(x){return x.id===rp.getAttribute('data-rep');})[0];if(s2){$('rFam').value=s2.familyId;fillStuSelect(s2.familyId,s2.id);setTab('report');}return;}
});

/* ---------- تقرير جديد ---------- */
function fillSelectors(){
 var fs=$('rFam');if(!fs)return;
 var keepF=fs.value;
 fs.innerHTML='<option value="">اختار الأسرة</option>'+FAM.map(function(f){return '<option value="'+esc(f.id)+'">'+esc(f.name||'')+'</option>';}).join('');
 if(keepF)fs.value=keepF;
 fillStuSelect(fs.value,'');
 var ms=$('mStu');if(ms){
  var keepM=ms.value;
  ms.innerHTML='<option value="">اختار الطالب</option>'+STU.map(function(s){var f=FAM.filter(function(x){return x.id===s.familyId;})[0];return '<option value="'+esc(s.id)+'">'+esc(s.name||'')+(f?' — '+esc(f.name||''):'')+'</option>';}).join('');
  if(keepM)ms.value=keepM;
 }
}
function fillStuSelect(fid,sel){
 var ss=$('rStu');if(!ss)return;
 var kids=fid?famStudents(fid):[];
 ss.innerHTML='<option value="">اختار الطالب</option>'+kids.map(function(s){return '<option value="'+esc(s.id)+'"'+(s.id===sel?' selected':'')+'>'+esc(s.name||'')+(s.code?' — '+esc(s.code):'')+'</option>';}).join('');
 renderReportForm();
}
$('rFam').onchange=function(){fillStuSelect($('rFam').value,'');};
$('rStu').onchange=function(){renderReportForm();};
function renderReportForm(){
 var sid=$('rStu')?$('rStu').value:'';
 var box=$('rForm');
 if(!sid){box.innerHTML='<div class="adm-empty">اختار الأسرة والطالب عشان تكتب التقرير.</div>';return;}
 var s=STU.filter(function(x){return x.id===sid;})[0];if(!s)return;
 box.innerHTML='<div class="adm-sect"><span class="n">٢</span>تقرير '+esc(s.name||'')+'</div>'+
  '<div class="adm-card">'+
  '<div class="pg-grid2"><div class="adm-fld"><label for="rDate">التاريخ</label><input id="rDate" type="date" value="'+todayIso()+'"></div>'+
  '<div class="adm-fld"><label for="rAtt">الحضور</label><select id="rAtt"><option value="present">حاضر</option><option value="absent">غائب</option><option value="late">تأجيل</option></select></div></div>'+
  '<div class="adm-fld"><label for="rLevel">التقييم</label><select id="rLevel"><option value="">بدون تقييم</option>'+LEVELS.map(function(l){return '<option>'+l+'</option>';}).join('')+'</select></div>'+
  '<div class="adm-fld"><label for="rStudy">ما دُرس</label><textarea id="rStudy" placeholder="مثال: الوحدة الثانية — قراءة وشرح + تدريب على الأفعال"></textarea></div>'+
  '<div class="adm-fld"><label for="rHome">الواجب</label><textarea id="rHome" placeholder="مثال: صفحة 12 من الملزمة"></textarea></div>'+
  '<div class="adm-fld"><label for="rNotes">ملاحظات</label><textarea id="rNotes" placeholder="مثال: يحتاج مراجعة الحركات"></textarea></div>'+
  '<div class="adm-fld"><label for="rNext">الخطوة الجاية (اختياري)</label><textarea id="rNext"></textarea></div>'+
  '<div class="adm-msg" id="rMsg" role="alert"></div>'+
  '<button class="adm-btn pri block" id="rSave" type="button">حفظ وإرسال على واتساب</button>'+
  '<button class="adm-btn block" id="rSaveOnly" type="button">حفظ بدون إرسال</button>'+
  '</div>'+
  '<div class="pg-msgbox" id="rPreview"></div>'+
  '<div class="pg-printbar"><button class="adm-btn" id="rPreviewBtn" type="button">تحديث المعاينة</button></div>';
 $('rPreviewBtn').onclick=previewRep;
 $('rSaveOnly').onclick=function(){doSave(false);};
 $('rSave').onclick=function(){doSave(true);};
 ['rStudy','rHome','rNotes','rNext','rLevel','rAtt','rDate'].forEach(function(id){var el=$(id);if(el)el.addEventListener('input',previewRep);});
 previewRep();
}
function readRepForm(){
 var s=STU.filter(function(x){return x.id===$('rStu').value;})[0];
 var f=FAM.filter(function(x){return x.id===s.familyId;})[0]||{};
 return {studentId:s.id,studentName:s.name||'',familyId:s.familyId,familyName:f.name||'',phone:normPhone(f.phone),
  date:$('rDate').value||todayIso(),attendance:$('rAtt').value||'present',level:$('rLevel').value,
  study:$('rStudy').value.trim(),homework:$('rHome').value.trim(),notes:$('rNotes').value.trim(),next:$('rNext').value.trim()};
}
function previewRep(){
 if(!$('rPreview'))return;
 try{$('rPreview').textContent=reportText(readRepForm());}catch(e){}
}
function doSave(send){
 if(!$('rStu')||!$('rStu').value){alert('اختار الطالب.');return;}
 var r=readRepForm();
 if(!r.study&&!r.homework&&!r.notes&&!r.level){$('rMsg').textContent='اكتب حاجة في التقرير الأول.';return;}
 $('rMsg').textContent='بنحفظ…';$('rMsg').className='adm-msg ok';
 var doc={};for(var k in r)doc[k]=r[k];
 saveRep(doc).then(function(){
  $('rMsg').textContent='✓ اتحفظ التقرير.';$('rMsg').className='adm-msg ok';
  $('rPreview').textContent=reportText(r)+(r.phone?'':'\n\n⚠ الأسرة ملهاش رقم واتساب. ضيفه من «الأسر والطلاب».');
  var box=document.createElement('div');box.className='pg-printbar';
  box.innerHTML='<button type="button" class="pg-wa" id="rSendWa">إرسال على واتساب</button>';
  $('rPreview').insertAdjacentElement('afterend',box);
  $('rSendWa').onclick=function(){waSend(r.phone,reportText(r));};
  if(send)waSend(r.phone,reportText(r));
  renderReports();renderToday();
 }).catch(function(e){$('rMsg').textContent=errMsg(e);$('rMsg').className='adm-msg';});
}
function saveRep(doc){
 if(DEMO){doc.id='r'+Date.now();REP.unshift(doc);sortAll();return Promise.resolve(doc);}
 doc.createdAt=firebase.firestore.FieldValue.serverTimestamp();doc.by=(user&&user.email)||'';
 return db.collection('reports').add(doc).then(function(ref){doc.id=ref.id;REP.unshift(doc);sortAll();return doc;});
}

/* ---------- التقارير المحفوظة ---------- */
function renderReports(){
 var q=($('repQ').value||'').trim();
 var list=REP.filter(function(r){return !q||String(r.studentName||'').indexOf(q)>-1;}).slice(0,80);
 $('repList').innerHTML=list.length?list.map(function(r){
  return '<div class="pg-item"><div class="t"><b>'+esc(r.studentName||'')+'<span class="pg-chip '+(r.attendance==='present'?'g':(r.attendance==='absent'?'r':'y'))+'">'+esc(ATT[r.attendance]||'حاضر')+'</span>'+(r.level?'<span class="pg-chip y">'+esc(r.level)+'</span>':'')+'</b>'+
   '<small>'+wd(r.date)+' '+fmtDate(r.date)+(r.familyName?' — '+esc(r.familyName):'')+'</small>'+
   (r.study?'<small>'+esc(String(r.study).slice(0,90))+'</small>':'')+'</div>'+
   '<div class="acts"><button type="button" class="pg-wa" data-wa="'+esc(r.id)+'">واتساب</button>'+
   '<button type="button" class="adm-ib warn" data-delrep="'+esc(r.id)+'">✕</button></div></div>';
 }).join(''):'<div class="adm-empty">مفيش تقارير لسه.</div>';
}
$('repQ').addEventListener('input',renderReports);
document.addEventListener('click',function(e){
 var b=e.target.closest('[data-wa]');if(!b)return;
 var id=b.getAttribute('data-wa');
 var r=REP.filter(function(x){return x.id===id;})[0];
 if(r)waSend(r.phone,reportText(r));
});
document.addEventListener('click',function(e){
 var b=e.target.closest('[data-delrep]');if(!b)return;
 if(!confirm('حذف التقرير؟'))return;var id=b.getAttribute('data-delrep');
 if(DEMO){REP=REP.filter(function(r){return r.id!==id;});renderReports();renderToday();return;}
 db.collection('reports').doc(id).delete().then(function(){REP=REP.filter(function(r){return r.id!==id;});renderReports();renderToday();}).catch(function(){alert('تعذر الحذف.');});
});

/* ---------- تقرير الشهر ---------- */
$('mGo').onclick=function(){
 var sid=$('mStu').value,m=$('mMonth').value;
 if(!sid){alert('اختار الطالب.');return;}
 if(!m){alert('اختار الشهر.');return;}
 var s=STU.filter(function(x){return x.id===sid;})[0];
 var f=FAM.filter(function(x){return x.id===s.familyId;})[0]||{};
 var rows=REP.filter(function(r){return r.studentId===sid&&String(r.date||'').slice(0,7)===m;}).sort(function(a,b){return String(a.date).localeCompare(String(b.date));});
 var att={present:0,absent:0,late:0};rows.forEach(function(r){att[r.attendance]=(att[r.attendance]||0)+1;});
 var h='<div class="pg-sheet"><h2>تقرير '+esc(s.name||'')+' — '+monthLabel(m)+'</h2>'+
  '<div class="sub">'+esc(f.name||'')+' · عدد الحصص: '+rows.length+'</div>'+
  '<div class="box">الحضور: حاضر '+att.present+' — غياب '+att.absent+' — تأجيل '+att.late+'</div>';
 if(rows.length){
  h+='<table><thead><tr><th>التاريخ</th><th>الحضور</th><th>التقييم</th><th>ما دُرس</th><th>الواجب</th><th>ملاحظات</th></tr></thead><tbody>'+
   rows.map(function(r){return '<tr><td>'+fmtDate(r.date)+'</td><td>'+esc(ATT[r.attendance]||'')+'</td><td>'+esc(r.level||'—')+'</td><td>'+esc(r.study||'—')+'</td><td>'+esc(r.homework||'—')+'</td><td>'+esc(r.notes||'—')+'</td></tr>';}).join('')+
   '</tbody></table>';
 }else{h+='<div class="box">مفيش تقارير مسجلة في الشهر ده.</div>';}
 h+='<div class="adm-fld"><label class="pg-lbl" for="mSum">خلاصة الشهر (تظهر في الورقة والرسالة)</label><textarea id="mSum" placeholder="مثال: تحسن في القراءة، محتاج يثبّت الإملاء"></textarea></div>'+
  '<div class="pg-printbar"><button class="adm-btn pri" id="mPrint" type="button">طباعة / حفظ PDF</button>'+
  '<button class="adm-btn" id="mWa" type="button">إرسال على واتساب</button></div></div>';
 $('printWrap').innerHTML=h;$('printWrap').hidden=false;
 $('mPrint').onclick=function(){
  var sum=$('mSum').value.trim();
  var sheet=$('printWrap').querySelector('.pg-sheet');
  if(sum){var b=document.createElement('div');b.className='box';b.innerHTML='<b>خلاصة الشهر:</b><br>'+esc(sum).replace(/\n/g,'<br>');sheet.appendChild(b);}
  var btns=sheet.querySelector('.pg-printbar');if(btns)btns.remove();
  var fld=sheet.querySelector('.adm-fld');if(fld)fld.remove();
  window.print();
 };
 $('mWa').onclick=function(){
  var sum=$('mSum').value.trim();
  waSend(f.phone,monthText(s,m,rows,sum));
 };
};

/* ---------- بيانات العرض التجريبي ---------- */
function seedDemo(){
 FAM=[{id:'f1',name:'أسرة تجريبية',phone:'201000000001',note:'تجريبي'},{id:'f2',name:'أسرة ثانية',phone:'201000000002',note:''}];
 STU=[{id:'s1',familyId:'f1',name:'طالب تجريبي أول',code:'ط.9001',grade:'أولى إعدادي'},{id:'s2',familyId:'f1',name:'طالبة تجريبية',code:'ط.9002',grade:'تانية إعدادي'},{id:'s3',familyId:'f2',name:'طالب تجريبي تاني',code:'ط.9003',grade:'أولى ابتدائي'}];
 var t=todayIso(),d1=new Date();d1.setDate(d1.getDate()+1);
 CAL=[{id:'c1',title:'حصة طالب تجريبي أول',date:t,time:'17:00',type:'lesson',where:'أونلاين',note:'الوحدة الثانية'},
      {id:'c2',title:'امتحان تجريبي',date:iso(d1),time:'18:30',type:'exam',where:'',note:''}];
 REP=[{id:'r1',studentId:'s1',studentName:'طالب تجريبي أول',familyId:'f1',familyName:'أسرة تجريبية',phone:'201000000001',date:t,attendance:'present',level:'جيد جدًا',study:'الوحدة الثانية — قراءة وشرح',homework:'صفحة 12',notes:'يحتاج مراجعة الحركات',next:''}];
 sortAll();
}

/* ---------- بدء ---------- */
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
