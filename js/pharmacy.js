/**
 * MedCore Hospital ERP - Pharmacy Inventory & POS Sales
 */
(function (window) {
  'use strict';

  let state = { search: '', filter: '' };

  function isExpiringSoon(dateStr) {
    if (!dateStr) return false;
    const diff = Math.ceil((new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24));
    return diff <= 45;
  }

  function renderPharmacy(container) {
    const meds = HMSStorage.getAll(HMSStorage.KEYS.MEDICINES);
    const sales = HMSStorage.getAll(HMSStorage.KEYS.PHARMACY_SALES);

    const lowStockCount = meds.filter((m) => Number(m.quantity) <= 20).length;
    const expiringCount = meds.filter((m) => isExpiringSoon(m.expiryDate)).length;

    const filtered = meds.filter((m) => {
      const q = state.search.toLowerCase();
      const mq = !q || m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q) || m.batch.toLowerCase().includes(q);
      const mf = !state.filter ||
        (state.filter === 'low' && Number(m.quantity) <= 20) ||
        (state.filter === 'exp' && isExpiringSoon(m.expiryDate));
      return mq && mf;
    });

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left">
          <h2>Pharmacy &amp; Inventory</h2>
          <p>${meds.length} medicines stocked &bull; ${sales.length} POS sales recorded</p>
        </div>
        <div class="page-header-actions">
          <button class="btn btn-success" id="phmSaleBtn"><i class="fa-solid fa-cash-register"></i> New Medicine Sale</button>
          <button class="btn btn-primary" id="addMedBtn"><i class="fa-solid fa-plus"></i> Add Medicine</button>
        </div>
      </div>

      <div class="kpi-grid" style="grid-template-columns: repeat(3, minmax(0,1fr));">
        <div class="kpi-card">
          <div><div class="kpi-label">Total Stock SKUs</div><div class="kpi-value">${meds.length}</div></div>
          <div class="kpi-icon blue"><i class="fa-solid fa-pills"></i></div>
        </div>
        <div class="kpi-card">
          <div><div class="kpi-label">Low Stock Alerts (&le; 20)</div><div class="kpi-value text-warning">${lowStockCount}</div></div>
          <div class="kpi-icon amber"><i class="fa-solid fa-triangle-exclamation"></i></div>
        </div>
        <div class="kpi-card">
          <div><div class="kpi-label">Expiring Within 45 Days</div><div class="kpi-value text-danger">${expiringCount}</div></div>
          <div class="kpi-icon red"><i class="fa-solid fa-calendar-xmark"></i></div>
        </div>
      </div>

      <div class="card mb-5">
        <div class="table-toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input type="text" id="phmSearch" placeholder="Search medicine, batch, category..." value="${HMSApp.escapeHtml(state.search)}" />
            </div>
            <select id="phmFilter" class="filter-select">
              <option value="">All Medicines</option>
              <option value="low" ${state.filter === 'low' ? 'selected' : ''}>Low Stock Only</option>
              <option value="exp" ${state.filter === 'exp' ? 'selected' : ''}>Expiring Soon</option>
            </select>
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Medicine &amp; Mfg</th>
                <th>Category</th>
                <th>Batch</th>
                <th>Stock</th>
                <th>Buy / Sell</th>
                <th>Expiry Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0
                ? '<tr><td colspan="8"><div class="empty-state"><h4>No medicines found</h4></div></td></tr>'
                : filtered.map((m) => {
                    const low = Number(m.quantity) <= 20;
                    const exp = isExpiringSoon(m.expiryDate);
                    return `
                      <tr>
                        <td class="fw-700 text-primary-color">${m.id}</td>
                        <td><div class="fw-600">${HMSApp.escapeHtml(m.name)}</div><div class="fs-xs text-muted">${HMSApp.escapeHtml(m.manufacturer)} &bull; ${HMSApp.escapeHtml(m.supplier)}</div></td>
                        <td><span class="badge badge-neutral">${HMSApp.escapeHtml(m.category)}</span></td>
                        <td class="fs-xs fw-600">${HMSApp.escapeHtml(m.batch)}</td>
                        <td>
                          <span class="badge ${low ? 'badge-warning' : 'badge-success'}">${m.quantity} units</span>
                        </td>
                        <td class="fs-xs">${HMSApp.formatCurrency(m.purchasePrice)} / <strong>${HMSApp.formatCurrency(m.sellingPrice)}</strong></td>
                        <td><span class="${exp ? 'text-danger fw-700' : ''}">${HMSApp.formatDate(m.expiryDate)}</span></td>
                        <td>
                          <div class="table-actions">
                            <button class="btn-icon" data-edit-med="${m.id}"><i class="fa-regular fa-pen-to-square"></i></button>
                            ${HMSAuth.canDelete() ? `<button class="btn-icon danger" data-del-med="${m.id}"><i class="fa-regular fa-trash-can"></i></button>` : ''}
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title"><i class="fa-solid fa-receipt text-primary-color"></i> Recent Pharmacy Sales</h3>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead><tr><th>Invoice #</th><th>Patient / Customer</th><th>Items Sold</th><th>Date</th><th>Total</th><th>Print</th></tr></thead>
            <tbody>
              ${sales.map((s) => `
                <tr>
                  <td class="fw-700 text-primary-color">${s.invoiceNo}</td>
                  <td class="fw-600">${HMSApp.escapeHtml(s.patientName)}</td>
                  <td class="fs-xs">${s.items.map((i) => `${HMSApp.escapeHtml(i.name)} (x${i.qty})`).join(', ')}</td>
                  <td>${HMSApp.formatDate(s.date)}</td>
                  <td class="fw-700">${HMSApp.formatCurrency(s.total)}</td>
                  <td><button class="btn-icon" data-print-ps="${s.id}"><i class="fa-solid fa-print"></i></button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('addMedBtn').addEventListener('click', () => openMedicineForm(null, container));
    document.getElementById('phmSaleBtn').addEventListener('click', () => openSaleModal(container));
    document.getElementById('phmSearch').addEventListener('input', (e) => { state.search = e.target.value; renderPharmacy(container); });
    document.getElementById('phmFilter').addEventListener('change', (e) => { state.filter = e.target.value; renderPharmacy(container); });

    container.querySelectorAll('[data-edit-med]').forEach((b) => b.addEventListener('click', () => openMedicineForm(b.dataset.editMed, container)));
    container.querySelectorAll('[data-del-med]').forEach((b) => b.addEventListener('click', () => {
      HMSApp.confirmDialog({
        title: 'Delete Medicine',
        message: 'Remove this medicine from inventory?',
        confirmText: 'Delete',
        onConfirm: () => {
          HMSStorage.remove(HMSStorage.KEYS.MEDICINES, b.dataset.delMed);
          HMSNotifications.toast('Medicine removed.', 'success');
          renderPharmacy(container);
        }
      });
    }));
    container.querySelectorAll('[data-print-ps]').forEach((b) => b.addEventListener('click', () => printPharmacyInvoice(b.dataset.printPs)));
  }

  function openMedicineForm(medId, container) {
    const existing = medId ? HMSStorage.getById(HMSStorage.KEYS.MEDICINES, medId) : null;
    const nextId = existing ? existing.id : HMSStorage.generateId(HMSStorage.KEYS.MEDICINES, 'MED', 1);

    HMSApp.openModal({
      title: existing ? `Edit Medicine (${existing.id})` : 'Add New Medicine',
      size: 'lg',
      body: `
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Medicine Name <span class="req">*</span></label>
            <input type="text" id="mfName" class="form-control" value="${HMSApp.escapeHtml(existing?.name || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Category <span class="req">*</span></label>
            <input type="text" id="mfCat" class="form-control" placeholder="Antibiotic, Analgesic..." value="${HMSApp.escapeHtml(existing?.category || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Manufacturer</label>
            <input type="text" id="mfMfg" class="form-control" value="${HMSApp.escapeHtml(existing?.manufacturer || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Batch Number <span class="req">*</span></label>
            <input type="text" id="mfBatch" class="form-control" value="${HMSApp.escapeHtml(existing?.batch || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Quantity in Stock <span class="req">*</span></label>
            <input type="number" id="mfQty" class="form-control" min="0" value="${existing?.quantity ?? 100}" />
          </div>
          <div class="form-group">
            <label class="form-label">Expiry Date <span class="req">*</span></label>
            <input type="date" id="mfExp" class="form-control" value="${existing?.expiryDate || ''}" />
          </div>
          <div class="form-group">
            <label class="form-label">Purchase Price</label>
            <input type="number" id="mfBuy" class="form-control" step="0.01" value="${existing?.purchasePrice ?? 1.00}" />
          </div>
          <div class="form-group">
            <label class="form-label">Selling Price <span class="req">*</span></label>
            <input type="number" id="mfSell" class="form-control" step="0.01" value="${existing?.sellingPrice ?? 2.50}" />
          </div>
          <div class="form-group full-width">
            <label class="form-label">Supplier</label>
            <input type="text" id="mfSup" class="form-control" value="${HMSApp.escapeHtml(existing?.supplier || '')}" />
          </div>
        </div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" onclick="HMSApp.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="saveMedBtn">Save Medicine</button>
      `
    });

    document.getElementById('saveMedBtn').addEventListener('click', () => {
      const name = document.getElementById('mfName').value.trim();
      const batch = document.getElementById('mfBatch').value.trim();
      const expiryDate = document.getElementById('mfExp').value;
      if (!name || !batch || !expiryDate) {
        HMSNotifications.toast('Name, batch, and expiry date are required.', 'error');
        return;
      }
      const payload = {
        id: nextId,
        name,
        category: document.getElementById('mfCat').value.trim() || 'General',
        manufacturer: document.getElementById('mfMfg').value.trim(),
        batch,
        quantity: Number(document.getElementById('mfQty').value) || 0,
        purchasePrice: Number(document.getElementById('mfBuy').value) || 0,
        sellingPrice: Number(document.getElementById('mfSell').value) || 0,
        expiryDate,
        supplier: document.getElementById('mfSup').value.trim()
      };
      if (existing) HMSStorage.update(HMSStorage.KEYS.MEDICINES, existing.id, payload);
      else HMSStorage.insert(HMSStorage.KEYS.MEDICINES, payload);
      HMSNotifications.toast('Medicine inventory saved.', 'success');
      HMSApp.closeModal();
      renderPharmacy(container);
    });
  }

  function openSaleModal(container) {
    const meds = HMSStorage.getAll(HMSStorage.KEYS.MEDICINES).filter((m) => Number(m.quantity) > 0);
    const patients = HMSStorage.getAll(HMSStorage.KEYS.PATIENTS);
    let cart = [];

    HMSApp.openModal({
      title: 'Pharmacy POS — Dispense Medicine',
      size: 'md',
      body: `
        <div class="form-group mb-3">
          <label class="form-label">Patient / Customer Name <span class="req">*</span></label>
          <input type="text" id="psCustomer" class="form-control" list="psPatList" placeholder="Select or type customer name" />
          <datalist id="psPatList">
            ${patients.map((p) => `<option value="${HMSApp.escapeHtml(p.name)}">`).join('')}
          </datalist>
        </div>
        <div class="d-flex gap-2 mb-3">
          <select id="psMedSelect" class="form-control flex-1">
            ${meds.map((m) => `<option value="${m.id}">${HMSApp.escapeHtml(m.name)} (${m.quantity} left - ${HMSApp.formatCurrency(m.sellingPrice)})</option>`).join('')}
          </select>
          <input type="number" id="psQty" class="form-control" value="1" min="1" style="width:85px;" />
          <button type="button" class="btn btn-primary" id="psAddCartBtn">Add</button>
        </div>
        <div id="psCartList" style="border:1px solid var(--border-color);border-radius:10px;padding:12px;min-height:80px;">
          <p class="text-muted fs-sm text-center">No items added yet</p>
        </div>
        <div class="d-flex justify-between align-center mt-3">
          <span class="fw-700 fs-md">Total Amount:</span>
          <span id="psTotalText" class="fw-700 fs-lg text-primary-color">${HMSApp.formatCurrency(0)}</span>
        </div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" onclick="HMSApp.closeModal()">Cancel</button>
        <button type="button" class="btn btn-success" id="psCompleteBtn">Complete Sale &amp; Print</button>
      `
    });

    function refreshCart() {
      const box = document.getElementById('psCartList');
      let total = 0;
      if (cart.length === 0) {
        box.innerHTML = '<p class="text-muted fs-sm text-center">No items added yet</p>';
      } else {
        box.innerHTML = cart.map((item, idx) => {
          total += item.qty * item.price;
          return `
            <div class="d-flex justify-between align-center mb-2">
              <div><strong>${HMSApp.escapeHtml(item.name)}</strong> <span class="fs-xs text-muted">x${item.qty} @ ${HMSApp.formatCurrency(item.price)}</span></div>
              <div class="d-flex align-center gap-2">
                <span class="fw-600">${HMSApp.formatCurrency(item.qty * item.price)}</span>
                <button type="button" class="btn-icon danger" data-rm-cart="${idx}" style="width:24px;height:24px;">&times;</button>
              </div>
            </div>
          `;
        }).join('');
        box.querySelectorAll('[data-rm-cart]').forEach((b) => {
          b.addEventListener('click', () => { cart.splice(Number(b.dataset.rmCart), 1); refreshCart(); });
        });
      }
      document.getElementById('psTotalText').textContent = HMSApp.formatCurrency(total);
    }

    document.getElementById('psAddCartBtn').addEventListener('click', () => {
      const medId = document.getElementById('psMedSelect').value;
      const qty = Number(document.getElementById('psQty').value) || 1;
      const med = HMSStorage.getById(HMSStorage.KEYS.MEDICINES, medId);
      if (!med || qty <= 0 || qty > Number(med.quantity)) {
        HMSNotifications.toast(`Insufficient stock (Available: ${med?.quantity || 0}).`, 'error');
        return;
      }
      const existing = cart.find((c) => c.medicineId === medId);
      if (existing) {
        if (existing.qty + qty > Number(med.quantity)) {
          HMSNotifications.toast('Exceeds available stock.', 'error');
          return;
        }
        existing.qty += qty;
      } else {
        cart.push({ medicineId: med.id, name: med.name, qty, price: Number(med.sellingPrice) });
      }
      refreshCart();
    });

    document.getElementById('psCompleteBtn').addEventListener('click', () => {
      const customer = document.getElementById('psCustomer').value.trim();
      if (!customer || cart.length === 0) {
        HMSNotifications.toast('Enter customer name and add at least one medicine.', 'error');
        return;
      }
      let total = 0;
      cart.forEach((item) => {
        total += item.qty * item.price;
        const med = HMSStorage.getById(HMSStorage.KEYS.MEDICINES, item.medicineId);
        if (med) {
          HMSStorage.update(HMSStorage.KEYS.MEDICINES, med.id, { quantity: Math.max(0, Number(med.quantity) - item.qty) });
        }
      });

      const saleId = HMSStorage.generateId(HMSStorage.KEYS.PHARMACY_SALES, 'PS', 3001);
      const invNo = 'PHM-' + (1000 + HMSStorage.getAll(HMSStorage.KEYS.PHARMACY_SALES).length + 1);
      HMSStorage.insert(HMSStorage.KEYS.PHARMACY_SALES, {
        id: saleId,
        invoiceNo: invNo,
        patientName: customer,
        items: cart,
        total,
        date: HMSStorage.todayStr(0)
      });
      HMSStorage.addLog('Medicine sold', `${invNo} (${HMSApp.formatCurrency(total)}) to ${customer}`, 'Pharmacy');
      HMSNotifications.toast('Sale completed & stock updated!', 'success');
      HMSApp.closeModal();
      renderPharmacy(container);
      printPharmacyInvoice(saleId);
    });
  }

  function printPharmacyInvoice(saleId) {
    const s = HMSStorage.getById(HMSStorage.KEYS.PHARMACY_SALES, saleId);
    const settings = HMSStorage.getSettings();
    if (!s) return;

    HMSApp.openModal({
      title: `Pharmacy Receipt — ${s.invoiceNo}`,
      size: 'md',
      body: `
        <div style="padding:10px;">
          <div class="d-flex justify-between mb-4" style="border-bottom:2px solid var(--border-color);padding-bottom:12px;">
            <div>
              <h3 style="font-weight:800;">${HMSApp.escapeHtml(settings.hospitalName)}</h3>
              <div class="fs-xs text-muted">Pharmacy Department &bull; ${HMSApp.escapeHtml(settings.phone)}</div>
            </div>
            <div class="text-right">
              <div class="fw-700 text-primary-color">${s.invoiceNo}</div>
              <div class="fs-xs text-muted">${HMSApp.formatDate(s.date)}</div>
            </div>
          </div>
          <div class="mb-3 fs-sm"><strong>Customer:</strong> ${HMSApp.escapeHtml(s.patientName)}</div>
          <table class="data-table">
            <thead><tr><th>Medicine</th><th>Qty</th><th>Unit Price</th><th>Subtotal</th></tr></thead>
            <tbody>
              ${s.items.map((i) => `<tr><td>${HMSApp.escapeHtml(i.name)}</td><td>${i.qty}</td><td>${HMSApp.formatCurrency(i.price)}</td><td class="fw-600">${HMSApp.formatCurrency(i.qty * i.price)}</td></tr>`).join('')}
            </tbody>
          </table>
          <div class="text-right mt-4 fs-lg fw-700">Total Paid: ${HMSApp.formatCurrency(s.total)}</div>
        </div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" onclick="HMSApp.closeModal()">Close</button>
        <button type="button" class="btn btn-primary" onclick="window.print()"><i class="fa-solid fa-print"></i> Print Receipt</button>
      `
    });
  }

  HMSApp.registerModule('pharmacy', renderPharmacy);
})(window);
