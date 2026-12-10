mod admin;
mod auth;
mod db;
mod public;
mod student;

use axum::{routing::get, Router};
use db::AppState;
use std::sync::Arc;
use tower_http::cors::{Any, CorsLayer};

#[tokio::main]
async fn main() {
    dotenvy::dotenv().ok();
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
