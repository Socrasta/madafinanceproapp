/* ===== MADA FINANCE — Assistant IA Local (Performance optimisée) ===== */
(function (global) {
  'use strict';

  /**
   * Assistant IA 100% local — moteur d'analyse financière intelligent
   * Pas de dépendance externe, pas de clé API, temps de réponse instantané.
   * Capable de :
   *  - Analyser les finances (revenus / dépenses / solde / tendances)
   *  - Identifier les top catégories de dépenses
   *  - Calculer des indicateurs (épargne, ratio, projection)
   *  - Donner des conseils contextualisés
   *  - Répondre aux requêtes en langage naturel (FR)
   *  - Détecter les anomalies budgétaires
   *  - Suggérer des optimisations
   */
  const AI = {
    open: false,
    messages: [],
    thinking: false,

    mount() {
      let fab = document.getElementById('ai-fab');
      if (!fab) {
        fab = document.createElement('button');
        fab.id = 'ai-fab';
        fab.className = 'ai-fab';
        fab.innerHTML = '<i class="fa-solid fa-robot"></i><span class="pulse"></span>';
        fab.title = 'Assistant IA MADA FINANCE';
        document.body.appendChild(fab);
        fab.addEventListener('click', () => this.toggle());
      }

      let panel = document.getElementById('ai-panel');
      if (!panel) {
        panel = document.createElement('div');
        panel.id = 'ai-panel';
        panel.className = 'ai-panel';
        document.body.appendChild(panel);
        this.render();
      }
      this.updateVisibility();
    },

    updateVisibility() {
      const enabled = DB.state.settings.aiEnabled !== false;
      const fab = document.getElementById('ai-fab');
      const panel = document.getElementById('ai-panel');
      if (fab) fab.style.display = enabled ? 'flex' : 'none';
      if (panel && !enabled) panel.classList.remove('open');
    },

    toggle() {
      this.open = !this.open;
      const panel = document.getElementById('ai-panel');
      if (panel) panel.classList.toggle('open', this.open);
      if (this.open && this.messages.length === 0) {
        this.greet();
      }
    },

    close() {
      this.open = false;
      const panel = document.getElementById('ai-panel');
      if (panel) panel.classList.remove('open');
    },

    greet() {
      const user = DB.currentUser();
      const stats = this._snapshot();
      const hello = stats.tx === 0
        ? `Bonjour ${user.name} ! 👋\n\nJe suis **MADA AI**, votre assistant financier intelligent.\n\nCommencez par enregistrer quelques transactions et je pourrai analyser vos finances en temps réel.`
        : `Bonjour ${user.name} ! 👋\n\nJe suis **MADA AI**, votre assistant financier intelligent.\n\n📊 Aperçu rapide :\n• ${stats.tx} transactions\n• Solde : **${Utils.formatCurrency(stats.balance)}**\n• Taux d'épargne : **${stats.savingRate}%**\n\nQue souhaitez-vous savoir ?`;
      this.messages.push({ role: 'assistant', content: hello });
      this.render();
    },

    render() {
      const panel = document.getElementById('ai-panel');
      if (!panel) return;
      const suggestions = [
        '📊 Analyse complète',
        '💸 Top dépenses',
        '💰 Conseils épargne',
        '🎯 Mes objectifs',
        '📈 Tendance du mois',
        '⚠️ Alertes budget'
      ];
      panel.innerHTML = `
        <div class="ai-head">
          <div class="ai-ic"><i class="fa-solid fa-robot"></i></div>
          <div class="ai-t"><h4>MADA AI</h4><small><i class="fa-solid fa-bolt" style="color:#f59e0b"></i> Local · Instantané</small></div>
          <button class="ai-close" id="ai-close-btn"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="ai-body" id="ai-body">
          ${this.messages.map(m => `<div class="ai-msg ${m.role}">${this._format(m.content)}</div>`).join('')}
          ${this.thinking ? '<div class="ai-msg assistant ai-typing"><span></span><span></span><span></span></div>' : ''}
        </div>
        <div class="ai-suggestions">
          ${suggestions.map(s => `<button class="ai-sugg" data-sugg="${Utils.escape(s)}">${Utils.escape(s)}</button>`).join('')}
        </div>
        <div class="ai-input-row">
          <input type="text" id="ai-input" placeholder="Posez votre question..." autocomplete="off"/>
          <button id="ai-send" title="Envoyer"><i class="fa-solid fa-paper-plane"></i></button>
        </div>
      `;

      panel.querySelector('#ai-close-btn').addEventListener('click', () => this.close());
      const input = panel.querySelector('#ai-input');
      const send = panel.querySelector('#ai-send');
      const doSend = () => {
        const v = input.value.trim();
        if (v) { this.send(v); input.value = ''; }
      };
      send.addEventListener('click', doSend);
      input.addEventListener('keydown', e => { if (e.key === 'Enter') doSend(); });
      panel.querySelectorAll('.ai-sugg').forEach(b => b.addEventListener('click', () => {
        const txt = b.dataset.sugg.replace(/^[^\sA-Za-zÀ-ÿ]+\s*/, '');
        this.send(txt);
      }));

      const body = panel.querySelector('#ai-body');
      if (body) body.scrollTop = body.scrollHeight;
      setTimeout(() => input && input.focus(), 50);
    },

    _format(text) {
      return Utils.escape(text)
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/`(.+?)`/g, '<code>$1</code>')
        .replace(/\n/g, '<br>');
    },

    /**
     * Envoi d'un message — traitement local instantané.
     */
    send(text) {
      this.messages.push({ role: 'user', content: text });
      this.thinking = true;
      this.render();

      // Réponse rapide (50-300ms simulé pour fluidité visuelle)
      const delay = 80 + Math.floor(Math.random() * 200);
      setTimeout(() => {
        const reply = this._brain(text);
        this.thinking = false;
        this.messages.push({ role: 'assistant', content: reply });
        this.render();
      }, delay);
    },

    /**
     * Cerveau local : NLU simple + générateur de réponses contextuelles
     */
    _brain(query) {
      const q = query.toLowerCase().trim();
      const d = DB.currentData();
      const s = this._snapshot();

      // ===== Intents =====
      const has = (...keys) => keys.some(k => q.includes(k));

      // Salutations
      if (has('bonjour', 'salut', 'hello', 'coucou', 'manao ahoana', 'akory')) {
        const u = DB.currentUser();
        return `Bonjour ${u.name} ! Comment puis-je vous aider aujourd'hui ?\n\nJe peux analyser vos **${s.tx} transactions**, vos **${s.budgets} budgets**, et vos **${s.goals} objectifs**.`;
      }

      // Aide
      if (has('aide', 'help', 'que peux-tu', 'que sais-tu', 'capacités', 'fonctionnalités')) {
        return `Voici mes capacités :\n\n📊 **Analyse** : finances globales, par catégorie, par période\n💰 **Conseils** : épargne, optimisation, anti-gaspillage\n📈 **Tendances** : évolution mensuelle, projections\n🎯 **Objectifs** : suivi de progression\n⚠️ **Alertes** : dépassements de budget\n📋 **Factures** : statut, en attente\n\nEssayez : *"analyse mes finances"*, *"top dépenses"*, *"conseils pour économiser"*.`;
      }

      // Analyse complète
      if (has('analyse', 'analyser', 'analysis', 'résumé', 'résume', 'bilan', 'overview', 'vue d\'ensemble')) {
        return this._analyseComplete(s, d);
      }

      // Top dépenses
      if (has('top dépense', 'top depense', 'plus dépens', 'plus depens', 'grosses dépenses', 'principales dépenses', 'principales depenses', 'top expense', 'biggest', 'top 3', 'top 5')) {
        return this._topDepenses(d, s);
      }

      // Revenus / recettes
      if ((has('revenu', 'recette', 'gain', 'income', 'salaire', 'entrée')) && !has('dépens')) {
        return this._analyseRevenus(d, s);
      }

      // Dépenses générales
      if (has('dépense', 'depense', 'sortie', 'expense', 'spending', 'achats')) {
        return this._analyseDepenses(d, s);
      }

      // Solde
      if (has('solde', 'balance', 'reste', 'combien j\'ai', 'argent disponible')) {
        return `💰 **Solde actuel**\n\nVotre solde net est de **${Utils.formatCurrency(s.balance)}**.\n\n• Recettes totales : ${Utils.formatCurrency(s.income)}\n• Dépenses totales : ${Utils.formatCurrency(s.expense)}\n• Différence : ${s.balance >= 0 ? '✅' : '⚠️'} ${Utils.formatCurrency(s.balance)}\n\n${s.balance >= 0 ? 'Bonne nouvelle, vous êtes en positif !' : 'Attention, vous êtes en négatif. Je recommande de réduire les dépenses non essentielles.'}`;
      }

      // Épargne
      if (has('épargne', 'epargne', 'économis', 'economis', 'saving', 'mettre de côté', 'mettre de cote')) {
        return this._conseilsEpargne(s, d);
      }

      // Budget
      if (has('budget')) {
        return this._analyseBudgets(d, s);
      }

      // Objectifs
      if (has('objectif', 'goal', 'cible', 'target')) {
        return this._analyseObjectifs(d);
      }

      // Factures
      if (has('facture', 'invoice', 'client', 'impayé', 'impaye')) {
        return this._analyseFactures(d);
      }

      // Mois / tendance
      if (has('mois', 'month', 'tendance', 'trend', 'évolution', 'evolution', 'cette semaine', 'récent', 'recent')) {
        return this._analyseTendance(d, s);
      }

      // Catégories
      if (has('catégorie', 'categorie', 'category')) {
        return this._analyseCategories(d);
      }

      // Alertes
      if (has('alerte', 'alert', 'warning', 'attention', 'problème', 'probleme')) {
        return this._alertes(d, s);
      }

      // Projection
      if (has('projection', 'prévision', 'prevision', 'futur', 'prédiction', 'prediction', 'fin du mois', 'fin de mois')) {
        return this._projection(d, s);
      }

      // Conseils génériques
      if (has('conseil', 'advice', 'tip', 'recommand', 'suggérer', 'suggerer', 'que faire', 'optim')) {
        return this._conseilsGeneraux(s, d);
      }

      // Ratio / pourcentage
      if (has('ratio', 'pourcentage', '%', 'proportion')) {
        return this._ratios(s, d);
      }

      // Recherche par catégorie spécifique
      const catMatch = this._matchCategory(q, d);
      if (catMatch) return this._analyseUneCategorie(catMatch, d);

      // Comparaison
      if (has('compar', 'différence', 'difference', 'versus', 'vs ')) {
        return this._comparaison(d, s);
      }

      // Fallback intelligent
      return this._fallback(q, s, d);
    },

    // ============== ANALYSEURS ==============

    _snapshot() {
      const d = DB.currentData();
      const tx = d.transactions || [];
      const income = tx.filter(t => t.type === 'income').reduce((a, t) => a + Number(t.amount || 0), 0);
      const expense = tx.filter(t => t.type === 'expense').reduce((a, t) => a + Number(t.amount || 0), 0);
      const balance = income - expense;
      const monthIncome = tx.filter(t => t.type === 'income' && Utils.inRange(t.date, 'month')).reduce((a, t) => a + Number(t.amount || 0), 0);
      const monthExpense = tx.filter(t => t.type === 'expense' && Utils.inRange(t.date, 'month')).reduce((a, t) => a + Number(t.amount || 0), 0);
      const savingRate = income > 0 ? Math.round((balance / income) * 100) : 0;
      return {
        tx: tx.length,
        income, expense, balance,
        monthIncome, monthExpense,
        monthBalance: monthIncome - monthExpense,
        savingRate,
        budgets: (d.budgets || []).length,
        goals: (d.goals || []).length,
        invoices: (d.invoices || []).length,
      };
    },

    _analyseComplete(s, d) {
      const score = this._scoreFinancier(s);
      let txt = `📊 **Analyse financière complète**\n\n`;
      txt += `**Solde global** : ${Utils.formatCurrency(s.balance)} ${s.balance >= 0 ? '✅' : '⚠️'}\n`;
      txt += `• Recettes : ${Utils.formatCurrency(s.income)}\n`;
      txt += `• Dépenses : ${Utils.formatCurrency(s.expense)}\n\n`;
      txt += `**Ce mois-ci**\n`;
      txt += `• Recettes : ${Utils.formatCurrency(s.monthIncome)}\n`;
      txt += `• Dépenses : ${Utils.formatCurrency(s.monthExpense)}\n`;
      txt += `• Bilan : ${Utils.formatCurrency(s.monthBalance)}\n\n`;
      txt += `**Taux d'épargne** : ${s.savingRate}% ${s.savingRate >= 20 ? '🟢 Excellent' : s.savingRate >= 10 ? '🟡 Correct' : s.savingRate >= 0 ? '🟠 Faible' : '🔴 Négatif'}\n`;
      txt += `**Score financier** : ${score.score}/100 — ${score.label}\n\n`;
      txt += `💡 **Conseil** : ${score.conseil}`;
      return txt;
    },

    _topDepenses(d, s) {
      const tx = d.transactions.filter(t => t.type === 'expense');
      if (tx.length === 0) return `Vous n'avez encore aucune dépense enregistrée. Ajoutez-en depuis la section **Transactions** pour obtenir une analyse.`;
      const byCat = {};
      tx.forEach(t => { byCat[t.category || 'Autre'] = (byCat[t.category || 'Autre'] || 0) + Number(t.amount || 0); });
      const sorted = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 5);
      let txt = `💸 **Top ${sorted.length} catégories de dépenses**\n\n`;
      sorted.forEach(([cat, amt], i) => {
        const pct = s.expense > 0 ? Math.round((amt / s.expense) * 100) : 0;
        const bar = '█'.repeat(Math.max(1, Math.round(pct / 5)));
        txt += `${i + 1}. **${cat}** — ${Utils.formatCurrency(amt)} (${pct}%)\n   \`${bar}\`\n`;
      });
      const top = sorted[0];
      if (top && top[1] / s.expense > 0.4) {
        txt += `\n⚠️ La catégorie **${top[0]}** représente ${Math.round(top[1] / s.expense * 100)}% de vos dépenses — pensez à diversifier ou réduire.`;
      }
      return txt;
    },

    _analyseRevenus(d, s) {
      const tx = d.transactions.filter(t => t.type === 'income');
      if (tx.length === 0) return `Aucun revenu enregistré pour le moment. Ajoutez vos sources de revenus dans **Transactions** → type *Revenu*.`;
      const bySrc = {};
      tx.forEach(t => { bySrc[t.category || 'Autre'] = (bySrc[t.category || 'Autre'] || 0) + Number(t.amount || 0); });
      const sorted = Object.entries(bySrc).sort((a, b) => b[1] - a[1]);
      let txt = `💰 **Analyse des revenus**\n\n`;
      txt += `**Total** : ${Utils.formatCurrency(s.income)} sur ${tx.length} entrées\n`;
      txt += `**Ce mois** : ${Utils.formatCurrency(s.monthIncome)}\n\n`;
      txt += `**Sources principales** :\n`;
      sorted.slice(0, 5).forEach(([src, amt]) => {
        const pct = Math.round((amt / s.income) * 100);
        txt += `• ${src} : ${Utils.formatCurrency(amt)} (${pct}%)\n`;
      });
      if (sorted.length === 1) {
        txt += `\n💡 Vous dépendez d'une seule source de revenu. Envisagez de diversifier pour plus de stabilité.`;
      }
      return txt;
    },

    _analyseDepenses(d, s) {
      if (s.expense === 0) return `Aucune dépense enregistrée. Excellent ou information manquante ?`;
      const txt = this._topDepenses(d, s);
      const moy = s.expense / Math.max(1, d.transactions.filter(t => t.type === 'expense').length);
      return txt + `\n\n**Dépense moyenne** : ${Utils.formatCurrency(moy)}\n**Ce mois-ci** : ${Utils.formatCurrency(s.monthExpense)}`;
    },

    _conseilsEpargne(s, d) {
      let txt = `💰 **Conseils d'épargne**\n\n`;
      txt += `Votre taux d'épargne actuel : **${s.savingRate}%**\n\n`;
      if (s.savingRate < 0) {
        txt += `🔴 Vous dépensez plus que vous ne gagnez. Priorités :\n`;
        txt += `1. Identifier les dépenses non essentielles (sortez le **Top dépenses**)\n`;
        txt += `2. Fixer un budget strict pour les 3 plus grosses catégories\n`;
        txt += `3. Couper les abonnements inutilisés\n`;
        txt += `4. Cuisiner plus à la maison`;
      } else if (s.savingRate < 10) {
        txt += `🟠 Taux d'épargne faible. Objectif : atteindre **10-20%**.\n`;
        txt += `• Règle 50/30/20 : 50% besoins, 30% envies, **20% épargne**\n`;
        txt += `• Automatisez l'épargne en début de mois\n`;
        txt += `• Créez un objectif via la section **Objectifs**`;
      } else if (s.savingRate < 20) {
        txt += `🟡 Bon taux ! Pour passer au niveau supérieur :\n`;
        txt += `• Visez **20-30%** d'épargne mensuelle\n`;
        txt += `• Diversifiez : épargne court terme + long terme\n`;
        txt += `• Investissez l'excédent (or, immobilier, AKAMA, etc.)`;
      } else {
        txt += `🟢 Excellent taux d'épargne ! Conseils avancés :\n`;
        txt += `• Diversifiez vos placements\n`;
        txt += `• Constituez une réserve de **6 mois de dépenses**\n`;
        txt += `• Pensez aux investissements à long terme`;
      }
      const goalsActive = (d.goals || []).length;
      if (goalsActive === 0) {
        txt += `\n\n🎯 Aucun objectif d'épargne défini — créez-en un dans la section **Objectifs** pour suivre vos progrès.`;
      }
      return txt;
    },

    _analyseBudgets(d, s) {
      const budgets = d.budgets || [];
      if (budgets.length === 0) return `Aucun budget défini. Créez-en dans la section **Budget** pour suivre vos limites par catégorie et recevoir des alertes.`;
      let txt = `📋 **État de vos ${budgets.length} budgets**\n\n`;
      let depassements = 0;
      budgets.forEach(b => {
        const spent = d.transactions
          .filter(t => t.type === 'expense' && t.category === b.category && Utils.inRange(t.date, b.period || 'month'))
          .reduce((a, t) => a + Number(t.amount || 0), 0);
        const limit = Number(b.limit || b.amount || 0);
        const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
        const status = pct >= 100 ? '🔴' : pct >= 70 ? '🟠' : pct >= 50 ? '🟡' : '🟢';
        if (pct >= 100) depassements++;
        txt += `${status} **${b.category}** : ${Utils.formatCurrency(spent)} / ${Utils.formatCurrency(limit)} (${pct}%)\n`;
      });
      if (depassements > 0) {
        txt += `\n⚠️ **${depassements} budget(s) dépassé(s)** — pensez à ajuster.`;
      } else {
        txt += `\n✅ Tous vos budgets sont sous contrôle. Bravo !`;
      }
      return txt;
    },

    _analyseObjectifs(d) {
      const goals = d.goals || [];
      if (goals.length === 0) return `Aucun objectif défini. Créez-en dans la section **Objectifs** : épargne, achat, voyage, etc.`;
      let txt = `🎯 **Vos ${goals.length} objectifs**\n\n`;
      goals.forEach(g => {
        const target = Number(g.target || 0);
        const current = Number(g.current || 0);
        const pct = target > 0 ? Math.round((current / target) * 100) : 0;
        const status = pct >= 100 ? '🏆' : pct >= 75 ? '🔥' : pct >= 50 ? '💪' : pct >= 25 ? '🚶' : '🌱';
        const bar = '█'.repeat(Math.max(0, Math.round(pct / 10))) + '░'.repeat(Math.max(0, 10 - Math.round(pct / 10)));
        txt += `${status} **${g.title || g.name}**\n   ${Utils.formatCurrency(current)} / ${Utils.formatCurrency(target)} (${pct}%)\n   \`${bar}\`\n\n`;
      });
      const completed = goals.filter(g => Number(g.current || 0) >= Number(g.target || 0)).length;
      if (completed > 0) txt += `✅ ${completed} objectif(s) atteint(s) !`;
      return txt;
    },

    _analyseFactures(d) {
      const inv = d.invoices || [];
      if (inv.length === 0) return `Aucune facture enregistrée. Créez-en dans la section **Factures**.`;
      const paid = inv.filter(i => i.status === 'paid');
      const pending = inv.filter(i => i.status !== 'paid');
      const totalPaid = paid.reduce((a, i) => {
        const ht = Number(i.amountHT || i.amount || 0);
        const tax = ht * (Number(i.taxRate || 0) / 100);
        return a + ht + tax;
      }, 0);
      const totalPending = pending.reduce((a, i) => {
        const ht = Number(i.amountHT || i.amount || 0);
        const tax = ht * (Number(i.taxRate || 0) / 100);
        return a + ht + tax;
      }, 0);
      let txt = `📄 **Factures** (${inv.length} au total)\n\n`;
      txt += `✅ Payées : **${paid.length}** — ${Utils.formatCurrency(totalPaid)}\n`;
      txt += `⏳ En attente : **${pending.length}** — ${Utils.formatCurrency(totalPending)}\n\n`;
      if (pending.length > 0) {
        txt += `💡 **${pending.length} facture(s) à relancer** :\n`;
        pending.slice(0, 5).forEach(i => {
          const ht = Number(i.amountHT || i.amount || 0);
          const tax = ht * (Number(i.taxRate || 0) / 100);
          txt += `• ${i.number || ''} — ${i.clientName || 'Client'} : ${Utils.formatCurrency(ht + tax)}\n`;
        });
      }
      return txt;
    },

    _analyseTendance(d, s) {
      const tx = d.transactions;
      if (tx.length === 0) return `Pas assez de données pour analyser une tendance.`;
      // Group by month
      const byMonth = {};
      tx.forEach(t => {
        const ym = (t.date || '').slice(0, 7);
        if (!ym) return;
        if (!byMonth[ym]) byMonth[ym] = { income: 0, expense: 0 };
        if (t.type === 'income') byMonth[ym].income += Number(t.amount || 0);
        else byMonth[ym].expense += Number(t.amount || 0);
      });
      const months = Object.keys(byMonth).sort().slice(-6);
      let txt = `📈 **Tendance sur ${months.length} mois**\n\n`;
      months.forEach(ym => {
        const m = byMonth[ym];
        const bal = m.income - m.expense;
        const sign = bal >= 0 ? '🟢' : '🔴';
        txt += `${sign} **${ym}** : +${Utils.formatCurrency(m.income)} / -${Utils.formatCurrency(m.expense)} = ${Utils.formatCurrency(bal)}\n`;
      });
      if (months.length >= 2) {
        const last = byMonth[months[months.length - 1]];
        const prev = byMonth[months[months.length - 2]];
        const diffExp = last.expense - prev.expense;
        const pctExp = prev.expense > 0 ? Math.round((diffExp / prev.expense) * 100) : 0;
        txt += `\n💡 Vos dépenses ont ${diffExp >= 0 ? 'augmenté' : 'diminué'} de **${Math.abs(pctExp)}%** par rapport au mois précédent.`;
      }
      return txt;
    },

    _analyseCategories(d) {
      const tx = d.transactions.filter(t => t.type === 'expense');
      if (tx.length === 0) return `Aucune dépense à catégoriser pour le moment.`;
      const byCat = {};
      tx.forEach(t => { byCat[t.category || 'Autre'] = (byCat[t.category || 'Autre'] || 0) + Number(t.amount || 0); });
      const sorted = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
      const total = sorted.reduce((a, [, v]) => a + v, 0);
      let txt = `📂 **Répartition par catégorie** (${sorted.length} catégories)\n\n`;
      sorted.forEach(([cat, amt]) => {
        const pct = Math.round((amt / total) * 100);
        txt += `• **${cat}** : ${Utils.formatCurrency(amt)} — ${pct}%\n`;
      });
      return txt;
    },

    _alertes(d, s) {
      let alerts = [];
      // Budgets dépassés
      (d.budgets || []).forEach(b => {
        const spent = d.transactions
          .filter(t => t.type === 'expense' && t.category === b.category && Utils.inRange(t.date, b.period || 'month'))
          .reduce((a, t) => a + Number(t.amount || 0), 0);
        const limit = Number(b.limit || b.amount || 0);
        const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
        if (pct >= 100) alerts.push(`🔴 Budget **${b.category}** dépassé (${pct}%)`);
        else if (pct >= 80) alerts.push(`🟠 Budget **${b.category}** à ${pct}%`);
      });
      // Solde négatif
      if (s.balance < 0) alerts.push(`🔴 Solde global négatif : ${Utils.formatCurrency(s.balance)}`);
      // Factures impayées
      const pending = (d.invoices || []).filter(i => i.status !== 'paid');
      if (pending.length >= 3) alerts.push(`🟠 ${pending.length} factures en attente de paiement`);
      // Taux d'épargne
      if (s.savingRate < 0) alerts.push(`🔴 Taux d'épargne négatif (${s.savingRate}%)`);
      else if (s.savingRate < 5 && s.income > 0) alerts.push(`🟡 Taux d'épargne très faible (${s.savingRate}%)`);

      if (alerts.length === 0) return `✅ **Tout va bien !**\n\nAucune alerte détectée. Vos finances sont sous contrôle.`;
      return `⚠️ **${alerts.length} alerte(s) détectée(s)**\n\n` + alerts.join('\n');
    },

    _projection(d, s) {
      const tx = d.transactions;
      if (tx.length === 0) return `Pas assez de données pour faire une projection.`;
      const now = new Date();
      const dayOfMonth = now.getDate();
      const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      const remaining = daysInMonth - dayOfMonth;
      const dailyAvg = s.monthExpense / Math.max(1, dayOfMonth);
      const projection = s.monthExpense + dailyAvg * remaining;
      const projBalance = s.monthIncome - projection;
      let txt = `🔮 **Projection fin de mois**\n\n`;
      txt += `Jour ${dayOfMonth}/${daysInMonth}\n`;
      txt += `Dépenses actuelles : ${Utils.formatCurrency(s.monthExpense)}\n`;
      txt += `Moyenne journalière : ${Utils.formatCurrency(dailyAvg)}\n`;
      txt += `**Projection dépenses fin de mois : ${Utils.formatCurrency(projection)}**\n`;
      txt += `**Bilan projeté : ${Utils.formatCurrency(projBalance)}** ${projBalance >= 0 ? '✅' : '⚠️'}\n\n`;
      if (projBalance < 0) {
        txt += `💡 À ce rythme, vous serez en déficit. Réduisez les dépenses de **${Utils.formatCurrency(Math.abs(projBalance))}** sur les ${remaining} jours restants (≈ ${Utils.formatCurrency(Math.abs(projBalance) / Math.max(1, remaining))}/jour).`;
      } else {
        txt += `💡 À ce rythme, vous économiserez **${Utils.formatCurrency(projBalance)}** ce mois-ci.`;
      }
      return txt;
    },

    _conseilsGeneraux(s, d) {
      const score = this._scoreFinancier(s);
      let txt = `💡 **Conseils personnalisés**\n\n`;
      txt += `Score financier actuel : **${score.score}/100** (${score.label})\n\n`;
      const tips = [];
      if (s.savingRate < 10) tips.push(`• Augmentez votre épargne : visez **10-20%** de vos revenus`);
      if (s.expense > s.income) tips.push(`• ⚠️ Vos dépenses dépassent vos revenus — action immédiate requise`);
      if ((d.budgets || []).length === 0) tips.push(`• Créez des **budgets** par catégorie pour mieux contrôler`);
      if ((d.goals || []).length === 0) tips.push(`• Définissez des **objectifs financiers** pour rester motivé`);
      if ((d.invoices || []).filter(i => i.status !== 'paid').length >= 3) tips.push(`• Relancez vos factures impayées`);
      const expTx = d.transactions.filter(t => t.type === 'expense');
      if (expTx.length > 0) {
        const byCat = {};
        expTx.forEach(t => { byCat[t.category || 'Autre'] = (byCat[t.category || 'Autre'] || 0) + Number(t.amount || 0); });
        const top = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
        if (top && top[1] / s.expense > 0.4) tips.push(`• La catégorie **${top[0]}** consomme ${Math.round(top[1] / s.expense * 100)}% — diversifiez vos postes de dépenses`);
      }
      tips.push(`• Suivez la **règle 50/30/20** : 50% besoins, 30% envies, 20% épargne`);
      tips.push(`• Enregistrez **chaque transaction** pour une vision précise`);

      txt += tips.join('\n');
      return txt;
    },

    _ratios(s, d) {
      const ratio = s.income > 0 ? Math.round((s.expense / s.income) * 100) : 0;
      let txt = `📊 **Ratios financiers**\n\n`;
      txt += `• Ratio dépenses/revenus : **${ratio}%** ${ratio < 70 ? '🟢' : ratio < 90 ? '🟡' : '🔴'}\n`;
      txt += `• Taux d'épargne : **${s.savingRate}%**\n`;
      txt += `• Dépenses mensuelles / Total : ${s.expense > 0 ? Math.round((s.monthExpense / s.expense) * 100) : 0}%\n\n`;
      if (ratio >= 90) txt += `⚠️ Ratio dépenses très élevé — peu de marge d'épargne.`;
      else if (ratio < 50) txt += `🟢 Excellent ratio — vous épargnez plus de la moitié de vos revenus !`;
      return txt;
    },

    _matchCategory(q, d) {
      const cats = new Set();
      (d.transactions || []).forEach(t => t.category && cats.add(t.category.toLowerCase()));
      (d.budgets || []).forEach(b => b.category && cats.add(b.category.toLowerCase()));
      for (const c of cats) {
        if (q.includes(c)) return c;
      }
      return null;
    },

    _analyseUneCategorie(catLower, d) {
      const tx = d.transactions.filter(t => (t.category || '').toLowerCase() === catLower);
      if (tx.length === 0) return `Aucune transaction trouvée pour la catégorie **${catLower}**.`;
      const total = tx.reduce((a, t) => a + Number(t.amount || 0), 0);
      const moy = total / tx.length;
      let txt = `📂 **Catégorie : ${catLower}**\n\n`;
      txt += `• ${tx.length} transactions\n`;
      txt += `• Total : ${Utils.formatCurrency(total)}\n`;
      txt += `• Moyenne : ${Utils.formatCurrency(moy)}\n`;
      txt += `• Dernière : ${Utils.formatDate(tx.sort((a, b) => new Date(b.date) - new Date(a.date))[0].date)}\n`;
      return txt;
    },

    _comparaison(d, s) {
      const tx = d.transactions;
      if (tx.length === 0) return `Pas de données à comparer.`;
      const now = new Date();
      const thisMonth = now.toISOString().slice(0, 7);
      const prevD = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const prevMonth = prevD.toISOString().slice(0, 7);
      const tNow = tx.filter(t => (t.date || '').startsWith(thisMonth));
      const tPrev = tx.filter(t => (t.date || '').startsWith(prevMonth));
      const inNow = tNow.filter(t => t.type === 'income').reduce((a, t) => a + Number(t.amount || 0), 0);
      const exNow = tNow.filter(t => t.type === 'expense').reduce((a, t) => a + Number(t.amount || 0), 0);
      const inPrev = tPrev.filter(t => t.type === 'income').reduce((a, t) => a + Number(t.amount || 0), 0);
      const exPrev = tPrev.filter(t => t.type === 'expense').reduce((a, t) => a + Number(t.amount || 0), 0);
      let txt = `⚖️ **Comparaison mois actuel vs précédent**\n\n`;
      txt += `**Recettes** : ${Utils.formatCurrency(inNow)} vs ${Utils.formatCurrency(inPrev)} ${inNow >= inPrev ? '📈' : '📉'}\n`;
      txt += `**Dépenses** : ${Utils.formatCurrency(exNow)} vs ${Utils.formatCurrency(exPrev)} ${exNow <= exPrev ? '✅' : '⚠️'}\n`;
      txt += `**Bilan** : ${Utils.formatCurrency(inNow - exNow)} vs ${Utils.formatCurrency(inPrev - exPrev)}\n`;
      return txt;
    },

    _scoreFinancier(s) {
      let score = 50;
      if (s.balance > 0) score += 15;
      if (s.savingRate >= 20) score += 20;
      else if (s.savingRate >= 10) score += 10;
      else if (s.savingRate >= 0) score += 5;
      else score -= 15;
      if (s.income > 0 && s.expense / s.income < 0.7) score += 10;
      if (s.budgets > 0) score += 5;
      if (s.goals > 0) score += 5;
      score = Math.max(0, Math.min(100, score));
      let label, conseil;
      if (score >= 80) { label = '🟢 Excellent'; conseil = 'Continuez ainsi, vous gérez vos finances comme un pro !'; }
      else if (score >= 60) { label = '🟡 Bon'; conseil = 'Bonne gestion — augmentez votre taux d\'épargne pour progresser.'; }
      else if (score >= 40) { label = '🟠 Moyen'; conseil = 'Améliorez votre suivi : créez des budgets et des objectifs.'; }
      else { label = '🔴 À améliorer'; conseil = 'Action urgente : réduisez vos dépenses non essentielles et établissez un plan.'; }
      return { score, label, conseil };
    },

    _fallback(q, s, d) {
      // Réponse intelligente même sans intent reconnu
      const u = DB.currentUser();
      return `Je ne suis pas certain d'avoir bien compris "*${q}*".\n\nVoici quelques exemples de questions auxquelles je peux répondre :\n• **"Analyse mes finances"**\n• **"Quel est mon solde ?"**\n• **"Top dépenses"**\n• **"Conseils pour économiser"**\n• **"Projection fin de mois"**\n• **"Alertes"**\n• **"Mes objectifs"**\n• **"Mes factures"**\n\n💡 Astuce : utilisez les boutons de suggestion ci-dessous pour des réponses rapides.`;
    }
  };

  global.AI = AI;
})(window);
