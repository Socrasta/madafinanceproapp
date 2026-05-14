/* ===== MADA FINANCE — Utilitaires ===== */
(function (global) {
  'use strict';

  const Utils = {
    // Devises
    currencies: {
      MGA: { symbol: 'Ar', name: 'Ariary', rate: 1 },
      FMG: { symbol: 'FMG', name: 'Franc Malagasy', rate: 5 }, // 1 Ar = 5 FMG
      EUR: { symbol: '€', name: 'Euro', rate: 0.00021 },
      USD: { symbol: '$', name: 'Dollar US', rate: 0.00022 }
    },

    formatCurrency(amount, currencyCode) {
      const code = currencyCode || (window.DB && DB.state && DB.state.settings.currency) || 'MGA';
      const c = this.currencies[code] || this.currencies.MGA;
      const val = (Number(amount) || 0) * c.rate;
      const formatted = new Intl.NumberFormat('fr-FR', {
        minimumFractionDigits: (code === 'EUR' || code === 'USD') ? 2 : 0,
        maximumFractionDigits: (code === 'EUR' || code === 'USD') ? 2 : 0
      }).format(val);
      if (code === 'EUR' || code === 'USD') return `${c.symbol}${formatted}`;
      return `${formatted} ${c.symbol}`;
    },

    formatNumber(n) {
      return new Intl.NumberFormat('fr-FR').format(Number(n) || 0);
    },

    formatDate(d, fmt) {
      if (!d) return '';
      const dt = new Date(d);
      if (isNaN(dt.getTime())) return '';
      const day = String(dt.getDate()).padStart(2, '0');
      const month = String(dt.getMonth() + 1).padStart(2, '0');
      const year = dt.getFullYear();
      const h = String(dt.getHours()).padStart(2, '0');
      const m = String(dt.getMinutes()).padStart(2, '0');
      if (fmt === 'full') return `${day}/${month}/${year} ${h}:${m}`;
      return `${day}/${month}/${year}`;
    },

    relativeTime(d) {
      const dt = new Date(d).getTime();
      const diff = Date.now() - dt;
      const sec = Math.floor(diff / 1000);
      if (sec < 60) return 'À l\'instant';
      if (sec < 3600) return Math.floor(sec / 60) + ' min';
      if (sec < 86400) return Math.floor(sec / 3600) + ' h';
      if (sec < 2592000) return Math.floor(sec / 86400) + ' j';
      return this.formatDate(d);
    },

    // Toast notifications
    toast(message, type) {
      let container = document.querySelector('.toast-container');
      if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
      }
      const t = document.createElement('div');
      t.className = 'toast ' + (type || 'info');
      const icon = type === 'success' ? 'check-circle' : type === 'error' ? 'circle-xmark' : type === 'warning' ? 'triangle-exclamation' : 'circle-info';
      t.innerHTML = `<i class="fa-solid fa-${icon}"></i><div class="t-msg">${this.escape(message)}</div>`;
      container.appendChild(t);
      setTimeout(() => {
        t.style.opacity = '0';
        t.style.transform = 'translateX(100%)';
        t.style.transition = 'all .3s';
        setTimeout(() => t.remove(), 300);
      }, 3000);
    },

    escape(s) {
      if (s === null || s === undefined) return '';
      return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    // Modal
    modal(opts) {
      const overlay = document.getElementById('modal-root') || (function () {
        const d = document.createElement('div');
        d.id = 'modal-root';
        document.body.appendChild(d);
        return d;
      })();
      const sizeCls = opts.size === 'lg' ? 'lg' : '';
      overlay.innerHTML = `
        <div class="modal-overlay show">
          <div class="modal ${sizeCls}">
            <div class="modal-head">
              <h3>${this.escape(opts.title || '')}</h3>
              <button class="icon-btn" data-close><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div class="modal-body">${opts.body || ''}</div>
            ${opts.footer === false ? '' : `<div class="modal-foot">
              <button class="btn btn-ghost" data-close>${this.escape(opts.cancelText || 'Annuler')}</button>
              <button class="btn btn-primary" data-ok>${this.escape(opts.okText || 'Confirmer')}</button>
            </div>`}
          </div>
        </div>`;
      const close = () => { overlay.innerHTML = ''; };
      overlay.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => { close(); if (opts.onCancel) opts.onCancel(); }));
      const okBtn = overlay.querySelector('[data-ok]');
      if (okBtn && opts.onOk) okBtn.addEventListener('click', () => { const r = opts.onOk(overlay); if (r !== false) close(); });
      overlay.querySelector('.modal-overlay').addEventListener('click', (e) => { if (e.target.classList.contains('modal-overlay')) { close(); if (opts.onCancel) opts.onCancel(); } });
      return { close, root: overlay };
    },

    confirm(message, onYes, title) {
      return this.modal({
        title: title || 'Confirmer la suppression',
        body: `<div style="display:flex;gap:14px;align-items:center;">
          <div style="width:48px;height:48px;border-radius:12px;background:rgba(220,38,38,.12);color:#dc2626;display:flex;align-items:center;justify-content:center;font-size:22px;flex-shrink:0;"><i class="fa-solid fa-triangle-exclamation"></i></div>
          <div style="font-size:14px;line-height:1.5;">${this.escape(message)}</div>
        </div>`,
        okText: 'Supprimer',
        onOk: () => { if (onYes) onYes(); }
      });
    },

    // Exports
    exportCSV(filename, rows, headers) {
      const csvRows = [];
      if (headers) csvRows.push(headers.map(h => `"${String(h).replace(/"/g, '""')}"`).join(','));
      rows.forEach(r => {
        csvRows.push(r.map(c => `"${String(c == null ? '' : c).replace(/"/g, '""')}"`).join(','));
      });
      const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
      this.download(blob, filename);
    },

    exportPDF(opts) {
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF(opts.orientation === 'landscape' ? 'l' : 'p', 'mm', 'a4');
      const pageWidth = doc.internal.pageSize.getWidth();
      const settings = (window.DB && DB.state && DB.state.settings) || {};
      const company = settings.companyName || 'MADA FINANCE';

      // Bandeau coloré
      doc.setFillColor(30, 64, 175);
      doc.rect(0, 0, pageWidth, 26, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(16);
      doc.setFont(undefined, 'bold');
      doc.text(company, 14, 12);
      doc.setFontSize(9);
      doc.setFont(undefined, 'normal');
      doc.text(opts.title || 'Rapport', 14, 19);
      doc.setFontSize(8);
      doc.text(this.formatDate(new Date(), 'full'), pageWidth - 14, 12, { align: 'right' });

      // Sous-titre
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(13);
      doc.setFont(undefined, 'bold');
      doc.text(opts.title || 'Rapport', 14, 36);
      if (opts.subtitle) {
        doc.setFontSize(9);
        doc.setFont(undefined, 'normal');
        doc.setTextColor(100, 116, 139);
        doc.text(opts.subtitle, 14, 42);
      }

      // Tableau
      if (opts.headers && opts.rows) {
        doc.autoTable({
          startY: 48,
          head: [opts.headers],
          body: opts.rows,
          theme: 'striped',
          headStyles: { fillColor: [30, 64, 175], textColor: 255, fontSize: 9, fontStyle: 'bold' },
          bodyStyles: { fontSize: 8.5 },
          alternateRowStyles: { fillColor: [248, 250, 252] },
          margin: { left: 14, right: 14 }
        });
      }

      // Footer
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        const ph = doc.internal.pageSize.getHeight();
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(`MADA FINANCE — Page ${i} / ${pageCount}`, pageWidth / 2, ph - 8, { align: 'center' });
      }

      doc.save(opts.filename || 'rapport.pdf');
    },

    printSection(htmlContent, title) {
      const w = window.open('', '_blank', 'width=900,height=700');
      if (!w) return this.toast('Veuillez autoriser les pop-ups pour imprimer.', 'warning');
      const settings = (window.DB && DB.state && DB.state.settings) || {};
      const company = settings.companyName || 'MADA FINANCE';
      w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${this.escape(title || 'Impression')}</title>
        <style>
          body { font-family: 'Segoe UI', -apple-system, sans-serif; padding: 30px; color: #0f172a; }
          .head { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #1e40af; padding-bottom: 12px; margin-bottom: 18px; }
          .head h1 { color: #1e40af; font-size: 22px; }
          .head .meta { font-size: 11px; color: #64748b; text-align: right; }
          h2 { font-size: 16px; margin-bottom: 12px; color: #0f172a; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 10px; }
          th, td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; text-align: left; }
          th { background: #1e40af; color: #fff; font-weight: 600; }
          tr:nth-child(even) td { background: #f8fafc; }
          .footer { margin-top: 30px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 10px; color: #64748b; text-align: center; }
          @media print { body { padding: 0; } .no-print { display: none; } }
        </style></head><body>
        <div class="head">
          <h1>${this.escape(company)}</h1>
          <div class="meta">${this.escape(title || '')}<br/>${this.formatDate(new Date(), 'full')}</div>
        </div>
        <h2>${this.escape(title || '')}</h2>
        ${htmlContent}
        <div class="footer">Document généré par MADA FINANCE</div>
        </body></html>`);
      w.document.close();
      setTimeout(() => { w.print(); }, 300);
    },

    download(blob, filename) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },

    readFileAsDataURL(file) {
      return new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result);
        r.onerror = rej;
        r.readAsDataURL(file);
      });
    },

    readFileAsText(file) {
      return new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result);
        r.onerror = rej;
        r.readAsText(file);
      });
    },

    // Filtrer
    inRange(date, range) {
      const d = new Date(date);
      const now = new Date();
      if (range === 'month') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      if (range === 'lastMonth') {
        const m = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
        const y = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
        return d.getMonth() === m && d.getFullYear() === y;
      }
      if (range === 'year') return d.getFullYear() === now.getFullYear();
      if (range === 'week') {
        const diff = (now - d) / (1000 * 60 * 60 * 24);
        return diff >= 0 && diff <= 7;
      }
      return true;
    },

    // Color picker palette
    accentColors: {
      default: { primary: '#1e40af', secondary: '#dc2626', tertiary: '#ea580c', name: 'Madagascar' },
      ocean: { primary: '#0ea5e9', secondary: '#0d9488', tertiary: '#22d3ee', name: 'Océan' },
      forest: { primary: '#16a34a', secondary: '#15803d', tertiary: '#84cc16', name: 'Forêt' },
      sunset: { primary: '#f59e0b', secondary: '#ef4444', tertiary: '#ec4899', name: 'Coucher' },
      royal: { primary: '#7c3aed', secondary: '#9333ea', tertiary: '#a855f7', name: 'Royal' },
      mono: { primary: '#0f172a', secondary: '#334155', tertiary: '#64748b', name: 'Mono' }
    },

    applyAccent(name) {
      const c = this.accentColors[name] || this.accentColors.default;
      const root = document.documentElement;
      root.style.setProperty('--primary', c.primary);
      root.style.setProperty('--primary-dark', this._darken(c.primary, 0.15));
      root.style.setProperty('--primary-light', this._lighten(c.primary, 0.15));
      root.style.setProperty('--accent-red', c.secondary);
      root.style.setProperty('--accent-orange', c.tertiary);
      // Meta theme
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', c.primary);
    },

    _darken(hex, amt) {
      const { r, g, b } = this._hexToRgb(hex);
      return `rgb(${Math.max(0, r - Math.floor(255 * amt))}, ${Math.max(0, g - Math.floor(255 * amt))}, ${Math.max(0, b - Math.floor(255 * amt))})`;
    },
    _lighten(hex, amt) {
      const { r, g, b } = this._hexToRgb(hex);
      return `rgb(${Math.min(255, r + Math.floor(255 * amt))}, ${Math.min(255, g + Math.floor(255 * amt))}, ${Math.min(255, b + Math.floor(255 * amt))})`;
    },
    _hexToRgb(hex) {
      const h = hex.replace('#', '');
      return { r: parseInt(h.substring(0, 2), 16), g: parseInt(h.substring(2, 4), 16), b: parseInt(h.substring(4, 6), 16) };
    },

    initials(name) {
      if (!name) return 'U';
      const parts = name.trim().split(/\s+/);
      return ((parts[0] || '')[0] + (parts[1] || '')[0] || parts[0][0] || 'U').toUpperCase();
    }
  };

  global.Utils = Utils;
})(window);
