/**
 * MedCore Hospital ERP - Billing & Payment Management
 */
(function (window) {
  'use strict';

  const PAY_METHODS = ['Cash', 'Card', 'UPI', 'Bank Transfer'];
  const INV_STATUSES = ['Paid', 'Partially Paid', 'Pending', 'Cancelled'];

  let state = { search: '', status: '' };

  function calcTotals(inv) {
    const subtotal = (Number(inv.consultationFee) || 0) + (Number(inv.labCharges) || 0) +
      (Number(inv.medicineCharges) || 0) + (Number(inv.admissionCharges) || 0) + (Number(inv.otherCharges) || 0);
    const discount = Number(inv.discount) || 0;
    const afterDiscount = Math.max(0, subtotal - discount);
    const tax = afterDiscount * ((Number(inv.taxPercent) || 0) / 100);
    const grandTotal = afterDiscount + tax;
    const paid = Number(inv.paidAmount) || 0;
    const balance = Math.max(0, grandTotal - paid);
    return { subtotal, discount, tax, grandTotal, paid, balance };
  }

  function renderBilling(container, params = {}) {
    const invoices = HMSStorage.getAll(HMSStorage.KEYS.INVOICES);
    const patients = HMSStorage.getAll(HMSStorage.KEYS.PATIENTS);

    const filtered = invoices.filter((inv) => {
      const p = patients.find((x) => x.id === inv.patientId);
      const q = state.search.toLowerCase();
      const mq = !q || inv.invoiceNo.toLowerCase().includes(q) || (p?.name || '').toLowerCase().includes(q);
      const ms = !state.status || inv.status === state.status;
      return mq && ms;
    });

    let totalCollected = 0;
    let totalPending = 0;
    invoices.forEach((inv) => {
      if (inv.status === 'Cancelled') return;
      const t = calcTotals(inv);
      totalCollected += t.paid;
      totalPending += t.balance;
    });

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left">
          <h2>Billing &amp; Invoices</h2>
          <p>Collected: <strong>${HMSApp.formatCurrency(totalCollected)}</strong> &bull; Pending Balance: <strong class="text-warning">${HMSApp.formatCurrency(totalPending)}</strong></p>
        </div>
        <div class="page-header-actions">
          ${HMSAuth.can('billing', 'create') ? `<button class="btn btn-primary" id="newInvoiceBtn"><i class="fa-solid fa-file-invoice-dollar"></i> Generate Invoice</button>` : ''}
        </div>
      </div>

      <div class="card">
        <div class="table-toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input type="text" id="billSearch" placeholder="Search invoice #, patient..." value="${HMSApp.escapeHtml(state.search)}" />
            </div>
            <select id="billStatusFilter" class="filter-select">
              <option value="">All Statuses</option>
              ${INV_STATUSES.map((s) => `<option value="${s}" ${state.status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Patient</th>
                <th>Date</th>
                <th>Grand Total</th>
                <th>Paid</th>
                <th>Balance</th>
                <th>Method</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0
                ? '<tr><td colspan="9"><div class="empty-state"><h4>No invoices found</h4></div></td></tr>'
                : filtered.map((inv) => {
                    const p = patients.find((x) => x.id === inv.patientId);
                    const t = calcTotals(inv);
                    return `
                      <tr>
                        <td class="fw-700 text-primary-color">${HMSApp.escapeHtml(inv.invoiceNo)}</td>
                        <td class="fw-600">${HMSApp.escapeHtml(p?.name || inv.patientId)}</td>
                        <td>${HMSApp.formatDate(inv.date)}</td>
                        <td class="fw-700">${HMSApp.formatCurrency(t.grandTotal)}</td>
                        <td class="text-success fw-600">${HMSApp.formatCurrency(t.paid)}</td>
                        <td class="${t.balance > 0 ? 'text-danger fw-600' : 'text-muted'}">${HMSApp.formatCurrency(t.balance)}</td>
                        <td><span class="badge badge-neutral">${HMSApp.escapeHtml(inv.paymentMethod)}</span></td>
                        <td>${HMSApp.badgeForStatus(inv.status)}</td>
                        <td>
                          <div class="table-actions">
                            ${t.balance > 0 && inv.status !== 'Cancelled' && HMSAuth.can('billing', 'approve') ? `<button class="btn btn-sm btn-success" data-pay-inv="${inv.id}">Pay</button>` : ''}
                            <button class="btn-icon" title="Print Invoice" data-print-inv="${inv.id}"><i class="fa-solid fa-print"></i></button>
                            ${HMSAuth.can('billing', 'edit') ? `<button class="btn-icon" title="Edit" data-edit-inv="${inv.id}"><i class="fa-regular fa-pen-to-square"></i></button>` : ''}
                            ${HMSAuth.can('billing', 'delete') ? `<button class="btn-icon danger" data-del-inv="${inv.id}"><i class="fa-regular fa-trash-can"></i></button>` : ''}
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

    document.getElementById('newInvoiceBtn')?.addEventListener('click', () => openInvoiceForm(null, container));
    document.getElementById('billSearch').addEventListener('input', (e) => { state.search = e.target.value; renderBilling(container); });
    document.getElementById('billStatusFilter').addEventListener('change', (e) => { state.status = e.target.value; renderBilling(container); });

    container.querySelectorAll('[data-edit-inv]').forEach((b) => b.addEventListener('click', () => openInvoiceForm(b.dataset.editInv, container)));
    container.querySelectorAll('[data-pay-inv]').forEach((b) => b.addEventListener('click', () => openPaymentModal(b.dataset.payInv, container)));
    container.querySelectorAll('[data-print-inv]').forEach((b) => b.addEventListener('click', () => openPrintInvoice(b.dataset.printInv)));
    container.querySelectorAll('[data-del-inv]').forEach((b) => b.addEventListener('click', () => {
      HMSApp.confirmDialog({
        title: 'Delete Invoice',
        message: 'Permanently delete this invoice?',
        confirmText: 'Delete',
        onConfirm: () => {
          HMSStorage.remove(HMSStorage.KEYS.INVOICES, b.dataset.delInv);
          HMSNotifications.toast('Invoice deleted.', 'success');
          renderBilling(container);
        }
      });
    }));

    if (params.openCreate) openInvoiceForm(null, container);
  }

  function openInvoiceForm(invId, container) {
    const existing = invId ? HMSStorage.getById(HMSStorage.KEYS.INVOICES, invId) : null;
    const nextId = existing ? existing.id : HMSStorage.generateId(HMSStorage.KEYS.INVOICES, 'INV', 8001);
    const invNo = existing ? existing.invoiceNo : `INV-2026-${String(HMSStorage.getAll(HMSStorage.KEYS.INVOICES).length + 1).padStart(3, '0')}`;
    const patients = HMSStorage.getAll(HMSStorage.KEYS.PATIENTS);
    const settings = HMSStorage.getSettings();

    HMSApp.openModal({
      title: existing ? `Edit Invoice (${invNo})` : `Generate Invoice (${invNo})`,
      size: 'lg',
      body: `
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Patient <span class="req">*</span></label>
            <select id="bfPatient" class="form-control">
              ${patients.map((p) => `<option value="${p.id}" ${existing?.patientId === p.id ? 'selected' : ''}>${HMSApp.escapeHtml(p.name)} (${p.id})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Invoice Date</label>
            <input type="date" id="bfDate" class="form-control" value="${existing?.date || HMSStorage.todayStr(0)}" />
          </div>
          <div class="form-group">
            <label class="form-label">Consultation Fee</label>
            <input type="number" id="bfConsult" class="form-control bf-calc" min="0" step="0.01" value="${existing?.consultationFee ?? 150}" />
          </div>
          <div class="form-group">
            <label class="form-label">Laboratory Charges</label>
            <input type="number" id="bfLab" class="form-control bf-calc" min="0" step="0.01" value="${existing?.labCharges ?? 0}" />
          </div>
          <div class="form-group">
            <label class="form-label">Medicine Charges</label>
            <input type="number" id="bfMed" class="form-control bf-calc" min="0" step="0.01" value="${existing?.medicineCharges ?? 0}" />
          </div>
          <div class="form-group">
            <label class="form-label">Admission / Room Charges</label>
            <input type="number" id="bfAdm" class="form-control bf-calc" min="0" step="0.01" value="${existing?.admissionCharges ?? 0}" />
          </div>
          <div class="form-group">
            <label class="form-label">Other Services</label>
            <input type="number" id="bfOther" class="form-control bf-calc" min="0" step="0.01" value="${existing?.otherCharges ?? 0}" />
          </div>
          <div class="form-group">
            <label class="form-label">Discount</label>
            <input type="number" id="bfDisc" class="form-control bf-calc" min="0" step="0.01" value="${existing?.discount ?? 0}" />
          </div>
          <div class="form-group">
            <label class="form-label">Tax (%)</label>
            <input type="number" id="bfTax" class="form-control bf-calc" min="0" step="0.1" value="${existing?.taxPercent ?? settings.taxRate ?? 5}" />
          </div>
          <div class="form-group">
            <label class="form-label">Paid Amount</label>
            <input type="number" id="bfPaid" class="form-control bf-calc" min="0" step="0.01" value="${existing?.paidAmount ?? 0}" />
          </div>
          <div class="form-group">
            <label class="form-label">Payment Method</label>
            <select id="bfMethod" class="form-control">
              ${PAY_METHODS.map((m) => `<option value="${m}" ${existing?.paymentMethod === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Notes</label>
            <input type="text" id="bfNotes" class="form-control" value="${HMSApp.escapeHtml(existing?.notes || '')}" />
          </div>
        </div>
        <div class="mt-4 d-flex justify-between align-center" style="padding:14px;background:var(--primary-lighter);border-radius:10px;">
          <div><span class="fs-xs text-muted">Grand Total:</span> <strong id="bfGrand" class="fs-lg">${HMSApp.formatCurrency(0)}</strong></div>
          <div><span class="fs-xs text-muted">Pending Balance:</span> <strong id="bfBal" class="fs-lg text-danger">${HMSApp.formatCurrency(0)}</strong></div>
        </div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" onclick="HMSApp.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="saveInvBtn">Save Invoice</button>
      `
    });

    function readFields() {
      return {
        consultationFee: Number(document.getElementById('bfConsult').value) || 0,
        labCharges: Number(document.getElementById('bfLab').value) || 0,
        medicineCharges: Number(document.getElementById('bfMed').value) || 0,
        admissionCharges: Number(document.getElementById('bfAdm').value) || 0,
        otherCharges: Number(document.getElementById('bfOther').value) || 0,
        discount: Number(document.getElementById('bfDisc').value) || 0,
        taxPercent: Number(document.getElementById('bfTax').value) || 0,
        paidAmount: Number(document.getElementById('bfPaid').value) || 0
      };
    }

    function updateSummary() {
      const t = calcTotals(readFields());
      document.getElementById('bfGrand').textContent = HMSApp.formatCurrency(t.grandTotal);
      document.getElementById('bfBal').textContent = HMSApp.formatCurrency(t.balance);
    }
    updateSummary();
    document.querySelectorAll('.bf-calc').forEach((inp) => inp.addEventListener('input', updateSummary));

    document.getElementById('saveInvBtn').addEventListener('click', () => {
      const f = readFields();
      const t = calcTotals(f);
      let status = 'Pending';
      if (f.paidAmount >= t.grandTotal && t.grandTotal > 0) status = 'Paid';
      else if (f.paidAmount > 0) status = 'Partially Paid';

      const payload = {
        id: nextId,
        invoiceNo: invNo,
        patientId: document.getElementById('bfPatient').value,
        date: document.getElementById('bfDate').value,
        ...f,
        paymentMethod: document.getElementById('bfMethod').value,
        status,
        notes: document.getElementById('bfNotes').value.trim()
      };
      if (existing) HMSStorage.update(HMSStorage.KEYS.INVOICES, existing.id, payload);
      else HMSStorage.insert(HMSStorage.KEYS.INVOICES, payload);
      HMSStorage.addLog('Invoice generated', `${invNo} (${HMSApp.formatCurrency(t.grandTotal)}) - ${status}`, 'Billing');
      HMSNotifications.toast('Invoice saved.', 'success');
      HMSApp.closeModal();
      renderBilling(container);
    });
  }

  function openPaymentModal(invId, container) {
    const inv = HMSStorage.getById(HMSStorage.KEYS.INVOICES, invId);
    if (!inv) return;
    const t = calcTotals(inv);
    HMSApp.openModal({
      title: `Record Payment — ${inv.invoiceNo}`,
      size: 'sm',
      body: `
        <div class="mb-3 fs-sm">Pending Balance: <strong class="text-danger">${HMSApp.formatCurrency(t.balance)}</strong></div>
        <div class="form-group mb-3">
          <label class="form-label">Payment Amount</label>
          <input type="number" id="payAmt" class="form-control" step="0.01" max="${t.balance.toFixed(2)}" value="${t.balance.toFixed(2)}" />
        </div>
        <div class="form-group">
          <label class="form-label">Payment Method</label>
          <select id="payMethod" class="form-control">
            ${PAY_METHODS.map((m) => `<option value="${m}" ${inv.paymentMethod === m ? 'selected' : ''}>${m}</option>`).join('')}
          </select>
        </div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" onclick="HMSApp.closeModal()">Cancel</button>
        <button type="button" class="btn btn-success" id="confirmPayBtn">Record Payment</button>
      `
    });
    document.getElementById('confirmPayBtn').addEventListener('click', () => {
      const amt = Number(document.getElementById('payAmt').value) || 0;
      if (amt <= 0) { HMSNotifications.toast('Enter valid payment amount.', 'error'); return; }
      const newPaid = (Number(inv.paidAmount) || 0) + amt;
      const status = newPaid >= t.grandTotal - 0.01 ? 'Paid' : 'Partially Paid';
      HMSStorage.update(HMSStorage.KEYS.INVOICES, inv.id, {
        paidAmount: newPaid,
        paymentMethod: document.getElementById('payMethod').value,
        status
      });
      HMSStorage.addLog('Payment recorded', `${HMSApp.formatCurrency(amt)} paid on ${inv.invoiceNo}`, 'Billing');
      HMSNotifications.toast('Payment recorded!', 'success');
      HMSApp.closeModal();
      renderBilling(container);
    });
  }

  function openPrintInvoice(invId) {
    const inv = HMSStorage.getById(HMSStorage.KEYS.INVOICES, invId);
    if (!inv) return;
    const p = HMSStorage.getById(HMSStorage.KEYS.PATIENTS, inv.patientId);
    const settings = HMSStorage.getSettings();
    const t = calcTotals(inv);

    HMSApp.openModal({
      title: `Invoice — ${inv.invoiceNo}`,
      size: 'lg',
      body: `
        <div style="padding:10px;">
          <div class="d-flex justify-between mb-4" style="border-bottom:2px solid var(--primary);padding-bottom:12px;">
            <div>
              <h2 style="font-weight:800;color:var(--primary);">${HMSApp.escapeHtml(settings.hospitalName)}</h2>
              <div class="fs-xs text-muted">${HMSApp.escapeHtml(settings.address)} &bull; ${HMSApp.escapeHtml(settings.phone)}</div>
            </div>
            <div class="text-right">
              <div class="fw-700 fs-lg">${inv.invoiceNo}</div>
              <div class="fs-xs text-muted">Date: ${HMSApp.formatDate(inv.date)}</div>
              <div class="mt-1">${HMSApp.badgeForStatus(inv.status)}</div>
            </div>
          </div>
          <div class="mb-4 fs-sm"><strong>Billed To:</strong> ${HMSApp.escapeHtml(p?.name || inv.patientId)} (${inv.patientId})</div>
          <table class="data-table mb-4">
            <thead><tr><th>Service Description</th><th class="text-right">Amount</th></tr></thead>
            <tbody>
              <tr><td>Consultation Fee</td><td class="text-right">${HMSApp.formatCurrency(inv.consultationFee)}</td></tr>
              <tr><td>Laboratory Charges</td><td class="text-right">${HMSApp.formatCurrency(inv.labCharges)}</td></tr>
              <tr><td>Pharmacy / Medicines</td><td class="text-right">${HMSApp.formatCurrency(inv.medicineCharges)}</td></tr>
              <tr><td>IPD / Room &amp; Admission</td><td class="text-right">${HMSApp.formatCurrency(inv.admissionCharges)}</td></tr>
              <tr><td>Other Hospital Services</td><td class="text-right">${HMSApp.formatCurrency(inv.otherCharges)}</td></tr>
            </tbody>
          </table>
          <div style="max-width:300px;margin-left:auto;" class="fs-sm">
            <div class="d-flex justify-between mb-1"><span>Subtotal:</span><span>${HMSApp.formatCurrency(t.subtotal)}</span></div>
            <div class="d-flex justify-between mb-1"><span>Discount:</span><span>-${HMSApp.formatCurrency(t.discount)}</span></div>
            <div class="d-flex justify-between mb-1"><span>Tax (${inv.taxPercent}%):</span><span>${HMSApp.formatCurrency(t.tax)}</span></div>
            <div class="d-flex justify-between mb-1 fw-700 fs-md" style="border-top:1px solid var(--border-color);padding-top:6px;"><span>Grand Total:</span><span>${HMSApp.formatCurrency(t.grandTotal)}</span></div>
            <div class="d-flex justify-between mb-1 text-success"><span>Amount Paid:</span><span>${HMSApp.formatCurrency(t.paid)}</span></div>
            <div class="d-flex justify-between fw-700 text-danger"><span>Balance Due:</span><span>${HMSApp.formatCurrency(t.balance)}</span></div>
          </div>
        </div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" onclick="HMSApp.closeModal()">Close</button>
        <button type="button" class="btn btn-primary" onclick="window.print()"><i class="fa-solid fa-print"></i> Print Invoice</button>
      `
    });
  }

  HMSApp.registerModule('billing', renderBilling);
})(window);
