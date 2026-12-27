/**
 * MedCore Hospital ERP - Toasts & Live Notification Center
 */
(function (window) {
  'use strict';

  function toast(message, type = 'info', duration = 3500) {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const icons = {
      success: 'fa-circle-check text-success',
      error: 'fa-circle-xmark text-danger',
      warning: 'fa-triangle-exclamation text-warning',
      info: 'fa-circle-info text-primary-color'
    };

    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `
      <i class="fa-solid ${icons[type] || icons.info}" style="font-size: 16px; margin-top: 2px;"></i>
      <div style="flex:1; font-size: 13px; line-height: 1.4;">${HMSApp.escapeHtml(message)}</div>
      <button style="background:none;border:none;color:#94a3b8;cursor:pointer;" aria-label="Dismiss">&times;</button>
    `;
    el.querySelector('button').addEventListener('click', () => el.remove());
    container.appendChild(el);

    setTimeout(() => {
      if (el.parentNode) el.remove();
    }, duration);
  }

  function getLiveNotifications() {
    const alerts = [];
    const today = HMSStorage.todayStr(0);

    // 1. Critical Emergency Cases
    const emergencies = HMSStorage.getAll(HMSStorage.KEYS.EMERGENCIES);
    emergencies.filter((e) => e.priority === 'Critical' && e.status !== 'Discharged').forEach((e) => {
      alerts.push({
        type: 'danger',
        icon: 'fa-truck-medical',
        title: `Critical Emergency: ${e.patientName}`,
        sub: `${e.complaint} (${e.status})`,
        module: 'emergency'
      });
    });

    // 2. Low Stock Medicines
    const medicines = HMSStorage.getAll(HMSStorage.KEYS.MEDICINES);
    medicines.filter((m) => Number(m.quantity) <= 20).forEach((m) => {
      alerts.push({
        type: 'warning',
        icon: 'fa-pills',
        title: `Low Stock: ${m.name}`,
        sub: `Only ${m.quantity} units remaining`,
        module: 'pharmacy'
      });
    });

    // 3. Expiring Soon Medicines (within 45 days)
    const now = new Date();
    medicines.forEach((m) => {
      if (!m.expiryDate) return;
      const diffDays = Math.ceil((new Date(m.expiryDate) - now) / (1000 * 60 * 60 * 24));
      if (diffDays <= 45) {
        alerts.push({
          type: diffDays <= 0 ? 'danger' : 'warning',
          icon: 'fa-calendar-xmark',
          title: diffDays <= 0 ? `Expired: ${m.name}` : `Expiring Soon: ${m.name}`,
          sub: `Expiry: ${m.expiryDate} (${diffDays <= 0 ? 'Expired' : diffDays + ' days'})`,
          module: 'pharmacy'
        });
      }
    });

    // 4. Pending Payments
    const invoices = HMSStorage.getAll(HMSStorage.KEYS.INVOICES);
    invoices.filter((inv) => inv.status === 'Pending' || inv.status === 'Partially Paid').forEach((inv) => {
      const p = HMSStorage.getById(HMSStorage.KEYS.PATIENTS, inv.patientId);
      alerts.push({
        type: 'info',
        icon: 'fa-file-invoice-dollar',
        title: `Payment ${inv.status}: ${inv.invoiceNo}`,
        sub: `Patient: ${p ? p.name : inv.patientId}`,
        module: 'billing'
      });
    });

    // 5. Today's Upcoming Appointments
    const user = HMSAuth.getCurrentUser();
    const appts = HMSStorage.getAll(HMSStorage.KEYS.APPOINTMENTS);
    appts.filter((a) => {
      if (a.date !== today || (a.status !== 'Scheduled' && a.status !== 'Confirmed')) return false;
      if (user?.role === 'Doctor' && user.doctorId) return a.doctorId === user.doctorId;
      return true;
    }).forEach((a) => {
      const p = HMSStorage.getById(HMSStorage.KEYS.PATIENTS, a.patientId);
      alerts.push({
        type: 'info',
        icon: 'fa-calendar-check',
        title: `Upcoming Today (${a.timeSlot})`,
        sub: `${p ? p.name : a.patientId} - ${a.department}`,
        module: 'appointments'
      });
    });

    return alerts;
  }

  function refreshNotificationUI() {
    const badge = document.getElementById('notifBadge');
    const dropdown = document.getElementById('notifDropdown');
    if (!badge || !dropdown) return;

    const alerts = getLiveNotifications().filter((a) => HMSAuth.hasModuleAccess(a.module));
    if (alerts.length > 0) {
      badge.textContent = alerts.length > 9 ? '9+' : alerts.length;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }

    const colorMap = {
      danger: 'background: var(--danger-bg); color: var(--danger);',
      warning: 'background: var(--warning-bg); color: var(--warning-text);',
      info: 'background: var(--info-bg); color: var(--info);'
    };

    dropdown.innerHTML = `
      <div style="padding: 12px 16px; border-bottom: 1px solid var(--border-light); display:flex; justify-content:space-between; align-items:center;">
        <span class="fw-700 fs-md">Notifications</span>
        <span class="badge badge-info">${alerts.length} Active</span>
      </div>
      <div style="max-height: 320px; overflow-y: auto;">
        ${alerts.length === 0
          ? '<div class="empty-state" style="padding: 24px;"><i class="fa-regular fa-bell-slash" style="font-size:24px;"></i><p class="fs-sm">All caught up!</p></div>'
          : alerts.slice(0, 10).map((a) => `
            <div class="dropdown-item" data-notif-module="${a.module}" style="align-items:flex-start; border-bottom: 1px solid var(--border-light);">
              <div style="width:32px;height:32px;border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0;${colorMap[a.type] || colorMap.info}">
                <i class="fa-solid ${a.icon}"></i>
              </div>
              <div style="min-width:0; flex:1;">
                <div class="fw-600 fs-sm truncate">${HMSApp.escapeHtml(a.title)}</div>
                <div class="fs-xs text-muted truncate">${HMSApp.escapeHtml(a.sub)}</div>
              </div>
            </div>
          `).join('')}
      </div>
    `;

    dropdown.querySelectorAll('[data-notif-module]').forEach((item) => {
      item.addEventListener('click', () => {
        dropdown.classList.remove('open');
        HMSApp.navigate(item.dataset.notifModule);
      });
    });
  }

  window.HMSNotifications = {
    toast,
    getLiveNotifications,
    refreshNotificationUI
  };
})(window);
