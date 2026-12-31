(() => {
 function acquisition(){
  const raw=months()[financeMonth]||{};
  const channels=[['auto','Автообзвон'],['ref','Рекомендации']].map(([key,label])=>{
   const data={...raw[key]}; if(key==="ref" && !Object.hasOwn(data,"leads"))data.leads=data.in;
   for(const [id,field] of Object.entries({budgetFunnel:'budget',leads:'leads',trials:'td',deals:'sales'})){
    const v=data[field];
    data[field]=v==null||v===''||!Number.isFinite(Number(v))?null:Number(v);
   }
   return {label,...data,...financeCalculated({auto:data})};
  });
  const fmt=(n,type)=>n==null?'—':type==='money'?rub(n):type==='rate'?financePercent.format(n*100)+'%':nf.format(n);
  const rows=[['budget','Бюджет','money'],['leads','Лиды','count'],['leadCost','Цена лида','money'],['td','Тест-драйвы','count'],['leadTrialRate','Лид → тест-драйв','rate'],['trialCost','Цена тест-драйва','money'],['sales','Сделки','count'],['trialDealRate','Тест-драйв → сделка','rate'],['cac','Цена сделки','money'],['leadDealRate','Лид → сделка','rate']];
  const options=MON_FULL.map((m,i)=>`<option value="${i}" ${financeMonth===i?'selected':''}>${esc(m)} ${YEAR}</option>`).join('');
  const head=`<header><h2>Источники клиентов</h2><button data-go="funnel">Воронка ↗</button><select data-finance-month aria-label="Месяц отчета">${options}</select></header>`;
  const hasData=channels.some(c=>rows.some(([key])=>c[key]!=null));
  if(!hasData)return `<section class="pane sources-panel">${head}<div class="sources-empty">За этот месяц нет данных по автообзвону и рекомендациям</div></section>`;
  const total=channels.every(c=>c.leads!=null)?channels[0].leads+channels[1].leads:null;
  const mix=total>0?`<div class="source-mix"><span style="width:${100*channels[0].leads/total}%"></span></div>`:'';
  const columns=channels.map(c=>`<th scope="col">${c.label}${total>0?`<small>${fmt(c.leads/total,'rate')} лидов</small>`:''}</th>`).join('');
  const body=rows.map(([key,title,type])=>`<tr class="${type==='count'?'source-main':''}"><th scope="row">${title}</th>${channels.map(c=>`<td>${fmt(c[key],type)}</td>`).join('')}</tr>`).join('');
  return `<section class="pane sources-panel">${head}${mix}<table><thead><tr><th scope="col">${total!=null?'Лидов всего · '+nf.format(total):'Показатель'}</th>${columns}</tr></thead><tbody>${body}</tbody></table></section>`;
 }
 let metric="rev";
renderOverview=function(){
 const el=document.getElementById('v-dash');
 if(!db||!dashLoaded.fin||!dashLoaded.proj||!leadsLoaded){el.innerHTML='<div class="empty-state">Загружаем обзор…</div>';return;}
 const now=new Date(), month=now.getMonth(), today=todayISO();
 const allItems=[...allTasks(),...crmBoardTasks()];
 const planned=allItems.filter(x=>x.t.due ? (x.t.due===today || (x.t.due<today && !x.t.done)) : x.t.bucket==='today').length;
 const completed=allItems.filter(x=>x.t.done && x.t.doneAt && dateISO(new Date(x.t.doneAt))===today).length;
 const projectsList=projList(), active=projectsList.filter(p=>p.status!=='gone' && p.status!=='trial').length;
 const normalize=v=>String(v||'').trim().toLocaleLowerCase().replace(/ё/g,'е');
 const trials=projectsList.filter(p=>p.status==='trial').length + all().filter(l=>l.status==='td' && !projectsList.some(p=>p.status==='trial' && (p.leadId===l.id || (p.name && normalize(p.name)===normalize(l.company||l.name))))).length;
 const due=openPaymentItems().filter(x=>x.amount-x.received>0 || (x.legacy && !x.amount)).map(x=>({name:x.project.name,payDate:x.date,check:x.amount?Math.max(0,x.amount-x.received):null}));
 const goal=now.getFullYear()===YEAR ? salesGoals[month] : null;
 const fact=now.getFullYear()===YEAR ? salesActual(month).reduce((sum,row)=>sum+row.amount,0) : 0;
 const progress=goal>0 ? Math.min(100,Math.max(0,fact/goal*100)) : 0;
 const date=now.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});
 const results=effMonths().map(calc);
 const labels={rev:'Выручка',exp:'Расходы',net:'Прибыль'};
 const series=results.map(r=>r.has?r[metric]:null);
 const yearTotal=series.some(v=>v!=null)?rub(series.reduce((a,b)=>a+(b||0),0)):'—';
 const min=Math.min(0,...series),max=Math.max(1,...series),pos=v=>100*(v-min)/(max-min);
 const tasks=allItems.filter(({t})=>!t.done&&t.due).sort((a,b)=>(a.t.due+(a.t.time||'23:59')).localeCompare(b.t.due+(b.t.time||'23:59')));
 const late=tasks.filter(({t})=>t.due<today).length;
 const cards=[['Запланировано',planned,'tasks',late?late+' просрочено':'На сегодня'],['Завершено',completed,'tasks','Сегодня'],['Проекты',active,'projects','В работе'],['Тест-драйвы',trials,'projects','В работе']];
 const period=results[financeMonth];
 const tiles=cards.map(([name,count,tab,note],i)=>`<button data-go="${tab}"><span>${name}</span><b>${count}</b><small class="${!i&&late?'urgent':''}">${note}</small></button>`).join('');
 el.innerHTML=`<div class="studio">
 <header><h1>Обзор агентства</h1><span>${esc(date)}</span></header>
 <div class="st-tiles">${tiles}</div>
 <div class="st-grid">
 <section class="pane st-fin">
 <header><h2>Финансы · ${YEAR}</h2><div class="cb-tabs">${Object.entries(labels).map(([id,name])=>`<button data-series="${id}" aria-pressed="${id===metric}">${name}</button>`).join('')}</div></header>
 <div class="st-big">${yearTotal}</div><small>${labels[metric]} за год</small>
 <div class="st-chart">${series.map((v,i)=>`<button data-month="${i}" aria-label="${MON_FULL[i]} — ${v==null?'нет данных':rub(v)}" aria-pressed="${i===financeMonth}"><i style="height:${Math.abs(pos(v)-pos(0))}%;bottom:${Math.min(pos(v),pos(0))}%"></i><span>${MON[i]}</span><b>${v==null?'Нет данных':rub(v)}</b></button>`).join('')}</div>
 <h3>${MON_FULL[financeMonth]} · ${YEAR}</h3>
 <div class="st-month">${Object.entries(labels).map(([k,name])=>`<div>${name}<strong>${period?.has?rub(period[k]):'—'}</strong></div>`).join('')}</div>
 </section>
 ${acquisition()}
 </div>
 <div class="st-work">
 <section class="pane st-goal"><header><h2>План продаж</h2><button data-go="salesplan">${MON_FULL[month]} ↗</button></header>
 <div class="st-ring" style="--pct:${progress}%"><b>${goal>0?Math.round(fact/goal*100)+'%':'—'}</b></div>
 <div class="st-row">Факт <b>${rub(fact)}</b></div><div class="st-row">Цель <b>${goal==null?'Не задана':rub(goal)}</b></div></section>
 <section class="pane"><header><h2>Ближайшие задачи</h2><button data-go="tasks">Все ↗</button></header>
 ${tasks.slice(0,5).map(({t,pid,name})=>`<button class="st-row" data-tv-open="${esc(t.id)}" data-pid="${esc(pid)}"><span>${esc(t.text)}<small>${esc(name||'')}</small></span><em class="${t.due<today?'urgent':''}">${esc(dayTitle(t.due))}</em></button>`).join('')||'<p>Нет задач со сроком</p>'}</section>
 <section class="pane"><header><h2>Ожидаемые оплаты</h2><button data-go="payments">Все ↗</button></header>
 ${due.sort((a,b)=>a.payDate.localeCompare(b.payDate)).slice(0,5).map(p=>`<div class="st-row"><span>${esc(p.name||'Проект')}<small class="${p.payDate<today?'urgent':''}">${esc(dayTitle(p.payDate))}</small></span><b>${p.check==null?'—':rub(p.check)}</b></div>`).join('')||'<p>Нет запланированных оплат</p>'}</section>
 </div></div>`;

 el.querySelector('.studio').onclick=e=>{
  const btn=e.target.closest('button');
  if(!btn)return;
  const {series,month,go}=btn.dataset;
  if(go){
   document.querySelector('.side [data-sect="'+(go==='payments'?'salesplan':go)+'"]').click();
   if(go==='payments')document.querySelector('#sales-payment-plan')?.scrollIntoView();
  }else if(series||month!=null){
   if(series)metric=series;else financeMonth=Number(month);
   renderDash();
   el.querySelector(series?'[data-series][aria-pressed=true]':'[data-month][aria-pressed=true]')?.focus({preventScroll:true});
  }
 };
};
document.addEventListener('click',e=>{
 const menu=document.querySelector('.st-menu');
 if(menu&&!menu.contains(e.target))menu.open=false;
});
if(view==='dash')renderOverview();
})();


document.addEventListener('click',e=>{
 const button=e.target.closest('[data-quick]');
 if(!button)return;
 taskDateFilter=button.dataset.quick;
 taskStatusFilter='open';
 taskSearch='';
 taskViewMode='list';
 renderProjectsView();
});
document.addEventListener('input',e=>{
 if(!e.target.matches('[data-project-search]'))return;
 const term=e.target.value.trim().toLowerCase();
 let hits=0;
 document.querySelectorAll('#v-projects .pi').forEach(card=>{
  card.hidden=!card.querySelector('.pi-h').textContent.toLowerCase().includes(term);
  if(!card.hidden)hits++;
 });
 document.querySelector('[data-no-match]').hidden=!!hits;
});

(()=>{
 const sources=[['auto','Автообзвон'],['ref','Рекомендации']];
 const fields=[['budget','Бюджет, ₽','budgetFunnel'],['leads','Лиды','leads'],['td','Тест-драйвы','trials'],['sales','Сделки','deals'],['cycleDays','Средний цикл сделки, дней','cycle'],['rev','Выручка, ₽']];
 const root=document.getElementById('v-funnel');
 let dirty=false,saving=false,period=-1;
 const drafts=new Map();
 function stash(){
  if(!dirty)return;
  drafts.set(period,[...root.querySelectorAll('input')].map(i=>[i.name,i.value,i.defaultValue]));
 }
 let scope='both';
 function analytics(){
  const columns=sources.filter(([k])=>scope==='both'||scope===k);
  function aggregate(rows,keys){
   const data=rows.flatMap(m=>keys.map(([k])=>{
    const d=m?.[k]||{};
    return {...d,leads:k==='ref'&&!Object.hasOwn(d,'leads')?d.in:d.leads};
   }));
   const totals={};
   for(const k of ['leads','td','sales','budget','rev']){
    const nums=data.map(d=>d[k]).filter(n=>n!=null&&n!==''&&Number.isFinite(+n));
    totals[k]=nums.length?nums.reduce((s,n)=>s+Number(n),0):null;
   }
   return {...totals,...financeCalculated({auto:totals})};
  }
  const all=months(),one=[all[period]],year=aggregate(all,columns),current=aggregate(one,columns);
  const number=v=>v==null?'—':nf.format(v),rate=v=>v==null?'—':financePercent.format(v*100)+'%';
  const label=MON_FULL[period];
  const cards=[['Бюджет','budget',rub],['Выручка','rev',rub],['Стоимость сделки','cac',rub],['Лид → сделка','leadDealRate',rate]];
  const diagram=(title,d)=>`<section class="pane fx-diagram"><header><h2>${title}</h2><small>Цена за этап</small></header>
   ${[['Лиды','leads','leadCost'],['Тест-драйвы','td','trialCost','leadTrialRate'],['Сделки','sales','cac','trialDealRate']].map(([name,key,cost,conv],i)=>`
   ${i?`<div class="fx-conv">↓ ${rate(d[conv])}</div>`:''}
   <div class="fx-stage"><span>${name}</span><b>${number(d[key])}</b><span>${rub(d[cost])}</span></div>`).join('')}
   <footer>Сквозная конверсия <b>${rate(d.leadDealRate)}</b></footer></section>`;
  return `<div class="fx-top"><div class="cb-tabs">${[['both','Все источники'],...sources].map(([k,n])=>`<button type="button" data-source="${k}" aria-pressed="${scope===k}">${n}</button>`).join('')}</div><small>По сохраненным данным · прочерк означает отсутствие данных</small></div>
  <div class="fx-cards">${cards.map(([n,k,fmt])=>`<div class="pane"><span>${n} · ${label}</span><strong>${fmt(current[k])}</strong><small>За ${YEAR} год · ${fmt(year[k])}</small></div>`).join('')}</div>
  <div class="sf-pair">${diagram(label+' '+YEAR,current)}${diagram('Всего за '+YEAR+' год',year)}</div>
  <section class="pane"><h2>Сравнение источников</h2><div class="fx-scroll"><table><thead><tr>${['Источник','Период','Бюджет','Лиды','Цена лида','Тест-драйвы','Сделки','CAC','Конверсия','Выручка'].map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>${sources.map(src=>[[label,one],['Весь год',all]].map(([p,rows])=>{
    const d=aggregate(rows,[src]);
    return '<tr>'+[src[1],p,rub(d.budget),number(d.leads),rub(d.leadCost),number(d.td),number(d.sales),rub(d.cac),rate(d.leadDealRate),rub(d.rev)].map(v=>'<td>'+v+'</td>').join('')+'</tr>';
   }).join('')).join('')}</tbody></table></div></section>`;
 }
 root.addEventListener('click',e=>{
  const button=e.target.closest('[data-source]');
  if(button){scope=button.dataset.source;root.querySelector('.fx-report').innerHTML=analytics()}
  if(e.target.closest('[data-enter]')){
   const editor=root.querySelector('details');editor.open=true;editor.scrollIntoView({behavior:'smooth'});
  }
 });

 window.renderFunnel=function(force=false){
  if(!db||!dashLoaded.fin){root.textContent='Загружаем воронку…';return}
  if(!force&&(dirty||saving)&&period===financeMonth)return;
  stash();
  period=financeMonth;
  const raw=months()[period]||{};
  const prior=new Map((drafts.get(period)||[]).map(([name,value,original])=>[name,{value,original}]));
  const params=new Map();
  const panels=sources.map(([key,title])=>{
   const channel=raw[key]||{};
   const inputs=fields.map(([id,label,legacy])=>{
    const field=key==='ref'&&id==='leads'&&!Object.hasOwn(channel,'leads')&&Object.hasOwn(channel,'in')?'in':id;
    const name=key+'-'+id,before=channel[field]??null;
    const stored=legacy?localStorage.getItem(previewKey(key,legacy,period)):null;
    let local=null;
    try{if(stored!=null)local=JSON.parse(stored)}catch{}
    const pending=prior.get(name);
    const value=pending&&pending.value!==pending.original?pending.value:before;
    params.set(name,{key,field,before,local,legacy});
    return `<label>${label}<input type="number" min="0" step="${['leads','td','sales'].includes(id)?1:0.01}" name="${name}" placeholder="—" value="${esc(String(value??''))}"></label>`;
   }).join('');
   return `<section class="pane"><h2>${title}</h2><div class="sf-inputs">${inputs}</div><div class="sf-rates" data-rates="${key}"></div></section>`;
  }).join('');
  const available=[...params.values()].some(p=>p.local!=null&&p.before==null);
  root.innerHTML=`<form class="studio sf-form"><header><h1>Воронка продаж</h1><div class="fx-top"><button type="button" class="btn primary" data-enter>Внести данные</button><select aria-label="Месяц воронки">${MON_FULL.map((m,i)=>`<option value="${i}" ${period===i?'selected':''}>${esc(m)} ${YEAR}</option>`).join('')}</select></div></header>
<div class="fx-report">${analytics()}</div><details class="pane fx-editor" ${prior.size?"open":""}><summary>Данные за ${MON_FULL[period]} · ${YEAR}</summary><div class="sf-bar"><span>Введите итоги за месяц по каждому источнику</span>${available?'<button type="button" class="btn" data-import>Подставить местные данные в пустые поля</button>':''}</div>
   <div class="sf-pair">${panels}</div>
   <div class="sf-bar"><output aria-live="polite"></output><button type="button" class="btn" data-reset>Сбросить правки</button><button type="submit" class="btn primary">Сохранить</button></div></details></form>`;
  const form=root.querySelector('form'),status=form.querySelector('output');
  const inputs=[...form.querySelectorAll('input')];
  for(const i of inputs){
   const initial=i.value;
   i.defaultValue=params.get(i.name).before??'';
   i.value=initial;
  }
  function preview(){
   dirty=inputs.some(i=>i.value!==i.defaultValue||i.validity.badInput);
   if(!dirty)drafts.delete(period);
   form.querySelector('[type=submit]').disabled=!dirty;
   status.textContent=dirty?'Изменения не сохранены':'Сводка на обзоре показывает сохраненные данные';
   for(const [key] of sources){
    const auto=Object.fromEntries(fields.map(([id])=>{const input=form.elements.namedItem(key+'-'+id);return [id,input.value===''?null:input.valueAsNumber]}));
    const metrics=financeCalculated({auto});
    form.querySelector('[data-rates="'+key+'"]').innerHTML=['leadCost','trialCost','cac','leadTrialRate','trialDealRate','leadDealRate'].map(id=>{
     const row=financeRows.find(r=>r.id===id);
     return `<div class="st-row"><span>${esc(row.label)}</span><b>${financeDisplay(row,metrics[id])||'—'}</b></div>`;
    }).join('');
   }
  }
  preview();
  form.oninput=preview;
  form.querySelector('select').onchange=e=>{financeMonth=Number(e.target.value);renderFunnel(true)};
  form.querySelector('[data-reset]').onclick=()=>{drafts.delete(period);dirty=false;renderFunnel(true)};
  const importer=form.querySelector('[data-import]');
  if(importer)importer.onclick=()=>{
   for(const input of inputs){
    const p=params.get(input.name);
    if(p.before==null&&input.value===''&&p.local!=null)input.value=p.local;
   }
   preview();
  };
  form.onsubmit=async e=>{
   e.preventDefault();
   if(saving||!dirty)return;
   const changes=inputs.filter(i=>i.value!==i.defaultValue).map(i=>({...params.get(i.name),value:i.value===''?null:i.valueAsNumber}));
   const current=period;
   saving=true;
   form.querySelectorAll('button,select,input').forEach(i=>i.disabled=true);
   status.textContent='Сохраняем…';
   try{
    await db.doc('dash/y'+YEAR).saveSources(current,changes);
    drafts.delete(current);
    if(period===current)dirty=false;
    if(view==='dash')renderDash();
    toast('Воронка сохранена');
   }catch(error){
    status.textContent=error.message==='conflict'?'Данные изменились в базе, сбросьте правки и проверьте значения':'Не удалось сохранить данные, попробуйте еще раз';
   }finally{
    saving=false;
    form.querySelectorAll('button,select,input').forEach(i=>i.disabled=false);
    if(!dirty&&view==='funnel')renderFunnel(true);
   }
  };
 };
 if(view==='funnel')renderFunnel();
})();
