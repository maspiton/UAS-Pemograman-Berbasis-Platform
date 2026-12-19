export function openDatePicker(event) {
  try { event.currentTarget.showPicker?.(); } catch { /* Browser may reject programmatic picker calls. */ }
}
