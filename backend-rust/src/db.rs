use axum::{http::StatusCode, Json};
use libsql::{Builder, Connection, Database};
use serde_json::Value;
use std::{error::Error, path::Path, sync::Arc};

#[derive(Clone)]
pub struct AppState {
    pub database: Arc<Database>,
    pub jwt_secret: String,
}
impl AppState {
    pub fn connect(&self) -> Result<Connection, libsql::Error> {
        self.database.connect()
    }
}
pub fn get_text(row: &libsql::Row, index: i32) -> String {
    row.get::<String>(index).unwrap_or_default()
}
pub fn get_i64(row: &libsql::Row, index: i32) -> i64 {
    row.get::<i64>(index).unwrap_or_default()
}
#[allow(dead_code)]
pub fn get_opt_text(row: &libsql::Row, index: i32) -> Option<String> {
    row.get::<String>(index).ok()
}
pub fn http_error(status: StatusCode, message: impl Into<String>) -> (StatusCode, Json<Value>) {
    (status, Json(serde_json::json!({"error": message.into()})))
}
pub fn json_text(value: Option<String>) -> Value {
    value
        .and_then(|v| serde_json::from_str(&v).ok())
        .unwrap_or(Value::Null)
}

pub async fn connect(url: &str, auth_token: Option<&str>) -> Result<Database, Box<dyn Error>> {
    let database = if url.starts_with("file:") || !url.contains("://") {
        Builder::new_local(Path::new(url.strip_prefix("file:").unwrap_or(url)))
            .build()
            .await?
    } else {
        Builder::new_remote(
            url.to_owned(),
            auth_token
                .ok_or("TURSO_AUTH_TOKEN is required for a remote database")?
                .to_owned(),
        )
        .build()
        .await?
    };
    database
        .connect()?
        .execute("PRAGMA foreign_keys = ON", ())
        .await?;
    Ok(database)
}
async fn execute_batch(connection: &Connection, sql: &str) -> Result<(), Box<dyn Error>> {
    connection.execute_batch(sql).await?;
    Ok(())
}
pub async fn migrate(database: &Database) -> Result<(), Box<dyn Error>> {
    let c = database.connect()?;
    c.execute("PRAGMA foreign_keys = ON", ()).await?;
    c.execute("CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY, applied_at TEXT NOT NULL)", ()).await?;
    for (version, sql) in [
        ("001_initial", include_str!("../migrations/001_initial.sql")),
        (
            "002_indexes_and_triggers",
            include_str!("../migrations/002_indexes_and_triggers.sql"),
        ),
        (
            "003_update_categories",
            include_str!("../migrations/003_update_categories.sql"),
        ),
        (
            "004_portfolio_visibility",
            include_str!("../migrations/004_portfolio_visibility.sql"),
        ),
    ] {
        let exists: i64 = c
            .query(
                "SELECT COUNT(*) FROM schema_migrations WHERE version=?",
                [version],
            )
            .await?
            .next()
            .await?
            .and_then(|r| r.get(0).ok())
            .unwrap_or(0);
        if exists == 0 {
            execute_batch(&c, sql).await?;
            c.execute(
                "INSERT INTO schema_migrations(version,applied_at) VALUES (?,datetime('now'))",
                [version],
            )
            .await?;
        }
    }
    Ok(())
}
