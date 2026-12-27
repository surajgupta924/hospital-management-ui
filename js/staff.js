/**
 * MedCore Hospital ERP - Staff Management
 */
(function (window) {
  'use strict';

  const CATEGORIES = ['Nurses', 'Receptionists', 'Pharmacists', 'Lab Technicians', 'Ward Staff', 'Administrators'];
  let state = { search: '', category: '' };

  function renderStaff(container) {
    const all = HMSStorage.getAll(HMSStorage.KEYS.STAFF);
    const depts = HMSStorage.getAll(HMSStorage.KEYS.DEPARTMENTS);

    const filtered = all.filter((s) => {
      const q = state.search.toLowerCase();
      const mq = !q || s.name.toLowerCase().includes(q) || s.department.toLowerCase().includes(q);
      const mc = !state.category || s.category === state.category;
      return mq && mc;
    });

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left">
          <h2>Staff Directory</h2>
          <p>${all.length} non-physician hospital staff members</p>
        </div>
        <div class="page-header-actions">
          <button class="btn btn-primary" id="addStaffBtn"><i class="fa-solid fa-user-plus"></i> Add Staff Member</button>
        </div>
      </div>

      <div class="card">
        <div class="table-toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input type="text" id="stfSearch" placeholder="Search staff name, department..." value="${HMSApp.escapeHtml(state.search)}" />
            </div>
            <select id="stfCatFilter" class="filter-select">
              <option value="">All Categories</option>
              ${CATEGORIES.map((c) => `<option value="${c}" ${state.category === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead><tr><th>ID</th><th>Name</th><th>Category</th><th>Department</th><th>Shift</th><th>Contact</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${filtered.length === 0
                ? '<tr><td colspan="8"><div class="empty-state"><h4>No staff members found</h4></div></td></tr>'
                : filtered.map((s) => `
                  <tr>
                    <td class="fw-700 text-primary-color">${s.id}</td>
                    <td class="fw-600">${HMSApp.escapeHtml(s.name)}<div class="fs-xs text-muted">${HMSApp.escapeHtml(s.email)}</div></td>
                    <td><span class="badge badge-info">${HMSApp.escapeHtml(s.category)}</span></td>
                    <td>${HMSApp.escapeHtml(s.department)}</td>
                    <td class="fs-xs">${HMSApp.escapeHtml(s.shift)}</td>
                    <td class="fs-xs">${HMSApp.escapeHtml(s.phone)}</td>
                    <td>${HMSApp.badgeForStatus(s.status)}</td>
                    <td>
                      <div class="table-actions">
                        <button class="btn-icon" data-edit-stf="${s.id}"><i class="fa-regular fa-pen-to-square"></i></button>
                        ${HMSAuth.canDelete() ? `<button class="btn-icon danger" data-del-stf="${s.id}"><i class="fa-regular fa-trash-can"></i></button>` : ''}
                      </div>
                    </td>
                  </tr>
                `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('addStaffBtn').addEventListener('click', () => openStaffForm(null, depts, container));
    document.getElementById('stfSearch').addEventListener('input', (e) => { state.search = e.target.value; renderStaff(container); });
    document.getElementById('stfCatFilter').addEventListener('change', (e) => { state.category = e.target.value; renderStaff(container); });

    container.querySelectorAll('[data-edit-stf]').forEach((b) => b.addEventListener('click', () => openStaffForm(b.dataset.editStf, depts, container)));
    container.querySelectorAll('[data-del-stf]').forEach((b) => b.addEventListener('click', () => {
      HMSStorage.remove(HMSStorage.KEYS.STAFF, b.dataset.delStf);
      HMSNotifications.toast('Staff member removed.', 'success');
      renderStaff(container);
    }));
  }

  function openStaffForm(stfId, depts, container) {
    const existing = stfId ? HMSStorage.getById(HMSStorage.KEYS.STAFF, stfId) : null;
    const nextId = existing ? existing.id : HMSStorage.generateId(HMSStorage.KEYS.STAFF, 'STF', 1);

    HMSApp.openModal({
      title: existing ? `Edit Staff (${existing.id})` : 'Add Staff Member',
      size: 'md',
      body: `
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Full Name <span class="req">*</span></label>
            <input type="text" id="sfName" class="form-control" value="${HMSApp.escapeHtml(existing?.name || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Category</label>
            <select id="sfCat" class="form-control">
              ${CATEGORIES.map((c) => `<option value="${c}" ${existing?.category === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Department</label>
            <select id="sfDept" class="form-control">
              <option value="ICU">ICU</option>
              ${depts.map((d) => `<option value="${HMSApp.escapeHtml(d.name)}" ${existing?.department === d.name ? 'selected' : ''}>${HMSApp.escapeHtml(d.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Shift</label>
            <input type="text" id="sfShift" class="form-control" value="${HMSApp.escapeHtml(existing?.shift || 'Morning (08:00 - 16:00)')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Phone <span class="req">*</span></label>
            <input type="text" id="sfPhone" class="form-control" value="${HMSApp.escapeHtml(existing?.phone || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Email</label>
            <input type="email" id="sfEmail" class="form-control" value="${HMSApp.escapeHtml(existing?.email || '')}" />
          </div>
        </div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" onclick="HMSApp.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="saveStaffBtn">Save Staff</button>
      `
    });

    document.getElementById('saveStaffBtn').addEventListener('click', () => {
      const name = document.getElementById('sfName').value.trim();
      const phone = document.getElementById('sfPhone').value.trim();
      if (!name || !phone) { HMSNotifications.toast('Name and phone are required.', 'error'); return; }
      const payload = {
        id: nextId,
        name,
        category: document.getElementById('sfCat').value,
        department: document.getElementById('sfDept').value,
        shift: document.getElementById('sfShift').value.trim(),
        phone,
        email: document.getElementById('sfEmail').value.trim(),
        joinDate: existing?.joinDate || HMSStorage.todayStr(0),
        status: existing?.status || 'Active'
      };
      if (existing) HMSStorage.update(HMSStorage.KEYS.STAFF, existing.id, payload);
      else HMSStorage.insert(HMSStorage.KEYS.STAFF, payload);
      HMSNotifications.toast('Staff record saved.', 'success');
      HMSApp.closeModal();
      renderStaff(container);
    });
  }

  HMSApp.registerModule('staff', renderStaff);
})(window);
