/**
 * MedCore Hospital ERP - Appointment Management (List & Calendar Views)
 */
(function (window) {
  'use strict';

  const APPT_STATUSES = ['Scheduled', 'Confirmed', 'Checked In', 'Completed', 'Cancelled', 'No Show'];
  const TIME_SLOTS = [
    '08:30 AM', '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM',
    '11:30 AM', '12:00 PM', '01:00 PM', '01:30 PM', '02:00 PM', '02:30 PM',
    '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM'
  ];

  let state = {
    view: 'list', // 'list' | 'calendar'
    search: '',
    date: '',
    doctorId: '',
    patientId: '',
    status: '',
    calMonth: new Date().getMonth(),
    calYear: new Date().getFullYear()
  };

  function renderAppointments(container, params = {}) {
    const user = HMSAuth.getCurrentUser();
    let all = HMSStorage.getAll(HMSStorage.KEYS.APPOINTMENTS);
    const doctors = HMSStorage.getAll(HMSStorage.KEYS.DOCTORS);
    const patients = HMSStorage.getAll(HMSStorage.KEYS.PATIENTS);

    // If logged in as Doctor, show own appointments by default if doctorId matches
    if (user?.role === 'Doctor' && user.doctorId) {
      all = all.filter((a) => a.doctorId === user.doctorId);
    }

    const filtered = all.filter((a) => {
      const p = patients.find((x) => x.id === a.patientId);
      const d = doctors.find((x) => x.id === a.doctorId);
      const q = state.search.toLowerCase();
      const mq = !q || a.id.toLowerCase().includes(q) || (p?.name || '').toLowerCase().includes(q) || (d?.name || '').toLowerCase().includes(q) || (a.reason || '').toLowerCase().includes(q);
      const mDate = !state.date || a.date === state.date;
      const mDoc = !state.doctorId || a.doctorId === state.doctorId;
      const mPat = !state.patientId || a.patientId === state.patientId;
      const mSt = !state.status || a.status === state.status;
      return mq && mDate && mDoc && mPat && mSt;
    });

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left">
          <h2>Appointment Management</h2>
          <p>${all.length} total appointments &bull; Overlap protection enabled</p>
        </div>
        <div class="page-header-actions">
          <div class="d-flex gap-1" style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:8px;padding:3px;">
            <button class="btn btn-sm ${state.view === 'list' ? 'btn-primary' : 'btn-outline'}" style="border:none;" id="apptViewList"><i class="fa-solid fa-list"></i> Schedule</button>
            <button class="btn btn-sm ${state.view === 'calendar' ? 'btn-primary' : 'btn-outline'}" style="border:none;" id="apptViewCal"><i class="fa-regular fa-calendar"></i> Calendar</button>
          </div>
          ${HMSAuth.can('appointments', 'create') ? `<button class="btn btn-primary" id="bookApptBtn"><i class="fa-solid fa-calendar-plus"></i> Book Appointment</button>` : ''}
        </div>
      </div>

      <div class="card mb-4">
        <div class="table-toolbar" style="border-bottom:none;">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input type="text" id="apptSearch" placeholder="Search ID, patient, doctor..." value="${HMSApp.escapeHtml(state.search)}" />
            </div>
            <input type="date" id="apptDateFilter" class="filter-select" value="${state.date}" />
            <select id="apptDocFilter" class="filter-select">
              <option value="">All Doctors</option>
              ${doctors.map((d) => `<option value="${d.id}" ${state.doctorId === d.id ? 'selected' : ''}>${HMSApp.escapeHtml(d.name)}</option>`).join('')}
            </select>
            <select id="apptPatFilter" class="filter-select">
              <option value="">All Patients</option>
              ${patients.map((p) => `<option value="${p.id}" ${state.patientId === p.id ? 'selected' : ''}>${HMSApp.escapeHtml(p.name)}</option>`).join('')}
            </select>
            <select id="apptStatusFilter" class="filter-select">
              <option value="">All Statuses</option>
              ${APPT_STATUSES.map((s) => `<option value="${s}" ${state.status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <button class="btn btn-outline btn-sm" id="apptResetBtn"><i class="fa-solid fa-rotate-left"></i> Reset</button>
        </div>
      </div>

      <div id="apptBodyWrap"></div>
    `;

    const bodyWrap = document.getElementById('apptBodyWrap');
    if (state.view === 'list') {
      renderListView(bodyWrap, filtered, patients, doctors, container);
    } else {
      renderCalendarView(bodyWrap, filtered, patients, doctors, container);
    }

    document.getElementById('apptViewList').addEventListener('click', () => { state.view = 'list'; renderAppointments(container); });
    document.getElementById('apptViewCal').addEventListener('click', () => { state.view = 'calendar'; renderAppointments(container); });
    document.getElementById('bookApptBtn')?.addEventListener('click', () => openAppointmentForm(null, container));
    document.getElementById('apptSearch').addEventListener('input', (e) => { state.search = e.target.value; renderAppointments(container); });
    document.getElementById('apptDateFilter').addEventListener('change', (e) => { state.date = e.target.value; renderAppointments(container); });
    document.getElementById('apptDocFilter').addEventListener('change', (e) => { state.doctorId = e.target.value; renderAppointments(container); });
    document.getElementById('apptPatFilter').addEventListener('change', (e) => { state.patientId = e.target.value; renderAppointments(container); });
    document.getElementById('apptStatusFilter').addEventListener('change', (e) => { state.status = e.target.value; renderAppointments(container); });
    document.getElementById('apptResetBtn').addEventListener('click', () => {
      state.search = ''; state.date = ''; state.doctorId = ''; state.patientId = ''; state.status = '';
      renderAppointments(container);
    });

    if (params.openCreate) openAppointmentForm(null, container);
  }

  function renderListView(wrap, list, patients, doctors, container) {
    wrap.innerHTML = `
      <div class="card">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Patient</th>
                <th>Doctor &amp; Dept</th>
                <th>Date &amp; Slot</th>
                <th>Reason</th>
                <th>Fee</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${list.length === 0
                ? `<tr><td colspan="8"><div class="empty-state"><i class="fa-regular fa-calendar-xmark"></i><h4>No appointments found</h4></div></td></tr>`
                : list.map((a) => {
                    const p = patients.find((x) => x.id === a.patientId);
                    const d = doctors.find((x) => x.id === a.doctorId);
                    return `
                      <tr>
                        <td class="fw-700 text-primary-color">${a.id}</td>
                        <td class="fw-600">${HMSApp.escapeHtml(p?.name || a.patientId)}</td>
                        <td><div>${HMSApp.escapeHtml(d?.name || a.doctorId)}</div><div class="fs-xs text-muted">${HMSApp.escapeHtml(a.department)}</div></td>
                        <td><div class="fw-600">${HMSApp.formatDate(a.date)}</div><div class="fs-xs text-primary-color">${a.timeSlot}</div></td>
                        <td class="fs-xs">${HMSApp.escapeHtml(a.reason)}</td>
                        <td class="fw-600">${HMSApp.formatCurrency(a.fee)}</td>
                        <td>
                          <select class="filter-select" style="height:28px;font-size:11.5px;padding:0 6px;" data-appt-status="${a.id}">
                            ${APPT_STATUSES.map((s) => `<option value="${s}" ${a.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                          </select>
                        </td>
                        <td>
                          <div class="table-actions">
                            ${HMSAuth.can('appointments', 'edit') ? `<button class="btn-icon" title="Edit" data-edit-appt="${a.id}"><i class="fa-regular fa-pen-to-square"></i></button>` : ''}
                            ${a.status !== 'Cancelled' && HMSAuth.can('appointments', 'reject') ? `<button class="btn-icon" title="Cancel Appointment" data-cancel-appt="${a.id}"><i class="fa-solid fa-ban text-warning"></i></button>` : ''}
                            ${HMSAuth.can('appointments', 'delete') ? `<button class="btn-icon danger" title="Delete" data-del-appt="${a.id}"><i class="fa-regular fa-trash-can"></i></button>` : ''}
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

    wrap.querySelectorAll('[data-appt-status]').forEach((sel) => {
      sel.addEventListener('change', () => {
        HMSStorage.update(HMSStorage.KEYS.APPOINTMENTS, sel.dataset.apptStatus, { status: sel.value });
        HMSStorage.addLog('Appointment updated', `${sel.dataset.apptStatus} status changed to ${sel.value}`, 'Appointments');
        HMSNotifications.toast(`Status updated to ${sel.value}`, 'success');
        renderAppointments(container);
      });
    });

    wrap.querySelectorAll('[data-edit-appt]').forEach((b) => b.addEventListener('click', () => openAppointmentForm(b.dataset.editAppt, container)));
    wrap.querySelectorAll('[data-cancel-appt]').forEach((b) => b.addEventListener('click', () => {
      HMSApp.confirmDialog({
        title: 'Cancel Appointment',
        message: `Cancel appointment ${b.dataset.cancelAppt}?`,
        confirmText: 'Cancel Appointment',
        onConfirm: () => {
          HMSStorage.update(HMSStorage.KEYS.APPOINTMENTS, b.dataset.cancelAppt, { status: 'Cancelled' });
          HMSStorage.addLog('Appointment cancelled', `Cancelled ${b.dataset.cancelAppt}`, 'Appointments');
          HMSNotifications.toast('Appointment cancelled.', 'warning');
          renderAppointments(container);
        }
      });
    }));
    wrap.querySelectorAll('[data-del-appt]').forEach((b) => b.addEventListener('click', () => {
      HMSApp.confirmDialog({
        title: 'Delete Appointment',
        message: `Permanently delete appointment ${b.dataset.delAppt}?`,
        confirmText: 'Delete',
        onConfirm: () => {
          HMSStorage.remove(HMSStorage.KEYS.APPOINTMENTS, b.dataset.delAppt);
          HMSNotifications.toast('Appointment deleted.', 'success');
          renderAppointments(container);
        }
      });
    }));
  }

  function renderCalendarView(wrap, list, patients, doctors, container) {
    const year = state.calYear;
    const month = state.calMonth;
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthName = new Date(year, month, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const today = HMSStorage.todayStr(0);

    let cells = '';
    for (let i = 0; i < firstDay; i++) {
      cells += `<div class="calendar-cell other-month"></div>`;
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayAppts = list.filter((a) => a.date === dateStr);
      cells += `
        <div class="calendar-cell ${dateStr === today ? 'today' : ''}">
          <div class="d-flex justify-between align-center">
            <span class="fw-700 fs-xs">${d}</span>
            ${dayAppts.length ? `<span class="fs-xs text-primary-color fw-600">${dayAppts.length}</span>` : ''}
          </div>
          ${dayAppts.slice(0, 3).map((a) => {
            const p = patients.find((x) => x.id === a.patientId);
            return `<div class="calendar-event" data-cal-appt="${a.id}" title="${a.timeSlot} - ${HMSApp.escapeHtml(p?.name || '')}">${a.timeSlot} ${HMSApp.escapeHtml(p?.name || a.patientId)}</div>`;
          }).join('')}
          ${dayAppts.length > 3 ? `<div class="fs-xs text-muted">+${dayAppts.length - 3} more</div>` : ''}
        </div>
      `;
    }

    wrap.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="d-flex align-center gap-2">
            <button class="btn btn-sm btn-outline" id="calPrev"><i class="fa-solid fa-chevron-left"></i></button>
            <h3 class="card-title">${monthName}</h3>
            <button class="btn btn-sm btn-outline" id="calNext"><i class="fa-solid fa-chevron-right"></i></button>
          </div>
          <button class="btn btn-sm btn-secondary" id="calToday">Today</button>
        </div>
        <div class="card-body">
          <div class="calendar-grid">
            ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => `<div class="calendar-day-header">${d}</div>`).join('')}
            ${cells}
          </div>
        </div>
      </div>
    `;

    document.getElementById('calPrev').addEventListener('click', () => {
      state.calMonth--; if (state.calMonth < 0) { state.calMonth = 11; state.calYear--; }
      renderAppointments(container);
    });
    document.getElementById('calNext').addEventListener('click', () => {
      state.calMonth++; if (state.calMonth > 11) { state.calMonth = 0; state.calYear++; }
      renderAppointments(container);
    });
    document.getElementById('calToday').addEventListener('click', () => {
      const now = new Date(); state.calMonth = now.getMonth(); state.calYear = now.getFullYear();
      renderAppointments(container);
    });
    wrap.querySelectorAll('[data-cal-appt]').forEach((el) => {
      el.addEventListener('click', () => openAppointmentForm(el.dataset.calAppt, container));
    });
  }

  function openAppointmentForm(apptId, container) {
    const existing = apptId ? HMSStorage.getById(HMSStorage.KEYS.APPOINTMENTS, apptId) : null;
    const nextId = existing ? existing.id : HMSStorage.generateId(HMSStorage.KEYS.APPOINTMENTS, 'APT', 2001);
    const patients = HMSStorage.getAll(HMSStorage.KEYS.PATIENTS);
    const doctors = HMSStorage.getAll(HMSStorage.KEYS.DOCTORS);

    HMSApp.openModal({
      title: existing ? `Edit Appointment (${existing.id})` : 'Book New Appointment',
      size: 'md',
      body: `
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Appointment ID</label>
            <input type="text" class="form-control" value="${nextId}" readonly style="background:var(--bg-muted);" />
          </div>
          <div class="form-group">
            <label class="form-label">Patient <span class="req">*</span></label>
            <select id="afPatient" class="form-control">
              ${patients.map((p) => `<option value="${p.id}" ${existing?.patientId === p.id ? 'selected' : ''}>${HMSApp.escapeHtml(p.name)} (${p.id})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Doctor <span class="req">*</span></label>
            <select id="afDoctor" class="form-control">
              ${doctors.map((d) => `<option value="${d.id}" data-dept="${HMSApp.escapeHtml(d.department)}" data-fee="${d.fee}" ${existing?.doctorId === d.id ? 'selected' : ''}>${HMSApp.escapeHtml(d.name)} (${d.department})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Department</label>
            <input type="text" id="afDept" class="form-control" readonly style="background:var(--bg-muted);" value="${HMSApp.escapeHtml(existing?.department || doctors[0]?.department || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Date <span class="req">*</span></label>
            <input type="date" id="afDate" class="form-control" value="${existing?.date || HMSStorage.todayStr(0)}" />
          </div>
          <div class="form-group">
            <label class="form-label">Time Slot <span class="req">*</span></label>
            <select id="afSlot" class="form-control">
              ${TIME_SLOTS.map((s) => `<option value="${s}" ${existing?.timeSlot === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Consultation Fee</label>
            <input type="number" id="afFee" class="form-control" value="${existing?.fee ?? (doctors[0]?.fee || 150)}" />
          </div>
          <div class="form-group">
            <label class="form-label">Status</label>
            <select id="afStatus" class="form-control">
              ${APPT_STATUSES.map((s) => `<option value="${s}" ${(existing?.status || 'Scheduled') === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="form-group full-width">
            <label class="form-label">Reason for Visit <span class="req">*</span></label>
            <textarea id="afReason" class="form-control">${HMSApp.escapeHtml(existing?.reason || '')}</textarea>
          </div>
        </div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" onclick="HMSApp.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="saveApptBtn">${existing ? 'Update Appointment' : 'Confirm Booking'}</button>
      `
    });

    const docSelect = document.getElementById('afDoctor');
    docSelect.addEventListener('change', () => {
      const opt = docSelect.options[docSelect.selectedIndex];
      document.getElementById('afDept').value = opt.dataset.dept || '';
      document.getElementById('afFee').value = opt.dataset.fee || 150;
    });

    document.getElementById('saveApptBtn').addEventListener('click', () => {
      const patientId = document.getElementById('afPatient').value;
      const doctorId = docSelect.value;
      const date = document.getElementById('afDate').value;
      const timeSlot = document.getElementById('afSlot').value;
      const reason = document.getElementById('afReason').value.trim();
      const status = document.getElementById('afStatus').value;

      if (!patientId || !doctorId || !date || !reason) {
        HMSNotifications.toast('Please complete all required appointment fields.', 'error');
        return;
      }

      // Overlap Prevention
      const allAppts = HMSStorage.getAll(HMSStorage.KEYS.APPOINTMENTS);
      const conflict = allAppts.find((a) =>
        a.id !== nextId &&
        a.doctorId === doctorId &&
        a.date === date &&
        a.timeSlot === timeSlot &&
        a.status !== 'Cancelled' &&
        a.status !== 'No Show'
      );
      if (conflict && status !== 'Cancelled' && status !== 'No Show') {
        HMSNotifications.toast(`Slot conflict! Doctor already has ${conflict.id} at ${timeSlot} on ${date}.`, 'error', 4500);
        return;
      }

      const payload = {
        id: nextId,
        patientId,
        doctorId,
        department: document.getElementById('afDept').value,
        date,
        timeSlot,
        fee: Number(document.getElementById('afFee').value) || 0,
        status,
        reason
      };

      if (existing) {
        HMSStorage.update(HMSStorage.KEYS.APPOINTMENTS, existing.id, payload);
        HMSStorage.addLog('Appointment updated', `Updated ${payload.id}`, 'Appointments');
        HMSNotifications.toast('Appointment updated.', 'success');
      } else {
        HMSStorage.insert(HMSStorage.KEYS.APPOINTMENTS, payload);
        HMSStorage.addLog('Appointment booked', `Booked ${payload.id} for ${date} ${timeSlot}`, 'Appointments');
        HMSNotifications.toast('Appointment booked successfully!', 'success');
      }
      HMSApp.closeModal();
      renderAppointments(container);
    });
  }

  HMSApp.registerModule('appointments', renderAppointments);
})(window);
