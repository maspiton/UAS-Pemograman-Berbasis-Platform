use bcrypt::{hash, DEFAULT_COST};
use portfolio_backend_rust::db;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    dotenvy::dotenv().ok();
    let url = std::env::var("TURSO_DATABASE_URL").unwrap_or_else(|_| "file:portfolio.db".into());
    let token = std::env::var("TURSO_AUTH_TOKEN")
        .ok()
        .filter(|v| !v.is_empty());
    let database = db::connect(&url, token.as_deref()).await?;
    db::migrate(&database).await?;
    let connection = database.connect()?;
    for statement in include_str!("../../seeds/seed.sql")
        .split(";\n")
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        connection.execute(statement, ()).await?;
    }

    let admin_email = std::env::var("SEED_ADMIN_EMAIL")
        .unwrap_or_else(|_| "admin@example.com".into())
        .trim()
        .to_lowercase();
    let admin_password = std::env::var("SEED_ADMIN_PASSWORD")
        .expect("SEED_ADMIN_PASSWORD must be configured; see .env.example");
    let password_hash = hash(&admin_password, DEFAULT_COST)?;
    connection.execute(
        "INSERT INTO users(name,nim,email,password_hash,role) VALUES(?,NULL,?,?,?) ON CONFLICT(email) DO UPDATE SET password_hash=excluded.password_hash, role=excluded.role",
        ("Administrator", admin_email.clone(), password_hash, "admin"),
    ).await?;
    println!("admin upserted: email={admin_email}, role=admin");
    println!("seed applied");
    Ok(())
}
