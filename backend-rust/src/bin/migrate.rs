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
    println!("migrations applied");
    Ok(())
}
