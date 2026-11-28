/* CRM uses existing lead records and preserves links to tasks and projects. */
(() => {
  let mode = 'board';
  const title = l => l.name || l.company || l.dealName || l.phone || 'Без имени';
  const table = (heads, body) => `<div class="crm-table-wrap"><table class="crm-table"><thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
  renderList = function() {
    const arr = filtered();
    document.getElementById('crmBoard').classList.toggle('active', mode === 'board');
    document.getElementById('crmList').classList.toggle('active', mode === 'list');
    document.getElementById('crmCount').textContent = `Найдено: ${arr.length}`;
    const html = mode === 'board' ? `<div class="board">${STATUSES.map(s=>{
      const items = arr.filter(l=>l.status===s.k);
      return `<div class="col" data-col="${s.k}"><header><span class="pill s-${s.k}">${esc(s.name)}</span><span class="num">${items.length}</span></header><div class="cards">${items.slice(0,200).map(l=>`<div class="lcard" draggable="true" data-id="${esc(l.id)}" tabindex="0"><div class="lc-top"><div class="lc-name">${esc(title(l))}</div>${taskChip(l)}</div>${l.company && l.company!==title(l) ? `<div class="lc-meta">${esc(l.company)}</div>` : ''}<div class="lc-meta">${esc(l.phone || '')}</div>${l.region ? `<div class="lc-meta">${esc(l.region)}</div>` : ''}${l.createdAt ? `<div class="lc-date">${createdLabel(l.createdAt)}</div>` : ''}</div>`).join('') || '<div class="empty">Пусто</div>'}${items.length>200?`<div class="empty">и ещё ${items.length-200}</div>`:''}</div></div>`;
    }).join('')}</div>` : table(['Лид','Телефон','Компания','Регион','Стадия','Последняя заметка'],arr.map(l=>`<tr data-crm-open="${esc(l.id)}" tabindex="0"><td><b>${esc(title(l))}</b></td><td>${esc(l.phone||'')}</td><td>${esc(l.company||'')}</td><td>${esc(l.region||'')}</td><td>${esc(S[l.status]?.name||'')}</td><td>${esc(lastNote(l))}</td></tr>`).join(''));
    document.getElementById('listBody').innerHTML = html;
  };
  const dialog = document.createElement('dialog');
  dialog.className = 'crm-dialog';
  dialog.innerHTML = `<form id="crmCreateForm"><div class="crm-dialog-head"><h2>Создать лид</h2><button type="button" class="x" data-crm-close aria-label="Закрыть">×</button></div><div class="fields"><label>Имя клиента<input name="name" required autocomplete="off"></label><label>Компания<input name="company" autocomplete="off"></label><label>Телефон<input name="phone" type="tel" autocomplete="off"></label><label>Регион<input name="region" autocomplete="off"></label><label>Источник лида<select name="leadSource"><option value="">Не указан</option><option value="auto">Автообзвон</option><option value="threads">Тредс</option><option value="referral">Рекомендации</option><option value="cold">Холодный звонок</option></select></label><label>Продукт<select name="product"><option value="">Не выбран</option><option>Модульные дома</option><option>Каркасные дома</option><option>Каменные дома</option></select></label><label>Есть отдел продаж<select name="salesDept"><option value="">Не указано</option><option value="yes">Да</option><option value="no">Нет</option></select></label><label>Работает с Авито<select name="avito"><option value="">Не указано</option><option value="yes">Да</option><option value="no">Нет</option></select></label><label class="full">Ресурс<input name="resource" type="url" placeholder="Ссылка на сайт или Авито"></label></div><div class="crm-dialog-actions"><button class="btn" type="button" data-crm-close>Отмена</button><button class="btn primary" type="submit">Создать лид</button></div></form>`;
  document.body.appendChild(dialog);
  document.addEventListener('click', e=>{
    if(e.target.closest('#crmBoard')){mode='board';renderList();return;}
    if(e.target.closest('#crmList')){mode='list';renderList();return;}
    if(e.target.closest('#crmCreate')){dialog.showModal();return;}
    if(e.target.closest('[data-crm-close]')){dialog.close();return;}
    const item=e.target.closest('[data-crm-open]'); if(item){openLead(item.dataset.crmOpen);return;}
    if(e.target.closest('#crmExport')){
      const data=filtered(), lines=[['Имя','Телефон','Компания','Регион','Стадия','Продукт','Источник','Последняя заметка'],...data.map(l=>[l.name||'',l.phone||'',l.company||'',l.region||'',S[l.status]?.name||'',l.product||'',l.leadSource||'',lastNote(l)])];
      const csv='\ufeff'+lines.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(';')).join('\r\n');
      const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})); const a=document.createElement('a');a.href=url;a.download='crm-лиды.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
  });
  document.addEventListener('keydown', e=>{const row=e.target.closest('[data-crm-open]');if(row && e.key==='Enter')openLead(row.dataset.crmOpen);});
  dialog.querySelector('form').addEventListener('submit', async e=>{
    e.preventDefault(); if(!db){toast('Дождитесь подключения к базе',true);return;}
    const form=e.currentTarget, data=new FormData(form), now=Date.now(), id='l'+crypto.randomUUID().replaceAll('-','');
    const fields=['name','company','phone','region','leadSource','product','salesDept','avito','resource'];
    const doc={id,status:'new',nextCall:null,tasks:[],history:[{at:now,kind:'created'}],createdAt:now,updatedAt:now};
    fields.forEach(field=>doc[field]=String(data.get(field)||'').trim());
    const btn=form.querySelector('[type=submit]');btn.disabled=true;
    try { await ref(id).set(doc); form.reset(); dialog.close(); toast('Лид создан'); } catch(err){toast(errText(err),true);} finally {btn.disabled=false;}
  });
  renderList();
})();
