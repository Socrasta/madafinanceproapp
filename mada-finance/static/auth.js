/* ===== MADA FINANCE — Authentification PIN + Mot de passe ===== */
(function (global) {
  'use strict';

  const Auth = {
    failedAttempts: 0,
    lockoutUntil: 0,

    /**
     * Affiche l'écran de connexion. Renvoie une Promise qui se résout
     * quand l'utilisateur est authentifié.
     */
    showLogin() {
      return new Promise((resolve) => {
        const root = document.getElementById('app-root');
        const settings = DB.state.settings;
        const appLogo = settings.appLogo;
        const accent = Utils.accentColors[settings.accent] || Utils.accentColors.default;

        root.innerHTML = `
          <div class="auth-screen">
            <div class="auth-bg"></div>
            <div class="auth-card">
              <div class="auth-logo">
                ${appLogo ? `<img src="${appLogo}" alt="logo"/>` : '<span>MF</span>'}
              </div>
              <h1 class="auth-title">MADA FINANCE</h1>
              <p class="auth-subtitle">Gestion financière premium</p>

              <div class="auth-tabs">
                <button class="auth-tab active" data-tab="login"><i class="fa-solid fa-key"></i> Connexion</button>
                <button class="auth-tab" data-tab="users"><i class="fa-solid fa-users"></i> Comptes</button>
              </div>

              <div id="auth-panel-login" class="auth-panel active">
                <div class="auth-field">
                  <label><i class="fa-solid fa-hashtag"></i> Code PIN (4 chiffres)</label>
                  <div class="pin-row">
                    <input type="password" maxlength="1" class="pin-cell" data-pin="0" inputmode="numeric" pattern="[0-9]*" autocomplete="off"/>
                    <input type="password" maxlength="1" class="pin-cell" data-pin="1" inputmode="numeric" pattern="[0-9]*" autocomplete="off"/>
                    <input type="password" maxlength="1" class="pin-cell" data-pin="2" inputmode="numeric" pattern="[0-9]*" autocomplete="off"/>
                    <input type="password" maxlength="1" class="pin-cell" data-pin="3" inputmode="numeric" pattern="[0-9]*" autocomplete="off"/>
                  </div>
                </div>
                <div class="auth-field">
                  <label><i class="fa-solid fa-lock"></i> Mot de passe</label>
                  <div class="pwd-wrap">
                    <input type="password" id="auth-password" placeholder="Entrez votre mot de passe" autocomplete="current-password"/>
                    <button type="button" class="pwd-toggle" id="pwd-toggle"><i class="fa-solid fa-eye"></i></button>
                  </div>
                </div>
                <div id="auth-error" class="auth-error" style="display:none"></div>
                <button class="btn-auth" id="btn-login"><i class="fa-solid fa-arrow-right-to-bracket"></i> Se connecter</button>
                <div class="auth-help">
                  <i class="fa-solid fa-circle-info"></i> Admin par défaut : PIN <strong>1234</strong> · Mot de passe <strong>admin</strong>
                </div>
              </div>

              <div id="auth-panel-users" class="auth-panel">
                <p class="auth-users-label">Cliquez sur un compte pour l'identifier rapidement</p>
                <div class="auth-users-list">
                  ${DB.state.users.map(u => `
                    <div class="auth-user-card" data-user="${u.id}">
                      <div class="auth-user-avatar">
                        ${u.avatar ? `<img src="${u.avatar}"/>` : Utils.initials(u.name)}
                      </div>
                      <div class="auth-user-info">
                        <div class="auth-user-name">${Utils.escape(u.name)}</div>
                        <div class="auth-user-role">
                          ${u.isAdmin ? '<span class="tag tag-primary"><i class="fa-solid fa-crown"></i> Admin</span>' : `<span class="tag tag-info">${Utils.escape(u.role)}</span>`}
                        </div>
                      </div>
                      <i class="fa-solid fa-chevron-right"></i>
                    </div>
                  `).join('')}
                </div>
              </div>

              <div class="auth-footer">
                <span>© ${new Date().getFullYear()} MADA FINANCE</span>
                <span>•</span>
                <span>Madagascar</span>
              </div>
            </div>
          </div>
        `;

        // Tab switching
        document.querySelectorAll('.auth-tab').forEach(t => {
          t.addEventListener('click', () => {
            document.querySelectorAll('.auth-tab').forEach(x => x.classList.remove('active'));
            t.classList.add('active');
            document.querySelectorAll('.auth-panel').forEach(p => p.classList.remove('active'));
            document.getElementById('auth-panel-' + t.dataset.tab).classList.add('active');
          });
        });

        // PIN navigation
        const pinCells = document.querySelectorAll('.pin-cell');
        pinCells.forEach((cell, idx) => {
          cell.addEventListener('input', (e) => {
            const v = e.target.value.replace(/\D/g, '');
            e.target.value = v;
            if (v && idx < pinCells.length - 1) pinCells[idx + 1].focus();
            // Auto-submit when 4 digits + password filled
            const allFilled = Array.from(pinCells).every(c => c.value.length === 1);
            if (allFilled && document.getElementById('auth-password').value.length >= 1) {
              // optional: do nothing, wait for click
            }
          });
          cell.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace' && !cell.value && idx > 0) {
              pinCells[idx - 1].focus();
            }
            if (e.key === 'Enter') document.getElementById('btn-login').click();
          });
          cell.addEventListener('paste', (e) => {
            e.preventDefault();
            const txt = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, 4);
            txt.split('').forEach((ch, i) => { if (pinCells[i]) pinCells[i].value = ch; });
            if (pinCells[Math.min(txt.length, 3)]) pinCells[Math.min(txt.length, 3)].focus();
          });
        });

        // Show/hide password
        const pwdInput = document.getElementById('auth-password');
        document.getElementById('pwd-toggle').addEventListener('click', () => {
          const isPwd = pwdInput.type === 'password';
          pwdInput.type = isPwd ? 'text' : 'password';
          document.querySelector('#pwd-toggle i').className = isPwd ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
        });
        pwdInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') document.getElementById('btn-login').click();
        });

        // Pre-fill PIN on user-card click
        document.querySelectorAll('.auth-user-card').forEach(c => {
          c.addEventListener('click', () => {
            const userId = c.dataset.user;
            const user = DB.state.users.find(u => u.id === userId);
            if (!user) return;
            // Go back to login tab
            document.querySelector('[data-tab="login"]').click();
            // Pre-fill PIN
            const pin = (user.pin || '').toString();
            pinCells.forEach((cell, i) => { cell.value = pin[i] || ''; });
            // Focus password
            setTimeout(() => pwdInput.focus(), 100);
            Utils.toast(`Saisissez le mot de passe de ${user.name}`, 'info');
          });
        });

        // Submit
        const btn = document.getElementById('btn-login');
        const errEl = document.getElementById('auth-error');
        btn.addEventListener('click', () => {
          // Lockout check
          if (this.lockoutUntil > Date.now()) {
            const left = Math.ceil((this.lockoutUntil - Date.now()) / 1000);
            errEl.style.display = 'block';
            errEl.innerHTML = `<i class="fa-solid fa-clock"></i> Trop de tentatives. Réessayez dans ${left}s.`;
            return;
          }
          const pin = Array.from(pinCells).map(c => c.value).join('');
          const pwd = pwdInput.value;
          if (pin.length !== 4) {
            errEl.style.display = 'block';
            errEl.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Le PIN doit comporter 4 chiffres.';
            return;
          }
          if (!pwd) {
            errEl.style.display = 'block';
            errEl.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Veuillez saisir votre mot de passe.';
            return;
          }
          const user = DB.verifyCredentials(pin, pwd);
          if (user) {
            this.failedAttempts = 0;
            DB.login(user.id);
            errEl.style.display = 'none';
            // Animation de succès
            document.querySelector('.auth-card').classList.add('success');
            setTimeout(() => resolve(user), 400);
          } else {
            this.failedAttempts++;
            errEl.style.display = 'block';
            if (this.failedAttempts >= 5) {
              this.lockoutUntil = Date.now() + 30000;
              this.failedAttempts = 0;
              errEl.innerHTML = '<i class="fa-solid fa-lock"></i> Trop de tentatives. Verrouillage 30 secondes.';
            } else {
              errEl.innerHTML = `<i class="fa-solid fa-circle-xmark"></i> PIN ou mot de passe incorrect. (${5 - this.failedAttempts} tentatives restantes)`;
            }
            // Shake animation
            document.querySelector('.auth-card').classList.add('shake');
            setTimeout(() => document.querySelector('.auth-card').classList.remove('shake'), 500);
            // Reset PIN
            pinCells.forEach(c => c.value = '');
            pinCells[0].focus();
          }
        });

        // Focus first PIN cell
        setTimeout(() => pinCells[0].focus(), 200);
      });
    },

    logoutAndReload() {
      DB.logout();
      window.location.reload();
    }
  };

  global.Auth = Auth;
})(window);
