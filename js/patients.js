/**
 * MedCore Hospital ERP - Patient Management & EHR Profile
 */
(function (window) {
  'use strict';

  const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  const STATUSES = ['Outpatient', 'Under Observation', 'Admitted (IPD)', 'Emergency', 'Recovered'];

  let state = {
    search: '',
    gender: '',
    bloodGroup: '',
    status: '',
    sortBy: 'registrationDate',
    sortDir: 'desc',
    page: 1,
    pageSize: 6
  };

  function renderPatients(container, params = {}) {
    const user = HMSAuth.getCurrentUser();
    const accessibleIds = HMSPermissions.getAccessiblePatientIds(user);
    const all = HMSStorage.getAll(HMSStorage.KEYS.PATIENTS).filter((p) => accessibleIds.includes(p.id));
    const canCreate = HMSAuth.can('patients', 'create');
    const canEdit = HMSAuth.can('patients', 'edit');
    const canDel = HMSAuth.can('patients', 'delete');

    let filtered = all.filter((p) => {
      const q = state.search.toLowerCase();
      const matchQ = !q || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q) ||
        (p.phone || '').toLowerCase().includes(q) || (p.email || '').toLowerCase().includes(q);
      const matchG = !state.gender || p.gender === state.gender;
      const matchB = !state.bloodGroup || p.bloodGroup === state.bloodGroup;
      const matchS = !state.status || p.treatmentStatus === state.status;
      return matchQ && matchG && matchB && matchS;
    });

    filtered.sort((a, b) => {
      let va = a[state.sortBy] ?? '';
      let vb = b[state.sortBy] ?? '';
      if (state.sortBy === 'age') {
        va = Number(va) || 0;
        vb = Number(vb) || 0;
      } else {
        va = String(va).toLowerCase();
        vb = String(vb).toLowerCase();
      }
      if (va < vb) return state.sortDir === 'asc' ? -1 : 1;
      if (va > vb) return state.sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;
    const slice = filtered.slice((state.page - 1) * state.pageSize, state.page * state.pageSize);

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left">
          <h2>Patient Management</h2>
          <p>${all.length} registered patients in electronic health records</p>
        </div>
        <div class="page-header-actions">
          ${canCreate ? `<button class="btn btn-primary" id="addPatientBtn"><i class="fa-solid fa-user-plus"></i> Register Patient</button>` : ''}
        </div>
      </div>

      <div class="card">
        <div class="table-toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input type="text" id="patSearch" placeholder="Search name, ID, phone..." value="${HMSApp.escapeHtml(state.search)}" />
            </div>
            <select id="patGenderFilter" class="filter-select">
              <option value="">All Genders</option>
              <option value="Male" ${state.gender === 'Male' ? 'selected' : ''}>Male</option>
              <option value="Female" ${state.gender === 'Female' ? 'selected' : ''}>Female</option>
              <option value="Other" ${state.gender === 'Other' ? 'selected' : ''}>Other</option>
            </select>
            <select id="patBloodFilter" class="filter-select">
              <option value="">All Blood Groups</option>
              ${BLOOD_GROUPS.map((bg) => `<option value="${bg}" ${state.bloodGroup === bg ? 'selected' : ''}>${bg}</option>`).join('')}
            </select>
            <select id="patStatusFilter" class="filter-select">
              <option value="">All Statuses</option>
              ${STATUSES.map((s) => `<option value="${s}" ${state.status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <button class="btn btn-outline btn-sm" id="patResetFilters"><i class="fa-solid fa-rotate-left"></i> Reset</button>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th class="sortable" data-sort="id">Patient ID</th>
                <th class="sortable" data-sort="name">Patient Name</th>
                <th class="sortable" data-sort="age">Age / Gender</th>
                <th>Contact</th>
                <th>Blood</th>
                <th class="sortable" data-sort="registrationDate">Reg. Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${slice.length === 0
                ? `<tr><td colspan="8"><div class="empty-state"><i class="fa-solid fa-hospital-user"></i><h4>No patients found</h4><p>Try adjusting your filters or register a new patient.</p></div></td></tr>`
                : slice.map((p) => `
                  <tr>
                    <td class="fw-700 text-primary-color">${HMSApp.escapeHtml(p.id)}</td>
                    <td>
                      <div class="d-flex align-center gap-2">
                        <div class="avatar">${HMSApp.initials(p.name)}</div>
                        <div>
                          <div class="fw-600">${HMSApp.escapeHtml(p.name)}</div>
                          <div class="fs-xs text-muted">${HMSApp.escapeHtml(p.email || '—')}</div>
                        </div>
                      </div>
                    </td>
                    <td>${p.age} yrs &bull; ${HMSApp.escapeHtml(p.gender)}</td>
                    <td>${HMSApp.escapeHtml(p.phone)}</td>
                    <td><span class="badge badge-danger">${HMSApp.escapeHtml(p.bloodGroup)}</span></td>
                    <td>${HMSApp.formatDate(p.registrationDate)}</td>
                    <td>${HMSApp.badgeForStatus(p.treatmentStatus || 'Outpatient')}</td>
                    <td>
                      <div class="table-actions">
                        <button class="btn-icon" title="View EHR Profile" data-view-pat="${p.id}"><i class="fa-regular fa-eye"></i></button>
                        ${canEdit ? `<button class="btn-icon" title="Edit Patient" data-edit-pat="${p.id}"><i class="fa-regular fa-pen-to-square"></i></button>` : ''}
                        ${canDel ? `<button class="btn-icon danger" title="Delete Patient" data-del-pat="${p.id}"><i class="fa-regular fa-trash-can"></i></button>` : ''}
                      </div>
                    </td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
        <div id="patPagination"></div>
      </div>
    `;

    const pagWrap = document.getElementById('patPagination');
    pagWrap.appendChild(HMSApp.renderPagination(total, state.page, state.pageSize, (p) => {
      state.page = p;
      renderPatients(container);
    }));

    // Bindings
    document.getElementById('addPatientBtn')?.addEventListener('click', () => openPatientForm(null, container));
    document.getElementById('patSearch').addEventListener('input', (e) => {
      state.search = e.target.value;
      state.page = 1;
      renderPatients(container);
    });
    document.getElementById('patGenderFilter').addEventListener('change', (e) => {
      state.gender = e.target.value;
      state.page = 1;
      renderPatients(container);
    });
    document.getElementById('patBloodFilter').addEventListener('change', (e) => {
      state.bloodGroup = e.target.value;
      state.page = 1;
      renderPatients(container);
    });
    document.getElementById('patStatusFilter').addEventListener('change', (e) => {
      state.status = e.target.value;
      state.page = 1;
      renderPatients(container);
    });
    document.getElementById('patResetFilters').addEventListener('click', () => {
      state = { ...state, search: '', gender: '', bloodGroup: '', status: '', page: 1 };
      renderPatients(container);
    });

    container.querySelectorAll('th.sortable').forEach((th) => {
      th.addEventListener('click', () => {
        const field = th.dataset.sort;
        if (state.sortBy === field) state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
        else { state.sortBy = field; state.sortDir = 'asc'; }
        renderPatients(container);
      });
    });

    container.querySelectorAll('[data-view-pat]').forEach((btn) => {
      btn.addEventListener('click', () => openPatientProfile(btn.dataset.viewPat, container));
    });
    container.querySelectorAll('[data-edit-pat]').forEach((btn) => {
      btn.addEventListener('click', () => openPatientForm(btn.dataset.editPat, container));
    });
    container.querySelectorAll('[data-del-pat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pat = HMSStorage.getById(HMSStorage.KEYS.PATIENTS, btn.dataset.delPat);
        HMSApp.confirmDialog({
          title: 'Delete Patient Record',
          message: `Are you sure you want to permanently delete ${pat?.name} (${pat?.id})?`,
          confirmText: 'Delete Patient',
          onConfirm: () => {
            HMSStorage.remove(HMSStorage.KEYS.PATIENTS, btn.dataset.delPat);
            HMSStorage.addLog('Patient deleted', `Removed ${pat?.name} (${pat?.id})`, 'Patients');
            HMSNotifications.toast('Patient record deleted.', 'success');
            renderPatients(container);
          }
        });
      });
    });

    if (params.openCreate) {
      openPatientForm(null, container);
    }
  }

  function openPatientForm(patientId, container) {
    const action = patientId ? 'edit' : 'create';
    if (!HMSAuth.can('patients', action)) {
      HMSNotifications.toast('You do not have permission to perform this action.', 'error');
      return;
    }
    const existing = patientId ? HMSStorage.getById(HMSStorage.KEYS.PATIENTS, patientId) : null;
    const nextId = existing ? existing.id : HMSStorage.generateId(HMSStorage.KEYS.PATIENTS, 'PAT', 1001);

    HMSApp.openModal({
      title: existing ? `Edit Patient (${existing.id})` : 'Register New Patient',
      size: 'lg',
      body: `
        <form id="patientForm" class="form-grid">
          <div class="form-group">
            <label class="form-label">Patient ID</label>
            <input type="text" class="form-control" value="${HMSApp.escapeHtml(nextId)}" readonly style="background:var(--bg-muted);" />
          </div>
          <div class="form-group">
            <label class="form-label">Full Name <span class="req">*</span></label>
            <input type="text" id="pfName" class="form-control" value="${HMSApp.escapeHtml(existing?.name || '')}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Gender <span class="req">*</span></label>
            <select id="pfGender" class="form-control" required>
              <option value="Male" ${existing?.gender === 'Male' ? 'selected' : ''}>Male</option>
              <option value="Female" ${existing?.gender === 'Female' ? 'selected' : ''}>Female</option>
              <option value="Other" ${existing?.gender === 'Other' ? 'selected' : ''}>Other</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Date of Birth <span class="req">*</span></label>
            <input type="date" id="pfDob" class="form-control" value="${HMSApp.escapeHtml(existing?.dob || '')}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Age <span class="req">*</span></label>
            <input type="number" id="pfAge" class="form-control" min="0" max="130" value="${HMSApp.escapeHtml(existing?.age ?? '')}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Blood Group <span class="req">*</span></label>
            <select id="pfBlood" class="form-control">
              ${BLOOD_GROUPS.map((bg) => `<option value="${bg}" ${existing?.bloodGroup === bg ? 'selected' : ''}>${bg}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Phone <span class="req">*</span></label>
            <input type="text" id="pfPhone" class="form-control" value="${HMSApp.escapeHtml(existing?.phone || '')}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Email</label>
            <input type="email" id="pfEmail" class="form-control" value="${HMSApp.escapeHtml(existing?.email || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Treatment Status</label>
            <select id="pfStatus" class="form-control">
              ${STATUSES.map((s) => `<option value="${s}" ${(existing?.treatmentStatus || 'Outpatient') === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Emergency Contact</label>
            <input type="text" id="pfEmergency" class="form-control" placeholder="Name & Phone" value="${HMSApp.escapeHtml(existing?.emergencyContact || '')}" />
          </div>
          <div class="form-group full-width">
            <label class="form-label">Address</label>
            <input type="text" id="pfAddress" class="form-control" value="${HMSApp.escapeHtml(existing?.address || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Medical History</label>
            <textarea id="pfHistory" class="form-control">${HMSApp.escapeHtml(existing?.medicalHistory || '')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label">Allergies</label>
            <textarea id="pfAllergies" class="form-control">${HMSApp.escapeHtml(existing?.allergies || 'None')}</textarea>
          </div>
        </form>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" onclick="HMSApp.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="savePatientBtn"><i class="fa-solid fa-check"></i> ${existing ? 'Update Patient' : 'Save Patient'}</button>
      `
    });

    // Auto-calc age from DOB
    document.getElementById('pfDob').addEventListener('change', (e) => {
      if (!e.target.value) return;
      const dob = new Date(e.target.value);
      const diff = Date.now() - dob.getTime();
      const age = Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25)));
      document.getElementById('pfAge').value = age;
    });

    document.getElementById('savePatientBtn').addEventListener('click', () => {
      const name = document.getElementById('pfName').value.trim();
      const phone = document.getElementById('pfPhone').value.trim();
      const age = document.getElementById('pfAge').value;
      const dob = document.getElementById('pfDob').value;
      if (!name || !phone || age === '' || !dob) {
        HMSNotifications.toast('Please fill in all required patient fields.', 'error');
        return;
      }

      const payload = {
        id: nextId,
        name,
        gender: document.getElementById('pfGender').value,
        dob,
        age: Number(age),
        bloodGroup: document.getElementById('pfBlood').value,
        phone,
        email: document.getElementById('pfEmail').value.trim(),
        address: document.getElementById('pfAddress').value.trim(),
        emergencyContact: document.getElementById('pfEmergency').value.trim(),
        medicalHistory: document.getElementById('pfHistory').value.trim(),
        allergies: document.getElementById('pfAllergies').value.trim() || 'None',
        treatmentStatus: document.getElementById('pfStatus').value,
        registrationDate: existing ? existing.registrationDate : HMSStorage.todayStr(0)
      };

      if (existing) {
        HMSStorage.update(HMSStorage.KEYS.PATIENTS, existing.id, payload);
        HMSStorage.addLog('Patient updated', `Updated ${payload.name} (${payload.id})`, 'Patients');
        HMSNotifications.toast('Patient updated successfully.', 'success');
      } else {
        HMSStorage.insert(HMSStorage.KEYS.PATIENTS, payload);
        HMSStorage.addLog('Patient created', `Registered ${payload.name} (${payload.id})`, 'Patients');
        HMSNotifications.toast('New patient registered.', 'success');
      }
      HMSApp.closeModal();
      renderPatients(container);
    });
  }

  function openPatientProfile(patientId, container) {
    const user = HMSAuth.getCurrentUser();
    if (!HMSPermissions.canAccessPatientRecord(user, patientId)) {
      HMSNotifications.toast('Access denied: You are not assigned to this patient record.', 'error');
      return;
    }
    const p = HMSStorage.getById(HMSStorage.KEYS.PATIENTS, patientId);
    if (!p) return;

    const showClinical = HMSPermissions.canViewClinicalHistory(user);
    const showRx = HMSPermissions.canViewPrescriptions(user);
    const canCreateRx = HMSPermissions.canCreatePrescriptions(user);
    const showLabs = showClinical || HMSAuth.hasModuleAccess('laboratory');
    const showBills = HMSPermissions.canViewFinancials(user);

    const appts = HMSStorage.getAll(HMSStorage.KEYS.APPOINTMENTS).filter((a) => a.patientId === p.id);
    const rxList = showRx ? HMSStorage.getAll(HMSStorage.KEYS.PRESCRIPTIONS).filter((r) => r.patientId === p.id) : [];
    const labs = showLabs ? HMSStorage.getAll(HMSStorage.KEYS.LAB_TESTS).filter((l) => l.patientId === p.id) : [];
    const bills = showBills ? HMSStorage.getAll(HMSStorage.KEYS.INVOICES).filter((i) => i.patientId === p.id) : [];

    HMSApp.openModal({
      title: `Patient Profile — ${p.name}`,
      size: 'lg',
      body: `
        <div class="d-flex align-center justify-between flex-wrap gap-4 mb-4" style="padding:16px; background:var(--bg-subtle); border-radius:12px;">
          <div class="d-flex align-center gap-3">
            <div class="avatar avatar-lg">${HMSApp.initials(p.name)}</div>
            <div>
              <h3 style="font-size:18px;font-weight:700;">${HMSApp.escapeHtml(p.name)}</h3>
              <div class="fs-sm text-muted">${p.id} &bull; ${p.age} yrs, ${p.gender} &bull; Blood: <strong class="text-danger">${p.bloodGroup}</strong></div>
            </div>
          </div>
          <div>${HMSApp.badgeForStatus(p.treatmentStatus || 'Outpatient')}</div>
        </div>

        <div class="tabs-nav" id="patProfileTabs">
          <button class="tab-btn active" data-tab="info">Personal${showClinical ? ' &amp; Medical' : ''}</button>
          <button class="tab-btn" data-tab="appts">Appointments (${appts.length})</button>
          ${showRx ? `<button class="tab-btn" data-tab="rx">Prescriptions (${rxList.length})</button>` : ''}
          ${showLabs ? `<button class="tab-btn" data-tab="labs">Lab Reports (${labs.length})</button>` : ''}
          ${showBills ? `<button class="tab-btn" data-tab="bills">Billing (${bills.length})</button>` : ''}
        </div>

        <div id="patTabContent"></div>
      `,
      footer: `
        ${canCreateRx ? `<button type="button" class="btn btn-outline" id="addRxFromProfileBtn"><i class="fa-solid fa-prescription"></i> Add Prescription</button>` : ''}
        <button type="button" class="btn btn-primary" onclick="HMSApp.closeModal()">Close</button>
      `
    });

    function showTab(tab) {
      const box = document.getElementById('patTabContent');
      if (tab === 'info') {
        box.innerHTML = `
          <div class="form-grid">
            <div><span class="fs-xs text-muted">Phone</span><div class="fw-600">${HMSApp.escapeHtml(p.phone)}</div></div>
            <div><span class="fs-xs text-muted">Email</span><div class="fw-600">${HMSApp.escapeHtml(p.email || '—')}</div></div>
            <div><span class="fs-xs text-muted">Date of Birth</span><div class="fw-600">${HMSApp.formatDate(p.dob)}</div></div>
            <div><span class="fs-xs text-muted">Registration Date</span><div class="fw-600">${HMSApp.formatDate(p.registrationDate)}</div></div>
            <div class="full-width"><span class="fs-xs text-muted">Address</span><div class="fw-600">${HMSApp.escapeHtml(p.address || '—')}</div></div>
            <div class="full-width"><span class="fs-xs text-muted">Emergency Contact</span><div class="fw-600">${HMSApp.escapeHtml(p.emergencyContact || '—')}</div></div>
            ${showClinical ? `
              <div><span class="fs-xs text-muted">Medical History</span><div class="p-2 mt-1" style="background:var(--bg-subtle);padding:10px;border-radius:8px;">${HMSApp.escapeHtml(p.medicalHistory || 'None recorded')}</div></div>
              <div><span class="fs-xs text-muted">Known Allergies</span><div class="p-2 mt-1 text-danger fw-600" style="background:var(--danger-bg);padding:10px;border-radius:8px;">${HMSApp.escapeHtml(p.allergies || 'None')}</div></div>
            ` : `<div class="full-width"><span class="badge badge-neutral"><i class="fa-solid fa-lock"></i> Clinical history &amp; allergies restricted to authorized medical staff</span></div>`}
          </div>
        `;
      } else if (tab === 'appts') {
        box.innerHTML = appts.length === 0 ? '<p class="text-muted">No appointment history.</p>' : `
          <table class="data-table"><thead><tr><th>ID</th><th>Date &amp; Time</th><th>Doctor</th><th>Reason</th><th>Status</th></tr></thead><tbody>
            ${appts.map((a) => {
              const doc = HMSStorage.getById(HMSStorage.KEYS.DOCTORS, a.doctorId);
              return `<tr><td>${a.id}</td><td>${HMSApp.formatDate(a.date)} ${a.timeSlot}</td><td>${HMSApp.escapeHtml(doc?.name || a.doctorId)}</td><td>${HMSApp.escapeHtml(a.reason)}</td><td>${HMSApp.badgeForStatus(a.status)}</td></tr>`;
            }).join('')}
          </tbody></table>`;
      } else if (tab === 'rx') {
        box.innerHTML = rxList.length === 0 ? '<p class="text-muted">No prescriptions recorded.</p>' : rxList.map((r) => {
          const doc = HMSStorage.getById(HMSStorage.KEYS.DOCTORS, r.doctorId);
          return `<div class="card mb-3"><div class="card-body" style="padding:12px 16px;">
            <div class="d-flex justify-between mb-1"><strong>${HMSApp.escapeHtml(r.diagnosis)}</strong><span class="fs-xs text-muted">${HMSApp.formatDate(r.date)} &bull; ${HMSApp.escapeHtml(doc?.name || '')}</span></div>
            <div class="fs-sm text-primary-color fw-600">${HMSApp.escapeHtml(r.medicines)}</div>
            <div class="fs-xs text-muted mt-1">${HMSApp.escapeHtml(r.notes || '')}</div>
          </div></div>`;
        }).join('');
      } else if (tab === 'labs') {
        box.innerHTML = labs.length === 0 ? '<p class="text-muted">No lab reports found.</p>' : `
          <table class="data-table"><thead><tr><th>Test</th><th>Category</th><th>Date</th><th>Status</th><th>Result</th></tr></thead><tbody>
            ${labs.map((l) => `<tr><td class="fw-600">${HMSApp.escapeHtml(l.testName)}</td><td>${l.category}</td><td>${HMSApp.formatDate(l.date)}</td><td>${HMSApp.badgeForStatus(l.status)}</td><td class="fs-xs">${HMSApp.escapeHtml(l.result || 'Pending')}</td></tr>`).join('')}
          </tbody></table>`;
      } else if (tab === 'bills') {
        box.innerHTML = bills.length === 0 ? '<p class="text-muted">No billing history.</p>' : `
          <table class="data-table"><thead><tr><th>Invoice</th><th>Date</th><th>Paid</th><th>Status</th></tr></thead><tbody>
            ${bills.map((b) => `<tr><td class="fw-600">${b.invoiceNo}</td><td>${HMSApp.formatDate(b.date)}</td><td>${HMSApp.formatCurrency(b.paidAmount)}</td><td>${HMSApp.badgeForStatus(b.status)}</td></tr>`).join('')}
          </tbody></table>`;
      }
    }

    showTab('info');
    document.querySelectorAll('#patProfileTabs .tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#patProfileTabs .tab-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        showTab(btn.dataset.tab);
      });
    });

    document.getElementById('addRxFromProfileBtn')?.addEventListener('click', () => {
      const docs = HMSStorage.getAll(HMSStorage.KEYS.DOCTORS);
      HMSApp.openModal({
        title: `Add Prescription for ${p.name}`,
        size: 'sm',
        body: `
          <div class="form-group mb-3">
            <label class="form-label">Prescribing Doctor</label>
            <select id="rxDoc" class="form-control">${docs.map((d) => `<option value="${d.id}">${HMSApp.escapeHtml(d.name)}</option>`).join('')}</select>
          </div>
          <div class="form-group mb-3">
            <label class="form-label">Diagnosis <span class="req">*</span></label>
            <input type="text" id="rxDiag" class="form-control" placeholder="e.g. Acute Sinusitis" />
          </div>
          <div class="form-group mb-3">
            <label class="form-label">Medications &amp; Dosage <span class="req">*</span></label>
            <textarea id="rxMeds" class="form-control" placeholder="e.g. Amoxicillin 500mg TID x 5 days"></textarea>
          </div>
          <div class="form-group">
            <label class="form-label">Clinical Notes</label>
            <input type="text" id="rxNotes" class="form-control" />
          </div>
        `,
        footer: `
          <button type="button" class="btn btn-secondary" onclick="HMSApp.closeModal()">Cancel</button>
          <button type="button" class="btn btn-primary" id="saveRxBtn">Save Prescription</button>
        `
      });
      document.getElementById('saveRxBtn').addEventListener('click', () => {
        const diag = document.getElementById('rxDiag').value.trim();
        const meds = document.getElementById('rxMeds').value.trim();
        if (!diag || !meds) { HMSNotifications.toast('Diagnosis and medications are required.', 'error'); return; }
        HMSStorage.insert(HMSStorage.KEYS.PRESCRIPTIONS, {
          id: HMSStorage.generateId(HMSStorage.KEYS.PRESCRIPTIONS, 'RX', 7001),
          patientId: p.id,
          doctorId: document.getElementById('rxDoc').value,
          date: HMSStorage.todayStr(0),
          diagnosis: diag,
          medicines: meds,
          notes: document.getElementById('rxNotes').value.trim()
        });
        HMSNotifications.toast('Prescription added to patient EHR.', 'success');
        openPatientProfile(p.id, container);
      });
    });
  }

  HMSApp.registerModule('patients', renderPatients);
})(window);
