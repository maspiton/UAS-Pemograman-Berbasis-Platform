use crate::{
    auth::AdminUser,
    db::{get_i64, get_text, http_error, json_text, AppState},
    i18n::{date_format, t, Lang},
};
use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    routing::{delete, get, put},
    Json, Router,
};
use bcrypt::{hash, verify, DEFAULT_COST};
use libsql::{params, Value as DbValue};
#[cfg(test)]
use libsql::Builder;
use serde_json::{json, Value};
use std::collections::HashMap;
use chrono::{Duration, NaiveDate};
type ApiResult = Result<Json<Value>, (StatusCode, Json<Value>)>;
fn db_error(lang: Lang) -> (StatusCode, Json<Value>) {
    http_error(
        StatusCode::INTERNAL_SERVER_ERROR,
        t(lang, "Database tidak tersedia."),
    )
}
fn db_error_detail(error: impl std::fmt::Display) -> (StatusCode, Json<Value>) {
    http_error(
        StatusCode::INTERNAL_SERVER_ERROR,
        format!("Database error: {error}"),
    )
}
fn active_filter(value: Option<&String>) -> Option<&str> {
    value.map(String::as_str).map(str::trim).filter(|v| {
        !v.is_empty()
            && !v.eq_ignore_ascii_case("all")
            && !v.starts_with("Semua")
            && !v.starts_with("All")
    })
}
fn bad(lang: Lang, s: &'static str) -> (StatusCode, Json<Value>) {
    http_error(StatusCode::BAD_REQUEST, t(lang, s))
}
fn normalized_activity_date(value: Option<&String>) -> Option<String> {
    let value = value
        .map(String::as_str)
        .map(str::trim)
        .filter(|v| !v.is_empty())?;
    if let Some((day, rest)) = value.split_once('/') {
        let (month, year) = rest.split_once('/')?;
        if day.len() == 2 && month.len() == 2 && year.len() == 4 {
            return Some(format!("{year}-{month}-{day}"));
        }
    }
    Some(value.to_string())
}
fn verification_date_bounds(lang: Lang, f: &HashMap<String, String>) -> Result<(Option<String>, Option<String>), (StatusCode, Json<Value>)> {
    let parse = |name: &str| -> Result<Option<NaiveDate>, (StatusCode, Json<Value>)> {
        f.get(name).filter(|v| !v.trim().is_empty()).map(|v| NaiveDate::parse_from_str(v, "%Y-%m-%d").map_err(|_| http_error(StatusCode::BAD_REQUEST, date_format(lang, name)))).transpose()
    };
    let from = parse("from")?;
    let to = parse("to")?;
    if let (Some(from), Some(to)) = (from, to) { if from > to { return Err(bad(lang, "to harus sama atau setelah from.")); } }
    Ok((from.map(|d| (d - Duration::days(1)).format("%Y-%m-%d 17:00:00").to_string()), to.map(|d| (d + Duration::days(1)).format("%Y-%m-%d 17:00:00").to_string())))
}
fn activity_date_filter(f: &HashMap<String, String>, names: &[&str]) -> Option<String> {
    names
        .iter()
        .find_map(|name| f.get(*name).and_then(|v| normalized_activity_date(Some(v))))
}

fn activity_time_filter(
    lang: Lang,
    f: &HashMap<String, String>,
) -> Result<(String, Vec<DbValue>, Option<String>, Option<String>), (StatusCode, Json<Value>)> {
    let start = activity_date_filter(f, &["startDate", "dateFrom", "from", "start"]);
    let end = activity_date_filter(f, &["endDate", "dateTo", "to", "end"]);
    let parse = |value: Option<String>, name: &str| -> Result<Option<NaiveDate>, (StatusCode, Json<Value>)> {
        value.map(|date| NaiveDate::parse_from_str(&date, "%Y-%m-%d").map_err(|_| http_error(StatusCode::BAD_REQUEST, date_format(lang, name)))).transpose()
    };
    let start = parse(start, "startDate")?;
    let end = parse(end, "endDate")?;
    if let (Some(start), Some(end)) = (start, end) {
        if start > end {
            return Err(bad(lang, "endDate harus sama atau setelah startDate."));
        }
    }
    let mut clauses = Vec::new();
    let mut values = Vec::new();
    if let Some(date) = start {
        // Input dates are WIB midnight; convert to the equivalent UTC instant.
        let utc_start = (date - Duration::days(1)).format("%Y-%m-%d 17:00:00").to_string();
        clauses.push("datetime(replace(substr(al.occurred_at,1,19),'T',' ')) >= datetime(?)".to_string());
        values.push(DbValue::Text(utc_start));
    }
    if let Some(date) = end {
        // Exclusive upper bound keeps 23:59:59.999 WIB inside the selected day.
        let utc_end = date.format("%Y-%m-%d 17:00:00").to_string();
        clauses.push("datetime(replace(substr(al.occurred_at,1,19),'T',' ')) < datetime(?)".to_string());
        values.push(DbValue::Text(utc_end));
    }
    Ok((if clauses.is_empty() { String::new() } else { format!(" AND {}", clauses.join(" AND ")) }, values, start.map(|x| x.to_string()), end.map(|x| x.to_string())))
}
fn not_found(lang: Lang) -> (StatusCode, Json<Value>) {
    http_error(StatusCode::NOT_FOUND, t(lang, "Data tidak ditemukan."))
}
fn paging(f: &HashMap<String, String>, total: usize) -> (usize, usize, usize) {
    let size = f
        .get("pageSize")
        .or(f.get("limit"))
        .and_then(|x| x.parse().ok())
        .unwrap_or(10usize)
        .clamp(1, 100);
    let pages = total.div_ceil(size).max(1);
    let page = f
        .get("page")
        .and_then(|x| x.parse().ok())
        .unwrap_or(1usize)
        .clamp(1, pages);
    (page, size, pages)
}
async fn dashboard(State(s): State<AppState>, _: AdminUser, lang: Lang) -> ApiResult {
    let c = s.connect().map_err(|_| db_error(lang))?;
    let mut q = c
        .query(
            "SELECT (SELECT count(*) FROM users WHERE role='mahasiswa'),count(*),sum(status='Verified'),sum(status='Pending'),sum(status='Rejected') FROM student_achievements",
            (),
        )
        .await
        .map_err(|_| db_error(lang))?;
    let r = q.next().await.map_err(|_| db_error(lang))?;
    let summary = json!({"students":r.as_ref().map(|x|get_i64(x,0)).unwrap_or(0),"achievements":r.as_ref().map(|x|get_i64(x,1)).unwrap_or(0),"verified":r.as_ref().map(|x|get_i64(x,2)).unwrap_or(0),"pending":r.as_ref().map(|x|get_i64(x,3)).unwrap_or(0),"rejected":r.as_ref().map(|x|get_i64(x,4)).unwrap_or(0)});
    let standard = [
        "Akademik",
        "Non-akademik",
        "Penelitian",
        "Kompetisi",
        "Organisasi",
        "Pelatihan",
        "Pengabdian masyarakat",
    ];
    let mut counts: HashMap<String, i64> = HashMap::new();
    let mut q = c
        .query(
            "SELECT category,count(*) FROM student_achievements GROUP BY category",
            (),
        )
        .await
        .map_err(|_| db_error(lang))?;
    while let Some(x) = q.next().await.map_err(|_| db_error(lang))? {
        counts.insert(get_text(&x, 0), get_i64(&x, 1));
    }
    let categories: Vec<Value> = standard
        .iter()
        .map(|label| json!({"label":label,"value":counts.get(*label).copied().unwrap_or(0)}))
        .collect();
    let mut years = vec![];
    let mut q=c.query("SELECT substr(activity_date,1,4),count(*) FROM student_achievements GROUP BY 1 ORDER BY 1",()).await.map_err(|_|db_error(lang))?;
    while let Some(x) = q.next().await.map_err(|_| db_error(lang))? {
        years.push(json!({"label":get_text(&x,0),"value":get_i64(&x,1)}))
    }
    let mut activities = vec![];
    let mut q=c.query("SELECT id,entity_name,action,occurred_at FROM activity_logs WHERE hidden_at IS NULL ORDER BY occurred_at DESC LIMIT 8",()).await.map_err(|_|db_error(lang))?;
    while let Some(x) = q.next().await.map_err(|_| db_error(lang))? {
        activities.push(json!({"id":get_i64(&x,0),"title":get_text(&x,1),"description":get_text(&x,2),"createdAt":get_text(&x,3)}))
    }
    let mut pending = vec![];
    let mut q=c.query("SELECT a.id,a.name,u.name,a.category,a.created_at FROM student_achievements a JOIN users u ON u.id=a.user_id WHERE a.status='Pending' ORDER BY a.created_at DESC LIMIT 5",()).await.map_err(|_|db_error(lang))?;
    while let Some(x) = q.next().await.map_err(|_| db_error(lang))? {
        pending.push(json!({"id":get_i64(&x,0),"achievement":get_text(&x,1),"student":get_text(&x,2),"category":get_text(&x,3),"submittedAt":get_text(&x,4)}))
    }
    let mut ranking = vec![];
    let mut q=c.query("SELECT u.id,u.name,coalesce(u.nim,''),coalesce(p.study_program,''),count(a.id) AS verified FROM users u LEFT JOIN student_profiles p ON p.user_id=u.id LEFT JOIN student_achievements a ON a.user_id=u.id AND a.status='Verified' WHERE u.role='mahasiswa' GROUP BY u.id ORDER BY verified DESC,u.name LIMIT 10",()).await.map_err(|_|db_error(lang))?;
    while let Some(x) = q.next().await.map_err(|_| db_error(lang))? {
        ranking.push(json!({"id":get_i64(&x,0),"name":get_text(&x,1),"nim":get_text(&x,2),"studyProgram":get_text(&x,3),"verifiedAchievements":get_i64(&x,4)}));
    }
    Ok(Json(
        json!({"summary":summary,"categories":categories,"years":years,"activities":activities,"pendingSubmissions":pending,"ranking":ranking}),
    ))
}
async fn students(
    State(s): State<AppState>,
    _: AdminUser,
    lang: Lang,
    Query(f): Query<HashMap<String, String>>,
) -> ApiResult {
    let c = s.connect().map_err(|_| db_error(lang))?;
    let search = f.get("search").cloned().unwrap_or_default().to_lowercase();
    let mut all = vec![];
    let mut summary_query = c.query("SELECT COUNT(DISTINCT u.id),COUNT(DISTINCT NULLIF(p.study_program,'')),COUNT(DISTINCT NULLIF(p.faculty,'')),(SELECT COUNT(*) FROM student_achievements) FROM users u LEFT JOIN student_profiles p ON p.user_id=u.id WHERE u.role='mahasiswa'",()).await.map_err(db_error_detail)?;
    let summary_row = summary_query.next().await.map_err(|_| db_error(lang))?;
    let summary = json!({"students":summary_row.as_ref().map(|r|get_i64(r,0)).unwrap_or(0),"programs":summary_row.as_ref().map(|r|get_i64(r,1)).unwrap_or(0),"faculties":summary_row.as_ref().map(|r|get_i64(r,2)).unwrap_or(0),"achievements":summary_row.as_ref().map(|r|get_i64(r,3)).unwrap_or(0)});
    let mut q=c.query("SELECT u.id,u.name,coalesce(u.nim,''),coalesce(u.email,''),coalesce(p.study_program,''),coalesce(p.faculty,''),coalesce(p.photo,''),(SELECT count(*) FROM student_achievements a WHERE a.user_id=u.id) FROM users u LEFT JOIN student_profiles p ON p.user_id=u.id WHERE u.role='mahasiswa' ORDER BY u.name",()).await.map_err(|_|db_error(lang))?;
    while let Some(r) = q.next().await.map_err(|_| db_error(lang))? {
        let name = get_text(&r, 1);
        let nim = get_text(&r, 2);
        if !name.to_lowercase().contains(&search) && !nim.to_lowercase().contains(&search) {
            continue;
        }
        all.push(json!({"id":get_i64(&r,0),"name":name,"nim":nim,"email":get_text(&r,3),"program":get_text(&r,4),"studyProgram":get_text(&r,4),"faculty":get_text(&r,5),"photoUrl":get_text(&r,6),"achievements":{"total":get_i64(&r,7)}}))
    }
    let total = all.len();
    let (page, size, pages) = paging(&f, total);
    let items = all
        .into_iter()
        .skip((page - 1) * size)
        .take(size)
        .collect::<Vec<_>>();
    Ok(Json(
        json!({"students":items,"items":items,"summary":summary,"total":total,"page":page,"pages":pages,"pageSize":size}),
    ))
}
async fn student_detail(
    State(s): State<AppState>,
    _: AdminUser,
    lang: Lang,
    Path(id): Path<String>,
) -> ApiResult {
    let c = s.connect().map_err(|_| db_error(lang))?;
    let mut q=c.query("SELECT u.id,u.name,coalesce(u.nim,''),coalesce(u.email,''),coalesce(p.study_program,''),coalesce(p.faculty,''),coalesce(p.phone,''),coalesce(p.address,''),coalesce(p.bio,''),coalesce(p.photo,'') FROM users u LEFT JOIN student_profiles p ON p.user_id=u.id WHERE u.role='mahasiswa' AND (CAST(u.id AS TEXT)=? OR u.nim=?)",params![id.clone(),id]).await.map_err(|_|db_error(lang))?;
    let r = q
        .next()
        .await
        .map_err(|_| db_error(lang))?
        .ok_or_else(|| not_found(lang))?;
    let uid = get_i64(&r, 0);
    let profile = json!({"id":uid,"name":get_text(&r,1),"nim":get_text(&r,2),"email":get_text(&r,3),"studyProgram":get_text(&r,4),"faculty":get_text(&r,5),"phone":get_text(&r,6),"address":get_text(&r,7),"bio":get_text(&r,8),"photo":get_text(&r,9)});
    let mut achievements = vec![];
    let mut q=c.query("SELECT a.id,a.name,a.category,a.level,a.organizer,a.activity_date,a.award,a.description,a.status,a.rejection_reason,a.certificate,a.photos FROM student_achievements a WHERE a.user_id=? ORDER BY a.activity_date DESC",[uid]).await.map_err(|_|db_error(lang))?;
    let mut achievement_counts = HashMap::<String, i64>::new();
    while let Some(x) = q.next().await.map_err(|_| db_error(lang))? {
        *achievement_counts.entry(get_text(&x, 8)).or_default() += 1;
        achievements.push(json!({"id":get_i64(&x,0),"name":get_text(&x,1),"category":get_text(&x,2),"level":get_text(&x,3),"organizer":get_text(&x,4),"activityDate":get_text(&x,5),"award":get_text(&x,6),"description":get_text(&x,7),"status":get_text(&x,8),"rejectionReason":get_text(&x,9),"certificate":json_text(x.get::<String>(10).ok()),"photos":json_text(x.get::<String>(11).ok())}))
    }
    let mut organizations = vec![];
    let mut q=c.query("SELECT id,organization_name,position,start_date,end_date,description,documentation FROM student_organizations WHERE user_id=?",[uid]).await.map_err(|_|db_error(lang))?;
    while let Some(x) = q.next().await.map_err(|_| db_error(lang))? {
        organizations.push(json!({"id":get_i64(&x,0),"organizationName":get_text(&x,1),"position":get_text(&x,2),"startDate":get_text(&x,3),"endDate":x.get::<String>(4).ok(),"description":get_text(&x,5),"documentation":json_text(x.get::<String>(6).ok())}))
    }
    let mut trainings = vec![];
    let mut q=c.query("SELECT id,name,organizer,type,activity_date,description,certificate FROM student_trainings WHERE user_id=?",[uid]).await.map_err(|_|db_error(lang))?;
    while let Some(x) = q.next().await.map_err(|_| db_error(lang))? {
        trainings.push(json!({"id":get_i64(&x,0),"name":get_text(&x,1),"organizer":get_text(&x,2),"type":get_text(&x,3),"activityDate":get_text(&x,4),"description":get_text(&x,5),"certificate":json_text(x.get::<String>(6).ok())}))
    }
    Ok(Json(
        json!({"profile":profile,"achievements":achievements,"achievementSummary":{"total":achievements.len(),"verified":achievement_counts.get("Verified").copied().unwrap_or(0),"pending":achievement_counts.get("Pending").copied().unwrap_or(0),"rejected":achievement_counts.get("Rejected").copied().unwrap_or(0)},"organizations":organizations,"trainings":trainings}),
    ))
}
async fn verification(
    State(s): State<AppState>,
    _: AdminUser,
    lang: Lang,
    Query(f): Query<HashMap<String, String>>,
) -> ApiResult {
    let c = s.connect().map_err(|_| db_error(lang))?;
    let mut q = c.query("SELECT a.id,a.name,a.category,a.level,a.organizer,a.activity_date,a.award,a.description,a.certificate,a.photos,u.name,coalesce(u.nim,''),a.created_at,a.status FROM student_achievements a LEFT JOIN users u ON u.id=a.user_id WHERE a.status='Pending' ORDER BY a.created_at DESC",()).await.map_err(|_|db_error(lang))?;
    let (wib_from, wib_to) = verification_date_bounds(lang, &f)?;
    let mut counts = c.query("SELECT COUNT(*),SUM(status='Pending'),SUM(status IN ('Verified','Rejected')),SUM(status='Verified'),SUM(status='Rejected') FROM student_achievements",()).await.map_err(|_|db_error(lang))?;
    let counts = counts.next().await.map_err(|_| db_error(lang))?;
    let summary = json!({"total":counts.as_ref().map(|r|get_i64(r,0)).unwrap_or(0),"pending":counts.as_ref().map(|r|get_i64(r,1)).unwrap_or(0),"reviewed":counts.as_ref().map(|r|get_i64(r,2)).unwrap_or(0),"verified":counts.as_ref().map(|r|get_i64(r,3)).unwrap_or(0),"rejected":counts.as_ref().map(|r|get_i64(r,4)).unwrap_or(0)});
    let mut all = vec![];
    while let Some(r) = q.next().await.map_err(|_| db_error(lang))? {
        let name = get_text(&r, 1);
        let cat = get_text(&r, 2);
        let date = get_text(&r, 5);
        let submitted = get_text(&r, 12);
        let term = f.get("search").cloned().unwrap_or_default().to_lowercase();
        if !format!("{} {} {}", name, get_text(&r, 10), get_text(&r, 11))
            .to_lowercase()
            .contains(&term)
            || active_filter(f.get("category")).is_some_and(|v| v != cat)
            || wib_from.as_ref().is_some_and(|v| submitted.as_str() < v.as_str())
            || wib_to.as_ref().is_some_and(|v| submitted.as_str() >= v.as_str())
        {
            continue;
        }
        all.push(json!({"id":get_i64(&r,0),"name":name,"category":cat,"level":get_text(&r,3),"organizer":get_text(&r,4),"activityDate":date,"award":get_text(&r,6),"description":get_text(&r,7),"certificate":json_text(r.get::<String>(8).ok()),"photos":json_text(r.get::<String>(9).ok()),"studentName":get_text(&r,10),"nim":get_text(&r,11),"submittedAt":get_text(&r,12),"status":get_text(&r,13)}))
    }
    let total = all.len();
    let (page, size, pages) = paging(&f, total);
    let items = all
        .into_iter()
        .skip((page - 1) * size)
        .take(size)
        .collect::<Vec<_>>();
    Ok(Json(
        json!({"items":items,"total":total,"page":page,"pages":pages,"pageSize":size,"summary":summary}),
    ))
}
async fn verification_detail(
    State(s): State<AppState>,
    _: AdminUser,
    lang: Lang,
    Path(id): Path<i64>,
) -> ApiResult {
    let c = s.connect().map_err(|_| db_error(lang))?;
    let mut q = c.query(
        "SELECT a.id,a.name,a.category,a.level,a.organizer,a.activity_date,a.award,a.description,a.certificate,a.photos,coalesce(u.name,''),coalesce(u.nim,''),coalesce(p.study_program,''),coalesce(p.faculty,''),a.created_at,a.status,a.rejection_reason FROM student_achievements a LEFT JOIN users u ON u.id=a.user_id LEFT JOIN student_profiles p ON p.user_id=a.user_id WHERE a.id=?",
        [id],
    ).await.map_err(|_| db_error(lang))?;
    let r = q
        .next()
        .await
        .map_err(|_| db_error(lang))?
        .ok_or_else(|| not_found(lang))?;
    Ok(Json(json!({"achievement":{
        "id":get_i64(&r,0),"name":get_text(&r,1),"category":get_text(&r,2),"level":get_text(&r,3),
        "organizer":get_text(&r,4),"activityDate":get_text(&r,5),"award":get_text(&r,6),"description":get_text(&r,7),
        "certificate":json_text(r.get::<String>(8).ok()),"photos":json_text(r.get::<String>(9).ok()),
        "studentName":get_text(&r,10),"nim":get_text(&r,11),"studyProgram":get_text(&r,12),"faculty":get_text(&r,13),
        "submittedAt":get_text(&r,14),"status":get_text(&r,15),"rejectionReason":get_text(&r,16),"version":1
    }})))
}

async fn verify_achievement(
    State(s): State<AppState>,
    u: AdminUser,
    lang: Lang,
    Path(id): Path<i64>,
    Json(b): Json<Value>,
) -> ApiResult {
    let c = s.connect().map_err(|_| db_error(lang))?;
    let status = if b.get("status").and_then(Value::as_str) == Some("Verified")
        || b.get("action").and_then(Value::as_str) == Some("approve")
    {
        "Verified"
    } else {
        "Rejected"
    };
    let reason = b
        .get("rejectionReason")
        .and_then(Value::as_str)
        .unwrap_or("");
    if status == "Rejected" && reason.trim().is_empty() {
        return Err(bad(lang, "Alasan penolakan wajib diisi."));
    }
    let mut q=c.query("SELECT a.user_id,a.name,a.status,u.name,u.nim FROM student_achievements a JOIN users u ON u.id=a.user_id WHERE a.id=?",[id]).await.map_err(|_|db_error(lang))?;
    let r = q
        .next()
        .await
        .map_err(|_| db_error(lang))?
        .ok_or_else(|| not_found(lang))?;
    let name = get_text(&r, 1);
    let old = get_text(&r, 2);
    if old != "Pending" {
        return Err(bad(lang, "Pengajuan ini sudah diproses."));
    }
    let changed = c.execute("UPDATE student_achievements SET status=?,rejection_reason=?,updated_at=datetime('now') WHERE id=? AND status='Pending'",params![status,reason,id]).await.map_err(|_|db_error(lang))?;
    if changed == 0 {
        return Err(bad(lang, "Pengajuan ini sudah diproses."));
    }
    let action = if status == "Verified" {
        "verify"
    } else {
        "reject"
    };
    let mut actor_query = c.query("SELECT name,email,role FROM users WHERE id=?", [u.0.id]).await.map_err(|_| db_error(lang))?;
    let actor = actor_query.next().await.map_err(|_| db_error(lang))?.ok_or_else(|| db_error(lang))?;
    c.execute("INSERT INTO activity_logs(user_id,user_name,user_role,user_identifier,action,entity_id,entity_name,before_data,after_data) VALUES(?,?,?,?,?,?,?,?,?)",params![u.0.id,get_text(&actor,0),get_text(&actor,2),get_text(&actor,1),action,id,name,json!({"status":old}).to_string(),json!({"status":status,"rejectionReason":reason}).to_string()]).await.map_err(|_|db_error(lang))?;
    Ok(Json(
        json!({"message":t(lang,"Status prestasi berhasil diperbarui."),"status":status}),
    ))
}

async fn reports(
    State(s): State<AppState>,
    _: AdminUser,
    lang: Lang,
    Query(f): Query<HashMap<String, String>>,
) -> ApiResult {
    reports_response(s, lang, f, true).await
}

async fn reports_all(
    State(s): State<AppState>,
    _: AdminUser,
    lang: Lang,
    Query(f): Query<HashMap<String, String>>,
) -> ApiResult {
    reports_response(s, lang, f, false).await
}

async fn reports_response(
    s: AppState,
    lang: Lang,
    f: HashMap<String, String>,
    paginate: bool,
) -> ApiResult {
    let c = s.connect().map_err(|_| db_error(lang))?;
    let mut q=c.query("SELECT a.id,u.name,coalesce(u.nim,''),coalesce(p.study_program,''),a.category,a.name,substr(a.activity_date,1,4),a.status,a.activity_date FROM student_achievements a JOIN users u ON u.id=a.user_id LEFT JOIN student_profiles p ON p.user_id=u.id ORDER BY a.activity_date DESC",()).await.map_err(|_|db_error(lang))?;
    let mut all = vec![];
    while let Some(r) = q.next().await.map_err(|_| db_error(lang))? {
        let program = get_text(&r, 3);
        let cat = get_text(&r, 4);
        let date = get_text(&r, 8);
        if active_filter(f.get("program")).is_some_and(|x| x != program)
            || active_filter(f.get("category")).is_some_and(|x| x != cat)
            || active_filter(f.get("year")).is_some_and(|x| x != get_text(&r, 6))
            || active_filter(f.get("startDate")).is_some_and(|x| date.as_str() < x)
            || active_filter(f.get("endDate")).is_some_and(|x| date.as_str() > x)
        {
            continue;
        }
        all.push(json!({"id":get_i64(&r,0),"studentName":get_text(&r,1),"nim":get_text(&r,2),"program":program,"category":cat,"name":get_text(&r,5),"year":get_text(&r,6),"status":get_text(&r,7)}))
    }
    let total = all.len();
    let (page, size, pages, items) = if paginate {
        let (page, size, pages) = paging(&f, total);
        let items = all
            .iter()
            .skip((page - 1) * size)
            .take(size)
            .cloned()
            .collect::<Vec<_>>();
        (page, size, pages, items)
    } else {
        (1, total, 1, all.clone())
    };
    let mut programs = all
        .iter()
        .map(|x| x["program"].as_str().unwrap_or("").to_owned())
        .filter(|x| !x.is_empty())
        .collect::<Vec<_>>();
    programs.sort();
    programs.dedup();
    let mut categories = all
        .iter()
        .map(|x| x["category"].clone())
        .collect::<Vec<_>>();
    categories.sort_by_key(|x| x.as_str().unwrap_or("").to_string());
    categories.dedup();
    let categories = all
        .iter()
        .map(|x| x["category"].as_str().unwrap_or("").to_owned())
        .collect::<std::collections::BTreeSet<_>>()
        .into_iter()
        .collect::<Vec<_>>();
    let years = all
        .iter()
        .map(|x| x["year"].as_str().unwrap_or("").to_owned())
        .collect::<std::collections::BTreeSet<_>>()
        .into_iter()
        .rev()
        .collect::<Vec<_>>();
    let mut category_counts: HashMap<String, usize> = HashMap::new();
    let mut year_counts: HashMap<String, usize> = HashMap::new();
    let mut program_counts: HashMap<String, usize> = HashMap::new();
    let mut student_counts: HashMap<String, (String, String, String, usize)> = HashMap::new();
    for item in &all {
        let cat = item["category"].as_str().unwrap_or("").to_owned();
        *category_counts.entry(cat).or_default() += 1;
        let year = item["year"].as_str().unwrap_or("").to_owned();
        *year_counts.entry(year).or_default() += 1;
        let program = item["program"].as_str().unwrap_or("").to_owned();
        *program_counts.entry(program.clone()).or_default() += 1;
        let key = item["nim"].as_str().unwrap_or("").to_owned();
        let e = student_counts.entry(key).or_insert((
            item["studentName"].as_str().unwrap_or("").into(),
            item["program"].as_str().unwrap_or("").into(),
            item["status"].as_str().unwrap_or("").into(),
            0,
        ));
        e.3 += usize::from(item["status"] == "Verified");
    }
    let cats = category_counts
        .into_iter()
        .map(|(label, value)| json!({"label":label,"value":value}))
        .collect::<Vec<_>>();
    let yrs = years
        .iter()
        .map(|label| json!({"label":label,"value":year_counts.get(label).copied().unwrap_or(0)}))
        .collect::<Vec<_>>();
    let progs = program_counts
        .into_iter()
        .filter(|(label, _)| !label.is_empty())
        .map(|(label, value)| json!({"label":label,"value":value}))
        .collect::<Vec<_>>();
    let mut student_total = c
        .query("SELECT COUNT(*) FROM users WHERE role='mahasiswa'", ())
        .await
        .map_err(|_| db_error(lang))?;
    let student_total = student_total
        .next()
        .await
        .map_err(|_| db_error(lang))?
        .as_ref()
        .map(|r| get_i64(r, 0))
        .unwrap_or(0);
    let mut program_total = c.query("SELECT COUNT(DISTINCT NULLIF(p.study_program,'')) FROM users u LEFT JOIN student_profiles p ON p.user_id=u.id WHERE u.role='mahasiswa'",()).await.map_err(|_|db_error(lang))?;
    let program_total = program_total
        .next()
        .await
        .map_err(|_| db_error(lang))?
        .as_ref()
        .map(|r| get_i64(r, 0))
        .unwrap_or(0);
    let student_count = student_total as usize;
    let verified_count = all.iter().filter(|x| x["status"] == "Verified").count();
    let category_count = categories.len();
    let mut ranking=student_counts.into_iter().map(|(nim,(name,program,_,verified))|json!({"studentName":name,"nim":nim,"program":program,"verified":verified})).collect::<Vec<_>>();
    ranking.sort_by(|a, b| {
        b["verified"]
            .as_u64()
            .cmp(&a["verified"].as_u64())
            .then_with(|| a["studentName"].as_str().cmp(&b["studentName"].as_str()))
    });
    let mut programs = programs;
    programs.sort();
    programs.dedup();
    Ok(Json(
        json!({"items":items,"total":total,"page":page,"pages":pages,"pageSize":size,"students":student_count,"programCount":program_total,"summary":{"achievements":total,"verified":verified_count,"categories":category_count},"categories":cats,"years":yrs,"programs":progs,"ranking":ranking,"options":{"programs":programs,"categories":categories,"years":years}}),
    ))
}
async fn activity(
    State(s): State<AppState>,
    _: AdminUser,
    lang: Lang,
    Query(f): Query<HashMap<String, String>>,
) -> ApiResult {
    let c = s.connect().map_err(|_| db_error(lang))?;
    let mut counts = c.query(
        "SELECT COUNT(*), COALESCE(SUM(CASE WHEN lower(action)='login' THEN 1 ELSE 0 END),0), COALESCE(SUM(CASE WHEN lower(action) IN ('create','add','register') THEN 1 ELSE 0 END),0), COALESCE(SUM(CASE WHEN lower(action) IN ('update','edit','delete','remove') THEN 1 ELSE 0 END),0), COALESCE(SUM(CASE WHEN lower(action) IN ('verify','approve','reject') THEN 1 ELSE 0 END),0) FROM activity_logs WHERE hidden_at IS NULL",
        (),
    ).await.map_err(|_| db_error(lang))?;
    let counts = counts.next().await.map_err(|_| db_error(lang))?;
    let summary = json!({"total":counts.as_ref().map(|r|get_i64(r,0)).unwrap_or(0),"login":counts.as_ref().map(|r|get_i64(r,1)).unwrap_or(0),"create":counts.as_ref().map(|r|get_i64(r,2)).unwrap_or(0),"changes":counts.as_ref().map(|r|get_i64(r,3)).unwrap_or(0),"decisions":counts.as_ref().map(|r|get_i64(r,4)).unwrap_or(0)});
    let (date_sql, date_values, _, _) = activity_time_filter(lang, &f)?;
    let activity_sql = format!("SELECT al.id,al.user_name,al.user_role,al.user_identifier,al.action,al.entity_id,al.entity_name,al.before_data,al.after_data,al.occurred_at,al.user_id,coalesce(u.name,al.user_name,''),coalesce(u.email,al.user_identifier,''),coalesce(u.role,al.user_role,'') FROM activity_logs al LEFT JOIN users u ON u.id=al.user_id WHERE al.hidden_at IS NULL{date_sql} ORDER BY al.occurred_at DESC");
    let mut q=c.query(&activity_sql, date_values).await.map_err(|_|db_error(lang))?;
    let search = f
        .get("search")
        .map(|v| v.trim().to_lowercase())
        .unwrap_or_default();
    let mut all = vec![];
    while let Some(r) = q.next().await.map_err(|_| db_error(lang))? {
        let action = get_text(&r, 4);
        let occurred_at = get_text(&r, 9);
        if !search.is_empty()
            && ![
                get_text(&r, 1),
                get_text(&r, 2),
                get_text(&r, 3),
                action.clone(),
                get_text(&r, 6),
                get_text(&r, 11),
                get_text(&r, 12),
                get_text(&r, 13),
                r.get::<String>(7).unwrap_or_default(),
                r.get::<String>(8).unwrap_or_default(),
            ]
            .iter()
            .any(|value| value.to_lowercase().contains(&search))
        {
            continue;
        }
        if f.get("action")
            .is_some_and(|x| !x.is_empty() && x != &action)
        {
            continue;
        }
        all.push(json!({"id":get_i64(&r,0),"userId":get_i64(&r,10),"userName":get_text(&r,11),"userRole":get_text(&r,13),"userIdentifier":get_text(&r,12),"action":action,"entityId":get_i64(&r,5),"entityName":get_text(&r,6),"beforeData":json_text(r.get::<String>(7).ok()),"afterData":json_text(r.get::<String>(8).ok()),"occurredAt":occurred_at}))
    }
    let total = all.len();
    let (page, size, pages) = paging(&f, total);
    Ok(Json(
        json!({"items":all.into_iter().skip((page-1)*size).take(size).collect::<Vec<_>>(),"total":total,"page":page,"pages":pages,"pageSize":size,"summary":summary}),
    ))
}
async fn activity_detail(
    State(s): State<AppState>,
    _: AdminUser,
    lang: Lang,
    Path(id): Path<i64>,
) -> ApiResult {
    let c = s.connect().map_err(|_| db_error(lang))?;
    let mut q=c.query("SELECT al.id,al.user_id,coalesce(u.name,al.user_name,''),coalesce(u.role,al.user_role,''),coalesce(u.email,al.user_identifier,''),al.action,al.entity_id,al.entity_name,al.before_data,al.after_data,al.occurred_at FROM activity_logs al LEFT JOIN users u ON u.id=al.user_id WHERE al.id=? AND al.hidden_at IS NULL",[id]).await.map_err(|_|db_error(lang))?;
    let r = q
        .next()
        .await
        .map_err(|_| db_error(lang))?
        .ok_or_else(|| not_found(lang))?;
    Ok(Json(
        json!({"activity":{"id":get_i64(&r,0),"userId":get_i64(&r,1),"userName":get_text(&r,2),"userRole":get_text(&r,3),"userIdentifier":get_text(&r,4),"action":get_text(&r,5),"entityId":get_i64(&r,6),"entityName":get_text(&r,7),"beforeData":json_text(r.get::<String>(8).ok()),"afterData":json_text(r.get::<String>(9).ok()),"occurredAt":get_text(&r,10)}}),
    ))
}
async fn activity_delete(
    State(s): State<AppState>,
    u: AdminUser,
    lang: Lang,
    Path(id): Path<i64>,
) -> ApiResult {
    let c = s.connect().map_err(|_| db_error(lang))?;
    if c.execute("UPDATE activity_logs SET hidden_at=datetime('now'),hidden_by=? WHERE id=? AND hidden_at IS NULL",params![u.0.id,id]).await.map_err(|_|db_error(lang))?==0{return Err(not_found(lang))}
    Ok(Json(json!({"message":t(lang,"Aktivitas berhasil disembunyikan.")})))
}
async fn settings(State(s): State<AppState>, u: AdminUser, lang: Lang) -> ApiResult {
    let c = s.connect().map_err(|_| db_error(lang))?;
    let mut q=c.query("SELECT u.name,u.email,u.name,u.role,coalesce(p.photo,'') FROM users u LEFT JOIN student_profiles p ON p.user_id=u.id WHERE u.id=?",[u.0.id]).await.map_err(|_|db_error(lang))?;
    let account = q.next().await.map_err(|_| db_error(lang))?.map(|x| json!({"name":get_text(&x,0),"email":get_text(&x,1),"username":get_text(&x,2),"role":get_text(&x,3),"photo":get_text(&x,4)})).unwrap_or_else(|| json!({"name":"","email":"","username":"","role":"admin","photo":""}));
    let mut q=c.query("SELECT language FROM admin_account_preferences WHERE user_id=?",[u.0.id]).await.map_err(|_|db_error(lang))?;
    let r = q.next().await.map_err(|_| db_error(lang))?;
    let preferences = json!({"language":r.as_ref().map(|x|get_text(x,0)).unwrap_or("id".into())});
    Ok(Json(json!({"account":account,"preferences":preferences})))
}
async fn preferences(State(s): State<AppState>, u: AdminUser, lang: Lang, Json(b): Json<Value>) -> ApiResult {
    let language = b["language"].as_str().unwrap_or("id");
    if !["id", "en"].contains(&language) {
        return Err(bad(lang, "Preferensi tidak valid."));
    }
    let c = s.connect().map_err(|_| db_error(lang))?;
    c.execute("INSERT INTO admin_account_preferences(user_id,language) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET language=excluded.language,updated_at=datetime('now')",params![u.0.id,language]).await.map_err(|_|db_error(lang))?;
    Ok(Json(json!({"preferences":{"language":language}})))
}
async fn password(State(s): State<AppState>, u: AdminUser, lang: Lang, Json(b): Json<Value>) -> ApiResult {
    let old = b["currentPassword"].as_str().unwrap_or("");
    let new = b["newPassword"].as_str().unwrap_or("");
    if new.len() < 8 || new.len() > 72 {
        return Err(bad(lang, "Kata sandi baru tidak valid."));
    }
    let c = s.connect().map_err(|_| db_error(lang))?;
    let mut q = c
        .query("SELECT password_hash FROM users WHERE id=?", [u.0.id])
        .await
        .map_err(|_| db_error(lang))?;
    let r = q
        .next()
        .await
        .map_err(|_| db_error(lang))?
        .ok_or_else(|| not_found(lang))?;
    if !verify(old, &get_text(&r, 0)).unwrap_or(false) {
        return Err(bad(lang, "Kata sandi lama tidak sesuai."));
    }
    let h = hash(new, DEFAULT_COST).map_err(|_| db_error(lang))?;
    c.execute(
        "UPDATE users SET password_hash=?,updated_at=datetime('now') WHERE id=?",
        params![h, u.0.id],
    )
    .await
    .map_err(|_| db_error(lang))?;
    Ok(Json(json!({"message":t(lang,"Kata sandi berhasil diperbarui.")})))
}
async fn organizations(
    State(s): State<AppState>,
    _: AdminUser,
    lang: Lang,
    Query(f): Query<HashMap<String, String>>,
) -> ApiResult {
    let c = s.connect().map_err(|_| db_error(lang))?;
    let mut q=c.query("SELECT o.id,u.name,u.nim,o.organization_name,o.position,o.start_date,o.end_date,o.description,o.documentation FROM student_organizations o JOIN users u ON u.id=o.user_id ORDER BY o.start_date DESC",()).await.map_err(|_|db_error(lang))?;
    let today = chrono::Utc::now().format("%Y-%m-%d").to_string();
    let mut all = vec![];
    let mut positions = vec![];
    while let Some(r) = q.next().await.map_err(|_| db_error(lang))? {
        let pos = get_text(&r, 4);
        positions.push(pos.clone());
        let name = get_text(&r, 3);
        let date = get_text(&r, 5);
        let end = r.get::<String>(6).ok();
        let active = end.as_ref().is_none_or(|x| x >= &today);
        let hay =
            format!("{} {} {} {}", get_text(&r, 1), get_text(&r, 2), name, pos).to_lowercase();
        if !hay.contains(&f.get("search").cloned().unwrap_or_default().to_lowercase())
            || f.get("position")
                .is_some_and(|x| !x.is_empty() && x != &pos)
            || f.get("year").is_some_and(|x| !date.starts_with(x))
            || f.get("period")
                .or(f.get("status"))
                .is_some_and(|x| x == "active" && !active || x == "completed" && active)
        {
            continue;
        }
        let desc = get_text(&r, 7);
        all.push(json!({"id":get_i64(&r,0),"studentName":get_text(&r,1),"nim":get_text(&r,2),"organizationName":name,"position":pos,"startDate":date,"endDate":end,"isActive":active,"description":desc,"descriptionPreview":desc,"documentation":json_text(r.get::<String>(8).ok())}))
    }
    positions.sort();
    positions.dedup();
    let total = all.len();
    let (page, size, pages) = paging(&f, total);
    let unique_students = all
        .iter()
        .filter_map(|x| x["nim"].as_str())
        .collect::<std::collections::BTreeSet<_>>()
        .len();
    let unique_orgs = all
        .iter()
        .filter_map(|x| x["organizationName"].as_str())
        .collect::<std::collections::BTreeSet<_>>()
        .len();
    let active_count = all.iter().filter(|x| x["isActive"] == true).count();
    Ok(Json(
        json!({"items":all.into_iter().skip((page-1)*size).take(size).collect::<Vec<_>>(),"total":total,"page":page,"pages":pages,"pageSize":size,"positions":positions,"summary":{"total":total,"students":unique_students,"organizations":unique_orgs,"active":active_count}}),
    ))
}
async fn trainings(
    State(s): State<AppState>,
    _: AdminUser,
    lang: Lang,
    Query(f): Query<HashMap<String, String>>,
) -> ApiResult {
    let c = s.connect().map_err(|_| db_error(lang))?;
    let mut q=c.query("SELECT t.id,u.name,u.nim,t.name,t.type,t.organizer,t.activity_date,t.description,t.certificate FROM student_trainings t JOIN users u ON u.id=t.user_id ORDER BY t.activity_date DESC",()).await.map_err(|_|db_error(lang))?;
    let mut all = vec![];
    let (mut organizers, mut years) = (vec![], vec![]);
    while let Some(r) = q.next().await.map_err(|_| db_error(lang))? {
        let name = get_text(&r, 3);
        let typ = get_text(&r, 4);
        let org = get_text(&r, 5);
        let date = get_text(&r, 6);
        organizers.push(org.clone());
        years.push(date.get(..4).unwrap_or("").to_string());
        let hay =
            format!("{} {} {} {}", get_text(&r, 1), get_text(&r, 2), name, org).to_lowercase();
        if !hay.contains(&f.get("search").cloned().unwrap_or_default().to_lowercase())
            || f.get("type").is_some_and(|x| !x.is_empty() && x != &typ)
            || f.get("organizer")
                .is_some_and(|x| !x.is_empty() && x != &org)
            || f.get("year").is_some_and(|x| !date.starts_with(x))
        {
            continue;
        }
        let cert = json_text(r.get::<String>(8).ok());
        all.push(json!({"id":get_i64(&r,0),"studentName":get_text(&r,1),"nim":get_text(&r,2),"name":name,"type":typ,"organizer":org,"activityDate":date,"description":get_text(&r,7),"certificate":cert,"hasCertificate":!cert.is_null()}))
    }
    organizers.sort();
    organizers.dedup();
    years.sort();
    years.dedup();
    let total = all.len();
    let (page, size, pages) = paging(&f, total);
    let unique_students = all
        .iter()
        .filter_map(|x| x["nim"].as_str())
        .collect::<std::collections::BTreeSet<_>>()
        .len();
    let seminars = all.iter().filter(|x| x["type"] == "Seminar").count();
    let certificates = all.iter().filter(|x| x["hasCertificate"] == true).count();
    Ok(Json(
        json!({"items":all.into_iter().skip((page-1)*size).take(size).collect::<Vec<_>>(),"total":total,"page":page,"pages":pages,"pageSize":size,"organizers":organizers,"years":years,"summary":{"total":total,"students":unique_students,"trainings":total-seminars,"seminars":seminars,"certificates":certificates}}),
    ))
}
async fn filtered_values(c: &libsql::Connection, sql: &str, values: &[DbValue]) -> Result<Vec<String>, libsql::Error> {
    let mut query = c.query(sql, values.to_vec()).await?;
    let mut result = Vec::new();
    while let Some(row) = query.next().await? {
        result.push(get_text(&row, 0));
    }
    Ok(result)
}

fn achievement_db_error(lang: Lang, context: &str, error: impl std::fmt::Display) -> (StatusCode, Json<Value>) {
    eprintln!("[admin achievements] {context}: {error}");
    db_error(lang)
}

fn achievement_filter(f: &HashMap<String, String>) -> (String, Vec<DbValue>) {
    let mut clauses = vec!["1=1".to_string()];
    let mut values = Vec::new();
    if let Some(value) = active_filter(f.get("search")) {
        clauses.push("lower(a.name || ' ' || u.name || ' ' || coalesce(u.nim,'')) LIKE '%' || lower(?) || '%'".into());
        values.push(DbValue::Text(value.to_owned()));
    }
    if let Some(value) = active_filter(f.get("category")) {
        clauses.push("a.category = ?".into());
        values.push(DbValue::Text(value.to_owned()));
    }
    if let Some(value) = active_filter(f.get("year")) {
        clauses.push("a.activity_date LIKE ? || '%'".into());
        values.push(DbValue::Text(value.to_owned()));
    }
    if let Some(value) = active_filter(f.get("studyProgram")) {
        clauses.push("trim(coalesce(p.study_program,'')) = trim(?)".into());
        values.push(DbValue::Text(value.to_owned()));
    }
    (clauses.join(" AND "), values)
}

async fn admin_achievements(
    State(s): State<AppState>,
    _: AdminUser,
    lang: Lang,
    Query(f): Query<HashMap<String, String>>,
) -> ApiResult {
    let c = s.connect().map_err(|e| achievement_db_error(lang, "connect", e))?;
    let (where_sql, mut values) = achievement_filter(&f);
    let base = " FROM student_achievements a JOIN users u ON u.id=a.user_id LEFT JOIN student_profiles p ON p.user_id=a.user_id ";
    let filter_values_len = values.len();
    let mut count_query = c.query(&format!("SELECT COUNT(*){base}WHERE {where_sql}"), values.clone()).await.map_err(|e| achievement_db_error(lang, "count query", e))?;
    let count_row = count_query.next().await.map_err(|e| achievement_db_error(lang, "count row", e))?.ok_or_else(|| db_error(lang))?;
    let total = get_i64(&count_row, 0).max(0) as usize;
    let (page, size, pages) = paging(&f, total);
    let order = if f.get("sort").is_some_and(|v| v.eq_ignore_ascii_case("oldest")) { "ASC" } else { "DESC" };
    let data_sql = format!("SELECT a.id,a.name,a.category,a.level,a.organizer,a.activity_date,a.award,a.description,a.status,a.rejection_reason,a.certificate,a.photos,u.name,u.nim,a.created_at,COALESCE(p.study_program,''){base}WHERE {where_sql} ORDER BY a.activity_date {order}, a.id {order} LIMIT ? OFFSET ?");
    values.push(DbValue::Integer(size as i64));
    values.push(DbValue::Integer(((page - 1) * size) as i64));
    let mut q = c.query(&data_sql, values.clone()).await.map_err(|e| achievement_db_error(lang, "data query", e))?;
    let mut items = vec![];
    while let Some(r) = q.next().await.map_err(|e| achievement_db_error(lang, "data row", e))? {
        let date = get_text(&r, 5);
        items.push(json!({"id":get_i64(&r,0),"name":get_text(&r,1),"category":get_text(&r,2),"level":get_text(&r,3),"organizer":get_text(&r,4),"activityDate":date,"year":date.get(..4).unwrap_or(""),"award":get_text(&r,6),"description":get_text(&r,7),"status":get_text(&r,8),"rejectionReason":get_text(&r,9),"certificate":json_text(r.get::<String>(10).ok()),"photos":json_text(r.get::<String>(11).ok()),"studentName":get_text(&r,12),"nim":get_text(&r,13),"study_program":get_text(&r,15),"submittedAt":get_text(&r,14)}));
    }
    let categories = filtered_values(&c, &format!("SELECT DISTINCT a.category{base}WHERE {where_sql} ORDER BY a.category"), &values[..filter_values_len]).await.map_err(|e| achievement_db_error(lang, "categories query", e))?;
    let years = filtered_values(&c, &format!("SELECT DISTINCT substr(a.activity_date,1,4){base}WHERE {where_sql} ORDER BY 1 DESC"), &values[..filter_values_len]).await.map_err(|e| achievement_db_error(lang, "years query", e))?;
    let statuses = filtered_values(&c, &format!("SELECT a.status{base}WHERE {where_sql}"), &values[..filter_values_len]).await.map_err(|e| achievement_db_error(lang, "statuses query", e))?;
    let summary = json!({"total":total,"Verified":statuses.iter().filter(|v| v.as_str() == "Verified").count(),"Pending":statuses.iter().filter(|v| v.as_str() == "Pending").count(),"Rejected":statuses.iter().filter(|v| v.as_str() == "Rejected").count(),"categories":categories.len()});
    Ok(Json(json!({"items":items,"total":total,"page":page,"pages":pages,"pageSize":size,"summary":summary,"categories":categories,"years":years,"programs":vec!["Agribisnis","Matematika","Fisika","Kimia","Biologi","Sistem Informasi","Teknik Informatika","Teknik Pertambangan","Magister Agribisnis","Magister Teknologi Informasi"]})))
}
async fn admin_achievement_detail(
    State(s): State<AppState>,
    _: AdminUser,
    lang: Lang,
    Path(id): Path<i64>,
) -> ApiResult {
    let c = s.connect().map_err(|_| db_error(lang))?;
    let mut q=c.query("SELECT a.id,a.name,a.category,a.level,a.organizer,a.activity_date,a.award,a.description,a.status,a.rejection_reason,a.certificate,a.photos,u.name,u.nim FROM student_achievements a JOIN users u ON u.id=a.user_id WHERE a.id=?",[id]).await.map_err(|_|db_error(lang))?;
    let r = q
        .next()
        .await
        .map_err(|_| db_error(lang))?
        .ok_or_else(|| not_found(lang))?;
    Ok(Json(
        json!({"achievement":{"id":get_i64(&r,0),"name":get_text(&r,1),"category":get_text(&r,2),"level":get_text(&r,3),"organizer":get_text(&r,4),"activityDate":get_text(&r,5),"award":get_text(&r,6),"description":get_text(&r,7),"status":get_text(&r,8),"rejectionReason":get_text(&r,9),"certificate":json_text(r.get::<String>(10).ok()),"photos":json_text(r.get::<String>(11).ok()),"studentName":get_text(&r,12),"nim":get_text(&r,13)}}),
    ))
}
async fn organization_detail(
    State(s): State<AppState>,
    _: AdminUser,
    lang: Lang,
    Path(id): Path<i64>,
) -> ApiResult {
    let c = s.connect().map_err(|_| db_error(lang))?;
    let mut q=c.query("SELECT o.id,u.name,u.nim,o.organization_name,o.position,o.start_date,o.end_date,o.description,o.documentation FROM student_organizations o JOIN users u ON u.id=o.user_id WHERE o.id=?",[id]).await.map_err(|_|db_error(lang))?;
    let r = q
        .next()
        .await
        .map_err(|_| db_error(lang))?
        .ok_or_else(|| not_found(lang))?;
    let end = r.get::<String>(6).ok();
    let today = chrono::Utc::now().format("%Y-%m-%d").to_string();
    let desc = get_text(&r, 7);
    Ok(Json(
        json!({"organization":{"id":get_i64(&r,0),"studentName":get_text(&r,1),"nim":get_text(&r,2),"organizationName":get_text(&r,3),"position":get_text(&r,4),"startDate":get_text(&r,5),"endDate":end,"isActive":end.as_ref().is_none_or(|x|x>=&today),"description":desc,"descriptionPreview":desc,"documentation":json_text(r.get::<String>(8).ok())}}),
    ))
}
async fn training_detail(
    State(s): State<AppState>,
    _: AdminUser,
    lang: Lang,
    Path(id): Path<i64>,
) -> ApiResult {
    let c = s.connect().map_err(|_| db_error(lang))?;
    let mut q=c.query("SELECT t.id,u.name,u.nim,t.name,t.type,t.organizer,t.activity_date,t.description,t.certificate FROM student_trainings t JOIN users u ON u.id=t.user_id WHERE t.id=?",[id]).await.map_err(|_|db_error(lang))?;
    let r = q
        .next()
        .await
        .map_err(|_| db_error(lang))?
        .ok_or_else(|| not_found(lang))?;
    Ok(Json(
        json!({"training":{"id":get_i64(&r,0),"studentName":get_text(&r,1),"nim":get_text(&r,2),"name":get_text(&r,3),"type":get_text(&r,4),"organizer":get_text(&r,5),"activityDate":get_text(&r,6),"description":get_text(&r,7),"certificate":json_text(r.get::<String>(8).ok())}}),
    ))
}
async fn admin_favorites(
    State(s): State<AppState>,
    u: AdminUser,
    lang: Lang,
    Query(f): Query<HashMap<String, String>>,
) -> ApiResult {
    admin_favorite_query(s, u, f, false, lang).await
}
async fn admin_favorites_discover(
    State(s): State<AppState>,
    u: AdminUser,
    lang: Lang,
    Query(f): Query<HashMap<String, String>>,
) -> ApiResult {
    admin_favorite_query(s, u, f, true, lang).await
}
async fn admin_favorite_query(
    s: AppState,
    u: AdminUser,
    f: HashMap<String, String>,
    discover: bool,
    lang: Lang,
) -> ApiResult {
    let c = s.connect().map_err(|_| db_error(lang))?;
    let sql = if discover {
        "SELECT u.id,u.name,u.nim,COALESCE(p.study_program,''),COALESCE(p.photo,''),(SELECT COUNT(*) FROM student_achievements a WHERE a.user_id=u.id AND a.status='Verified'),EXISTS(SELECT 1 FROM student_portfolio_favorites f WHERE f.student_id=? AND f.portfolio_owner_id=u.id) FROM users u JOIN student_portfolio_settings v ON v.user_id=u.id LEFT JOIN student_profiles p ON p.user_id=u.id WHERE u.role='mahasiswa' AND v.visibility='public' ORDER BY u.name"
    } else {
        "SELECT u.id,u.name,u.nim,COALESCE(p.study_program,''),COALESCE(p.photo,''),(SELECT COUNT(*) FROM student_achievements a WHERE a.user_id=u.id AND a.status='Verified'),1 FROM student_portfolio_favorites f JOIN users u ON u.id=f.portfolio_owner_id JOIN student_portfolio_settings v ON v.user_id=u.id LEFT JOIN student_profiles p ON p.user_id=u.id WHERE f.student_id=? AND v.visibility='public' ORDER BY f.created_at DESC"
    };
    let mut q = c.query(sql, [u.0.id]).await.map_err(|e| db_error_detail(e))?;
    let search = f.get("search").cloned().unwrap_or_default().to_lowercase();
    let program = f.get("studyProgram").cloned().unwrap_or_default();
    let mut items = vec![];
    while let Some(r) = q.next().await.map_err(|_| db_error(lang))? {
        let name = get_text(&r, 1);
        let nim = get_text(&r, 2);
        let study = get_text(&r, 3);
        if (!name.to_lowercase().contains(&search) && !nim.to_lowercase().contains(&search))
            || (!program.is_empty() && program != study)
        {
            continue;
        }
        items.push(json!({"id":get_i64(&r,0),"name":name,"nim":nim,"studyProgram":study,"photo":get_text(&r,4),"verifiedAchievements":get_i64(&r,5),"isFavorite":r.get::<i64>(6).unwrap_or(0)!=0}));
    }
    let programs = items
        .iter()
        .filter_map(|x| x["studyProgram"].as_str())
        .filter(|x| !x.is_empty())
        .collect::<std::collections::BTreeSet<_>>();
    let mut count = c
        .query(
            "SELECT COUNT(*) FROM student_portfolio_favorites f JOIN student_portfolio_settings v ON v.user_id=f.portfolio_owner_id WHERE f.student_id=? AND v.visibility='public'",
            [u.0.id],
        )
        .await
        .map_err(|_| db_error(lang))?;
    let total = count
        .next()
        .await
        .map_err(|_| db_error(lang))?
        .map(|r| get_i64(&r, 0))
        .unwrap_or(0);
    Ok(Json(
        json!({
            "items": items,
            "programs": programs,
            // Always scope this KPI to the authenticated admin, independent of
            // the active view and its search/program filters.
            "total": if discover { items.len() as i64 } else { total },
            "totalSaved": total,
        }),
    ))
}
async fn admin_favorite_add(
    State(s): State<AppState>,
    u: AdminUser,
    lang: Lang,
    Json(b): Json<Value>,
) -> ApiResult {
    let c = s.connect().map_err(|_| db_error(lang))?;
    let nim = b["nim"].as_str().unwrap_or("");
    let mut q = c
        .query(
            "SELECT id FROM users WHERE nim=? AND role='mahasiswa'",
            [nim],
        )
        .await
        .map_err(|e| db_error_detail(e))?;
    let r = q
        .next()
        .await
        .map_err(|_| db_error(lang))?
        .ok_or_else(|| not_found(lang))?;
    let id = get_i64(&r, 0);
    let mut visibility = c
        .query(
            "SELECT visibility FROM student_portfolio_settings WHERE user_id=?",
            [id],
        )
        .await
        .map_err(|e| db_error_detail(e))?;
    let is_public = visibility
        .next()
        .await
        .map_err(|_| db_error(lang))?
        .map(|row| get_text(&row, 0) == "public")
        .unwrap_or(false);
    if !is_public {
        return Err(http_error(
            StatusCode::NOT_FOUND,
            t(lang, "Portofolio tidak tersedia untuk disimpan."),
        ));
    }
    c.execute("INSERT INTO student_portfolio_favorites(student_id,portfolio_owner_id) VALUES(?,?) ON CONFLICT DO NOTHING",params![u.0.id,id]).await.map_err(|e|db_error_detail(e))?;
    Ok(Json(json!({"message":t(lang,"Favorit disimpan.")})))
}
async fn admin_favorite_delete(
    State(s): State<AppState>,
    u: AdminUser,
    lang: Lang,
    Path(id): Path<i64>,
) -> ApiResult {
    let c = s.connect().map_err(|_| db_error(lang))?;
    if c.execute(
        "DELETE FROM student_portfolio_favorites WHERE student_id=? AND portfolio_owner_id=?",
        params![u.0.id, id],
    )
    .await
    .map_err(|_| db_error(lang))?
        == 0
    {
        return Err(not_found(lang));
    }
    Ok(Json(json!({"message":t(lang,"Favorit dihapus.")})))
}

#[cfg(test)]
mod tests {
    use super::*;

    async fn fixture() -> libsql::Connection {
        let database = Builder::new_local(":memory:").build().await.unwrap();
        let connection = database.connect().unwrap();
        connection.execute_batch(include_str!("../migrations/001_initial.sql")).await.unwrap();
        connection.execute_batch(include_str!("../migrations/002_indexes_and_triggers.sql")).await.unwrap();
        connection.execute_batch(include_str!("../migrations/003_update_categories.sql")).await.unwrap();
        connection.execute("INSERT INTO users(id,name,nim,email,password_hash,role) VALUES(1,'Admin',NULL,'admin@example.test','x','admin'),(2,'Ani','1001','ani@example.test','x','mahasiswa'),(3,'Budi','1002','budi@example.test','x','mahasiswa')", ()).await.unwrap();
        connection.execute("INSERT INTO student_profiles(user_id,study_program) VALUES(2,'Teknik Informatika'),(3,'Matematika')", ()).await.unwrap();
        connection.execute("INSERT INTO student_achievements(user_id,name,category,level,organizer,activity_date,award,status) VALUES(2,'Juara Web','Kompetisi','Nasional','Kampus','2024-05-01','Emas','Verified'),(3,'Riset Aljabar','Penelitian','Regional','Kampus','2023-04-01','Finalis','Pending'),(2,'Seminar Rust','Pelatihan','Universitas','Kampus','2022-03-01','Peserta','Rejected')", ()).await.unwrap();
        connection
    }

    #[tokio::test]
    async fn admin_saved_favorites_hide_private_portfolios() {
        let path = std::env::temp_dir().join(format!("admin-favorites-{}-{}-{}.db", std::process::id(), line!(), std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos()));
        let _ = std::fs::remove_file(&path);
        let database = Builder::new_local(&path).build().await.unwrap();
        let connection = database.connect().unwrap();
        connection.execute_batch(include_str!("../migrations/001_initial.sql")).await.unwrap();
        connection.execute_batch(include_str!("../migrations/002_indexes_and_triggers.sql")).await.unwrap();
        connection.execute_batch(include_str!("../migrations/003_update_categories.sql")).await.unwrap();
        connection.execute("INSERT INTO users(id,name,nim,email,password_hash,role) VALUES(1,'Admin',NULL,'admin@example.test','x','admin'),(2,'Public','1001','public@example.test','x','mahasiswa'),(3,'Private','1002','private@example.test','x','mahasiswa')", ()).await.unwrap();
        let mut admin_rows = connection.query("SELECT id FROM users WHERE email='admin@example.test' AND role='admin'", ()).await.unwrap();
        let admin_id = get_i64(&admin_rows.next().await.unwrap().unwrap(), 0);
        let mut student_rows = connection.query("SELECT id FROM users WHERE nim='1001' AND role='mahasiswa'", ()).await.unwrap();
        let public_id = get_i64(&student_rows.next().await.unwrap().unwrap(), 0);
        drop(student_rows);
        drop(admin_rows);
        connection.execute("INSERT INTO student_portfolio_settings(user_id,visibility) VALUES(?, 'public')", [public_id]).await.unwrap();
        let mut private_rows = connection.query("SELECT id FROM users WHERE nim='1002' AND role='mahasiswa'", ()).await.unwrap();
        let private_id = get_i64(&private_rows.next().await.unwrap().unwrap(), 0);
        drop(private_rows);
        connection.execute("INSERT INTO student_portfolio_settings(user_id,visibility) VALUES(?, 'private')", [private_id]).await.unwrap();
        connection.execute("INSERT INTO student_portfolio_favorites(student_id,portfolio_owner_id) VALUES(?,?),(?,?)", libsql::params![admin_id, public_id, admin_id, private_id]).await.unwrap();
        let state = AppState { database: std::sync::Arc::new(database), jwt_secret: "test".into() };
        let result = admin_favorite_query(state, AdminUser(crate::auth::AuthUser { id: admin_id, role: "admin".into() }), HashMap::new(), false, Lang::Id).await.unwrap();
        let items = result.0["items"].as_array().unwrap();
        assert_eq!(items.len(), 1);
        assert_eq!(items[0]["nim"], "1001");
        assert_eq!(items[0]["id"], public_id);
        assert_eq!(result.0["totalSaved"], 1);
    }

    #[tokio::test]
    async fn admin_favorite_add_rejects_private_portfolio_without_inserting() {
        let path = std::env::temp_dir().join(format!("admin-favorites-{}-{}-{}.db", std::process::id(), line!(), std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos()));
        let _ = std::fs::remove_file(&path);
        let database = Builder::new_local(&path).build().await.unwrap();
        let connection = database.connect().unwrap();
        connection.execute_batch(include_str!("../migrations/001_initial.sql")).await.unwrap();
        connection.execute_batch(include_str!("../migrations/002_indexes_and_triggers.sql")).await.unwrap();
        connection.execute_batch(include_str!("../migrations/003_update_categories.sql")).await.unwrap();
        connection.execute("INSERT INTO users(id,name,nim,email,password_hash,role) VALUES(1,'Admin',NULL,'admin@example.test','x','admin'),(2,'Private','1002','private@example.test','x','mahasiswa')", ()).await.unwrap();
        let mut admin_rows = connection.query("SELECT id FROM users WHERE email='admin@example.test' AND role='admin'", ()).await.unwrap();
        let admin_id = get_i64(&admin_rows.next().await.unwrap().unwrap(), 0);
        let mut student_rows = connection.query("SELECT id FROM users WHERE nim='1002' AND role='mahasiswa'", ()).await.unwrap();
        let private_id = get_i64(&student_rows.next().await.unwrap().unwrap(), 0);
        drop(student_rows);
        drop(admin_rows);
        connection.execute("INSERT INTO student_portfolio_settings(user_id,visibility) VALUES(?, 'private')", [private_id]).await.unwrap();
        let state = AppState { database: std::sync::Arc::new(database), jwt_secret: "test".into() };
        let result = admin_favorite_add(State(state.clone()), AdminUser(crate::auth::AuthUser { id: admin_id, role: "admin".into() }), Lang::Id, Json(json!({"nim":"1002"}))).await;
        assert_eq!(result.as_ref().unwrap_err().0, StatusCode::NOT_FOUND, "{result:?}");
        let mut count = state.connect().unwrap().query("SELECT COUNT(*) FROM student_portfolio_favorites WHERE student_id=? AND portfolio_owner_id=?", libsql::params![admin_id, private_id]).await.unwrap();
        assert_eq!(get_i64(&count.next().await.unwrap().unwrap(), 0), 0);
    }

    #[tokio::test]
    async fn admin_favorite_add_saves_public_portfolio() {
        let path = std::env::temp_dir().join(format!("admin-favorites-{}-{}-{}.db", std::process::id(), line!(), std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos()));
        let _ = std::fs::remove_file(&path);
        let database = Builder::new_local(&path).build().await.unwrap();
        let connection = database.connect().unwrap();
        connection.execute_batch(include_str!("../migrations/001_initial.sql")).await.unwrap();
        connection.execute_batch(include_str!("../migrations/002_indexes_and_triggers.sql")).await.unwrap();
        connection.execute_batch(include_str!("../migrations/003_update_categories.sql")).await.unwrap();
        connection.execute("INSERT INTO users(id,name,nim,email,password_hash,role) VALUES(1,'Admin',NULL,'admin@example.test','x','admin'),(2,'Public','1001','public@example.test','x','mahasiswa')", ()).await.unwrap();
        let mut admin_rows = connection.query("SELECT id FROM users WHERE email='admin@example.test' AND role='admin'", ()).await.unwrap();
        let admin_id = get_i64(&admin_rows.next().await.unwrap().unwrap(), 0);
        let mut student_rows = connection.query("SELECT id FROM users WHERE nim='1001' AND role='mahasiswa'", ()).await.unwrap();
        let public_id = get_i64(&student_rows.next().await.unwrap().unwrap(), 0);
        drop(student_rows);
        drop(admin_rows);
        connection.execute("INSERT INTO student_portfolio_settings(user_id,visibility) VALUES(?, 'public')", [public_id]).await.unwrap();
        drop(connection);
        let state = AppState { database: std::sync::Arc::new(database), jwt_secret: "test".into() };
        let result = admin_favorite_add(State(state.clone()), AdminUser(crate::auth::AuthUser { id: admin_id, role: "admin".into() }), Lang::Id, Json(json!({"nim":"1001"}))).await;
        assert!(result.is_ok(), "{result:?}");
        let mut count = state.connect().unwrap().query("SELECT COUNT(*) FROM student_portfolio_favorites WHERE student_id=? AND portfolio_owner_id=?", libsql::params![admin_id, public_id]).await.unwrap();
        assert_eq!(get_i64(&count.next().await.unwrap().unwrap(), 0), 1);
    }

    #[tokio::test]
    async fn activity_wib_date_bounds_filter_utc_storage_against_migration_schema() {
        let connection = fixture().await;
        connection.execute("INSERT INTO activity_logs(id,user_id,user_name,user_role,user_identifier,action,entity_name,occurred_at) VALUES(101,1,'Admin','admin','admin@example.test','login','Login','2026-12-17 20:39:00'),(102,1,'Admin','admin','admin@example.test','login','Login','2026-12-18 16:59:59'),(103,1,'Admin','admin','admin@example.test','login','Login','2026-12-18T17:00:00Z')", ()).await.unwrap();
        async fn ids(connection: &libsql::Connection, start: &str, end: &str) -> Vec<i64> {
            let filters = HashMap::from([(String::from("startDate"), start.into()), (String::from("endDate"), end.into())]);
            let (date_sql, values, _, _) = activity_time_filter(Lang::Id, &filters).unwrap();
            let mut rows = connection.query(&format!("SELECT id FROM activity_logs al WHERE 1=1{date_sql} ORDER BY id"), values).await.unwrap();
            let mut result = Vec::new();
            while let Some(row) = rows.next().await.unwrap() { result.push(get_i64(&row, 0)); }
            result
        }
        assert_eq!(ids(&connection, "2026-12-18", "2026-12-18").await, vec![101, 102]);
        assert_eq!(ids(&connection, "2026-12-17", "2026-12-17").await, Vec::<i64>::new());
    }

    #[tokio::test]
    async fn achievement_query_filters_sorts_and_paginates_against_migration_schema() {
        let connection = fixture().await;
        let mut filters = HashMap::new();
        filters.insert("search".into(), "Juara".into());
        filters.insert("category".into(), "Kompetisi".into());
        filters.insert("year".into(), "2024".into());
        filters.insert("studyProgram".into(), "Teknik Informatika".into());
        let (where_sql, values) = achievement_filter(&filters);
        let base = " FROM student_achievements a JOIN users u ON u.id=a.user_id LEFT JOIN student_profiles p ON p.user_id=a.user_id ";
        let mut count = connection.query(&format!("SELECT COUNT(*){base}WHERE {where_sql}"), values.clone()).await.unwrap();
        assert_eq!(get_i64(&count.next().await.unwrap().unwrap(), 0), 1);
        let mut page_values = values;
        page_values.extend([DbValue::Integer(1), DbValue::Integer(0)]);
        let mut rows = connection.query(&format!("SELECT a.id,a.activity_date{base}WHERE {where_sql} ORDER BY a.activity_date DESC,a.id DESC LIMIT ? OFFSET ?"), page_values).await.unwrap();
        assert_eq!(get_text(&rows.next().await.unwrap().unwrap(), 1), "2024-05-01");

        filters.clear();
        filters.insert("sort".into(), "oldest".into());
        let (where_sql, values) = achievement_filter(&filters);
        let mut page_values = values;
        page_values.extend([DbValue::Integer(2), DbValue::Integer(1)]);
        let mut rows = connection.query(&format!("SELECT a.activity_date{base}WHERE {where_sql} ORDER BY a.activity_date ASC,a.id ASC LIMIT ? OFFSET ?"), page_values).await.unwrap();
        assert_eq!(get_text(&rows.next().await.unwrap().unwrap(), 0), "2023-04-01");
    }

    #[tokio::test]
    async fn reports_all_returns_all_filtered_rows_over_http() {
        use axum::{
            body::{to_bytes, Body},
            http::Request,
        };
        use jsonwebtoken::{encode, EncodingKey, Header};
        use std::sync::Arc;
        use tower::ServiceExt;

        const SECRET: &str = "portfolio-test-secret";
        std::env::set_var("JWT_SECRET", SECRET);

        let path = std::env::temp_dir().join(format!(
            "portfolio-reports-all-test-{}.db",
            std::process::id()
        ));
        let _ = std::fs::remove_file(&path);
        let database = Builder::new_local(&path).build().await.unwrap();
        crate::db::migrate(&database).await.unwrap();
        let connection = database.connect().unwrap();
        connection.execute("INSERT INTO users(id,name,nim,email,password_hash,role) VALUES(1,'Admin',NULL,'admin@example.test','x','admin'),(2,'Ani','1001','ani@example.test','x','mahasiswa')", ()).await.unwrap();
        connection.execute("INSERT INTO student_profiles(user_id,study_program) VALUES(2,'Teknik Informatika')", ()).await.unwrap();
        for index in 0..12 {
            let category = if index < 7 { "Kompetisi" } else { "Penelitian" };
            let status = if index % 2 == 0 { "Verified" } else { "Pending" };
            connection.execute(
                "INSERT INTO student_achievements(user_id,name,category,level,organizer,activity_date,award,status) VALUES(2,?,?,?,?,?,?,?)",
                libsql::params![
                    format!("Prestasi {index:02}"),
                    category,
                    "Nasional",
                    "Kampus",
                    format!("2024-01-{:02}", index + 1),
                    "Penghargaan",
                    status,
                ],
            ).await.unwrap();
        }

        let state = AppState {
            database: Arc::new(database),
            jwt_secret: SECRET.into(),
        };
        drop(connection);

        let token = encode(
            &Header::default(),
            &crate::auth::Claims {
                sub: 1,
                role: "admin".into(),
                exp: (chrono::Utc::now() + Duration::hours(1)).timestamp() as usize,
            },
            &EncodingKey::from_secret(SECRET.as_bytes()),
        )
        .unwrap();

        async fn get_json(state: AppState, path: &str, token: &str) -> (StatusCode, Value) {
            let request = Request::builder()
                .uri(path)
                .header("cookie", format!("portfolio_session={token}"))
                .body(Body::empty())
                .unwrap();
            let response = routes().with_state(state).oneshot(request).await.unwrap();
            let status = response.status();
            let bytes = to_bytes(response.into_body(), usize::MAX).await.unwrap();
            (status, serde_json::from_slice(&bytes).unwrap())
        }

        let (status, all) = get_json(state.clone(), "/api/admin/reports/all", &token).await;
        assert_eq!(status, StatusCode::OK);
        assert_eq!(all["total"], 12);
        assert_eq!(all["items"].as_array().unwrap().len(), 12);
        assert_eq!(all["pageSize"], 12);
        assert_eq!(all["pages"], 1);

        let (status, paginated) = get_json(state.clone(), "/api/admin/reports", &token).await;
        assert_eq!(status, StatusCode::OK);
        assert_eq!(paginated["total"], 12);
        assert_eq!(paginated["items"].as_array().unwrap().len(), 10);

        let filtered_path = "/api/admin/reports/all?program=Teknik%20Informatika&category=Kompetisi&year=2024&startDate=2024-01-01&endDate=2024-12-31";
        let (status, filtered) = get_json(state.clone(), filtered_path, &token).await;
        assert_eq!(status, StatusCode::OK);
        assert_eq!(filtered["total"], 7);
        assert_eq!(filtered["items"].as_array().unwrap().len(), 7);

        drop(state);
        let _ = std::fs::remove_file(path);
    }
}

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/api/admin/dashboard", get(dashboard))
        .route("/api/admin/students", get(students))
        .route("/api/admin/achievements", get(admin_achievements))
        .route(
            "/api/admin/achievements/{id}",
            get(admin_achievement_detail),
        )
        .route("/api/admin/students/{id}", get(student_detail))
        .route("/api/admin/verification", get(verification))
        .route(
            "/api/admin/verification/{id}",
            get(verification_detail).patch(verify_achievement),
        )
        .route("/api/admin/organizations", get(organizations))
        .route("/api/admin/organizations/{id}", get(organization_detail))
        .route("/api/admin/trainings", get(trainings))
        .route("/api/admin/trainings/{id}", get(training_detail))
        .route(
            "/api/admin/favorites",
            get(admin_favorites).post(admin_favorite_add),
        )
        .route(
            "/api/admin/favorites/discover",
            get(admin_favorites_discover),
        )
        .route("/api/admin/favorites/{id}", delete(admin_favorite_delete))
        .route("/api/admin/reports", get(reports))
        .route("/api/admin/reports/all", get(reports_all))
        .route("/api/admin/activity", get(activity))
        .route(
            "/api/admin/activity/{id}",
            get(activity_detail).delete(activity_delete),
        )
        .route("/api/admin/settings", get(settings))
        .route("/api/admin/settings/preferences", put(preferences))
        .route("/api/admin/settings/password", put(password))
}
