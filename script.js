'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const templates=[
 ['Манікюр та брови',['Комплексний манікюр',90,700],['Корекція брів',45,400],['Зняття та покриття',60,550]],
 ['Масаж та косметологія',['Масаж спини',30,450],['Загальний масаж',60,800],['Догляд за обличчям',75,950]],
 ['Приватний репетитор',['Вступне заняття',30,200],['Індивідуальний урок',60,500],['Підготовка до НМТ',90,750]]
];
const key='booklite-local-v3',pad=n=>String(n).padStart(2,'0'),clock=m=>pad(Math.floor(m/60))+':'+pad(m%60);
const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
const kyiv=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const now=()=>kyiv.format(new Date()).replace(',',''),today=()=>now().slice(0,10);
const shift=(d,i)=>new Date(Date.parse(d+'T12:00Z')+86400000*i).toISOString().slice(0,10);
const weekday=d=>new Date(d+'T12:00Z').getUTCDay();
const dateText=d=>new Date(d+'T12:00Z').toLocaleDateString('uk-UA',{weekday:'short',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).replace(/ р\.$/,'');
const money=n=>n.toLocaleString('uk-UA')+' грн';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,10);
function initial(){
 let d=shift(today(),1);while([0,6].includes(weekday(d)))d=shift(d,1);
 let rows=[['Анна',570,2,'ok'],['Марія',690,1,'wait'],['Ірина',960,3,'paid']].map(([name,t,i,status],j)=>({
 id:uid(),name,t,day:d,phone:'+38000000000'+j,email:'',service:templates[0][i],status,tg:false,rev:0
 }));
 rows.push({...rows[0],id:uid(),day:shift(d,-7),status:'paid'});
 return {name:'Олена Коваленко',city:'Харків',job:0,start:540,end:1140,days:[1,2,3,4,5],pro:true,limit:30,rows,notes:{},selected:d,bonus:false};
}
let db,local=true;
try{db=JSON.parse(localStorage.getItem(key))}catch{local=false}
if(!db)db=initial();
const catalog=i=>db.custom?.[i]||templates[i];
function save(){
 try{localStorage.setItem(key,JSON.stringify(db))}catch{local=false}
 $('storage').textContent=local?'Дані зберігаються в цьому браузері.':'Дані доступні до закриття або оновлення сторінки.';
}
let day=db.selected,month=day.slice(0,7),view='client',draft=null,current=db.last||null,extra='';
const find=id=>db.rows.find(b=>b.id===id);
const live=b=>!['cancel','absent'].includes(b.status);
const editable=b=>b&&['wait','ok'].includes(b.status);
const count=(d,skip)=>db.rows.filter(b=>b.id!==skip&&b.status!=='cancel'&&b.day.slice(0,7)===d.slice(0,7)).length;
function free(d,t,s,skip){
 return d>=today()&&d+' '+clock(t)>now()&&db.days.includes(weekday(d))&&t>=db.start&&t+s[1]<=db.end&&
 !db.rows.some(b=>b.id!==skip&&b.day===d&&live(b)&&t<b.t+b.service[1]&&t+s[1]>b.t);
}
function slots(d,s,skip){
 let result=[];
 for(let t=db.start;t+s[1]<=db.end;t+=30)if(free(d,t,s,skip))result.push(t);
 return result;
}
function available(d,s,id){
 if(d<today())d=today();
 for(let i=0;i<62;i++,d=shift(d,1))if(slots(d,s,id).length&&(db.pro||count(d,id)<db.limit))return d;
 return today();
}
function info(msg='',bad=false){$('notice').className=bad?'error':'';$('notice').textContent=msg}
function restart(){
 if(!confirm('Скинути налаштування, записи та нотатки цього демо?'))return;
 db=initial();day=db.selected;month=day.slice(0,7);current=null;draft=null;save();location.hash='';go('client','Початкові дані відновлено.')
}
function go(next,msg=''){
 view=next;extra='';draft=null;
 if(next==='report')month=day.slice(0,7);
 draw(msg);window.scrollTo(0,0)
}
const tabs={calendar:'Календар',report:'Клієнти та виручка',setup:'Налаштування',plan:'Тарифи'};
function draw(msg=''){
 info(msg);
 const master=Object.hasOwn(tabs,view);
 for(const id of ['owner','client','help'])$(id).className=(master?id==='owner':id===(view==='help'?'help':'client'))?'active':'';
 $('heading').innerHTML=master?'<div class="row"><h1>Кабінет майстра</h1><span>'+esc(db.name)+' ('+(db.pro?'Pro':'Free')+')</span></div><nav id="tabs">'+Object.entries(tabs).map(([v,label])=>`<button class="${view===v?'active':''}" onclick="go('${v}')">${label}</button>`).join('')+'</nav>':view==='help'?'<h1>Поширені запитання</h1>':`<h1>${esc(db.name)}</h1><div class="muted">${templates[db.job][0]}, ${esc(db.city)}</div>`;
 $('panel').innerHTML='<section>'+({client:services,form:booking,done:confirmation,calendar,report,setup,plan,help})[view]()+'</section>'
}
function services(){
 let b=find(current);
 return '<small>Крок 1 з 3</small><h2>Оберіть послугу</h2>'+catalog(db.job).slice(1).map(([name,min,price],i)=>`<div class="item service"><div><b>${name}</b><small>${min} хв</small></div><span class="price">${money(price)}</span><button class="primary" onclick="choose(${i+1})">Записатися</button></div>`).join('')+(b&&live(b)?`<div class="actions"><button onclick="go('done')">Мій останній запис</button></div>`:'')
}
function choose(index,id=null,back='client'){
 let b=find(id);if(id&&!editable(b))return;
 let service=b?.service||catalog(db.job)[index];
 draft={service,id,back,day:available(b?.day||day,service,id),name:b?.name||'',phone:b?.phone||'',email:b?.email||'',t:null};
 view='form';draw()
}
function booking(){
 let a=draft,[name,min,price]=a.service;
 return `<small>${a.id?'Перенесення візиту':'Крок 2 з 3'}</small><h2>${name}, ${min} хв, ${money(price)}</h2>
 <form onsubmit="reserve(event)" autocomplete="off">
 <label>Дата візиту<input id="date" type="date" max="9999-10-31" required min="${today()}" value="${a.day}" onchange="changeDay(this.value)"></label>
 <div id="times">${timeList()}</div>
 <div class="cols"><label>Ім'я<input id="name" required maxlength="45" value="${esc(a.name)}" placeholder="Марія" oninput="draft.name=this.value"></label>
 <label>Телефон<input id="phone" type="tel" required maxlength="22" value="${esc(a.phone)}" placeholder="+380 00 000 00 00" oninput="draft.phone=this.value"></label></div>
 <label>E-mail (необов'язково)<input type="email" id="email" maxlength="100" value="${esc(a.email)}" placeholder="maria@example.com" oninput="draft.email=this.value"></label>
 <div class="row"><button type="button" onclick="go(draft.back)">Назад</button><button class="primary" id="book" disabled>${a.id?'Зберегти зміни':'Підтвердити запис'}</button></div></form>`
}
function timeList(){
 let a=draft,ts=slots(a.day,a.service,a.id);
 let full=!db.pro&&count(a.day,a.id)>=db.limit;
 return '<p>Вільний час за Києвом<br>'+dateText(a.day)+'</p>'+(full?'<p>Ліміт Free на цей місяць вичерпано.</p>':ts.length?'<div class="slots">'+ts.map(t=>`<button type="button" aria-pressed="${t===a.t}" class="${t===a.t?'chosen':''}" onclick="pick(${t})">${clock(t)}</button>`).join('')+'</div>':'<p>На цю дату немає вільного часу.</p>')+`<button type="button" class="link" onclick="changeDay(available(shift(draft.day,1),draft.service,draft.id))">Наступна доступна дата</button>`
}
function changeDay(v){if(!v||v<'1000-01-01'||v>'9999-10-31'){pick(null);return}draft.day=v;$('date').value=v;pick(null)}
function pick(t){draft.t=t;$('times').innerHTML=timeList();$('book').disabled=t===null;info()}
function reserve(event){
 event.preventDefault();
 let a=draft,b=find(a.id),phone=a.phone.replace(/[\s()-]/g,'');
 if(!a.name.trim())return info("Введіть ім'я.",true);
 if(!/^(?:\+?38)?0\d{9}$/.test(phone))return info('Вкажіть український номер з 10 цифр або з кодом +380.',true);
 if(a.day!==$('date').value)return info('Перевірте дату.',true);
 if(a.id&&!editable(b))return go('client','Цей запис уже закрито.');
 if(!db.pro&&count(a.day,a.id)>=db.limit)return info('Ліміт записів Free вичерпано.',true);
 if(a.t===null||!free(a.day,a.t,a.service,a.id)){pick(null);return info('Час недоступний. Оберіть інший.',true)}
 if(!b){b={id:uid(),tg:false,status:'wait',rev:0};db.rows.push(b)}
 Object.assign(b,{name:a.name.trim(),phone:'+38'+phone.slice(-10),email:a.email.trim(),service:a.service,t:a.t,day:a.day,rev:b.rev+1});
 db.selected=day=a.day;current=db.last=b.id;save();go(a.back==='calendar'?'calendar':'done',a.id?'Запис перенесено.':'')
}
function status(b){
 return `<b class="${b.status==='paid'?'ok':b.status==='wait'?'pending':live(b)?'':'danger'}">${({wait:'Очікує Telegram',ok:'Підтверджено',paid:'Сплачено',absent:'Неявка',cancel:'Скасовано'})[b.status]}</b>`
}
function summary(b){return `<p><b>${dateText(b.day)}, ${clock(b.t)} - ${clock(b.t+b.service[1])}</b><br>${b.service[0]}, ${money(b.service[2])}<br>${esc(b.name)}, ${esc(b.phone)}</p>`}
function controls(b,owner=false){
 if(!editable(b))return '';
 return `<div class="actions"><button onclick="choose(0,'${b.id}','${owner?'calendar':'done'}')">Перенести</button><button class="danger" onclick="mark('${b.id}','cancel')">Скасувати</button>${owner?`<button onclick="mark('${b.id}','absent')">Неявка</button><button class="primary" onclick="mark('${b.id}','paid')">Позначити оплату</button>`:''}</div>`
}
function mark(id,state){
 let b=find(id);if(!editable(b))return;
 if(state==='cancel'&&!confirm('Скасувати візит і звільнити час?'))return;
 if(state==='absent'&&!confirm('Позначити неявку клієнта?'))return;
 b.status=state;save();
 if(state==='cancel'&&view!=='calendar')return go('client','Запис скасовано. Час звільнено.');
 draw(({paid:'Оплату враховано.',cancel:'Запис скасовано.',absent:'Неявку збережено.',ok:'Візит підтверджено.'})[state])
}
function confirmation(){
 let b=find(current);if(!b)return services();
 return '<small>Крок 3 з 3</small><h2>'+(editable(b)?'Запис підтверджено':status(b))+'</h2>'+summary(b)+(editable(b)?`
 <p>Час заброньовано. Щоб отримувати нагадування, запустіть бота.</p>
 ${b.tg?'<p class="ok">Нагадування Telegram увімкнено (демо).</p>':extra==='bot'?'<p><b>BookLite у Telegram (демо)</b></p><button class="primary" onclick="botStart()">Start</button>':'<button class="primary" onclick="extra=\'bot\';draw()">Підключити нагадування в Telegram</button>'}
 ${b.tg?'<div class="actions"><button onclick="remind(24)">За 24 години</button><button onclick="remind(2)">За 2 години</button></div><div id="reminder"></div>':''}
 <div class="actions"><button onclick="ics()">Додати в календар (.ics)</button>${b.email?'<button onclick="mailCopy()">Копія на e-mail</button>':''}</div>
 <div id="letter"></div>${controls(b)}`:'')+`<div class="actions"><button onclick="go('client')">Ще один запис</button><button onclick="day=find(current).day;go('calendar')">Календар майстра</button></div>`
}
function botStart(){find(current).tg=true;save();draw();remind(24)}
function remind(h){let b=find(current);$('reminder').innerHTML=`<hr><p>Приклад повідомлення бота за ${h} год до візиту</p>${summary(b)}${b.status==='ok'?'<b>Візит підтверджено клієнтом</b>':`<button onclick="mark('${b.id}','ok')">Підтвердити візит</button>`}`}
function mailCopy(){let b=find(current);$('letter').innerHTML='<hr><p>Попередній перегляд листа для '+esc(b.email)+'</p>'+summary(b)+'<small>Лист не надсилається.</small>'}
function ics(){
 const b=find(current),utc=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
 function stamp(m){
  let base=Date.parse(b.day+'T'+clock(m)+':00Z'),v=base;
  for(let i=0;i<2;i++)v+=base-Date.parse(kyiv.format(new Date(v)).replace(',','').replace(' ','T')+':00Z');
  return utc(v)
 }
 let lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//BookLite//UA//UK','BEGIN:VEVENT','UID:'+b.id+'@booklite.local','SEQUENCE:'+b.rev,'DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','DTSTART:'+stamp(b.t),'DTEND:'+stamp(b.t+b.service[1]),'SUMMARY:BookLite - '+b.service[0]];
 for(let h of [24,2])lines.push('BEGIN:VALARM','TRIGGER:-PT'+h+'H','ACTION:DISPLAY','DESCRIPTION:BookLite','END:VALARM');
 lines.push('END:VEVENT','END:VCALENDAR','');
 let link=document.createElement('a');link.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar;charset=utf-8'}));link.download='BookLite-'+b.day+'.ics';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}
function calendar(){
 let rows=db.rows.filter(b=>b.day===day&&b.status!=='cancel').sort((a,b)=>a.t-b.t);
 let sum=rows.reduce((n,b)=>n+(b.status==='paid'?b.service[2]:0),0);
 return `<div class="row"><h2>Календар</h2><input class="date" aria-label="День календаря" type="date" value="${day}" onchange="if(this.value&&this.value.length===10){day=this.value;draw()}"></div>
 <div class="actions"><button onclick="day=shift(day,-1);draw()">Попередній день</button><button onclick="day=today();draw()">Сьогодні</button><button onclick="day=shift(day,1);draw()">Наступний день</button></div>
 <p class="actions">${dateText(day)}. Записів за день: ${rows.length}</p>
 ${db.pro?'<p>Виручка за день: <b>'+money(sum)+'</b></p>':''}
 ${rows.map(b=>`<div class="item"><div class="row"><b>${clock(b.t)} - ${clock(b.t+b.service[1])} &nbsp; ${esc(b.name)}</b>${status(b)}</div>${b.service[0]}, ${money(b.service[2])}<small>${b.phone} ${esc(b.email)} ${b.tg?'(Telegram підключено)':''}</small>${controls(b,true)}</div>`).join('')||'<p>Записів немає.</p>'}
 <div class="actions"><button class="primary" onclick="go('client')">Новий запис</button><button onclick="go('report')">Підсумок за місяць</button></div>`
}
function report(){
 if(!db.pro)return '<h2>Клієнти та виручка</h2><p>Історія, нотатки та звіт про виручку доступні у Pro.</p><button onclick="go(\'plan\')">Переглянути тарифи</button>';
 let rows=db.rows.filter(b=>b.day.startsWith(month)),paid=rows.filter(b=>b.status==='paid');
 let phones=[...new Set(db.rows.map(b=>b.phone))];
 return `<div class="row"><h2>Звіт за місяць</h2><input class="date" aria-label="Місяць" type="month" value="${month}" onchange="if(this.value){month=this.value;draw()}"></div>
 <h2>Виручка: ${money(paid.reduce((n,b)=>n+b.service[2],0))}</h2>
 <p>Сплачених візитів: ${paid.length}. Неявок: ${rows.filter(b=>b.status==='absent').length}. Скасувань: ${rows.filter(b=>b.status==='cancel').length}.</p>
 <h3>Клієнти за весь час</h3>`+phones.map((phone,i)=>{
 let list=db.rows.filter(b=>b.phone===phone).sort((a,b)=>b.day.localeCompare(a.day)||b.t-a.t);
 return `<details><summary>${esc(list[0].name)} (${phone})</summary>${list.map(b=>`<p>${dateText(b.day)}, ${clock(b.t)}. ${b.service[0]} - ${status(b)}</p>`).join('')}
 <label>Нотатка про клієнта<textarea id="note${i}" maxlength="300">${esc(db.notes[phone])}</textarea></label>
 <button onclick="db.notes['${phone}']=$('note${i}').value;save();this.textContent='Збережено'">Зберегти нотатку</button></details>`
 }).join('')
}
function setup(){
 return `<h2>Налаштування сторінки майстра</h2><form onsubmit="configure(event)">
 <div class="cols"><label>Ім'я майстра<input id="masterName" required maxlength="45" value="${esc(db.name)}"></label><label>Місто<input id="city" required maxlength="35" value="${esc(db.city)}"></label></div>
 <label>Шаблон професії<select id="job" onchange="preview()">${templates.map(([name],i)=>`<option value="${i}" ${db.job===i?'selected':''}>${name}</option>`).join('')}</select></label>
 <div id="examples">${examples(db.job)}</div>
 <div class="cols"><label>Початок роботи<input type="time" required id="start" value="${clock(db.start)}"></label><label>Кінець роботи<input type="time" required id="end" value="${clock(db.end)}"></label></div>
 <div class="actions">${['Пн','Вт','Ср','Чт','Пт','Сб','Нд'].map((v,i)=>`<label><input name="week" type="checkbox" value="${(i+1)%7}" ${db.days.includes((i+1)%7)?'checked':''}>${v}</label>`).join('')}</div>
 <small>Попередні записи збережуть початкові умови.</small>
 <div class="actions"><button class="primary">Зберегти й отримати посилання</button></div></form>${sharing('book','Сторінка запису')}`
}
function examples(i){
 return catalog(i).slice(1).map(([v,m,p],j)=>`<div class="item"><b>${v}</b><div class="cols"><label>Тривалість, хв<input id="length${j}" type="number" min="15" max="480" step="5" required value="${m}"></label><label>Ціна, грн<input id="cost${j}" type="number" min="1" max="99999" required value="${p}"></label></div></div>`).join('')
}
function preview(){$('examples').innerHTML=examples($('job').value)}
function configure(e){
 e.preventDefault();
 let name=$('masterName').value.trim(),city=$('city').value.trim(),days=[...document.querySelectorAll('[name=week]:checked')].map(c=>+c.value),start=minutes($('start').value),end=minutes($('end').value),job=+$('job').value;
 let updated=[templates[job][0],...templates[job].slice(1).map(([v],j)=>[v,+$('length'+j).value,+$('cost'+j).value])];
 if(!name||!city||!days.length||end-start<Math.max(...updated.slice(1).map(s=>s[1])))return info('Укажіть ім’я, місто, робочі дні та достатньо часу для найдовшої послуги.',true);
 db.custom??={};db.custom[job]=updated;
 Object.assign(db,{name,city,job,days,start,end});day=db.selected=available(today(),updated[1]);save();draw('Графік та послуги збережено. Посилання готове.');$('bookLink').focus()
}
function sharing(id,title){
 return `<label>${title}<input readonly id="${id}Link" value="${esc(location.href.split('#')[0])}#${id}" onclick="this.select()"></label><small>Локальне посилання працює у цьому браузері на цьому пристрої.</small><div class="actions"><button onclick="copyLink('${id}',this)">Копіювати</button><button onclick="openLink('${id}')">Відкрити</button></div>`
}
async function copyLink(id,btn){
 let el=$(id+'Link');el.select();
 try{await navigator.clipboard.writeText(el.value);btn.textContent='Скопійовано'}catch{btn.textContent=document.execCommand('copy')?'Скопійовано':'Натисніть Ctrl+C'}
}
function openLink(id){
 if(location.hash==='#'+id)route();else location.hash=id
}
function plan(){
 return `<h2>Тарифи</h2><p>Поточний тариф: <b>${db.pro?'Pro':'Free'}</b>. Записів за ${day.slice(0,7)}: ${count(day)}.</p>
 <div class="item"><h3>Free - 0 грн на місяць</h3><p>Онлайн-запис, календар, Telegram, файл .ics та копія на e-mail.</p>
 <label>Місячний ліміт для тесту<select id="limit" onchange="db.limit=+this.value;save();draw('Ліміт оновлено.')"><option value="30">30 записів</option><option value="20" ${db.limit===20?'selected':''}>20 записів (тест)</option></select></label>
 <button ${!db.pro?'disabled':''} onclick="tariff(false)">Обрати Free</button></div>
 <div class="item"><h3>Pro - 199 грн на місяць</h3><p>Без обмеження кількості записів. Історія клієнтів, нотатки та облік виручки.</p>
 <button class="primary" ${db.pro?'disabled':''} onclick="tariff(true)">Підключити Pro (демо)</button></div>
 <div class="item"><h3>Запросити колегу</h3><p>${db.bonus?'Бонус за перше запрошення зараховано. Додатковий місяць Pro (демо).':'За першу реєстрацію колеги отримаєте місяць Pro.'}</p>${sharing('invite','Реферальне посилання')}</div>`
}
function tariff(pro){db.pro=pro;save();draw(pro?'Pro активовано без списання коштів.':'Free активовано. Усі наявні записи збережено.')}
function route(){
 if(location.hash==='#invite'){
 go('plan');$('panel').innerHTML='<section><h2>Запрошення до BookLite</h2><p>У демо можна перевірити, як майстер отримує бонус за реєстрацію колеги.</p>'+(db.bonus?'<p>Бонус уже зараховано.</p>':'<button class="primary" onclick="bonus()">Імітувати реєстрацію колеги</button>')+'</section>'
 }else go('client')
}
function bonus(){if(db.bonus)return;db.bonus=true;db.pro=true;save();go('plan','Додано місяць Pro (демо).')}
function help(){
 return [
 ['Як записатися?', 'Виберіть послугу й доступну годину. Вкажіть вигадане ім’я і тестовий номер, наприклад 0000000000. Реєстрація не потрібна.'],
 ['Як змінити час?', 'На сторінці підтвердження натисніть «Перенести». Початковий час звільниться лише після збереження нового. Для скасування натисніть «Скасувати».'],
 ['Чому немає вільних годин?', 'Майстер може не працювати в цей день. Також перевірте тривалість послуги й ліміт Free. Натисніть «Наступна доступна дата».'],
 ['Як працюють нагадування?', 'Натисніть «Підключити нагадування в Telegram», потім Start. У демо можна переглянути приклади за 24 і 2 години. Файл .ics завантажується на пристрій. Після перенесення оновіть подію в особистому календарі.'],
 ['Як запустити сторінку майстра?', 'У налаштуваннях виберіть шаблон професії та графік. Збережіть зміни й відкрийте локальне посилання.'],
 ['Як перевірити виручку?', 'У календарі позначте оплату, а потім відкрийте «Клієнти та виручка». Звіт Pro враховує лише сплачені візити за вибраний місяць.'],
 ['Що зберігається?', 'Обидва режими використовують спільні локальні дані. Немає реєстрації, справжніх платежів і синхронізації між пристроями. Щоб прибрати введені дані, натисніть «Скинути демодані».']
 ].map(([q,a])=>'<details><summary>'+q+'</summary><p>'+a+'</p></details>').join('')
}
window.addEventListener('hashchange',route);
window.addEventListener('storage',e=>{if(e.key===key&&e.newValue){db=JSON.parse(e.newValue);if(view==='form'){pick(null);info('Календар оновлено. Оберіть час ще раз.')}else draw('Дані оновлено.')}});
save();route();
$('client').onclick=()=>go('client');
$('owner').onclick=()=>go('calendar');
$('help').onclick=()=>go('help');
$('resetDemo').onclick=()=>restart();
