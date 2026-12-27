/**
 * MedCore Hospital ERP - Emergency & Trauma Management
 */
(function (window) {
  'use strict';

  const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];
  const ER_STATUSES = ['Waiting Triage', 'In Treatment', 'Stabilized', 'Admitted', 'Discharged'];

  function renderEmergency(container, params = {}) {
    const list = HMSStorage.getAll(HMSStorage.KEYS.EMERGENCIES);
    const doctors = HMSStorage.getAll(HMSStorage.KEYS.DOCTORS);

    const criticalCount = list.filter((e) => e.priority === 'Critical' && e.status !== 'Discharged').length;
    const activeCount = list.filter((e) => e.status !== 'Discharged').length;

    container.innerHTML = `
      <div class="emergency-banner">
        <div>
          <div class="fs-xs fw-700" style="text-transform:uppercase;letter-spacing:0.08em;color:#fecaca;">
            <span class="emergency-pulse"></span> 24/7 Emergency &amp; Trauma Command
          </div>
          <h2 style="font-size:22px;font-weight:800;margin-top:4px;">${activeCount} Active ER Cases (${criticalCount} Critical)</h2>
        </div>
        ${HMSAuth.can('emergency', 'create') ? `<button class="btn" style="background:#fff;color:#991b1b;font-weight:700;" id="addErBtn">
          <i class="fa-solid fa-truck-medical"></i> Register Emergency Case
        </button>` : ''}
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title"><i class="fa-solid fa-heart-pulse text-danger"></i> Emergency Triage Queue</h3>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>ER ID</th>
                <th>Patient &amp; Vitals</th>
                <th>Chief Complaint</th>
                <th>Assigned Doctor</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${list.length === 0
                ? '<tr><td colspan="7"><div class="empty-state"><h4>No emergency cases</h4></div></td></tr>'
                : list.map((e) => {
                    const doc = doctors.find((d) => d.id === e.doctorId);
                    return `
                      <tr>
                        <td class="fw-700 text-danger">${e.id}</td>
                        <td>
                          <div class="fw-700">${HMSApp.escapeHtml(e.patientName)} <span class="fs-xs text-muted">(${e.age}y, ${e.gender})</span></div>
                          <div class="fs-xs text-primary-color fw-600">${HMSApp.escapeHtml(e.vitals || 'Vitals pending')}</div>
                        </td>
                        <td class="fs-sm">${HMSApp.escapeHtml(e.complaint)}</td>
                        <td>${HMSApp.escapeHtml(doc?.name || e.doctorId)}</td>
                        <td>${HMSApp.badgeForStatus(e.priority)}</td>
                        <td>
                          <select class="filter-select" style="height:28px;font-size:11.5px;padding:0 6px;" data-er-status="${e.id}">
                            ${ER_STATUSES.map((s) => `<option value="${s}" ${e.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                          </select>
                        </td>
                        <td>
                          <div class="table-actions">
                            <button class="btn-icon" data-edit-er="${e.id}"><i class="fa-regular fa-pen-to-square"></i></button>
                            ${HMSAuth.canDelete() ? `<button class="btn-icon danger" data-del-er="${e.id}"><i class="fa-regular fa-trash-can"></i></button>` : ''}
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

    document.getElementById('addErBtn')?.addEventListener('click', () => openEmergencyForm(null, container));
    container.querySelectorAll('[data-er-status]').forEach((sel) => {
      sel.addEventListener('change', () => {
        HMSStorage.update(HMSStorage.KEYS.EMERGENCIES, sel.dataset.erStatus, { status: sel.value });
        HMSStorage.addLog('ER status updated', `${sel.dataset.erStatus} -> ${sel.value}`, 'Emergency');
        HMSNotifications.toast(`Emergency status updated to ${sel.value}`, 'info');
        renderEmergency(container);
      });
    });
    container.querySelectorAll('[data-edit-er]').forEach((b) => b.addEventListener('click', () => openEmergencyForm(b.dataset.editEr, container)));
    container.querySelectorAll('[data-del-er]').forEach((b) => b.addEventListener('click', () => {
      HMSStorage.remove(HMSStorage.KEYS.EMERGENCIES, b.dataset.delEr);
      HMSNotifications.toast('Emergency record removed.', 'success');
      renderEmergency(container);
    }));

    if (params.openCreate) openEmergencyForm(null, container);
  }

  function openEmergencyForm(erId, container) {
    const existing = erId ? HMSStorage.getById(HMSStorage.KEYS.EMERGENCIES, erId) : null;
    const nextId = existing ? existing.id : HMSStorage.generateId(HMSStorage.KEYS.EMERGENCIES, 'EMG', 9001);
    const doctors = HMSStorage.getAll(HMSStorage.KEYS.DOCTORS);

    HMSApp.openModal({
      title: existing ? `Update ER Case (${existing.id})` : 'Register Emergency Patient',
      size: 'md',
      body: `
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Patient Name <span class="req">*</span></label>
            <input type="text" id="erName" class="form-control" value="${HMSApp.escapeHtml(existing?.patientName || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Age / Gender</label>
            <div class="d-flex gap-2">
              <input type="number" id="erAge" class="form-control" value="${existing?.age ?? 35}" style="width:90px;" />
              <select id="erGender" class="form-control"><option>Male</option><option>Female</option><option>Other</option></select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Priority Level</label>
            <select id="erPriority" class="form-control">
              ${PRIORITIES.map((p) => `<option value="${p}" ${existing?.priority === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Assign ER Doctor</label>
            <select id="erDoctor" class="form-control">
              ${doctors.map((d) => `<option value="${d.id}" ${existing?.doctorId === d.id ? 'selected' : ''}>${HMSApp.escapeHtml(d.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group full-width">
            <label class="form-label">Vitals (BP, HR, SpO2)</label>
            <input type="text" id="erVitals" class="form-control" placeholder="BP 110/70, HR 96, SpO2 98%" value="${HMSApp.escapeHtml(existing?.vitals || '')}" />
          </div>
          <div class="form-group full-width">
            <label class="form-label">Chief Complaint / Trauma Details <span class="req">*</span></label>
            <textarea id="erComplaint" class="form-control">${HMSApp.escapeHtml(existing?.complaint || '')}</textarea>
          </div>
        </div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" onclick="HMSApp.closeModal()">Cancel</button>
        <button type="button" class="btn btn-danger" id="saveErBtn">Save Emergency Case</button>
      `
    });

    document.getElementById('saveErBtn').addEventListener('click', () => {
      const patientName = document.getElementById('erName').value.trim();
      const complaint = document.getElementById('erComplaint').value.trim();
      if (!patientName || !complaint) {
        HMSNotifications.toast('Patient name and complaint are required.', 'error');
        return;
      }
      const payload = {
        id: nextId,
        patientName,
        age: Number(document.getElementById('erAge').value) || 35,
        gender: document.getElementById('erGender').value,
        priority: document.getElementById('erPriority').value,
        doctorId: document.getElementById('erDoctor').value,
        vitals: document.getElementById('erVitals').value.trim(),
        complaint,
        status: existing?.status || 'Waiting Triage',
        arrivalTime: existing?.arrivalTime || new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        date: existing?.date || HMSStorage.todayStr(0)
      };
      if (existing) HMSStorage.update(HMSStorage.KEYS.EMERGENCIES, existing.id, payload);
      else HMSStorage.insert(HMSStorage.KEYS.EMERGENCIES, payload);
      HMSStorage.addLog('Emergency case saved', `${payload.priority}: ${payload.patientName}`, 'Emergency');
      HMSNotifications.toast('Emergency case recorded.', 'success');
      HMSApp.closeModal();
      renderEmergency(container);
    });
  }

  HMSApp.registerModule('emergency', renderEmergency);
})(window);
