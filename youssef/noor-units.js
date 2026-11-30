/* وحدات نور البيان: تقسيم الدروس (أرقام الدروس من ١ إلى ٩٤) */
window.NOOR_UNITS=[
{t:"حروف الهجاء والحركات",from:1,to:22},
{t:"المدود",from:23,to:37},
{t:"السكون",from:38,to:48},
{t:"التنوين والمراجعة",from:49,to:60},
{t:"الشدة",from:61,to:75},
{t:"أحكام الترتيل",from:76,to:87},
{t:"الرسم القرآني والرسم الإملائي",from:88,to:94}
];
window.NoorStore={k:"noor_done_v1",get:function(){try{return JSON.parse(localStorage.getItem(this.k)||"{}")}catch(e){return{}}},mark:function(id){var d=this.get();d[id]=1;try{localStorage.setItem(this.k,JSON.stringify(d))}catch(e){}}};
