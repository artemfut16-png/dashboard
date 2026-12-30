(() => {
 let reportMode='summary';
 function funnel(section){
  const table=section.querySelector('.channel-table');
  if(!table)return;
  const scroll=table.closest('.scroll');
  const rows=[...table.tBodies[0].rows].filter(r=>!r.classList.contains('funnel-group'));
  const config=months()[0]||{};
  const defs=getFinanceRows(months()).filter(r=>!config.reportHidden?.includes(r.id));
  if(rows.length!==defs.length)return;
  const byId=new Map(defs.map((d,i)=>[d.id,rows[i]]));
  const summary=document.createElement('div');
  summary.className='cf-summary';
  const tabs=document.createElement('div');
  tabs.className='cb-tabs cf-tabs';
  tabs.innerHTML='<button data-mode="summary">Обзор</button><button data-mode="table">Все показатели</button>';
  function show(mode){
   reportMode=mode;
   scroll.hidden=mode!=='table';
   summary.hidden=mode==='table';
   for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
  }
  tabs.onclick=e=>{if(e.target.dataset.mode)show(e.target.dataset.mode)};
  section.querySelector('.card-h h2').after(tabs);
  scroll.before(summary);
  const cell=(id,col)=>byId.get(id)?.cells[col];
  const value=(id,col)=>esc(cell(id,col)?.textContent.trim()||'—');
  const num=(id,col)=>{const raw=cell(id,col)?.dataset.value;return raw?Number(raw):null};
  function field(id,col){
   const td=cell(id,col);
   if(!td)return '';
   if(!td.matches('.finance-edit'))return '<b>'+value(id,col)+'</b>';
   const name=byId.get(id).cells[0].textContent;
   return `<button class="cf-edit" data-field="${id}" data-col="${col}" aria-label="${esc(name)} · ${esc(table.tHead.rows[0].cells[col].textContent)}" title="Изменить значение">${value(id,col)==='—'?'+':value(id,col)}</button>`;
  }
  const channels=[1,2].map(col=>{
   const leads=num('leads',col);
   const stages=[['leads','Лиды','leadCost'],['trials','Тест-драйвы','trialCost','leadTrialRate'],['deals','Сделки','cac','trialDealRate']];
   const lines=stages.filter(([id])=>byId.has(id)).map(([id,title,cost,rate])=>{
    const n=num(id,col);
    const width=leads>0&&n!=null?Math.max(0,Math.min(100,n/leads*100)):0;
    return `<div class="cf-step"><div>${title}${rate&&byId.has(rate)?`<small title="Конверсия с предыдущего этапа">↳ ${value(rate,col)}</small>`:''}</div>${field(id,col)}<span>${value(cost,col)}</span><i style="--share:${width}%"></i></div>`;
   }).join('');
   return `<article><header><h3>${esc(table.tHead.rows[0].cells[col].textContent)}</h3>${byId.has('budgetFunnel')?`<div>Бюджет ${field('budgetFunnel',col)}</div>`:''}</header>
    <div class="cf-step cf-key"><span>Этап и конверсия</span><span>Кол-во</span><span>Цена за 1</span></div>${lines}
    ${byId.has('leadDealRate')?`<footer>Лид → сделка <strong>${value('leadDealRate',col)}</strong></footer>`:''}</article>`;
  }).join('');
  const totals=['totalRevenue','totalExpenses','netProfit'].filter(id=>byId.has(id)).map(id=>`<div><span>${esc(byId.get(id).cells[0].textContent)}</span><strong>${value(id,1)}</strong></div>`).join('');
  summary.innerHTML=`<div class="cf-pair">${channels}</div><div class="cf-sums">${totals}</div><div class="cf-note">Нажмите на число или «+» для ввода · Изменения сохраняются в этом браузере</div>`;
  summary.onclick=e=>{
   const b=e.target.closest('.cf-edit');
   if(!b)return;
   const td=cell(b.dataset.field,Number(b.dataset.col));
   const host=document.createElement('div');
   host.className='finance-edit cf-inline';
   Object.assign(host.dataset,td.dataset);
   b.replaceWith(host);
   editFinanceCell(host);
  };
  show(reportMode);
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
 ${monthlyFinanceHTML()}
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
 const report=el.querySelector('.monthly-finance');
 funnel(report);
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
