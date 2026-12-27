/**
 * MedCore Hospital ERP - OPD & Reception Queue Management
 */
(function (window) {
  'use strict';

  function nextTokenNumber() {
    const queue = HMSStorage.getAll(HMSStorage.KEYS.OPD_QUEUE);
    let max = 100;
    queue.forEach((q) => {
      const n = parseInt((q.token || '').replace(/\D/g, ''), 10);
      if (!isNaN(n) && n > max) max = n;
    });
    return 'T-' + (max + 1);
  }

  function renderOPD(container) {
    const today = HMSStorage.todayStr(0);
    const queue = HMSStorage.getAll(HMSStorage.KEYS.OPD_QUEUE);
    const patients = HMSStorage.getAll(HMSStorage.KEYS.PATIENTS);
    const doctors = HMSStorage.getAll(HMSStorage.KEYS.DOCTORS);
    const todaysAppts = HMSStorage.getAll(HMSStorage.KEYS.APPOINTMENTS).filter(
      (a) => a.date === today && (a.status === 'Scheduled' || a.status === 'Confirmed')
    );

    const waiting = queue.filter((q) => q.status === 'Waiting');
    const inConsult = queue.filter((q) => q.status === 'In Consultation');
    const completed = queue.filter((q) => q.status === 'Completed');

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left">
          <h2>OPD &amp; Reception Desk</h2>
          <p>Live outpatient token queue, walk-in registration &amp; appointment check-in</p>
        </div>
        <div class="page-header-actions">
          ${HMSAuth.can('opd', 'create') ? `<button class="btn btn-outline" id="opdCheckInApptBtn"><i class="fa-solid fa-calendar-check"></i> Check-in Appointment (${todaysAppts.length})</button>
          <button class="btn btn-primary" id="opdWalkInBtn"><i class="fa-solid fa-person-walking"></i> Walk-in Registration</button>` : ''}
        </div>
      </div>

      <div class="kpi-grid" style="grid-template-columns: repeat(3, minmax(0,1fr));">
        <div class="kpi-card">
          <div><div class="kpi-label">Waiting in Queue</div><div class="kpi-value text-warning">${waiting.length}</div></div>
          <div class="kpi-icon amber"><i class="fa-solid fa-hourglass-half"></i></div>
        </div>
        <div class="kpi-card">
          <div><div class="kpi-label">In Consultation</div><div class="kpi-value text-primary-color">${inConsult.length}</div></div>
          <div class="kpi-icon blue"><i class="fa-solid fa-stethoscope"></i></div>
        </div>
        <div class="kpi-card">
          <div><div class="kpi-label">Completed Today</div><div class="kpi-value text-success">${completed.length}</div></div>
          <div class="kpi-icon green"><i class="fa-solid fa-circle-check"></i></div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title"><i class="fa-solid fa-ticket text-primary-color"></i> Real-Time OPD Token Queue</h3>
          <span class="badge badge-info">${queue.length} Total Tokens</span>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Token</th>
                <th>Patient</th>
                <th>Doctor &amp; Dept</th>
                <th>Type</th>
                <th>Arrival</th>
                <th>Triage / Notes</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${queue.length === 0
                ? '<tr><td colspan="8"><div class="empty-state"><i class="fa-solid fa-clipboard-list"></i><h4>OPD queue is empty</h4></div></td></tr>'
                : queue.map((q) => {
                    const p = patients.find((x) => x.id === q.patientId);
                    const d = doctors.find((x) => x.id === q.doctorId);
                    return `
                      <tr>
                        <td><span class="badge badge-purple" style="font-size:13px;padding:5px 12px;">${HMSApp.escapeHtml(q.token)}</span></td>
                        <td class="fw-600">${HMSApp.escapeHtml(p?.name || q.patientId)}<div class="fs-xs text-muted">${q.patientId}</div></td>
                        <td><div>${HMSApp.escapeHtml(d?.name || q.doctorId)}</div><div class="fs-xs text-muted">${HMSApp.escapeHtml(q.department)}</div></td>
                        <td><span class="badge badge-neutral">${HMSApp.escapeHtml(q.visitType)}</span></td>
                        <td class="fs-xs">${HMSApp.escapeHtml(q.arrivalTime)}</td>
                        <td class="fs-xs">${HMSApp.escapeHtml(q.notes || '—')}</td>
                        <td>${HMSApp.badgeForStatus(q.status)}</td>
                        <td>
                          <div class="table-actions">
                            ${q.status === 'Waiting' ? `<button class="btn btn-sm btn-primary" data-opd-start="${q.id}">Call In</button>` : ''}
                            ${q.status === 'In Consultation' ? `<button class="btn btn-sm btn-success" data-opd-done="${q.id}">Complete</button>` : ''}
                            ${HMSAuth.canDelete() ? `<button class="btn-icon danger" data-opd-del="${q.id}"><i class="fa-regular fa-trash-can"></i></button>` : ''}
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

    document.getElementById('opdWalkInBtn')?.addEventListener('click', () => openWalkInModal(container));
    document.getElementById('opdCheckInApptBtn')?.addEventListener('click', () => openCheckInModal(todaysAppts, container));

    container.querySelectorAll('[data-opd-start]').forEach((b) => {
      b.addEventListener('click', () => {
        HMSStorage.update(HMSStorage.KEYS.OPD_QUEUE, b.dataset.opdStart, { status: 'In Consultation' });
        HMSNotifications.toast('Patient called for consultation.', 'info');
        renderOPD(container);
      });
    });
    container.querySelectorAll('[data-opd-done]').forEach((b) => {
      b.addEventListener('click', () => {
        HMSStorage.update(HMSStorage.KEYS.OPD_QUEUE, b.dataset.opdDone, { status: 'Completed' });
        HMSNotifications.toast('OPD consultation completed.', 'success');
        renderOPD(container);
      });
    });
    container.querySelectorAll('[data-opd-del]').forEach((b) => {
      b.addEventListener('click', () => {
        HMSStorage.remove(HMSStorage.KEYS.OPD_QUEUE, b.dataset.opdDel);
        renderOPD(container);
      });
    });
  }

  function openWalkInModal(container) {
    const patients = HMSStorage.getAll(HMSStorage.KEYS.PATIENTS);
    const doctors = HMSStorage.getAll(HMSStorage.KEYS.DOCTORS);
    const token = nextTokenNumber();

    HMSApp.openModal({
      title: `Walk-in OPD Registration (Token: ${token})`,
      size: 'md',
      body: `
        <div class="form-grid">
          <div class="form-group full-width">
            <label class="form-label">Select Existing Patient</label>
            <select id="wiPatient" class="form-control">
              <option value="__new__">+ Register New Walk-in Patient</option>
              ${patients.map((p) => `<option value="${p.id}">${HMSApp.escapeHtml(p.name)} (${p.id})</option>`).join('')}
            </select>
          </div>
          <div id="wiNewPatFields" class="full-width form-grid">
            <div class="form-group">
              <label class="form-label">New Patient Name <span class="req">*</span></label>
              <input type="text" id="wiNewName" class="form-control" />
            </div>
            <div class="form-group">
              <label class="form-label">Phone <span class="req">*</span></label>
              <input type="text" id="wiNewPhone" class="form-control" />
            </div>
            <div class="form-group">
              <label class="form-label">Age</label>
              <input type="number" id="wiNewAge" class="form-control" value="30" />
            </div>
            <div class="form-group">
              <label class="form-label">Gender</label>
              <select id="wiNewGender" class="form-control"><option>Male</option><option>Female</option><option>Other</option></select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Assign Doctor</label>
            <select id="wiDoctor" class="form-control">
              ${doctors.map((d) => `<option value="${d.id}" data-dept="${HMSApp.escapeHtml(d.department)}">${HMSApp.escapeHtml(d.name)} (${d.department})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Triage / Vitals Notes</label>
            <input type="text" id="wiNotes" class="form-control" placeholder="BP, temp, chief complaint..." />
          </div>
        </div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" onclick="HMSApp.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="saveWalkInBtn">Generate Token ${token}</button>
      `
    });

    const patSel = document.getElementById('wiPatient');
    const newBox = document.getElementById('wiNewPatFields');
    patSel.addEventListener('change', () => {
      newBox.style.display = patSel.value === '__new__' ? 'grid' : 'none';
    });

    document.getElementById('saveWalkInBtn').addEventListener('click', () => {
      let patientId = patSel.value;
      if (patientId === '__new__') {
        const name = document.getElementById('wiNewName').value.trim();
        const phone = document.getElementById('wiNewPhone').value.trim();
        if (!name || !phone) {
          HMSNotifications.toast('New patient name and phone are required.', 'error');
          return;
        }
        patientId = HMSStorage.generateId(HMSStorage.KEYS.PATIENTS, 'PAT', 1001);
        HMSStorage.insert(HMSStorage.KEYS.PATIENTS, {
          id: patientId,
          name,
          phone,
          age: Number(document.getElementById('wiNewAge').value) || 30,
          gender: document.getElementById('wiNewGender').value,
          bloodGroup: 'O+',
          registrationDate: HMSStorage.todayStr(0),
          treatmentStatus: 'Outpatient',
          allergies: 'None'
        });
      }

      const docSel = document.getElementById('wiDoctor');
      const dept = docSel.options[docSel.selectedIndex].dataset.dept || 'General Medicine';
      const nowTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

      HMSStorage.insert(HMSStorage.KEYS.OPD_QUEUE, {
        id: HMSStorage.generateId(HMSStorage.KEYS.OPD_QUEUE, 'OPD', 1),
        token,
        patientId,
        doctorId: docSel.value,
        department: dept,
        visitType: 'Walk-in',
        arrivalTime: nowTime,
        status: 'Waiting',
        date: HMSStorage.todayStr(0),
        notes: document.getElementById('wiNotes').value.trim()
      });
      HMSStorage.addLog('OPD Token Generated', `Walk-in token ${token} issued for ${patientId}`, 'OPD');
      HMSNotifications.toast(`Token ${token} issued!`, 'success');
      HMSApp.closeModal();
      renderOPD(container);
    });
  }

  function openCheckInModal(todaysAppts, container) {
    const patients = HMSStorage.getAll(HMSStorage.KEYS.PATIENTS);
    const doctors = HMSStorage.getAll(HMSStorage.KEYS.DOCTORS);

    HMSApp.openModal({
      title: 'Check-In Today\'s Appointments',
      size: 'md',
      body: todaysAppts.length === 0
        ? '<p class="text-muted text-center" style="padding:20px;">All of today\'s scheduled appointments are already checked in.</p>'
        : todaysAppts.map((a) => {
            const p = patients.find((x) => x.id === a.patientId);
            const d = doctors.find((x) => x.id === a.doctorId);
            return `
              <div class="d-flex align-center justify-between mb-2" style="padding:12px;border:1px solid var(--border-color);border-radius:10px;">
                <div>
                  <div class="fw-700">${HMSApp.escapeHtml(p?.name || a.patientId)} <span class="fs-xs text-muted">(${a.timeSlot})</span></div>
                  <div class="fs-xs text-secondary">${HMSApp.escapeHtml(d?.name || '')} &bull; ${HMSApp.escapeHtml(a.department)}</div>
                </div>
                <button class="btn btn-sm btn-primary" data-checkin-id="${a.id}">Check In</button>
              </div>
            `;
          }).join(''),
      footer: `<button type="button" class="btn btn-secondary" onclick="HMSApp.closeModal()">Close</button>`
    });

    document.querySelectorAll('[data-checkin-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const appt = HMSStorage.getById(HMSStorage.KEYS.APPOINTMENTS, btn.dataset.checkinId);
        if (!appt) return;
        const token = nextTokenNumber();
        const nowTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
        HMSStorage.update(HMSStorage.KEYS.APPOINTMENTS, appt.id, { status: 'Checked In' });
        HMSStorage.insert(HMSStorage.KEYS.OPD_QUEUE, {
          id: HMSStorage.generateId(HMSStorage.KEYS.OPD_QUEUE, 'OPD', 1),
          token,
          patientId: appt.patientId,
          doctorId: appt.doctorId,
          department: appt.department,
          visitType: 'Appointment',
          arrivalTime: nowTime,
          status: 'Waiting',
          date: HMSStorage.todayStr(0),
          notes: appt.reason
        });
        HMSNotifications.toast(`Checked in! Token ${token} assigned.`, 'success');
        HMSApp.closeModal();
        renderOPD(container);
      });
    });
  }

  HMSApp.registerModule('opd', renderOPD);
})(window);
