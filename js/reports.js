/**
 * MedCore Hospital ERP - Interactive Reports & Analytics (CSV Export & Print)
 */
(function (window) {
  'use strict';

  const REPORT_TYPES = [
    { id: 'revenue', label: 'Revenue Report' },
    { id: 'patients', label: 'Patient Registration Report' },
    { id: 'doctors', label: 'Doctor Performance Report' },
    { id: 'appointments', label: 'Appointment Report' },
    { id: 'pharmacy', label: 'Pharmacy Sales Report' },
    { id: 'lab', label: 'Lab Test Report' },
    { id: 'admissions', label: 'Admission Report' },
    { id: 'pending', label: 'Pending Payment Report' }
  ];

  let state = { type: 'revenue', from: '', to: '', search: '' };

  function invTotal(inv) {
    const sub = (Number(inv.consultationFee) || 0) + (Number(inv.labCharges) || 0) +
      (Number(inv.medicineCharges) || 0) + (Number(inv.admissionCharges) || 0) + (Number(inv.otherCharges) || 0);
    const afterDisc = Math.max(0, sub - (Number(inv.discount) || 0));
    return afterDisc * (1 + (Number(inv.taxPercent) || 0) / 100);
  }

  function inRange(dateStr) {
    if (!dateStr) return true;
    if (state.from && dateStr < state.from) return false;
    if (state.to && dateStr > state.to) return false;
    return true;
  }

  function buildReportData() {
    const patients = HMSStorage.getAll(HMSStorage.KEYS.PATIENTS);
    const doctors = HMSStorage.getAll(HMSStorage.KEYS.DOCTORS);
    const appts = HMSStorage.getAll(HMSStorage.KEYS.APPOINTMENTS);
    const invoices = HMSStorage.getAll(HMSStorage.KEYS.INVOICES);
    const sales = HMSStorage.getAll(HMSStorage.KEYS.PHARMACY_SALES);
    const labs = HMSStorage.getAll(HMSStorage.KEYS.LAB_TESTS);
    const admissions = HMSStorage.getAll(HMSStorage.KEYS.ADMISSIONS);
    const q = state.search.toLowerCase();

    let columns = [];
    let rows = [];
    let summary = [];
    let chartConfig = null;

    if (state.type === 'revenue' || state.type === 'pending') {
      columns = ['Invoice #', 'Patient', 'Date', 'Total', 'Paid', 'Balance', 'Method', 'Status'];
      const list = invoices.filter((i) => inRange(i.date) && (state.type === 'revenue' || i.status === 'Pending' || i.status === 'Partially Paid'));
      let sumTotal = 0, sumPaid = 0, sumBal = 0;
      list.forEach((inv) => {
        const p = patients.find((x) => x.id === inv.patientId);
        const pName = p ? p.name : inv.patientId;
        if (q && !pName.toLowerCase().includes(q) && !inv.invoiceNo.toLowerCase().includes(q)) return;
        const tot = invTotal(inv);
        const paid = Number(inv.paidAmount) || 0;
        const bal = Math.max(0, tot - paid);
        sumTotal += tot; sumPaid += paid; sumBal += bal;
        rows.push([inv.invoiceNo, pName, inv.date, HMSApp.formatCurrency(tot), HMSApp.formatCurrency(paid), HMSApp.formatCurrency(bal), inv.paymentMethod, inv.status]);
      });
      summary = [
        { label: 'Invoices Count', val: rows.length },
        { label: 'Total Billed', val: HMSApp.formatCurrency(sumTotal) },
        { label: 'Total Collected', val: HMSApp.formatCurrency(sumPaid) },
        { label: 'Pending Balance', val: HMSApp.formatCurrency(sumBal) }
      ];
      chartConfig = {
        type: 'bar',
        labels: ['Total Billed', 'Collected', 'Pending'],
        data: [sumTotal, sumPaid, sumBal],
        colors: ['#0284c7', '#10b981', '#f59e0b']
      };
    } else if (state.type === 'patients') {
      columns = ['Patient ID', 'Name', 'Age/Gender', 'Blood Group', 'Phone', 'Reg. Date', 'Status'];
      const list = patients.filter((p) => inRange(p.registrationDate) && (!q || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q)));
      rows = list.map((p) => [p.id, p.name, `${p.age} / ${p.gender}`, p.bloodGroup, p.phone, p.registrationDate, p.treatmentStatus || 'Outpatient']);
      summary = [
        { label: 'Total Registered', val: list.length },
        { label: 'Male', val: list.filter((p) => p.gender === 'Male').length },
        { label: 'Female', val: list.filter((p) => p.gender === 'Female').length },
        { label: 'Admitted (IPD)', val: list.filter((p) => p.treatmentStatus === 'Admitted (IPD)').length }
      ];
      chartConfig = {
        type: 'doughnut',
        labels: ['Male', 'Female', 'Other'],
        data: [list.filter((p) => p.gender === 'Male').length, list.filter((p) => p.gender === 'Female').length, list.filter((p) => p.gender === 'Other').length],
        colors: ['#0284c7', '#ec4899', '#8b5cf6']
      };
    } else if (state.type === 'doctors') {
      columns = ['Doctor ID', 'Name', 'Department', 'Total Appts', 'Completed', 'Fee', 'Est. Revenue'];
      const list = doctors.filter((d) => !q || d.name.toLowerCase().includes(q) || d.department.toLowerCase().includes(q));
      const labels = []; const data = [];
      list.forEach((d) => {
        const dAppts = appts.filter((a) => a.doctorId === d.id && inRange(a.date));
        const comp = dAppts.filter((a) => a.status === 'Completed').length;
        const est = dAppts.filter((a) => a.status !== 'Cancelled').reduce((s, a) => s + (Number(a.fee) || 0), 0);
        labels.push(d.name.replace('Dr. ', ''));
        data.push(dAppts.length);
        rows.push([d.id, d.name, d.department, dAppts.length, comp, HMSApp.formatCurrency(d.fee), HMSApp.formatCurrency(est)]);
      });
      summary = [
        { label: 'Doctors Listed', val: list.length },
        { label: 'Total Appointments', val: data.reduce((a, b) => a + b, 0) }
      ];
      chartConfig = { type: 'bar', labels, data, colors: '#2563eb' };
    } else if (state.type === 'appointments') {
      columns = ['ID', 'Patient', 'Doctor', 'Department', 'Date', 'Time', 'Fee', 'Status'];
      const list = appts.filter((a) => inRange(a.date));
      list.forEach((a) => {
        const p = patients.find((x) => x.id === a.patientId);
        const d = doctors.find((x) => x.id === a.doctorId);
        if (q && !(p?.name || '').toLowerCase().includes(q) && !(d?.name || '').toLowerCase().includes(q)) return;
        rows.push([a.id, p?.name || a.patientId, d?.name || a.doctorId, a.department, a.date, a.timeSlot, HMSApp.formatCurrency(a.fee), a.status]);
      });
      summary = [
        { label: 'Total Appointments', val: rows.length },
        { label: 'Completed', val: list.filter((a) => a.status === 'Completed').length },
        { label: 'Cancelled', val: list.filter((a) => a.status === 'Cancelled').length }
      ];
      chartConfig = {
        type: 'bar',
        labels: ['Scheduled', 'Confirmed', 'Checked In', 'Completed', 'Cancelled'],
        data: ['Scheduled', 'Confirmed', 'Checked In', 'Completed', 'Cancelled'].map((s) => list.filter((a) => a.status === s).length),
        colors: ['#94a3b8', '#3b82f6', '#8b5cf6', '#10b981', '#ef4444']
      };
    } else if (state.type === 'pharmacy') {
      columns = ['Invoice #', 'Customer', 'Items', 'Date', 'Total'];
      const list = sales.filter((s) => inRange(s.date) && (!q || s.patientName.toLowerCase().includes(q) || s.invoiceNo.toLowerCase().includes(q)));
      let sum = 0;
      list.forEach((s) => {
        sum += Number(s.total) || 0;
        rows.push([s.invoiceNo, s.patientName, s.items.map((i) => `${i.name} (x${i.qty})`).join('; '), s.date, HMSApp.formatCurrency(s.total)]);
      });
      summary = [{ label: 'Total Sales', val: list.length }, { label: 'Pharmacy Revenue', val: HMSApp.formatCurrency(sum) }];
      chartConfig = { type: 'bar', labels: list.map((s) => s.invoiceNo), data: list.map((s) => s.total), colors: '#10b981' };
    } else if (state.type === 'lab') {
      columns = ['Lab ID', 'Patient', 'Test Name', 'Category', 'Date', 'Status'];
      const list = labs.filter((l) => inRange(l.date));
      list.forEach((l) => {
        const p = patients.find((x) => x.id === l.patientId);
        if (q && !(p?.name || '').toLowerCase().includes(q) && !l.testName.toLowerCase().includes(q)) return;
        rows.push([l.id, p?.name || l.patientId, l.testName, l.category, l.date, l.status]);
      });
      summary = [
        { label: 'Total Lab Orders', val: rows.length },
        { label: 'Completed', val: list.filter((l) => l.status === 'Completed').length }
      ];
      chartConfig = {
        type: 'doughnut',
        labels: ['Pending', 'Sample Collected', 'Processing', 'Completed'],
        data: ['Pending', 'Sample Collected', 'Processing', 'Completed'].map((s) => list.filter((l) => l.status === s).length),
        colors: ['#f59e0b', '#8b5cf6', '#3b82f6', '#10b981']
      };
    } else if (state.type === 'admissions') {
      columns = ['Admission ID', 'Patient', 'Doctor', 'Ward / Bed', 'Admitted', 'Discharged', 'Status'];
      const list = admissions.filter((a) => inRange(a.admissionDate));
      list.forEach((a) => {
        const p = patients.find((x) => x.id === a.patientId);
        const d = doctors.find((x) => x.id === a.doctorId);
        if (q && !(p?.name || '').toLowerCase().includes(q)) return;
        rows.push([a.id, p?.name || a.patientId, d?.name || a.doctorId, `${a.ward} (${a.bedId})`, a.admissionDate, a.dischargeDate || '—', a.status]);
      });
      summary = [
        { label: 'Total Admissions', val: rows.length },
        { label: 'Currently Admitted', val: list.filter((a) => a.status === 'Admitted').length },
        { label: 'Discharged', val: list.filter((a) => a.status === 'Discharged').length }
      ];
      chartConfig = {
        type: 'doughnut',
        labels: ['Admitted', 'Discharged'],
        data: [list.filter((a) => a.status === 'Admitted').length, list.filter((a) => a.status === 'Discharged').length],
        colors: ['#0284c7', '#10b981']
      };
    }

    return { columns, rows, summary, chartConfig };
  }

  function renderReports(container) {
    const user = HMSAuth.getCurrentUser();
    const allowedTypes = HMSPermissions.getAllowedReportTypes(user);
    const visibleReports = REPORT_TYPES.filter((r) => allowedTypes.includes(r.id));
    if (visibleReports.length > 0 && !allowedTypes.includes(state.type)) {
      state.type = visibleReports[0].id;
    }
    const canExport = HMSAuth.can('reports', 'export');
    const data = buildReportData();

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left">
          <h2>Reports &amp; Analytics</h2>
          <p>Live operational reports generated from hospital LocalStorage data</p>
        </div>
        <div class="page-header-actions">
          <button class="btn btn-outline" id="repPrintBtn"><i class="fa-solid fa-print"></i> Print Report</button>
          ${canExport ? `<button class="btn btn-success" id="repCsvBtn"><i class="fa-solid fa-file-csv"></i> Export CSV</button>` : ''}
        </div>
      </div>

      <div class="card mb-4 no-print">
        <div class="table-toolbar" style="border-bottom:none;">
          <div class="toolbar-filters">
            <select id="repType" class="filter-select">
              ${visibleReports.map((r) => `<option value="${r.id}" ${state.type === r.id ? 'selected' : ''}>${r.label}</option>`).join('')}
            </select>
            <input type="date" id="repFrom" class="filter-select" value="${state.from}" title="From Date" />
            <input type="date" id="repTo" class="filter-select" value="${state.to}" title="To Date" />
            <div class="search-input-wrap">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input type="text" id="repSearch" placeholder="Filter records..." value="${HMSApp.escapeHtml(state.search)}" />
            </div>
          </div>
          <button class="btn btn-sm btn-outline" id="repResetBtn">Reset</button>
        </div>
      </div>

      <div class="kpi-grid" style="grid-template-columns: repeat(${Math.max(2, data.summary.length)}, minmax(0,1fr));">
        ${data.summary.map((s) => `
          <div class="kpi-card">
            <div><div class="kpi-label">${s.label}</div><div class="kpi-value">${s.val}</div></div>
            <div class="kpi-icon blue"><i class="fa-solid fa-chart-simple"></i></div>
          </div>
        `).join('')}
      </div>

      <div class="dashboard-charts-grid" style="grid-template-columns: 1fr 1.6fr;">
        <div class="card">
          <div class="card-header"><h3 class="card-title">Visual Breakdown</h3></div>
          <div class="card-body"><div class="chart-container"><canvas id="reportChart"></canvas></div></div>
        </div>
        <div class="card">
          <div class="card-header"><h3 class="card-title">${REPORT_TYPES.find((r) => r.id === state.type)?.label}</h3></div>
          <div class="table-responsive">
            <table class="data-table">
              <thead><tr>${data.columns.map((c) => `<th>${c}</th>`).join('')}</tr></thead>
              <tbody>
                ${data.rows.length === 0
                  ? `<tr><td colspan="${data.columns.length}" class="text-center text-muted" style="padding:24px;">No matching records</td></tr>`
                  : data.rows.map((r) => `<tr>${r.map((cell) => `<td>${HMSApp.escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById('repType').addEventListener('change', (e) => { state.type = e.target.value; renderReports(container); });
    document.getElementById('repFrom').addEventListener('change', (e) => { state.from = e.target.value; renderReports(container); });
    document.getElementById('repTo').addEventListener('change', (e) => { state.to = e.target.value; renderReports(container); });
    document.getElementById('repSearch').addEventListener('input', (e) => { state.search = e.target.value; renderReports(container); });
    document.getElementById('repResetBtn').addEventListener('click', () => { state.from = ''; state.to = ''; state.search = ''; renderReports(container); });
    document.getElementById('repPrintBtn').addEventListener('click', () => window.print());

    document.getElementById('repCsvBtn')?.addEventListener('click', () => {
      const csvRows = [data.columns.join(',')].concat(
        data.rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      );
      const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `medcore-${state.type}-report-${HMSStorage.todayStr(0)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      HMSNotifications.toast('CSV report downloaded!', 'success');
    });

    if (window.Chart && data.chartConfig) {
      const ctx = document.getElementById('reportChart');
      HMSApp.registerChart(new Chart(ctx, {
        type: data.chartConfig.type,
        data: {
          labels: data.chartConfig.labels,
          datasets: [{
            label: 'Count / Value',
            data: data.chartConfig.data,
            backgroundColor: data.chartConfig.colors,
            borderRadius: 6
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: data.chartConfig.type === 'doughnut', position: 'bottom' } }
        }
      }));
    }
  }

  HMSApp.registerModule('reports', renderReports);
})(window);
