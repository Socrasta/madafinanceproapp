/* ===== MADA FINANCE — Application principale ===== */
(function (global) {
  'use strict';

  const App = {
    currentSection: 'dashboard',
    viewState: { transactions: { search: '', type: 'all', range: 'all' } },

    async boot() {
      // Splash
      this.splash();
      DB.init();

      // Apply settings
      this.applySettings();

      // Authentification (si activée)
      if (DB.state.settings.authEnabled && !DB.isLoggedIn()) {
        // Cacher splash rapidement
        setTimeout(() => {
          const sp = document.getElementById('splash');
          if (sp) { sp.style.opacity = '0'; setTimeout(() => sp.remove(), 400); }
        }, 400);
        await Auth.showLogin();
      } else {
        // Hide splash
        setTimeout(() => {
          const sp = document.getElementById('splash');
          if (sp) { sp.style.opacity = '0'; setTimeout(() => sp.remove(), 400); }
        }, 600);
      }

      // Render shell
      this.renderShell();
      this.navigate(this.currentSection);

      // AI
      AI.mount();
    },

    splash() {
      const sp = document.createElement('div');
      sp.id = 'splash';
      sp.innerHTML = `<div class="logo">MADA FINANCE</div><div class="spin"></div>`;
      document.body.appendChild(sp);
    },

    applySettings() {
      const s = DB.state.settings;
      I18N.setLang(s.language || 'fr');
      document.documentElement.setAttribute('data-theme', s.theme || 'light');
      document.documentElement.setAttribute('lang', s.language || 'fr');
      Utils.applyAccent(s.accent || 'default');
    },

    renderShell() {
      const root = document.getElementById('app-root');
      if (!root) return;

      const s = DB.state.settings;
      const user = DB.currentUser();
      const isAdmin = DB.isAdmin();

      root.innerHTML = `
        <div class="layout">
          <aside class="sidebar" id="sidebar">
            <div class="sb-brand">
              <div class="logo-img">
                ${s.appLogo ? `<img src="${s.appLogo}" alt="logo"/>` : 'MF'}
              </div>
              <div class="brand-text">
                <div class="b1">MADA FINANCE</div>
                <div class="b2">${t('app_tagline')}</div>
              </div>
            </div>
            <div class="sb-user" data-action="quick-switch-user">
              <div class="avatar">${user.avatar ? `<img src="${user.avatar}"/>` : Utils.initials(user.name)}</div>
              <div class="u-info">
                <div class="u-name">${Utils.escape(user.name)} ${isAdmin ? '<i class="fa-solid fa-crown" style="color:#f59e0b;font-size:11px;margin-left:4px" title="Administrateur"></i>' : ''}</div>
                <div class="u-role">${Utils.escape(user.role)}</div>
              </div>
              <i class="fa-solid fa-chevron-right"></i>
            </div>
            <nav class="sb-nav">
              <div class="nav-section-title">${t('nav_main')}</div>
              ${this._navItem('dashboard', 'fa-gauge', 'ic-dashboard', t('dashboard'))}
              <div class="nav-section-title">${t('nav_management')}</div>
              ${this._navItem('transactions', 'fa-arrow-right-arrow-left', 'ic-transactions', t('transactions'))}
              ${this._navItem('budget', 'fa-wallet', 'ic-budget', t('budget'))}
              ${this._navItem('invoices', 'fa-file-invoice', 'ic-factures', t('invoices'))}
              ${this._navItem('goals', 'fa-bullseye', 'ic-objectifs', t('goals'))}
              <div class="nav-section-title">${t('nav_analysis')}</div>
              ${this._navItem('analytics', 'fa-chart-column', 'ic-analytics', t('analytics'))}
              ${this._navItem('journal', 'fa-book', 'ic-journal', t('journal'))}
              ${this._navItem('alerts', 'fa-bell', 'ic-alertes', t('alerts'), this._unreadAlerts())}
              <div class="nav-section-title">${t('nav_system')}</div>
              ${this._navItem('settings', 'fa-gear', 'ic-settings', t('settings'))}
            </nav>
            <div class="sb-footer">
              <div>v1.0 — Offline Ready</div>
              <div style="margin-top:4px">© MADA FINANCE</div>
            </div>
          </aside>

          <div class="sb-backdrop" id="sb-backdrop"></div>

          <main class="main">
            <header class="topbar">
              <button class="icon-btn menu-btn" id="menu-btn"><i class="fa-solid fa-bars"></i></button>
              <div style="flex:1;min-width:0">
                <div class="page-title" id="page-title">${t('dashboard')}</div>
                <div class="page-subtitle" id="page-subtitle">${t('welcome')} MADA FINANCE</div>
              </div>
              <div class="top-actions">
                <button class="icon-btn" data-action="theme-toggle" title="Thème"><i class="fa-solid ${s.theme === 'dark' ? 'fa-sun' : 'fa-moon'}"></i></button>
                <button class="icon-btn" data-go="alerts" title="Alertes"><i class="fa-solid fa-bell"></i>${this._unreadAlerts() ? '<span class="dot"></span>' : ''}</button>
                <button class="icon-btn" data-go="settings" title="Paramètres"><i class="fa-solid fa-gear"></i></button>
                <button class="icon-btn logout-btn" data-action="logout" title="Déconnexion"><i class="fa-solid fa-arrow-right-from-bracket"></i></button>
              </div>
            </header>
            <div class="content" id="content"></div>
          </main>
        </div>
        <div id="modal-root"></div>
      `;

      this._bindGlobal();
    },

    _unreadAlerts() {
      const d = DB.currentData();
      let count = 0;
      d.budgets.forEach(b => {
        const spent = d.transactions.filter(t => t.type === 'expense' && t.category === b.category && Utils.inRange(t.date, b.period || 'month')).reduce((s, t) => s + Number(t.amount || 0), 0);
        const pct = b.limit > 0 ? (spent / b.limit) * 100 : 0;
        if (pct >= 70) count++;
      });
      count += (d.alerts || []).length;
      return count;
    },

    _navItem(key, icon, iconCls, label, badge) {
      return `<div class="nav-item ${this.currentSection === key ? 'active' : ''}" data-section="${key}">
        <div class="ic ${iconCls}"><i class="fa-solid ${icon}"></i></div>
        <span>${label}</span>
        ${badge ? `<span class="badge">${badge}</span>` : ''}
      </div>`;
    },

    _bindGlobal() {
      document.querySelectorAll('[data-section]').forEach(el => {
        el.addEventListener('click', () => this.navigate(el.dataset.section));
      });
      document.querySelectorAll('[data-go]').forEach(el => {
        el.addEventListener('click', () => this.navigate(el.dataset.go));
      });

      const menuBtn = document.getElementById('menu-btn');
      const sidebar = document.getElementById('sidebar');
      const backdrop = document.getElementById('sb-backdrop');
      if (menuBtn) menuBtn.addEventListener('click', () => { sidebar.classList.toggle('open'); backdrop.classList.toggle('show'); });
      if (backdrop) backdrop.addEventListener('click', () => { sidebar.classList.remove('open'); backdrop.classList.remove('show'); });

      document.querySelectorAll('[data-action="theme-toggle"]').forEach(el => {
        el.addEventListener('click', () => {
          const cur = DB.state.settings.theme === 'dark' ? 'light' : 'dark';
          DB.setSetting('theme', cur);
          this.applySettings();
          this.renderShell();
          this.navigate(this.currentSection);
        });
      });

      // Logout (topbar)
      document.querySelectorAll('[data-action="logout"]').forEach(el => el.addEventListener('click', () => {
        Utils.confirm('Voulez-vous vraiment vous déconnecter ?', () => {
          Auth.logoutAndReload();
        }, 'Déconnexion');
      }));

      const qs = document.querySelector('[data-action="quick-switch-user"]');
      if (qs) qs.addEventListener('click', () => this.openUserSwitcher());
    },

    navigate(section) {
      this.currentSection = section;
      document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.section === section));
      document.getElementById('sidebar')?.classList.remove('open');
      document.getElementById('sb-backdrop')?.classList.remove('show');
      this.render(section);
    },

    rerender() { this.render(this.currentSection); },

    render(section) {
      const content = document.getElementById('content');
      const title = document.getElementById('page-title');
      const sub = document.getElementById('page-subtitle');
      const titles = {
        dashboard: { t: t('dashboard'), s: 'Vue d\'ensemble de votre activité' },
        transactions: { t: t('transactions'), s: 'Gestion des recettes et dépenses' },
        budget: { t: t('budget'), s: 'Suivi des limites par catégorie' },
        invoices: { t: t('invoices'), s: 'Facturation et suivi' },
        analytics: { t: t('analytics'), s: 'Analyses approfondies' },
        goals: { t: t('goals'), s: 'Vos cibles financières' },
        journal: { t: t('journal'), s: 'Historique des opérations' },
        alerts: { t: t('alerts'), s: 'Notifications importantes' },
        settings: { t: t('settings'), s: 'Configuration de l\'application' }
      };
      title.textContent = titles[section]?.t || '';
      sub.textContent = titles[section]?.s || '';

      const fn = Views[section];
      if (fn) {
        content.innerHTML = fn();
        content.querySelectorAll('[data-go]').forEach(el => el.addEventListener('click', () => this.navigate(el.dataset.go)));
        this._bindSection(section);
        const after = Views[section + 'After'];
        if (after) after();
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    _bindSection(section) {
      const c = document.getElementById('content');
      c.querySelectorAll('[data-export]').forEach(el => {
        el.addEventListener('click', () => this.handleExport(el.dataset.section, el.dataset.export));
      });

      // ===== TRANSACTIONS =====
      c.querySelectorAll('[data-action="tx-add"]').forEach(el => el.addEventListener('click', () => this.openTxForm()));
      c.querySelectorAll('[data-action="tx-edit"]').forEach(el => el.addEventListener('click', () => this.openTxForm(el.dataset.id)));
      c.querySelectorAll('[data-action="tx-delete"]').forEach(el => el.addEventListener('click', () => this.deleteItem('transactions', el.dataset.id)));

      // ===== BUDGET =====
      c.querySelectorAll('[data-action="bg-add"]').forEach(el => el.addEventListener('click', () => this.openBudgetForm()));
      c.querySelectorAll('[data-action="bg-edit"]').forEach(el => el.addEventListener('click', () => this.openBudgetForm(el.dataset.id)));
      c.querySelectorAll('[data-action="bg-delete"]').forEach(el => el.addEventListener('click', () => this.deleteItem('budgets', el.dataset.id)));

      // ===== INVOICES =====
      c.querySelectorAll('[data-action="inv-add"]').forEach(el => el.addEventListener('click', () => this.openInvoiceForm()));
      c.querySelectorAll('[data-action="inv-edit"]').forEach(el => el.addEventListener('click', () => this.openInvoiceForm(el.dataset.id)));
      c.querySelectorAll('[data-action="inv-delete"]').forEach(el => el.addEventListener('click', () => this.deleteItem('invoices', el.dataset.id)));
      c.querySelectorAll('[data-action="inv-pdf"]').forEach(el => el.addEventListener('click', () => this.invoicePDF(el.dataset.id)));

      // ===== GOALS =====
      c.querySelectorAll('[data-action="g-add"]').forEach(el => el.addEventListener('click', () => this.openGoalForm()));
      c.querySelectorAll('[data-action="g-edit"]').forEach(el => el.addEventListener('click', () => this.openGoalForm(el.dataset.id)));
      c.querySelectorAll('[data-action="g-delete"]').forEach(el => el.addEventListener('click', () => this.deleteItem('goals', el.dataset.id)));

      // ===== JOURNAL =====
      c.querySelectorAll('[data-action="j-clear"]').forEach(el => el.addEventListener('click', () => {
        Utils.confirm('Vider entièrement le journal ?', () => {
          const d = DB.currentData(); d.journal = []; DB.persist();
          Utils.toast('Journal vidé', 'success'); this.rerender();
        });
      }));
      c.querySelectorAll('[data-action="j-delete"]').forEach(el => el.addEventListener('click', () => {
        const id = el.dataset.id;
        Utils.confirm('Supprimer cette entrée du journal ?', () => {
          const d = DB.currentData();
          d.journal = d.journal.filter(x => x.id !== id);
          DB.persist();
          Utils.toast('Entrée supprimée', 'success'); this.rerender();
        });
      }));

      // ===== ALERTS =====
      c.querySelectorAll('[data-action="al-add"]').forEach(el => el.addEventListener('click', () => this.openAlertForm()));
      c.querySelectorAll('[data-action="al-edit"]').forEach(el => el.addEventListener('click', () => this.openAlertForm(el.dataset.id)));
      c.querySelectorAll('[data-action="al-delete"]').forEach(el => el.addEventListener('click', () => this.deleteItem('alerts', el.dataset.id)));

      // ===== SETTINGS =====
      if (section === 'settings') this._bindSettings();
    },

    _bindSettings() {
      const c = document.getElementById('content');
      const isAdmin = DB.isAdmin();

      c.querySelectorAll('[data-action="user-add"]').forEach(el => el.addEventListener('click', () => {
        if (!isAdmin) return Utils.toast('Action réservée à l\'administrateur', 'warning');
        this.openUserForm();
      }));
      c.querySelectorAll('[data-action="user-edit"]').forEach(el => el.addEventListener('click', () => this.openUserForm(el.dataset.id)));
      c.querySelectorAll('[data-action="user-delete"]').forEach(el => el.addEventListener('click', () => {
        if (!isAdmin) return Utils.toast('Action réservée à l\'administrateur', 'warning');
        const id = el.dataset.id;
        Utils.confirm('Supprimer cet utilisateur et toutes ses données ?', () => {
          if (DB.deleteUser(id)) {
            Utils.toast('Utilisateur supprimé', 'success');
            this.renderShell(); this.navigate('settings');
          } else {
            Utils.toast('Impossible de supprimer (dernier utilisateur ou dernier admin)', 'warning');
          }
        });
      }));
      c.querySelectorAll('[data-action="user-switch"]').forEach(el => el.addEventListener('click', () => {
        DB.switchUser(el.dataset.id);
        Utils.toast('Utilisateur changé', 'success');
        this.renderShell(); this.navigate('settings');
      }));

      c.querySelectorAll('[data-theme]').forEach(el => el.addEventListener('click', () => {
        DB.setSetting('theme', el.dataset.theme);
        this.applySettings();
        this.renderShell(); this.navigate('settings');
      }));

      c.querySelectorAll('[data-accent]').forEach(el => el.addEventListener('click', () => {
        DB.setSetting('accent', el.dataset.accent);
        this.applySettings();
        this.renderShell(); this.navigate('settings');
      }));

      const logoFile = c.querySelector('#app-logo-file');
      if (logoFile) logoFile.addEventListener('change', async e => {
        const f = e.target.files[0]; if (!f) return;
        if (f.size > 2 * 1024 * 1024) return Utils.toast('Image trop volumineuse (max 2 Mo)', 'warning');
        const data = await Utils.readFileAsDataURL(f);
        DB.setSetting('appLogo', data);
        Utils.toast('Logo mis à jour', 'success');
        this.renderShell(); this.navigate('settings');
      });
      c.querySelectorAll('[data-action="logo-remove"]').forEach(el => el.addEventListener('click', () => {
        DB.setSetting('appLogo', null);
        this.renderShell(); this.navigate('settings');
      }));

      c.querySelectorAll('[data-action="save-general"]').forEach(el => el.addEventListener('click', () => {
        const lang = document.getElementById('set-lang').value;
        const cur = document.getElementById('set-currency').value;
        const tax = parseFloat(document.getElementById('set-tax').value) || 0;
        const company = document.getElementById('set-company').value;
        const email = document.getElementById('set-email').value;
        const phone = document.getElementById('set-phone').value;
        const address = document.getElementById('set-address').value;
        const nif = document.getElementById('set-nif').value;
        const stat = document.getElementById('set-stat').value;
        Object.assign(DB.state.settings, { language: lang, currency: cur, taxRate: tax, companyName: company, companyEmail: email, companyPhone: phone, companyAddress: address, companyNIF: nif, companyStat: stat });
        DB.persist();
        this.applySettings();
        Utils.toast('Paramètres enregistrés', 'success');
        this.renderShell(); this.navigate('settings');
      }));

      // Security save
      c.querySelectorAll('[data-action="save-security"]').forEach(el => el.addEventListener('click', () => {
        const authEnabled = document.getElementById('set-auth-enabled').checked;
        DB.setSetting('authEnabled', authEnabled);
        Utils.toast('Sécurité mise à jour', 'success');
      }));
      c.querySelectorAll('[data-action="change-my-credentials"]').forEach(el => el.addEventListener('click', () => {
        this.openChangeCredentialsForm();
      }));

      c.querySelectorAll('[data-action="save-ai"]').forEach(el => el.addEventListener('click', () => {
        const enabled = document.getElementById('set-ai-enabled').checked;
        DB.setSetting('aiEnabled', enabled);
        AI.updateVisibility();
        Utils.toast('Configuration IA enregistrée', 'success');
      }));

      c.querySelectorAll('[data-action="export-json"]').forEach(el => el.addEventListener('click', () => {
        const data = DB.exportJSON();
        const blob = new Blob([data], { type: 'application/json' });
        Utils.download(blob, `mada-finance-backup-${new Date().toISOString().split('T')[0]}.json`);
        Utils.toast('Export JSON réussi', 'success');
      }));

      c.querySelectorAll('[data-action="export-pdf-all"]').forEach(el => el.addEventListener('click', () => this.exportFullPDF()));

      const importFile = c.querySelector('#import-json-file');
      if (importFile) importFile.addEventListener('change', async e => {
        const f = e.target.files[0]; if (!f) return;
        try {
          const txt = await Utils.readFileAsText(f);
          Utils.confirm('Importer ces données remplacera vos données actuelles. Continuer ?', () => {
            try {
              DB.importJSON(txt);
              this.applySettings();
              Utils.toast('Données importées avec succès', 'success');
              this.renderShell(); this.navigate('dashboard');
            } catch (err) {
              Utils.toast('Fichier invalide: ' + err.message, 'error');
            }
          }, 'Confirmer import');
        } catch (err) {
          Utils.toast('Erreur de lecture: ' + err.message, 'error');
        }
      });

      c.querySelectorAll('[data-action="reset-user"]').forEach(el => el.addEventListener('click', () => {
        Utils.confirm('Effacer toutes les données de l\'utilisateur actuel (transactions, budgets, factures...) ?', () => {
          DB.resetCurrentUserData();
          Utils.toast('Données utilisateur réinitialisées', 'success');
          this.navigate('dashboard');
        });
      }));
      c.querySelectorAll('[data-action="reset-all"]').forEach(el => el.addEventListener('click', () => {
        Utils.confirm('⚠️ Cette action effacera TOUS les utilisateurs et données. Action irréversible.', () => {
          DB.resetAll();
          this.applySettings();
          Utils.toast('Application réinitialisée', 'success');
          // Force re-login
          window.location.reload();
        });
      }));
    },

    // ============ FORMULAIRES ============
    openTxForm(id) {
      const data = DB.currentData();
      const item = id ? DB.get('transactions', id) : { type: 'income', date: new Date().toISOString().split('T')[0], description: '', amount: '', category: '', notes: '' };
      const cats = data.categories;
      Utils.modal({
        title: id ? 'Modifier la transaction' : 'Nouvelle transaction',
        body: `
          <div class="form-grid">
            <div class="field"><label>Type *</label>
              <select id="f-type">
                <option value="income" ${item.type === 'income' ? 'selected' : ''}>Recette</option>
                <option value="expense" ${item.type === 'expense' ? 'selected' : ''}>Dépense</option>
              </select>
            </div>
            <div class="field"><label>Date *</label><input type="date" id="f-date" value="${item.date || ''}"></div>
            <div class="field"><label>Montant *</label><input type="number" id="f-amount" value="${item.amount || ''}" step="0.01" min="0"></div>
            <div class="field"><label>Catégorie *</label>
              <select id="f-category">
                <option value="">Choisir...</option>
                ${cats.map(c => `<option value="${Utils.escape(c.name)}" ${item.category === c.name ? 'selected' : ''}>${Utils.escape(c.name)}</option>`).join('')}
              </select>
            </div>
            <div class="field full"><label>Description *</label><input type="text" id="f-desc" value="${Utils.escape(item.description || '')}" placeholder="Ex: Vente produit X"></div>
            <div class="field full"><label>Notes</label><textarea id="f-notes" placeholder="Détails complémentaires...">${Utils.escape(item.notes || '')}</textarea></div>
          </div>
        `,
        okText: id ? 'Enregistrer' : 'Ajouter',
        onOk: () => {
          const obj = {
            type: document.getElementById('f-type').value,
            date: document.getElementById('f-date').value,
            amount: parseFloat(document.getElementById('f-amount').value) || 0,
            category: document.getElementById('f-category').value,
            description: document.getElementById('f-desc').value.trim(),
            notes: document.getElementById('f-notes').value.trim()
          };
          if (!obj.description || !obj.amount || !obj.category || !obj.date) {
            Utils.toast('Veuillez remplir les champs obligatoires', 'warning');
            return false;
          }
          if (id) { DB.update('transactions', id, obj); Utils.toast('Transaction modifiée', 'success'); }
          else { DB.add('transactions', obj); Utils.toast('Transaction ajoutée', 'success'); }
          this.rerender();
        }
      });
    },

    openBudgetForm(id) {
      const data = DB.currentData();
      const item = id ? DB.get('budgets', id) : { category: '', limit: '', period: 'month', palette: 'madagascar' };
      const cats = data.categories;
      const palettes = DB.BUDGET_PALETTES;
      const selectedPalette = item.palette || 'madagascar';

      Utils.modal({
        title: id ? 'Modifier le budget' : 'Nouveau budget',
        size: 'lg',
        body: `
          <div class="form-grid">
            <div class="field"><label>Catégorie *</label>
              <select id="f-category">
                <option value="">Choisir...</option>
                ${cats.map(c => `<option value="${Utils.escape(c.name)}" ${item.category === c.name ? 'selected' : ''}>${Utils.escape(c.name)}</option>`).join('')}
              </select>
            </div>
            <div class="field"><label>Limite *</label><input type="number" id="f-limit" value="${item.limit || ''}" step="0.01" min="0"></div>
            <div class="field"><label>Période *</label>
              <select id="f-period">
                <option value="week" ${item.period === 'week' ? 'selected' : ''}>Hebdomadaire</option>
                <option value="month" ${item.period === 'month' ? 'selected' : ''}>Mensuelle</option>
                <option value="year" ${item.period === 'year' ? 'selected' : ''}>Annuelle</option>
              </select>
            </div>
          </div>
          <div style="margin-top:18px">
            <label style="font-size:12px;font-weight:600;color:var(--text-soft);margin-bottom:8px;display:block">
              <i class="fa-solid fa-palette" style="color:var(--accent-purple)"></i> Palette de couleurs pour cette catégorie
            </label>
            <div class="palette-picker" id="palette-picker">
              ${Object.entries(palettes).map(([key, p]) => `
                <div class="palette-option ${key === selectedPalette ? 'selected' : ''}" data-palette="${key}">
                  <div class="palette-strip">
                    ${p.colors.map(c => `<span style="background:${c}"></span>`).join('')}
                  </div>
                  <div class="palette-name">${p.name}</div>
                </div>
              `).join('')}
            </div>
            <input type="hidden" id="f-palette" value="${selectedPalette}">
          </div>
        `,
        okText: id ? 'Enregistrer' : 'Ajouter',
        onOk: () => {
          const obj = {
            category: document.getElementById('f-category').value,
            limit: parseFloat(document.getElementById('f-limit').value) || 0,
            period: document.getElementById('f-period').value,
            palette: document.getElementById('f-palette').value || 'madagascar'
          };
          if (!obj.category || !obj.limit) { Utils.toast('Champs obligatoires', 'warning'); return false; }
          if (id) { DB.update('budgets', id, obj); Utils.toast('Budget modifié', 'success'); }
          else { DB.add('budgets', obj); Utils.toast('Budget créé', 'success'); }
          this.rerender();
        }
      });

      // Palette picker logic
      document.querySelectorAll('.palette-option').forEach(opt => {
        opt.addEventListener('click', () => {
          document.querySelectorAll('.palette-option').forEach(x => x.classList.remove('selected'));
          opt.classList.add('selected');
          document.getElementById('f-palette').value = opt.dataset.palette;
        });
      });
    },

    openInvoiceForm(id) {
      const data = DB.currentData();
      const s = DB.state.settings;
      const item = id ? DB.get('invoices', id) : {
        number: 'F-' + Date.now().toString().slice(-6),
        date: new Date().toISOString().split('T')[0],
        dueDate: '',
        type: 'income',
        clientName: '',
        clientAddress: '',
        clientPhone: '',
        items: [{ desc: '', qty: 1, price: 0 }],
        amountHT: 0,
        taxRate: s.taxRate || 20,
        status: 'pending',
        notes: ''
      };

      const renderItems = (items) => items.map((it, idx) => `
        <div class="inv-item-row" data-idx="${idx}" style="display:grid;grid-template-columns:1fr 80px 120px 36px;gap:8px;margin-bottom:6px">
          <input type="text" class="inv-desc" placeholder="Description" value="${Utils.escape(it.desc || '')}">
          <input type="number" class="inv-qty" placeholder="Qté" value="${it.qty || 1}" min="0" step="0.01">
          <input type="number" class="inv-price" placeholder="P.U." value="${it.price || 0}" min="0" step="0.01">
          <button class="btn-icon delete" data-remove-item="${idx}"><i class="fa-solid fa-xmark"></i></button>
        </div>`).join('');

      Utils.modal({
        title: id ? 'Modifier la facture' : 'Nouvelle facture',
        size: 'lg',
        body: `
          <div class="form-grid">
            <div class="field"><label>N° Facture *</label><input type="text" id="f-number" value="${Utils.escape(item.number)}"></div>
            <div class="field"><label>Type *</label>
              <select id="f-type">
                <option value="income" ${item.type === 'income' ? 'selected' : ''}>Recette (vente)</option>
                <option value="expense" ${item.type === 'expense' ? 'selected' : ''}>Dépense (achat)</option>
              </select>
            </div>
            <div class="field"><label>Date émission *</label><input type="date" id="f-date" value="${item.date || ''}"></div>
            <div class="field"><label>Échéance</label><input type="date" id="f-due" value="${item.dueDate || ''}"></div>
            <div class="field"><label>Statut</label>
              <select id="f-status">
                <option value="pending" ${item.status === 'pending' ? 'selected' : ''}>En attente</option>
                <option value="paid" ${item.status === 'paid' ? 'selected' : ''}>Payée</option>
                <option value="overdue" ${item.status === 'overdue' ? 'selected' : ''}>En retard</option>
              </select>
            </div>
            <div class="field"><label>TVA (%)</label><input type="number" id="f-tva" value="${item.taxRate || 20}" min="0" step="0.1"></div>
            <div class="field full"><label>Client / Fournisseur *</label><input type="text" id="f-client" value="${Utils.escape(item.clientName || '')}"></div>
            <div class="field full"><label>Adresse</label><input type="text" id="f-address" value="${Utils.escape(item.clientAddress || '')}"></div>
            <div class="field"><label>Téléphone</label><input type="text" id="f-phone" value="${Utils.escape(item.clientPhone || '')}"></div>
          </div>
          <div style="margin-top:18px">
            <label style="font-size:12px;font-weight:600;color:var(--text-soft);margin-bottom:8px;display:block">Lignes de la facture</label>
            <div id="inv-items">${renderItems(item.items || [{ desc: '', qty: 1, price: 0 }])}</div>
            <button class="btn btn-ghost btn-sm" id="add-item-btn"><i class="fa-solid fa-plus"></i> Ajouter une ligne</button>
            <div id="inv-totals" style="margin-top:14px;padding:12px;background:var(--bg-soft);border-radius:10px"></div>
          </div>
          <div class="field full" style="margin-top:14px"><label>Notes</label><textarea id="f-notes">${Utils.escape(item.notes || '')}</textarea></div>
        `,
        okText: id ? 'Enregistrer' : 'Créer',
        onOk: () => {
          const items = [];
          document.querySelectorAll('.inv-item-row').forEach(r => {
            const desc = r.querySelector('.inv-desc').value.trim();
            const qty = parseFloat(r.querySelector('.inv-qty').value) || 0;
            const price = parseFloat(r.querySelector('.inv-price').value) || 0;
            if (desc) items.push({ desc, qty, price });
          });
          const amountHT = items.reduce((s, i) => s + i.qty * i.price, 0);
          const obj = {
            number: document.getElementById('f-number').value.trim(),
            type: document.getElementById('f-type').value,
            date: document.getElementById('f-date').value,
            dueDate: document.getElementById('f-due').value,
            status: document.getElementById('f-status').value,
            taxRate: parseFloat(document.getElementById('f-tva').value) || 0,
            clientName: document.getElementById('f-client').value.trim(),
            clientAddress: document.getElementById('f-address').value.trim(),
            clientPhone: document.getElementById('f-phone').value.trim(),
            items,
            amountHT,
            notes: document.getElementById('f-notes').value.trim()
          };
          if (!obj.number || !obj.clientName || !items.length || !obj.date) { Utils.toast('Champs obligatoires manquants', 'warning'); return false; }
          if (id) { DB.update('invoices', id, obj); Utils.toast('Facture modifiée', 'success'); }
          else { DB.add('invoices', obj); Utils.toast('Facture créée', 'success'); }
          this.rerender();
        }
      });

      const updateTotals = () => {
        let ht = 0;
        document.querySelectorAll('.inv-item-row').forEach(r => {
          ht += (parseFloat(r.querySelector('.inv-qty').value) || 0) * (parseFloat(r.querySelector('.inv-price').value) || 0);
        });
        const tva = ht * ((parseFloat(document.getElementById('f-tva').value) || 0) / 100);
        const totals = document.getElementById('inv-totals');
        if (totals) totals.innerHTML = `
          <div style="display:flex;justify-content:space-between;margin-bottom:4px"><span class="text-soft">Total HT:</span><strong>${Utils.formatCurrency(ht)}</strong></div>
          <div style="display:flex;justify-content:space-between;margin-bottom:4px"><span class="text-soft">TVA:</span><strong>${Utils.formatCurrency(tva)}</strong></div>
          <div style="display:flex;justify-content:space-between;padding-top:8px;border-top:1px solid var(--border);font-size:15px"><span class="fw-700">Total TTC:</span><strong style="color:var(--primary)">${Utils.formatCurrency(ht + tva)}</strong></div>
        `;
      };

      const refreshItems = () => {
        const items = [];
        document.querySelectorAll('.inv-item-row').forEach(r => {
          items.push({ desc: r.querySelector('.inv-desc').value, qty: r.querySelector('.inv-qty').value, price: r.querySelector('.inv-price').value });
        });
        items.push({ desc: '', qty: 1, price: 0 });
        document.getElementById('inv-items').innerHTML = renderItems(items);
        bindItems();
      };
      const removeItem = (idx) => {
        const items = [];
        document.querySelectorAll('.inv-item-row').forEach((r, i) => {
          if (i !== idx) items.push({ desc: r.querySelector('.inv-desc').value, qty: r.querySelector('.inv-qty').value, price: r.querySelector('.inv-price').value });
        });
        if (items.length === 0) items.push({ desc: '', qty: 1, price: 0 });
        document.getElementById('inv-items').innerHTML = renderItems(items);
        bindItems();
      };
      const bindItems = () => {
        document.querySelectorAll('.inv-item-row input').forEach(i => i.addEventListener('input', updateTotals));
        document.querySelectorAll('[data-remove-item]').forEach(b => b.addEventListener('click', () => removeItem(parseInt(b.dataset.removeItem))));
        updateTotals();
      };

      bindItems();
      document.getElementById('add-item-btn').addEventListener('click', refreshItems);
      document.getElementById('f-tva').addEventListener('input', updateTotals);
    },

    openGoalForm(id) {
      const item = id ? DB.get('goals', id) : { name: '', target: '', current: 0, deadline: '', color: '#1e40af', icon: 'fa-bullseye' };
      const icons = ['fa-bullseye', 'fa-piggy-bank', 'fa-house', 'fa-car', 'fa-plane', 'fa-graduation-cap', 'fa-heart', 'fa-trophy', 'fa-rocket', 'fa-gem'];
      Utils.modal({
        title: id ? 'Modifier l\'objectif' : 'Nouvel objectif',
        body: `
          <div class="form-grid">
            <div class="field full"><label>Nom *</label><input type="text" id="f-name" value="${Utils.escape(item.name)}" placeholder="Ex: Épargne voiture"></div>
            <div class="field"><label>Montant cible *</label><input type="number" id="f-target" value="${item.target || ''}" min="0" step="0.01"></div>
            <div class="field"><label>Montant actuel</label><input type="number" id="f-current" value="${item.current || 0}" min="0" step="0.01"></div>
            <div class="field"><label>Échéance</label><input type="date" id="f-deadline" value="${item.deadline || ''}"></div>
            <div class="field"><label>Couleur</label><input type="color" id="f-color" value="${item.color || '#1e40af'}"></div>
            <div class="field full"><label>Icône</label>
              <div style="display:flex;flex-wrap:wrap;gap:6px">
                ${icons.map(ic => `<button type="button" class="btn-icon" data-icon="${ic}" style="background:${item.icon === ic ? 'var(--primary)' : 'var(--bg-soft)'};color:${item.icon === ic ? '#fff' : 'var(--text)'}"><i class="fa-solid ${ic}"></i></button>`).join('')}
              </div>
              <input type="hidden" id="f-icon" value="${item.icon || 'fa-bullseye'}">
            </div>
          </div>
        `,
        okText: id ? 'Enregistrer' : 'Ajouter',
        onOk: () => {
          const obj = {
            name: document.getElementById('f-name').value.trim(),
            target: parseFloat(document.getElementById('f-target').value) || 0,
            current: parseFloat(document.getElementById('f-current').value) || 0,
            deadline: document.getElementById('f-deadline').value,
            color: document.getElementById('f-color').value,
            icon: document.getElementById('f-icon').value
          };
          if (!obj.name || !obj.target) { Utils.toast('Champs obligatoires', 'warning'); return false; }
          if (id) { DB.update('goals', id, obj); Utils.toast('Objectif modifié', 'success'); }
          else { DB.add('goals', obj); Utils.toast('Objectif créé', 'success'); }
          this.rerender();
        }
      });
      document.querySelectorAll('[data-icon]').forEach(b => b.addEventListener('click', () => {
        document.getElementById('f-icon').value = b.dataset.icon;
        document.querySelectorAll('[data-icon]').forEach(x => { x.style.background = 'var(--bg-soft)'; x.style.color = 'var(--text)'; });
        b.style.background = 'var(--primary)'; b.style.color = '#fff';
      }));
    },

    openAlertForm(id) {
      const item = id ? DB.get('alerts', id) : { title: '', message: '', type: 'info', date: new Date().toISOString() };
      Utils.modal({
        title: id ? 'Modifier l\'alerte' : 'Nouvelle alerte',
        body: `
          <div class="form-grid">
            <div class="field full"><label>Titre *</label><input type="text" id="f-title" value="${Utils.escape(item.title)}"></div>
            <div class="field full"><label>Message *</label><textarea id="f-message">${Utils.escape(item.message)}</textarea></div>
            <div class="field"><label>Type</label>
              <select id="f-type">
                <option value="info" ${item.type === 'info' ? 'selected' : ''}>Information</option>
                <option value="warning" ${item.type === 'warning' ? 'selected' : ''}>Avertissement</option>
                <option value="danger" ${item.type === 'danger' ? 'selected' : ''}>Critique</option>
              </select>
            </div>
          </div>
        `,
        okText: id ? 'Enregistrer' : 'Ajouter',
        onOk: () => {
          const obj = {
            title: document.getElementById('f-title').value.trim(),
            message: document.getElementById('f-message').value.trim(),
            type: document.getElementById('f-type').value,
            date: item.date
          };
          if (!obj.title || !obj.message) { Utils.toast('Champs obligatoires', 'warning'); return false; }
          if (id) { DB.update('alerts', id, obj); Utils.toast('Alerte modifiée', 'success'); }
          else { DB.add('alerts', obj); Utils.toast('Alerte créée', 'success'); }
          this.rerender();
        }
      });
    },

    openUserForm(id) {
      const isAdmin = DB.isAdmin();
      const item = id ? DB.state.users.find(u => u.id === id) : { name: '', role: 'Utilisateur', email: '', avatar: null, isAdmin: false, pin: '' };
      const isSelf = id && id === DB.currentUser().id;
      // Seul l'admin peut modifier d'autres utilisateurs ; un non-admin peut éditer son propre compte (nom, email, avatar, pwd, pin)
      if (id && !isAdmin && !isSelf) {
        Utils.toast('Vous n\'avez pas la permission de modifier cet utilisateur', 'warning');
        return;
      }

      Utils.modal({
        title: id ? 'Modifier l\'utilisateur' : 'Nouvel utilisateur',
        size: 'lg',
        body: `
          <div style="text-align:center;margin-bottom:18px">
            <div style="width:90px;height:90px;border-radius:50%;background:linear-gradient(135deg,var(--primary),var(--accent-green));color:#fff;display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:800;margin:0 auto;overflow:hidden" id="user-avatar-preview">
              ${item.avatar ? `<img src="${item.avatar}" style="width:100%;height:100%;object-fit:cover"/>` : Utils.escape(Utils.initials(item.name || 'U'))}
            </div>
            <input type="file" id="user-avatar-file" accept="image/*" style="display:none">
            <button class="btn btn-ghost btn-sm" style="margin-top:10px" onclick="document.getElementById('user-avatar-file').click()"><i class="fa-solid fa-upload"></i> Photo de profil</button>
            <input type="hidden" id="f-avatar" value="${item.avatar || ''}">
          </div>
          <div class="form-grid">
            <div class="field full"><label>Nom *</label><input type="text" id="f-name" value="${Utils.escape(item.name)}" placeholder="Nom complet"></div>
            <div class="field"><label>Rôle</label><input type="text" id="f-role" value="${Utils.escape(item.role)}" ${!isAdmin ? 'readonly' : ''} placeholder="Utilisateur"></div>
            <div class="field"><label>Email</label><input type="email" id="f-email" value="${Utils.escape(item.email || '')}"></div>
            ${isAdmin ? `
            <div class="field full" style="background:linear-gradient(135deg,rgba(30,64,175,.05),rgba(147,51,234,.05));padding:12px;border-radius:10px;border:1px solid var(--border)">
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:600">
                <input type="checkbox" id="f-isadmin" ${item.isAdmin ? 'checked' : ''}>
                <i class="fa-solid fa-crown" style="color:#f59e0b"></i> Rôle administrateur (accès complet)
              </label>
            </div>` : '<input type="hidden" id="f-isadmin" value="' + (item.isAdmin ? 'on' : '') + '">'}
          </div>

          <div style="margin-top:18px;padding:14px;background:var(--bg-soft);border-radius:12px;border:1px solid var(--border)">
            <h4 style="font-size:13px;font-weight:700;margin-bottom:10px;display:flex;align-items:center;gap:6px"><i class="fa-solid fa-shield-halved" style="color:var(--success)"></i> Identifiants de connexion</h4>
            <div class="form-grid">
              <div class="field"><label>Code PIN (4 chiffres) ${id ? '' : '*'}</label>
                <input type="text" id="f-pin" value="${item.pin || ''}" maxlength="4" pattern="[0-9]{4}" inputmode="numeric" placeholder="${id ? 'Laisser vide pour conserver' : '0000'}">
              </div>
              <div class="field"><label>Mot de passe ${id ? '' : '*'}</label>
                <input type="password" id="f-password" placeholder="${id ? 'Laisser vide pour conserver' : 'Min. 4 caractères'}" autocomplete="new-password">
              </div>
            </div>
            <small class="text-muted text-sm" style="margin-top:8px;display:block"><i class="fa-solid fa-circle-info"></i> Ces identifiants permettront à l'utilisateur de se connecter.</small>
          </div>
        `,
        okText: id ? 'Enregistrer' : 'Créer',
        onOk: () => {
          const name = document.getElementById('f-name').value.trim();
          const role = document.getElementById('f-role').value.trim() || 'Utilisateur';
          const email = document.getElementById('f-email').value.trim();
          const avatar = document.getElementById('f-avatar').value || null;
          const pin = document.getElementById('f-pin').value.trim();
          const password = document.getElementById('f-password').value;
          const adminEl = document.getElementById('f-isadmin');
          const isAdminFlag = adminEl ? (adminEl.type === 'checkbox' ? adminEl.checked : adminEl.value === 'on' || item.isAdmin) : item.isAdmin;

          if (!name) { Utils.toast('Le nom est obligatoire', 'warning'); return false; }

          // Validation PIN
          if (pin && !/^\d{4}$/.test(pin)) {
            Utils.toast('Le PIN doit comporter exactement 4 chiffres', 'warning');
            return false;
          }
          // Validation mot de passe
          if (password && password.length < 4) {
            Utils.toast('Le mot de passe doit comporter au moins 4 caractères', 'warning');
            return false;
          }
          // À la création, PIN et mot de passe sont obligatoires
          if (!id) {
            if (!pin) { Utils.toast('PIN obligatoire pour un nouvel utilisateur', 'warning'); return false; }
            if (!password) { Utils.toast('Mot de passe obligatoire pour un nouvel utilisateur', 'warning'); return false; }
            // Vérifier que le PIN n'existe pas déjà
            if (DB.state.users.some(u => u.pin === pin)) {
              Utils.toast('Ce code PIN est déjà utilisé. Choisissez-en un autre.', 'warning');
              return false;
            }
          } else if (pin) {
            // Vérifier que le PIN n'existe pas déjà (sauf pour l'utilisateur en cours d'édition)
            if (DB.state.users.some(u => u.pin === pin && u.id !== id)) {
              Utils.toast('Ce code PIN est déjà utilisé par un autre utilisateur.', 'warning');
              return false;
            }
          }

          const obj = { name, role, email, avatar };
          if (isAdmin) obj.isAdmin = isAdminFlag;
          if (pin) obj.pin = pin;
          if (password) obj.password = password;

          if (id) { DB.updateUser(id, obj); Utils.toast('Utilisateur modifié', 'success'); }
          else { DB.addUser(obj); Utils.toast('Utilisateur créé avec succès', 'success'); }
          this.renderShell(); this.navigate('settings');
        }
      });
      // Avatar file
      const file = document.getElementById('user-avatar-file');
      if (file) file.addEventListener('change', async e => {
        const f = e.target.files[0]; if (!f) return;
        if (f.size > 2 * 1024 * 1024) return Utils.toast('Image trop volumineuse (max 2 Mo)', 'warning');
        const data = await Utils.readFileAsDataURL(f);
        document.getElementById('f-avatar').value = data;
        document.getElementById('user-avatar-preview').innerHTML = `<img src="${data}" style="width:100%;height:100%;object-fit:cover"/>`;
      });
      // PIN: limit to digits
      const pinInput = document.getElementById('f-pin');
      if (pinInput) pinInput.addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); });
    },

    openChangeCredentialsForm() {
      const user = DB.currentUser();
      Utils.modal({
        title: 'Changer mes identifiants',
        body: `
          <div style="padding:12px;background:rgba(14,165,233,.1);border:1px solid rgba(14,165,233,.2);border-radius:10px;margin-bottom:14px;font-size:12px;color:var(--text-soft)">
            <i class="fa-solid fa-circle-info" style="color:var(--info)"></i> Pour des raisons de sécurité, vous devez confirmer votre mot de passe actuel.
          </div>
          <div class="form-grid">
            <div class="field full"><label><i class="fa-solid fa-lock"></i> Mot de passe actuel *</label>
              <input type="password" id="f-current-pwd" placeholder="Saisissez votre mot de passe actuel" autocomplete="current-password">
            </div>
            <div class="field"><label><i class="fa-solid fa-hashtag"></i> Nouveau PIN (4 chiffres)</label>
              <input type="text" id="f-new-pin" value="${user.pin || ''}" maxlength="4" pattern="[0-9]{4}" inputmode="numeric" placeholder="0000">
            </div>
            <div class="field"><label><i class="fa-solid fa-key"></i> Nouveau mot de passe</label>
              <input type="password" id="f-new-pwd" placeholder="Laisser vide pour conserver" autocomplete="new-password">
            </div>
          </div>
        `,
        okText: 'Enregistrer',
        onOk: () => {
          const currentPwd = document.getElementById('f-current-pwd').value;
          const newPin = document.getElementById('f-new-pin').value.trim();
          const newPwd = document.getElementById('f-new-pwd').value;

          if (DB.hashPassword(currentPwd) !== user.passwordHash) {
            Utils.toast('Mot de passe actuel incorrect', 'error');
            return false;
          }
          if (newPin && !/^\d{4}$/.test(newPin)) {
            Utils.toast('Le PIN doit comporter 4 chiffres', 'warning');
            return false;
          }
          if (newPwd && newPwd.length < 4) {
            Utils.toast('Le mot de passe doit comporter au moins 4 caractères', 'warning');
            return false;
          }
          if (newPin && DB.state.users.some(u => u.pin === newPin && u.id !== user.id)) {
            Utils.toast('Ce code PIN est déjà utilisé par un autre utilisateur.', 'warning');
            return false;
          }

          const patch = {};
          if (newPin) patch.pin = newPin;
          if (newPwd) patch.password = newPwd;
          if (Object.keys(patch).length === 0) {
            Utils.toast('Aucun changement effectué', 'info');
            return;
          }
          DB.updateUser(user.id, patch);
          Utils.toast('Identifiants mis à jour avec succès', 'success');
        }
      });
      const pinInput = document.getElementById('f-new-pin');
      if (pinInput) pinInput.addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); });
    },

    openUserSwitcher() {
      const users = DB.state.users;
      const current = DB.currentUser();
      const isAdmin = DB.isAdmin();
      // Si l'auth est activée, l'utilisateur doit se déconnecter pour changer
      if (DB.state.settings.authEnabled) {
        Utils.modal({
          title: 'Profil de l\'utilisateur',
          body: `
            <div style="text-align:center;padding:14px">
              <div style="width:90px;height:90px;border-radius:50%;background:linear-gradient(135deg,var(--primary),var(--accent-green));color:#fff;display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:800;margin:0 auto;overflow:hidden">
                ${current.avatar ? `<img src="${current.avatar}" style="width:100%;height:100%;object-fit:cover"/>` : Utils.initials(current.name)}
              </div>
              <h3 style="margin-top:12px;font-size:18px">${Utils.escape(current.name)}</h3>
              <div style="margin-top:6px">
                ${current.isAdmin ? '<span class="tag-admin"><i class="fa-solid fa-crown"></i> Administrateur</span>' : `<span class="tag tag-primary">${Utils.escape(current.role)}</span>`}
              </div>
              ${current.email ? `<div style="margin-top:8px;font-size:12px;color:var(--text-soft)"><i class="fa-solid fa-envelope"></i> ${Utils.escape(current.email)}</div>` : ''}
            </div>
            <div style="display:grid;gap:8px;margin-top:14px">
              <button class="btn btn-ghost" data-action="open-credentials-from-modal"><i class="fa-solid fa-key"></i> Changer mon PIN / mot de passe</button>
              <button class="btn btn-danger" data-action="logout-from-modal"><i class="fa-solid fa-arrow-right-from-bracket"></i> Se déconnecter</button>
            </div>
          `,
          footer: false
        });
        document.querySelectorAll('[data-action="logout-from-modal"]').forEach(b => b.addEventListener('click', () => {
          Auth.logoutAndReload();
        }));
        document.querySelectorAll('[data-action="open-credentials-from-modal"]').forEach(b => b.addEventListener('click', () => {
          document.getElementById('modal-root').innerHTML = '';
          this.openChangeCredentialsForm();
        }));
        return;
      }
      // Sinon comportement classique
      Utils.modal({
        title: 'Changer d\'utilisateur',
        body: `
          <div style="display:grid;gap:10px">
            ${users.map(u => `
              <div style="display:flex;align-items:center;gap:12px;padding:12px;border:1px solid ${u.id === current.id ? 'var(--primary)' : 'var(--border)'};border-radius:12px;cursor:pointer;background:${u.id === current.id ? 'rgba(30,64,175,.06)' : 'var(--bg-card)'}" data-switch="${u.id}">
                <div style="width:42px;height:42px;border-radius:50%;background:linear-gradient(135deg,var(--primary),var(--accent-green));color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;overflow:hidden">
                  ${u.avatar ? `<img src="${u.avatar}" style="width:100%;height:100%;object-fit:cover"/>` : Utils.initials(u.name)}
                </div>
                <div style="flex:1">
                  <div style="font-weight:700">${Utils.escape(u.name)} ${u.isAdmin ? '<i class="fa-solid fa-crown" style="color:#f59e0b;font-size:11px"></i>' : ''}</div>
                  <div style="font-size:11px;color:var(--text-muted)">${Utils.escape(u.role)}</div>
                </div>
                ${u.id === current.id ? '<span class="tag tag-primary">Actif</span>' : '<i class="fa-solid fa-arrow-right" style="color:var(--text-muted)"></i>'}
              </div>`).join('')}
          </div>
        `,
        footer: false
      });
      document.querySelectorAll('[data-switch]').forEach(el => el.addEventListener('click', () => {
        DB.switchUser(el.dataset.switch);
        document.getElementById('modal-root').innerHTML = '';
        Utils.toast('Utilisateur changé', 'success');
        this.renderShell(); this.navigate(this.currentSection);
      }));
    },

    deleteItem(entity, id) {
      Utils.confirm('Cette action est irréversible. Voulez-vous vraiment supprimer cet élément ?', () => {
        DB.remove(entity, id);
        Utils.toast('Élément supprimé', 'success');
        this.rerender();
      });
    },

    // ============ EXPORTS ============
    handleExport(section, type) {
      try {
        const d = DB.currentData();
        let title = '', headers = [], rows = [], htmlTable = '';

        switch (section) {
          case 'transactions': {
            title = 'Liste des transactions';
            headers = ['Date', 'Description', 'Catégorie', 'Type', 'Montant'];
            const list = d.transactions.slice().sort((a, b) => new Date(b.date) - new Date(a.date));
            rows = list.map(t => [Utils.formatDate(t.date), t.description, t.category, t.type === 'income' ? 'Recette' : 'Dépense', Utils.formatCurrency(t.amount)]);
            htmlTable = this._htmlTable(headers, rows);
            break;
          }
          case 'budget': {
            title = 'Budgets';
            headers = ['Catégorie', 'Limite', 'Période', 'Dépensé', '% Utilisé', 'Palette'];
            rows = d.budgets.map(b => {
              const spent = d.transactions.filter(t => t.type === 'expense' && t.category === b.category && Utils.inRange(t.date, b.period || 'month')).reduce((s, t) => s + Number(t.amount || 0), 0);
              const pct = b.limit > 0 ? ((spent / b.limit) * 100).toFixed(1) : '0';
              const pal = DB.BUDGET_PALETTES[b.palette || 'madagascar'].name;
              return [b.category, Utils.formatCurrency(b.limit), b.period, Utils.formatCurrency(spent), pct + ' %', pal];
            });
            htmlTable = this._htmlTable(headers, rows);
            break;
          }
          case 'invoices': {
            title = 'Liste des factures';
            headers = ['N°', 'Date', 'Type', 'Client', 'HT', 'TVA', 'TTC', 'Statut'];
            rows = d.invoices.map(i => {
              const ht = Number(i.amountHT || 0);
              const tva = ht * (Number(i.taxRate || 0) / 100);
              return [i.number, Utils.formatDate(i.date), i.type === 'income' ? 'Recette' : 'Dépense', i.clientName, Utils.formatCurrency(ht), Utils.formatCurrency(tva), Utils.formatCurrency(ht + tva), i.status];
            });
            htmlTable = this._htmlTable(headers, rows);
            break;
          }
          case 'analytics': {
            title = 'Analyses globales';
            const tx = d.transactions;
            const income = tx.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
            const expense = tx.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
            headers = ['Indicateur', 'Valeur'];
            rows = [
              ['Recettes totales', Utils.formatCurrency(income)],
              ['Dépenses totales', Utils.formatCurrency(expense)],
              ['Bénéfice net', Utils.formatCurrency(income - expense)],
              ['Nombre de transactions', tx.length],
              ['Factures', d.invoices.length],
              ['Budgets', d.budgets.length],
              ['Objectifs', d.goals.length]
            ];
            htmlTable = this._htmlTable(headers, rows);
            break;
          }
          case 'goals': {
            title = 'Objectifs financiers';
            headers = ['Nom', 'Cible', 'Actuel', 'Restant', 'Progression', 'Échéance'];
            rows = d.goals.map(g => {
              const pct = g.target > 0 ? ((Number(g.current || 0) / Number(g.target)) * 100).toFixed(1) : '0';
              return [g.name, Utils.formatCurrency(g.target), Utils.formatCurrency(g.current || 0), Utils.formatCurrency(Math.max(0, Number(g.target) - Number(g.current || 0))), pct + ' %', g.deadline ? Utils.formatDate(g.deadline) : '-'];
            });
            htmlTable = this._htmlTable(headers, rows);
            break;
          }
          case 'journal': {
            title = 'Journal des opérations';
            headers = ['Date / Heure', 'Action', 'Entité', 'Résumé'];
            rows = (d.journal || []).map(j => [Utils.formatDate(j.date, 'full'), j.action, j.entity, j.summary]);
            htmlTable = this._htmlTable(headers, rows);
            break;
          }
        }

        if (rows.length === 0) {
          Utils.toast('Aucune donnée à exporter', 'warning');
          return;
        }

        const filename = `${section}-${new Date().toISOString().split('T')[0]}`;

        if (type === 'pdf') {
          Utils.exportPDF({ title, headers, rows, filename: filename + '.pdf' });
          Utils.toast('PDF exporté avec succès', 'success');
        } else if (type === 'csv') {
          Utils.exportCSV(filename + '.csv', rows, headers);
          Utils.toast('CSV exporté avec succès', 'success');
        } else if (type === 'print') {
          Utils.printSection(htmlTable, title);
        }
      } catch (e) {
        console.error(e);
        Utils.toast('Erreur lors de l\'export: ' + e.message, 'error');
      }
    },

    _htmlTable(headers, rows) {
      return `<table><thead><tr>${headers.map(h => `<th>${Utils.escape(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${Utils.escape(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    },

    invoicePDF(id) {
      const inv = DB.get('invoices', id);
      if (!inv) return;
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF('p', 'mm', 'a4');
      const pw = doc.internal.pageSize.getWidth();
      const s = DB.state.settings;

      doc.setFillColor(30, 64, 175);
      doc.rect(0, 0, pw, 35, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(20);
      doc.setFont(undefined, 'bold');
      doc.text(s.companyName || 'MADA FINANCE', 14, 15);
      doc.setFontSize(9);
      doc.setFont(undefined, 'normal');
      if (s.companyAddress) doc.text(s.companyAddress, 14, 22);
      if (s.companyPhone) doc.text('Tél: ' + s.companyPhone, 14, 27);
      if (s.companyEmail) doc.text('Email: ' + s.companyEmail, 14, 32);

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(22);
      doc.setFont(undefined, 'bold');
      doc.text('FACTURE', pw - 14, 15, { align: 'right' });
      doc.setFontSize(11);
      doc.text('N° ' + inv.number, pw - 14, 22, { align: 'right' });
      doc.setFontSize(9);
      doc.text('Date: ' + Utils.formatDate(inv.date), pw - 14, 28, { align: 'right' });

      doc.setTextColor(15, 23, 42);
      doc.setFillColor(248, 250, 252);
      doc.rect(14, 45, pw - 28, 28, 'F');
      doc.setFontSize(9);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(100, 116, 139);
      doc.text(inv.type === 'income' ? 'FACTURÉ À' : 'FOURNISSEUR', 18, 51);
      doc.setFontSize(11);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(inv.clientName || '-', 18, 58);
      doc.setFontSize(9);
      doc.setFont(undefined, 'normal');
      doc.setTextColor(100, 116, 139);
      if (inv.clientAddress) doc.text(inv.clientAddress, 18, 64);
      if (inv.clientPhone) doc.text('Tél: ' + inv.clientPhone, 18, 69);

      if (inv.dueDate) {
        doc.setTextColor(15, 23, 42);
        doc.text('Échéance: ' + Utils.formatDate(inv.dueDate), pw - 18, 64, { align: 'right' });
      }

      const ht = Number(inv.amountHT || 0);
      const tva = ht * (Number(inv.taxRate || 0) / 100);
      const ttc = ht + tva;

      doc.autoTable({
        startY: 82,
        head: [['Description', 'Qté', 'P.U.', 'Total']],
        body: (inv.items || []).map(it => [it.desc, Utils.formatNumber(it.qty), Utils.formatCurrency(it.price), Utils.formatCurrency(it.qty * it.price)]),
        theme: 'striped',
        headStyles: { fillColor: [30, 64, 175], textColor: 255, fontStyle: 'bold' },
        columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } }
      });

      const finalY = doc.lastAutoTable.finalY + 8;
      const xT = pw - 80;
      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.text('Total HT:', xT, finalY);
      doc.setTextColor(15, 23, 42);
      doc.text(Utils.formatCurrency(ht), pw - 18, finalY, { align: 'right' });
      doc.setTextColor(100, 116, 139);
      doc.text(`TVA (${inv.taxRate || 0}%):`, xT, finalY + 6);
      doc.setTextColor(15, 23, 42);
      doc.text(Utils.formatCurrency(tva), pw - 18, finalY + 6, { align: 'right' });

      doc.setFillColor(30, 64, 175);
      doc.rect(xT - 4, finalY + 10, pw - xT - 14, 9, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(12);
      doc.setFont(undefined, 'bold');
      doc.text('Total TTC:', xT, finalY + 16);
      doc.text(Utils.formatCurrency(ttc), pw - 18, finalY + 16, { align: 'right' });

      doc.setFont(undefined, 'normal');
      doc.setFontSize(9);
      const stColor = inv.status === 'paid' ? [22, 163, 74] : inv.status === 'overdue' ? [220, 38, 38] : [245, 158, 11];
      doc.setTextColor(...stColor);
      doc.text('Statut: ' + (inv.status === 'paid' ? 'PAYÉE' : inv.status === 'overdue' ? 'EN RETARD' : 'EN ATTENTE'), 14, finalY + 16);

      if (inv.notes) {
        doc.setTextColor(100, 116, 139);
        doc.setFontSize(9);
        doc.text('Notes: ' + inv.notes, 14, finalY + 28, { maxWidth: pw - 28 });
      }

      const ph = doc.internal.pageSize.getHeight();
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(`${s.companyNIF ? 'NIF: ' + s.companyNIF : ''}  ${s.companyStat ? 'STAT: ' + s.companyStat : ''}`, pw / 2, ph - 12, { align: 'center' });
      doc.text('Document généré par MADA FINANCE', pw / 2, ph - 7, { align: 'center' });

      doc.save(`facture-${inv.number}.pdf`);
      Utils.toast('Facture PDF générée', 'success');
    },

    exportFullPDF() {
      const d = DB.currentData();
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF('p', 'mm', 'a4');
      const pw = doc.internal.pageSize.getWidth();

      doc.setFillColor(30, 64, 175);
      doc.rect(0, 0, pw, 80, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(28);
      doc.setFont(undefined, 'bold');
      doc.text('MADA FINANCE', pw / 2, 35, { align: 'center' });
      doc.setFontSize(14);
      doc.setFont(undefined, 'normal');
      doc.text('Rapport financier complet', pw / 2, 48, { align: 'center' });
      doc.setFontSize(10);
      doc.text(Utils.formatDate(new Date(), 'full'), pw / 2, 58, { align: 'center' });
      doc.text(DB.currentUser().name, pw / 2, 66, { align: 'center' });

      const income = d.transactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
      const expense = d.transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(16);
      doc.setFont(undefined, 'bold');
      doc.text('Synthèse', 14, 100);
      doc.autoTable({
        startY: 105,
        body: [
          ['Recettes totales', Utils.formatCurrency(income)],
          ['Dépenses totales', Utils.formatCurrency(expense)],
          ['Bénéfice net', Utils.formatCurrency(income - expense)],
          ['Transactions', d.transactions.length],
          ['Factures', d.invoices.length],
          ['Budgets', d.budgets.length],
          ['Objectifs', d.goals.length]
        ],
        theme: 'plain',
        styles: { fontSize: 11 }
      });

      if (d.transactions.length > 0) {
        doc.addPage();
        doc.setFontSize(16);
        doc.setFont(undefined, 'bold');
        doc.text('Transactions', 14, 20);
        doc.autoTable({
          startY: 26,
          head: [['Date', 'Description', 'Catégorie', 'Type', 'Montant']],
          body: d.transactions.slice().sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 200).map(t => [Utils.formatDate(t.date), t.description, t.category, t.type === 'income' ? 'Recette' : 'Dépense', Utils.formatCurrency(t.amount)]),
          headStyles: { fillColor: [30, 64, 175] },
          styles: { fontSize: 8 }
        });
      }

      if (d.invoices.length > 0) {
        doc.addPage();
        doc.setFontSize(16);
        doc.setFont(undefined, 'bold');
        doc.text('Factures', 14, 20);
        doc.autoTable({
          startY: 26,
          head: [['N°', 'Date', 'Client', 'TTC', 'Statut']],
          body: d.invoices.map(i => {
            const ht = Number(i.amountHT || 0); const tva = ht * (Number(i.taxRate || 0) / 100);
            return [i.number, Utils.formatDate(i.date), i.clientName, Utils.formatCurrency(ht + tva), i.status];
          }),
          headStyles: { fillColor: [220, 38, 38] },
          styles: { fontSize: 9 }
        });
      }

      doc.save(`mada-finance-rapport-${new Date().toISOString().split('T')[0]}.pdf`);
      Utils.toast('Rapport complet généré', 'success');
    }
  };

  global.App = App;

  document.addEventListener('DOMContentLoaded', () => App.boot());
})(window);
