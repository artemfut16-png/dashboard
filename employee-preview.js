/* Owner-account visual preview; access restrictions must be enforced separately. */
(() => {
 if(!window.employeePreviewMode)return;
 const assignee='Сотрудник (тест)';
 const assigned=()=>allTasks().filter(x=>!isLead(x.pid) && x.pid!==CRMG && String(x.t.assignee||'').trim().toLocaleLowerCase('ru')===assignee.toLocaleLowerCase('ru'));
 window.employeePreviewSources=srcs=>{const ids=new Set(assigned().map(x=>x.pid));return srcs.filter(x=>ids.has(x.pid));};
 window.renderEmployeePreview=()=>{
  if(!db||!dashLoaded.proj||!leadsLoaded)return;
  const items=assigned(),ids=[...new Set(items.map(x=>x.pid))];
  const srcs=window.employeePreviewSources(sources());
  if(unifiedFilter!=='all'&&!ids.includes(unifiedFilter))unifiedFilter='all';
  const groups=[{pid:'all',name:'Все'},...srcs];
  const icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="6" width="18" height="15" rx="2"/><path d="M8 6V3h8v3M3 12h18"/></svg>';
  const chips=groups.map(x=>`<button class="fchip" data-unified-filter="${esc(x.pid)}" aria-pressed="${unifiedFilter===x.pid}">${icon}${esc(x.name)}</button>`).join('');
  $('#v-alltasks').innerHTML=unifiedTaskBoard(items.filter(it=>unifiedFilter==='all'||it.pid===unifiedFilter),chips);
  const projectIds=ids.filter(pid=>projects.has(pid));
  const cards=projectIds.map(pid=>{const p=projects.get(pid);return `<div class="pi"><div class="pi-h"><b title="${esc(p.name||'Без названия')}">${esc(p.name||'Без названия')}</b></div>${projectMonthStatsHTML(p)}${projLinksHTML(p)}</div>`;}).join('');
  $('#v-projects').innerHTML=`<section class="ov-panel project-group"><div class="pinfo">${cards||'<div class="empty-state">Проекты появятся после назначения задач сотруднику</div>'}</div></section>`;
 };
 window.refreshEmployeePreview=()=>{if(db && dashLoaded.proj && leadsLoaded)window.renderEmployeePreview();};
 if(db && dashLoaded.proj && leadsLoaded){window.renderEmployeePreview();renderView();}
})();
