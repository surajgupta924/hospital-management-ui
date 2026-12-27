/**
 * MedCore Hospital ERP - Centralized Role-Based & Record-Level Permissions
 */
(function (window) {
  'use strict';

  const ACTIONS = ['view', 'create', 'edit', 'delete', 'approve', 'reject', 'export', 'manage'];

  // Normalized role keys
  const ROLE_ALIASES = {
    'Admin': 'Hospital Admin',
    'Hospital Admin': 'Hospital Admin',
    'Super Admin': 'Super Admin',
    'Hospital Manager': 'Hospital Manager',
    'Doctor': 'Doctor',
    'Nurse': 'Nurse',
    'Receptionist': 'Receptionist',
    'Pharmacist': 'Pharmacist',
    'Lab Technician': 'Lab Technician',
    'Accountant': 'Accountant',
    'HR Manager': 'HR Manager',
    'Staff': 'Staff',
    'Patient': 'Patient'
  };

  function allActions() {
    return { view: true, create: true, edit: true, delete: true, approve: true, reject: true, export: true, manage: true };
  }

  function viewOnly() {
    return { view: true, create: false, edit: false, delete: false, approve: false, reject: false, export: false, manage: false };
  }

  function crudNoDelete() {
    return { view: true, create: true, edit: true, delete: false, approve: false, reject: false, export: false, manage: false };
  }

  // Centralized Module Permission Matrix
  const MATRIX = {
    'Super Admin': {
      dashboard: allActions(),
      patients: allActions(),
      doctors: allActions(),
      appointments: allActions(),
      opd: allActions(),
      admissions: allActions(),
      departments: allActions(),
      pharmacy: allActions(),
      laboratory: allActions(),
      billing: allActions(),
      staff: allActions(),
      emergency: allActions(),
      reports: allActions(),
      settings: allActions()
    },
    'Hospital Admin': {
      dashboard: allActions(),
      patients: allActions(),
      doctors: allActions(),
      appointments: allActions(),
      opd: allActions(),
      admissions: allActions(),
      departments: allActions(),
      pharmacy: allActions(),
      laboratory: allActions(),
      billing: allActions(),
      staff: allActions(),
      emergency: allActions(),
      reports: allActions(),
      settings: allActions()
    },
    'Hospital Manager': {
      dashboard: { ...viewOnly(), export: true },
      patients: viewOnly(),
      doctors: crudNoDelete(),
      appointments: { ...viewOnly(), approve: true },
      opd: viewOnly(),
      admissions: { ...viewOnly(), approve: true },
      departments: crudNoDelete(),
      pharmacy: viewOnly(),
      laboratory: viewOnly(),
      billing: viewOnly(),
      staff: crudNoDelete(),
      emergency: viewOnly(),
      reports: { ...viewOnly(), export: true }
    },
    'Doctor': {
      dashboard: viewOnly(),
      patients: { view: true, create: false, edit: true, delete: false, approve: true, reject: false, export: false, manage: false },
      appointments: { view: true, create: true, edit: true, delete: false, approve: true, reject: true, export: false, manage: false },
      opd: { view: true, create: false, edit: true, delete: false, approve: true, reject: false, export: false, manage: false },
      laboratory: { view: true, create: true, edit: false, delete: false, approve: true, reject: false, export: false, manage: false },
      emergency: { view: true, create: false, edit: true, delete: false, approve: true, reject: false, export: false, manage: false }
    },
    'Nurse': {
      dashboard: viewOnly(),
      patients: { view: true, create: false, edit: true, delete: false, approve: false, reject: false, export: false, manage: false },
      opd: { view: true, create: false, edit: true, delete: false, approve: false, reject: false, export: false, manage: false },
      admissions: { view: true, create: false, edit: true, delete: false, approve: false, reject: false, export: false, manage: false },
      emergency: { view: true, create: false, edit: true, delete: false, approve: false, reject: false, export: false, manage: false }
    },
    'Receptionist': {
      dashboard: viewOnly(),
      patients: crudNoDelete(),
      doctors: viewOnly(),
      appointments: { view: true, create: true, edit: true, delete: false, approve: true, reject: true, export: false, manage: false },
      opd: crudNoDelete(),
      admissions: crudNoDelete(),
      billing: { view: true, create: true, edit: false, delete: false, approve: true, reject: false, export: false, manage: false },
      emergency: crudNoDelete(),
      reports: viewOnly()
    },
    'Pharmacist': {
      dashboard: viewOnly(),
      pharmacy: { view: true, create: true, edit: true, delete: false, approve: true, reject: false, export: true, manage: true },
      patients: viewOnly(),
      reports: { view: true, create: false, edit: false, delete: false, approve: false, reject: false, export: true, manage: false }
    },
    'Lab Technician': {
      dashboard: viewOnly(),
      laboratory: { view: true, create: false, edit: true, delete: false, approve: true, reject: false, export: true, manage: true },
      patients: viewOnly(),
      reports: { view: true, create: false, edit: false, delete: false, approve: false, reject: false, export: true, manage: false }
    },
    'Accountant': {
      dashboard: viewOnly(),
      billing: { view: true, create: true, edit: true, delete: false, approve: true, reject: true, export: true, manage: true },
      patients: viewOnly(),
      reports: { view: true, create: false, edit: false, delete: false, approve: false, reject: false, export: true, manage: false }
    },
    'HR Manager': {
      dashboard: viewOnly(),
      staff: allActions(),
      departments: viewOnly(),
      reports: { view: true, create: false, edit: false, delete: false, approve: false, reject: false, export: true, manage: false }
    },
    'Staff': {
      dashboard: viewOnly()
    },
    'Patient': {
      dashboard: viewOnly(),
      appointments: { view: true, create: true, edit: false, delete: false, approve: false, reject: false, export: false, manage: false },
      laboratory: viewOnly(),
      billing: viewOnly()
    }
  };

  function normalizeRole(role) {
    return ROLE_ALIASES[role] || role;
  }

  function getRoleMatrix(role) {
    return MATRIX[normalizeRole(role)] || {};
  }

  function can(user, moduleId, action = 'view') {
    if (!user) return false;
    const roleMap = getRoleMatrix(user.role);
    const modPerms = roleMap[moduleId];
    if (!modPerms) return false;
    return !!modPerms[action];
  }

  function getAllowedModules(user) {
    if (!user) return [];
    const roleMap = getRoleMatrix(user.role);
    return Object.keys(roleMap).filter((m) => roleMap[m] && roleMap[m].view);
  }

  // Record-level: Which patients can this user access?
  function getAccessiblePatientIds(user) {
    if (!user) return [];
    const role = normalizeRole(user.role);
    const allPatients = HMSStorage.getAll(HMSStorage.KEYS.PATIENTS);

    if (['Super Admin', 'Hospital Admin', 'Hospital Manager', 'Receptionist', 'Accountant'].includes(role)) {
      return allPatients.map((p) => p.id);
    }
    if (role === 'Doctor' && user.doctorId) {
      const ids = new Set();
      HMSStorage.getAll(HMSStorage.KEYS.APPOINTMENTS)
        .filter((a) => a.doctorId === user.doctorId)
        .forEach((a) => ids.add(a.patientId));
      HMSStorage.getAll(HMSStorage.KEYS.ADMISSIONS)
        .filter((a) => a.doctorId === user.doctorId)
        .forEach((a) => ids.add(a.patientId));
      HMSStorage.getAll(HMSStorage.KEYS.PRESCRIPTIONS)
        .filter((r) => r.doctorId === user.doctorId)
        .forEach((r) => ids.add(r.patientId));
      return Array.from(ids);
    }
    if (role === 'Patient' && user.patientId) {
      return [user.patientId];
    }
    // Pharmacist, Lab Technician, Nurse: only patients with relevant orders/prescriptions
    if (role === 'Pharmacist') {
      const ids = new Set(HMSStorage.getAll(HMSStorage.KEYS.PRESCRIPTIONS).map((r) => r.patientId));
      return Array.from(ids);
    }
    if (role === 'Lab Technician') {
      const ids = new Set(HMSStorage.getAll(HMSStorage.KEYS.LAB_TESTS).map((l) => l.patientId));
      return Array.from(ids);
    }
    return allPatients.map((p) => p.id);
  }

  function canAccessPatientRecord(user, patientId) {
    if (!user || !patientId) return false;
    return getAccessiblePatientIds(user).includes(patientId);
  }

  // Clinical privacy flags
  function canViewClinicalHistory(user) {
    const role = normalizeRole(user?.role);
    return ['Super Admin', 'Hospital Admin', 'Doctor', 'Nurse'].includes(role);
  }

  function canEditClinicalNotes(user) {
    const role = normalizeRole(user?.role);
    return ['Super Admin', 'Hospital Admin', 'Doctor'].includes(role);
  }

  function canViewPrescriptions(user) {
    const role = normalizeRole(user?.role);
    return ['Super Admin', 'Hospital Admin', 'Doctor', 'Nurse', 'Pharmacist', 'Patient'].includes(role);
  }

  function canCreatePrescriptions(user) {
    const role = normalizeRole(user?.role);
    return ['Super Admin', 'Hospital Admin', 'Doctor'].includes(role);
  }

  function canViewFinancials(user) {
    const role = normalizeRole(user?.role);
    return ['Super Admin', 'Hospital Admin', 'Hospital Manager', 'Accountant', 'Receptionist'].includes(role);
  }

  function getAllowedReportTypes(user) {
    const role = normalizeRole(user?.role);
    if (['Super Admin', 'Hospital Admin'].includes(role)) {
      return ['revenue', 'patients', 'doctors', 'appointments', 'pharmacy', 'lab', 'admissions', 'pending'];
    }
    if (role === 'Hospital Manager') {
      return ['patients', 'doctors', 'appointments', 'admissions'];
    }
    if (role === 'Receptionist') {
      return ['patients', 'appointments'];
    }
    if (role === 'Pharmacist') {
      return ['pharmacy'];
    }
    if (role === 'Lab Technician') {
      return ['lab'];
    }
    if (role === 'Accountant') {
      return ['revenue', 'pending'];
    }
    return [];
  }

  window.HMSPermissions = {
    ACTIONS,
    MATRIX,
    normalizeRole,
    can,
    getAllowedModules,
    getAccessiblePatientIds,
    canAccessPatientRecord,
    canViewClinicalHistory,
    canEditClinicalNotes,
    canViewPrescriptions,
    canCreatePrescriptions,
    canViewFinancials,
    getAllowedReportTypes
  };
})(window);
