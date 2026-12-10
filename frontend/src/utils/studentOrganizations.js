export const emptyOrganization = {
  organizationName: "",
  position: "",
  startDate: "",
  endDate: "",
  description: "",
  documentation: null,
};

export function organizationPayload(value) {
  return Object.fromEntries(
    Object.keys(emptyOrganization).map((key) => [
      key,
      value[key] ?? emptyOrganization[key],
    ]),
  );
}

export function validateOrganization(value) {
  const errors = {};
  if (value.organizationName.trim().length < 3)
    errors.organizationName = "Nama organisasi minimal 3 karakter.";
  if (value.position.trim().length < 2)
    errors.position = "Jabatan atau posisi minimal 2 karakter.";
  if (
    !validDate(value.startDate) ||
    value.startDate > new Date().toISOString().slice(0, 10)
  )
    errors.startDate = "Tanggal mulai harus valid dan tidak melebihi hari ini.";
  if (
    value.endDate &&
    (!validDate(value.endDate) || value.endDate < value.startDate)
  )
    errors.endDate =
      "Tanggal selesai harus valid dan tidak sebelum tanggal mulai.";
  if (value.description.length > 3000)
    errors.description = "Deskripsi maksimal 3000 karakter.";
  return errors;
}

function validDate(value) {
  const date = new Date(`${value}T00:00:00Z`);
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value &&
    value >= "1900-01-01"
  );
}

export function isOrganizationActive(value) {
  if (value.endDate || value.isActive === false) return false;
  return true;
}

export function organizationPeriod(value, language) {
  const formatter = new Intl.DateTimeFormat(
    language === "en" ? "en-GB" : "id-ID",
    { month: "short", year: "numeric", timeZone: "UTC" },
  );
  return `${formatter.format(new Date(`${value.startDate}T00:00:00Z`))} — ${value.endDate ? formatter.format(new Date(`${value.endDate}T00:00:00Z`)) : language === "en" ? "Present" : "Sekarang"}`;
}
