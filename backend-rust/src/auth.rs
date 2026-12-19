use crate::db::{get_i64, get_text, http_error, AppState};
use axum::{
    extract::{FromRequestParts, State},
    http::{request::Parts, StatusCode},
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
fn denied() -> (StatusCode, Json<Value>) {
    http_error(StatusCode::UNAUTHORIZED, "Email atau kata sandi salah.")
}
fn decode_user(parts: &Parts) -> Result<AuthUser, (StatusCode, Json<Value>)> {
    let bearer = parts
        .headers
        .get("authorization")
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.strip_prefix("Bearer "));
    let cookie = parts
        .headers
        .get("cookie")
        .and_then(|v| v.to_str().ok())
        .and_then(|header| {
            header
                .split(';')
                .filter_map(|part| part.trim().split_once('='))
                .find(|(name, _)| *name == "portfolio_session")
                .map(|(_, value)| value)
        });
    let raw = bearer.or(cookie).ok_or_else(denied)?;
    let secret =
        std::env::var("JWT_SECRET").unwrap_or_else(|_| "development-only-change-me".into());
    let claims = decode::<Claims>(
        raw,
        &DecodingKey::from_secret(secret.as_bytes()),
        &Validation::default(),
    )
    .map_err(|_| denied())?
    .claims;
    Ok(AuthUser {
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
            return Err(http_error(StatusCode::FORBIDDEN, "Akses ditolak."));
        }
        Ok(Self(u))
    }
}
impl<S: Send + Sync> FromRequestParts<S> for AdminUser {
    type Rejection = (StatusCode, Json<Value>);
    async fn from_request_parts(p: &mut Parts, s: &S) -> Result<Self, Self::Rejection> {
        let u = AuthUser::from_request_parts(p, s).await?;
        if u.role != "admin" {
            return Err(http_error(StatusCode::FORBIDDEN, "Akses ditolak."));
        }
        Ok(Self(u))
    }
}
fn make_token(s: &AppState, id: i64, role: &str) -> Result<String, (StatusCode, Json<Value>)> {
    encode(
        &Header::default(),
        &Claims {
            sub: id,
            role: role.into(),
            exp: (chrono::Utc::now() + chrono::Duration::days(7)).timestamp() as usize,
        },
        &EncodingKey::from_secret(s.jwt_secret.as_bytes()),
    )
    .map_err(|_| http_error(StatusCode::INTERNAL_SERVER_ERROR, "Token gagal dibuat."))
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

async fn forgot_password(State(s): State<AppState>, Json(b): Json<ForgotPassword>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| http_error(StatusCode::INTERNAL_SERVER_ERROR, "Database tidak tersedia."))?;
    let mut q = c.query("SELECT id,name FROM users WHERE email=lower(?) AND (? IS NULL OR role=?)", params![b.email.clone(), b.role.clone(), b.role.clone()]).await.map_err(|_| http_error(StatusCode::INTERNAL_SERVER_ERROR, "Database tidak tersedia."))?;
    // Always return the same response for unknown accounts to avoid email enumeration.
    if let Some(r) = q.next().await.map_err(|_| http_error(StatusCode::INTERNAL_SERVER_ERROR, "Database tidak tersedia."))? {
        let raw = uuid::Uuid::new_v4().to_string().replace('-', "");
        let expires = (chrono::Utc::now() + chrono::Duration::minutes(30)).to_rfc3339();
        c.execute("INSERT INTO password_resets(user_id,token_hash,expires_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET token_hash=excluded.token_hash,expires_at=excluded.expires_at", params![get_i64(&r, 0), token_hash(&raw), expires]).await.map_err(|_| http_error(StatusCode::INTERNAL_SERVER_ERROR, "Token pemulihan gagal dibuat."))?;
        if let Err(error) = send_reset_email(&b.email, &get_text(&r, 1), &raw).await {
            // Keep SMTP credentials out of the response; expose only a server-side diagnostic.
            eprintln!("[password-reset] SMTP delivery failed: {error}");
            return Err(http_error(StatusCode::SERVICE_UNAVAILABLE, "Email pemulihan gagal dikirim. Periksa konfigurasi SMTP."));
        }
    }
    Ok(Json(json!({"message":"Jika email terdaftar, tautan pemulihan telah dikirim."})))
}

async fn reset_password(State(s): State<AppState>, Json(b): Json<ResetPassword>) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    if b.password.len() < 8 || !b.password.chars().any(|c| c.is_ascii_alphabetic()) || !b.password.chars().any(|c| c.is_ascii_digit()) { return Err(http_error(StatusCode::BAD_REQUEST, "Gunakan minimal 8 karakter, dengan huruf dan angka.")); }
    let c = s.connect().map_err(|_| http_error(StatusCode::INTERNAL_SERVER_ERROR, "Database tidak tersedia."))?;
    let mut q = c.query("SELECT user_id FROM password_resets WHERE token_hash=? AND julianday(expires_at)>julianday('now')", [token_hash(&b.token)]).await.map_err(|_| http_error(StatusCode::INTERNAL_SERVER_ERROR, "Database tidak tersedia."))?;
    let r = q.next().await.map_err(|_| http_error(StatusCode::INTERNAL_SERVER_ERROR, "Database tidak tersedia."))?.ok_or_else(|| http_error(StatusCode::BAD_REQUEST, "Tautan pemulihan tidak valid atau sudah kedaluwarsa."))?;
    let user_id = get_i64(&r, 0);
    let password_hash = hash(b.password, DEFAULT_COST).map_err(|_| http_error(StatusCode::INTERNAL_SERVER_ERROR, "Password gagal diproses."))?;
    c.execute("UPDATE users SET password_hash=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?", params![password_hash, user_id]).await.map_err(|_| http_error(StatusCode::INTERNAL_SERVER_ERROR, "Password gagal diperbarui."))?;
    c.execute("DELETE FROM password_resets WHERE user_id=?", [user_id]).await.map_err(|_| http_error(StatusCode::INTERNAL_SERVER_ERROR, "Token gagal dihapus."))?;
    Ok(Json(json!({"message":"Kata sandi berhasil diperbarui."})))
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
async fn user(c: &libsql::Connection, id: i64) -> Result<Value, (StatusCode, Json<Value>)> {
    let mut q = c
        .query("SELECT id,name,nim,email,role FROM users WHERE id=?", [id])
        .await
        .map_err(|_| {
            http_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Database tidak tersedia.",
            )
        })?;
    let r = q.next().await.map_err(|_| denied())?.ok_or_else(denied)?;
    Ok(
        json!({"id":get_i64(&r,0),"name":get_text(&r,1),"nim":get_text(&r,2),"email":get_text(&r,3),"role":get_text(&r,4)}),
    )
}
async fn register(
    State(s): State<AppState>,
    Json(b): Json<Register>,
) -> Result<impl IntoResponse, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| {
        http_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Database tidak tersedia.",
        )
    })?;
    let h = hash(b.password, DEFAULT_COST).map_err(|_| {
        http_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Password gagal diproses.",
        )
    })?;
    c.execute(
        "INSERT INTO users(name,nim,email,password_hash) VALUES(?,?,lower(?),?)",
        params![b.name.clone(), b.nim, b.email.clone(), h],
    )
    .await
    .map_err(|_| http_error(StatusCode::CONFLICT, "Email atau NIM sudah terdaftar."))?;
    let id = c.last_insert_rowid();
    c.execute("INSERT INTO student_profiles(user_id) VALUES(?)", [id])
        .await
        .map_err(|_| http_error(StatusCode::INTERNAL_SERVER_ERROR, "Profil gagal dibuat."))?;
    write_activity(&c, id, &b.name, "mahasiswa", &b.email, "create", Some(id), "Akun mahasiswa").await;
    let token = make_token(&s, id, "mahasiswa")?;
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
        Json(json!({"token":token,"user":user(&c,id).await?})),
    ))
}
async fn login(
    State(s): State<AppState>,
    Json(b): Json<Login>,
) -> Result<impl IntoResponse, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| {
        http_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Database tidak tersedia.",
        )
    })?;
    let mut q = c
        .query(
            "SELECT id,password_hash,role,name,nim,email FROM users WHERE email=lower(?)",
            [b.email],
        )
        .await
        .map_err(|_| denied())?;
    let r = q.next().await.map_err(|_| denied())?.ok_or_else(denied)?;
    if !verify(b.password, &get_text(&r, 1)).map_err(|_| denied())? {
        return Err(denied());
    }
    let id = get_i64(&r, 0);
    let role = get_text(&r, 2);
    write_activity(&c, id, &get_text(&r, 3), &role, &get_text(&r, 5), "login", None, "Login").await;
    let token = make_token(&s, id, &role)?;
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
        Json(json!({"token":token,"user":user(&c,id).await?})),
    ))
}
async fn me(
    State(s): State<AppState>,
    u: AuthUser,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| {
        http_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Database tidak tersedia.",
        )
    })?;
    Ok(Json(json!({"user":user(&c,u.id).await?})))
}
async fn logout(_: AuthUser) -> impl IntoResponse {
    (
        [(
            axum::http::header::SET_COOKIE,
            "portfolio_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0".to_string(),
        )],
        Json(json!({"message":"Anda berhasil keluar."})),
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
