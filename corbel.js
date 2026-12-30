(() => {
 const original = renderOverview;
 let metric = 'rev';
 const labels = {rev:'Выручка',exp:'Расходы',net:'Прибыль'};
 function plot(box, data) {
  const values = data.map(m=>m.has ? m[metric] : null);
  const low=Math.min(0,...values), high=Math.max(1,...values);
  const pos=v=>100*(v-low)/(high-low);
  const sum=values.reduce((a,b)=>a+(b||0),0);
  box.innerHTML=`<div class="cb-head"><h2>Финансы · ${YEAR}</h2><div class="cb-tabs">${Object.entries(labels).map(([k,v])=>`<button aria-pressed="${metric===k}" data-series="${k}">${v}</button>`).join('')}</div></div>
  <div class="cb-total">${values.some(v=>v!==null)?rub(sum):'Нет данных'}</div>
  <div class="cb-chart">${values.map((v,i)=>`<button data-period="${i}" aria-pressed="${i===financeMonth}" aria-label="${MON_FULL[i]} — ${v===null?'нет данных':rub(v)}"><i style="bottom:${Math.min(pos(v),pos(0))}%;height:${Math.abs(pos(v)-pos(0))}%"></i><span>${MON[i]}</span><b>${v===null?'Нет данных':rub(v)}</b></button>`).join('')}</div>`;
  box.onclick=e=>{
   const btn=e.target.closest('button');
   if(!btn)return;
   if(btn.dataset.series){metric=btn.dataset.series;plot(box,data);box.querySelector('[aria-pressed=true]').focus({preventScroll:true});}
   else {financeMonth=Number(btn.dataset.period);renderDash();document.querySelector('#v-dash .monthly-finance')?.scrollIntoView({behavior:'smooth'});}
  };
 }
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

 function upgrade(){
  const root=document.querySelector('#v-dash .home-overview');
  if(!root || root.querySelector('.cb-grid'))return;
  const activity=root.querySelector('.home-activity'), side=root.querySelector('.home-side');
  if(!activity||!side)return;
  const [plan,payments]=side.children;
  const finance=root.querySelector('.monthly-finance');
  const grid=document.createElement('div');
  grid.className='cb-grid';
  const heading=root.querySelector('header');
  heading.querySelector('h1').textContent='Обзор агентства';
  const tiles=document.createElement('div');
  tiles.className='cb-tiles';
  [...activity.children].forEach((item,i)=>{
   const tab=['tasks','tasks','projects','projects'][i];
   const button=document.createElement('button');
   const icon=document.querySelector('.side [data-sect="'+tab+'"] svg').cloneNode(true);
   button.append(icon,item.querySelector('span'),item.querySelector('strong'));
   button.onclick=()=>document.querySelector('.side [data-sect="'+tab+'"]').click();
   tiles.append(button);
  });
  const chart=document.createElement('section');
  chart.className='home-card cb-analytics';
  plot(chart,effMonths().map(calc));
  const pct=Number(plan.querySelector('[role=progressbar]').getAttribute('aria-valuenow'));
  plan.classList.add('cb-plan');
  const gauge=document.createElement('div');
  gauge.className='cb-gauge';
  gauge.style.setProperty('--angle',pct*1.8+'deg');
  gauge.textContent=salesGoals[new Date().getMonth()]>0 && new Date().getFullYear()===YEAR?pct+'%':'—';
  plan.querySelector('.home-card-head').after(gauge);
  const queue=document.createElement('section');
  queue.className='home-card cb-queue';
  const today=todayISO();
  const tasks=[...allTasks(),...crmBoardTasks()].map(x=>x.t).filter(t=>!t.done && t.due).sort((a,b)=>a.due.localeCompare(b.due));
  queue.innerHTML=`<div class="home-card-head"><h2>Ближайшие задачи</h2><button class="home-link">Все задачи ↗</button></div>`+
   (tasks.slice(0,5).map(t=>`<div class="home-row"><span>${esc(t.title||t.text||t.name||'Задача')}</span><small class="${t.due<today?'cb-late':''}">${esc(dayTitle(t.due))}</small></div>`).join('')||'<p class="home-empty">Нет задач со сроком</p>');
  queue.querySelector('button').onclick=()=>document.querySelector('.side [data-sect=tasks]').click();
  grid.append(chart,plan,queue,payments);
  root.replaceChildren(heading,tiles,grid);
  if(finance){root.append(finance);funnel(finance);}
 }
 renderOverview=function(){original();upgrade()};
 upgrade();
})();
