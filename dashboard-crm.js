/* CRM views use the existing lead records, so tasks, history and projects remain linked. */
(() => {
  let mode = 'board', section = 'deals';
  const money = value => value == null || value === '' ? 'Без оценки' : new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 2}).format(Number(value)) + ' ₽';
  const title = l => l.dealName || l.company || l.name || l.phone || 'Без названия';
  const originalDrawer = renderDrawer;
  renderDrawer = function(...args) {
    originalDrawer(...args);
    const l = leads.get(openId); if (!l) return;
    for (const [id, field] of [['fDealName','dealName'], ['fAmount','amount'], ['fOwner','owner'], ['fNextStep','nextStep'], ['fControlDate','controlDate']]) {
      const el = document.getElementById(id);
      if (document.activeElement !== el) el.value = l[field] ?? '';
    }
  };
  document.addEventListener('change', e => {
    const fields = {fDealName:'dealName', fAmount:'amount', fOwner:'owner', fNextStep:'nextStep', fControlDate:'controlDate'};
    const field = fields[e.target.id]; if (!field || !openId) return;
    let value = e.target.value.trim();
    if (field === 'amount') { if (value && (!Number.isFinite(Number(value)) || Number(value) < 0)) { toast('Проверьте сумму', true); return; } value = value === '' ? null : Number(value); }
    const id = openId; write(id, () => ref(id).update({[field]: value, updatedAt: Date.now()}));
  });
  const row = l => `<tr data-crm-open="${esc(l.id)}" tabindex="0"><td><b>${esc(title(l))}</b></td><td>${esc(money(l.amount))}</td><td>${esc(l.company || '')}</td><td>${esc(S[l.status]?.name || '')}</td><td>${esc(l.owner || '')}</td><td>${esc(l.nextStep || '')}</td></tr>`;
  const table = (heads, body) => `<div class="crm-table-wrap"><table class="crm-table"><thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
  renderList = function() {
    const arr = filtered();
    document.querySelectorAll('[data-crm-tab]').forEach(b=>b.classList.toggle('active', b.dataset.crmTab === section));
    document.getElementById('crmBoard').classList.toggle('active', mode === 'board');
    document.getElementById('crmList').classList.toggle('active', mode === 'list');
    document.getElementById('crmBoard').hidden = document.getElementById('crmList').hidden = section !== 'deals';
    document.getElementById('crmCount').textContent = `Найдено: ${arr.length}`;
    let html = '';
    if (section === 'deals' && mode === 'board') {
      html = `<div class="board">${STATUSES.map(s=>{
        const items = arr.filter(l=>l.status===s.k), sum = items.reduce((n,l)=>n+(Number(l.amount)||0),0);
        return `<div class="col" data-col="${s.k}"><header><span class="pill s-${s.k}">${esc(s.name)}</span><span class="num">${items.length}</span></header><div class="crm-col-sum">${sum ? esc(money(sum)) : ''}</div><div class="cards">${items.slice(0,200).map(l=>`<div class="lcard" draggable="true" data-id="${esc(l.id)}" tabindex="0"><div class="lc-top"><div class="lc-name">${esc(title(l))}</div>${taskChip(l)}</div>${l.company && l.company!==title(l) ? `<div class="lc-meta">${esc(l.company)}</div>` : ''}<div class="crm-card-amount">${esc(money(l.amount))}</div><div class="lc-meta">${esc([l.phone,l.owner].filter(Boolean).join(' · '))}</div>${l.nextStep ? `<div class="lc-meta">${esc(l.nextStep)}</div>` : ''}${l.createdAt ? `<div class="lc-date">${createdLabel(l.createdAt)}</div>` : ''}</div>`).join('') || '<div class="empty">Пусто</div>'}${items.length>200?`<div class="empty">и ещё ${items.length-200}</div>`:''}</div></div>`;
      }).join('')}</div>`;
    } else if (section === 'deals') {
      html = table(['Сделка','Сумма','Компания','Этап','Ответственный','Следующий шаг'],arr.map(row).join(''));
    } else {
      const data = arr.filter(l=>section === 'companies' ? l.company : (l.name || l.phone));
      html = section === 'companies' ? table(['Компания','Контакт','Телефон','Сделка'], data.map(l=>`<tr data-crm-open="${esc(l.id)}" tabindex="0"><td><b>${esc(l.company)}</b></td><td>${esc(l.name || '')}</td><td>${esc(l.phone || '')}</td><td>${esc(title(l))}</td></tr>`).join('')) : table(['Контакт','Телефон','Компания','Сделка'],data.map(l=>`<tr data-crm-open="${esc(l.id)}" tabindex="0"><td><b>${esc(l.name || 'Без имени')}</b></td><td>${esc(l.phone || '')}</td><td>${esc(l.company || '')}</td><td>${esc(title(l))}</td></tr>`).join(''));
      document.getElementById('crmCount').textContent = `Найдено: ${data.length}`;
    }
    document.getElementById('listBody').innerHTML = html || '<div class="empty-state">Записей пока нет</div>';
  };
  const dialog = document.createElement('dialog');
  dialog.className = 'crm-dialog';
  dialog.innerHTML = `<form id="crmCreateForm"><div class="crm-dialog-head"><h2>Создать сделку</h2><button type="button" class="x" data-crm-close aria-label="Закрыть">×</button></div><div class="fields"><label class="full">Название сделки<input name="dealName" required autocomplete="off"></label><label>Этап<select name="status">${STATUSES.map(s=>`<option value="${s.k}">${esc(s.name)}</option>`).join('')}</select></label><label>Сумма, ₽<input name="amount" type="number" min="0" step="0.01" placeholder="Без оценки"></label><label>Компания<input name="company" autocomplete="off"></label><label>Контакт<input name="name" autocomplete="off"></label><label>Телефон<input name="phone" type="tel" autocomplete="off"></label><label>Ответственный<input name="owner" autocomplete="off"></label><label class="full">Следующий шаг<input name="nextStep" autocomplete="off"></label><label>Дата контроля<input name="controlDate" type="date"></label></div><div class="crm-dialog-actions"><button class="btn" type="button" data-crm-close>Отмена</button><button class="btn primary" type="submit">Создать сделку</button></div></form>`;
  document.body.appendChild(dialog);
  document.addEventListener('click', e=>{
    const tab=e.target.closest('[data-crm-tab]'); if(tab){section=tab.dataset.crmTab;renderList();return;}
    if(e.target.closest('#crmBoard')){mode='board';renderList();return;}
    if(e.target.closest('#crmList')){mode='list';renderList();return;}
    if(e.target.closest('#crmCreate')){dialog.showModal();return;}
    if(e.target.closest('[data-crm-close]')){dialog.close();return;}
    const item=e.target.closest('[data-crm-open]'); if(item){openLead(item.dataset.crmOpen);return;}
    if(e.target.closest('#crmExport')){
      const data=filtered(), lines=[['Сделка','Сумма','Компания','Контакт','Телефон','Этап','Ответственный','Следующий шаг','Дата контроля'],...data.map(l=>[title(l),l.amount??'',l.company||'',l.name||'',l.phone||'',S[l.status]?.name||'',l.owner||'',l.nextStep||'',l.controlDate||''])];
      const csv='\ufeff'+lines.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(';')).join('\r\n');
      const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})); const a=document.createElement('a');a.href=url;a.download='crm-сделки.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
  });
  document.addEventListener('keydown', e=>{const row=e.target.closest('[data-crm-open]');if(row && e.key==='Enter')openLead(row.dataset.crmOpen);});
  dialog.querySelector('form').addEventListener('submit', async e=>{
    e.preventDefault(); if(!db){toast('Дождитесь подключения к базе',true);return;}
    const form=e.currentTarget, data=new FormData(form), now=Date.now(), id='l'+crypto.randomUUID().replaceAll('-','');
    const phone=String(data.get('phone')||'').trim();
    const doc={id,dealName:String(data.get('dealName')).trim(),status:String(data.get('status')),amount:data.get('amount')===''?null:Number(data.get('amount')),company:String(data.get('company')).trim(),name:String(data.get('name')).trim(),phone,owner:String(data.get('owner')).trim(),nextStep:String(data.get('nextStep')).trim(),controlDate:String(data.get('controlDate')),nextCall:null,tasks:[],history:[{at:now,kind:'created'}],createdAt:now,updatedAt:now};
    const btn=form.querySelector('[type=submit]');btn.disabled=true;
    try { await ref(id).set(doc); form.reset(); dialog.close(); toast('Сделка создана'); } catch(err){toast(errText(err),true);} finally {btn.disabled=false;}
  });
  renderList();
})();
