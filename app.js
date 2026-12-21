import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {getAuth,GoogleAuthProvider,signInWithPopup,onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import {getFirestore,collection,doc,onSnapshot,addDoc,updateDoc,deleteDoc} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import config from './firebase-config.js';
const $=id=>document.getElementById(id);
const CATS={expense:[['Еда','🍽️'],['Аренда','🏠'],['Подписки','🔁'],['Рассрочки','💳'],['Развлечения','🎉'],['Дополнительные траты','🧾']],income:[['Зарплата','💼'],['Подработка','🛠️'],['Прочий доход','➕']]};
const EMOJI=Object.fromEntries([...CATS.expense,...CATS.income]);
const nf=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});
const rub=c=>nf.format(c/100)+' ₽';
const p2=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const ago=n=>{const d=new Date();d.setDate(d.getDate()-n);return iso(d)};
const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d||1)};
const say=t=>{$('status').textContent=t};
let kind='expense',cat='Еда',month=ago(0).slice(0,7),ref=null,stop=null,rows=[],edit=null;
function mark(){$('qToday').classList.toggle('on',$('date').value===ago(0));$('qYest').classList.toggle('on',$('date').value===ago(1))}
function chips(){$('chips').replaceChildren(...CATS[kind].map(([n,e])=>{const b=document.createElement('button');b.type='button';b.className='chip'+(n===cat?' on':'');b.textContent=e+' '+n;b.onclick=()=>{cat=n;chips()};return b}))}
function setKind(k){kind=k;if(!CATS[k].some(c=>c[0]===cat))cat=CATS[k][0][0];$('k-expense').classList.toggle('on',k==='expense');$('k-income').classList.toggle('on',k==='income');chips()}
function reset(){edit=null;$('amount').value='';$('note').value='';$('date').value=ago(0);$('formTitle').textContent='Новая операция';$('save').textContent='Добавить';$('cancel').hidden=true;cat='Еда';setKind('expense');mark()}
function shift(n){const d=parse(month+'-01');d.setMonth(d.getMonth()+n);month=iso(d).slice(0,7);render()}
function mk(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
function btn(text,fn){const b=mk('button','',text);b.type='button';b.onclick=fn;return b}
function render(){
$('monthLabel').textContent=new Intl.DateTimeFormat('ru-RU',{month:'long',year:'numeric'}).format(parse(month+'-01'));
const list=rows.filter(t=>t.date.startsWith(month+'-')).sort((a,b)=>b.date.localeCompare(a.date));
let inc=0,out=0;const sums={};
for(const t of list){if(t.kind==='income')inc+=t.cents;else{out+=t.cents;sums[t.cat]=(sums[t.cat]||0)+t.cents}}
const bal=inc-out;$('tin').textContent=rub(inc);$('tout').textContent=rub(out);$('tbal').textContent=(bal<0?'−':'')+rub(Math.abs(bal));$('tbal').className=bal<0?'out':'in';
$('breakdown').replaceChildren(...CATS.expense.map(([n,e])=>{const v=sums[n]||0,pct=out?Math.round(v/out*100):0;const box=mk('div','cat');const top=mk('div');top.append(mk('span','',e+' '+n),mk('b','',rub(v)));const bar=mk('div','bar');const fill=document.createElement('i');fill.style.width=pct+'%';bar.append(fill);box.append(top,bar);return box}));
const box=$('rows');box.replaceChildren();
if(!list.length)box.append(mk('div','empty','В этом месяце операций пока нет. Добавьте первую в форме выше.'));
let last='';
for(const t of list){
if(t.date!==last){last=t.date;box.append(mk('div','day',new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',weekday:'short'}).format(parse(t.date))))}
const income=t.kind==='income';const op=mk('div','op');const left=mk('div');left.append(mk('span','',(EMOJI[t.cat]||'')+' '+t.cat));if(t.note)left.append(mk('small','',t.note));
const acts=mk('div','acts');acts.append(mk('strong',income?'in':'out',(income?'+':'−')+rub(t.cents)),btn('Изменить',()=>{edit=t.id;cat=t.cat;setKind(t.kind);$('amount').value=String(t.cents/100).replace('.',',');$('date').value=t.date;$('note').value=t.note||'';$('formTitle').textContent='Редактирование';$('save').textContent='Сохранить';$('cancel').hidden=false;mark();$('form').scrollIntoView({behavior:'smooth'})}),btn('Удалить',async()=>{if(!ref||!confirm('Удалить эту операцию?'))return;try{await deleteDoc(doc(ref,t.id));if(edit===t.id)reset()}catch{say('Не удалось удалить операцию.')}}));
op.append(left,acts);box.append(op)}}
$('k-expense').onclick=()=>setKind('expense');$('k-income').onclick=()=>setKind('income');
$('qToday').onclick=()=>{$('date').value=ago(0);mark()};$('qYest').onclick=()=>{$('date').value=ago(1);mark()};$('date').onchange=mark;
$('prev').onclick=()=>shift(-1);$('next').onclick=()=>shift(1);$('cancel').onclick=reset;
reset();render();
if(!config.projectId){say('Для запуска заполните firebase-config.js.');$('login').disabled=true}else{
const app=initializeApp(config),auth=getAuth(app),db=getFirestore(app);
$('login').onclick=async()=>{try{await signInWithPopup(auth,new GoogleAuthProvider())}catch(e){say('Вход не выполнен: '+e.code)}};
$('logout').onclick=async()=>{try{await signOut(auth)}catch{say('Не удалось выйти.')}};
onAuthStateChanged(auth,u=>{stop?.();ref=null;rows=[];reset();render();$('main').hidden=true;$('welcome').hidden=!!u;$('logout').hidden=!u;$('who').textContent=u?(u.displayName||u.email||''):'';say(u?'Загрузка операций…':'');if(!u)return;
ref=collection(db,'financeUsers',u.uid,'transactions');
stop=onSnapshot(ref,{includeMetadataChanges:true},s=>{rows=s.docs.map(d=>({...d.data(),id:d.id}));render();$('main').hidden=false;say(s.metadata.hasPendingWrites?'Сохраняется…':s.metadata.fromCache?'Нет связи с сервером: изменения сохранятся позже':'Синхронизировано ✓')},()=>{say('Нет доступа к операциям. Проверьте правила Firestore.');$('main').hidden=true})});
$('form').onsubmit=async ev=>{ev.preventDefault();if(!ref)return;const value=$('amount').value.replace(/\s/g,'').replace(',','.');if(!/^\d{1,8}(\.\d{1,2})?$/.test(value)||Number(value)<=0){say('Введите сумму больше нуля, например 1500 или 349,90.');return}if(!$('date').value){say('Выберите дату.');return}
const target=ref,data={kind,cat,cents:Math.round(Number(value)*100),date:$('date').value,note:$('note').value.trim()};$('save').disabled=true;
try{if(edit)await updateDoc(doc(target,edit),data);else await addDoc(target,data);if(ref===target){month=data.date.slice(0,7);reset();render()}}catch{if(ref===target)say('Сохранить не удалось.')}finally{$('save').disabled=false}}}