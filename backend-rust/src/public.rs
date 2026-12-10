use crate::db::{get_i64, get_text, http_error, json_text, AppState};
use axum::{
    extract::{Path, State},
    http::StatusCode,
    routing::get,
    Json, Router,
};
use libsql::params;
use serde_json::{json, Value};
async fn portfolio(
    State(s): State<AppState>,
    Path(identifier): Path<String>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| {
        http_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Database tidak tersedia.",
        )
    })?;
    let mut q=c.query("SELECT u.id,u.name,u.nim,u.email,coalesce(p.study_program,''),coalesce(p.faculty,''),coalesce(p.phone,''),coalesce(p.bio,''),coalesce(p.photo,'') FROM users u LEFT JOIN student_profiles p ON p.user_id=u.id WHERE u.role='mahasiswa' AND (p.user_id IS NOT NULL) AND (u.nim=? OR CAST(u.id AS TEXT)=?)",params![identifier.clone(),identifier]).await.map_err(|_|http_error(StatusCode::INTERNAL_SERVER_ERROR,"Database tidak tersedia."))?;
    let r = q
        .next()
        .await
        .map_err(|_| {
            http_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Database tidak tersedia.",
            )
        })?
        .ok_or_else(|| http_error(StatusCode::NOT_FOUND, "Portofolio tidak ditemukan."))?;
    let id = get_i64(&r, 0);
    let profile = json!({"name":get_text(&r,1),"nim":get_text(&r,2),"email":get_text(&r,3),"studyProgram":get_text(&r,4),"faculty":get_text(&r,5),"phone":get_text(&r,6),"bio":get_text(&r,7),"photo":get_text(&r,8)});
    let mut a=c.query("SELECT id,name,category,level,organizer,activity_date,award,certificate FROM student_achievements WHERE user_id=? AND status='Verified' ORDER BY activity_date DESC,id DESC",[id]).await.map_err(|_|http_error(StatusCode::INTERNAL_SERVER_ERROR,"Database tidak tersedia."))?;
    let mut achievements = Vec::new();
    let mut documents = Vec::new();
    while let Some(x) = a.next().await.map_err(|_| {
        http_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Database tidak tersedia.",
        )
    })? {
        let cert = json_text(x.get::<String>(7).ok());
        if !cert.is_null() {
            documents.push(cert.clone())
        }
        achievements.push(json!({"id":get_i64(&x,0),"name":get_text(&x,1),"category":get_text(&x,2),"level":get_text(&x,3),"organizer":get_text(&x,4),"activityDate":get_text(&x,5),"award":get_text(&x,6),"certificate":cert}));
    }
    let mut o=c.query("SELECT id,organization_name,position,start_date,end_date,description,documentation FROM student_organizations WHERE user_id=? ORDER BY start_date DESC,id DESC",[id]).await.map_err(|_|http_error(StatusCode::INTERNAL_SERVER_ERROR,"Database tidak tersedia."))?;
    let mut organizations = Vec::new();
    while let Some(x) = o.next().await.map_err(|_| {
        http_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Database tidak tersedia.",
        )
    })? {
        let doc = json_text(x.get::<String>(6).ok());
        if !doc.is_null() {
            documents.push(doc.clone())
        }
        organizations.push(json!({"id":get_i64(&x,0),"organizationName":get_text(&x,1),"position":get_text(&x,2),"startDate":get_text(&x,3),"endDate":x.get::<String>(4).ok(),"description":get_text(&x,5),"documentation":doc}));
    }
    let mut t=c.query("SELECT id,name,organizer,type,activity_date,description,certificate FROM student_trainings WHERE user_id=? ORDER BY activity_date DESC,id DESC",[id]).await.map_err(|_|http_error(StatusCode::INTERNAL_SERVER_ERROR,"Database tidak tersedia."))?;
    let mut trainings = Vec::new();
    while let Some(x) = t.next().await.map_err(|_| {
        http_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            "Database tidak tersedia.",
        )
    })? {
        let cert = json_text(x.get::<String>(6).ok());
        if !cert.is_null() {
            documents.push(cert.clone())
        }
        trainings.push(json!({"id":get_i64(&x,0),"name":get_text(&x,1),"organizer":get_text(&x,2),"type":get_text(&x,3),"activityDate":get_text(&x,4),"description":get_text(&x,5),"certificate":cert}));
    }
    Ok(Json(
        json!({"profile":profile,"achievements":achievements,"organizations":organizations,"trainings":trainings,"documents":documents}),
    ))
}
pub fn routes() -> Router<AppState> {
    Router::new().route("/api/portfolios/{identifier}", get(portfolio))
}
