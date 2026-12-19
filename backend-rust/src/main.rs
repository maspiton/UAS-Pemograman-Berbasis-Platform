mod admin;
mod auth;
mod db;
mod i18n;
mod public;
mod student;

use axum::{routing::get, Router};
use db::AppState;
use std::sync::Arc;
use tower_http::cors::{Any, CorsLayer};

#[tokio::main]
async fn main() {
    // Support running from either the repository root or backend-rust/. The
    // manifest-relative path is stable regardless of the process working dir.
    // Credentials remain runtime configuration and are never hard-coded here.
    let _ = dotenvy::dotenv();
    let _ = dotenvy::from_path(concat!(env!("CARGO_MANIFEST_DIR"), "/.env"));
    eprintln!(
        "[config] SMTP variables present: HOST={}, PORT={}, USER={}, PASS={}",
        std::env::var_os("SMTP_HOST").is_some(),
        std::env::var_os("SMTP_PORT").is_some(),
        std::env::var_os("SMTP_USER").is_some(),
        std::env::var_os("SMTP_PASS").is_some(),
    );
    let url = std::env::var("TURSO_DATABASE_URL").unwrap_or_else(|_| "file:portfolio.db".into());
    let database = db::connect(&url, std::env::var("TURSO_AUTH_TOKEN").ok().as_deref())
        .await
        .expect("database connection failed");
    db::migrate(&database)
        .await
        .expect("database migration failed");
    let state = AppState {
        database: Arc::new(database),
        jwt_secret: std::env::var("JWT_SECRET")
            .expect("JWT_SECRET must be configured; see .env.example"),
    };
    let app = Router::new()
        .route("/api/health", get(|| async { "ok" }))
        .merge(admin::routes())
        .merge(auth::routes())
        .merge(public::routes())
        .merge(student::routes())
        .layer(
            CorsLayer::new()
                .allow_origin(Any)
                .allow_methods(Any)
                .allow_headers(Any),
        )
        .with_state(state);
    let listener = tokio::net::TcpListener::bind("0.0.0.0:3001")
        .await
        .expect("bind failed");
    println!("Listening on http://127.0.0.1:3001");
    axum::serve(listener, app).await.expect("server failed");
}
