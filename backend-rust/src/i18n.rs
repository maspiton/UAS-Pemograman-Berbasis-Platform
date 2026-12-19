//! Lightweight request-language negotiation for API response messages.
//!
//! The API contract keeps Bahasa Indonesia as the default language: when the
//! `Accept-Language` header is missing, unsupported, or malformed the server
//! answers in Indonesian exactly as before. Only the human-readable
//! `message` / `error` strings are localised; enum values, JSON field names,
//! HTTP status codes, and persisted data are never translated here.

use axum::{
    extract::FromRequestParts,
    http::{header::ACCEPT_LANGUAGE, request::Parts, HeaderMap},
};

/// Supported response languages.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Lang {
    Id,
    En,
}

impl Lang {
    /// Resolve a language from a raw `Accept-Language` value.
    ///
    /// Tags are inspected in order; the first supported primary subtag wins so
    /// values such as `en-US` or `en-GB,en;q=0.9` resolve to English while
    /// `id-ID`, `in` (legacy Indonesian code), or anything unsupported fall
    /// back to the Indonesian default.
    pub fn from_accept_language(value: Option<&str>) -> Self {
        let Some(value) = value else {
            return Lang::Id;
        };
        for candidate in value.split(',') {
            let tag = candidate
                .split(';')
                .next()
                .unwrap_or_default()
                .trim()
                .to_ascii_lowercase();
            if tag.is_empty() {
                continue;
            }
            let primary = tag
                .split(['-', '_'])
                .next()
                .unwrap_or_default();
            match primary {
                "en" => return Lang::En,
                "id" | "in" => return Lang::Id,
                _ => continue,
            }
        }
        Lang::Id
    }

    /// Resolve a language from request headers.
    pub fn from_headers(headers: &HeaderMap) -> Self {
        Self::from_accept_language(
            headers
                .get(ACCEPT_LANGUAGE)
                .and_then(|value| value.to_str().ok()),
        )
    }
}

impl Default for Lang {
    fn default() -> Self {
        Lang::Id
    }
}

impl<S: Send + Sync> FromRequestParts<S> for Lang {
    type Rejection = std::convert::Infallible;

    async fn from_request_parts(parts: &mut Parts, _: &S) -> Result<Self, Self::Rejection> {
        Ok(Self::from_headers(&parts.headers))
    }
}

/// Translate a Bahasa Indonesia API message into the active language.
///
/// Indonesian input is returned untouched so the default response contract is
/// byte-for-byte identical to the pre-i18n backend. Unknown literals also fall
/// through unchanged, which keeps newly added messages safe to ship.
pub fn t(lang: Lang, message: &'static str) -> &'static str {
    match lang {
        Lang::Id => message,
        Lang::En => match message {
            // Shared infrastructure messages.
            "Database tidak tersedia." => "The database is unavailable.",
            "Akses ditolak." => "Access denied.",
            "Data tidak ditemukan." => "Data not found.",
            "Preferensi tidak valid." => "The preferences are not valid.",
            "Kata sandi berhasil diperbarui." => "Your password has been updated.",
            "Kata sandi baru tidak valid." => "The new password is not valid.",
            "Kata sandi lama tidak sesuai." => "The current password is incorrect.",
            "Portofolio tidak ditemukan." => "Portfolio not found.",
            "Portofolio tidak tersedia." => "Portfolio unavailable.",

            // Authentication.
            "Email atau kata sandi salah." => "Incorrect email or password.",
            "Token gagal dibuat." => "Unable to create the session token.",
            "Token pemulihan gagal dibuat." => "Unable to create the recovery token.",
            "Email pemulihan gagal dikirim. Periksa konfigurasi SMTP." => {
                "The recovery email could not be sent. Please try again later."
            }
            "Gunakan minimal 8 karakter, dengan huruf dan angka." => {
                "Use at least 8 characters, including letters and numbers."
            }
            "Tautan pemulihan tidak valid atau sudah kedaluwarsa." => {
                "This recovery link is invalid or has expired."
            }
            "Password gagal diproses." => "Unable to process the password.",
            "Password gagal diperbarui." => "Unable to update the password.",
            "Token gagal dihapus." => "Unable to remove the recovery token.",
            "Email atau NIM sudah terdaftar." => "This email or student ID is already registered.",
            "Profil gagal dibuat." => "Unable to create the student profile.",
            "Jika email terdaftar, tautan pemulihan telah dikirim." => {
                "If the email is registered, a recovery link has been sent."
            }
            "Anda berhasil keluar." => "You have been signed out.",

            // Student module.
            "Profil tidak ditemukan." => "Profile not found.",
            "Fakultas dan program studi tidak valid." => {
                "The faculty and study program are not valid."
            }
            "Email atau NIM sudah digunakan." => "This email or student ID is already in use.",
            "Prestasi tidak ditemukan." => "Achievement not found.",
            "Kategori atau tingkat prestasi tidak valid." => {
                "The achievement category or level is not valid."
            }
            "Data prestasi tidak valid." => "The achievement data is not valid.",
            "Prestasi berhasil dihapus." => "The achievement has been deleted.",
            "Pengalaman organisasi tidak ditemukan." => "Organization experience not found.",
            "Data organisasi tidak valid." => "The organization data is not valid.",
            "Pengalaman organisasi berhasil dihapus." => {
                "The organization experience has been deleted."
            }
            "Kegiatan tidak ditemukan." => "Activity not found.",
            "Data kegiatan tidak valid." => "The activity data is not valid.",
            "Kegiatan berhasil dihapus." => "The activity has been deleted.",
            "Notifikasi tidak ditemukan." => "Notification not found.",
            "Notifikasi ditandai telah dibaca." => "All notifications have been marked as read.",
            "Portofolio tidak tersedia untuk disimpan." => {
                "This portfolio is not available to save."
            }
            "Portofolio berhasil disimpan." => "The portfolio has been saved.",
            "Portofolio tidak ditemukan di daftar favorit." => {
                "The portfolio is not in your favorites list."
            }
            "Portofolio dihapus dari favorit." => "The portfolio has been removed from favorites.",

            // Admin module.
            "Alasan penolakan wajib diisi." => "A rejection reason is required.",
            "Pengajuan ini sudah diproses." => "This submission has already been processed.",
            "Status prestasi berhasil diperbarui." => "The achievement status has been updated.",
            "Aktivitas berhasil disembunyikan." => "The activity has been hidden.",
            "Favorit disimpan." => "Favorite saved.",
            "Favorit dihapus." => "Favorite removed.",
            "to harus sama atau setelah from." => "\"to\" must be on or after \"from\".",
            "endDate harus sama atau setelah startDate." => {
                "\"endDate\" must be on or after \"startDate\"."
            }

            _ => message,
        },
    }
}

/// Translate a parameterised validation message that embeds a field name.
pub fn date_format(lang: Lang, name: &str) -> String {
    match lang {
        Lang::Id => format!("{name} harus berformat YYYY-MM-DD."),
        Lang::En => format!("{name} must use the YYYY-MM-DD format."),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_supported_accept_language_values() {
        assert_eq!(Lang::from_accept_language(Some("en")), Lang::En);
        assert_eq!(Lang::from_accept_language(Some("en-US")), Lang::En);
        assert_eq!(Lang::from_accept_language(Some("en-GB,en;q=0.9")), Lang::En);
        assert_eq!(Lang::from_accept_language(Some("id")), Lang::Id);
        assert_eq!(Lang::from_accept_language(Some("id-ID")), Lang::Id);
        assert_eq!(Lang::from_accept_language(Some("in")), Lang::Id);
        assert_eq!(Lang::from_accept_language(Some("fr-FR")), Lang::Id);
        assert_eq!(Lang::from_accept_language(Some("")), Lang::Id);
        assert_eq!(Lang::from_accept_language(Some("   ")), Lang::Id);
        assert_eq!(Lang::from_accept_language(None), Lang::Id);
    }

    #[test]
    fn first_supported_tag_wins_and_headers_are_read() {
        assert_eq!(Lang::from_accept_language(Some("fr, en-US")), Lang::En);
        assert_eq!(Lang::from_accept_language(Some("en-US, id")), Lang::En);
        assert_eq!(Lang::from_accept_language(Some("id-ID, en")), Lang::Id);

        let mut headers = HeaderMap::new();
        assert_eq!(Lang::from_headers(&headers), Lang::Id);
        headers.insert(ACCEPT_LANGUAGE, "en-US".parse().unwrap());
        assert_eq!(Lang::from_headers(&headers), Lang::En);
    }

    #[test]
    fn translates_key_messages_to_english() {
        assert_eq!(
            t(Lang::En, "Database tidak tersedia."),
            "The database is unavailable."
        );
        assert_eq!(
            t(Lang::En, "Email atau kata sandi salah."),
            "Incorrect email or password."
        );
        assert_eq!(
            t(Lang::En, "Status prestasi berhasil diperbarui."),
            "The achievement status has been updated."
        );
        assert_eq!(
            t(Lang::En, "Portofolio tidak tersedia untuk disimpan."),
            "This portfolio is not available to save."
        );
        assert_eq!(
            date_format(Lang::En, "startDate"),
            "startDate must use the YYYY-MM-DD format."
        );
    }

    #[test]
    fn keeps_indonesian_defaults_untouched() {
        for message in [
            "Database tidak tersedia.",
            "Email atau kata sandi salah.",
            "Status prestasi berhasil diperbarui.",
            "Pesan yang belum diterjemahkan.",
        ] {
            assert_eq!(t(Lang::Id, message), message);
            assert_eq!(t(Lang::default(), message), message);
        }
        assert_eq!(
            date_format(Lang::Id, "startDate"),
            "startDate harus berformat YYYY-MM-DD."
        );
    }
}
