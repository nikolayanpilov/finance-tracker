import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {getAuth,GoogleAuthProvider,signInWithPopup,onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import {getFirestore,collection,doc,onSnapshot,addDoc,updateDoc,deleteDoc,setDoc} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import config from './firebase-config.js';
const $=id=>document.getElementById(id);
const DEF={expense:['Еда','Аренда','Подписки','Рассрочки','Развлечения','Дополнительные траты'],income:['Зарплата','Подработка','Прочий доход']};
const ICON={'Еда':'🍽️','Аренда':'🏠','Подписки':'🔁','Рассрочки':'💳','Развлечения':'🎉','Дополнительные траты':'🧾','Зарплата':'💼','Подработка':'🛠️','Прочий доход':'➕'};
const ic=n=>ICON[n]||'🏷️';
const copyDef=()=>({expense:[...DEF.expense],income:[...DEF.income]});
const nf=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});
const rub=c=>nf.format(c/100)+' ₽';
const p2=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const ago=n=>{const d=new Date();d.setDate(d.getDate()-n);return iso(d)};
const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d||1)};
const say=t=>{$('status').textContent=t};
let kind='expense',cat='Еда',month=ago(0).slice(0,7),ref=null,catRef=null,stop=null,stopCats=null,rows=[],edit=null,cats=copyDef();
function mark(){$('qToday').classList.toggle('on',$('date').value===ago(0));$('qYest').classList.toggle('on',$('date').value===ago(1))}
function chips(){const names=cats[kind].includes(cat)?cats[kind]:[...cats[kind],cat];$('chips').replaceChildren(...names.map(n=>{const b=document.createElement('button');b.type='button';b.className='chip'+(n===cat?' on':'');b.textContent=ic(n)+' '+n;b.onclick=()=>{cat=n;chips()};return b}))}
function mk(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
function btn(text,fn){const b=mk('button','',text);b.type='button';b.onclick=fn;return b}
const carryEl=mk('small','');$('tbal').parentElement.append(carryEl);
function editor(){$('catTitle').textContent=kind==='expense'?'Категории расходов':'Категории доходов';$('catList').replaceChildren(...cats[kind].map(n=>{const r=mk('div','catrow');r.append(mk('span','',ic(n)+' '+n),btn('Удалить',()=>delCat(n)));return r}))}
function setKind(k){kind=k;if(!cats[k].includes(cat))cat=cats[k][0];$('k-expense').classList.toggle('on',k==='expense');$('k-income').classList.toggle('on',k==='income');chips();editor()}
function reset(){edit=null;$('amount').value='';$('note').value='';$('date').value=ago(0);$('formTitle').textContent='Новая операция';$('save').textContent='Добавить';$('cancel').hidden=true;cat=cats.expense[0];setKind('expense');mark()}
function shift(n){const d=parse(month+'-01');d.setMonth(d.getMonth()+n);month=iso(d).slice(0,7);render()}
async function saveCats(next){if(!catRef){say('Войдите, чтобы менять категории.');return false}try{await setDoc(catRef,next);return true}catch{say('Не удалось сохранить категории. Опубликуйте обновлённые правила Firestore.');return false}}
async function addCat(){const name=$('newCat').value.trim().replace(/\s+/g,' ');if(!name){say('Введите название категории.');return}if(name.length>30){say('Название не длиннее 30 символов.');return}if(cats[kind].some(n=>n.toLowerCase()===name.toLowerCase())){say('Такая категория уже есть.');return}if(cats[kind].length>=20){say('Можно создать не больше 20 категорий.');return}const next={expense:[...cats.expense],income:[...cats.income]};next[kind].push(name);if(await saveCats(next)){$('newCat').value='';cat=name;say('Категория добавлена.')}}
async function delCat(n){if(cats[kind].length<=1){say('Должна остаться хотя бы одна категория.');return}if(!confirm(`Удалить категорию «${n}»? Уже добавленные операции сохранятся.`))return;const next={expense:[...cats.expense],income:[...cats.income]};next[kind]=next[kind].filter(x=>x!==n);if(cat===n)cat=next[kind][0];if(await saveCats(next))say('Категория удалена.')}
function render(){
$('monthLabel').textContent=new Intl.DateTimeFormat('ru-RU',{month:'long',year:'numeric'}).format(parse(month+'-01'));
const list=rows.filter(t=>t.date.startsWith(month+'-')).sort((a,b)=>b.date.localeCompare(a.date));
let inc=0,out=0;const sums={};
for(const t of list){if(t.kind==='income')inc+=t.cents;else{out+=t.cents;sums[t.cat]=(sums[t.cat]||0)+t.cents}}
const before=rows.reduce((s,t)=>t.date.slice(0,7)<month?s+(t.kind==='income'?t.cents:-t.cents):s,0);
const bal=before+inc-out;$('tin').textContent=rub(inc);$('tout').textContent=rub(out);$('tbal').textContent=(bal<0?'−':'')+rub(Math.abs(bal));$('tbal').className=bal<0?'out':'in';
carryEl.textContent=before?`С переносом ${before<0?'−':'+'}${rub(Math.abs(before))}`:'';
const names=[...cats.expense,...Object.keys(sums).filter(n=>!cats.expense.includes(n))];
$('breakdown').replaceChildren(...names.map(n=>{const v=sums[n]||0,pct=out?Math.round(v/out*100):0;const box=mk('div','cat');const top=mk('div');top.append(mk('span','',ic(n)+' '+n),mk('b','',rub(v)));const bar=mk('div','bar');const fill=document.createElement('i');fill.style.width=pct+'%';bar.append(fill);box.append(top,bar);return box}));
const box=$('rows');box.replaceChildren();
if(!list.length)box.append(mk('div','empty','В этом месяце операций пока нет. Добавьте первую в форме выше.'));
let last='';
for(const t of list){
if(t.date!==last){last=t.date;box.append(mk('div','day',new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',weekday:'short'}).format(parse(t.date))))}
const income=t.kind==='income';const op=mk('div','op');const left=mk('div');left.append(mk('span','',ic(t.cat)+' '+t.cat));if(t.note)left.append(mk('small','',t.note));
const acts=mk('div','acts');acts.append(mk('strong',income?'in':'out',(income?'+':'−')+rub(t.cents)),btn('Изменить',()=>{edit=t.id;setKind(t.kind);cat=t.cat;chips();$('amount').value=String(t.cents/100).replace('.',',');$('date').value=t.date;$('note').value=t.note||'';$('formTitle').textContent='Редактирование';$('save').textContent='Сохранить';$('cancel').hidden=false;mark();$('form').scrollIntoView({behavior:'smooth'})}),btn('Удалить',async()=>{if(!ref||!confirm('Удалить эту операцию?'))return;try{await deleteDoc(doc(ref,t.id));if(edit===t.id)reset()}catch{say('Не удалось удалить операцию.')}}));
op.append(left,acts);box.append(op)}}
$('k-expense').onclick=()=>setKind('expense');$('k-income').onclick=()=>setKind('income');
$('qToday').onclick=()=>{$('date').value=ago(0);mark()};$('qYest').onclick=()=>{$('date').value=ago(1);mark()};$('date').onchange=mark;
$('prev').onclick=()=>shift(-1);$('next').onclick=()=>shift(1);$('cancel').onclick=reset;
$('editCats').onclick=()=>{const h=$('catEditor').hidden;$('catEditor').hidden=!h;$('editCats').textContent=h?'✕ Закрыть редактор категорий':'⚙️ Изменить категории';editor()};
$('addCat').onclick=addCat;$('newCat').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addCat()}};
reset();render();
if(!config.projectId){say('Для запуска заполните firebase-config.js.');$('login').disabled=true}else{
const app=initializeApp(config),auth=getAuth(app),db=getFirestore(app);
$('login').onclick=async()=>{try{await signInWithPopup(auth,new GoogleAuthProvider())}catch(e){say('Вход не выполнен: '+e.code)}};
$('logout').onclick=async()=>{try{await signOut(auth)}catch{say('Не удалось выйти.')}};
onAuthStateChanged(auth,u=>{stop?.();stopCats?.();ref=null;catRef=null;rows=[];cats=copyDef();$('catEditor').hidden=true;$('editCats').textContent='⚙️ Изменить категории';reset();render();$('main').hidden=true;$('welcome').hidden=!!u;$('logout').hidden=!u;$('who').textContent=u?(u.displayName||u.email||''):'';say(u?'Загрузка операций…':'');if(!u)return;
ref=collection(db,'financeUsers',u.uid,'transactions');catRef=doc(db,'financeUsers',u.uid,'settings','categories');
const good=(a,d)=>Array.isArray(a)&&a.length?a.filter(x=>typeof x==='string'&&x):d;
stopCats=onSnapshot(catRef,s=>{const d=s.exists()?s.data():null;cats=d?{expense:good(d.expense,DEF.expense),income:good(d.income,DEF.income)}:copyDef();if(!edit&&!cats[kind].includes(cat))cat=cats[kind][0];chips();editor();render()},()=>{cats=copyDef();chips();editor()});
stop=onSnapshot(ref,{includeMetadataChanges:true},s=>{rows=s.docs.map(d=>({...d.data(),id:d.id}));render();$('main').hidden=false;say(s.metadata.hasPendingWrites?'Сохраняется…':s.metadata.fromCache?'Нет связи с сервером: изменения сохранятся позже':'Синхронизировано ✓')},()=>{say('Нет доступа к операциям. Проверьте правила Firestore.');$('main').hidden=true})});
$('form').onsubmit=async ev=>{ev.preventDefault();if(!ref)return;const value=$('amount').value.replace(/\s/g,'').replace(',','.');if(!/^\d{1,8}(\.\d{1,2})?$/.test(value)||Number(value)<=0){say('Введите сумму больше нуля, например 1500 или 349,90.');return}if(!$('date').value){say('Выберите дату.');return}
const target=ref,data={kind,cat,cents:Math.round(Number(value)*100),date:$('date').value,note:$('note').value.trim()};$('save').disabled=true;
try{if(edit)await updateDoc(doc(target,edit),data);else await addDoc(target,data);if(ref===target){month=data.date.slice(0,7);reset();render()}}catch{if(ref===target)say('Сохранить не удалось.')}finally{$('save').disabled=false}}}