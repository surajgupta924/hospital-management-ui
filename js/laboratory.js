/**
 * MedCore Hospital ERP - Laboratory Management & Printable Lab Reports
 */
(function (window) {
  'use strict';

  const LAB_CATEGORIES = ['CBC', 'Blood Sugar', 'Lipid Profile', 'Liver Function', 'Kidney Function', 'Urine Test', 'Thyroid Test'];
  const LAB_STATUSES = ['Pending', 'Sample Collected', 'Processing', 'Completed'];

  let state = { search: '', category: '', status: '' };

  function renderLaboratory(container) {
    const all = HMSStorage.getAll(HMSStorage.KEYS.LAB_TESTS);
    const patients = HMSStorage.getAll(HMSStorage.KEYS.PATIENTS);
    const doctors = HMSStorage.getAll(HMSStorage.KEYS.DOCTORS);

    const filtered = all.filter((l) => {
      const p = patients.find((x) => x.id === l.patientId);
      const q = state.search.toLowerCase();
      const mq = !q || l.testName.toLowerCase().includes(q) || l.id.toLowerCase().includes(q) || (p?.name || '').toLowerCase().includes(q);
      const mc = !state.category || l.category === state.category;
      const ms = !state.status || l.status === state.status;
      return mq && mc && ms;
    });

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left">
          <h2>Laboratory &amp; Diagnostics</h2>
          <p>${all.length} diagnostic test orders &bull; ${all.filter((x) => x.status === 'Completed').length} completed reports</p>
        </div>
        <div class="page-header-actions">
          ${HMSAuth.can('laboratory', 'create') ? `<button class="btn btn-primary" id="addLabBtn"><i class="fa-solid fa-flask-vial"></i> Order Lab Test</button>` : ''}
        </div>
      </div>

      <div class="card">
        <div class="table-toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input type="text" id="labSearch" placeholder="Search test, patient, ID..." value="${HMSApp.escapeHtml(state.search)}" />
            </div>
            <select id="labCatFilter" class="filter-select">
              <option value="">All Categories</option>
              ${LAB_CATEGORIES.map((c) => `<option value="${c}" ${state.category === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
            <select id="labStatusFilter" class="filter-select">
              <option value="">All Statuses</option>
              ${LAB_STATUSES.map((s) => `<option value="${s}" ${state.status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Lab ID</th>
                <th>Patient</th>
                <th>Test Name</th>
                <th>Category</th>
                <th>Referred By</th>
                <th>Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0
                ? '<tr><td colspan="8"><div class="empty-state"><h4>No lab tests found</h4></div></td></tr>'
                : filtered.map((l) => {
                    const p = patients.find((x) => x.id === l.patientId);
                    const d = doctors.find((x) => x.id === l.doctorId);
                    return `
                      <tr>
                        <td class="fw-700 text-primary-color">${l.id}</td>
                        <td class="fw-600">${HMSApp.escapeHtml(p?.name || l.patientId)}</td>
                        <td><div class="fw-600">${HMSApp.escapeHtml(l.testName)}</div><div class="fs-xs text-muted truncate" style="max-width:220px;">${HMSApp.escapeHtml(l.result || 'Awaiting results')}</div></td>
                        <td><span class="badge badge-neutral">${l.category}</span></td>
                        <td class="fs-xs">${HMSApp.escapeHtml(d?.name || l.doctorId)}</td>
                        <td>${HMSApp.formatDate(l.date)}</td>
                        <td>
                          <select class="filter-select" style="height:28px;font-size:11.5px;padding:0 6px;" data-lab-status="${l.id}">
                            ${LAB_STATUSES.map((s) => `<option value="${s}" ${l.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                          </select>
                        </td>
                        <td>
                          <div class="table-actions">
                            ${HMSAuth.can('laboratory', 'edit') ? `<button class="btn-icon" title="Record Result / Edit" data-edit-lab="${l.id}"><i class="fa-regular fa-pen-to-square"></i></button>` : ''}
                            <button class="btn-icon" title="Print Lab Report" data-print-lab="${l.id}"><i class="fa-solid fa-print"></i></button>
                            ${HMSAuth.can('laboratory', 'delete') ? `<button class="btn-icon danger" data-del-lab="${l.id}"><i class="fa-regular fa-trash-can"></i></button>` : ''}
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('addLabBtn')?.addEventListener('click', () => openLabForm(null, container));
    document.getElementById('labSearch').addEventListener('input', (e) => { state.search = e.target.value; renderLaboratory(container); });
    document.getElementById('labCatFilter').addEventListener('change', (e) => { state.category = e.target.value; renderLaboratory(container); });
    document.getElementById('labStatusFilter').addEventListener('change', (e) => { state.status = e.target.value; renderLaboratory(container); });

    container.querySelectorAll('[data-lab-status]').forEach((sel) => {
      sel.addEventListener('change', () => {
        HMSStorage.update(HMSStorage.KEYS.LAB_TESTS, sel.dataset.labStatus, { status: sel.value });
        HMSNotifications.toast(`Lab test status updated to ${sel.value}`, 'info');
        renderLaboratory(container);
      });
    });
    container.querySelectorAll('[data-edit-lab]').forEach((b) => b.addEventListener('click', () => openLabForm(b.dataset.editLab, container)));
    container.querySelectorAll('[data-print-lab]').forEach((b) => b.addEventListener('click', () => openPrintableLabReport(b.dataset.printLab)));
    container.querySelectorAll('[data-del-lab]').forEach((b) => b.addEventListener('click', () => {
      HMSStorage.remove(HMSStorage.KEYS.LAB_TESTS, b.dataset.delLab);
      HMSNotifications.toast('Lab test deleted.', 'success');
      renderLaboratory(container);
    }));
  }

  function openLabForm(labId, container) {
    const existing = labId ? HMSStorage.getById(HMSStorage.KEYS.LAB_TESTS, labId) : null;
    const nextId = existing ? existing.id : HMSStorage.generateId(HMSStorage.KEYS.LAB_TESTS, 'LAB', 4001);
    const patients = HMSStorage.getAll(HMSStorage.KEYS.PATIENTS);
    const doctors = HMSStorage.getAll(HMSStorage.KEYS.DOCTORS);

    HMSApp.openModal({
      title: existing ? `Lab Test & Results (${existing.id})` : 'Order New Lab Test',
      size: 'md',
      body: `
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Patient <span class="req">*</span></label>
            <select id="lfPat" class="form-control">
              ${patients.map((p) => `<option value="${p.id}" ${existing?.patientId === p.id ? 'selected' : ''}>${HMSApp.escapeHtml(p.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Referring Doctor</label>
            <select id="lfDoc" class="form-control">
              ${doctors.map((d) => `<option value="${d.id}" ${existing?.doctorId === d.id ? 'selected' : ''}>${HMSApp.escapeHtml(d.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Test Category</label>
            <select id="lfCat" class="form-control">
              ${LAB_CATEGORIES.map((c) => `<option value="${c}" ${existing?.category === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Status</label>
            <select id="lfStatus" class="form-control">
              ${LAB_STATUSES.map((s) => `<option value="${s}" ${(existing?.status || 'Pending') === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="form-group full-width">
            <label class="form-label">Test Name <span class="req">*</span></label>
            <input type="text" id="lfName" class="form-control" placeholder="e.g. Complete Blood Count (CBC)" value="${HMSApp.escapeHtml(existing?.testName || '')}" />
          </div>
          <div class="form-group full-width">
            <label class="form-label">Test Result Findings</label>
            <textarea id="lfResult" class="form-control" placeholder="Enter quantitative lab findings...">${HMSApp.escapeHtml(existing?.result || '')}</textarea>
          </div>
          <div class="form-group full-width">
            <label class="form-label">Pathologist Remarks</label>
            <input type="text" id="lfRemarks" class="form-control" value="${HMSApp.escapeHtml(existing?.remarks || '')}" />
          </div>
        </div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" onclick="HMSApp.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="saveLabBtn">Save Lab Record</button>
      `
    });

    document.getElementById('saveLabBtn').addEventListener('click', () => {
      const testName = document.getElementById('lfName').value.trim();
      if (!testName) { HMSNotifications.toast('Test name is required.', 'error'); return; }
      const payload = {
        id: nextId,
        patientId: document.getElementById('lfPat').value,
        doctorId: document.getElementById('lfDoc').value,
        category: document.getElementById('lfCat').value,
        status: document.getElementById('lfStatus').value,
        testName,
        result: document.getElementById('lfResult').value.trim(),
        remarks: document.getElementById('lfRemarks').value.trim(),
        date: existing?.date || HMSStorage.todayStr(0)
      };
      if (existing) HMSStorage.update(HMSStorage.KEYS.LAB_TESTS, existing.id, payload);
      else HMSStorage.insert(HMSStorage.KEYS.LAB_TESTS, payload);
      HMSNotifications.toast('Lab test saved.', 'success');
      HMSApp.closeModal();
      renderLaboratory(container);
    });
  }

  function openPrintableLabReport(labId) {
    const l = HMSStorage.getById(HMSStorage.KEYS.LAB_TESTS, labId);
    if (!l) return;
    const p = HMSStorage.getById(HMSStorage.KEYS.PATIENTS, l.patientId);
    const d = HMSStorage.getById(HMSStorage.KEYS.DOCTORS, l.doctorId);
    const settings = HMSStorage.getSettings();

    HMSApp.openModal({
      title: `Diagnostic Lab Report — ${l.id}`,
      size: 'lg',
      body: `
        <div style="padding:12px;">
          <div class="d-flex justify-between mb-4" style="border-bottom:2px solid var(--primary);padding-bottom:14px;">
            <div>
              <h2 style="font-weight:800;color:var(--primary);">${HMSApp.escapeHtml(settings.hospitalName)}</h2>
              <div class="fs-xs text-muted">${HMSApp.escapeHtml(settings.address)} &bull; ${HMSApp.escapeHtml(settings.phone)}</div>
            </div>
            <div class="text-right">
              <div class="fw-700">LABORATORY REPORT</div>
              <div class="fs-xs text-muted">Report ID: ${l.id} &bull; Date: ${HMSApp.formatDate(l.date)}</div>
            </div>
          </div>

          <div class="form-grid mb-4" style="background:var(--bg-subtle);padding:14px;border-radius:10px;">
            <div><span class="fs-xs text-muted">Patient Name:</span> <strong>${HMSApp.escapeHtml(p?.name || l.patientId)}</strong></div>
            <div><span class="fs-xs text-muted">Age / Gender:</span> <strong>${p ? `${p.age} yrs / ${p.gender}` : '—'}</strong></div>
            <div><span class="fs-xs text-muted">Referred By:</span> <strong>${HMSApp.escapeHtml(d?.name || l.doctorId)}</strong></div>
            <div><span class="fs-xs text-muted">Status:</span> ${HMSApp.badgeForStatus(l.status)}</div>
          </div>

          <div class="mb-4">
            <div class="fs-xs text-muted">Test Ordered (${l.category})</div>
            <h4 style="font-size:16px;font-weight:700;margin-top:2px;">${HMSApp.escapeHtml(l.testName)}</h4>
          </div>

          <div class="mb-4" style="border:1px solid var(--border-color);border-radius:10px;padding:16px;">
            <div class="fs-xs fw-700 text-muted mb-2" style="text-transform:uppercase;">Analytical Results</div>
            <div class="fs-md fw-600">${HMSApp.escapeHtml(l.result || 'Results pending laboratory verification.')}</div>
          </div>

          <div class="fs-sm"><strong>Pathologist Remarks:</strong> ${HMSApp.escapeHtml(l.remarks || 'None')}</div>
        </div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" onclick="HMSApp.closeModal()">Close</button>
        <button type="button" class="btn btn-primary" onclick="window.print()"><i class="fa-solid fa-print"></i> Print Lab Report</button>
      `
    });
  }

  HMSApp.registerModule('laboratory', renderLaboratory);
})(window);
