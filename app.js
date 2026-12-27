'use strict';
const KEY='mymoney-v1';
const SIGN={Income:1,Expense:-1,Investment:-1,Redemption:1,Borrowed:1,Repaid:-1,Lent:-1,'Got back':1,'Adjustment in':1,'Adjustment out':-1};
const CATS=['Food','Travel','Education','Health and fitness','Family support','Personal care and shopping','Phone and subscriptions','Spiritual, music and giving','Other','Scholarship','From family','Internship or salary','Interest and cashback','Other income','UTI Next 50','HDFC Nifty 50','Gold','Loan','Reimbursement','Refund','Unexplained'];
const ACCOUNTS=['Cash','Federal Bank','IDFC','Other bank','Not recorded'];
const blank={opening:0,fee:0,emergency:0,actual:null,entries:[]};
const $=id=>document.getElementById(id);
let data=load(),editing=null;
function load(){try{return {...blank,...JSON.parse(localStorage.getItem(KEY))}}catch{return {...blank}}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(data))}catch{alert('Could not save. Download a backup now.')}render()}
const P=n=>Math.round(n*100); // work in paise to avoid rounding errors
const money=p=>(p/100).toLocaleString('en-IN',{style:'currency',currency:'INR'});
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const sum=(list,f)=>list.filter(f).reduce((a,e)=>a+P(e.amount),0);
function el(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
function line(a,b,cls){const r=el('div',null,'row');r.append(el('div',a),el('div',b,cls));return r}
const balance=()=>P(data.opening)+data.entries.reduce((a,e)=>a+SIGN[e.type]*P(e.amount),0);
function people(){const m={};for(const e of data.entries){if(!e.person)continue;const p=m[e.person]??={owe:0,owed:0};const v=P(e.amount);
  if(e.type==='Borrowed')p.owe+=v;if(e.type==='Repaid')p.owe-=v;if(e.type==='Lent')p.owed+=v;if(e.type==='Got back')p.owed-=v}return m}
function render(){
  const bal=balance(),owe=sum(data.entries,e=>e.type==='Borrowed')-sum(data.entries,e=>e.type==='Repaid');
  const month=data.entries.filter(e=>e.date.startsWith(today().slice(0,7)));
  $('bal').textContent=money(bal);
  $('free').textContent='Free after reserves and loans: '+money(bal-P(data.fee)-P(data.emergency)-owe);
  $('inc').textContent=money(sum(month,e=>e.type==='Income'));
  $('exp').textContent=money(sum(month,e=>e.type==='Expense'));
  $('inv').textContent=money(sum(month,e=>e.type==='Investment'));
  $('owe').textContent=money(owe);
  const c={};for(const e of month)if(e.type==='Expense')c[e.category]=(c[e.category]||0)+P(e.amount);
  const cr=Object.entries(c).sort((a,b)=>b[1]-a[1]).map(([k,v])=>line(k,money(v)));
  $('cats').replaceChildren(...(cr.length?cr:[el('div','Nothing yet')]));
  $('actual').value=data.actual??'';
  $('diff').textContent=data.actual==null?'':'Difference (actual − app): '+money(P(data.actual)-bal);
  for(const k of ['opening','fee','emergency'])$(k).value=data[k];
  const lr=Object.entries(people()).map(([n,p])=>{const d=el('div',null,'card');d.append(el('b',n),line('You owe',money(p.owe)),line('Owes you',money(p.owed)));return d});
  $('loanRows').replaceChildren(...(lr.length?lr:[el('p','No loans recorded')]));
  renderList();
}
function renderList(){
  const q=$('search').value.toLowerCase();
  const hits=data.entries.filter(e=>[e.desc,e.category,e.person,e.type].join(' ').toLowerCase().includes(q)).sort((a,b)=>b.date.localeCompare(a.date));
  const nodes=hits.slice(0,100).map(e=>{
    const d=el('div',null,'card'),r=line(e.desc,(SIGN[e.type]>0?'+':'−')+money(P(e.amount)),SIGN[e.type]>0?'in':'out');
    d.append(r,el('small',[e.date,e.type,e.category,e.person].filter(Boolean).join(' · ')));
    if(e.note)d.append(el('small','Check: '+e.note));
    const ed=el('button','Edit','mini'),del=el('button','Delete','mini');
    ed.onclick=()=>edit(e);del.onclick=()=>{if(confirm('Delete this entry?')){data.entries=data.entries.filter(x=>x!==e);save()}};
    d.append(ed,del);return d});
  if(hits.length>100)nodes.push(el('p',`Showing latest 100 of ${hits.length}. Search to find older ones.`));
  $('rows').replaceChildren(...nodes);
}
const form=$('form');
const fill=(s,list)=>s.replaceChildren(...list.map(v=>el('option',v)));
fill(form.elements.type,Object.keys(SIGN));fill(form.elements.category,CATS);fill(form.elements.account,ACCOUNTS);
function reset(){editing=null;form.reset();form.elements.type.value='Expense';form.elements.date.value=today();$('formTitle').textContent='Add entry'}
function show(t){for(const s of document.querySelectorAll('section'))s.hidden=s.id!==t;for(const b of document.querySelectorAll('nav button'))b.classList.toggle('on',b.dataset.tab===t);scrollTo(0,0)}
function edit(e){reset();editing=e;for(const k of ['amount','type','category','desc','date','account','person'])form.elements[k].value=e[k]??'';$('formTitle').textContent='Edit entry';show('add')}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>{if(b.dataset.tab==='add')reset();show(b.dataset.tab)};
form.onsubmit=ev=>{ev.preventDefault();const e=Object.fromEntries(new FormData(form));e.amount=Number(e.amount);e.person=e.person.trim();e.desc=e.desc.trim();
  if(['Borrowed','Repaid','Lent'].includes(e.type)&&!e.person)return alert('Add the person’s name for loans.');
  if(editing)data.entries[data.entries.indexOf(editing)]=e;else data.entries.push(e);
  reset();save();show('home')};
$('search').oninput=renderList;
for(const k of ['opening','fee','emergency','actual'])$(k).onchange=ev=>{data[k]=ev.target.value===''?(k==='actual'?null:0):Number(ev.target.value);save()};
function download(name,text){const a=el('a');a.href=URL.createObjectURL(new Blob([text]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
$('backup').onclick=()=>download(`money-backup-${today()}.json`,JSON.stringify(data));
$('csv').onclick=()=>{const k=['date','desc','type','category','amount','account','person','note'];
  const q=v=>{let s=String(v??'');if(/^[=+\-@]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
  download(`money-${today()}.csv`,[k.join(','),...data.entries.map(e=>k.map(x=>q(e[x])).join(','))].join('\n'))};
$('restore').onchange=async ev=>{const f=ev.target.files[0];if(!f)return;
  try{const d=JSON.parse(await f.text());
    if(!Array.isArray(d.entries)||!d.entries.every(e=>SIGN[e.type]&&e.amount>0&&/^\d{4}-\d\d-\d\d$/.test(e.date)))throw 0;
    if(confirm(`Replace current data with ${d.entries.length} entries?`)){data={...blank,...d};save()}
  }catch{alert('This is not a valid backup file.')}ev.target.value=''};
reset();render();show('home');
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js');
