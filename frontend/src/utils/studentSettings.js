export const emptyPassword = { currentPassword: '', newPassword: '', confirmPassword: '' };

export function validatePasswordChange(values) {
  const errors = {};
  for (const key of Object.keys(emptyPassword)) {
    if (!values[key]) errors[key] = 'required';
    else if (new TextEncoder().encode(values[key]).length > 72) errors[key] = 'passwordLength';
  }
  if (!errors.newPassword && (values.newPassword.length < 8 || !/[A-Za-z]/.test(values.newPassword) || !/\d/.test(values.newPassword))) errors.newPassword = 'passwordRules';
  if (!errors.newPassword && values.newPassword === values.currentPassword) errors.newPassword = 'passwordSame';
  if (!errors.confirmPassword && values.confirmPassword !== values.newPassword) errors.confirmPassword = 'passwordMismatch';
  return errors;
}
