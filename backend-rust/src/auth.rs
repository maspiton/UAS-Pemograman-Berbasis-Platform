use crate::db::{get_i64, get_text, http_error, AppState};
use crate::i18n::{t, Lang};
use axum::{
    extract::{FromRequestParts, State},
    http::{request::Parts, HeaderMap, StatusCode},
    response::IntoResponse,
    routing::{get, post},
    Json, Router,
};
use bcrypt::{hash, verify, DEFAULT_COST};
use lettre::{message::header::ContentType, AsyncSmtpTransport, AsyncTransport, Message, Tokio1Executor};
use jsonwebtoken::{decode, encode, DecodingKey, EncodingKey, Header, Validation};
use libsql::params;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
#[derive(Clone, Serialize, Deserialize)]
pub struct Claims {
    pub sub: i64,
    pub role: String,
    pub exp: usize,
}
#[allow(dead_code)]
#[derive(Clone)]
pub struct AuthUser {
    pub id: i64,
    pub role: String,
}
#[allow(dead_code)]
pub struct StudentUser(pub AuthUser);
#[allow(dead_code)]
pub struct AdminUser(pub AuthUser);
fn db_error(lang: Lang) -> (StatusCode, Json<Value>) {
    http_error(
        StatusCode::INTERNAL_SERVER_ERROR,
        t(lang, "Database tidak tersedia."),
    )
}
fn denied(lang: Lang) -> (StatusCode, Json<Value>) {
    http_error(
        StatusCode::UNAUTHORIZED,
        t(lang, "Email atau kata sandi salah."),
    )
}
fn decode_user(parts: &Parts) -> Result<AuthUser, (StatusCode, Json<Value>)> {
    user_from_headers(&parts.headers).ok_or_else(|| denied(Lang::from_headers(&parts.headers)))
}
pub fn user_from_headers(headers: &HeaderMap) -> Option<AuthUser> {
    let bearer = headers
        .get("authorization")
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.strip_prefix("Bearer "));
    let cookie = headers
        .get("cookie")
        .and_then(|v| v.to_str().ok())
        .and_then(|header| {
            header
                .split(';')
                .filter_map(|part| part.trim().split_once('='))
                .find(|(name, _)| *name == "portfolio_session")
                .map(|(_, value)| value)
        });
    let raw = bearer.or(cookie)?;
    let secret =
        std::env::var("JWT_SECRET").unwrap_or_else(|_| "development-only-change-me".into());
    let claims = decode::<Claims>(
        raw,
        &DecodingKey::from_secret(secret.as_bytes()),
        &Validation::default(),
    )
    .ok()?
    .claims;
    Some(AuthUser {
        id: claims.sub,
        role: claims.role,
    })
}
impl<S: Send + Sync> FromRequestParts<S> for AuthUser {
    type Rejection = (StatusCode, Json<Value>);
    async fn from_request_parts(p: &mut Parts, _: &S) -> Result<Self, Self::Rejection> {
        decode_user(p)
    }
}
impl<S: Send + Sync> FromRequestParts<S> for StudentUser {
    type Rejection = (StatusCode, Json<Value>);
    async fn from_request_parts(p: &mut Parts, s: &S) -> Result<Self, Self::Rejection> {
        let u = AuthUser::from_request_parts(p, s).await?;
        if u.role != "mahasiswa" {
            return Err(http_error(
                StatusCode::FORBIDDEN,
                t(Lang::from_headers(&p.headers), "Akses ditolak."),
            ));
        }
        Ok(Self(u))
    }
}
impl<S: Send + Sync> FromRequestParts<S> for AdminUser {
    type Rejection = (StatusCode, Json<Value>);
    async fn from_request_parts(p: &mut Parts, s: &S) -> Result<Self, Self::Rejection> {
        let u = AuthUser::from_request_parts(p, s).await?;
        if u.role != "admin" {
            return Err(http_error(
                StatusCode::FORBIDDEN,
                t(Lang::from_headers(&p.headers), "Akses ditolak."),
            ));
        }
        Ok(Self(u))
    }
}
fn make_token(
    s: &AppState,
    id: i64,
    role: &str,
    lang: Lang,
) -> Result<String, (StatusCode, Json<Value>)> {
    encode(
        &Header::default(),
        &Claims {
            sub: id,
            role: role.into(),
            exp: (chrono::Utc::now() + chrono::Duration::days(7)).timestamp() as usize,
        },
        &EncodingKey::from_secret(s.jwt_secret.as_bytes()),
    )
    .map_err(|_| {
        http_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            t(lang, "Token gagal dibuat."),
        )
    })
}
#[derive(Deserialize)]
struct Register {
    name: String,
    nim: String,
    email: String,
    password: String,
}
#[derive(Deserialize)]
struct Login {
    email: String,
    password: String,
}
#[derive(Deserialize)]
struct ForgotPassword {
    email: String,
    role: Option<String>,
}
#[derive(Deserialize)]
struct ResetPassword {
    token: String,
    password: String,
}

fn token_hash(token: &str) -> String {
    format!("{:x}", Sha256::digest(token.as_bytes()))
}

async fn send_reset_email(email: &str, name: &str, token: &str) -> Result<(), String> {
    let host = std::env::var("SMTP_HOST").map_err(|_| "SMTP belum dikonfigurasi.".to_string())?;
    let port = std::env::var("SMTP_PORT").unwrap_or_else(|_| "587".into()).parse::<u16>().map_err(|_| "SMTP_PORT tidak valid.".to_string())?;
    let username = std::env::var("SMTP_USER").map_err(|_| "SMTP belum dikonfigurasi.".to_string())?;
    let password = std::env::var("SMTP_PASS").map_err(|_| "SMTP belum dikonfigurasi.".to_string())?;
    let from = std::env::var("SMTP_FROM").unwrap_or_else(|_| username.clone());
    let base_url = std::env::var("FRONTEND_URL").unwrap_or_else(|_| "http://localhost:5173".into());
    let link = format!("{}/reset-password?token={}", base_url.trim_end_matches('/'), token);
    let body = format!("Halo {},\n\nKami menerima permintaan untuk mengatur ulang kata sandi akun Anda.\n\nBuka tautan berikut (berlaku 30 menit):\n{}\n\nJika Anda tidak meminta perubahan ini, abaikan email ini.\n\nSalam,\nStudent Portfolio", name, link);
    let message = Message::builder().from(from.parse().map_err(|_| "SMTP_FROM tidak valid.".to_string())?).to(email.parse().map_err(|_| "Email tujuan tidak valid.".to_string())?).subject("Atur ulang kata sandi Student Portfolio").header(ContentType::TEXT_PLAIN).body(body).map_err(|e| e.to_string())?;
    let creds = lettre::transport::smtp::authentication::Credentials::new(username, password);
    let transport = AsyncSmtpTransport::<Tokio1Executor>::starttls_relay(&host).map_err(|e| e.to_string())?.port(port).credentials(creds).build();
    transport.send(message).await.map_err(|e| e.to_string())?;
    Ok(())
}

async fn forgot_password(State(s): State<AppState>, lang: Lang, Json(b): Json<ForgotPassword>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| db_error(lang))?;
    let mut q = c.query("SELECT id,name FROM users WHERE email=lower(?) AND (? IS NULL OR role=?)", params![b.email.clone(), b.role.clone(), b.role.clone()]).await.map_err(|_| db_error(lang))?;
    // Always return the same response for unknown accounts to avoid email enumeration.
    if let Some(r) = q.next().await.map_err(|_| db_error(lang))? {
        let raw = uuid::Uuid::new_v4().to_string().replace('-', "");
        let expires = (chrono::Utc::now() + chrono::Duration::minutes(30)).to_rfc3339();
        c.execute("INSERT INTO password_resets(user_id,token_hash,expires_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET token_hash=excluded.token_hash,expires_at=excluded.expires_at", params![get_i64(&r, 0), token_hash(&raw), expires]).await.map_err(|_| http_error(StatusCode::INTERNAL_SERVER_ERROR, t(lang, "Token pemulihan gagal dibuat.")))?;
        if let Err(error) = send_reset_email(&b.email, &get_text(&r, 1), &raw).await {
            // Keep SMTP credentials out of the response; expose only a server-side diagnostic.
            eprintln!("[password-reset] SMTP delivery failed: {error}");
            let message = t(lang, "Email pemulihan gagal dikirim. Periksa konfigurasi SMTP.");
            return Err(http_error(StatusCode::SERVICE_UNAVAILABLE, message));
        }
    }
    Ok(Json(json!({"message":t(lang,"Jika email terdaftar, tautan pemulihan telah dikirim.")})))
}

async fn reset_password(State(s): State<AppState>, lang: Lang, Json(b): Json<ResetPassword>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    if b.password.len() < 8 || !b.password.chars().any(|c| c.is_ascii_alphabetic()) || !b.password.chars().any(|c| c.is_ascii_digit()) { return Err(http_error(StatusCode::BAD_REQUEST, t(lang, "Gunakan minimal 8 karakter, dengan huruf dan angka."))); }
    let c = s.connect().map_err(|_| db_error(lang))?;
    let mut q = c.query("SELECT user_id FROM password_resets WHERE token_hash=? AND julianday(expires_at)>julianday('now')", [token_hash(&b.token)]).await.map_err(|_| db_error(lang))?;
    let r = q.next().await.map_err(|_| db_error(lang))?.ok_or_else(|| http_error(StatusCode::BAD_REQUEST, t(lang, "Tautan pemulihan tidak valid atau sudah kedaluwarsa.")))?;
    let user_id = get_i64(&r, 0);
    let password_hash = hash(b.password, DEFAULT_COST).map_err(|_| http_error(StatusCode::INTERNAL_SERVER_ERROR, t(lang, "Password gagal diproses.")))?;
    c.execute("UPDATE users SET password_hash=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?", params![password_hash, user_id]).await.map_err(|_| http_error(StatusCode::INTERNAL_SERVER_ERROR, t(lang, "Password gagal diperbarui.")))?;
    c.execute("DELETE FROM password_resets WHERE user_id=?", [user_id]).await.map_err(|_| http_error(StatusCode::INTERNAL_SERVER_ERROR, t(lang, "Token gagal dihapus.")))?;
    Ok(Json(json!({"message":t(lang,"Kata sandi berhasil diperbarui.")})))
}

async fn write_activity(c: &libsql::Connection, user_id: i64, user_name: &str, role: &str, identifier: &str, action: &str, entity_id: Option<i64>, entity_name: &str) {
    let result = c.execute(
        "INSERT INTO activity_logs(user_id,user_name,user_role,user_identifier,action,entity_id,entity_name) VALUES(?,?,?,?,?,?,?)",
        params![user_id, user_name, role, identifier, action, entity_id, entity_name],
    ).await;
    if let Err(error) = result {
        eprintln!("[activity-log] failed to record {action}: {error}");
    }
}
async fn user(c: &libsql::Connection, id: i64, lang: Lang) -> Result<Value, (StatusCode, Json<Value>)> {
    let mut q = c
        .query("SELECT id,name,nim,email,role FROM users WHERE id=?", [id])
        .await
        .map_err(|_| db_error(lang))?;
    let r = q.next().await.map_err(|_| denied(lang))?.ok_or_else(|| denied(lang))?;
    Ok(
        json!({"id":get_i64(&r,0),"name":get_text(&r,1),"nim":get_text(&r,2),"email":get_text(&r,3),"role":get_text(&r,4)}),
    )
}
async fn register(
    State(s): State<AppState>,
    lang: Lang,
    Json(b): Json<Register>,
) -> Result<impl IntoResponse, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| db_error(lang))?;
    let h = hash(b.password, DEFAULT_COST).map_err(|_| {
        http_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            t(lang, "Password gagal diproses."),
        )
    })?;
    c.execute(
        "INSERT INTO users(name,nim,email,password_hash) VALUES(?,?,lower(?),?)",
        params![b.name.clone(), b.nim, b.email.clone(), h],
    )
    .await
    .map_err(|_| {
        http_error(
            StatusCode::CONFLICT,
            t(lang, "Email atau NIM sudah terdaftar."),
        )
    })?;
    let id = c.last_insert_rowid();
    c.execute("INSERT INTO student_profiles(user_id) VALUES(?)", [id])
        .await
        .map_err(|_| {
            http_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                t(lang, "Profil gagal dibuat."),
            )
        })?;
    write_activity(&c, id, &b.name, "mahasiswa", &b.email, "create", Some(id), "Akun mahasiswa").await;
    let token = make_token(&s, id, "mahasiswa", lang)?;
    Ok((
        StatusCode::CREATED,
        [(
            axum::http::header::SET_COOKIE,
            format!(
                "portfolio_session={token}; HttpOnly; SameSite=Lax; Path=/{}",
                if std::env::var("NODE_ENV").as_deref() == Ok("production") {
                    "; Secure"
                } else {
                    ""
                }
            ),
        )],
        Json(json!({"token":token,"user":user(&c,id,lang).await?})),
    ))
}
async fn login(
    State(s): State<AppState>,
    lang: Lang,
    Json(b): Json<Login>,
) -> Result<impl IntoResponse, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| db_error(lang))?;
    let mut q = c
        .query(
            "SELECT id,password_hash,role,name,nim,email FROM users WHERE email=lower(?)",
            [b.email],
        )
        .await
        .map_err(|_| denied(lang))?;
    let r = q.next().await.map_err(|_| denied(lang))?.ok_or_else(|| denied(lang))?;
    if !verify(b.password, &get_text(&r, 1)).map_err(|_| denied(lang))? {
        return Err(denied(lang));
    }
    let id = get_i64(&r, 0);
    let role = get_text(&r, 2);
    write_activity(&c, id, &get_text(&r, 3), &role, &get_text(&r, 5), "login", None, "Login").await;
    let token = make_token(&s, id, &role, lang)?;
    Ok((
        [(
            axum::http::header::SET_COOKIE,
            format!(
                "portfolio_session={token}; HttpOnly; SameSite=Lax; Path=/{}",
                if std::env::var("NODE_ENV").as_deref() == Ok("production") {
                    "; Secure"
                } else {
                    ""
                }
            ),
        )],
        Json(json!({"token":token,"user":user(&c,id,lang).await?})),
    ))
}
async fn me(
    State(s): State<AppState>,
    u: AuthUser,
    lang: Lang,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| db_error(lang))?;
    Ok(Json(json!({"user":user(&c,u.id,lang).await?})))
}
async fn logout(_: AuthUser, lang: Lang) -> impl IntoResponse {
    (
        [(
            axum::http::header::SET_COOKIE,
            "portfolio_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0".to_string(),
        )],
        Json(json!({"message":t(lang,"Anda berhasil keluar.")})),
    )
}
pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/api/auth/register", post(register))
        .route("/api/auth/login", post(login))
        .route("/api/auth/forgot-password", post(forgot_password))
        .route("/api/auth/reset-password", post(reset_password))
        .route("/api/auth/logout", post(logout))
        .route("/api/auth/me", get(me))
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::{
        body::{to_bytes, Body},
        http::{header::ACCEPT_LANGUAGE, Request},
    };
    use std::sync::Arc;
    use tower::ServiceExt;

    const SECRET: &str = "portfolio-test-secret";

    async fn test_state() -> AppState {
        let database = libsql::Builder::new_local(":memory:").build().await.unwrap();
        crate::db::migrate(&database).await.unwrap();
        AppState {
            database: Arc::new(database),
            jwt_secret: SECRET.into(),
        }
    }

    /// Drive a real router request so the `Lang` extractor and the JSON error
    /// contract are exercised end to end.
    async fn call(
        state: AppState,
        method: &str,
        path: &str,
        language: Option<&str>,
        body: Option<Value>,
        session: Option<&str>,
    ) -> (StatusCode, Value) {
        let mut builder = Request::builder().method(method).uri(path);
        if let Some(language) = language {
            builder = builder.header(ACCEPT_LANGUAGE, language);
        }
        if let Some(token) = session {
            builder = builder.header("cookie", format!("portfolio_session={token}"));
        }
        let request = match body {
            Some(body) => builder
                .header("content-type", "application/json")
                .body(Body::from(body.to_string()))
                .unwrap(),
            None => builder.body(Body::empty()).unwrap(),
        };
        let response = routes()
            .with_state(state)
            .oneshot(request)
            .await
            .unwrap();
        let status = response.status();
        let bytes = to_bytes(response.into_body(), usize::MAX).await.unwrap();
        let value = serde_json::from_slice(&bytes).unwrap_or(Value::Null);
        (status, value)
    }

    #[tokio::test]
    async fn login_error_message_localises_with_accept_language() {
        std::env::set_var("JWT_SECRET", SECRET);
        let state = test_state().await;
        let credentials = json!({"email": "missing@test.local", "password": "whatever1"});

        let (status, english) = call(
            state.clone(),
            "POST",
            "/api/auth/login",
            Some("en-US"),
            Some(credentials.clone()),
            None,
        )
        .await;
        assert_eq!(status, StatusCode::UNAUTHORIZED);
        assert_eq!(english["error"], "Incorrect email or password.");

        let (status, indonesian) = call(
            state.clone(),
            "POST",
            "/api/auth/login",
            Some("id"),
            Some(credentials.clone()),
            None,
        )
        .await;
        assert_eq!(status, StatusCode::UNAUTHORIZED);
        assert_eq!(indonesian["error"], "Email atau kata sandi salah.");

        let (status, defaulted) = call(state, "POST", "/api/auth/login", None, Some(credentials), None).await;
        assert_eq!(status, StatusCode::UNAUTHORIZED);
        assert_eq!(defaulted["error"], "Email atau kata sandi salah.");
    }

    #[tokio::test]
    async fn logout_success_message_localises_with_accept_language() {
        std::env::set_var("JWT_SECRET", SECRET);
        let state = test_state().await;
        let token = encode(
            &Header::default(),
            &Claims {
                sub: 1,
                role: "mahasiswa".into(),
                exp: (chrono::Utc::now() + chrono::Duration::hours(1)).timestamp() as usize,
            },
            &EncodingKey::from_secret(SECRET.as_bytes()),
        )
        .unwrap();

        let (status, english) = call(
            state.clone(),
            "POST",
            "/api/auth/logout",
            Some("en"),
            None,
            Some(&token),
        )
        .await;
        assert_eq!(status, StatusCode::OK);
        assert_eq!(english["message"], "You have been signed out.");

        let (status, indonesian) = call(
            state,
            "POST",
            "/api/auth/logout",
            None,
            None,
            Some(&token),
        )
        .await;
        assert_eq!(status, StatusCode::OK);
        assert_eq!(indonesian["message"], "Anda berhasil keluar.");
    }

    #[tokio::test]
    async fn unauthorized_student_route_localises_access_error() {
        std::env::set_var("JWT_SECRET", SECRET);
        let state = test_state().await;
        let token = encode(
            &Header::default(),
            &Claims {
                sub: 2,
                role: "admin".into(),
                exp: (chrono::Utc::now() + chrono::Duration::hours(1)).timestamp() as usize,
            },
            &EncodingKey::from_secret(SECRET.as_bytes()),
        )
        .unwrap();

        let request = Request::builder()
            .method("GET")
            .uri("/api/student/profile")
            .header(ACCEPT_LANGUAGE, "en")
            .header("cookie", format!("portfolio_session={token}"))
            .body(Body::empty())
            .unwrap();
        let response = crate::student::routes()
            .with_state(state)
            .oneshot(request)
            .await
            .unwrap();
        assert_eq!(response.status(), StatusCode::FORBIDDEN);
        let bytes = to_bytes(response.into_body(), usize::MAX).await.unwrap();
        let value: Value = serde_json::from_slice(&bytes).unwrap();
        assert_eq!(value["error"], "Access denied.");
    }
}
