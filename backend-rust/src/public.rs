use crate::db::{get_i64, get_text, http_error, json_text, AppState};
use crate::i18n::{t, Lang};
use axum::{
    extract::{Path, State},
    http::{HeaderMap, StatusCode},
    routing::get,
    Json, Router,
};
use libsql::params;
use serde_json::{json, Value};
fn db_error(lang: Lang) -> (StatusCode, Json<Value>) {
    http_error(
        StatusCode::INTERNAL_SERVER_ERROR,
        t(lang, "Database tidak tersedia."),
    )
}
fn portfolio_visible(
    visibility: &str,
    viewer: Option<&crate::auth::AuthUser>,
    owner_id: i64,
) -> bool {
    visibility == "public"
        || viewer.is_some_and(|user| user.id == owner_id || user.role == "admin")
}
async fn portfolio(
    State(s): State<AppState>,
    Path(identifier): Path<String>,
    headers: HeaderMap,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let lang = Lang::from_headers(&headers);
    let c = s.connect().map_err(|_| db_error(lang))?;
    let mut q=c.query("SELECT u.id,u.name,u.nim,u.email,coalesce(p.study_program,''),coalesce(p.faculty,''),coalesce(p.phone,''),coalesce(p.bio,''),coalesce(p.photo,'') FROM users u LEFT JOIN student_profiles p ON p.user_id=u.id WHERE u.role='mahasiswa' AND (p.user_id IS NOT NULL) AND (u.nim=? OR CAST(u.id AS TEXT)=?)",params![identifier.clone(),identifier]).await.map_err(|_|db_error(lang))?;
    let r = q
        .next()
        .await
        .map_err(|_| db_error(lang))?
        .ok_or_else(|| http_error(StatusCode::NOT_FOUND, t(lang, "Portofolio tidak ditemukan.")))?;
    let id = get_i64(&r, 0);
    let mut v = c
        .query(
            "SELECT COALESCE((SELECT visibility FROM student_portfolio_settings WHERE user_id=?), 'private')",
            [id],
        )
        .await
        .map_err(|_| db_error(lang))?;
    let visibility = v
        .next()
        .await
        .map_err(|_| db_error(lang))?
        .map(|row| get_text(&row, 0))
        .unwrap_or_else(|| "private".into());
    let viewer = crate::auth::user_from_headers(&headers);
    if !portfolio_visible(&visibility, viewer.as_ref(), id) {
        return Err(http_error(StatusCode::NOT_FOUND, t(lang, "Portofolio tidak ditemukan.")));
    }
    let profile = json!({"name":get_text(&r,1),"nim":get_text(&r,2),"email":get_text(&r,3),"studyProgram":get_text(&r,4),"faculty":get_text(&r,5),"phone":get_text(&r,6),"bio":get_text(&r,7),"photo":get_text(&r,8)});
    let mut a=c.query("SELECT id,name,category,level,organizer,activity_date,award,certificate FROM student_achievements WHERE user_id=? AND status='Verified' ORDER BY activity_date DESC,id DESC",[id]).await.map_err(|_|db_error(lang))?;
    let mut achievements = Vec::new();
    let mut documents = Vec::new();
    while let Some(x) = a.next().await.map_err(|_| db_error(lang))? {
        let cert = json_text(x.get::<String>(7).ok());
        if !cert.is_null() {
            documents.push(cert.clone())
        }
        achievements.push(json!({"id":get_i64(&x,0),"name":get_text(&x,1),"category":get_text(&x,2),"level":get_text(&x,3),"organizer":get_text(&x,4),"activityDate":get_text(&x,5),"award":get_text(&x,6),"certificate":cert}));
    }
    let mut o=c.query("SELECT id,organization_name,position,start_date,end_date,description,documentation FROM student_organizations WHERE user_id=? ORDER BY start_date DESC,id DESC",[id]).await.map_err(|_|db_error(lang))?;
    let mut organizations = Vec::new();
    while let Some(x) = o.next().await.map_err(|_| db_error(lang))? {
        let doc = json_text(x.get::<String>(6).ok());
        if !doc.is_null() {
            documents.push(doc.clone())
        }
        organizations.push(json!({"id":get_i64(&x,0),"organizationName":get_text(&x,1),"position":get_text(&x,2),"startDate":get_text(&x,3),"endDate":x.get::<String>(4).ok(),"description":get_text(&x,5),"documentation":doc}));
    }
    let mut tq=c.query("SELECT id,name,organizer,type,activity_date,description,certificate FROM student_trainings WHERE user_id=? ORDER BY activity_date DESC,id DESC",[id]).await.map_err(|_|db_error(lang))?;
    let mut trainings = Vec::new();
    while let Some(x) = tq.next().await.map_err(|_| db_error(lang))? {
        let cert = json_text(x.get::<String>(6).ok());
        if !cert.is_null() {
            documents.push(cert.clone())
        }
        trainings.push(json!({"id":get_i64(&x,0),"name":get_text(&x,1),"organizer":get_text(&x,2),"type":get_text(&x,3),"activityDate":get_text(&x,4),"description":get_text(&x,5),"certificate":cert}));
    }
    Ok(Json(
        json!({"profile":profile,"visibility":visibility,"achievements":achievements,"organizations":organizations,"trainings":trainings,"documents":documents}),
    ))
}
#[cfg(test)]
mod tests {
    use super::*;
    use crate::auth::Claims;
    use axum::http::header::COOKIE;
    use jsonwebtoken::{encode, EncodingKey, Header};
    use std::sync::Arc;

    const SECRET: &str = "portfolio-test-secret";

    async fn test_state() -> AppState {
        let path = std::env::temp_dir().join(format!(
            "portfolio-visibility-public-{}-{}.db",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let database = libsql::Builder::new_local(&path).build().await.unwrap();
        crate::db::migrate(&database).await.unwrap();
        let connection = database.connect().unwrap();
        connection
            .execute(
                "INSERT INTO users(id,name,nim,email,password_hash,role) VALUES (1,'Public Student','PUB1','pub@test.local','x','mahasiswa'),(2,'Private Student','PRIV1','priv@test.local','x','mahasiswa'),(3,'Other Student','OTHER1','other@test.local','x','mahasiswa'),(4,'Administrator',NULL,'admin@test.local','x','admin')",
                (),
            )
            .await
            .unwrap();
        connection
            .execute(
                "INSERT INTO student_profiles(user_id,study_program) VALUES (1,'Teknik Informatika'),(2,'Sistem Informasi'),(3,'Matematika')",
                (),
            )
            .await
            .unwrap();
        connection
            .execute(
                "INSERT INTO student_portfolio_settings(user_id,visibility) VALUES (1,'public'),(2,'private'),(3,'public')",
                (),
            )
            .await
            .unwrap();
        AppState {
            database: Arc::new(database),
            jwt_secret: SECRET.into(),
        }
    }

    fn headers_for(user_id: i64, role: &str) -> HeaderMap {
        let token = encode(
            &Header::default(),
            &Claims {
                sub: user_id,
                role: role.into(),
                exp: (chrono::Utc::now() + chrono::Duration::hours(1)).timestamp() as usize,
            },
            &EncodingKey::from_secret(SECRET.as_bytes()),
        )
        .unwrap();
        let mut headers = HeaderMap::new();
        headers.insert(COOKIE, format!("portfolio_session={token}").parse().unwrap());
        headers
    }

    #[tokio::test]
    async fn public_portfolio_is_open_while_private_requires_owner() {
        std::env::set_var("JWT_SECRET", SECRET);
        let state = test_state().await;

        let public = portfolio(State(state.clone()), Path("PUB1".into()), HeaderMap::new())
            .await
            .unwrap();
        assert_eq!(public.0["profile"]["nim"], "PUB1");
        assert_eq!(public.0["visibility"], "public");

        let anonymous = portfolio(State(state.clone()), Path("PRIV1".into()), HeaderMap::new())
            .await
            .unwrap_err();
        assert_eq!(anonymous.0, StatusCode::NOT_FOUND);

        let other = portfolio(State(state.clone()), Path("PRIV1".into()), headers_for(3, "mahasiswa"))
            .await
            .unwrap_err();
        assert_eq!(other.0, StatusCode::NOT_FOUND);

        let owner = portfolio(State(state.clone()), Path("PRIV1".into()), headers_for(2, "mahasiswa"))
            .await
            .unwrap();
        assert_eq!(owner.0["profile"]["nim"], "PRIV1");
        assert_eq!(owner.0["visibility"], "private");

        let admin = portfolio(State(state.clone()), Path("PRIV1".into()), headers_for(4, "admin"))
            .await
            .unwrap();
        assert_eq!(admin.0["profile"]["nim"], "PRIV1");
        assert_eq!(admin.0["visibility"], "private");
    }

    #[test]
    fn visibility_policy_allows_public_owner_and_admin_only() {
        let owner = crate::auth::AuthUser {
            id: 7,
            role: "mahasiswa".into(),
        };
        let other = crate::auth::AuthUser {
            id: 9,
            role: "mahasiswa".into(),
        };
        let admin = crate::auth::AuthUser {
            id: 4,
            role: "admin".into(),
        };
        assert!(portfolio_visible("public", None, 7));
        assert!(portfolio_visible("public", Some(&other), 7));
        assert!(portfolio_visible("private", Some(&owner), 7));
        assert!(portfolio_visible("private", Some(&admin), 7));
        assert!(!portfolio_visible("private", None, 7));
        assert!(!portfolio_visible("private", Some(&other), 7));
    }
}
pub fn routes() -> Router<AppState> {
    Router::new().route("/api/portfolios/{identifier}", get(portfolio))
}
