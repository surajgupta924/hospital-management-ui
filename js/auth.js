/**
 * MedCore Hospital ERP - Authentication & Role-Based Access Control
 */
(function (window) {
  'use strict';

  function getCurrentUser() {
    return HMSStorage.get(HMSStorage.KEYS.SESSION, null);
  }

  function isAuthenticated() {
    return !!getCurrentUser();
  }

  function login(email, password, remember = false) {
    const users = HMSStorage.getAll(HMSStorage.KEYS.USERS);
    const user = users.find(
      (u) => u.email.toLowerCase() === String(email).trim().toLowerCase() && u.password === password
    );
    if (!user) {
      return { ok: false, message: 'Invalid email or password.' };
    }
    const sessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      doctorId: user.doctorId || null,
      patientId: user.patientId || null,
      avatar: user.avatar || user.name.slice(0, 2).toUpperCase(),
      loginAt: new Date().toISOString()
    };
    HMSStorage.set(HMSStorage.KEYS.SESSION, sessionUser);
    if (remember) {
      HMSStorage.set(HMSStorage.KEYS.REMEMBER, { email: user.email });
    } else {
      localStorage.removeItem(HMSStorage.KEYS.REMEMBER);
    }
    HMSStorage.addLog('User login', `${user.name} (${user.role}) signed in`, 'Auth');
    return { ok: true, user: sessionUser };
  }

  function logout() {
    const user = getCurrentUser();
    if (user) {
      HMSStorage.addLog('User logout', `${user.name} signed out`, 'Auth');
    }
    localStorage.removeItem(HMSStorage.KEYS.SESSION);
    window.location.href = 'login.html';
  }

  function requireAuth() {
    if (!isAuthenticated()) {
      window.location.href = 'login.html';
      return false;
    }
    return true;
  }

  function can(moduleId, action = 'view') {
    return HMSPermissions.can(getCurrentUser(), moduleId, action);
  }

  function hasModuleAccess(moduleId) {
    return can(moduleId, 'view');
  }

  function canDelete(moduleId = null) {
    const user = getCurrentUser();
    if (!user) return false;
    if (moduleId) return HMSPermissions.can(user, moduleId, 'delete');
    const norm = HMSPermissions.normalizeRole(user.role);
    return norm === 'Hospital Admin' || norm === 'Super Admin';
  }

  function updateSessionProfile(patch) {
    const user = getCurrentUser();
    if (!user) return null;
    const updated = { ...user, ...patch };
    HMSStorage.set(HMSStorage.KEYS.SESSION, updated);
    HMSStorage.update(HMSStorage.KEYS.USERS, user.id, patch);
    return updated;
  }

  window.HMSAuth = {
    getCurrentUser,
    isAuthenticated,
    login,
    logout,
    requireAuth,
    can,
    hasModuleAccess,
    canDelete,
    updateSessionProfile
  };
})(window);
