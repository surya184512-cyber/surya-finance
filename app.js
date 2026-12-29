const $ = id => document.getElementById(id);
const cats = ['Food','Travel','Study','Shopping','Other'];
const colors = ['#08765d','#58a98c','#9bbd79','#d2a256','#80959a'];
const icons = {
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1"/>',
 wallet:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M21 10h-6a2 2 0 0 0 0 4h6M5 5l12-3"/>',
 receipt:'<path d="M5 3h14v18l-3-2-4 2-4-2-3 2zM8 8h8M8 12h8"/>',
 balance:'<path d="M12 3v18M5 21h14M3 8l9-4 9 4M5 8l-3 7h6zM19 8l-3 7h6z"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>'
};
document.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+icons[el.dataset.icon]+'</svg>';});
const pad = n=>String(n).padStart(2,'0');
const dateString = d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=dateString(new Date()), current=today.slice(0,7);
const money=c=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(c/100);
const key='studentledger-v2';
const samples=[
 ['Campus canteen lunch',85,'Food'],['Metro recharge',300,'Travel'],['Database textbook',420,'Study'],
 ['Coffee with classmates',120,'Food'],['Printing assignment',65,'Study'],['Auto to college',90,'Travel'],
 ['Weekly groceries',560,'Food'],['USB drive',299,'Study'],['Stationery',145,'Study'],
 ['College bus pass',450,'Travel'],['Lunch at mess',110,'Food'],['Phone recharge',249,'Other'],
 ['Notebook set',180,'Study'],['Weekend snacks',160,'Food'],['Online course notes',199,'Study'],
 ['Local train ticket',45,'Travel'],['T-shirt',499,'Shopping'],['Canteen breakfast',55,'Food']
];
function seed(){
 let expenses=[],id=1;
 for(let back=2;back>=0;back--){
  const d=new Date(); d.setDate(1); d.setMonth(d.getMonth()-back);
  const month=dateString(d).slice(0,7);
  const days=back===0?Number(today.slice(-2)):new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
  const count=back===0?samples.length:14;
  for(let i=0;i<count;i++){
   const s=samples[(i+back*3)%samples.length], day=1+Math.floor(i*Math.max(days-1,0)/(count-1));
   expenses.push({id:id++,description:s[0],amount:s[1]*100,category:s[2],date:month+'-'+pad(day)});
  }
 }
 return {budgets:{},expenses};
}
let state;
try {
 state=JSON.parse(localStorage.getItem(key));
 if(!state){
  const old=JSON.parse(localStorage.getItem('studentledger-v1'));
  state=old?{budgets:{[current]:old.budget},expenses:old.expenses}:seed();
 }
} catch {state=seed();}
let view='dashboard', editing=null, toastTimer;
function notify(message){
 $('toast').textContent=message; $('toast').style.display='block';
 clearTimeout(toastTimer); toastTimer=setTimeout(()=>$('toast').style.display='none',2600);
}
function save(){
 try{localStorage.setItem(key,JSON.stringify(state));}
 catch{notify('Browser storage unavailable. Changes may not persist.');}
}
function monthBudget(){return state.budgets[$('month').value]??500000;}
function entries(){return state.expenses.filter(e=>e.date.startsWith($('month').value));}
function filtered(){
 const q=$('search').value.trim().toLowerCase(), c=$('filter').value;
 return entries().filter(e=>e.description.toLowerCase().includes(q)&&(!c||e.category===c))
 .sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
}
function drawTrend(list){
 const parts=$('month').value.split('-').map(Number);
 if(parts.length!==2||!parts[0]||!parts[1]) return;
 const days=new Date(parts[0],parts[1],0).getDate();
 const daily=Array(days).fill(0);
 list.forEach(e=>{const day=Number(e.date.slice(-2)); if(day>=1&&day<=days) daily[day-1]+=e.amount;});
 let running=0;
 const values=daily.map(v=>(running+=v)/100);
 const max=Math.max(100,Math.ceil(Math.max(...values)/400)*400);
 const x=i=>55+i/(days-1)*420, y=v=>177-v/max*147;
 const pts=values.map((v,i)=>x(i).toFixed(1)+','+y(v).toFixed(1));
 let grid='';
 for(let i=0;i<=4;i++){
  const val=max*i/4, yy=y(val);
  const label=val>=1000?(val/1000).toFixed(1).replace(/\.0$/,'')+'k':String(val);
  grid+='<line x1="55" x2="475" y1="'+yy+'" y2="'+yy+'" stroke="#e0e9e3" stroke-dasharray="4 4"/><text x="45" y="'+(yy+4)+'" text-anchor="end" fill="#617571" font-size="11">'+label+'</text>';
 }
 let ticks='';
 [...new Set([1,Math.round(days*.25),Math.round(days*.5),Math.round(days*.75),days])].forEach(d=>{
  ticks+='<text x="'+x(d-1)+'" y="199" text-anchor="middle" fill="#617571" font-size="11">'+pad(d)+'</text>';
 });
 $('trend').innerHTML='<svg viewBox="0 0 490 210" role="img" aria-label="Cumulative spending by day in rupees"><defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#6bbd99" stop-opacity=".42"/><stop offset="1" stop-color="#6bbd99" stop-opacity=".03"/></linearGradient></defs>'+grid+'<polygon points="55,177 '+pts.join(' ')+' 475,177" fill="url(#area)"/><polyline points="'+pts.join(' ')+'" fill="none" stroke="#08765d" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>'+ticks+'</svg>';
}
function render(){
 const list=entries(), total=list.reduce((s,e)=>s+e.amount,0), budget=monthBudget();
 $('budgetTotal').textContent=money(budget); $('spent').textContent=money(total);
 $('remaining').textContent=money(budget-total); $('count').textContent=list.length+' transactions';
 const percent=Math.round(total/budget*100);
 $('progress').style.width=Math.min(percent,100)+'%'; $('usage').textContent=percent+'% of budget used';
 $('budget').value=budget/100;
 drawTrend(list);
 const sums=cats.map(c=>list.filter(e=>e.category===c).reduce((s,e)=>s+e.amount,0));
 let offset=0;
 const segments=sums.map((s,i)=>{const start=offset;offset+=total?s/total*100:0;return colors[i]+' '+start+'% '+offset+'%';});
 $('donut').style.background=total?'conic-gradient('+segments.join(',')+')':'#e3eae5';
 $('donutTotal').textContent=money(total);
 $('legend').replaceChildren();
 cats.forEach((c,i)=>{
  const row=document.createElement('div');row.className='legendrow';
  const dot=document.createElement('span');dot.className='dot';dot.style.background=colors[i];
  const name=document.createElement('span');name.textContent=c;
  const val=document.createElement('b');val.textContent=(total?Math.round(sums[i]/total*100):0)+'%';
  row.append(dot,name,val);$('legend').append(row);
 });
 const rows=$('rows');rows.replaceChildren();
 const shown=filtered();
 const display=view==='dashboard'?shown.slice(0,6):shown;
 if(!display.length){const td=rows.insertRow().insertCell();td.colSpan=5;td.textContent='No transactions for this selection.';}
 display.forEach(e=>{
  const tr=rows.insertRow();tr.insertCell().textContent=e.description;
  const tag=document.createElement('span');tag.className='tag';tag.textContent=e.category;tr.insertCell().append(tag);
  tr.insertCell().textContent=new Date(e.date+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
  tr.insertCell().textContent=money(e.amount);
  const actions=document.createElement('div');actions.className='actions';
  const edit=document.createElement('button');edit.textContent='Edit';edit.onclick=()=>openEditor(e);
  const del=document.createElement('button');del.textContent='Delete';del.className='remove';
  del.onclick=()=>{if(confirm('Delete this expense?')){state.expenses=state.expenses.filter(x=>x.id!==e.id);save();render();notify('Expense deleted');}};
  actions.append(edit,del);tr.insertCell().append(actions);
 });
}
function openEditor(e=null){
 editing=e?e.id:null;
 $('modalTitle').textContent=e?'Edit expense':'Add expense';
 $('description').value=e?e.description:'';
 $('amount').value=e?e.amount/100:'';
 $('category').value=e?e.category:'Food';
 $('date').value=e?e.date:($('month').value===current?today:$('month').value+'-01');
 $('editor').showModal();$('description').focus();
}
function switchView(next){
 view=next;
 const names={dashboard:'Dashboard',transactions:'Transactions',budgets:'Budget planner'};
 $('title').textContent=names[next];$('crumb').textContent=names[next];
 $('subtitle').textContent={dashboard:'Your monthly spending at a glance.',transactions:'Manage and review your expense records.',budgets:'Plan your monthly spending limit.'}[next];
 $('overview').hidden=next!=='dashboard';$('transactionPanel').hidden=next==='budgets';$('budgetPanel').hidden=next!=='budgets';
 document.querySelectorAll('.nav').forEach(b=>{b.classList.toggle('active',b.dataset.view===next);b.setAttribute('aria-current',b.dataset.view===next?'page':'false');});
 $('tableTitle').textContent=next==='dashboard'?'Recent transactions':'All transactions';
 $('search').value='';$('filter').value='';document.querySelector('.filters').hidden=next==='dashboard';
 render();
}
cats.forEach(c=>{for(const id of ['category','filter']){const o=document.createElement('option');o.value=c;o.textContent=c;$(id).append(o);}});
const all=document.createElement('option');all.value='';all.textContent='All categories';$('filter').prepend(all);
$('month').value=current;
$('add').onclick=()=>openEditor();
$('close').onclick=$('cancel').onclick=()=>$('editor').close();
document.querySelectorAll('.nav').forEach(b=>b.onclick=()=>switchView(b.dataset.view));
$('expenseForm').onsubmit=e=>{
 e.preventDefault();
 const description=$('description').value.trim(), amount=Math.round(Number($('amount').value)*100), date=$('date').value;
 if(!description||!Number.isSafeInteger(amount)||amount<=0||!date)return;
 const item={id:editing??Math.max(0,...state.expenses.map(x=>x.id))+1,description,amount,date,category:$('category').value};
 if(editing!==null)state.expenses=state.expenses.map(x=>x.id===editing?item:x);else state.expenses.push(item);
 $('month').value=date.slice(0,7);$('editor').close();save();render();notify(editing!==null?'Expense updated':'Expense added');
};
$('budgetForm').onsubmit=e=>{e.preventDefault();const n=Math.round(Number($('budget').value)*100);
 if(Number.isSafeInteger(n)&&n>=100){state.budgets[$('month').value]=n;save();render();notify('Budget saved');}};
$('month').onchange=()=>{if(!$('month').value)$('month').value=current;render();};
$('search').oninput=render;$('filter').onchange=render;
$('export').onclick=()=>{
 const escape=v=>{let s=String(v);if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
 const csv=[['Description','Category','Date','Amount (INR)'],...filtered().map(e=>[e.description,e.category,e.date,(e.amount/100).toFixed(2)])].map(r=>r.map(escape).join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='studentledger-'+$('month').value+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
switchView('dashboard');save();

