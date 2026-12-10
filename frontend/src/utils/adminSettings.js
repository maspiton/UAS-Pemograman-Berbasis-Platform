export const defaultAdminPreferences = { language: 'id', notifications: true, compactDisplay: false };

export function adminPreferencesChanged(saved, draft) {
  return !!saved && !!draft && Object.keys(defaultAdminPreferences).some(key => saved[key] !== draft[key]);
}

export function accountInitials(name) {
  return name?.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(part => Array.from(part)[0]).join('').toUpperCase() || 'A';
}
