/**
 * MedCore Hospital ERP - IPD & Admission Management (Visual Bed Map)
 */
(function (window) {
  'use strict';

  function renderAdmissions(container, params = {}) {
    const admissions = HMSStorage.getAll(HMSStorage.KEYS.ADMISSIONS);
    const beds = HMSStorage.getAll(HMSStorage.KEYS.BEDS);
    const patients = HMSStorage.getAll(HMSStorage.KEYS.PATIENTS);
    const doctors = HMSStorage.getAll(HMSStorage.KEYS.DOCTORS);

    const availableBeds = beds.filter((b) => b.status === 'Available').length;
    const occupiedBeds = beds.filter((b) => b.status === 'Occupied').length;

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left">
          <h2>IPD &amp; Admission Management</h2>
          <p>${availableBeds} beds available &bull; ${occupiedBeds} beds currently occupied</p>
        </div>
        <div class="page-header-actions">
          ${HMSAuth.can('admissions', 'create') ? `<button class="btn btn-primary" id="admitPatientBtn"><i class="fa-solid fa-bed-pulse"></i> Admit Patient</button>` : ''}
        </div>
      </div>

      <!-- Visual Bed Map -->
      <div class="card mb-5">
        <div class="card-header">
          <h3 class="card-title"><i class="fa-solid fa-bed text-primary-color"></i> Live Ward &amp; Bed Availability Map</h3>
          <div class="d-flex gap-3 fs-xs">
            <span><span class="badge badge-success">Available (${availableBeds})</span></span>
            <span><span class="badge badge-danger">Occupied (${occupiedBeds})</span></span>
          </div>
        </div>
        <div class="card-body">
          <div class="bed-grid">
            ${beds.map((b) => {
              const pat = b.patientId ? patients.find((p) => p.id === b.patientId) : null;
              return `
                <div class="bed-tile ${b.status === 'Available' ? 'available' : 'occupied'}">
                  <div class="bed-tile-header">
                    <span class="bed-tile-id">${HMSApp.escapeHtml(b.room)} • ${HMSApp.escapeHtml(b.bedNo)}</span>
                    <i class="fa-solid fa-bed ${b.status === 'Available' ? 'text-success' : 'text-danger'}"></i>
                  </div>
                  <div class="fs-xs text-muted fw-600">${HMSApp.escapeHtml(b.ward)}</div>
                  <div class="fs-xs mt-2 fw-600 truncate ${b.status === 'Available' ? 'text-success' : 'text-danger'}">
                    ${b.status === 'Occupied' ? HMSApp.escapeHtml(pat?.name || b.patientId) : 'Ready for Admission'}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>

      <!-- Admissions History Table -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title"><i class="fa-solid fa-list-check text-primary-color"></i> Admission Records</h3>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Admission ID</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Ward / Bed</th>
                <th>Admitted On</th>
                <th>Diagnosis</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${admissions.length === 0
                ? '<tr><td colspan="8"><div class="empty-state"><h4>No admissions recorded</h4></div></td></tr>'
                : admissions.map((adm) => {
                    const p = patients.find((x) => x.id === adm.patientId);
                    const d = doctors.find((x) => x.id === adm.doctorId);
                    return `
                      <tr>
                        <td class="fw-700 text-primary-color">${adm.id}</td>
                        <td class="fw-600">${HMSApp.escapeHtml(p?.name || adm.patientId)}</td>
                        <td>${HMSApp.escapeHtml(d?.name || adm.doctorId)}</td>
                        <td><span class="fw-600">${HMSApp.escapeHtml(adm.ward)}</span><div class="fs-xs text-muted">${HMSApp.escapeHtml(adm.room)} (${adm.bedId})</div></td>
                        <td>${HMSApp.formatDate(adm.admissionDate)}${adm.dischargeDate ? `<div class="fs-xs text-muted">Out: ${HMSApp.formatDate(adm.dischargeDate)}</div>` : ''}</td>
                        <td class="fs-xs">${HMSApp.escapeHtml(adm.diagnosis)}</td>
                        <td>${HMSApp.badgeForStatus(adm.status)}</td>
                        <td>
                          <div class="table-actions">
                            ${adm.status === 'Admitted' ? `<button class="btn btn-sm btn-success" data-discharge-adm="${adm.id}">Discharge</button>` : ''}
                            <button class="btn-icon" title="Edit" data-edit-adm="${adm.id}"><i class="fa-regular fa-pen-to-square"></i></button>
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

    document.getElementById('admitPatientBtn')?.addEventListener('click', () => openAdmissionForm(null, container));
    container.querySelectorAll('[data-edit-adm]').forEach((b) => b.addEventListener('click', () => openAdmissionForm(b.dataset.editAdm, container)));
    container.querySelectorAll('[data-discharge-adm]').forEach((b) => {
      b.addEventListener('click', () => {
        const adm = HMSStorage.getById(HMSStorage.KEYS.ADMISSIONS, b.dataset.dischargeAdm);
        HMSApp.confirmDialog({
          title: 'Discharge Patient',
          message: `Discharge patient from ${adm.bedId} and mark bed as Available?`,
          confirmText: 'Discharge',
          confirmClass: 'btn-success',
          onConfirm: () => {
            HMSStorage.update(HMSStorage.KEYS.ADMISSIONS, adm.id, {
              status: 'Discharged',
              dischargeDate: HMSStorage.todayStr(0)
            });
            HMSStorage.update(HMSStorage.KEYS.BEDS, adm.bedId, { status: 'Available', patientId: null });
            HMSStorage.update(HMSStorage.KEYS.PATIENTS, adm.patientId, { treatmentStatus: 'Recovered' });
            HMSStorage.addLog('Patient discharged', `Discharged ${adm.patientId} from ${adm.bedId}`, 'Admissions');
            HMSNotifications.toast('Patient discharged and bed freed.', 'success');
            renderAdmissions(container);
          }
        });
      });
    });

    if (params.openCreate) openAdmissionForm(null, container);
  }

  function openAdmissionForm(admId, container) {
    const existing = admId ? HMSStorage.getById(HMSStorage.KEYS.ADMISSIONS, admId) : null;
    const nextId = existing ? existing.id : HMSStorage.generateId(HMSStorage.KEYS.ADMISSIONS, 'ADM', 5001);
    const patients = HMSStorage.getAll(HMSStorage.KEYS.PATIENTS);
    const doctors = HMSStorage.getAll(HMSStorage.KEYS.DOCTORS);
    const beds = HMSStorage.getAll(HMSStorage.KEYS.BEDS).filter((b) => b.status === 'Available' || b.id === existing?.bedId);

    if (!existing && beds.length === 0) {
      HMSNotifications.toast('No available beds at the moment!', 'error');
      return;
    }

    HMSApp.openModal({
      title: existing ? `Edit Admission (${existing.id})` : 'Admit Patient to IPD',
      size: 'md',
      body: `
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Admission ID</label>
            <input type="text" class="form-control" value="${nextId}" readonly style="background:var(--bg-muted);" />
          </div>
          <div class="form-group">
            <label class="form-label">Patient <span class="req">*</span></label>
            <select id="admPatient" class="form-control" ${existing ? 'disabled' : ''}>
              ${patients.map((p) => `<option value="${p.id}" ${existing?.patientId === p.id ? 'selected' : ''}>${HMSApp.escapeHtml(p.name)} (${p.id})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Attending Doctor <span class="req">*</span></label>
            <select id="admDoctor" class="form-control">
              ${doctors.map((d) => `<option value="${d.id}" ${existing?.doctorId === d.id ? 'selected' : ''}>${HMSApp.escapeHtml(d.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Available Bed <span class="req">*</span></label>
            <select id="admBed" class="form-control">
              ${beds.map((b) => `<option value="${b.id}" data-ward="${HMSApp.escapeHtml(b.ward)}" data-room="${HMSApp.escapeHtml(b.room)}" ${existing?.bedId === b.id ? 'selected' : ''}>${b.ward} - ${b.room} (${b.bedNo})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Admission Date</label>
            <input type="date" id="admDate" class="form-control" value="${existing?.admissionDate || HMSStorage.todayStr(0)}" />
          </div>
          <div class="form-group full-width">
            <label class="form-label">Provisional Diagnosis <span class="req">*</span></label>
            <textarea id="admDiag" class="form-control">${HMSApp.escapeHtml(existing?.diagnosis || '')}</textarea>
          </div>
        </div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" onclick="HMSApp.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="saveAdmBtn">${existing ? 'Update Admission' : 'Confirm Admission'}</button>
      `
    });

    document.getElementById('saveAdmBtn').addEventListener('click', () => {
      const patientId = document.getElementById('admPatient').value;
      const bedSel = document.getElementById('admBed');
      const bedId = bedSel.value;
      const diagnosis = document.getElementById('admDiag').value.trim();
      if (!diagnosis || !bedId) {
        HMSNotifications.toast('Please select a bed and enter diagnosis.', 'error');
        return;
      }
      const bedObj = HMSStorage.getById(HMSStorage.KEYS.BEDS, bedId);
      if (!existing && bedObj?.status === 'Occupied') {
        HMSNotifications.toast('Selected bed is already occupied!', 'error');
        return;
      }

      const opt = bedSel.options[bedSel.selectedIndex];
      const payload = {
        id: nextId,
        patientId,
        doctorId: document.getElementById('admDoctor').value,
        bedId,
        ward: opt.dataset.ward,
        room: opt.dataset.room,
        admissionDate: document.getElementById('admDate').value,
        dischargeDate: existing?.dischargeDate || '',
        diagnosis,
        status: existing?.status || 'Admitted'
      };

      if (existing) {
        if (existing.bedId !== bedId && existing.status === 'Admitted') {
          HMSStorage.update(HMSStorage.KEYS.BEDS, existing.bedId, { status: 'Available', patientId: null });
          HMSStorage.update(HMSStorage.KEYS.BEDS, bedId, { status: 'Occupied', patientId });
        }
        HMSStorage.update(HMSStorage.KEYS.ADMISSIONS, existing.id, payload);
        HMSNotifications.toast('Admission updated.', 'success');
      } else {
        HMSStorage.insert(HMSStorage.KEYS.ADMISSIONS, payload);
        HMSStorage.update(HMSStorage.KEYS.BEDS, bedId, { status: 'Occupied', patientId });
        HMSStorage.update(HMSStorage.KEYS.PATIENTS, patientId, { treatmentStatus: 'Admitted (IPD)' });
        HMSStorage.addLog('Patient admitted', `Admitted ${patientId} to ${payload.ward} (${bedId})`, 'Admissions');
        HMSNotifications.toast('Patient admitted successfully!', 'success');
      }
      HMSApp.closeModal();
      renderAdmissions(container);
    });
  }

  HMSApp.registerModule('admissions', renderAdmissions);
})(window);
