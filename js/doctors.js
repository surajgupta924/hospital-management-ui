/**
 * MedCore Hospital ERP - Doctor Management
 */
(function (window) {
  'use strict';

  const DOC_STATUSES = ['Available', 'On Duty', 'In Surgery', 'On Leave'];
  const COLORS = ['#0284c7', '#7c3aed', '#0d9488', '#ec4899', '#2563eb', '#db2777', '#dc2626', '#4f46e5', '#d97706'];

  let state = {
    search: '',
    department: '',
    status: '',
    view: 'cards'
  };

  function renderDoctors(container, params = {}) {
    const all = HMSStorage.getAll(HMSStorage.KEYS.DOCTORS);
    const depts = HMSStorage.getAll(HMSStorage.KEYS.DEPARTMENTS);

    const filtered = all.filter((d) => {
      const q = state.search.toLowerCase();
      const mq = !q || d.name.toLowerCase().includes(q) || d.specialization.toLowerCase().includes(q) || d.id.toLowerCase().includes(q);
      const md = !state.department || d.department === state.department;
      const ms = !state.status || d.status === state.status;
      return mq && md && ms;
    });

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left">
          <h2>Doctor Management</h2>
          <p>${all.length} medical specialists across ${depts.length} departments</p>
        </div>
        <div class="page-header-actions">
          <div class="d-flex gap-1" style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:3px;">
            <button class="btn btn-sm ${state.view === 'cards' ? 'btn-primary' : 'btn-outline'}" style="border:none;" id="docViewCards"><i class="fa-solid fa-grip"></i> Cards</button>
            <button class="btn btn-sm ${state.view === 'table' ? 'btn-primary' : 'btn-outline'}" style="border:none;" id="docViewTable"><i class="fa-solid fa-table-list"></i> Table</button>
          </div>
          ${HMSAuth.can('doctors', 'create') ? `<button class="btn btn-primary" id="addDoctorBtn"><i class="fa-solid fa-user-plus"></i> Add Doctor</button>` : ''}
        </div>
      </div>

      <div class="card mb-4">
        <div class="table-toolbar" style="border-bottom:none;">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input type="text" id="docSearch" placeholder="Search doctor, specialization..." value="${HMSApp.escapeHtml(state.search)}" />
            </div>
            <select id="docDeptFilter" class="filter-select">
              <option value="">All Departments</option>
              ${depts.map((dep) => `<option value="${HMSApp.escapeHtml(dep.name)}" ${state.department === dep.name ? 'selected' : ''}>${HMSApp.escapeHtml(dep.name)}</option>`).join('')}
            </select>
            <select id="docStatusFilter" class="filter-select">
              <option value="">All Statuses</option>
              ${DOC_STATUSES.map((s) => `<option value="${s}" ${state.status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <span class="fs-sm text-muted">${filtered.length} doctors shown</span>
        </div>
      </div>

      <div id="docListWrap"></div>
    `;

    const listWrap = document.getElementById('docListWrap');
    if (filtered.length === 0) {
      listWrap.innerHTML = `<div class="card"><div class="empty-state"><i class="fa-solid fa-user-doctor"></i><h4>No doctors match your search</h4></div></div>`;
    } else if (state.view === 'cards') {
      listWrap.innerHTML = `
        <div class="cards-grid">
          ${filtered.map((d) => `
            <div class="doctor-card">
              <div class="d-flex align-center justify-between">
                <div class="d-flex align-center gap-3">
                  <div class="avatar" style="width:48px;height:48px;font-size:16px;background:${d.color || '#0284c7'};color:#fff;">
                    ${HMSApp.initials(d.name)}
                  </div>
                  <div>
                    <div class="fw-700 fs-md">${HMSApp.escapeHtml(d.name)}</div>
                    <div class="fs-xs text-primary-color fw-600">${HMSApp.escapeHtml(d.specialization)}</div>
                    <div class="fs-xs text-muted">${HMSApp.escapeHtml(d.qualification)} &bull; ${d.experience} yrs exp</div>
                  </div>
                </div>
              </div>
              <div style="border-top:1px solid var(--border-light);border-bottom:1px solid var(--border-light);padding:10px 0;display:flex;flex-direction:column;gap:6px;" class="fs-xs">
                <div class="d-flex justify-between"><span class="text-muted">Department</span><span class="fw-600">${HMSApp.escapeHtml(d.department)}</span></div>
                <div class="d-flex justify-between"><span class="text-muted">Consultation Fee</span><span class="fw-700">${HMSApp.formatCurrency(d.fee)}</span></div>
                <div class="d-flex justify-between"><span class="text-muted">Available Days</span><span class="fw-500">${HMSApp.escapeHtml(d.availableDays)}</span></div>
                <div class="d-flex justify-between"><span class="text-muted">Hours</span><span class="fw-500">${HMSApp.escapeHtml(d.availableTime)}</span></div>
              </div>
              <div class="d-flex align-center justify-between">
                ${HMSApp.badgeForStatus(d.status)}
                <div class="table-actions">
                  <button class="btn-icon" title="Profile" data-view-doc="${d.id}"><i class="fa-regular fa-eye"></i></button>
                  ${HMSAuth.can('doctors', 'edit') ? `<button class="btn-icon" title="Edit" data-edit-doc="${d.id}"><i class="fa-regular fa-pen-to-square"></i></button>` : ''}
                  ${HMSAuth.can('doctors', 'delete') ? `<button class="btn-icon danger" title="Delete" data-del-doc="${d.id}"><i class="fa-regular fa-trash-can"></i></button>` : ''}
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    } else {
      listWrap.innerHTML = `
        <div class="card">
          <div class="table-responsive">
            <table class="data-table">
              <thead><tr><th>ID</th><th>Doctor</th><th>Department</th><th>Experience</th><th>Fee</th><th>Schedule</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                ${filtered.map((d) => `
                  <tr>
                    <td class="fw-700 text-primary-color">${d.id}</td>
                    <td><div class="fw-600">${HMSApp.escapeHtml(d.name)}</div><div class="fs-xs text-muted">${HMSApp.escapeHtml(d.specialization)}</div></td>
                    <td>${HMSApp.escapeHtml(d.department)}</td>
                    <td>${d.experience} yrs</td>
                    <td class="fw-600">${HMSApp.formatCurrency(d.fee)}</td>
                    <td class="fs-xs">${HMSApp.escapeHtml(d.availableDays)}<br>${HMSApp.escapeHtml(d.availableTime)}</td>
                    <td>${HMSApp.badgeForStatus(d.status)}</td>
                    <td>
                      <div class="table-actions">
                        <button class="btn-icon" data-view-doc="${d.id}"><i class="fa-regular fa-eye"></i></button>
                        <button class="btn-icon" data-edit-doc="${d.id}"><i class="fa-regular fa-pen-to-square"></i></button>
                        ${HMSAuth.canDelete() ? `<button class="btn-icon danger" data-del-doc="${d.id}"><i class="fa-regular fa-trash-can"></i></button>` : ''}
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    document.getElementById('docViewCards').addEventListener('click', () => { state.view = 'cards'; renderDoctors(container); });
    document.getElementById('docViewTable').addEventListener('click', () => { state.view = 'table'; renderDoctors(container); });
    document.getElementById('addDoctorBtn')?.addEventListener('click', () => openDoctorForm(null, container));
    document.getElementById('docSearch').addEventListener('input', (e) => { state.search = e.target.value; renderDoctors(container); });
    document.getElementById('docDeptFilter').addEventListener('change', (e) => { state.department = e.target.value; renderDoctors(container); });
    document.getElementById('docStatusFilter').addEventListener('change', (e) => { state.status = e.target.value; renderDoctors(container); });

    container.querySelectorAll('[data-view-doc]').forEach((b) => b.addEventListener('click', () => openDoctorProfile(b.dataset.viewDoc)));
    container.querySelectorAll('[data-edit-doc]').forEach((b) => b.addEventListener('click', () => openDoctorForm(b.dataset.editDoc, container)));
    container.querySelectorAll('[data-del-doc]').forEach((b) => b.addEventListener('click', () => {
      const doc = HMSStorage.getById(HMSStorage.KEYS.DOCTORS, b.dataset.delDoc);
      HMSApp.confirmDialog({
        title: 'Remove Doctor',
        message: `Remove ${doc?.name} from the hospital directory?`,
        confirmText: 'Remove',
        onConfirm: () => {
          HMSStorage.remove(HMSStorage.KEYS.DOCTORS, b.dataset.delDoc);
          HMSStorage.addLog('Doctor removed', `Deleted ${doc?.name} (${doc?.id})`, 'Doctors');
          HMSNotifications.toast('Doctor removed.', 'success');
          renderDoctors(container);
        }
      });
    }));

    if (params.openCreate) openDoctorForm(null, container);
  }

  function openDoctorForm(docId, container) {
    const existing = docId ? HMSStorage.getById(HMSStorage.KEYS.DOCTORS, docId) : null;
    const nextId = existing ? existing.id : HMSStorage.generateId(HMSStorage.KEYS.DOCTORS, 'DOC', 1);
    const depts = HMSStorage.getAll(HMSStorage.KEYS.DEPARTMENTS);

    HMSApp.openModal({
      title: existing ? `Edit Doctor (${existing.id})` : 'Add New Doctor',
      size: 'lg',
      body: `
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Doctor ID</label>
            <input type="text" class="form-control" value="${nextId}" readonly style="background:var(--bg-muted);" />
          </div>
          <div class="form-group">
            <label class="form-label">Full Name <span class="req">*</span></label>
            <input type="text" id="dfName" class="form-control" placeholder="Dr. Jane Doe" value="${HMSApp.escapeHtml(existing?.name || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Specialization <span class="req">*</span></label>
            <input type="text" id="dfSpec" class="form-control" value="${HMSApp.escapeHtml(existing?.specialization || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Qualification</label>
            <input type="text" id="dfQual" class="form-control" placeholder="MD, FACS" value="${HMSApp.escapeHtml(existing?.qualification || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Department</label>
            <select id="dfDept" class="form-control">
              ${depts.map((dep) => `<option value="${HMSApp.escapeHtml(dep.name)}" ${existing?.department === dep.name ? 'selected' : ''}>${HMSApp.escapeHtml(dep.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Experience (Years)</label>
            <input type="number" id="dfExp" class="form-control" min="0" value="${existing?.experience ?? 5}" />
          </div>
          <div class="form-group">
            <label class="form-label">Consultation Fee</label>
            <input type="number" id="dfFee" class="form-control" min="0" value="${existing?.fee ?? 150}" />
          </div>
          <div class="form-group">
            <label class="form-label">Status</label>
            <select id="dfStatus" class="form-control">
              ${DOC_STATUSES.map((s) => `<option value="${s}" ${existing?.status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Phone <span class="req">*</span></label>
            <input type="text" id="dfPhone" class="form-control" value="${HMSApp.escapeHtml(existing?.phone || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Email</label>
            <input type="email" id="dfEmail" class="form-control" value="${HMSApp.escapeHtml(existing?.email || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Available Days</label>
            <input type="text" id="dfDays" class="form-control" placeholder="Mon, Wed, Fri" value="${HMSApp.escapeHtml(existing?.availableDays || 'Mon - Fri')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Available Time</label>
            <input type="text" id="dfTime" class="form-control" placeholder="09:00 AM - 04:00 PM" value="${HMSApp.escapeHtml(existing?.availableTime || '09:00 AM - 04:00 PM')}" />
          </div>
        </div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" onclick="HMSApp.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="saveDoctorBtn">Save Doctor</button>
      `
    });

    document.getElementById('saveDoctorBtn').addEventListener('click', () => {
      const name = document.getElementById('dfName').value.trim();
      const specialization = document.getElementById('dfSpec').value.trim();
      const phone = document.getElementById('dfPhone').value.trim();
      if (!name || !specialization || !phone) {
        HMSNotifications.toast('Name, specialization, and phone are required.', 'error');
        return;
      }
      const payload = {
        id: nextId,
        name,
        specialization,
        qualification: document.getElementById('dfQual').value.trim() || 'MD',
        department: document.getElementById('dfDept').value,
        experience: Number(document.getElementById('dfExp').value) || 0,
        fee: Number(document.getElementById('dfFee').value) || 0,
        status: document.getElementById('dfStatus').value,
        phone,
        email: document.getElementById('dfEmail').value.trim(),
        availableDays: document.getElementById('dfDays').value.trim(),
        availableTime: document.getElementById('dfTime').value.trim(),
        color: existing?.color || COLORS[Math.floor(Math.random() * COLORS.length)]
      };
      if (existing) {
        HMSStorage.update(HMSStorage.KEYS.DOCTORS, existing.id, payload);
        HMSStorage.addLog('Doctor updated', `Updated ${payload.name}`, 'Doctors');
        HMSNotifications.toast('Doctor profile updated.', 'success');
      } else {
        HMSStorage.insert(HMSStorage.KEYS.DOCTORS, payload);
        HMSStorage.addLog('Doctor added', `Added ${payload.name} (${payload.department})`, 'Doctors');
        HMSNotifications.toast('Doctor added to directory.', 'success');
      }
      HMSApp.closeModal();
      renderDoctors(container);
    });
  }

  function openDoctorProfile(docId) {
    const d = HMSStorage.getById(HMSStorage.KEYS.DOCTORS, docId);
    if (!d) return;
    const appts = HMSStorage.getAll(HMSStorage.KEYS.APPOINTMENTS).filter((a) => a.doctorId === d.id);
    HMSApp.openModal({
      title: 'Doctor Profile',
      size: 'md',
      body: `
        <div class="d-flex align-center gap-4 mb-4" style="padding:16px;background:var(--bg-subtle);border-radius:12px;">
          <div class="avatar avatar-lg" style="background:${d.color || '#0284c7'};color:#fff;">${HMSApp.initials(d.name)}</div>
          <div style="flex:1;">
            <h3 style="font-size:18px;font-weight:700;">${HMSApp.escapeHtml(d.name)}</h3>
            <div class="text-primary-color fw-600 fs-sm">${HMSApp.escapeHtml(d.specialization)} &bull; ${HMSApp.escapeHtml(d.qualification)}</div>
            <div class="mt-1">${HMSApp.badgeForStatus(d.status)}</div>
          </div>
        </div>
        <div class="form-grid mb-4">
          <div><span class="fs-xs text-muted">Department</span><div class="fw-600">${HMSApp.escapeHtml(d.department)}</div></div>
          <div><span class="fs-xs text-muted">Experience</span><div class="fw-600">${d.experience} Years</div></div>
          <div><span class="fs-xs text-muted">Consultation Fee</span><div class="fw-600">${HMSApp.formatCurrency(d.fee)}</div></div>
          <div><span class="fs-xs text-muted">Phone</span><div class="fw-600">${HMSApp.escapeHtml(d.phone)}</div></div>
          <div><span class="fs-xs text-muted">Available Days</span><div class="fw-600">${HMSApp.escapeHtml(d.availableDays)}</div></div>
          <div><span class="fs-xs text-muted">Available Hours</span><div class="fw-600">${HMSApp.escapeHtml(d.availableTime)}</div></div>
        </div>
        <div class="fs-sm fw-700 mb-2">Assigned Appointments (${appts.length})</div>
        <div style="max-height:180px;overflow-y:auto;">
          ${appts.length === 0 ? '<p class="text-muted fs-sm">No appointments assigned.</p>' : appts.map((a) => {
            const p = HMSStorage.getById(HMSStorage.KEYS.PATIENTS, a.patientId);
            return `<div class="d-flex justify-between align-center py-2" style="padding:8px 0;border-bottom:1px solid var(--border-light);">
              <div><strong>${HMSApp.escapeHtml(p?.name || a.patientId)}</strong><div class="fs-xs text-muted">${HMSApp.formatDate(a.date)} • ${a.timeSlot}</div></div>
              ${HMSApp.badgeForStatus(a.status)}
            </div>`;
          }).join('')}
        </div>
      `,
      footer: `<button type="button" class="btn btn-primary" onclick="HMSApp.closeModal()">Close</button>`
    });
  }

  HMSApp.registerModule('doctors', renderDoctors);
})(window);
