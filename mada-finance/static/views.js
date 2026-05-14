/* ===== MADA FINANCE — Vues / Sections ===== */
(function (global) {
  'use strict';

  const Views = {};

  // ============ DASHBOARD ============
  Views.dashboard = function () {
    const data = DB.currentData();
    const tx = data.transactions;
    const income = tx.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
    const expense = tx.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
    const balance = income - expense;
    const invoicesPaid = data.invoices.filter(i => i.status === 'paid').length;
    const invoicesPending = data.invoices.filter(i => i.status !== 'paid').length;

    const monthIncome = tx.filter(t => t.type === 'income' && Utils.inRange(t.date, 'month')).reduce((s, t) => s + Number(t.amount || 0), 0);
    const monthExpense = tx.filter(t => t.type === 'expense' && Utils.inRange(t.date, 'month')).reduce((s, t) => s + Number(t.amount || 0), 0);

    const recentTx = tx.slice().sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6);
    const user = DB.currentUser();

    return `
      <div class="welcome-banner">
        <h2><i class="fa-solid fa-hand-sparkles"></i> ${t('welcome')} MADA FINANCE</h2>
        <p>${t('welcome_msg')} Bonjour ${Utils.escape(user.name)}.</p>
        <div class="quick-stats">
          <div class="qs"><div class="l">${t('balance')}</div><div class="v">${Utils.formatCurrency(balance)}</div></div>
          <div class="qs"><div class="l">${t('this_month')} ${t('revenue')}</div><div class="v">${Utils.formatCurrency(monthIncome)}</div></div>
          <div class="qs"><div class="l">${t('this_month')} ${t('expenses')}</div><div class="v">${Utils.formatCurrency(monthExpense)}</div></div>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="top"><div class="icon-box ic-transactions"><i class="fa-solid fa-arrow-trend-up"></i></div></div>
          <div class="label">${t('revenue')} ${t('total')}</div>
          <div class="value">${Utils.formatCurrency(income)}</div>
          <div class="meta up"><i class="fa-solid fa-circle-arrow-up"></i> ${tx.filter(t => t.type === 'income').length} transactions</div>
        </div>
        <div class="stat-card">
          <div class="top"><div class="icon-box ic-alertes"><i class="fa-solid fa-arrow-trend-down"></i></div></div>
          <div class="label">${t('expenses')} ${t('total')}</div>
          <div class="value">${Utils.formatCurrency(expense)}</div>
          <div class="meta down"><i class="fa-solid fa-circle-arrow-down"></i> ${tx.filter(t => t.type === 'expense').length} transactions</div>
        </div>
        <div class="stat-card">
          <div class="top"><div class="icon-box ic-budget"><i class="fa-solid fa-wallet"></i></div></div>
          <div class="label">${t('balance')} net</div>
          <div class="value" style="color:${balance >= 0 ? 'var(--success)' : 'var(--danger)'}">${Utils.formatCurrency(balance)}</div>
          <div class="meta"><i class="fa-solid fa-coins"></i> Solde global</div>
        </div>
        <div class="stat-card">
          <div class="top"><div class="icon-box ic-factures"><i class="fa-solid fa-file-invoice-dollar"></i></div></div>
          <div class="label">${t('invoices')}</div>
          <div class="value">${data.invoices.length}</div>
          <div class="meta"><span class="tag tag-success">${invoicesPaid} payées</span> <span class="tag tag-warning">${invoicesPending} en attente</span></div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header"><h3><i class="fa-solid fa-chart-line" style="color:var(--primary);margin-right:6px"></i>Évolution financière</h3></div>
          <div class="card-body"><div class="chart-box"><canvas id="dash-chart-line"></canvas></div></div>
        </div>
        <div class="card">
          <div class="card-header"><h3><i class="fa-solid fa-chart-pie" style="color:var(--accent-orange);margin-right:6px"></i>Répartition des dépenses</h3></div>
          <div class="card-body"><div class="chart-box"><canvas id="dash-chart-pie"></canvas></div></div>
        </div>
      </div>

      <div class="card" style="margin-top:18px;">
        <div class="card-header">
          <div><h3><i class="fa-solid fa-clock-rotate-left" style="color:var(--primary);margin-right:6px"></i>Transactions récentes</h3><div class="sub">${recentTx.length} dernières opérations</div></div>
          <button class="btn btn-ghost btn-sm" data-go="transactions">Voir tout <i class="fa-solid fa-arrow-right"></i></button>
        </div>
        <div class="table-wrap">
          ${recentTx.length === 0
            ? `<div class="empty"><div class="ic-circle"><i class="fa-solid fa-inbox"></i></div><h4>${t('no_data')}</h4><p>${t('no_data_msg')}</p></div>`
            : `<table class="dt">
              <thead><tr><th>${t('date')}</th><th>${t('description')}</th><th>${t('category')}</th><th>${t('type')}</th><th style="text-align:right">${t('amount')}</th></tr></thead>
              <tbody>${recentTx.map(tr => `
                <tr>
                  <td>${Utils.formatDate(tr.date)}</td>
                  <td>${Utils.escape(tr.description)}</td>
                  <td>${Utils.escape(tr.category)}</td>
                  <td><span class="tag tag-${tr.type === 'income' ? 'success' : 'danger'}"><i class="fa-solid fa-${tr.type === 'income' ? 'arrow-up' : 'arrow-down'}"></i>${tr.type === 'income' ? 'Recette' : 'Dépense'}</span></td>
                  <td style="text-align:right;font-weight:700;color:${tr.type === 'income' ? 'var(--success)' : 'var(--danger)'}">${tr.type === 'income' ? '+' : '-'}${Utils.formatCurrency(tr.amount)}</td>
                </tr>`).join('')}
              </tbody></table>`}
        </div>
      </div>
    `;
  };

  Views.dashboardAfter = function () {
    const data = DB.currentData();
    const tx = data.transactions;

    const labels = []; const incomeArr = []; const expArr = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const m = d.getMonth(); const y = d.getFullYear();
      labels.push(d.toLocaleString('fr-FR', { month: 'short' }));
      incomeArr.push(tx.filter(t => t.type === 'income' && new Date(t.date).getMonth() === m && new Date(t.date).getFullYear() === y).reduce((s, t) => s + Number(t.amount || 0), 0));
      expArr.push(tx.filter(t => t.type === 'expense' && new Date(t.date).getMonth() === m && new Date(t.date).getFullYear() === y).reduce((s, t) => s + Number(t.amount || 0), 0));
    }

    const cl = document.getElementById('dash-chart-line');
    if (cl && window.Chart) {
      new Chart(cl, {
        type: 'line',
        data: { labels, datasets: [
          { label: 'Recettes', data: incomeArr, borderColor: '#16a34a', backgroundColor: 'rgba(22,163,74,.12)', tension: .35, fill: true, borderWidth: 2.5 },
          { label: 'Dépenses', data: expArr, borderColor: '#dc2626', backgroundColor: 'rgba(220,38,38,.12)', tension: .35, fill: true, borderWidth: 2.5 }
        ] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'top' } }, scales: { y: { beginAtZero: true } } }
      });
    }

    const cp = document.getElementById('dash-chart-pie');
    if (cp && window.Chart) {
      const byCat = {};
      tx.filter(t => t.type === 'expense').forEach(t => { byCat[t.category] = (byCat[t.category] || 0) + Number(t.amount || 0); });
      const labels2 = Object.keys(byCat);
      const values2 = Object.values(byCat);
      if (labels2.length === 0) {
        const ctx = cp.getContext('2d');
        ctx.font = '14px Inter';
        ctx.fillStyle = '#94a3b8';
        ctx.textAlign = 'center';
        ctx.fillText('Aucune donnée à afficher', cp.width / 2, cp.height / 2);
        return;
      }
      new Chart(cp, {
        type: 'doughnut',
        data: { labels: labels2, datasets: [{ data: values2, backgroundColor: ['#1e40af', '#dc2626', '#ea580c', '#16a34a', '#9333ea', '#0ea5e9', '#f59e0b', '#db2777', '#64748b'] }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right' } } }
      });
    }
  };

  // ============ TRANSACTIONS ============
  Views.transactions = function (state) {
    const data = DB.currentData();
    state = state || App.viewState.transactions || (App.viewState.transactions = { search: '', type: 'all', range: 'all' });

    let list = data.transactions.slice().sort((a, b) => new Date(b.date) - new Date(a.date));
    if (state.search) {
      const q = state.search.toLowerCase();
      list = list.filter(t => (t.description || '').toLowerCase().includes(q) || (t.category || '').toLowerCase().includes(q));
    }
    if (state.type !== 'all') list = list.filter(t => t.type === state.type);
    if (state.range !== 'all') list = list.filter(t => Utils.inRange(t.date, state.range));

    return `
      <div class="section-head">
        <div>
          <h2><span class="sh-ic ic-transactions"><i class="fa-solid fa-arrow-right-arrow-left"></i></span> ${t('transactions')}</h2>
          <div class="sub">Gérez vos recettes et dépenses en toute simplicité</div>
        </div>
        <button class="btn btn-primary" data-action="tx-add"><i class="fa-solid fa-plus"></i> ${t('new')}</button>
      </div>

      ${exportTrio('transactions')}

      <div class="toolbar">
        <div class="input-search"><i class="fa-solid fa-magnifying-glass"></i><input type="text" placeholder="${t('search')}" id="tx-search" value="${Utils.escape(state.search)}"></div>
        <select id="tx-type" class="btn btn-ghost btn-sm">
          <option value="all" ${state.type === 'all' ? 'selected' : ''}>Tous types</option>
          <option value="income" ${state.type === 'income' ? 'selected' : ''}>Recettes</option>
          <option value="expense" ${state.type === 'expense' ? 'selected' : ''}>Dépenses</option>
        </select>
        <select id="tx-range" class="btn btn-ghost btn-sm">
          <option value="all" ${state.range === 'all' ? 'selected' : ''}>Toute période</option>
          <option value="week" ${state.range === 'week' ? 'selected' : ''}>7 derniers jours</option>
          <option value="month" ${state.range === 'month' ? 'selected' : ''}>Ce mois</option>
          <option value="lastMonth" ${state.range === 'lastMonth' ? 'selected' : ''}>Mois dernier</option>
          <option value="year" ${state.range === 'year' ? 'selected' : ''}>Cette année</option>
        </select>
      </div>

      <div class="card">
        <div class="table-wrap">
          ${list.length === 0
            ? `<div class="empty"><div class="ic-circle"><i class="fa-solid fa-inbox"></i></div><h4>${t('no_data')}</h4><p>${t('no_data_msg')}</p></div>`
            : `<table class="dt">
              <thead><tr><th>${t('date')}</th><th>${t('description')}</th><th>${t('category')}</th><th>${t('type')}</th><th style="text-align:right">${t('amount')}</th><th style="text-align:right">${t('actions')}</th></tr></thead>
              <tbody>${list.map(tr => `
                <tr>
                  <td>${Utils.formatDate(tr.date)}</td>
                  <td><strong>${Utils.escape(tr.description)}</strong>${tr.notes ? `<div class="text-sm text-muted">${Utils.escape(tr.notes)}</div>` : ''}</td>
                  <td>${Utils.escape(tr.category)}</td>
                  <td><span class="tag tag-${tr.type === 'income' ? 'success' : 'danger'}"><i class="fa-solid fa-${tr.type === 'income' ? 'arrow-up' : 'arrow-down'}"></i>${tr.type === 'income' ? 'Recette' : 'Dépense'}</span></td>
                  <td style="text-align:right;font-weight:700;color:${tr.type === 'income' ? 'var(--success)' : 'var(--danger)'}">${tr.type === 'income' ? '+' : '-'}${Utils.formatCurrency(tr.amount)}</td>
                  <td><div class="actions" style="justify-content:flex-end"><button class="btn-icon edit" data-action="tx-edit" data-id="${tr.id}" title="Modifier"><i class="fa-solid fa-pen"></i></button><button class="btn-icon delete" data-action="tx-delete" data-id="${tr.id}" title="Supprimer"><i class="fa-solid fa-trash"></i></button></div></td>
                </tr>`).join('')}
              </tbody></table>`}
        </div>
      </div>
    `;
  };

  Views.transactionsAfter = function () {
    const el = document.getElementById('tx-search'); if (el) el.addEventListener('input', e => { App.viewState.transactions.search = e.target.value; App.rerender(); });
    const ty = document.getElementById('tx-type'); if (ty) ty.addEventListener('change', e => { App.viewState.transactions.type = e.target.value; App.rerender(); });
    const rg = document.getElementById('tx-range'); if (rg) rg.addEventListener('change', e => { App.viewState.transactions.range = e.target.value; App.rerender(); });
  };

  // ============ BUDGET ============
  Views.budget = function () {
    const data = DB.currentData();
    const budgets = data.budgets;
    const tx = data.transactions;
    const palettes = DB.BUDGET_PALETTES;

    const rows = budgets.map(b => {
      const spent = tx.filter(t => t.type === 'expense' && t.category === b.category && Utils.inRange(t.date, b.period || 'month')).reduce((s, t) => s + Number(t.amount || 0), 0);
      const pct = b.limit > 0 ? Math.min(100, (spent / b.limit) * 100) : 0;
      const cls = pct >= 90 ? 'danger' : pct >= 70 ? 'warning' : '';
      const palette = palettes[b.palette] || palettes.madagascar;
      return { ...b, spent, pct, cls, palette };
    });

    return `
      <div class="section-head">
        <div>
          <h2><span class="sh-ic ic-budget"><i class="fa-solid fa-wallet"></i></span> ${t('budget')}</h2>
          <div class="sub">Définissez et suivez vos limites par catégorie · Personnalisez les couleurs</div>
        </div>
        <button class="btn btn-primary" data-action="bg-add"><i class="fa-solid fa-plus"></i> ${t('new')}</button>
      </div>

      ${exportTrio('budget')}

      <div class="grid-3">
        ${rows.length === 0
          ? `<div class="card" style="grid-column:1/-1"><div class="empty"><div class="ic-circle"><i class="fa-solid fa-wallet"></i></div><h4>${t('no_data')}</h4><p>Créez votre premier budget pour suivre vos dépenses par catégorie.</p></div></div>`
          : rows.map(b => {
            const p = b.palette.colors;
            const style = `--p1:${p[0]};--p2:${p[1]};--p3:${p[2]};--p4:${p[3]};`;
            return `
            <div class="budget-card-colored" style="${style}">
              <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:12px;gap:8px">
                <div style="display:flex;gap:12px;align-items:center;flex:1;min-width:0">
                  <div class="b-icon"><i class="fa-solid fa-wallet"></i></div>
                  <div style="min-width:0">
                    <div style="font-size:13px;color:var(--text-soft);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${Utils.escape(b.category)}</div>
                    <div style="font-size:18px;font-weight:800;margin-top:2px">${Utils.formatCurrency(b.limit)}</div>
                    <div style="font-size:11px;color:var(--text-muted);margin-top:2px"><i class="fa-solid fa-calendar"></i> ${b.period === 'year' ? 'Annuel' : b.period === 'week' ? 'Hebdo' : 'Mensuel'} · <span style="color:${p[2]};font-weight:600">${b.palette.name}</span></div>
                  </div>
                </div>
                <div class="actions">
                  <button class="btn-icon edit" data-action="bg-edit" data-id="${b.id}" title="Modifier"><i class="fa-solid fa-pen"></i></button>
                  <button class="btn-icon delete" data-action="bg-delete" data-id="${b.id}" title="Supprimer"><i class="fa-solid fa-trash"></i></button>
                </div>
              </div>
              <div class="b-progress ${b.cls}"><span style="width:${b.pct.toFixed(1)}%"></span></div>
              <div style="display:flex;justify-content:space-between;margin-top:10px;font-size:12px">
                <span class="text-soft">Dépensé: <strong style="color:var(--text)">${Utils.formatCurrency(b.spent)}</strong></span>
                <span class="${b.pct >= 90 ? 'text-danger' : b.pct >= 70 ? 'text-warning' : 'text-success'} fw-700">${b.pct.toFixed(1)}%</span>
              </div>
              <div style="font-size:11px;color:var(--text-muted);margin-top:6px"><i class="fa-solid fa-piggy-bank"></i> Restant: <strong style="color:${p[0]}">${Utils.formatCurrency(Math.max(0, b.limit - b.spent))}</strong></div>
            </div>`;
          }).join('')}
      </div>
    `;
  };

  Views.budgetAfter = function () { /* noop */ };

  // ============ INVOICES ============
  Views.invoices = function () {
    const data = DB.currentData();
    const list = data.invoices.slice().sort((a, b) => new Date(b.date) - new Date(a.date));
    return `
      <div class="section-head">
        <div>
          <h2><span class="sh-ic ic-factures"><i class="fa-solid fa-file-invoice"></i></span> ${t('invoices')}</h2>
          <div class="sub">Facturation des recettes et dépenses</div>
        </div>
        <button class="btn btn-primary" data-action="inv-add"><i class="fa-solid fa-plus"></i> ${t('new')} facture</button>
      </div>

      ${exportTrio('invoices')}

      <div class="card">
        <div class="table-wrap">
        ${list.length === 0
          ? `<div class="empty"><div class="ic-circle"><i class="fa-solid fa-file-invoice"></i></div><h4>${t('no_data')}</h4><p>Aucune facture pour le moment</p></div>`
          : `<table class="dt">
            <thead><tr><th>N°</th><th>${t('date')}</th><th>Type</th><th>Client / Fournisseur</th><th>HT</th><th>TVA</th><th>TTC</th><th>${t('status')}</th><th style="text-align:right">${t('actions')}</th></tr></thead>
            <tbody>${list.map(i => {
              const ht = Number(i.amountHT || 0);
              const tva = ht * (Number(i.taxRate || 0) / 100);
              const ttc = ht + tva;
              return `<tr>
                <td><strong>${Utils.escape(i.number)}</strong></td>
                <td>${Utils.formatDate(i.date)}</td>
                <td><span class="tag tag-${i.type === 'income' ? 'success' : 'danger'}">${i.type === 'income' ? 'Recette' : 'Dépense'}</span></td>
                <td>${Utils.escape(i.clientName)}</td>
                <td>${Utils.formatCurrency(ht)}</td>
                <td>${Utils.formatCurrency(tva)}</td>
                <td><strong>${Utils.formatCurrency(ttc)}</strong></td>
                <td><span class="tag tag-${i.status === 'paid' ? 'success' : i.status === 'overdue' ? 'danger' : 'warning'}">${i.status === 'paid' ? 'Payée' : i.status === 'overdue' ? 'En retard' : 'En attente'}</span></td>
                <td><div class="actions" style="justify-content:flex-end">
                  <button class="btn-icon" data-action="inv-pdf" data-id="${i.id}" title="PDF" style="color:var(--accent-red)"><i class="fa-solid fa-file-pdf"></i></button>
                  <button class="btn-icon edit" data-action="inv-edit" data-id="${i.id}"><i class="fa-solid fa-pen"></i></button>
                  <button class="btn-icon delete" data-action="inv-delete" data-id="${i.id}"><i class="fa-solid fa-trash"></i></button>
                </div></td>
              </tr>`;
            }).join('')}
            </tbody></table>`}
        </div>
      </div>
    `;
  };

  Views.invoicesAfter = function () { /* noop */ };

  // ============ ANALYTICS ============
  Views.analytics = function () {
    return `
      <div class="section-head">
        <div>
          <h2><span class="sh-ic ic-analytics"><i class="fa-solid fa-chart-column"></i></span> ${t('analytics')}</h2>
          <div class="sub">Analyses détaillées de votre activité</div>
        </div>
      </div>
      ${exportTrio('analytics')}
      <div class="grid-2">
        <div class="card">
          <div class="card-header"><h3><i class="fa-solid fa-chart-bar" style="color:var(--primary)"></i> Recettes vs Dépenses (12 mois)</h3></div>
          <div class="card-body"><div class="chart-box"><canvas id="an-bar"></canvas></div></div>
        </div>
        <div class="card">
          <div class="card-header"><h3><i class="fa-solid fa-chart-pie" style="color:var(--accent-orange)"></i> Top catégories de dépenses</h3></div>
          <div class="card-body"><div class="chart-box"><canvas id="an-pie"></canvas></div></div>
        </div>
        <div class="card">
          <div class="card-header"><h3><i class="fa-solid fa-chart-line" style="color:var(--success)"></i> Évolution du bénéfice</h3></div>
          <div class="card-body"><div class="chart-box"><canvas id="an-line"></canvas></div></div>
        </div>
        <div class="card">
          <div class="card-header"><h3><i class="fa-solid fa-chart-area" style="color:var(--accent-purple)"></i> Cumul annuel</h3></div>
          <div class="card-body"><div class="chart-box"><canvas id="an-area"></canvas></div></div>
        </div>
      </div>
    `;
  };

  Views.analyticsAfter = function () {
    const data = DB.currentData();
    const tx = data.transactions;
    const labels = []; const inc = []; const exp = []; const profit = []; const cumul = [];
    let cum = 0;
    for (let i = 11; i >= 0; i--) {
      const d = new Date(); d.setMonth(d.getMonth() - i);
      const m = d.getMonth(); const y = d.getFullYear();
      labels.push(d.toLocaleString('fr-FR', { month: 'short' }));
      const inM = tx.filter(t => t.type === 'income' && new Date(t.date).getMonth() === m && new Date(t.date).getFullYear() === y).reduce((s, t) => s + Number(t.amount || 0), 0);
      const exM = tx.filter(t => t.type === 'expense' && new Date(t.date).getMonth() === m && new Date(t.date).getFullYear() === y).reduce((s, t) => s + Number(t.amount || 0), 0);
      inc.push(inM); exp.push(exM); profit.push(inM - exM); cum += (inM - exM); cumul.push(cum);
    }

    const bar = document.getElementById('an-bar');
    if (bar) new Chart(bar, { type: 'bar', data: { labels, datasets: [
      { label: 'Recettes', data: inc, backgroundColor: '#16a34a', borderRadius: 6 },
      { label: 'Dépenses', data: exp, backgroundColor: '#dc2626', borderRadius: 6 }
    ] }, options: { responsive: true, maintainAspectRatio: false } });

    const pie = document.getElementById('an-pie');
    if (pie) {
      const byCat = {};
      tx.filter(t => t.type === 'expense').forEach(t => { byCat[t.category] = (byCat[t.category] || 0) + Number(t.amount || 0); });
      new Chart(pie, { type: 'pie', data: { labels: Object.keys(byCat), datasets: [{ data: Object.values(byCat), backgroundColor: ['#1e40af', '#dc2626', '#ea580c', '#16a34a', '#9333ea', '#0ea5e9', '#f59e0b', '#db2777', '#64748b'] }] }, options: { responsive: true, maintainAspectRatio: false } });
    }

    const line = document.getElementById('an-line');
    if (line) new Chart(line, { type: 'line', data: { labels, datasets: [{ label: 'Bénéfice', data: profit, borderColor: '#1e40af', backgroundColor: 'rgba(30,64,175,.12)', fill: true, tension: .35, borderWidth: 2.5 }] }, options: { responsive: true, maintainAspectRatio: false } });

    const area = document.getElementById('an-area');
    if (area) new Chart(area, { type: 'line', data: { labels, datasets: [{ label: 'Cumul', data: cumul, borderColor: '#9333ea', backgroundColor: 'rgba(147,51,234,.15)', fill: true, tension: .4, borderWidth: 2 }] }, options: { responsive: true, maintainAspectRatio: false } });
  };

  // ============ GOALS ============
  Views.goals = function () {
    const data = DB.currentData();
    const list = data.goals.slice();
    return `
      <div class="section-head">
        <div>
          <h2><span class="sh-ic ic-objectifs"><i class="fa-solid fa-bullseye"></i></span> ${t('goals')}</h2>
          <div class="sub">Atteignez vos cibles d'épargne et de croissance</div>
        </div>
        <button class="btn btn-primary" data-action="g-add"><i class="fa-solid fa-plus"></i> ${t('new')}</button>
      </div>
      ${exportTrio('goals')}
      <div class="grid-3">
        ${list.length === 0
          ? `<div class="card" style="grid-column:1/-1"><div class="empty"><div class="ic-circle"><i class="fa-solid fa-bullseye"></i></div><h4>${t('no_data')}</h4><p>Définissez un objectif financier pour démarrer.</p></div></div>`
          : list.map(g => {
            const pct = g.target > 0 ? Math.min(100, (Number(g.current || 0) / Number(g.target)) * 100) : 0;
            const remaining = Math.max(0, Number(g.target) - Number(g.current || 0));
            return `<div class="card card-pad">
              <div style="display:flex;justify-content:space-between;align-items:start;gap:8px">
                <div style="flex:1">
                  <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
                    <div style="width:34px;height:34px;border-radius:9px;background:linear-gradient(135deg,${g.color || '#1e40af'},${g.color || '#dc2626'});color:#fff;display:flex;align-items:center;justify-content:center"><i class="fa-solid ${g.icon || 'fa-bullseye'}"></i></div>
                    <div>
                      <div style="font-weight:700;font-size:14px">${Utils.escape(g.name)}</div>
                      <div style="font-size:11px;color:var(--text-muted)">${g.deadline ? 'Échéance: ' + Utils.formatDate(g.deadline) : 'Sans échéance'}</div>
                    </div>
                  </div>
                </div>
                <div class="actions">
                  <button class="btn-icon edit" data-action="g-edit" data-id="${g.id}"><i class="fa-solid fa-pen"></i></button>
                  <button class="btn-icon delete" data-action="g-delete" data-id="${g.id}"><i class="fa-solid fa-trash"></i></button>
                </div>
              </div>
              <div style="margin-top:10px">
                <div style="display:flex;justify-content:space-between;font-size:12px"><span class="text-soft">${Utils.formatCurrency(g.current || 0)}</span><span class="fw-700">${Utils.formatCurrency(g.target)}</span></div>
                <div class="progress"><span style="width:${pct.toFixed(1)}%"></span></div>
                <div style="display:flex;justify-content:space-between;margin-top:6px;font-size:11px"><span class="text-muted">Restant: ${Utils.formatCurrency(remaining)}</span><span class="fw-700" style="color:var(--primary)">${pct.toFixed(1)}%</span></div>
              </div>
            </div>`;
          }).join('')}
      </div>
    `;
  };

  Views.goalsAfter = function () { /* noop */ };

  // ============ JOURNAL ============
  Views.journal = function () {
    const data = DB.currentData();
    const list = (data.journal || []).slice();
    return `
      <div class="section-head">
        <div>
          <h2><span class="sh-ic ic-journal"><i class="fa-solid fa-book"></i></span> ${t('journal')}</h2>
          <div class="sub">Historique complet des opérations</div>
        </div>
        <button class="btn btn-danger btn-sm" data-action="j-clear"><i class="fa-solid fa-trash"></i> Vider</button>
      </div>
      ${exportTrio('journal')}
      <div class="card">
        <div class="table-wrap">
          ${list.length === 0
            ? `<div class="empty"><div class="ic-circle"><i class="fa-solid fa-book"></i></div><h4>${t('no_data')}</h4><p>Aucune activité enregistrée</p></div>`
            : `<table class="dt">
              <thead><tr><th>Date / Heure</th><th>Action</th><th>Entité</th><th>Résumé</th><th style="text-align:right">${t('actions')}</th></tr></thead>
              <tbody>${list.map(j => `<tr>
                <td>${Utils.formatDate(j.date, 'full')}</td>
                <td><span class="tag tag-${j.action === 'create' ? 'success' : j.action === 'update' ? 'info' : 'danger'}">${j.action === 'create' ? 'Création' : j.action === 'update' ? 'Modification' : 'Suppression'}</span></td>
                <td>${Utils.escape(j.entity)}</td>
                <td>${Utils.escape(j.summary)}</td>
                <td><div class="actions" style="justify-content:flex-end"><button class="btn-icon delete" data-action="j-delete" data-id="${j.id}"><i class="fa-solid fa-trash"></i></button></div></td>
              </tr>`).join('')}
              </tbody></table>`}
        </div>
      </div>
    `;
  };

  Views.journalAfter = function () { /* noop */ };

  // ============ ALERTES ============
  Views.alerts = function () {
    const data = DB.currentData();
    const list = (data.alerts || []).slice();
    const auto = [];
    data.budgets.forEach(b => {
      const spent = data.transactions.filter(t => t.type === 'expense' && t.category === b.category && Utils.inRange(t.date, b.period || 'month')).reduce((s, t) => s + Number(t.amount || 0), 0);
      const pct = b.limit > 0 ? (spent / b.limit) * 100 : 0;
      if (pct >= 90) auto.push({ id: 'auto_' + b.id, title: `Budget ${b.category} presque atteint`, message: `${pct.toFixed(0)}% du budget consommé`, type: 'danger', date: new Date().toISOString(), auto: true });
      else if (pct >= 70) auto.push({ id: 'auto_' + b.id, title: `Budget ${b.category} en surveillance`, message: `${pct.toFixed(0)}% du budget consommé`, type: 'warning', date: new Date().toISOString(), auto: true });
    });
    data.invoices.filter(i => i.status === 'pending' && i.dueDate && new Date(i.dueDate) < new Date()).forEach(i => {
      auto.push({ id: 'auto_inv_' + i.id, title: `Facture ${i.number} en retard`, message: `Échue le ${Utils.formatDate(i.dueDate)}`, type: 'danger', date: new Date().toISOString(), auto: true });
    });

    const all = auto.concat(list);

    return `
      <div class="section-head">
        <div>
          <h2><span class="sh-ic ic-alertes"><i class="fa-solid fa-bell"></i></span> ${t('alerts')}</h2>
          <div class="sub">Suivez les événements importants</div>
        </div>
        <button class="btn btn-primary" data-action="al-add"><i class="fa-solid fa-plus"></i> ${t('new')}</button>
      </div>

      <div class="card">
        <div class="card-body">
          ${all.length === 0
            ? `<div class="empty"><div class="ic-circle"><i class="fa-solid fa-bell-slash"></i></div><h4>Aucune alerte</h4><p>Tout est sous contrôle.</p></div>`
            : all.map(a => `
              <div style="display:flex;gap:12px;padding:14px;border:1px solid var(--border);border-radius:12px;margin-bottom:10px;background:var(--bg-soft)">
                <div style="width:44px;height:44px;border-radius:11px;background:rgba(${a.type === 'danger' ? '220,38,38' : a.type === 'warning' ? '245,158,11' : '14,165,233'},.15);color:${a.type === 'danger' ? '#dc2626' : a.type === 'warning' ? '#f59e0b' : '#0ea5e9'};display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0">
                  <i class="fa-solid fa-${a.type === 'danger' ? 'triangle-exclamation' : a.type === 'warning' ? 'circle-exclamation' : 'circle-info'}"></i>
                </div>
                <div style="flex:1">
                  <div style="font-weight:700;font-size:14px">${Utils.escape(a.title)}</div>
                  <div style="font-size:12px;color:var(--text-soft);margin-top:2px">${Utils.escape(a.message)}</div>
                  <div style="font-size:11px;color:var(--text-muted);margin-top:4px">${Utils.formatDate(a.date, 'full')}</div>
                </div>
                ${a.auto ? '<span class="tag tag-info">Auto</span>' : `<div class="actions"><button class="btn-icon edit" data-action="al-edit" data-id="${a.id}"><i class="fa-solid fa-pen"></i></button><button class="btn-icon delete" data-action="al-delete" data-id="${a.id}"><i class="fa-solid fa-trash"></i></button></div>`}
              </div>`).join('')}
        </div>
      </div>
    `;
  };

  Views.alertsAfter = function () { /* noop */ };

  // ============ SETTINGS ============
  Views.settings = function () {
    const s = DB.state.settings;
    const users = DB.state.users;
    const current = DB.currentUser();
    const isAdmin = DB.isAdmin();

    return `
      <div class="section-head">
        <div>
          <h2><span class="sh-ic ic-settings"><i class="fa-solid fa-gear"></i></span> ${t('settings')}</h2>
          <div class="sub">Configurez votre application selon vos besoins ${isAdmin ? '<span class="tag-admin"><i class="fa-solid fa-crown"></i> Mode administrateur</span>' : ''}</div>
        </div>
      </div>

      <div class="grid-2">
        <!-- USERS (admin only for add/delete) -->
        <div class="card">
          <div class="card-header">
            <h3><i class="fa-solid fa-users" style="color:var(--primary)"></i> ${t('users')} ${!isAdmin ? '<span class="tag tag-warning" style="margin-left:8px">Lecture seule</span>' : ''}</h3>
            ${isAdmin ? `<button class="btn btn-primary btn-sm" data-action="user-add"><i class="fa-solid fa-user-plus"></i> ${t('new')}</button>` : ''}
          </div>
          <div class="card-body">
            ${!isAdmin ? '<div style="padding:10px 12px;background:rgba(245,158,11,.1);border:1px solid rgba(245,158,11,.2);border-radius:10px;font-size:12px;color:var(--warning);margin-bottom:12px"><i class="fa-solid fa-lock"></i> Seul un administrateur peut créer ou supprimer des comptes.</div>' : ''}
            ${users.map(u => `
              <div style="display:flex;align-items:center;gap:12px;padding:12px;border:1px solid var(--border);border-radius:12px;margin-bottom:8px;background:${u.id === current.id ? 'rgba(30,64,175,.06)' : 'var(--bg-soft)'}">
                <div class="avatar" style="width:42px;height:42px;border-radius:50%;background:linear-gradient(135deg,var(--primary),var(--accent-green));color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;overflow:hidden;flex-shrink:0">
                  ${u.avatar ? `<img src="${u.avatar}" style="width:100%;height:100%;object-fit:cover"/>` : Utils.initials(u.name)}
                </div>
                <div style="flex:1;min-width:0">
                  <div style="font-weight:700;font-size:14px;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                    ${Utils.escape(u.name)}
                    ${u.id === current.id ? '<span class="tag tag-primary">Actif</span>' : ''}
                    ${u.isAdmin ? '<span class="tag-admin"><i class="fa-solid fa-crown"></i> Admin</span>' : ''}
                  </div>
                  <div style="font-size:11px;color:var(--text-muted)">${Utils.escape(u.role)} ${u.email ? '· ' + Utils.escape(u.email) : ''} · PIN: ●●●●</div>
                </div>
                <div class="actions">
                  ${(isAdmin || u.id === current.id) ? `<button class="btn-icon edit" data-action="user-edit" data-id="${u.id}" title="Modifier"><i class="fa-solid fa-pen"></i></button>` : ''}
                  ${(isAdmin && users.length > 1 && !(u.isAdmin && users.filter(x => x.isAdmin).length <= 1)) ? `<button class="btn-icon delete" data-action="user-delete" data-id="${u.id}" title="Supprimer"><i class="fa-solid fa-trash"></i></button>` : ''}
                </div>
              </div>`).join('')}
          </div>
        </div>

        <!-- APPEARANCE -->
        <div class="card">
          <div class="card-header"><h3><i class="fa-solid fa-palette" style="color:var(--accent-purple)"></i> ${t('appearance')}</h3></div>
          <div class="card-body">
            <div class="field"><label>${t('theme')}</label>
              <div class="theme-toggle">
                <button class="${s.theme === 'light' ? 'active' : ''}" data-theme="light"><i class="fa-solid fa-sun"></i> ${t('light')}</button>
                <button class="${s.theme === 'dark' ? 'active' : ''}" data-theme="dark"><i class="fa-solid fa-moon"></i> ${t('dark')}</button>
              </div>
            </div>
            <div class="field" style="margin-top:14px"><label>${t('accent_color')}</label>
              <div class="color-swatches">
                ${Object.entries(Utils.accentColors).map(([k, c]) => `
                  <div class="swatch ${s.accent === k ? 'active' : ''}" data-accent="${k}" title="${c.name}" style="background:linear-gradient(135deg,${c.primary},${c.secondary},${c.tertiary})"></div>
                `).join('')}
              </div>
            </div>
            <div class="field" style="margin-top:14px"><label>${t('logo')} de l'application</label>
              <div style="display:flex;align-items:center;gap:12px">
                <div style="width:60px;height:60px;border-radius:14px;background:linear-gradient(135deg,var(--primary),var(--accent-red),var(--accent-orange));display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;overflow:hidden;flex-shrink:0">
                  ${s.appLogo ? `<img src="${s.appLogo}" style="width:100%;height:100%;object-fit:cover"/>` : 'MF'}
                </div>
                <div style="flex:1">
                  <input type="file" id="app-logo-file" accept="image/*" style="display:none">
                  <button class="btn btn-ghost btn-sm" onclick="document.getElementById('app-logo-file').click()"><i class="fa-solid fa-upload"></i> ${t('upload')}</button>
                  ${s.appLogo ? `<button class="btn btn-outline btn-sm" data-action="logo-remove" style="margin-left:6px"><i class="fa-solid fa-xmark"></i></button>` : ''}
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- GENERAL -->
        <div class="card">
          <div class="card-header"><h3><i class="fa-solid fa-globe" style="color:var(--info)"></i> Général</h3></div>
          <div class="card-body">
            <div class="form-grid">
              <div class="field"><label>${t('language')}</label>
                <select id="set-lang">
                  <option value="fr" ${s.language === 'fr' ? 'selected' : ''}>Français</option>
                  <option value="en" ${s.language === 'en' ? 'selected' : ''}>English</option>
                  <option value="mg" ${s.language === 'mg' ? 'selected' : ''}>Malagasy</option>
                </select>
              </div>
              <div class="field"><label>${t('currency')}</label>
                <select id="set-currency">
                  <option value="MGA" ${s.currency === 'MGA' ? 'selected' : ''}>Ariary (Ar)</option>
                  <option value="FMG" ${s.currency === 'FMG' ? 'selected' : ''}>Franc Malagasy (FMG) — 1Ar=5FMG</option>
                  <option value="EUR" ${s.currency === 'EUR' ? 'selected' : ''}>Euro (€)</option>
                  <option value="USD" ${s.currency === 'USD' ? 'selected' : ''}>Dollar US ($)</option>
                </select>
              </div>
              <div class="field"><label>Taux TVA par défaut (%)</label>
                <input type="number" id="set-tax" value="${s.taxRate}" min="0" max="100" step="0.1">
              </div>
              <div class="field"><label>Nom de l'entreprise</label>
                <input type="text" id="set-company" value="${Utils.escape(s.companyName || '')}" placeholder="MADA FINANCE">
              </div>
              <div class="field"><label>Email entreprise</label>
                <input type="email" id="set-email" value="${Utils.escape(s.companyEmail || '')}" placeholder="contact@entreprise.mg">
              </div>
              <div class="field"><label>Téléphone</label>
                <input type="text" id="set-phone" value="${Utils.escape(s.companyPhone || '')}" placeholder="+261 ...">
              </div>
              <div class="field full"><label>Adresse</label>
                <input type="text" id="set-address" value="${Utils.escape(s.companyAddress || '')}" placeholder="Antananarivo, Madagascar">
              </div>
              <div class="field"><label>NIF</label>
                <input type="text" id="set-nif" value="${Utils.escape(s.companyNIF || '')}">
              </div>
              <div class="field"><label>STAT</label>
                <input type="text" id="set-stat" value="${Utils.escape(s.companyStat || '')}">
              </div>
            </div>
            <button class="btn btn-primary mt-4" data-action="save-general"><i class="fa-solid fa-floppy-disk"></i> ${t('save')}</button>
          </div>
        </div>

        <!-- SECURITY -->
        <div class="card">
          <div class="card-header"><h3><i class="fa-solid fa-shield-halved" style="color:var(--success)"></i> Sécurité</h3></div>
          <div class="card-body">
            <div class="field">
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
                <input type="checkbox" id="set-auth-enabled" ${s.authEnabled ? 'checked' : ''} ${!isAdmin ? 'disabled' : ''}>
                <span>Activer l'authentification au démarrage</span>
              </label>
              <small class="text-muted text-sm" style="margin-top:4px">${!isAdmin ? '<i class="fa-solid fa-lock"></i> Réservé à l\'administrateur' : 'Demander PIN + mot de passe à l\'ouverture'}</small>
            </div>
            <button class="btn btn-ghost mt-4" data-action="change-my-credentials"><i class="fa-solid fa-key"></i> Changer mon PIN / mot de passe</button>
            ${isAdmin ? '<button class="btn btn-primary mt-4" data-action="save-security" style="margin-left:8px"><i class="fa-solid fa-floppy-disk"></i> Enregistrer</button>' : ''}
            <div style="margin-top:14px">
              <button class="btn btn-danger btn-block logout-btn" data-action="logout"><i class="fa-solid fa-arrow-right-from-bracket"></i> Se déconnecter</button>
            </div>
          </div>
        </div>

        <!-- AI -->
        <div class="card">
          <div class="card-header"><h3><i class="fa-solid fa-robot" style="color:var(--accent-purple)"></i> Assistant IA — MADA AI</h3></div>
          <div class="card-body">
            <div style="padding:12px 14px;background:linear-gradient(135deg,rgba(30,64,175,.08),rgba(147,51,234,.08));border:1px solid rgba(30,64,175,.18);border-radius:12px;margin-bottom:12px">
              <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">
                <i class="fa-solid fa-bolt" style="color:#f59e0b;font-size:18px"></i>
                <strong style="color:var(--primary)">Moteur IA local haute performance</strong>
              </div>
              <small class="text-muted text-sm">
                100% hors-ligne · Réponses instantanées · Aucune clé API requise · Aucune donnée envoyée à l'extérieur · Analyse intelligente de vos finances en temps réel.
              </small>
            </div>
            <div class="field" style="margin-top:10px">
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
                <input type="checkbox" id="set-ai-enabled" ${s.aiEnabled !== false ? 'checked' : ''}> Activer l'assistant IA
              </label>
              <small class="text-muted text-sm" style="margin-top:4px">Affiche le bouton flottant en bas à droite</small>
            </div>
            <button class="btn btn-primary mt-4" data-action="save-ai"><i class="fa-solid fa-floppy-disk"></i> ${t('save')}</button>
          </div>
        </div>

        <!-- IMPORT/EXPORT -->
        <div class="card">
          <div class="card-header"><h3><i class="fa-solid fa-database" style="color:var(--accent-green)"></i> Import / Export</h3></div>
          <div class="card-body">
            <div style="display:grid;gap:10px">
              <button class="btn btn-ghost" data-action="export-json"><i class="fa-solid fa-file-export" style="color:var(--success)"></i> Exporter toutes les données (JSON)</button>
              <button class="btn btn-ghost" data-action="export-pdf-all"><i class="fa-solid fa-file-pdf" style="color:var(--danger)"></i> Exporter rapport complet (PDF)</button>
              <input type="file" id="import-json-file" accept="application/json,.json" style="display:none">
              <button class="btn btn-ghost" onclick="document.getElementById('import-json-file').click()"><i class="fa-solid fa-file-import" style="color:var(--primary)"></i> Importer des données (JSON)</button>
            </div>
          </div>
        </div>

        <!-- DANGER -->
        ${isAdmin ? `<div class="card">
          <div class="card-header"><h3><i class="fa-solid fa-triangle-exclamation" style="color:var(--danger)"></i> Zone sensible</h3></div>
          <div class="card-body">
            <div style="display:grid;gap:10px">
              <button class="btn btn-outline" data-action="reset-user"><i class="fa-solid fa-eraser" style="color:var(--warning)"></i> Réinitialiser les données de l'utilisateur actuel</button>
              <button class="btn btn-danger" data-action="reset-all"><i class="fa-solid fa-bomb"></i> Réinitialiser TOUTE l'application</button>
            </div>
          </div>
        </div>` : ''}
      </div>
    `;
  };

  Views.settingsAfter = function () { };

  // ===== Helpers shared =====
  function exportTrio(section) {
    return `
      <div class="export-trio">
        <div class="export-card pdf" data-export="pdf" data-section="${section}">
          <div class="ec-icon"><i class="fa-solid fa-file-pdf"></i></div>
          <div class="ec-text">${t('export_pdf')}<small>${t('export_pdf_desc')}</small></div>
        </div>
        <div class="export-card print" data-export="print" data-section="${section}">
          <div class="ec-icon"><i class="fa-solid fa-print"></i></div>
          <div class="ec-text">${t('print')}<small>${t('print_desc')}</small></div>
        </div>
        <div class="export-card csv" data-export="csv" data-section="${section}">
          <div class="ec-icon"><i class="fa-solid fa-file-csv"></i></div>
          <div class="ec-text">${t('export_csv')}<small>${t('export_csv_desc')}</small></div>
        </div>
      </div>
    `;
  }

  Views.exportTrio = exportTrio;

  global.Views = Views;
})(window);
