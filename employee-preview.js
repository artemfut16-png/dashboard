/* Owner-only visual preview. This is not a security boundary or an employee login. */
(() => {
 if(new URLSearchParams(location.search).get('employee-preview')!=='1') return;
 const assignee='Сотрудник (тест)';
 const host=document.createElement('div'); host.id='employee-preview'; host.hidden=true;
 const style=document.createElement('style'); style.textContent=`
 #employee-preview{position:fixed;inset:0;z-index:90;overflow:auto;background:#e9eee7;color:#24322c;font-family:Onest,Arial,sans-serif;font-size:15px}
 #employee-preview[hidden]{display:none}#employee-preview *{box-sizing:border-box}
 .ep-wrap{max-width:1180px;margin:auto;padding:30px 26px 60px}.ep-top{display:flex;align-items:flex-start;justify-content:space-between;gap:20px;flex-wrap:wrap}.ep-top h1{font-size:30px;line-height:1.2;margin:0 0 8px;letter-spacing:-.03em}.ep-top p{margin:0;color:#627369}.ep-exit{color:#40584a;font-weight:600}.ep-note{margin:24px 0;background:#f8f6e8;border:1px solid #e6dfbb;border-radius:14px;padding:15px 18px;line-height:1.5;color:#5a563d}.ep-nav{display:flex;gap:8px;margin:20px 0}.ep-nav button{border:0;border-radius:12px;background:#fff;color:#40584a;font:inherit;font-weight:600;padding:11px 20px;cursor:pointer}.ep-nav button[aria-current=true]{background:#293e32;color:#fff}.ep-card{background:#fff;border:1px solid #dfe7dd;border-radius:16px;padding:24px;box-shadow:0 3px 15px #08141612}.ep-card h2{font-size:20px;margin:0 0 20px}.ep-row{display:flex;gap:14px;align-items:flex-start;padding:15px 0;border-top:1px solid #e6ece4}.ep-row input{width:17px;height:17px;accent-color:#628e69;flex:none;margin-top:3px}.ep-row strong,.ep-project strong{display:block;color:#27382e}.ep-row small,.ep-project small{display:block;color:#728078;font-size:14px;margin-top:5px}.ep-empty{color:#728078;line-height:1.5}.ep-projects{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px}.ep-project{padding:18px;border:1px solid #e0e9df;border-radius:12px;background:#f9fbf8}@media(max-width:600px){.ep-wrap{padding:22px 16px}.ep-card{padding:18px}.ep-top h1{font-size:25px}}
 `;
 document.head.append(style); document.body.append(host); let page='tasks';
 function items(){return allTasks().filter(x => !isLead(x.pid) && x.pid!==CRMG && String(x.t.assignee||'').trim().toLocaleLowerCase('ru')===assignee.toLocaleLowerCase('ru'));}
 function render(){
  if(!db || !dashLoaded.proj || !leadsLoaded){host.hidden=true;return;}
  host.hidden=false;
  const list=items(), projectIds=[...new Set(list.filter(x=>projects.has(x.pid)).map(x=>x.pid))];
  const taskRows=list.slice().sort((a,b)=>(a.t.due||'9999').localeCompare(b.t.due||'9999')).map(x=>`<label class="ep-row"><input type="checkbox" data-ep-task="${esc(x.t.id)}" data-ep-pid="${esc(x.pid)}" ${x.t.done?'checked':''}><span><strong>${esc(x.t.text||'Задача')}</strong><small>${esc(x.name||'')} ${x.t.due?' · '+esc(dayTitle(x.t.due)):''}${x.t.done?' · Выполнена':''}</small></span></label>`).join('');
  const projectRows=projectIds.map(pid=>{const p=projects.get(pid);return `<div class="ep-project"><strong>${esc(p.name||'Без названия')}</strong><small>Назначено задач: ${list.filter(x=>x.pid===pid).length}</small></div>`;}).join('');
  host.innerHTML=`<div class="ep-wrap"><header class="ep-top"><div><h1>Рабочее пространство</h1><p>${esc(assignee)}</p></div><a class="ep-exit" href="${esc(location.pathname)}">Вернуться в дашборд</a></header><div class="ep-note"><b>Тестовый просмотр в вашем аккаунте.</b> Отдельный вход и ограничение доступа в Supabase пока не настроены. Чтобы увидеть задачу здесь, укажите в ней исполнителя «${esc(assignee)}».</div><nav class="ep-nav" aria-label="Разделы сотрудника"><button type="button" data-ep-page="tasks" aria-current="${page==='tasks'}">Задачи</button><button type="button" data-ep-page="projects" aria-current="${page==='projects'}">Проекты</button></nav><section class="ep-card">${page==='tasks'?`<h2>Мои задачи · ${list.length}</h2>${taskRows||'<p class="ep-empty">Назначенных задач пока нет</p>'}`:`<h2>Мои проекты · ${projectIds.length}</h2><div class="ep-projects">${projectRows||'<p class="ep-empty">Проекты появятся после назначения задач</p>'}</div>`}</section></div>`;
 }
 host.addEventListener('click',e=>{const button=e.target.closest('[data-ep-page]');if(button){page=button.dataset.epPage;render();}});
 host.addEventListener('change',e=>{const input=e.target.closest('[data-ep-task]');if(!input)return;patchTask(input.dataset.epPid,input.dataset.epTask,{done:input.checked,doneAt:input.checked?Date.now():null});render();});
 window.refreshEmployeePreview=render;render();
})();
