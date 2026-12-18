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
        (
            "005_remove_admin_display_preferences",
            include_str!("../migrations/005_remove_admin_display_preferences.sql"),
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

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn admin_preferences_migration_preserves_data_and_removes_legacy_columns() {
        let database = Builder::new_local(":memory:").build().await.unwrap();
        let connection = database.connect().unwrap();
        connection.execute_batch(include_str!("../migrations/001_initial.sql")).await.unwrap();
        connection.execute("INSERT INTO users(id,name,email,password_hash,role) VALUES(1,'Admin','admin@test.local','x','admin')", ()).await.unwrap();
        connection.execute("INSERT INTO admin_account_preferences(user_id,language,updated_at) VALUES(1,'en','2025-01-02T03:04:05.000Z')", ()).await.unwrap();
        connection.execute_batch(include_str!("../migrations/005_remove_admin_display_preferences.sql")).await.unwrap();
        let mut columns = connection.query("PRAGMA table_info(admin_account_preferences)", ()).await.unwrap();
        let mut names = Vec::new();
        while let Some(row) = columns.next().await.unwrap() { names.push(row.get::<String>(1).unwrap()); }
        assert_eq!(names, vec!["user_id", "language", "updated_at"]);
        let row = connection.query("SELECT user_id,language,updated_at FROM admin_account_preferences", ()).await.unwrap().next().await.unwrap().unwrap();
        assert_eq!(row.get::<i64>(0).unwrap(), 1);
        assert_eq!(row.get::<String>(1).unwrap(), "en");
        assert_eq!(row.get::<String>(2).unwrap(), "2025-01-02T03:04:05.000Z");
        assert!(connection.query("PRAGMA foreign_key_check", ()).await.unwrap().next().await.unwrap().is_none());
    }

    #[tokio::test]
    async fn seed_runs_after_all_migrations() {
        let path = std::env::temp_dir().join(format!("portfolio-seed-test-{}.db", std::process::id()));
        let database = Builder::new_local(&path).build().await.unwrap();
        migrate(&database).await.unwrap();
        let connection = database.connect().unwrap();
        for statement in include_str!("../seeds/seed.sql").split(";\n").map(str::trim).filter(|s| !s.is_empty()) {
            connection.execute(statement, ()).await.unwrap();
        }
        let mut row = connection.query("SELECT language FROM admin_account_preferences WHERE user_id=1", ()).await.unwrap();
        assert_eq!(row.next().await.unwrap().unwrap().get::<String>(0).unwrap(), "id");
        assert!(connection.query("PRAGMA foreign_key_check", ()).await.unwrap().next().await.unwrap().is_none());
    }
}
