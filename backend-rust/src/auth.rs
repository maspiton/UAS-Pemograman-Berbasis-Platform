use crate::db::{get_i64, get_text, http_error, AppState};
use axum::{
    extract::{FromRequestParts, State},
    http::{request::Parts, StatusCode},
    response::IntoResponse,
    routing::{get, post},
    Json, Router,
};
use bcrypt::{hash, verify, DEFAULT_COST};
use jsonwebtoken::{decode, encode, DecodingKey, EncodingKey, Header, Validation};
use libsql::params;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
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
        .route("/api/auth/logout", post(logout))
        .route("/api/auth/me", get(me))
}
