/**
 * MedCore Hospital ERP - Settings, Profile, Backup & Demo Reset
 */
(function (window) {
  'use strict';

  function renderSettings(container) {
    if (!HMSAuth.can('settings', 'manage')) {
      HMSApp.navigate('dashboard');
      return;
    }
    const settings = HMSStorage.getSettings();
    const user = HMSAuth.getCurrentUser();

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left">
          <h2>System Settings</h2>
          <p>Configure hospital branding, theme, user profile, and LocalStorage backup</p>
        </div>
      </div>

      <div class="dashboard-bottom-grid" style="grid-template-columns: 1.3fr 1fr;">
        <!-- Hospital Configuration -->
        <div class="card">
          <div class="card-header"><h3 class="card-title"><i class="fa-solid fa-hospital text-primary-color"></i> Hospital Profile &amp; Branding</h3></div>
          <div class="card-body">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Hospital Name</label>
                <input type="text" id="setHospName" class="form-control" value="${HMSApp.escapeHtml(settings.hospitalName)}" />
              </div>
              <div class="form-group">
                <label class="form-label">Tagline</label>
                <input type="text" id="setTagline" class="form-control" value="${HMSApp.escapeHtml(settings.tagline || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Contact Email</label>
                <input type="email" id="setEmail" class="form-control" value="${HMSApp.escapeHtml(settings.email)}" />
              </div>
              <div class="form-group">
                <label class="form-label">Phone Number</label>
                <input type="text" id="setPhone" class="form-control" value="${HMSApp.escapeHtml(settings.phone)}" />
              </div>
              <div class="form-group full-width">
                <label class="form-label">Address</label>
                <input type="text" id="setAddress" class="form-control" value="${HMSApp.escapeHtml(settings.address)}" />
              </div>
              <div class="form-group">
                <label class="form-label">Currency Symbol</label>
                <select id="setCurrency" class="form-control">
                  <option value="$" ${settings.currency === '$' ? 'selected' : ''}>$ (USD)</option>
                  <option value="€" ${settings.currency === '€' ? 'selected' : ''}>€ (EUR)</option>
                  <option value="£" ${settings.currency === '£' ? 'selected' : ''}>£ (GBP)</option>
                  <option value="₹" ${settings.currency === '₹' ? 'selected' : ''}>₹ (INR)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Default Tax Rate (%)</label>
                <input type="number" id="setTax" class="form-control" value="${settings.taxRate ?? 5}" min="0" max="50" />
              </div>
              <div class="form-group">
                <label class="form-label">UI Theme Accent</label>
                <select id="setTheme" class="form-control">
                  <option value="default" ${settings.theme === 'default' ? 'selected' : ''}>Medical Sky Blue (Default)</option>
                  <option value="clinical" ${settings.theme === 'clinical' ? 'selected' : ''}>Clinical Teal</option>
                  <option value="royal" ${settings.theme === 'royal' ? 'selected' : ''}>Royal Healthcare Blue</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Hospital Logo Upload</label>
                <input type="file" id="setLogoFile" class="form-control" accept="image/*" />
              </div>
            </div>
            <div class="mt-4 d-flex justify-between align-center">
              <button class="btn btn-outline btn-sm" id="resetLogoBtn">Reset Default Logo</button>
              <button class="btn btn-primary" id="saveSettingsBtn"><i class="fa-solid fa-floppy-disk"></i> Save Hospital Settings</button>
            </div>
          </div>
        </div>

        <!-- Profile & Data Management -->
        <div class="d-flex" style="flex-direction:column; gap:20px;">
          <div class="card">
            <div class="card-header"><h3 class="card-title"><i class="fa-solid fa-user-shield text-primary-color"></i> Account &amp; Password (Demo)</h3></div>
            <div class="card-body">
              <div class="form-group mb-3">
                <label class="form-label">Display Name</label>
                <input type="text" id="profName" class="form-control" value="${HMSApp.escapeHtml(user.name)}" />
              </div>
              <div class="form-group mb-3">
                <label class="form-label">New Password (Optional)</label>
                <input type="password" id="profPass" class="form-control" placeholder="Leave blank to keep current" />
              </div>
              <button class="btn btn-primary w-100" id="saveProfileBtn">Update Profile</button>
            </div>
          </div>

          <div class="card">
            <div class="card-header"><h3 class="card-title"><i class="fa-solid fa-database text-primary-color"></i> Data Backup &amp; Demo Reset</h3></div>
            <div class="card-body d-flex" style="flex-direction:column; gap:10px;">
              <button class="btn btn-outline w-100" id="exportJsonBtn"><i class="fa-solid fa-download"></i> Export LocalStorage JSON Backup</button>
              <label class="btn btn-outline w-100" style="cursor:pointer;">
                <i class="fa-solid fa-upload"></i> Import JSON Backup
                <input type="file" id="importJsonInput" accept=".json" class="hidden" />
              </label>
              <button class="btn btn-danger w-100 mt-2" id="resetDemoBtn"><i class="fa-solid fa-rotate"></i> Reset All Demo Data</button>
            </div>
          </div>
        </div>
      </div>
    `;

    let uploadedLogo = settings.logo;
    document.getElementById('setLogoFile').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => { uploadedLogo = reader.result; HMSNotifications.toast('Logo loaded. Click Save to apply.', 'info'); };
      reader.readAsDataURL(file);
    });

    document.getElementById('resetLogoBtn').addEventListener('click', () => {
      uploadedLogo = 'assets/icons/logo.svg';
      HMSNotifications.toast('Default logo selected. Click Save to apply.', 'info');
    });

    document.getElementById('saveSettingsBtn').addEventListener('click', () => {
      HMSStorage.saveSettings({
        hospitalName: document.getElementById('setHospName').value.trim() || 'MedCore General Hospital',
        tagline: document.getElementById('setTagline').value.trim(),
        email: document.getElementById('setEmail').value.trim(),
        phone: document.getElementById('setPhone').value.trim(),
        address: document.getElementById('setAddress').value.trim(),
        currency: document.getElementById('setCurrency').value,
        taxRate: Number(document.getElementById('setTax').value) || 0,
        theme: document.getElementById('setTheme').value,
        logo: uploadedLogo
      });
      HMSApp.applyBrandingAndTheme();
      HMSNotifications.toast('Hospital settings saved!', 'success');
    });

    document.getElementById('saveProfileBtn').addEventListener('click', () => {
      const name = document.getElementById('profName').value.trim();
      const pass = document.getElementById('profPass').value;
      if (!name) { HMSNotifications.toast('Display name cannot be empty.', 'error'); return; }
      const patch = { name, avatar: HMSApp.initials(name) };
      if (pass) patch.password = pass;
      HMSAuth.updateSessionProfile(patch);
      HMSApp.updateHeaderUser();
      HMSNotifications.toast('Profile updated!', 'success');
    });

    document.getElementById('exportJsonBtn').addEventListener('click', () => {
      const data = HMSStorage.exportAllData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `medcore-hms-backup-${HMSStorage.todayStr(0)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      HMSNotifications.toast('JSON backup exported!', 'success');
    });

    document.getElementById('importJsonInput').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          HMSStorage.importAllData(parsed);
          HMSApp.applyBrandingAndTheme();
          HMSNotifications.toast('Backup imported successfully!', 'success');
          HMSApp.navigate('dashboard');
        } catch (err) {
          HMSNotifications.toast('Invalid JSON backup file.', 'error');
        }
      };
      reader.readAsText(file);
    });

    document.getElementById('resetDemoBtn').addEventListener('click', () => {
      HMSApp.confirmDialog({
        title: 'Reset Demo Data',
        message: 'This will erase all custom changes and restore the initial hospital sample dataset. Continue?',
        confirmText: 'Reset Data',
        onConfirm: () => {
          HMSStorage.resetDemoData();
          HMSApp.applyBrandingAndTheme();
          HMSNotifications.toast('Demo data restored to defaults.', 'success');
          HMSApp.navigate('dashboard');
        }
      });
    });
  }

  HMSApp.registerModule('settings', renderSettings);
})(window);
