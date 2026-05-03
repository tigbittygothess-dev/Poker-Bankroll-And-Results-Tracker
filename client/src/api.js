async function call(method, ...args) {
  return window.pokerdb.call(method, args)
}

export const api = {
  getTournaments: () => call('getTournaments'),
  getTournament: (id) => call('getTournament', id),
  addTournament: (payload) => call('addTournament', payload),
  updateTournament: (id, payload) => call('updateTournament', id, payload),
  deleteTournament: (id) => call('deleteTournament', id),
  getBalance: () => call('getBalance'),
  addDeposit: (payload) => call('addDeposit', payload),
  addWithdrawal: (payload) => call('addWithdrawal', payload),
  getTransactions: () => call('getTransactions'),
  getStats: () => call('getStats'),
  exportDb: () => call('exportDb'),
  importDb: (data) => call('importDb', data),
  getPresets: () => call('getPresets'),
  addPreset: (payload) => call('addPreset', payload),
  deletePreset: (id) => call('deletePreset', id),
  checkLicense: (key) => call('checkLicense', key),
  getLicenseStatus: () => call('getLicenseStatus'),
  addLicense: (key) => call('addLicense', key)
}