/** Tailwind class presets shared by the admin panel and the public pages. */

export const adminFieldBase =
  'w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none';

export const adminInput = adminFieldBase;
export const adminTextarea = `${adminFieldBase} resize-none`;
export const adminMonoTextarea = `${adminFieldBase} font-mono text-sm`;
export const adminLabel = 'block text-sm font-semibold text-gray-700 mb-1';

export const adminPrimaryButton =
  'flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm';
export const adminSubmitButton =
  'px-8 py-2.5 bg-gray-900 text-white font-medium rounded-lg hover:bg-gray-800 transition-colors shadow-sm';
export const adminCancelButton =
  'px-6 py-2.5 text-gray-600 font-medium hover:bg-gray-100 rounded-lg transition-colors';
export const adminIconButton = 'p-2 rounded-lg transition-colors';
export const adminEditButton = `${adminIconButton} text-blue-500 hover:bg-blue-50`;
export const adminDeleteButton = `${adminIconButton} text-red-500 hover:bg-red-50`;

export const adminSettingsField =
  'w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none';
export const adminSettingsTextarea = `${adminSettingsField} resize-none`;
export const adminSettingsDangerField = adminSettingsField.replace('focus:ring-blue-500', 'focus:ring-red-500');
export const adminSectionTitle = 'text-lg font-bold text-gray-900 border-b border-gray-100 pb-2 mb-4';

export const adminCard = 'bg-white p-8 rounded-2xl shadow-sm border border-gray-100';
export const adminTableCard = 'bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden';
export const adminTableHeaderCell = 'px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider';

export const publicFieldBase =
  'w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none transition-all';

export const publicInput = publicFieldBase;
export const publicTextarea = `${publicFieldBase} resize-none`;
export const publicGradientButton =
  'bg-gradient-to-r from-cyan-600 to-blue-700 dark:from-cyan-500 dark:to-blue-600 text-white hover:from-cyan-500 hover:to-blue-600 dark:hover:from-cyan-400 dark:hover:to-blue-500 transition-all';
