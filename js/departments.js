/**
 * MedCore Hospital ERP - Department Management
 */
(function (window) {
  'use strict';

  function renderDepartments(container) {
    const depts = HMSStorage.getAll(HMSStorage.KEYS.DEPARTMENTS);
    const doctors = HMSStorage.getAll(HMSStorage.KEYS.DOCTORS);
    const appts = HMSStorage.getAll(HMSStorage.KEYS.APPOINTMENTS);

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left">
          <h2>Department Management</h2>
          <p>${depts.length} clinical &amp; diagnostic departments</p>
        </div>
        <div class="page-header-actions">
          ${HMSAuth.can('departments', 'create') ? `<button class="btn btn-primary" id="addDeptBtn"><i class="fa-solid fa-plus"></i> Add Department</button>` : ''}
        </div>
      </div>

      <div class="cards-grid">
        ${depts.map((dep) => {
          const docCount = doctors.filter((d) => d.department === dep.name).length;
          const apptCount = appts.filter((a) => a.department === dep.name).length;
          return `
            <div class="doctor-card">
              <div class="d-flex justify-between align-center">
                <div class="d-flex align-center gap-3">
                  <div class="kpi-icon blue" style="width:42px;height:42px;font-size:17px;"><i class="fa-solid fa-building-user"></i></div>
                  <div>
                    <div class="fw-700 fs-md">${HMSApp.escapeHtml(dep.name)}</div>
                    <div class="fs-xs text-muted">${HMSApp.escapeHtml(dep.floor)} &bull; ${HMSApp.escapeHtml(dep.phone)}</div>
                  </div>
                </div>
                ${HMSApp.badgeForStatus(dep.status)}
              </div>
              <p class="fs-sm text-secondary">${HMSApp.escapeHtml(dep.description)}</p>
              <div style="border-top:1px solid var(--border-light);padding-top:10px;" class="d-flex justify-between fs-xs">
                <span>Head: <strong>${HMSApp.escapeHtml(dep.head || 'Unassigned')}</strong></span>
                <span><strong>${docCount}</strong> Doctors &bull; <strong>${apptCount}</strong> Appts</span>
              </div>
              <div class="d-flex justify-between align-center">
                <button class="btn btn-sm btn-outline" data-view-dept="${dep.id}">View Doctors</button>
                <div class="table-actions">
                  <button class="btn-icon" data-edit-dept="${dep.id}"><i class="fa-regular fa-pen-to-square"></i></button>
                  ${HMSAuth.canDelete() ? `<button class="btn-icon danger" data-del-dept="${dep.id}"><i class="fa-regular fa-trash-can"></i></button>` : ''}
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    document.getElementById('addDeptBtn')?.addEventListener('click', () => openDeptForm(null, container));
    container.querySelectorAll('[data-edit-dept]').forEach((b) => b.addEventListener('click', () => openDeptForm(b.dataset.editDept, container)));
    container.querySelectorAll('[data-view-dept]').forEach((b) => b.addEventListener('click', () => {
      const dep = HMSStorage.getById(HMSStorage.KEYS.DEPARTMENTS, b.dataset.viewDept);
      const depDocs = doctors.filter((d) => d.department === dep.name);
      HMSApp.openModal({
        title: `${dep.name} Department`,
        size: 'md',
        body: `
          <p class="fs-sm text-secondary mb-3">${HMSApp.escapeHtml(dep.description)}</p>
          <div class="fs-sm fw-700 mb-2">Assigned Specialists (${depDocs.length})</div>
          ${depDocs.length === 0 ? '<p class="text-muted fs-sm">No doctors assigned yet.</p>' : depDocs.map((d) => `
            <div class="d-flex justify-between align-center mb-2" style="padding:10px;background:var(--bg-subtle);border-radius:8px;">
              <div><strong>${HMSApp.escapeHtml(d.name)}</strong><div class="fs-xs text-muted">${HMSApp.escapeHtml(d.specialization)}</div></div>
              ${HMSApp.badgeForStatus(d.status)}
            </div>
          `).join('')}
        `,
        footer: `<button type="button" class="btn btn-primary" onclick="HMSApp.closeModal()">Close</button>`
      });
    }));
    container.querySelectorAll('[data-del-dept]').forEach((b) => b.addEventListener('click', () => {
      const dep = HMSStorage.getById(HMSStorage.KEYS.DEPARTMENTS, b.dataset.delDept);
      HMSApp.confirmDialog({
        title: 'Delete Department',
        message: `Delete ${dep?.name} department?`,
        confirmText: 'Delete',
        onConfirm: () => {
          HMSStorage.remove(HMSStorage.KEYS.DEPARTMENTS, b.dataset.delDept);
          HMSNotifications.toast('Department deleted.', 'success');
          renderDepartments(container);
        }
      });
    }));
  }

  function openDeptForm(deptId, container) {
    const existing = deptId ? HMSStorage.getById(HMSStorage.KEYS.DEPARTMENTS, deptId) : null;
    const nextId = existing ? existing.id : HMSStorage.generateId(HMSStorage.KEYS.DEPARTMENTS, 'DEP', 1);
    const doctors = HMSStorage.getAll(HMSStorage.KEYS.DOCTORS);

    HMSApp.openModal({
      title: existing ? `Edit Department (${existing.name})` : 'Add Department',
      size: 'md',
      body: `
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Department Name <span class="req">*</span></label>
            <input type="text" id="dpName" class="form-control" value="${HMSApp.escapeHtml(existing?.name || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Department Head</label>
            <select id="dpHead" class="form-control">
              <option value="">Unassigned</option>
              ${doctors.map((d) => `<option value="${HMSApp.escapeHtml(d.name)}" ${existing?.head === d.name ? 'selected' : ''}>${HMSApp.escapeHtml(d.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Location / Floor</label>
            <input type="text" id="dpFloor" class="form-control" value="${HMSApp.escapeHtml(existing?.floor || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Extension / Phone</label>
            <input type="text" id="dpPhone" class="form-control" value="${HMSApp.escapeHtml(existing?.phone || '')}" />
          </div>
          <div class="form-group full-width">
            <label class="form-label">Description</label>
            <textarea id="dpDesc" class="form-control">${HMSApp.escapeHtml(existing?.description || '')}</textarea>
          </div>
        </div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" onclick="HMSApp.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="saveDeptBtn">Save Department</button>
      `
    });

    document.getElementById('saveDeptBtn').addEventListener('click', () => {
      const name = document.getElementById('dpName').value.trim();
      if (!name) { HMSNotifications.toast('Department name is required.', 'error'); return; }
      const payload = {
        id: nextId,
        name,
        head: document.getElementById('dpHead').value,
        floor: document.getElementById('dpFloor').value.trim(),
        phone: document.getElementById('dpPhone').value.trim(),
        description: document.getElementById('dpDesc').value.trim(),
        status: existing?.status || 'Active'
      };
      if (existing) HMSStorage.update(HMSStorage.KEYS.DEPARTMENTS, existing.id, payload);
      else HMSStorage.insert(HMSStorage.KEYS.DEPARTMENTS, payload);
      HMSNotifications.toast('Department saved.', 'success');
      HMSApp.closeModal();
      renderDepartments(container);
    });
  }

  HMSApp.registerModule('departments', renderDepartments);
})(window);
