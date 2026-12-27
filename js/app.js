/**
 * MedCore Hospital ERP - Core Application Shell, Router & Reusable UI Helpers
 */
(function (window) {
  'use strict';

  const NAV_SECTIONS = [
    {
      title: 'Overview',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: 'fa-chart-pie', subtitle: 'Overview & Live Metrics' }
      ]
    },
    {
      title: 'Clinical Operations',
      items: [
        { id: 'patients', label: 'Patients', icon: 'fa-hospital-user', subtitle: 'Patient Directory & EHR' },
        { id: 'doctors', label: 'Doctors', icon: 'fa-user-doctor', subtitle: 'Medical Staff & Schedules' },
        { id: 'appointments', label: 'Appointments', icon: 'fa-calendar-check', subtitle: 'Booking & Calendar' },
        { id: 'opd', label: 'OPD & Reception', icon: 'fa-clipboard-list', subtitle: 'Live Queue & Token Desk' },
        { id: 'admissions', label: 'IPD & Admissions', icon: 'fa-bed-pulse', subtitle: 'Wards, Beds & Discharges' },
        { id: 'emergency', label: 'Emergency / ER', icon: 'fa-truck-medical', subtitle: 'Triage & Critical Care', badgeKey: 'emergency' }
      ]
    },
    {
      title: 'Diagnostics & Pharmacy',
      items: [
        { id: 'pharmacy', label: 'Pharmacy', icon: 'fa-pills', subtitle: 'Inventory & POS Sales' },
        { id: 'laboratory', label: 'Laboratory', icon: 'fa-flask-vial', subtitle: 'Lab Tests & Reports' }
      ]
    },
    {
      title: 'Administration',
      items: [
        { id: 'departments', label: 'Departments', icon: 'fa-building-user', subtitle: 'Clinical Units & Heads' },
        { id: 'billing', label: 'Billing & Invoices', icon: 'fa-file-invoice-dollar', subtitle: 'Payments & Revenue' },
        { id: 'staff', label: 'Staff Directory', icon: 'fa-users-gear', subtitle: 'Nurses, Techs & Support' },
        { id: 'reports', label: 'Reports & Analytics', icon: 'fa-chart-line', subtitle: 'Insights & CSV Exports' },
        { id: 'settings', label: 'Settings', icon: 'fa-gear', subtitle: 'Hospital Config & Backup' }
      ]
    }
  ];

  const modules = {};
  let currentModule = 'dashboard';
  let activeCharts = [];

  function registerModule(id, renderFn) {
    modules[id] = renderFn;
  }

  function registerChart(chartInstance) {
    if (chartInstance) activeCharts.push(chartInstance);
    return chartInstance;
  }

  function destroyCharts() {
    activeCharts.forEach((c) => {
      try { c.destroy(); } catch (e) {}
    });
    activeCharts = [];
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatCurrency(amount) {
    const settings = HMSStorage.getSettings();
    const sym = settings.currency || '$';
    const num = Number(amount) || 0;
    return sym + num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr + (dateStr.length === 10 ? 'T00:00:00' : ''));
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function initials(name) {
    if (!name) return '??';
    const parts = name.replace(/^Dr\.\s+/i, '').trim().split(/\s+/);
    return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'U';
  }

  function badgeForStatus(status) {
    const map = {
      'Available': 'badge-success',
      'Active': 'badge-success',
      'Completed': 'badge-success',
      'Paid': 'badge-success',
      'Discharged': 'badge-success',
      'Recovered': 'badge-success',
      'Stabilized': 'badge-success',
      'Confirmed': 'badge-info',
      'Checked In': 'badge-purple',
      'In Consultation': 'badge-purple',
      'Processing': 'badge-info',
      'Sample Collected': 'badge-purple',
      'Admitted': 'badge-info',
      'Admitted (IPD)': 'badge-info',
      'Outpatient': 'badge-info',
      'On Duty': 'badge-info',
      'Scheduled': 'badge-neutral',
      'Pending': 'badge-warning',
      'Waiting': 'badge-warning',
      'Waiting Triage': 'badge-warning',
      'Partially Paid': 'badge-warning',
      'Under Observation': 'badge-warning',
      'In Surgery': 'badge-warning',
      'On Leave': 'badge-neutral',
      'Low': 'badge-info',
      'Medium': 'badge-warning',
      'High': 'badge-danger',
      'Critical': 'badge-danger',
      'Emergency': 'badge-danger',
      'In Treatment': 'badge-danger',
      'Cancelled': 'badge-danger',
      'No Show': 'badge-danger',
      'Occupied': 'badge-danger'
    };
    const cls = map[status] || 'badge-neutral';
    return `<span class="badge ${cls}">${escapeHtml(status)}</span>`;
  }

  function applyBrandingAndTheme() {
    const settings = HMSStorage.getSettings();
    const brandName = document.getElementById('brandName');
    const brandTagline = document.getElementById('brandTagline');
    const brandLogo = document.getElementById('brandLogo');
    if (brandName) brandName.textContent = settings.hospitalName || 'MedCore Hospital';
    if (brandTagline) brandTagline.textContent = settings.tagline || 'Healthcare ERP';
    if (brandLogo && settings.logo) brandLogo.src = settings.logo;
    document.title = `${settings.hospitalName || 'MedCore'} | Hospital ERP`;

    document.body.classList.remove('theme-clinical', 'theme-royal');
    if (settings.theme === 'clinical') document.body.classList.add('theme-clinical');
    if (settings.theme === 'royal') document.body.classList.add('theme-royal');
  }

  function renderSidebar() {
    const nav = document.getElementById('sidebarNav');
    if (!nav) return;

    const activeEmergencies = HMSStorage.getAll(HMSStorage.KEYS.EMERGENCIES).filter((e) => e.status !== 'Discharged').length;

    nav.innerHTML = NAV_SECTIONS.map((sec) => {
      const visibleItems = sec.items.filter((item) => HMSAuth.hasModuleAccess(item.id));
      if (!visibleItems.length) return '';
      return `
        <div class="nav-section">
          <div class="nav-section-title">${sec.title}</div>
          ${visibleItems.map((item) => {
            const isActive = item.id === currentModule ? 'active' : '';
            const badgeHtml = item.badgeKey === 'emergency' && activeEmergencies > 0
              ? `<span class="nav-badge">${activeEmergencies}</span>` : '';
            return `
              <div class="nav-item ${isActive}" data-module="${item.id}" title="${item.label}">
                <i class="fa-solid ${item.icon}"></i>
                <span class="nav-label">${item.label}</span>
                ${badgeHtml}
              </div>
            `;
          }).join('')}
        </div>
      `;
    }).join('');

    nav.querySelectorAll('.nav-item').forEach((el) => {
      el.addEventListener('click', () => {
        navigate(el.dataset.module);
        closeMobileSidebar();
      });
    });
  }

  function updateHeaderUser() {
    const user = HMSAuth.getCurrentUser();
    if (!user) return;
    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setTxt('sidebarUserAvatar', user.avatar || initials(user.name));
    setTxt('sidebarUserName', user.name);
    setTxt('sidebarUserRole', user.role);
    setTxt('headerUserAvatar', user.avatar || initials(user.name));
    setTxt('headerUserName', user.name);
    setTxt('headerUserRole', user.role);
  }

  function navigate(moduleId, params = {}) {
    currentModule = moduleId;
    window.location.hash = moduleId;

    if (!HMSAuth.hasModuleAccess(moduleId)) {
      HMSNotifications.toast('Access denied for your role.', 'error');
      renderSidebar();
      destroyCharts();
      const titleEl = document.getElementById('headerPageTitle');
      const subEl = document.getElementById('headerBreadcrumb');
      if (titleEl) titleEl.textContent = 'Access Denied';
      if (subEl) subEl.textContent = 'Restricted Module';
      const main = document.getElementById('mainContent');
      if (main) {
        main.innerHTML = `
          <div class="card" style="max-width:520px;margin:48px auto;">
            <div class="empty-state" style="padding:48px 28px;">
              <i class="fa-solid fa-shield-halved text-danger" style="font-size:48px;color:var(--danger);"></i>
              <h3 style="font-size:20px;font-weight:700;margin-top:8px;">Access Denied</h3>
              <p class="text-muted fs-sm mt-2 mb-4">Your current role (<strong>${escapeHtml(HMSAuth.getCurrentUser()?.role || 'Unknown')}</strong>) does not have permission to view the <strong>${escapeHtml(moduleId)}</strong> module.</p>
              <button class="btn btn-primary" onclick="HMSApp.navigate('dashboard')"><i class="fa-solid fa-arrow-left"></i> Return to Dashboard</button>
            </div>
          </div>
        `;
      }
      return;
    }

    // Update header title
    let meta = { label: 'Dashboard', subtitle: 'Overview & Live Metrics' };
    NAV_SECTIONS.forEach((s) => s.items.forEach((i) => { if (i.id === moduleId) meta = i; }));
    const titleEl = document.getElementById('headerPageTitle');
    const subEl = document.getElementById('headerBreadcrumb');
    if (titleEl) titleEl.textContent = meta.label;
    if (subEl) subEl.textContent = meta.subtitle;

    renderSidebar();
    destroyCharts();

    const main = document.getElementById('mainContent');
    if (main) {
      if (modules[moduleId]) {
        modules[moduleId](main, params);
      } else {
        main.innerHTML = `<div class="empty-state"><i class="fa-solid fa-cubes"></i><h4>Module "${escapeHtml(moduleId)}" not loaded</h4></div>`;
      }
    }
    HMSNotifications.refreshNotificationUI();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Modal System
  function openModal({ title, body, footer = '', size = '' }) {
    const backdrop = document.getElementById('globalModal');
    const dialog = document.getElementById('globalModalDialog');
    const titleEl = document.getElementById('globalModalTitle');
    const bodyEl = document.getElementById('globalModalBody');
    const footerEl = document.getElementById('globalModalFooter');

    dialog.className = 'modal-dialog' + (size ? ` modal-${size}` : '');
    titleEl.textContent = title;
    bodyEl.innerHTML = body;
    footerEl.innerHTML = footer;
    footerEl.style.display = footer ? 'flex' : 'none';
    backdrop.classList.add('open');
  }

  function closeModal() {
    const backdrop = document.getElementById('globalModal');
    if (backdrop) backdrop.classList.remove('open');
  }

  function confirmDialog({ title = 'Confirm Action', message, confirmText = 'Confirm', confirmClass = 'btn-danger', onConfirm }) {
    openModal({
      title,
      size: 'sm',
      body: `<p class="fs-md text-secondary">${escapeHtml(message)}</p>`,
      footer: `
        <button type="button" class="btn btn-secondary" id="confirmCancelBtn">Cancel</button>
        <button type="button" class="btn ${confirmClass}" id="confirmOkBtn">${escapeHtml(confirmText)}</button>
      `
    });
    document.getElementById('confirmCancelBtn').addEventListener('click', closeModal);
    document.getElementById('confirmOkBtn').addEventListener('click', () => {
      closeModal();
      if (typeof onConfirm === 'function') onConfirm();
    });
  }

  function renderPagination(totalItems, currentPage, pageSize, onPageChange) {
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const start = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
    const end = Math.min(totalItems, currentPage * pageSize);

    let buttons = `<button class="page-btn" ${currentPage <= 1 ? 'disabled' : ''} data-page="${currentPage - 1}"><i class="fa-solid fa-chevron-left"></i></button>`;
    for (let p = 1; p <= totalPages; p++) {
      if (totalPages > 7 && Math.abs(p - currentPage) > 2 && p !== 1 && p !== totalPages) {
        if (p === 2 || p === totalPages - 1) buttons += `<span class="px-1">...</span>`;
        continue;
      }
      buttons += `<button class="page-btn ${p === currentPage ? 'active' : ''}" data-page="${p}">${p}</button>`;
    }
    buttons += `<button class="page-btn" ${currentPage >= totalPages ? 'disabled' : ''} data-page="${currentPage + 1}"><i class="fa-solid fa-chevron-right"></i></button>`;

    const wrap = document.createElement('div');
    wrap.className = 'pagination-bar';
    wrap.innerHTML = `
      <div>Showing <strong>${start}–${end}</strong> of <strong>${totalItems}</strong> records</div>
      <div class="pagination-controls">${buttons}</div>
    `;
    wrap.querySelectorAll('[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = parseInt(btn.dataset.page, 10);
        if (p >= 1 && p <= totalPages) onPageChange(p);
      });
    });
    return wrap;
  }

  function closeMobileSidebar() {
    document.getElementById('sidebar')?.classList.remove('mobile-open');
    document.getElementById('sidebarOverlay')?.classList.remove('active');
  }

  function setupGlobalSearch() {
    const input = document.getElementById('globalSearchInput');
    const resultsBox = document.getElementById('globalSearchResults');
    if (!input || !resultsBox) return;

    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      if (q.length < 2) {
        resultsBox.classList.remove('open');
        return;
      }
      const matches = [];
      const user = HMSAuth.getCurrentUser();
      if (HMSAuth.hasModuleAccess('patients')) {
        const accessibleIds = HMSPermissions.getAccessiblePatientIds(user);
        HMSStorage.getAll(HMSStorage.KEYS.PATIENTS)
          .filter((p) => accessibleIds.includes(p.id) && (p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q)))
          .slice(0, 4)
          .forEach((p) => matches.push({ type: 'Patient', title: p.name, sub: `${p.id} • ${p.phone}`, module: 'patients', id: p.id }));
      }
      if (HMSAuth.hasModuleAccess('doctors')) {
        HMSStorage.getAll(HMSStorage.KEYS.DOCTORS)
          .filter((d) => d.name.toLowerCase().includes(q) || d.specialization.toLowerCase().includes(q))
          .slice(0, 3)
          .forEach((d) => matches.push({ type: 'Doctor', title: d.name, sub: `${d.department} • ${d.specialization}`, module: 'doctors', id: d.id }));
      }
      if (HMSAuth.hasModuleAccess('pharmacy')) {
        HMSStorage.getAll(HMSStorage.KEYS.MEDICINES)
          .filter((m) => m.name.toLowerCase().includes(q))
          .slice(0, 3)
          .forEach((m) => matches.push({ type: 'Medicine', title: m.name, sub: `Qty: ${m.quantity} • ${m.category}`, module: 'pharmacy', id: m.id }));
      }

      resultsBox.innerHTML = matches.length
        ? matches.map((m) => `
            <div class="dropdown-item" data-search-mod="${m.module}">
              <span class="badge badge-info">${m.type}</span>
              <div style="min-width:0; flex:1;">
                <div class="fw-600 fs-sm truncate">${escapeHtml(m.title)}</div>
                <div class="fs-xs text-muted truncate">${escapeHtml(m.sub)}</div>
              </div>
            </div>
          `).join('')
        : '<div class="p-3 fs-sm text-muted text-center" style="padding:16px;">No matching records found</div>';

      resultsBox.classList.add('open');
      resultsBox.querySelectorAll('[data-search-mod]').forEach((el) => {
        el.addEventListener('click', () => {
          resultsBox.classList.remove('open');
          input.value = '';
          navigate(el.dataset.searchMod);
        });
      });
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.header-search')) resultsBox.classList.remove('open');
    });
  }

  function initApp() {
    if (!HMSAuth.requireAuth()) return;

    applyBrandingAndTheme();
    updateHeaderUser();

    // Sidebar controls
    document.getElementById('collapseSidebarBtn')?.addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('collapsed');
    });
    document.getElementById('mobileMenuBtn')?.addEventListener('click', () => {
      document.getElementById('sidebar').classList.add('mobile-open');
      document.getElementById('sidebarOverlay').classList.add('active');
    });
    document.getElementById('sidebarOverlay')?.addEventListener('click', closeMobileSidebar);

    // Logout buttons
    document.getElementById('sidebarLogoutBtn')?.addEventListener('click', HMSAuth.logout);
    document.getElementById('headerLogoutBtn')?.addEventListener('click', HMSAuth.logout);

    // Modal close
    document.getElementById('globalModalClose')?.addEventListener('click', closeModal);
    document.getElementById('globalModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'globalModal') closeModal();
    });

    // Dropdowns
    const notifBtn = document.getElementById('notifBtn');
    const notifDrop = document.getElementById('notifDropdown');
    const profBtn = document.getElementById('profileMenuBtn');
    const profDrop = document.getElementById('profileDropdown');

    notifBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      profDrop?.classList.remove('open');
      HMSNotifications.refreshNotificationUI();
      notifDrop?.classList.toggle('open');
    });

    profBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      notifDrop?.classList.remove('open');
      profDrop?.classList.toggle('open');
    });

    profDrop?.querySelectorAll('[data-nav]').forEach((el) => {
      if (!HMSAuth.hasModuleAccess(el.dataset.nav)) {
        el.style.display = 'none';
      }
      el.addEventListener('click', () => {
        profDrop.classList.remove('open');
        navigate(el.dataset.nav);
      });
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.dropdown-wrap')) {
        notifDrop?.classList.remove('open');
        profDrop?.classList.remove('open');
      }
    });

    setupGlobalSearch();

    const initialHash = window.location.hash.replace('#', '');
    navigate(initialHash && HMSAuth.hasModuleAccess(initialHash) ? initialHash : 'dashboard');
  }

  document.addEventListener('DOMContentLoaded', initApp);

  window.HMSApp = {
    registerModule,
    registerChart,
    navigate,
    openModal,
    closeModal,
    confirmDialog,
    renderPagination,
    escapeHtml,
    formatCurrency,
    formatDate,
    initials,
    badgeForStatus,
    applyBrandingAndTheme,
    updateHeaderUser,
    renderSidebar
  };
})(window);
