var P=location.pathname.split('/').filter(Boolean);var FI=P.indexOf('full');var DEPTH=FI>=0?P.length-FI-1:0;var ROOT='../'.repeat(DEPTH);var ASSETS=ROOT+'../assets/';var CATS=[['Corporate','corporate'],['Fast Food','fast-food'],['Security','security'],['Warehouse','warehouse'],['Driving','driving'],['Healthcare','healthcare'],['Healthcare Leadership','healthcare-leadership'],['Office / Admin','office-admin'],['Retail','retail'],['Construction','construction'],['Customer Service','customer-service'],['Work From Home','work-from-home'],['No Experience Needed','no-experience-needed'],['Second Chance','second-chance']];function catSlug(n){var f=CATS.filter(function(c){return c[0]===n});return f.length?f[1]:''}var AREAS=[['Downtown Houston',0],['East End Houston',4],['Medical Center',7],['Galleria / Uptown',9],['Energy Corridor',17],['Sugar Land',20],['Pasadena',15],['Baytown',28],['Pearland',18],['Katy',29],['Cypress',28],['The Woodlands',30],['Humble',20],['Conroe',40],['Spring',24],['Tomball',30]];function payNums(p){
 var m=/^\$([\d.]+)(?:\s*[–-]\s*\$([\d.]+))?\/(hr|yr)$/.exec(p.replace(/,/g,''));
 if(!m)return [0,0];
 var k=m[3]==='yr'?2080:1;
 return [+m[1]/k,+(m[2]||m[1])/k];
}function payLow(j){return j.low}function payHigh(j){return j.high}function byNewest(a,b){
 var pa=Number.isFinite(a.posted)?a.posted:Infinity;
 var pb=Number.isFinite(b.posted)?b.posted:Infinity;
 if(pa!==pb)return pa-pb;
 return 0;
}function sortJobs(list,mode){var l=list.slice();if(mode==='pay')l.sort(function(a,b){return payHigh(b)-payHigh(a)||a.posted-b.posted});else if(mode==='close')l.sort(function(a,b){return (a.mi>0?a.mi:Infinity)-(b.mi>0?b.mi:Infinity)||byNewest(a,b)});else l.sort(byNewest);return l}function rankJobs(list,q,mode){
 function norm(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').replace(/\s+/g,' ').trim();}
 function canonLoc(s){return norm(String(s||'').split(',')[0]);}
 var phrase=norm(q);
 var toks=phrase.split(' ').filter(function(t){return t.length>1;});
 if(!toks.length)return sortJobs(list,mode);
 function scoreJob(j){
  var title=' '+norm(j.t)+' ';
  var category=' '+norm(j.c)+' ';
  var company=' '+norm(j.co)+' ';
  var area=' '+norm(canonLoc(j.loc||j.a))+' ';
  var titleHits=0,categoryHits=0,companyHits=0,areaHits=0;
  toks.forEach(function(t){
   if(tokHit(title,t))titleHits++;
   if(tokHit(category,t))categoryHits++;
   if(tokHit(company,t))companyHits++;
   if(tokHit(area,t))areaHits++;
  });
  var allTitle=titleHits===toks.length?1:0;
  var exactPhrase=(allTitle&&toks.length>=2&&title.indexOf(' '+phrase+' ')!==-1)?1:0;
  return [allTitle,exactPhrase,titleHits,categoryHits,companyHits,areaHits];
 }
 var ordered=list.slice().sort(byNewest);
 var ranked=ordered.map(function(j,i){return {job:j,score:scoreJob(j),position:i};});
 ranked.sort(function(a,b){
  for(var i=0;i<a.score.length;i++){var diff=b.score[i]-a.score[i];if(diff)return diff;}
  return a.position-b.position;
 });
 return ranked.map(function(r){return r.job;});
}
function postedLabel(j){if(j.posted===0)return 'Posted today';if(j.posted===1)return 'Posted 1 day ago';return 'Posted '+j.posted+' days ago'}var JOBS=[];
const JOBS_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNyenJ6a3B1aWxqYnB6eGNwdmt1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgyMTQyMzIsImV4cCI6MjExMzc5MDIzMn0.SwfCMYLl7FT5XVzII17bL4eyTMoyLUxPCROqilXS-_g";
const JOBS_ENDPOINT = "https://srzrzkpuiljbpzxcpvku.supabase.co/rest/v1/jobs";
const JOB_COLUMNS = "id,site_id,source,status,title,company,company_key,location_text,distance_mi,category,tags,pay_min,pay_max,pay_period,pay_text_raw,pay_is_estimate,description_snippet,description_full,qualifications,apply_url,posted_at,expires_at,job_type";

var BOARD_TOTAL = null;
function boardTotal(){ return BOARD_TOTAL == null ? JOBS.length : BOARD_TOTAL; }
function fetchBoardTotal(){
  var today = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Chicago', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());
  return fetch(JOBS_ENDPOINT + '?status=eq.live&select=id&limit=0&or=(expires_at.is.null,expires_at.gte.' + today + ')', {headers:{apikey:JOBS_ANON_KEY, Prefer:'count=exact'}})
    .then(function(r){ var cr = r.headers.get('content-range') || ''; var total = cr.split('/').pop(); return total ? Number(total) : null; })
    .then(function(total){
      if(total != null){
        BOARD_TOTAL = total;
        var c = document.getElementById('count');
        if(c){ var m = c.textContent.match(/^([\d,]+) of /); if(m) c.textContent = m[1] + ' of ' + BOARD_TOTAL + ' listings shown'; }
      }
      return BOARD_TOTAL;
    })
    .catch(function(){ return null; });
}
fetchBoardTotal();
const houstonDate = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'});
function activeRow(r,day,now){
 if(r.status!=='live')return false;
 if(r.expires_at==null)return true;
 return String(r.expires_at).slice(0,10)>=day;
}
function safeURL(raw){
 try{var u=new URL(raw);return /^(https|http):$/.test(u.protocol)&&!u.username&&!u.password?u.href:''}catch(e){return ''}
}
function shiftFromText(s){var t=' '+(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ')+' ';if(/\b(night shift|nights?|3rd shift|third shift|overnight|graveyard)\b/.test(t))return 'Night';if(/\b(evening shift|evenings?|2nd shift|second shift|swing shift)\b/.test(t))return 'Evening';if(/\b(day shift|daytime|1st shift|first shift)\b/.test(t))return 'Day';if(/\b(weekend shift|weekends?)\b/.test(t))return 'Weekend';if(/\b(flexible shift|flexible schedule|flexible hours|flexible working|flexible work)\b/.test(t))return 'Flexible';return '';}/* F1: closed job-type vocabulary + Houston-area allowlist.
   Raw feed strings never reach a filter. Priority order = array order:
   Internship > Contract > Temporary > Part-time > Full-time. */
var JOB_TYPES=['Full-time','Part-time','Contract','Temporary','Internship'];
var JOB_TYPE_RULES=[
 ['Internship',/\b(intern|internship|co-?op)\b/i],
 ['Contract',  /\b(contract|contractor|contract-to-hire|c2c|corp-to-corp|1099|freelanc\w*)\b/i],
 ['Temporary', /\b(temporary|temp|seasonal|fixed-term|term-limited|interim|locums?)\b/i],
 ['Part-time', /\b(part[\s-]?time|per\s+diem|prn)\b/i],
 ['Full-time', /\bfull[\s-]?time\b/i]
];
function normalizeJobType(raw){
  if(raw==null)return null;
  var s=String(raw).trim();
  if(!s)return null;
  if(/^ft$/i.test(s))return 'Full-time';
  if(/^pt$/i.test(s))return 'Part-time';
  s=s.replace(/\b(not|no longer|non)[\s-]+(a\s+)?(full[\s-]?time|part[\s-]?time|contract|temporary|internship)\b/gi,' ');
  for(var i=0;i<JOB_TYPE_RULES.length;i++)
    if(JOB_TYPE_RULES[i][1].test(s))return JOB_TYPE_RULES[i][0];
  return null; /* schedule sentences / shift prose / no signal */
}
var HOUSTON_AREAS=['Downtown Houston','East End Houston','Medical Center',
 'Galleria / Uptown','Energy Corridor','Houston','Katy','Cypress','Spring',
 'Humble','Kingwood','Atascocita','Tomball','Conroe','The Woodlands','Magnolia',
 'Pasadena','Baytown','Channelview','Deer Park','La Porte','Galena Park',
 'Jacinto City','South Houston','Pearland','Friendswood','League City',
 'Clear Lake','Webster','Seabrook','Kemah','Dickinson','Texas City','Galveston',
 'La Marque','Santa Fe','Alvin','Angleton','Lake Jackson','Sugar Land',
 'Missouri City','Stafford','Richmond','Rosenberg','Fulshear','Bellaire',
 'West University Place','Jersey Village','Hedwig Village','Memorial',
 'Heights','Montrose','Midtown','Alief','Sharpstown','Gulfton','Aldine',
 'Greenspoint','Willowbrook','Hockley','Waller','Brookshire','Sealy',
 'Dayton','Liberty','Cleveland','New Caney','Porter','Splendora','Willis',
 'Montgomery','Manvel','Fresno','Sienna','Rosharon','Needville','Anahuac',
 'Mont Belvieu','Highlands','Crosby','Huffman','Spring Branch'];
var AREA_ALIASES={'downtown':'Downtown Houston','east end':'East End Houston',
 'galleria':'Galleria / Uptown','uptown':'Galleria / Uptown',
 'sugarland':'Sugar Land','laporte':'La Porte','the heights':'Heights',
 'sienna plantation':'Sienna','clear lake city':'Clear Lake',
 'woodlands':'The Woodlands'};
var AREA_DENY=/\b(usps|official|mine|west texas|east texas|north texas|south texas|central texas|texas|harris county|fort bend county|montgomery county|galveston county|brazoria county|liberty county|chambers county|waller county|inc|llc|corp|company|remote|anywhere)\b/i;
function normalizeArea(raw){
  if(raw==null)return null;
  var s=String(raw).split(',')[0].trim()
        .replace(/\s+(tx|texas)$/i,'').replace(/\s+/g,' ');
  var key=s.toLowerCase();
  if(AREA_ALIASES[key])return AREA_ALIASES[key];
  for(var i=0;i<HOUSTON_AREAS.length;i++)
    if(HOUSTON_AREAS[i].toLowerCase()===key)return HOUSTON_AREAS[i];
  if(s.length<3||s.length>30||s.split(' ').length>4)return null;
  if(!/^[A-Za-z][A-Za-z'’ -]*$/.test(s))return null;
  if(AREA_DENY.test(s))return null;
  return null; /* not a known Houston-area place: creates no filter option */
}
function extractHourlyRateFromTitle(title){
 if(title==null)return null;
 var m=String(title).match(/\$\s*([\d,]+(?:\.\d{1,2})?)\s*(?:(?:-|\u2013|\u2014|to)\s*\$?\s*([\d,]+(?:\.\d{1,2})?))?\s*(?:\/\s*(?:hr|hour)s?|per\s+hour|an?\s+hour|hourly)\b/i);
 if(!m)return null;
 var low=parseFloat(String(m[1]).replace(/,/g,''));
 var high=m[2]?parseFloat(String(m[2]).replace(/,/g,'')):low;
 if(!isFinite(low)||!isFinite(high)||low<=0||high<low)return null;
 return {low:low,high:high};
}
function formatHourlyAmount(n){return '$'+(Number.isInteger(n)?String(n):n.toFixed(2));}
function formatHourlyRange(low,high){return low===high?formatHourlyAmount(low)+'/hr':formatHourlyAmount(low)+'\u2013'+formatHourlyAmount(high)+'/hr';}
var HOURLY_LANES={'Warehouse':1,'Retail':1,'Fast Food':1,'Food Service':1,'Driving':1,'Customer Service':1,'Construction':1};
var HOURLY_TITLE=/technician|mechanic|painter|welder|electrician|plumber|hvac|carpenter|machinist|forklift|lcsw|social worker|\brn\b|registered nurse/i;
function extractWeeklyRateFromTitle(title){
 var m=String(title||'').match(/\$([\d,]+(?:\.\d+)?)(?:\s*(?:to|-|\u2013)\s*\$([\d,]+(?:\.\d+)?))?\s*(?:per\s+week|\/week|\/wk|weekly)/i);
 if(!m)return null;
 var low=Number(m[1].replace(/,/g,''));
 var high=m[2]?Number(m[2].replace(/,/g,'')):low;
 if(!Number.isFinite(low)||low<=0||!Number.isFinite(high)||high<low)return null;
 return {low:low,high:high};
}
function formatWeeklyAmount(n){var s=Number.isInteger(n)?String(n):n.toFixed(2);var parts=s.split('.');parts[0]=parts[0].replace(/\B(?=(\d{3})+(?!\d))/g,',');return '$'+parts.join('.');}
function formatWeeklyRange(low,high){
 return low===high?formatWeeklyAmount(low)+'/week':formatWeeklyAmount(low)+'\u2013'+formatWeeklyAmount(high)+'/week';
}
function stripText(s){
 return String(s||'')
  .replace(/```[A-Za-z]* ?/g,'')
  .replace(/\*\*([^\r\n]+?)\*\*|__([^\r\n]+?)__/g,'$1$2')
  .replace(/\*(?!\s)([^*\r\n]*?[^\s*])\*/g,'$1')
  .replace(/(^|[^\p{L}\p{N}])_(?!\s)([^_\r\n]*?[^\s_])_(?![\p{L}\p{N}])/gu,'$1$2')
  .replace(/^#+ +/gm,'')
  .replace(/^\* /gm,'')
  .replace(/^ {2,}/,' ');
}
function makeJob(r,day){
 var cats=CATS.find(function(pair){return pair.includes(r.category)});
 var source={usajobs:'USAJobs',adzuna:'Adzuna',direct:'Direct employer',employer:'Direct employer'}[r.source];
 if(!source || typeof source!=='string'||!Number.isSafeInteger(r.id))throw Error('Unknown listing source');
 var legacy=Number.isSafeInteger(r.site_id)&&r.site_id>0;
 var locationText=String(r.location_text||'');
 var pay=r.pay_is_estimate===true?null:r.pay_text_raw;
 var posted=r.posted_at&&String(r.posted_at).slice(0,10);
 var rate=r.pay_period==='yr'?2080:r.pay_period==='hr'?1:null;
 var titleRate=r.pay_period==='yr'?extractHourlyRateFromTitle(r.title):null;
 var weeklyRate=extractWeeklyRateFromTitle(r.title);
 var jt=String(r.job_type||'').toLowerCase();
 var isPartTime=jt.indexOf('part-time')!==-1||jt.indexOf('part time')!==-1;
 var isFullTime=jt.indexOf('full-time')!==-1||jt.indexOf('full time')!==-1;
 var annualHigh=Number(r.pay_max||r.pay_min||0);
 var convertedHigh=r.pay_period==='yr'&&annualHigh>0?annualHigh/2080:0;
 var convertedLow=r.pay_period==='yr'&&Number(r.pay_min||0)>0?Number(r.pay_min)/2080:0;
 var h=Number(r.pay_min||0)/2080;
 var isConversion=source==='Adzuna'&&
   r.pay_period==='yr'&&
   r.pay_is_estimate!==true&&
   pay!=null&&String(pay).trim()!==''&&
   h>0&&Math.abs(h-Math.round(h*100)/100)<1e-9;
 var displayPay;
 var payGuarded=false;
 if(pay==null||!String(pay).trim()){displayPay='Pay not listed';}
 else if(weeklyRate){displayPay=formatWeeklyRange(weeklyRate.low,weeklyRate.high);}
 else if(r.pay_period==='hr'){displayPay=String(pay);}
 else if(r.pay_period==='yr'&&titleRate){displayPay=formatHourlyRange(titleRate.low,titleRate.high);}
 else if(isConversion){displayPay='Pay not listed';}
 else{displayPay=String(pay);}
 if(isConversion){payGuarded=true;}
 else if(pay!=null&&String(pay).trim()&&!weeklyRate&&!titleRate&&r.pay_period==='yr'&&convertedHigh>75&&!isPartTime&&HOURLY_LANES[String(r.category||'')]){payGuarded=true;}
 else if(pay!=null&&String(pay).trim()&&!weeklyRate&&!titleRate&&r.pay_period==='yr'&&convertedHigh>75&&!isPartTime&&HOURLY_TITLE.test(String(r.title||''))&&!/nurse practitioner/i.test(String(r.title||''))){payGuarded=true;}
 var tags=Array.isArray(r.tags)?r.tags:[];
 var shift=tags.find(function(tag){return /^(day|night|evening|weekend|flexible)( shift)?$/i.test(tag)})||shiftFromText((r.title||'')+' '+(r.description_snippet||'')+' '+(r.qualifications||''))||'';
 return {
  id:legacy?r.site_id:'row-'+r.id,src:source,t:String(r.title||''),co:String(r.company||''),ck:String(r.company_key||''),
  c:cats?cats[0]:String(r.category||'Other'),a:normalizeArea(locationText)||'',loc:locationText,
  mi:Number(r.distance_mi)>0?Number(r.distance_mi):null,
  pay:displayPay,
  low:payGuarded?0:(pay&&rate?Number(r.pay_min||0)/rate:0),high:payGuarded?0:(pay&&rate?Number(r.pay_max||r.pay_min||0)/rate:0),
  type:normalizeJobType(r.job_type)||'',shift:shift,sh:shift.split(' ')[0].toLowerCase(),tags:tags.join(' '),
  d:stripText(r.description_snippet||''),df:stripText(r.description_full||''),q:String(r.qualifications||''),url:safeURL(r.apply_url),
  posted:posted&&Number.isFinite(Date.parse(posted))?Math.max(0,(Date.parse(day)-Date.parse(posted))/86400000):Infinity,postedDate:posted||'',
  close:r.expires_at||'',expires:r.expires_at
 };
}
async function readPage(params,signal){
 var url=new URL(JOBS_ENDPOINT);
 url.search=new URLSearchParams(Object.assign({status:'eq.live',select:JOB_COLUMNS,order:'id.asc',limit:500},params));
 var res=await fetch(url,{signal:signal,cache:'no-store',credentials:'omit',headers:{
  apikey:JOBS_ANON_KEY,Authorization:'Bearer '+JOBS_ANON_KEY,Prefer:'count=exact'
 }});
 if(!res.ok)throw Error('Listings HTTP '+res.status);
 var data=await res.json();
 if(!Array.isArray(data))throw Error('Invalid listings response');
 var m=/\/(\d+)$/.exec(res.headers.get('content-range')||'');
 return {rows:data,count:m?Number(m[1]):null};
}
async function readJobs(detail,signal){
 var rows=[],cursor=null;
 if(detail){
  var key=new URLSearchParams(location.search).get('id')||'';
  if(!/^(row-)?[1-9]\d*$/.test(key))return [];
  var query=key.startsWith('row-')?{id:'eq.'+key.slice(4)}:{site_id:'eq.'+key};
  var selected=await readPage({...query,select:JOB_COLUMNS+',qualifications,description_full',limit:1},signal);
  if(!selected.rows.length)return [];
  var job=selected.rows[0];
  if(!activeRow(job,houstonDate.format(new Date()),Date.now()))return [];
  rows=[job];
  if(job.category){
   try{
    var related=await readPage({category:'eq.'+job.category,id:'neq.'+job.id,limit:5},signal);
    rows.push(...related.rows.filter(x=>x.id!==job.id));
   }catch(error){if(signal.aborted)throw error}
  }
 }else{
  // Seek by ordered primary key. A short page need not be the last page.
  for(;;){
   var page=await readPage(cursor===null?{}:{id:'gt.'+cursor},signal);
   if(!page.rows.length){
    if(page.count>0)throw Error('Empty page with outstanding listings');
    break;
   }
   for(var row of page.rows){
    if(!Number.isSafeInteger(row.id)||(cursor!==null&&row.id<=cursor))throw Error('Unordered jobs');
    cursor=row.id;
    rows.push(row);
   }
   if(page.count!==null && page.rows.length===page.count)break;
  }
 }
 var now=Date.now(),day=houstonDate.format(now);
 var jobs=rows.filter(r=>activeRow(r,day,now)).map(r=>makeJob(r,day));
 if(new Set(jobs.map(j=>j.id)).size!==jobs.length)throw Error('Ambiguous job links');
 return jobs;
}
function badge(j){
 return '<span class="sample" style="background:#0f7a3d;color:white">'+esc(j.src)+'</span>';
}
function listingCredit(){
 return '<p class="feed-credit" style="margin:14px 0;font-weight:700"><a style="color:inherit;text-decoration:underline" target="_blank" rel="noopener" href="https://www.adzuna.com/">Jobs by Adzuna</a></p>';
}
function realDetail(j){
 var link=j.url?'<a class="cta" href="'+esc(j.url)+'" target="_blank" rel="noopener">View full listing and apply ↗</a>':'Application link unavailable';
 var company=j.ck?'<a href="../company/?key='+encodeURIComponent(j.ck)+'">'+esc(j.co)+'</a>':esc(j.co);
 var applyBlock=j.src==='Direct employer'?(j.url?'<p>'+link+'</p>':'<p>You can apply on this site using the form below.</p>')+'<div id="onsiteApply"></div>':(j.url?'<p>'+link+'</p><p class="muted">You will apply on '+esc(j.src)+'\'s site.</p>':'<p>'+link+'</p>');
 var full=j.df&&j.df.trim()?j.df:'';var desc=full?esc(full):esc(j.d);var descNote=full?'':'<p><em>The source listing shows only this much of the description.</em></p>';
 return '<section class="job-detail" style="overflow-wrap:anywhere">'+badge(j)+
 '<p>'+metaLine(['<strong>'+company+'</strong>',place(j),j.type?esc(typeName(j.type)):''])+'</p><p class="pay">'+esc(j.pay)+'</p>'+
 (j.close?'<p>Listing expires '+esc(j.close)+'</p>':'')+
 (j.postedDate?'<p>Posted '+esc(j.postedDate)+'</p>':'')+
 (desc?'<h2>Job overview</h2><p style="white-space:pre-line">'+desc+'</p>'+descNote:'')+
 (j.q&&j.q.length!==900?'<h2>Qualifications</h2><p style="white-space:pre-line">'+esc(j.q)+'</p>':'')+
 applyBlock+saveButton(j)+'</section>';
}
function showJobs(list,el){
 var box=document.getElementById(el);if(!box)return;
 var nr=document.getElementById('noResults');if(nr)nr.hidden=list.length>0;
 box.replaceChildren();
 var offset=0,more=document.createElement('button');
 more.type='button';more.className='cta';more.addEventListener('click',append);
 function append(){
  more.remove();
  var batch=list.slice(offset,offset+40);
  box.insertAdjacentHTML('beforeend',batch.map(jobCard).join(''));offset+=batch.length;
  if(el==='jobList')box.dataset.shown=String(offset);
  if(offset<list.length){
   more.textContent=(LANG==='es'?'Ver más empleos':'Show more jobs')+' ('+offset+'/'+list.length+')';
   box.appendChild(more);
  }
  counts(offset, list.length);
 }
 append();
}
function esc(x){return String(x||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function metaLine(segments){return segments.filter(function(s){return s&&String(s).trim();}).join(' &middot; ');}
function place(j){
  if(j.mi>0){
    const label=esc(j.a||j.loc||'');
    return (label?label+' &middot; ':'')+j.mi+' '+t('miFrom');
  }
  return esc(j.loc||j.a);
}
function excerpt(x,n){
 var v=x.trim().slice(0,n).replace(/\s+\S*$/,'').trim();
 return esc(v||x.slice(0,n))+'…';
}
function saveButton(j){return '<button type="button" class="save-btn'+(isSaved(j.id)?' is-saved':'')+'" data-save="'+j.id+'" aria-pressed="'+isSaved(j.id)+'" style="background:white;border:2px solid #0f2a4a;border-radius:999px;padding:8px 14px;font-weight:700;cursor:pointer;margin-top:8px">'+saveLabel(j.id)+'</button>'}
var header,footer,lane;function lanes(){
 var known=new Set(CATS.map(c=>c[0]));
 var extra=Array.from(new Set(JOBS.map(j=>j.c))).filter(c=>!known.has(c));
 return CATS.map(lane).join('')+extra.map(function(c){
  var n=JOBS.filter(j=>j.c===c).length;
  return '<a class="lane" href="'+ROOT+'jobs/?category='+encodeURIComponent(c)+'">'+esc(c)+'<span>'+n+' '+(LANG==='es'?(n===1?'empleo':'empleos'):(n===1?'job':'jobs'))+'</span></a>';
 }).join('');
}function chips(){return AREAS.map(function(a){return '<a class="chip" href="'+ROOT+'jobs/?area='+encodeURIComponent(a[0])+'">'+a[0]+'</a>'}).join('')}var leaderShelf;var SAVED=[];try{SAVED=JSON.parse(localStorage.getItem('ijhtSaved')||'[]');if(!Array.isArray(SAVED))SAVED=[]}catch(e){SAVED=[]}function isSaved(id){return SAVED.indexOf(id)>=0}function saveLabel(id){return isSaved(id)?'&#9733; Saved':'&#9734; Save this job'}var jobCard,filterJobs;function counts(n,tot){var c=document.getElementById('count');if(c)c.textContent=n+' of '+(tot==null?boardTotal():tot)+' listings shown'}function payOpts(){return '<option value="">Pay: any</option><option value="15">Pay $15+/hr</option><option value="20">Pay $20+/hr</option><option value="25">Pay $25+/hr</option><option value="30">Pay $30+/hr</option>'}function shiftOpts(){return '<option value="">Shift: any</option><option>Day</option><option>Night</option><option>Evening</option><option>Weekend</option><option>Flexible</option>'}function sortOpts(){return '<option value="newest">Sort: newest</option><option value="pay">Sort: highest pay</option><option value="close">Sort: closest</option>'}function filterSelects(){return '<select id="pay" aria-label="Minimum pay">'+payOpts()+'</select><span style="font-size:13px;color:#5a6470">Yearly salaries count by their hourly equivalent.</span><select id="shift" aria-label="Shift">'+shiftOpts()+'</select><select id="sort" aria-label="Sort order">'+sortOpts()+'</select>'}document.addEventListener('DOMContentLoaded',function(){document.body.insertAdjacentHTML('afterbegin',header());document.addEventListener('click',function(e){var t=e.target.closest?e.target.closest('#menuBtn'):null;if(!t)return;var mn=document.getElementById('menu');if(!mn)return;var open=mn.hidden;mn.hidden=!open;mn.style.display=open?'block':'none';t.setAttribute('aria-expanded',String(open))});document.body.insertAdjacentHTML('beforeend',footer());document.addEventListener('click',function(e){var b=e.target.closest?e.target.closest('[data-save]'):null;if(!b)return;var id=b.getAttribute('data-save');if(!/^row-[0-9]+$/.test(id))id=Number(id);var i=SAVED.indexOf(id);if(i>=0)SAVED.splice(i,1);else SAVED.push(id);try{localStorage.setItem('ijhtSaved',JSON.stringify(SAVED))}catch(err){}document.querySelectorAll('[data-save="'+id+'"]').forEach(function(x){var s=isSaved(id);x.innerHTML=saveLabel(id);x.classList.toggle('is-saved',s);x.setAttribute('aria-pressed',String(s))});if(document.getElementById('savedList'))renderSaved()});var em=document.getElementById('employerForm');if(em)em.addEventListener('submit',function(e){e.preventDefault();var fd=new FormData(em);var plans={'Standard':'standard','Featured':'featured','Employer Plan':'employer_plan'};var payload={company_name:fd.get('company'),contact_email:fd.get('email'),job_title:fd.get('title'),category:fd.get('category'),location_text:fd.get('area'),pay_text:fd.get('pay'),plan:plans[fd.get('plan')]||'standard',description:fd.get('description'),status:'pending_review'};var btn=em.querySelector('button[type=submit]');if(btn)btn.disabled=true;fetch('https://srzrzkpuiljbpzxcpvku.supabase.co/rest/v1/job_submissions',{method:'POST',headers:{'apikey':'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNyenJ6a3B1aWxqYnB6eGNwdmt1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgyMTQyMzIsImV4cCI6MjExMzc5MDIzMn0.SwfCMYLl7FT5XVzII17bL4eyTMoyLUxPCROqilXS-_g','Authorization':'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNyenJ6a3B1aWxqYnB6eGNwdmt1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgyMTQyMzIsImV4cCI6MjExMzc5MDIzMn0.SwfCMYLl7FT5XVzII17bL4eyTMoyLUxPCROqilXS-_g','Content-Type':'application/json','Prefer':'return=minimal'},body:JSON.stringify(payload)}).then(function(r){var s=document.getElementById('employerSuccess');if(r.ok){if(s)s.hidden=false;em.reset()}else{if(s){s.innerHTML='<strong>Something went wrong.</strong> Your post was not received — please try again.';s.hidden=false}if(btn)btn.disabled=false}}).catch(function(){var s=document.getElementById('employerSuccess');if(s){s.innerHTML='<strong>Something went wrong.</strong> Your post was not received — please try again.';s.hidden=false}if(btn)btn.disabled=false})});var su=document.getElementById('signupForm');if(su)su.addEventListener('submit',function(e){e.preventDefault();var s=document.getElementById('signupSuccess');if(s)s.hidden=false;su.reset()})});

document.addEventListener('DOMContentLoaded',function(){I18N.en.savedSignin='Sign in →';I18N.es.savedSignin='Iniciar sesión →';I18N.en.signinPh='Email or phone — we will send a sign-in code';I18N.es.signinPh='Correo o teléfono: te enviaremos un código para iniciar sesión';I18N.en.searchJobs='Search jobs';I18N.es.searchJobs='Buscar empleos';I18N.en.forEmployers='For employers';I18N.es.forEmployers='Para empleadores';});
var CAT_ES={'Corporate':'Corporativo','Fast Food':'Comida rápida','Security':'Seguridad','Warehouse':'Almacén','Driving':'Conducción','Healthcare':'Salud','Healthcare Leadership':'Liderazgo en salud','Office / Admin':'Oficina / Administración','Retail':'Ventas minoristas','Construction':'Construcción','Customer Service':'Servicio al cliente','Work From Home':'Trabajo desde casa','No Experience Needed':'Sin experiencia','Second Chance':'Segunda oportunidad'};
var EMP_ES={'Hiring in Houston? Post your job here.':'¿Contratas en Houston? Publica tu empleo aquí.','Reach people who already live and work within 50 miles of downtown Houston. Your job goes in front of Houstonians looking for work right now.':'Llega a personas que ya viven y trabajan a menos de 50 millas del centro de Houston. Tu empleo llega a las personas de Houston que buscan trabajo ahora mismo.','Job seekers never pay on this board — browsing and applying are free, always.':'Los solicitantes nunca pagan en este tablero: explorar y postularse es gratis, siempre.','Standard job post — FREE.':'Publicación de empleo estándar: GRATIS.','One job, live for 30 days, in the category where job seekers look. No cost, no card, no catch.':'Un empleo, publicado por 30 días, en la categoría donde buscan los solicitantes. Sin costo, sin tarjeta, sin letra chica.','FREE · 30 days':'GRATIS · 30 días','Post a standard job — free (concept)':'Publica un empleo estándar: gratis (concepto)','Featured post — $49.':'Publicación destacada: $49.','Top of its category, highlighted, and pushed in front of job seekers. For the role you need filled fast.':'En la parte superior de su categoría, destacada y mostrada primero a los solicitantes. Para el puesto que necesitas cubrir rápido.','$49 per post':'$49 por publicación','Feature a job — $49 (concept)':'Destaca un empleo: $49 (concepto)','Employer Plan — $99/month.':'Plan de empleador: $99 al mes.','Unlimited posts plus featured rotation, for companies that hire all the time. One simple monthly plan.':'Publicaciones ilimitadas más rotación destacada, para empresas que contratan todo el tiempo. Un solo plan mensual sencillo.','$99/month':'$99 al mes','Start the Employer Plan — $99/mo (concept)':'Inicia el Plan de empleador: $99 al mes (concepto)','Sponsor a category.':'Patrocina una categoría.','Put a local Houston business in front of job seekers — a school, a staffing agency, a store. Sponsor a whole category and your name sits where your kind of job seeker is looking.':'Pon un negocio local de Houston frente a los solicitantes: una escuela, una agencia de empleo, una tienda. Patrocina una categoría completa y tu nombre estará donde busca tu tipo de solicitante.','Sponsor a category — inquire (concept)':'Patrocina una categoría: consulta (concepto)','Post a job (concept form).':'Publica un empleo (formulario de concepto).','This form is a concept — it sends nothing and takes no payment. Choose the plan that fits, fill in the job, and see how it would look.':'Este formulario es un concepto: no envía nada ni cobra ningún pago. Elige el plan que te convenga, completa el empleo y mira cómo se vería.','Company name':'Nombre de la empresa','Job title':'Título del empleo','Category':'Categoría','Choose a category':'Elige una categoría','Area':'Área','Choose an area':'Elige un área','Pay':'Pago','Choose your plan':'Elige tu plan','Standard — FREE (30 days)':'Estándar: GRATIS (30 días)','Featured — $49 (top of its category, highlighted)':'Destacado: $49 (en la parte superior de su categoría, destacado)','Employer Plan — $99/month (unlimited posts + featured rotation)':'Plan de empleador: $99 al mes (publicaciones ilimitadas + rotación destacada)','About the job':'Sobre el empleo','Post this job (concept)':'Publica este empleo (concepto)','Thanks — this is a concept only.':'Gracias: esto es solo un concepto.','Nothing was sent and no payment was taken. At launch, your job would go live here.':'No se envió nada ni se cobró ningún pago. Al lanzar, tu empleo se publicaría aquí.','Sponsor a category — inquire.':'Patrocina una categoría: consulta.','Tell us about your local business and the category you would like to sponsor. This form is a concept — it sends nothing and takes no payment.':'Cuéntanos sobre tu negocio local y la categoría que te gustaría patrocinar. Este formulario es un concepto: no envía nada ni cobra ningún pago.','Business name':'Nombre del negocio','Category you would like to sponsor':'Categoría que te gustaría patrocinar','Your email':'Tu correo electrónico','Send inquiry (concept)':'Enviar consulta (concepto)','Nothing was sent. At launch, we would be in touch about sponsoring a category.':'No se envió nada. Al lanzar, nos pondríamos en contacto sobre el patrocinio de una categoría.'};

document.addEventListener('click',function(e){var b=e.target.closest('[data-save]');if(!b)return;var svd=document.getElementById('savedList');if(!svd)return;});

;(function(){var hf=document.querySelector('form.searchbar');if(!hf)return;hf.addEventListener('submit',function(ev){ev.preventDefault();var iv=hf.querySelector('input');var vv=iv?iv.value:'';location.href='jobs/?q='+encodeURIComponent(vv);});})();

var LANG=(function(){try{return localStorage.getItem('ijhtLang')||'en'}catch(e){return 'en'}})();
function setLang(l){try{localStorage.setItem('ijhtLang',l)}catch(e){}location.reload();}
var I18N={en:{home:'Home',jobs:'Browse all jobs',saved:'Saved jobs',signin:'Sign in',employers:'Employers',how:'How it works',about:'About',menu:'Open menu',todayJobs:'Today\'s jobs.',pickLane:'Or pick a lane.',searchPh:'Job title, company or industry',browseH:'Browse all jobs.',clearAll:'Clear all filters',allCat:'All categories',allAreas:'All areas',anyDist:'Any distance',within:'Within',miles:'miles',payAny:'Pay: any',pay15:'Pay $15+/hr',pay20:'Pay $20+/hr',pay25:'Pay $25+/hr',pay30:'Pay $30+/hr',payNote:'Yearly salaries count by their hourly equivalent.',shiftAny:'Shift: any',day:'Day',night:'Night',evening:'Evening',weekend:'Weekend',flexible:'Flexible',sortNew:'Sort: newest',sortPay:'Sort: highest pay',sortClose:'Sort: closest',nocar:'No car needed',popular:'Popular searches:',noRes:'No jobs match those filters. Try clearing a filter.',newToday:'NEW TODAY',postedToday:'Posted today',posted1:'Posted 1 day ago',save:'Save this job',savedBtn:'Saved',miFrom:'miles from downtown',fullTime:'Full-time',partTime:'Part-time',shiftDay:'Day shift',shiftNight:'Night shift',shiftEve:'Evening shift',shiftWk:'Weekend shift',shiftFlex:'Flexible',aboutWork:'About this work',duties:'Duties',reqs:'Requirements',bens:'Benefits',related:'Related jobs',emptySaved:'You have not saved any jobs yet.',browseAll:'Browse all jobs →',heroH:'Houston is hiring. Your next job is already here.',heroL:'Jobs in Houston and within 50 miles of downtown. No account needed to browse.',warmH:'Real people. Real Houston work.',warmL:'From the Medical Center to the Energy Corridor, Houston employers are hiring right now.',leaderH:'Healthcare leadership',signinH:'Sign in.',signinL:'Sign in for job alerts - get told when a matching job lands. One account, and new Houston jobs in your kind of work come to you by email or text.',signinContact:'Email or phone number',signinBtn:'Send me a sign-in code (concept)',signinNote:'Concept only - accounts are not wired yet. No code was sent and nothing you typed was saved or collected.',signinSaved:'See your saved jobs →',empH:'Employers / Post a Job',empFree:'Browsing and applying are always free.',savedH:'Saved jobs.',count:function(n,tot){return n+' of '+tot+' listings shown'},postedN:function(n){return 'Posted '+n+' days ago'}},es:{home:'Inicio',jobs:'Ver todos los empleos',saved:'Empleos guardados',signin:'Iniciar sesión',employers:'Empleadores',how:'Cómo funciona',about:'Acerca de',menu:'Abrir menú',todayJobs:'Empleos de hoy.',pickLane:'O elige una categoría.',searchPh:'Puesto, empresa o industria',browseH:'Ver todos los empleos.',clearAll:'Borrar todos los filtros',allCat:'Todas las categorías',allAreas:'Todas las zonas',anyDist:'Cualquier distancia',within:'A menos de',miles:'millas',payAny:'Pago: cualquiera',pay15:'Pago $15+/hora',pay20:'Pago $20+/hora',pay25:'Pago $25+/hora',pay30:'Pago $30+/hora',payNote:'Los sueldos anuales cuentan por su equivalente por hora.',shiftAny:'Turno: cualquiera',day:'Día',night:'Noche',evening:'Tarde',weekend:'Fin de semana',flexible:'Flexible',sortNew:'Ordenar: más recientes',sortPay:'Ordenar: mejor pago',sortClose:'Ordenar: más cerca',nocar:'No necesitas auto',popular:'Búsquedas populares:',noRes:'Ningún empleo coincide con esos filtros. Prueba borrar un filtro.',newToday:'NUEVO HOY',postedToday:'Publicado hoy',posted1:'Publicado hace 1 día',save:'Guardar este empleo',savedBtn:'Guardado',miFrom:'millas del centro',fullTime:'Tiempo completo',partTime:'Medio tiempo',shiftDay:'Turno de día',shiftNight:'Turno de noche',shiftEve:'Turno de tarde',shiftWk:'Turno de fin de semana',shiftFlex:'Horario flexible',aboutWork:'Sobre este trabajo',duties:'Tareas',reqs:'Requisitos',bens:'Beneficios',related:'Empleos relacionados',emptySaved:'Aún no has guardado empleos.',browseAll:'Ver todos los empleos →',heroH:'Houston está contratando. Tu próximo empleo ya está aquí.',heroL:'Empleos en Houston y a menos de 50 millas del centro. No necesitas cuenta para buscar.',warmH:'Gente real. Trabajo real en Houston.',warmL:'Del Medical Center al Energy Corridor, los empleadores de Houston están contratando ahora mismo.',leaderH:'Liderazgo en salud',signinH:'Iniciar sesión.',signinL:'Inicia sesión para alertas de empleo - te avisamos cuando llegue un empleo en tu área. Una cuenta, y los empleos nuevos de Houston en tu tipo de trabajo te llegan por correo o texto.',signinContact:'Correo o teléfono',signinBtn:'Enviarme un código (concepto)',signinNote:'Solo concepto - las cuentas aún no están conectadas. No se envió ningún código ni se guardó nada de lo que escribiste.',signinSaved:'Ver tus empleos guardados →',empH:'Empleadores / Publicar un empleo',empFree:'Explorar y postularse siempre es gratis.',savedH:'Empleos guardados.',count:function(n,tot){return n+' de '+tot+' empleos'},postedN:function(n){return 'Publicado hace '+n+' días'}}};

function fix3Walk(root,map){var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null);var n;while(n=w.nextNode()){var p=n.parentElement;if(!p||p.closest('[data-i18n]'))continue;var s=n.nodeValue.trim();if(!s||!map[s])continue;n.nodeValue=n.nodeValue.replace(s,map[s]);}}
function renderPopular(){var pp=document.getElementById('popular');if(!pp)return;var pairs=[['Warehouse','Almacén'],['Nurse','Enfermera'],['Driver','Conductor'],['Security','Seguridad'],['No experience','Sin experiencia'],['Work from home','Trabajo desde casa']];pp.innerHTML=pairs.filter(function(x){return filterJobs(x[0]).length}).map(function(x){return '<a class="chip" href="'+ROOT+'jobs/?q='+encodeURIComponent(x[0])+'">'+(LANG==='es'?x[1]:x[0])+'</a>';}).join('');}
function applyFix3(){var i,j,els;els=document.querySelectorAll('[data-i18n-aria]');for(i=0;i<els.length;i++){els[i].setAttribute('aria-label',t(els[i].getAttribute('data-i18n-aria')));}els=document.querySelectorAll('[data-i18n-html]');for(i=0;i<els.length;i++){els[i].innerHTML=t(els[i].getAttribute('data-i18n-html'));}renderPopular();if(LANG!=='es')return;els=document.querySelectorAll('main a');for(i=0;i<els.length;i++){if(els[i].textContent.indexOf('←')===0)els[i].textContent='← '+t('backJobs');}els=document.querySelectorAll('.crumbs');for(i=0;i<els.length;i++){var c=els[i];var as=c.querySelectorAll('a');for(j=0;j<as.length;j++){var s=as[j].textContent.trim();var m={'Home':t('home'),'Browse all jobs':t('jobs'),'Saved jobs':t('saved'),'Sign in':t('signin'),'For employers':t('forEmployers')};if(m[s])as[j].textContent=m[s];}var w=document.createTreeWalker(c,NodeFilter.SHOW_TEXT,null);var n;while(n=w.nextNode()){var s2=n.nodeValue.split('/').pop().trim();if(!s2)continue;var m2=CAT_ES[s2]||{'Browse all jobs':t('jobs'),'Saved jobs':t('saved'),'Sign in':t('signin'),'For employers':t('forEmployers'),'Home':t('home')}[s2];if(m2)n.nodeValue=n.nodeValue.replace(s2,m2);}}if(location.pathname.indexOf('/employers/')>=0){var mn=document.querySelector('main');if(mn){var both={};var k;for(k in EMP_ES)both[k]=EMP_ES[k];for(k in CAT_ES)both[k]=CAT_ES[k];fix3Walk(mn,both);}var bs=document.querySelectorAll('button[onclick]');for(i=0;i<bs.length;i++){var o=bs[i].getAttribute('onclick');if(!o||o.indexOf('Concept action')<0)continue;var nn=o.replace('Concept action — payment is not wired yet. At launch, this will start your $49 featured post.','Acción de concepto: el pago aún no está conectado. Al lanzar, esto iniciará tu publicación destacada de $49.').replace('Concept action — payment is not wired yet. At launch, this will start your $99/month Employer Plan.','Acción de concepto: el pago aún no está conectado. Al lanzar, esto iniciará tu Plan de empleador de $99 al mes.');if(nn!==o)bs[i].setAttribute('onclick',nn);}}}
document.addEventListener('DOMContentLoaded',function(){applyFix3();});
function t(k){var d=I18N[LANG]||I18N.en;return d[k]!==undefined?d[k]:I18N.en[k];}
var CAT_ES={'Corporate':'Corporativo','Fast Food':'Comida rápida','Security':'Seguridad','Warehouse':'Almacén','Driving':'Conducción','Healthcare':'Salud','Healthcare Leadership':'Liderazgo en salud','Office / Admin':'Oficina / Administración','Retail':'Tiendas','Construction':'Construcción','Customer Service':'Servicio al cliente','Work From Home':'Trabajo desde casa','No Experience Needed':'Sin experiencia','Second Chance':'Segunda oportunidad'};
function catName(c){return LANG==='es'?(CAT_ES[c]||c):c;}
var CAT_DESC={en:{'Corporate':'Office and business roles across Houston.','Fast Food':'Counter, kitchen and drive-thru roles.','Security':'Guard, patrol and dispatch roles.','Warehouse':'Picking, packing, loading and forklift roles.','Driving':'Delivery, CDL and shuttle driving roles.','Healthcare':'Nursing, clinic and patient-care roles.','Healthcare Leadership':'Executive healthcare and health-plan leadership roles.','Office / Admin':'Admin, reception and office support roles.','Retail':'Store, cashier and sales roles.','Construction':'Labor, trade and site roles.','Customer Service':'Phone, chat and in-person service roles.','Work From Home':'Remote roles you do from home.','No Experience Needed':'Roles with paid training and no experience needed.','Second Chance':'Roles open to second-chance applicants.'},es:{'Corporate':'Puestos de oficina y negocios en todo Houston.','Fast Food':'Puestos de mostrador, cocina y drive-thru.','Security':'Puestos de guardia, patrulla y despacho.','Warehouse':'Puestos de preparación, empaque, carga y montacargas.','Driving':'Puestos de entrega, CDL y transporte.','Healthcare':'Puestos de enfermería, clínica y atención al paciente.','Healthcare Leadership':'Puestos ejecutivos de salud y liderazgo de planes de salud.','Office / Admin':'Puestos de administración, recepción y apoyo de oficina.','Retail':'Puestos de tienda, caja y ventas.','Construction':'Puestos de obra, oficios y construcción.','Customer Service':'Puestos de servicio por teléfono, chat y en persona.','Work From Home':'Puestos remotos que haces desde casa.','No Experience Needed':'Puestos con capacitación pagada y sin experiencia.','Second Chance':'Puestos abiertos a solicitantes de segunda oportunidad.'}};
var COMMUTE={'Downtown Houston':{m:5,t:1},'East End Houston':{m:10,t:1},'Medical Center':{m:15,t:1},'Galleria / Uptown':{m:20,t:1},'Energy Corridor':{m:25,t:1},'Sugar Land':{m:30,t:0,p:1},'Pasadena':{m:25,t:0,p:1},'Baytown':{m:35,t:0},'Pearland':{m:30,t:0,p:1},'Katy':{m:40,t:0,p:1},'Cypress':{m:35,t:0},'The Woodlands':{m:40,t:0,p:1},'Humble':{m:30,t:0,p:1},'Conroe':{m:50,t:0},'Spring':{m:30,t:0},'Tomball':{m:40,t:0}};
function commuteNote(a,cat){if(cat==='Work From Home')return LANG==='es'?'Trabajo desde casa: sin traslado.':'Work from home — no commute.';var c=COMMUTE[a];if(!c)return '';if(LANG==='es'){if(c.t)return 'Unos '+c.m+' minutos en auto desde el centro de Houston (aprox.). Hay servicio de autobús METRO en esta zona - no necesitas auto.';if(c.p)return 'Unos '+c.m+' minutos en auto desde el centro de Houston (aprox.). METRO Park & Ride llega a esta zona - necesitas auto para llegar al estacionamiento.';return 'Unos '+c.m+' minutos en auto desde el centro de Houston (aprox.). Para llegar aquí necesitas auto.';}if(c.t)return 'About a '+c.m+'-minute drive from downtown Houston (approx.). METRO bus service in this area - no car needed.';if(c.p)return 'About a '+c.m+'-minute drive from downtown Houston (approx.). METRO Park & Ride serves this area - you need a car to reach the lot.';return 'About a '+c.m+'-minute drive from downtown Houston (approx.). A car is the way to get here.';}
document.addEventListener('click',function(e){var b=e.target.closest?e.target.closest('#langToggle'):null;if(!b)return;e.preventDefault();setLang(LANG==='es'?'en':'es');});
document.addEventListener('DOMContentLoaded',function(){var a=document.querySelectorAll('[data-i18n]');for(var i=0;i<a.length;i++){var v=t(a[i].getAttribute('data-i18n'));if(typeof v==='function')a[i].textContent=v(JOBS.length);else if(typeof v==='string')a[i].textContent=v;}var p=document.querySelectorAll('[data-i18n-ph]');for(var j=0;j<p.length;j++){var w=t(p[j].getAttribute('data-i18n-ph'));if(typeof w==='string')p[j].setAttribute('placeholder',w);}});


I18N.en.empMenu='Employers / Post a job';I18N.es.empMenu='Empleadores / Publicar un empleo';
I18N.en.footTag='jobs in Houston and within 50 miles of downtown.';I18N.es.footTag='empleos en Houston y a menos de 50 millas del centro.';


I18N.en.searchCat='Search this category';I18N.es.searchCat='Buscar en esta categoría';
I18N.en.backJobs='Back to all jobs';I18N.es.backJobs='Volver a todos los empleos';
function typeName(x){if(x==='Part-time')return t('partTime');if(x==='Full-time')return t('fullTime');return x;}
function shiftName(x){if(x==='Day shift')return t('shiftDay');if(x==='Night shift')return t('shiftNight');if(x==='Evening shift')return t('shiftEve');if(x==='Weekend shift')return t('shiftWk');if(x==='Flexible')return t('shiftFlex');return x;}
header=function(){
 var davidDemo=document.body.dataset.page==='david' && new URLSearchParams(location.search).get('member')==='cherie';
 var agentLink=davidDemo?'david/?member=cherie':'david/';
 var agentLabel=davidDemo?'Talk to David':'Talk to Sara';
 var L=LANG==='es'?'English':'Español';return '<header><div class="topbar"><a class="wordmark" href="'+ROOT+'">I Need a Job <em>Houston, Texas</em></a><div class="top-actions"><button class="signup-link" id="langToggle" type="button" style="background:none;border:0;cursor:pointer">'+L+'</button><a class="signup-link" href="'+ROOT+'signin/">'+t('signin')+'</a><button class="burger" id="menuBtn" aria-label="'+t('menu')+'">&#9776;</button></div></div><nav class="menu" id="menu" hidden><a href="'+ROOT+agentLink+'">'+agentLabel+'</a><a href="'+ROOT+'pricing/">Pricing</a><a href="'+ROOT+'">'+t('home')+'</a><a href="'+ROOT+'jobs/">'+t('jobs')+'</a><a href="'+ROOT+'companies/">Companies</a><a href="'+ROOT+'saved/">'+t('saved')+'</a><a href="'+ROOT+'employers/">'+t('empMenu')+'</a><a href="'+ROOT+'how-it-works/">'+t('how')+'</a><a href="'+ROOT+'faq/">FAQ</a><a href="'+ROOT+'signin/">'+t('signin')+'</a><a href="'+ROOT+'about/">'+t('about')+'</a></nav></header>';};
footer=function(){return '<footer><p><strong>I Need a Job Houston Texas</strong> - '+t('footTag')+'</p><p>'+t('sourceNote')+'</p><p><a href="'+ROOT+'about/">'+t('about')+'</a> &middot; <a href="'+ROOT+'employers/">'+t('employers')+'</a> &middot; <a href="'+ROOT+'how-it-works/">'+t('how')+'</a> &middot; <a href="'+ROOT+'saved/">'+t('saved')+'</a> &middot; <a href="'+ROOT+'signin/">'+t('signin')+'</a></p></footer>';};
lane=function(c){var n=JOBS.filter(function(j){return j.c===c[0]}).length;if(!n)return "";return '<a class="lane" href="'+ROOT+'category/'+c[1]+'/">'+catName(c[0])+'<span>'+n+' '+(LANG==='es'?(n===1?'empleo':'empleos'):(n===1?'job':'jobs'))+'</span></a>';};
leaderShelf=function(){var ls=JOBS.filter(function(j){return j.c==='Healthcare Leadership'});return ls.slice(0,6).map(function(j){return '<div class="lead">'+badge(j)+'<h3>'+esc(j.t)+'</h3><p>'+esc(j.pay)+' &middot; '+place(j)+'</p><a class="btn" href="'+ROOT+'job/?id='+j.id+'">'+t('seeJob')+'</a></div>'}).join('')+(ls.length>6?'<a class="btn" href="'+ROOT+'category/healthcare-leadership/">'+t('browseAllN')(ls.length)+'</a>':'');};
saveLabel=function(id){return isSaved(id)?'&#9733; '+t('savedBtn'):'&#9734; '+t('save');};
postedLabel=function(j){if(!Number.isFinite(j.posted))return '';if(j.posted===0)return t('postedToday');if(j.posted===1)return t('posted1');return t('postedN')(j.posted);};
payOpts=function(){return '<option value="">'+t('payAny')+'</option><option value="15">'+t('pay15')+'</option><option value="20">'+t('pay20')+'</option><option value="25">'+t('pay25')+'</option><option value="30">'+t('pay30')+'</option>';};
shiftOpts=function(){return '<option value="">'+t('shiftAny')+'</option><option value="Day">'+t('day')+'</option><option value="Night">'+t('night')+'</option><option value="Evening">'+t('evening')+'</option><option value="Weekend">'+t('weekend')+'</option><option value="Flexible">'+t('flexible')+'</option>';};
sortOpts=function(){return '<option value="newest">'+t('sortNew')+'</option><option value="pay">'+t('sortPay')+'</option><option value="close">'+t('sortClose')+'</option>';};
filterSelects=function(){return '<select id="pay" aria-label="Minimum pay">'+payOpts()+'</select><span style="font-size:13px;color:#5a6470">'+t('payNote')+'</span><select id="posted" aria-label="Date posted">'+postedOpts()+'</select><select id="ftype" aria-label="Job type">'+ftypeOpts()+'</select><select id="sort" aria-label="Sort order">'+sortOpts()+'</select> <label style="font-size:14px;white-space:nowrap"><input type="checkbox" id="nocar"> '+t('nocar')+'</label> <label style="font-size:14px;white-space:nowrap"><input type="checkbox" id="remote"> '+t('remote')+'</label>';};
postedOpts=function(){return '<option value="">'+t('postedAny')+'</option><option value="0">'+t('postedToday')+'</option><option value="7">'+t('posted7')+'</option><option value="30">'+t('posted30')+'</option>';};
ftypeOpts=function(){var seen={};JOBS.forEach(function(j){var v=normalizeJobType(j.type);if(v)seen[v]=1;});var h='<option value="">'+t('ftypeAny')+'</option>';JOB_TYPES.forEach(function(v){if(seen[v])h+='<option value="'+esc(v)+'">'+esc(v)+'</option>';});return h;};
var SYN={crew:["crew","team"],team:["team","crew"],server:["server","waiter","waitress","waitstaff"],waiter:["waiter","server"],waitress:["waitress","server"],waitstaff:["waitstaff","server"],forklift:["forklift","lift truck"],warehouse:["warehouse","distribution","fulfillment"],distribution:["distribution","warehouse"],fulfillment:["fulfillment","warehouse"],cook:["cook","chef"],chef:["chef","cook"],driver:["driver","driving"]};function stemVar(a){if(a.length<=3)return a+"s";if(a.slice(-2)==="ss")return a+"es";if(a.slice(-1)==="s")return a.slice(0,-1);return a+"s";}function tokHit(hay,t){var alts=SYN[t]?SYN[t].slice():[t];var all=alts.slice();for(var i=0;i<alts.length;i++){var s=stemVar(alts[i]);if(all.indexOf(s)<0)all.push(s);}for(var k=0;k<all.length;k++){if(hay.indexOf(" "+all[k]+" ")>=0)return true;}return false;}filterJobs=function(q,cat,area,maxMi,payMin,postedMax,ftype){function norm(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').replace(/\s+/g,' ').trim();}function canonLoc(s){return norm(String(s||'').split(',')[0]);}var toks=norm(q).split(' ').filter(function(t){return t.length>1;});var noCar=false;var nc=document.getElementById('nocar');if(nc)noCar=nc.checked;var remote=false;var rm=document.getElementById('remote');if(rm)remote=rm.checked;var areaC=area?(normalizeArea(area)||''):'';var ftypeC=normalizeJobType(ftype);return JOBS.filter(function(j){var hay=' '+norm(j.t+' '+j.co+' '+j.c+' '+canonLoc(j.loc||j.a))+' ';var okQ=!toks.length||toks.every(function(t){return tokHit(hay,t);});var okC=!cat||j.c===cat;var okA=!areaC||normalizeArea(j.loc||j.a)===areaC;var okM=maxMi===null||maxMi===undefined||(j.mi>0&&j.mi<=maxMi);var okP=!payMin||payLow(j)>=payMin;var okD=postedMax===null||postedMax===undefined||j.posted<=postedMax;var okT=!ftypeC||normalizeJobType(j.type)===ftypeC;var okN=!noCar||(j.mi>0&&COMMUTE[j.a]&&COMMUTE[j.a].t===1)||j.c==='Work From Home';var okR=!remote||j.c==='Work From Home'||/remote|work from home/i.test(j.loc||'');return okQ&&okC&&okA&&okM&&okP&&okD&&okT&&okN&&okR})};
jobCard=function(j){
 var x=j.d||'';
 return '<article class="job" style="overflow-wrap:anywhere">'+badge(j)+
 '<h3><a href="'+ROOT+'job/?id='+j.id+'">'+esc(j.t)+'</a></h3>'+
 '<p class="meta">'+metaLine([esc(j.co),place(j),esc(typeName(j.type)),j.shift?esc(shiftName(j.shift)):''])+'</p>'+
 '<p class="pay">'+esc(j.pay)+'</p><p class="posted">'+postedLabel(j)+'</p><p>'+(x.length>215?excerpt(x,215):esc(x))+'</p>'+
 (j.mi>0?'<p class="commute">'+commuteNote(j.a,j.c)+'</p>':'')+saveButton(j)+'</article>';
};
document.addEventListener('change',function(e){var b=e.target.closest?e.target.closest('#nocar'):null;if(!b)return;var p=document.getElementById('pay')||document.getElementById('shift')||document.getElementById('sort');if(p){p.dispatchEvent(new Event('input'));p.dispatchEvent(new Event('change'));}});
document.addEventListener('click',function(e){var b=e.target.closest?e.target.closest('#clearAll,#cclear'):null;if(!b)return;setTimeout(function(){try{history.replaceState(null,'',location.pathname)}catch(err){}},0);});
document.addEventListener('listingsFiltersReady',function(){var fc=document.getElementById('fcat');if(fc){var o0=fc.querySelector('option[value=""]');if(o0)o0.textContent=t('allCat');}var fa=document.getElementById('farea');if(fa){var o1=fa.querySelector('option[value=""]');if(o1)o1.textContent=t('allAreas');}var fd=document.getElementById('fdist');if(fd){for(var i=0;i<fd.options.length;i++){var op=fd.options[i];if(op.value==='')op.textContent=t('anyDist');else op.textContent=t('within')+' '+op.value+' '+t('miles');}}var cl=document.getElementById('clearAll');if(cl)cl.textContent=t('clearAll');var cq=document.getElementById('cq');if(cq){cq.setAttribute('placeholder',t('searchCat'));cq.setAttribute('aria-label',t('searchCat'));}var ca2=document.getElementById('carea');if(ca2){var o2=ca2.querySelector('option[value=""]');if(o2)o2.textContent=t('allAreas');}var cd2=document.getElementById('cdist');if(cd2){for(var k=0;k<cd2.options.length;k++){var op2=cd2.options[k];if(op2.value==='')op2.textContent=t('anyDist');else op2.textContent=t('within')+' '+op2.value+' '+t('miles');}}var cc2=document.getElementById('cclear');if(cc2)cc2.textContent=t('clearAll');});

I18N.en.warmHead='Warm, joyful, and built for Houston.';I18N.es.warmHead='Cálido, alegre y hecho para Houston.';
I18N.en.warmBody='Real people, real Houston work. From the Medical Center to the Energy Corridor, Houston employers are hiring right now.';I18N.es.warmBody='Gente real. Trabajo real en Houston. Del Medical Center al Energy Corridor, los empleadores de Houston están contratando ahora mismo.';
I18N.en.leaderL='Executive-level roles in healthcare leadership and management - including Medicare Advantage network operations and other executive-level roles. Tap a role to see its single listing.';I18N.es.leaderL='Puestos ejecutivos de liderazgo y gestión en salud - incluyendo operaciones de red de Medicare Advantage y otros puestos ejecutivos. Toca un puesto para ver su único anuncio.';

var DESC_ES={1:'Reclutamiento para un equipo de Houston. Apoyo con selección, agenda y contratación.',2:'Reportes, agenda y apoyo de procesos para una oficina de Houston.',3:'Apoyo con calendario, viajes y reuniones para un equipo ejecutivo de Houston.',4:'Papeleo de contratación, preguntas de beneficios y registros del personal.',5:'Tableros y reportes para un equipo de salud de Houston.',6:'Dirigir el día a día de una oficina ocupada en el área de Houston.',7:'Equipo de mostrador, autoservicio y cocina. No se necesita experiencia.',8:'Dirigir un equipo durante la hora del almuerzo y la cena.',9:'Trabajo en parrilla y freidora durante la hora pico de la tarde.',10:'Tomar pedidos y pagos en la caja.',11:'Servicio rápido y amable en el autoservicio.',12:'Dirigir turnos y guiar al equipo de un restaurante.',13:'Patrullaje del sitio y control de acceso.',14:'Patrullaje nocturno y monitoreo de un campus de oficinas.',15:'Cobertura de vestíbulo y entrada para un campus hospitalario.',16:'Cobertura de multitudes y puertas en eventos de Houston, fines de semana.',17:'Vigilancia del piso y reportes de incidentes para una tienda de Houston.',18:'Recibir llamadas y enviar oficiales donde se necesiten.',19:'Seleccionar, empacar y enviar. Tiempo completo, turno de noche.',20:'Cargar y descargar camiones.',21:'Trabajo con montacargas en un almacén activo del área de Houston.',22:'Seleccionar y empacar pedidos, horario flexible.',23:'Contar inventario, escanear y llevar los registros al día.',24:'Recibir y despachar mercancía y reservar transportistas.',25:'Rutas locales en el área de Houston. Se requiere licencia válida.',26:'Rutas locales con CDL, en casa cada noche.',27:'Entregas locales en camión de caja, sin CDL.',28:'Recorridos de transporte para pacientes y visitantes en el área del Medical Center.',29:'Remolque nocturno por toda el área de Houston.',30:'Entregas de mensajería el mismo día, horario flexible.',31:'Puesto de enfermería en el área del Texas Medical Center.',32:'Apoyo de oficina frontal y trasera en una clínica de Houston.',33:'Atención al paciente en una clínica del área de Houston.',34:'Surtir recetas y apoyar al equipo de farmacia.',35:'Apoyo nocturno de atención al paciente en un hospital del centro.',36:'Ayudar a clientes en casa por toda el área de Cypress.',37:'Liderazgo ejecutivo en salud: redes de proveedores y operaciones.',38:'Nivel ejecutivo: estrategia de red de proveedores para un plan de salud de Houston.',39:'Liderazgo ejecutivo de enfermería para un hospital de Houston.',40:'Dirigir operaciones clínicas en clínicas del área de Houston.',41:'Nivel ejecutivo: crecimiento de Medicare Advantage para un plan de salud de Houston.',42:'Negociar contratos con proveedores para un plan de salud de Houston.',43:'Apoyo de oficina: teléfonos, agenda y archivos.',44:'Cobertura de recepción y mantenerla funcionando.',45:'Captura de datos precisa para una oficina del centro de Houston.',46:'Cobertura de recepción y agenda de citas.',47:'Mantener funcionando sin problemas una oficina ocupada de Galleria.',48:'Facturación y registros de pago para una oficina del Medical Center.',49:'Ayudar a los clientes en el piso y en la caja.',50:'Dirigir un equipo pequeño durante el turno.',51:'Cobertura de caja los fines de semana para una tienda de Tomball.',52:'Reposición nocturna y llenado de estantes.',53:'Dirigir un departamento y su equipo.',54:'Ayudar a los clientes del centro, horario flexible.',55:'Trabajo en obra para una cuadrilla de construcción del área de Houston.',56:'Ayudar a carpinteros en trabajos residenciales.',57:'Aprender el oficio en obras del área de Houston.',58:'Acabado de concreto en construcciones comerciales y de vivienda.',59:'Operar maquinaria pesada en obras del área de Houston.',60:'Pintura interior y exterior por toda el área de Spring.',61:'Ayudar a clientes por teléfono y correo.',62:'Apoyo bilingüe (inglés/español) para clientes de Houston.',63:'Ayudar a clientes por chat, horario flexible.',64:'Resolver problemas de clientes y mantenerlos contentos.',65:'Soporte técnico por teléfono y correo para clientes de Houston.',66:'Llamar a clientes sobre cuentas vencidas.',67:'Apoyo remoto desde tu casa en el área de Houston.',68:'Captura remota de datos, horario flexible.',69:'Apoyo remoto de calendario, correo y administración.',70:'Mantener contentos a los clientes remotos, desde casa.',71:'Tutoría en línea para estudiantes del área de Houston.',72:'Transcripción remota, horario flexible.',73:'Empacar pedidos. No se necesita experiencia; se da capacitación.',74:'Trabajo general. No se necesita experiencia.',75:'Lavar platos en una cocina del centro. No se necesita experiencia.',76:'Montar eventos de Houston, fines de semana. No se necesita experiencia.',77:'Lavar autos en un autolavado de Sugar Land.',78:'Trabajo de jardín y terrenos. No se necesita experiencia.',79:'Trabajo de almacén, abierto a solicitantes de segunda oportunidad.',80:'Cuidado de terrenos para una propiedad de Houston, abierto a solicitantes de segunda oportunidad.',81:'Trabajo en línea de producción, abierto a solicitantes de segunda oportunidad.',82:'Limpieza nocturna para un edificio del centro, abierto a solicitantes de segunda oportunidad.',83:'Acompañar entregas locales, abierto a solicitantes de segunda oportunidad.',84:'Clasificar reciclaje, abierto a solicitantes de segunda oportunidad.'};
function descFor(j){return LANG==='es'&&DESC_ES[j.id]?DESC_ES[j.id]:j.d}

I18N.en.tealL='Search, save, and come back when a new one lands.';I18N.es.tealL='Busca, guarda y vuelve cuando llegue uno nuevo.';


// Round B: Home + Jobs page keys (added Dec 25, 2026)
I18N.en.heroLede='Real work, right here at home — from downtown towers to Katy, Cypress, Sugar Land and the Ship Channel. No account needed to look.';I18N.es.heroLede='Trabajo de verdad, aquí mismo en casa — desde las torres del centro hasta Katy, Cypress, Sugar Land y el Ship Channel. No necesitas cuenta para buscar.';
I18N.en.warmH2='Work that feels like a fresh start.';I18N.es.warmH2='Trabajo que se siente como un nuevo comienzo.';
I18N.en.warmB2='Houston runs on people who show up. Warehouse crews at dawn, nurses through the night, drivers crossing the city, cooks feeding the lunch rush — this is work with a pulse, and it is hiring now.';I18N.es.warmB2='Houston funciona gracias a la gente que se presenta. Cuadrillas de almacén al amanecer, enfermeras toda la noche, conductores cruzando la ciudad, cocineros sirviendo la hora del almuerzo: este es un trabajo con pulso, y está contratando ahora.';
I18N.en.pickLaneH='Pick your lane.';I18N.es.pickLaneH='Elige tu camino.';

I18N.en.leaderHH='Healthcare leadership, too.';I18N.es.leaderHH='Liderazgo en salud también.';


// Round B: set the Jobs page heading explicitly (it is set at load from the literal's browseH)
document.addEventListener('DOMContentLoaded',function(){if(document.body.getAttribute('data-page')!=='jobs')return;var h=document.querySelector('main h2');if(h)h.textContent=t('browseH');});

// Round B: Saved / Sign In / Employers keys (added Dec 25, 2026)
I18N.en.savedH='Saved jobs.';I18N.es.savedH='Empleos guardados.';
I18N.en.savedLede='The jobs you saved, in one place. Tap any job to see it and apply.';I18N.es.savedLede='Los empleos que guardaste, en un solo lugar. Toca cualquier empleo para verlo y postularte.';
I18N.en.savedBandH='Keep them with an account.';I18N.es.savedBandH='Guárdalos con una cuenta.';
I18N.en.savedBandL='Sign in and your saved jobs and job alerts travel with your account — get told when a matching job lands.';I18N.es.savedBandL='Inicia sesión y tus empleos guardados y tus alertas de empleo viajan con tu cuenta: te avisamos cuando llegue un empleo que te convenga.';

I18N.en.signinWork='What kind of work should we alert you about?';I18N.es.signinWork='¿Sobre qué tipo de trabajo quieres que te avisemos?';
I18N.en.signinWhere='Where? (optional)';I18N.es.signinWhere='¿Dónde? (opcional)';
I18N.en.signinFreq='How often? (optional)';I18N.es.signinFreq='¿Con qué frecuencia? (opcional)';
I18N.en.signinBandH='Not signed in yet?';I18N.es.signinBandH='¿Aún no has iniciado sesión?';
I18N.en.signinBandL='No account, no paywall — just saved jobs and job alerts.';I18N.es.signinBandL='Sin cuenta, sin pago: solo empleos guardados y alertas de empleo.';
I18N.en.freqDaily='Daily';I18N.es.freqDaily='Diario';
I18N.en.freqWeekly='Weekly';I18N.es.freqWeekly='Semanal';
I18N.en.empFoundH='Founding employers.';I18N.es.empFoundH='Empleadores fundadores.';
I18N.en.empFoundL='The first 50 Houston employers get their first Featured post free.';I18N.es.empFoundL='Los primeros 50 empleadores de Houston reciben gratis su primer anuncio Destacado.';
document.addEventListener('DOMContentLoaded',function(){var sf=document.getElementById('sfreq');if(sf){for(var i=0;i<sf.options.length;i++){var o=sf.options[i];var tx=o.textContent.trim();if(tx==='Daily')o.textContent=t('freqDaily');else if(tx==='Weekly')o.textContent=t('freqWeekly');}}});




I18N.en.pickLaneJ='Or pick a lane.';I18N.es.pickLaneJ='O elige una categoría.';
I18N.en.findLane='Find your lane ↓';I18N.es.findLane='Encuentra tu camino ↓';
I18N.en.homeEmpH='Hiring in Houston?';I18N.es.homeEmpH='¿Contratas en Houston?';
I18N.en.homeEmpL='Post a Houston-area job and reach people who already live and work within 50 miles of downtown. Job seekers browse free — no account needed just to look.';I18N.es.homeEmpL='Publica un empleo en el área de Houston y llega a personas que ya viven y trabajan a menos de 50 millas del centro. Buscar empleo es gratis, sin cuenta, solo para mirar.';
I18N.en.postJob='Post a job →';I18N.es.postJob='Publicar un empleo →';
I18N.en.strip3='🏠 Work from home';I18N.es.strip3='🏠 Trabajo desde casa';

I18N.en.moreLanes='More lanes.';
I18N.es.moreLanes='Más caminos.';
document.querySelectorAll('h2').forEach(function(h){if(h.textContent.trim()==='More lanes.')h.setAttribute('data-i18n','moreLanes');});I18N.en.strip4='🎓 No experience needed';I18N.es.strip4='🎓 Sin experiencia';
I18N.en.postedAny='Any time';I18N.es.postedAny='Cualquier fecha';I18N.en.posted7='Last 7 days';I18N.es.posted7='Últimos 7 días';I18N.en.posted30='Last 30 days';I18N.es.posted30='Últimos 30 días';I18N.en.ftypeAny='Any type';I18N.es.ftypeAny='Cualquier tipo';I18N.en.remote='Remote only';I18N.es.remote='Solo remoto';

// Round B: translate Jobs Category options and Sign In select options (Dec 25, 2026)
I18N.en.anyArea50='Anywhere within 50 miles';I18N.es.anyArea50='Cualquier lugar a menos de 50 millas';
I18N.en.anyWork='Any kind of work';I18N.es.anyWork='Cualquier tipo de trabajo';
document.addEventListener('DOMContentLoaded',function(){var fc=document.getElementById('fcat');if(fc){for(var i=0;i<fc.options.length;i++){var o=fc.options[i];if(o.value)o.textContent=catName(o.value);}}var sc=document.getElementById('scat');if(sc){for(var k=0;k<sc.options.length;k++){var so=sc.options[k];var tx=so.textContent.trim();if(tx==='Any kind of work')so.textContent=t('anyWork');else if(CAT_ES[tx])so.textContent=catName(tx);}}var sa=document.getElementById('sarea');if(sa&&sa.options.length&&sa.options[0].textContent.trim()==='Anywhere within 50 miles')sa.options[0].textContent=t('anyArea50');});

// Round B: set the Home lanes lede explicitly (the data-i18n applier leaves this one untouched)
document.addEventListener('DOMContentLoaded',function(){var el=document.querySelector('#lanes .lede');if(el)el.textContent=t('laneSubH');});



EMP_ES['Employer Plan — $99/month.']='Plan para empleadores: $99/mes.';
EMP_ES['$99/month']='$99/mes';
EMP_ES['Start the Employer Plan — $99/mo (concept)']='Comenzar el Plan para empleadores: $99/mes (concepto)';
EMP_ES['Employer Plan — $99/month (unlimited posts + featured rotation)']='Plan para empleadores: $99/mes (publicaciones ilimitadas + rotación destacada)';
EMP_ES['Tell us about your local business and the category you would like to sponsor. This form is a concept — it sends nothing.']='Cuéntanos sobre tu negocio local y la categoría que te gustaría patrocinar. Este formulario es un concepto: no envía nada.';
CAT_ES['Office / Admin']='Oficina / Administración';
function setLiveCopy(){
['en','es'].forEach(function(lang){
 var es=lang==='es', n=new Set(JOBS.map(j=>j.c)).size;
 var lanes=n+(es?' categorías con vacantes.':' categories with openings.');
 var near=JOBS.filter(function(j){return j.mi>0&&j.mi<=50}).length;
 var total=near+(es?' empleos a menos de 50 millas del centro de Houston':' jobs within 50 miles of downtown Houston');
 var none=es?'Sin resultados. Prueba con otros filtros.':'No matches. Clear your filters or try another search.';
 Object.assign(I18N[lang],{
  sourceNote:es?'Consulta los requisitos y solicita en el sitio de origen.':'Check eligibility and apply through the original listing.',
  heroCount:total,laneSub:lanes,laneSubH:lanes,leaderLH:es?'Explora las vacantes de liderazgo en salud.':'Explore healthcare leadership openings.',
  seeJob:es?'Ver empleo →':'See job →',related:es?'Más empleos':'More jobs',
  todayLede:total,lede:total,browseH:es?'Explora los empleos.':'Browse all jobs.',
  browseL:es?'Filtra por categoría o zona. Se indica el sueldo cuando está disponible.':'Filter by category or area. Pay is shown when available.',
  browseAllN:function(n){return es?'Ver los '+n+' empleos':'Browse all '+n+' jobs'},
  noResultsH:none,noResultsJ:none
 });
});

}
setLiveCopy();
for(var copy of [I18N.en,I18N.es]){
 copy.heroCount=copy.todayLede=copy.laneSub=copy.laneSubH=copy.lede='';
 copy.browseAllN=copy.jobs;
}
function diversifyJobs(list){var groups={};var order=[];function norm(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').replace(/\s+/g,' ').trim();}list.forEach(function(j){var k=norm(j.co||'');if(!groups[k]){groups[k]=[];order.push(k);}groups[k].push(j);});var out=[],counts={},deferred=[],i=0,more=true;while(more){more=false;for(var e=0;e<order.length;e++){var g=groups[order[e]];if(i<g.length){var job=g[i];var ck=norm(job.co||'');if(out.length<40&&(counts[ck]||0)>=3){deferred.push(job);}else{out.push(job);counts[ck]=(counts[ck]||0)+1;}more=true;}}i++;}return out.slice(0,40).concat(deferred,out.slice(40));}function dedupeJobs(list){var best={};var order=[];function norm(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').replace(/\s+/g,' ').trim();}function age(j){return (typeof j.posted==="number"&&isFinite(j.posted))?j.posted:Infinity;}for(var i=0;i<list.length;i++){var j=list[i];var key=norm(j.co)+'|'+norm(j.t)+'|'+norm(String(j.loc||j.a).split(',')[0])+'|'+(j.sh||'');var prev=best[key];if(!prev){best[key]=j;order.push(key);}else if(age(j)<age(prev)){best[key]=j;}}var out=[];for(var k=0;k<order.length;k++)out.push(best[order[k]]);return out;}function mountLiveBoard(){
 var el=id=>document.getElementById(id);
 var detail=el('jobDetail'), saved=el('savedList'), panel=detail||saved||el('jobList');
 if(!panel)return;
 var es=LANG==='es',home=document.body.dataset.page==='home';
 var status=document.createElement('p');status.setAttribute('role','status');
 status.style.cssText='padding:12px;font-weight:700;text-align:center';
 var anchor=el('count')||panel;
 anchor.before(status);anchor.insertAdjacentHTML('beforebegin',listingCredit());
 if(detail)el('jobTitle').textContent=es?'Empleo':'Job';
 var filters=document.querySelector('.filterbar');
 if(filters)filters.inert=true;
 var lead=el('leadership');if(lead)lead.hidden=true;
 if(el('noResults'))el('noResults').hidden=true;
 var controller=new AbortController();
 var timer=setTimeout(()=>controller.abort(),60000);
 status.textContent=es?'Cargando empleos…':'Loading live listings…';
 panel.setAttribute('aria-busy','true');
 readJobs(!!detail,controller.signal).then(function(jobs){
  JOBS=dedupeJobs(jobs);
  if(detail){
   var key=new URLSearchParams(location.search).get('id');
   var j=jobs.find(x=>String(x.id)===key);
   el('jobTitle').textContent=j?j.t:(es?'Empleo no disponible':'Job unavailable');
   if(j){
    document.title=j.t+' — I Need a Job Houston Texas';
    panel.innerHTML='<p class="posted">'+postedLabel(j)+'</p>'+realDetail(j);
    showJobs(jobs.filter(x=>x!==j).slice(0,3),'relatedList');
   }
   el('relatedList').previousElementSibling.hidden=!j||jobs.length<2;
  }else if(saved){
   renderSaved();
  }else{
   setLiveCopy();
   document.querySelectorAll('[data-i18n]').forEach(function(node){
    var key=node.getAttribute('data-i18n');
    if(['heroCount','todayLede','laneSub','browseAllN','lede'].includes(key)){
     var value=t(key);node.textContent=typeof value==='function'?value(JOBS.length):value;
    }
   });
   var sub=document.querySelector('#lanes .lede');if(sub)sub.textContent=t('laneSubH');
   if(el('laneList'))el('laneList').innerHTML=lanes();
   if(lead){
    el('leaderList').innerHTML=leaderShelf();lead.hidden=!el('leaderList').childElementCount;
    if(!lead.hidden)el('leaderList').insertAdjacentHTML('beforebegin',listingCredit());
   }
   if(home){
    var preview=sortJobs(JOBS,'newest').slice(0,6);
    showJobs(preview,'jobList');counts(preview.length, BOARD_TOTAL);
   }else{
    renderPopular();initLiveFilters();if(filters)filters.inert=false;
   }
  }
  status.remove();
  // Expire open tabs too, including after resuming from the back/forward cache.
  var next=Infinity,dateLimit='';
  jobs.forEach(function(x){
   if(!x.expires)return;
   if(/^\d{4}-\d\d-\d\d$/.test(x.expires)){
    if(!dateLimit||x.expires<dateLimit)dateLimit=x.expires;
   }else next=Math.min(next,Date.parse(x.expires));
  });
  function expire(){
   if(Date.now()>=next||(dateLimit&&houstonDate.format(Date.now())>dateLimit)){
    panel.replaceChildren();if(lead)lead.hidden=true;
    if(el('relatedList'))el('relatedList').replaceChildren();
    location.reload();
   }
  }
  window.addEventListener('pageshow',expire);
  document.addEventListener('visibilitychange',expire);
  setInterval(expire,15000);
 }).catch(function(error){
  console.warn('Live listings unavailable',error.name);
  status.textContent=es?'No se pudieron cargar los empleos. Inténtalo de nuevo en un momento.':'Live listings could not be loaded. Try again in a moment.';
  var retry=document.createElement('button');retry.type='button';retry.textContent=es?'Reintentar':'Retry';
  retry.onclick=function(){location.reload()};status.append(' ',retry);
  if(el('count'))el('count').textContent='';
  if(el('noResults'))el('noResults').hidden=true;
  if(detail)el('relatedList').previousElementSibling.hidden=true;
 }).finally(function(){clearTimeout(timer);panel.removeAttribute('aria-busy')});
}
function renderSaved(){
 var list=JOBS.filter(j=>isSaved(j.id));
 if(list.length)showJobs(sortJobs(list,'newest'),'savedList');
 else document.getElementById('savedList').innerHTML='<p>'+t('emptySaved')+' <a href="'+ROOT+'jobs/">'+t('browseAll')+'</a></p>';
}
function initLiveFilters(){
 var el=id=>document.getElementById(id),q=new URLSearchParams(location.search);
 var category=document.body.dataset.cat||'',prefix=category?'c':'f';
 var bar=document.querySelector('.filterbar');
 if(category){
  bar=document.createElement('div');bar.className='filterbar';
  bar.innerHTML='<input id="cq" type="search"><select id="carea" aria-label="Area"></select><select id="cdist" aria-label="Distance"><option value="">Any distance</option><option value="10">Within 10 miles</option><option value="25">Within 25 miles</option><option value="50">Within 50 miles</option></select><button type="button" id="cclear">Clear all</button>';
  el('jobList').before(bar);
  el('catTitle').textContent=catName(category);
  var browse=document.querySelector('a.cta[href$="jobs/"]');
  if(browse)browse.textContent=t('browseAllN')(boardTotal());
 }
 bar.insertAdjacentHTML('beforeend',filterSelects());
 bar.querySelectorAll('select,input').forEach(x=>{x.style.maxWidth='100%';x.style.minWidth='0'});
 var area=el(prefix+'area'),dist=el(prefix+'dist'),input=el(prefix+'q'),cat=el('fcat');
 area.add(new Option(t('allAreas'),''));
 Array.from(new Set(JOBS.map(function(j){return normalizeArea(j.loc||j.a);}).filter(Boolean))).sort().forEach(function(a){area.add(new Option(a,a));});
 if(cat){
  cat.add(new Option(t('allCat'),''));
  Array.from(new Set(JOBS.map(j=>j.c))).sort().forEach(c=>cat.add(new Option(catName(c),c)));
  if(q.has('category'))cat.value=q.get('category');
 }
 if(q.has('area'))area.value=normalizeArea(q.get('area'))||'';
 if(q.has('dist'))dist.value=q.get('dist');
 if(q.has('q')&&!input.value)input.value=q.get('q');
if(q.has('posted'))el('posted').value=q.get('posted');
if(q.has('ftype'))el('ftype').value=normalizeJobType(q.get('ftype'))||'';
if(q.has('remote'))el('remote').checked=true;
 function run(){
  var rows=filterJobs(input.value,category||(cat&&cat.value),area.value,dist.value?+dist.value:null,+el('pay').value,el('posted').value?+el('posted').value:null,el('ftype').value);
  showJobs(diversifyJobs(rankJobs(rows,input.value,el('sort').value)),'jobList');
 }
 bar.addEventListener('input',run);
 bar.addEventListener('change',function(e){if(e.target.tagName==='SELECT')run()});
 el(category?'cclear':'clearAll').onclick=function(){
  bar.querySelectorAll('select').forEach(x=>x.selectedIndex=0);
  input.value='';el('nocar').checked=false;el('remote').checked=false;run();
 };
 document.dispatchEvent(new Event('listingsFiltersReady'));run();
}
function applyMember(sess){var email=sess&&sess.user&&sess.user.email;var token=sess&&sess.access_token;if(!email||!token)return Promise.resolve(null);var H={apikey:JOBS_ANON_KEY,Authorization:'Bearer '+token};var base=JOBS_ENDPOINT.replace(/\/jobs$/,'')+'/';function get(p){return fetch(base+p,{headers:H}).then(function(r){return r.ok?r.json():[];}).catch(function(){return [];});}return get('assistant_members?email=eq.'+encodeURIComponent(email)+'&select=id,first_name&limit=1').then(function(ms){if(!ms||!ms.length)return null;var m=ms[0];return Promise.all([get('assistant_profiles?member_id=eq.'+m.id+'&select=titles,skills,education,certs,target_companies,pay_floor,level&limit=1'),get('assistant_resumes?member_id=eq.'+m.id+'&select=id,status&limit=1')]).then(function(rs){var p=(rs[0]&&rs[0][0])||null;var r=(rs[1]&&rs[1][0])||null;if(!p&&!r)return null;return{name:m.first_name||'',profile:p,resume:!!r};});});}function applyReview(job,member,url,sess){var ov=document.getElementById('applyReview');if(ov)ov.remove();ov=document.createElement('div');ov.id='applyReview';var p=member.profile||{};var items=[];if(p.titles&&p.titles.length)items.push('Target roles: '+p.titles.slice(0,3).join(', '));if(p.skills&&p.skills.length)items.push('Skills: '+p.skills.slice(0,5).join(', '));if(p.target_companies&&p.target_companies.length)items.push('Target companies: '+p.target_companies.slice(0,3).join(', '));if(p.pay_floor)items.push('Pay floor: $'+p.pay_floor);items.push(member.resume?'Resume on file: yes.':'Resume on file: no.');ov.innerHTML='<div data-apply-close="1" style="position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9998"></div><div role="dialog" aria-label="Review before you apply" style="position:fixed;z-index:9999;left:50%;top:50%;transform:translate(-50%,-50%);background:#fff;color:#111;max-width:560px;width:calc(100% - 32px);max-height:85vh;overflow:auto;padding:20px;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.35)"><h2>Review before you apply</h2><p><strong>'+esc(job.t)+'</strong> &middot; '+esc(job.co)+(job.a?' &middot; '+esc(job.a):'')+'</p>'+(job.pay?'<p>'+esc(job.pay)+'</p>':'')+'<p>Applying as '+(member.name?esc(member.name):'a member')+'.</p>'+(items.length?'<ul>'+items.map(function(s){return '<li>'+esc(s)+'</li>';}).join('')+'</ul>':'')+'<p><button type="button" class="cta" data-apply-confirm="1">Confirm and open the original listing</button> <button type="button" data-apply-close="1">Cancel</button></p><p><em>This opens the original listing, where you apply directly. We never apply for you.</em></p></div>';ov._url=url;ov._sess=sess;ov._job=job;document.body.appendChild(ov);}function recordApplyClick(sess,job){var email=sess&&sess.user&&sess.user.email;var token=sess&&sess.access_token;if(!email||!token)return Promise.resolve(false);return fetch(JOBS_ENDPOINT.replace(/\/jobs$/,'')+'/apply_clicks',{method:'POST',headers:{apikey:JOBS_ANON_KEY,Authorization:'Bearer '+token,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({member_email:email,job_ref:String(job.id),job_title:job.t,job_company:job.co})}).then(function(r){return r.ok;}).catch(function(){return false;});}document.addEventListener('click',function(e){var a=e.target.closest?e.target.closest('a[data-apply]'):null;if(a){var sess=(window.IJHT&&IJHT.getSession)?IJHT.getSession():null;if(!sess||!sess.access_token)return;e.preventDefault();var job={id:a.getAttribute('data-job'),t:a.getAttribute('data-title')||'',co:a.getAttribute('data-company')||'',a:a.getAttribute('data-area')||'',pay:a.getAttribute('data-pay')||''};var url=a.href;applyMember(sess).then(function(member){if(!member){window.open(url,'_blank');return;}applyReview(job,member,url,sess);});return;}var cf=e.target.closest?e.target.closest('[data-apply-confirm]'):null;if(cf){var ov=document.getElementById('applyReview');if(!ov)return;var url2=ov._url,sess2=ov._sess,job2=ov._job;ov.remove();window.open(url2,'_blank');recordApplyClick(sess2,job2);return;}var cx=e.target.closest?e.target.closest('[data-apply-close]'):null;if(cx){var ov2=document.getElementById('applyReview');if(ov2)ov2.remove();return;}});document.addEventListener('DOMContentLoaded',mountLiveBoard);

/* IJHT_AUTH_WIRED_v1 — Step 4: signup/signin + member-signup (append-only) */
(function(){
  var SUPABASE_URL = "https://srzrzkpuiljbpzxcpvku.supabase.co";
  var KEY = (typeof JOBS_ANON_KEY !== "undefined") ? JOBS_ANON_KEY : "";
  function headers(extra){
    var h = {"apikey": KEY, "Content-Type": "application/json"};
    if (extra) for (var k in extra) h[k] = extra[k];
    return h;
  }
  async function postJSON(url, body, extra){
    var r = await fetch(url, {method:"POST", headers: headers(extra), body: JSON.stringify(body)});
    var data = null; try { data = await r.json(); } catch(e){}
    return {ok: r.ok, status: r.status, data: data};
  }
  window.IJHT = window.IJHT || {};
  window.IJHT.signUp = async function(email, password, firstName){
    var r = await postJSON(SUPABASE_URL + "/auth/v1/signup", {email: email, password: password, data: {first_name: firstName}});
    var session = (r.data && (r.data.session || (r.data.access_token ? r.data : null))) || null;
    return {ok: r.ok, session: session, data: r.data};
  };
  window.IJHT.signIn = async function(email, password){
    var r = await postJSON(SUPABASE_URL + "/auth/v1/token?grant_type=password", {email: email, password: password});
    var session = r.data || null;
    return {ok: r.ok, session: (session && session.access_token) ? session : null, data: r.data};
  };
  window.IJHT.memberSignup = async function(accessToken, payload){
    var r = await postJSON(SUPABASE_URL + "/functions/v1/member-signup", payload, {Authorization: "Bearer " + accessToken});
    return r.data || {ok: false};
  };
  window.IJHT.recover = async function(email){ var r = await postJSON(SUPABASE_URL + "/auth/v1/recover?redirect_to=https%3A%2F%2Fineedajobht.com%2Ffull%2Freset%2F", {email: email}); return {ok: r.ok, data: r.data}; };
  window.IJHT.updatePassword = async function(accessToken, newPassword){ var resp = await fetch(SUPABASE_URL + "/auth/v1/user", {method:"PUT", headers: headers({Authorization: "Bearer " + accessToken}), body: JSON.stringify({password: newPassword})}); var data = null; try { data = await resp.json(); } catch(e){} return {ok: resp.ok, data: data}; };
  window.IJHT.getSession = function(){ try { return JSON.parse(localStorage.getItem("ijhtSession") || "null"); } catch(e){ return null; } };
})();
