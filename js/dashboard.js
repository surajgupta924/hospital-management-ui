/**
 * MedCore Hospital ERP - Main Overview Dashboard
 */
(function (window) {
  'use strict';

  function calcInvoiceTotal(inv) {
    const sub = (Number(inv.consultationFee) || 0) + (Number(inv.labCharges) || 0) +
      (Number(inv.medicineCharges) || 0) + (Number(inv.admissionCharges) || 0) + (Number(inv.otherCharges) || 0);
    const afterDiscount = Math.max(0, sub - (Number(inv.discount) || 0));
    const tax = afterDiscount * ((Number(inv.taxPercent) || 0) / 100);
    return afterDiscount + tax;
  }

  function renderDashboard(container) {
    const user = HMSAuth.getCurrentUser();
    const today = HMSStorage.todayStr(0);
    const accessiblePatIds = HMSPermissions.getAccessiblePatientIds(user);
    const patients = HMSStorage.getAll(HMSStorage.KEYS.PATIENTS).filter((p) => accessiblePatIds.includes(p.id));
    const doctors = HMSStorage.getAll(HMSStorage.KEYS.DOCTORS);
    let appointments = HMSStorage.getAll(HMSStorage.KEYS.APPOINTMENTS);
    if (user?.role === 'Doctor' && user.doctorId) {
      appointments = appointments.filter((a) => a.doctorId === user.doctorId);
    }
    const beds = HMSStorage.getAll(HMSStorage.KEYS.BEDS);
    const invoices = HMSStorage.getAll(HMSStorage.KEYS.INVOICES);
    const emergencies = HMSStorage.getAll(HMSStorage.KEYS.EMERGENCIES);
    const logs = HMSStorage.getAll(HMSStorage.KEYS.ACTIVITY_LOGS);
    const alerts = HMSNotifications.getLiveNotifications().filter((a) => HMSAuth.hasModuleAccess(a.module));
    const canSeeFinancials = HMSPermissions.canViewFinancials(user);

    const todaysAppts = appointments.filter((a) => a.date === today);
    const availableBeds = beds.filter((b) => b.status === 'Available').length;
    const occupiedBeds = beds.filter((b) => b.status === 'Occupied').length;
    const activeEmergencies = emergencies.filter((e) => e.status !== 'Discharged').length;

    let totalRevenue = 0;
    let pendingPayments = 0;
    invoices.forEach((inv) => {
      if (inv.status === 'Cancelled') return;
      const total = calcInvoiceTotal(inv);
      const paid = Number(inv.paidAmount) || 0;
      totalRevenue += paid;
      if (total > paid) pendingPayments += (total - paid);
    });

    const quickActions = [
      { label: 'Register Patient', icon: 'fa-user-plus', module: 'patients', action: 'new' },
      { label: 'Book Appointment', icon: 'fa-calendar-plus', module: 'appointments', action: 'new' },
      { label: 'OPD Check-in', icon: 'fa-clipboard-check', module: 'opd' },
      { label: 'Admit Patient', icon: 'fa-bed-pulse', module: 'admissions', action: 'new' },
      { label: 'Create Invoice', icon: 'fa-file-invoice-dollar', module: 'billing', action: 'new' },
      { label: 'Emergency Triage', icon: 'fa-truck-medical', module: 'emergency', action: 'new' }
    ].filter((q) => HMSAuth.can(q.module, q.action === 'new' ? 'create' : 'view'));

    // Ward Occupancy Breakdown
    const wards = {};
    beds.forEach((b) => {
      if (!wards[b.ward]) wards[b.ward] = { total: 0, occupied: 0 };
      wards[b.ward].total++;
      if (b.status === 'Occupied') wards[b.ward].occupied++;
    });

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left">
          <h2>Hospital Operations Overview</h2>
          <p>Real-time clinical, occupancy, and financial metrics for ${HMSApp.formatDate(today)}</p>
        </div>
        <div class="page-header-actions">
          ${HMSAuth.hasModuleAccess('reports') ? `<button class="btn btn-outline" id="dashGoReports"><i class="fa-solid fa-chart-line"></i> View Reports</button>` : ''}
          ${HMSAuth.hasModuleAccess('appointments') ? `<button class="btn btn-primary" id="dashQuickAppt"><i class="fa-solid fa-plus"></i> New Appointment</button>` : ''}
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="quick-actions-grid">
        ${quickActions.map((q) => `
          <button class="quick-action-btn" data-qa-mod="${q.module}" data-qa-act="${q.action || ''}">
            <div class="quick-action-icon"><i class="fa-solid ${q.icon}"></i></div>
            <span class="quick-action-label">${q.label}</span>
          </button>
        `).join('')}
      </div>

      <!-- 8 KPI Cards -->
      <div class="kpi-grid">
        <div class="kpi-card">
          <div>
            <div class="kpi-label">Total Patients</div>
            <div class="kpi-value">${patients.length}</div>
            <div class="kpi-sub"><i class="fa-solid fa-arrow-trend-up text-success"></i> Active EHR records</div>
          </div>
          <div class="kpi-icon blue"><i class="fa-solid fa-hospital-user"></i></div>
        </div>

        <div class="kpi-card">
          <div>
            <div class="kpi-label">Total Doctors</div>
            <div class="kpi-value">${doctors.length}</div>
            <div class="kpi-sub">${doctors.filter((d) => d.status === 'Available' || d.status === 'On Duty').length} available today</div>
          </div>
          <div class="kpi-icon indigo"><i class="fa-solid fa-user-doctor"></i></div>
        </div>

        <div class="kpi-card">
          <div>
            <div class="kpi-label">Today's Appointments</div>
            <div class="kpi-value">${todaysAppts.length}</div>
            <div class="kpi-sub">${todaysAppts.filter((a) => a.status === 'Checked In' || a.status === 'Confirmed').length} confirmed / checked in</div>
          </div>
          <div class="kpi-icon teal"><i class="fa-solid fa-calendar-check"></i></div>
        </div>

        <div class="kpi-card">
          <div>
            <div class="kpi-label">Emergency Patients</div>
            <div class="kpi-value text-danger">${activeEmergencies}</div>
            <div class="kpi-sub">${emergencies.filter((e) => e.priority === 'Critical' && e.status !== 'Discharged').length} critical priority</div>
          </div>
          <div class="kpi-icon red"><i class="fa-solid fa-truck-medical"></i></div>
        </div>

        <div class="kpi-card">
          <div>
            <div class="kpi-label">Available Beds</div>
            <div class="kpi-value text-success">${availableBeds}</div>
            <div class="kpi-sub">Out of ${beds.length} total beds</div>
          </div>
          <div class="kpi-icon green"><i class="fa-solid fa-bed"></i></div>
        </div>

        <div class="kpi-card">
          <div>
            <div class="kpi-label">Occupied Beds</div>
            <div class="kpi-value">${occupiedBeds}</div>
            <div class="kpi-sub">${beds.length ? Math.round((occupiedBeds / beds.length) * 100) : 0}% occupancy rate</div>
          </div>
          <div class="kpi-icon purple"><i class="fa-solid fa-bed-pulse"></i></div>
        </div>

        ${canSeeFinancials ? `
        <div class="kpi-card">
          <div>
            <div class="kpi-label">Total Revenue Collected</div>
            <div class="kpi-value">${HMSApp.formatCurrency(totalRevenue)}</div>
            <div class="kpi-sub">${invoices.filter((i) => i.status === 'Paid').length} settled invoices</div>
          </div>
          <div class="kpi-icon blue"><i class="fa-solid fa-sack-dollar"></i></div>
        </div>

        <div class="kpi-card">
          <div>
            <div class="kpi-label">Pending Payments</div>
            <div class="kpi-value text-warning">${HMSApp.formatCurrency(pendingPayments)}</div>
            <div class="kpi-sub">${invoices.filter((i) => i.status === 'Pending' || i.status === 'Partially Paid').length} open invoices</div>
          </div>
          <div class="kpi-icon amber"><i class="fa-solid fa-clock-rotate-left"></i></div>
        </div>
        ` : ''}
      </div>

      <!-- Charts Row 1 -->
      <div class="dashboard-charts-grid">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i class="fa-solid fa-chart-column text-primary-color"></i> Revenue &amp; Collections Overview</h3>
            <span class="badge badge-info">Live Billing Data</span>
          </div>
          <div class="card-body">
            <div class="chart-container"><canvas id="revenueChart"></canvas></div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i class="fa-solid fa-chart-pie text-primary-color"></i> Appointment Status</h3>
          </div>
          <div class="card-body">
            <div class="chart-container"><canvas id="apptStatusChart"></canvas></div>
          </div>
        </div>
      </div>

      <!-- Charts & Occupancy Row 2 -->
      <div class="dashboard-mid-grid">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i class="fa-solid fa-user-plus text-primary-color"></i> Patient Registrations</h3>
          </div>
          <div class="card-body">
            <div class="chart-container-sm"><canvas id="patientRegChart"></canvas></div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i class="fa-solid fa-hospital text-primary-color"></i> Hospital Bed Occupancy</h3>
            <span class="badge badge-neutral">${occupiedBeds}/${beds.length} Beds</span>
          </div>
          <div class="card-body d-flex" style="flex-direction: column; gap: 14px;">
            ${Object.entries(wards).map(([ward, stat]) => {
              const pct = Math.round((stat.occupied / stat.total) * 100);
              const color = pct > 80 ? 'var(--danger)' : pct > 50 ? 'var(--warning)' : 'var(--success)';
              return `
                <div>
                  <div class="d-flex justify-between fs-sm mb-1">
                    <span class="fw-600">${HMSApp.escapeHtml(ward)}</span>
                    <span class="text-muted">${stat.occupied}/${stat.total} (${pct}%)</span>
                  </div>
                  <div class="progress-bar">
                    <div class="progress-fill" style="width:${pct}%; background:${color};"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i class="fa-solid fa-bell text-warning"></i> Live Alerts Panel</h3>
            <span class="badge badge-warning">${alerts.length}</span>
          </div>
          <div class="card-body" style="padding: 12px 16px; max-height: 260px; overflow-y: auto;">
            ${alerts.length === 0
              ? '<p class="text-muted fs-sm text-center">No active alerts</p>'
              : alerts.slice(0, 6).map((a) => `
                <div class="d-flex align-center gap-3 mb-3" style="padding-bottom:10px; border-bottom:1px solid var(--border-light); cursor:pointer;" data-alert-mod="${a.module}">
                  <i class="fa-solid ${a.icon} ${a.type === 'danger' ? 'text-danger' : a.type === 'warning' ? 'text-warning' : 'text-primary-color'}"></i>
                  <div style="min-width:0; flex:1;">
                    <div class="fw-600 fs-sm truncate">${HMSApp.escapeHtml(a.title)}</div>
                    <div class="fs-xs text-muted truncate">${HMSApp.escapeHtml(a.sub)}</div>
                  </div>
                </div>
              `).join('')}
          </div>
        </div>
      </div>

      <!-- Bottom Row: Today's Appointments & Recent Patients + Activity -->
      <div class="dashboard-bottom-grid">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i class="fa-solid fa-calendar-day text-primary-color"></i> Today's Appointments</h3>
            ${HMSAuth.hasModuleAccess('appointments') ? `<button class="btn btn-sm btn-outline" id="dashViewAllAppts">View All</button>` : ''}
          </div>
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${todaysAppts.length === 0
                  ? '<tr><td colspan="4" class="text-center text-muted" style="padding:24px;">No appointments scheduled for today</td></tr>'
                  : todaysAppts.slice(0, 6).map((a) => {
                      const pat = HMSStorage.getById(HMSStorage.KEYS.PATIENTS, a.patientId);
                      const doc = HMSStorage.getById(HMSStorage.KEYS.DOCTORS, a.doctorId);
                      return `
                        <tr>
                          <td class="fw-600">${HMSApp.escapeHtml(a.timeSlot)}</td>
                          <td>${HMSApp.escapeHtml(pat ? pat.name : a.patientId)}</td>
                          <td class="text-secondary">${HMSApp.escapeHtml(doc ? doc.name : a.doctorId)}</td>
                          <td>${HMSApp.badgeForStatus(a.status)}</td>
                        </tr>
                      `;
                    }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i class="fa-solid fa-clock-rotate-left text-primary-color"></i> Recent Registrations &amp; Activity</h3>
          </div>
          <div class="card-body" style="padding: 14px 20px;">
            <div class="fs-xs fw-700 text-muted mb-2" style="text-transform:uppercase;">Latest Patients</div>
            ${patients.slice(0, 3).map((p) => `
              <div class="d-flex align-center justify-between mb-2" style="padding:8px 10px; background:var(--bg-subtle); border-radius:8px;">
                <div class="d-flex align-center gap-2">
                  <div class="avatar" style="width:30px;height:30px;font-size:11px;">${HMSApp.initials(p.name)}</div>
                  <div>
                    <div class="fw-600 fs-sm">${HMSApp.escapeHtml(p.name)}</div>
                    <div class="fs-xs text-muted">${p.id} &bull; ${p.bloodGroup}</div>
                  </div>
                </div>
                ${HMSApp.badgeForStatus(p.treatmentStatus || 'Outpatient')}
              </div>
            `).join('')}

            <div class="fs-xs fw-700 text-muted mt-4 mb-2" style="text-transform:uppercase;">System Activity Log</div>
            <div style="max-height: 150px; overflow-y: auto;">
              ${logs.slice(0, 5).map((l) => `
                <div class="fs-xs mb-2" style="padding-left:10px; border-left:2px solid var(--primary-light);">
                  <span class="fw-600">${HMSApp.escapeHtml(l.action)}:</span>
                  <span class="text-secondary">${HMSApp.escapeHtml(l.details)}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    // Event Bindings
    container.querySelectorAll('[data-qa-mod]').forEach((btn) => {
      btn.addEventListener('click', () => {
        HMSApp.navigate(btn.dataset.qaMod, { openCreate: btn.dataset.qaAct === 'new' });
      });
    });
    container.querySelectorAll('[data-alert-mod]').forEach((el) => {
      el.addEventListener('click', () => HMSApp.navigate(el.dataset.alertMod));
    });
    document.getElementById('dashGoReports')?.addEventListener('click', () => HMSApp.navigate('reports'));
    document.getElementById('dashQuickAppt')?.addEventListener('click', () => HMSApp.navigate('appointments', { openCreate: true }));
    document.getElementById('dashViewAllAppts')?.addEventListener('click', () => HMSApp.navigate('appointments'));

    // Render Charts if Chart.js is loaded
    if (window.Chart) {
      initDashboardCharts(invoices, appointments, patients);
    }
  }

  function initDashboardCharts(invoices, appointments, patients) {
    // 1. Revenue Chart (By Payment Status / Category)
    const revCtx = document.getElementById('revenueChart');
    if (revCtx) {
      const cats = { Consultation: 0, Laboratory: 0, Pharmacy: 0, 'IPD / Admission': 0, Other: 0 };
      invoices.forEach((inv) => {
        if (inv.status === 'Cancelled') return;
        cats.Consultation += Number(inv.consultationFee) || 0;
        cats.Laboratory += Number(inv.labCharges) || 0;
        cats.Pharmacy += Number(inv.medicineCharges) || 0;
        cats['IPD / Admission'] += Number(inv.admissionCharges) || 0;
        cats.Other += Number(inv.otherCharges) || 0;
      });
      HMSApp.registerChart(new Chart(revCtx, {
        type: 'bar',
        data: {
          labels: Object.keys(cats),
          datasets: [{
            label: 'Billed Amount',
            data: Object.values(cats),
            backgroundColor: ['#0284c7', '#8b5cf6', '#10b981', '#2563eb', '#f59e0b'],
            borderRadius: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true, grid: { color: '#f1f5f9' } }, x: { grid: { display: false } } }
        }
      }));
    }

    // 2. Appointment Status Doughnut
    const apptCtx = document.getElementById('apptStatusChart');
    if (apptCtx) {
      const statuses = ['Scheduled', 'Confirmed', 'Checked In', 'Completed', 'Cancelled'];
      const counts = statuses.map((s) => appointments.filter((a) => a.status === s).length);
      HMSApp.registerChart(new Chart(apptCtx, {
        type: 'doughnut',
        data: {
          labels: statuses,
          datasets: [{
            data: counts,
            backgroundColor: ['#94a3b8', '#3b82f6', '#8b5cf6', '#10b981', '#ef4444'],
            borderWidth: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '66%',
          plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, padding: 12 } } }
        }
      }));
    }

    // 3. Patient Registrations Trend (last 7 days)
    const patCtx = document.getElementById('patientRegChart');
    if (patCtx) {
      const labels = [];
      const data = [];
      for (let i = 6; i >= 0; i--) {
        const d = HMSStorage.todayStr(-i);
        labels.push(d.slice(5));
        data.push(patients.filter((p) => p.registrationDate === d).length);
      }
      HMSApp.registerChart(new Chart(patCtx, {
        type: 'line',
        data: {
          labels,
          datasets: [{
            label: 'New Patients',
            data,
            borderColor: '#0284c7',
            backgroundColor: 'rgba(2, 132, 199, 0.12)',
            fill: true,
            tension: 0.35,
            pointRadius: 4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: '#f1f5f9' } }, x: { grid: { display: false } } }
        }
      }));
    }
  }

  HMSApp.registerModule('dashboard', renderDashboard);
})(window);
