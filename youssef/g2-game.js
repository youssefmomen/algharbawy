(function(){
'use strict';
var S=window.G2_SECTIONS,KEY='my-g2-progress',PER=10;
var $=function(i){return document.getElementById(i)};
var AR='٠١٢٣٤٥٦٧٨٩';
function ar(n){return String(n).replace(/\d/g,function(d){return AR[d]})}
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}}
function save(p){try{localStorage.setItem(KEY,JSON.stringify(p))}catch(e){}}
var prog=load(),muted=false;try{muted=localStorage.getItem('my-g2-mute')==='1'}catch(e){}
var ac=null;
function tone(f,d,t,v){if(muted)return;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();var o=ac.createOscillator(),g=ac.createGain();o.type=t||'sine';o.frequency.value=f;g.gain.value=v||.08;o.connect(g);g.connect(ac.destination);var n=ac.currentTime;g.gain.setValueAtTime(v||.08,n);g.gain.exponentialRampToValueAtTime(.0001,n+d);o.start(n);o.stop(n+d)}catch(e){}}
function sOk(){tone(660,.14);setTimeout(function(){tone(880,.2)},110)}
function sNo(){tone(200,.25,'triangle',.1)}
function sWin(){[523,659,784,1047].forEach(function(f,i){setTimeout(function(){tone(f,.25)},i*140)})}
function shuf(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function stars(n){var s='';for(var i=0;i<3;i++)s+=i<n?'★':'<s>★</s>';return s}
function sheet(){return S.concat([{id:'all',t:'التحدي الشامل',d:'أسئلة متنوعة من كل المستويات',q:null}])}
var LV=sheet(),cur=null,qs=[],idx=0,score=0,ans=false;
function show(id){['home','play','end'].forEach(function(x){$(x).classList.toggle('hide',x!==id)});window.scrollTo(0,0)}
function menu(){
 var h='';
 LV.forEach(function(l,i){var best=prog[l.id]||0;var cnt=l.q?l.q.length:'';
  h+='<button type="button" data-i="'+i+'"><span class="n">'+ar(i+1)+'</span><span><b>'+l.t+'</b><i>'+l.d+'</i></span><span class="st">'+stars(best)+'</span></button>'});
 $('lv').innerHTML=h;
 $('mute').textContent=muted?'الصوت: متوقف':'الصوت: مفعّل';
 show('home');
}
$('lv').addEventListener('click',function(e){var b=e.target.closest('button[data-i]');if(b)start(+b.dataset.i)});
$('mute').onclick=function(){muted=!muted;try{localStorage.setItem('my-g2-mute',muted?'1':'0')}catch(e){};$('mute').textContent=muted?'الصوت: متوقف':'الصوت: مفعّل'};
function start(i){
 cur=LV[i];var pool=cur.q;
 if(!pool){pool=[];S.forEach(function(s){pool=pool.concat(shuf(s.q).slice(0,4))})}
 qs=shuf(pool).slice(0,PER);idx=0;score=0;
 $('lvname').textContent=cur.t;$('stars').textContent='النجوم: '+ar(0);
 show('play');next();
}
function next(){
 if(idx>=qs.length)return finish();
 var q=qs[idx];ans=false;
 $('cnt').textContent='السؤال '+ar(idx+1)+' من '+ar(qs.length);
 $('pb').style.width=(idx/qs.length*100)+'%';
 $('q').textContent=q[0];
 var o=shuf([q[1]].concat(q[2]));
 var h='';o.forEach(function(t,k){h+='<button type="button" class="opt" data-t="'+k+'">'+t+'</button>'});
 $('opts').className='opts';$('opts').innerHTML=h;$('opts').dataset.ok=o.indexOf(q[1]);
 $('fb').classList.remove('on');$('nx').classList.remove('on');
 $('nx').textContent=idx===qs.length-1?'عرض النتيجة':'السؤال التالي';
}
var OK=['برافو يا بطل! إجابة صح.','ممتاز! كمّل كده.','شاطر قوي! نجمة جديدة ليك.','عاش! إنت فاهم الدرس كويس.'];
var NO=['ولا يهمك، حاول تاني في السؤال الجاي.','قربت! خد بالك من الإجابة الصح.','مفيش مشكلة، الغلطة بتعلّمنا.'];
$('opts').addEventListener('click',function(e){
 var b=e.target.closest('.opt');if(!b||ans)return;ans=true;
 var okI=+$('opts').dataset.ok,pick=+b.dataset.t,all=$('opts').children,good=pick===okI;
 $('opts').classList.add('done');all[okI].classList.add('ok');
 if(good){score++;sOk();fly(b);$('stars').textContent='النجوم: '+ar(score)}else{b.classList.add('no');sNo()}
 var m=good?OK:NO;$('fbt').textContent=(good?'':'الإجابة الصحيحة: «'+qs[idx][1]+'». ')+m[Math.floor(Math.random()*m.length)];
 $('fbi').src='assets/img/'+(good?'mr-youssef-celebrating.png':'mr-youssef-encouraging.png');
 $('fb').classList.add('on');$('nx').classList.add('on');
 $('pb').style.width=((idx+1)/qs.length*100)+'%';
 setTimeout(function(){$('nx').scrollIntoView({block:'nearest',behavior:'smooth'})},120);
});
$('nx').onclick=function(){idx++;next()};
function fly(el){
 var r=el.getBoundingClientRect();
 for(var i=0;i<7;i++){var s=document.createElement('span');s.className='fl';s.textContent='★';
  s.style.left=(r.left+r.width/2)+'px';s.style.top=(r.top+r.height/2)+'px';
  s.style.setProperty('--dx',(Math.random()*160-80)+'px');s.style.setProperty('--r',(Math.random()*120-60)+'deg');
  document.body.appendChild(s);setTimeout(function(x){return function(){x.remove()}}(s),1000)}
}
function finish(){
 var p=score/qs.length,n=p>=.9?3:p>=.7?2:p>=.4?1:0;
 if((prog[cur.id]||0)<n){prog[cur.id]=n;save(prog)}
 $('eb').innerHTML=stars(n);$('es').textContent='نتيجتك: '+ar(score)+' من '+ar(qs.length);
 $('em').textContent=n===3?'ما شاء الله! أنت بطل في اللغة العربية.':n===2?'أحسنت! نتيجة جميلة، حاول مرة أخرى لتنال ثلاث نجوم.':n===1?'بداية جيدة. أعد المحاولة وستتحسن نتيجتك.':'لا بأس. راجع الدرس وأعد المحاولة، وأنت قادر على النجاح.';
 $('ei').src='assets/img/'+(n>=2?'mr-youssef-celebrating.png':'mr-youssef-encouraging.png');
 show('end');if(n>=2)sWin();
}
$('again').onclick=function(){start(LV.indexOf(cur))};
$('menu').onclick=menu;$('back').onclick=menu;
menu();
})();
