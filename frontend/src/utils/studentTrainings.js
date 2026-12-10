export const trainingTypes = ["Pelatihan", "Seminar"];
export function isTrainingUpcoming(value, today = new Date()) {
  const activityDate = String(value || "").slice(0, 10);
  const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  return /^\d{4}-\d{2}-\d{2}$/.test(activityDate) && activityDate > localToday;
}
export const emptyTraining = {
  name: "",
  organizer: "",
  type: "",
  activityDate: "",
  description: "",
  certificate: null,
};
export function trainingPayload(value) {
  return Object.fromEntries(
    Object.keys(emptyTraining).map((key) => [
      key,
      value[key] ?? emptyTraining[key],
    ]),
  );
}
export function validateTraining(value) {
  const errors = {};
  if (value.name.trim().length < 3 || value.name.length > 180)
    errors.name = "Nama kegiatan harus 3–180 karakter.";
  if (value.organizer.trim().length < 2 || value.organizer.length > 180)
    errors.organizer = "Penyelenggara harus 2–180 karakter.";
  if (!trainingTypes.includes(value.type))
    errors.type = "Pilih jenis kegiatan.";
  const date = new Date(`${value.activityDate}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value.activityDate) ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value.activityDate ||
    value.activityDate < "1900-01-01"
  )
    errors.activityDate = "Masukkan tanggal pelaksanaan yang valid.";
  if (value.description.length > 3000)
    errors.description = "Deskripsi maksimal 3000 karakter.";
  return errors;
}
export async function readTrainingCertificate(file) {
  if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type))
    throw new Error("Gunakan sertifikat PDF, JPG, atau PNG.");
  if (!file.size || file.size > 2 * 1024 * 1024)
    throw new Error("Ukuran sertifikat maksimal 2 MB.");
  if (file.name.length > 180 || /[\\/\x00-\x1f]/.test(file.name))
    throw new Error("Nama berkas tidak valid.");
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Sertifikat tidak dapat dibaca."));
    reader.onload = () =>
      resolve({
        name: file.name,
        type: file.type,
        data: String(reader.result).split(",")[1],
      });
    reader.readAsDataURL(file);
  });
}
export function certificateBlob(file) {
  return new Blob(
    [Uint8Array.from(atob(file.data), (char) => char.charCodeAt(0))],
    { type: file.type },
  );
}
export function trainingDate(value, language) {
  return new Intl.DateTimeFormat(language === "en" ? "en-GB" : "id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}
