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
  if(finance)root.append(finance);
 }
 renderOverview=function(){original();upgrade()};
 upgrade();
})();
