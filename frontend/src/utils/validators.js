export function validateAuthForm(page, values) {
  const errors = {};
  if (page === "register" && values.name.trim().length < 2)
    errors.name = "Isi nama lengkap minimal 2 karakter.";
  if (page === "register" && !/^\d{5,25}$/.test(values.nim))
    errors.nim = "NIM harus terdiri dari 5–25 digit angka.";
  if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))
    errors.email = "Masukkan alamat email yang valid.";
  if (["register", "reset"].includes(page)) {
    if (
      values.password.length < 8 ||
      !/[A-Za-z]/.test(values.password) ||
      !/\d/.test(values.password)
    )
      errors.password = "Gunakan minimal 8 karakter, dengan huruf dan angka.";
    if (values.confirmPassword !== values.password)
      errors.confirmPassword = "Konfirmasi kata sandi belum sama.";
  }
  return errors;
}
