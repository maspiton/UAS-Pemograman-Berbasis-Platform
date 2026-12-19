use crate::{
    auth::StudentUser,
    db::{get_i64, get_text, http_error, json_text, AppState},
    i18n::{t, Lang},
};
use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    routing::{delete, get, patch, put},
    Json, Router,
};
use bcrypt::{hash, verify, DEFAULT_COST};
use libsql::params;
use serde_json::{json, Value};
use std::collections::HashMap;
fn err(lang: Lang) -> (StatusCode, Json<Value>) {
    http_error(
        StatusCode::INTERNAL_SERVER_ERROR,
        t(lang, "Database tidak tersedia."),
    )
}
fn bad(lang: Lang, s: &'static str) -> (StatusCode, Json<Value>) {
    http_error(StatusCode::BAD_REQUEST, t(lang, s))
}
fn notfound(lang: Lang, s: &'static str) -> (StatusCode, Json<Value>) {
    http_error(StatusCode::NOT_FOUND, t(lang, s))
}
fn val(v: &Value, k: &str) -> String {
    v.get(k).and_then(Value::as_str).unwrap_or("").to_string()
}
fn normalize_faculty(value: &str) -> &str {
    if value == "Sains dan Teknologi" { "Fakultas Sains dan Teknologi" } else { value }
}
fn valid_academic_pair(faculty: &str, program: &str) -> bool {
    faculty == "Fakultas Sains dan Teknologi" && ["Agribisnis", "Matematika", "Fisika", "Kimia", "Biologi", "Sistem Informasi", "Teknik Informatika", "Teknik Pertambangan", "Magister Agribisnis", "Magister Teknologi Informasi"].contains(&program)
}
fn attachment(row: &libsql::Row, i: i32) -> Value {
    json_text(row.get::<String>(i).ok())
}
fn page_info(total: usize, page: usize, size: usize) -> Value {
    json!({"total":total,"page":page,"pages":total.div_ceil(size),"pageSize":size})
}

async fn record_activity(c: &libsql::Connection, user_id: i64, action: &str, entity_id: Option<i64>, entity_name: &str, before: Option<Value>, after: Option<Value>) {
    let mut q = match c.query("SELECT name,role,coalesce(nim,email,'') FROM users WHERE id=?", [user_id]).await { Ok(q) => q, Err(e) => { eprintln!("[activity-log] lookup failed: {e}"); return; } };
    let row = match q.next().await { Ok(Some(row)) => row, Ok(None) => return, Err(e) => { eprintln!("[activity-log] lookup failed: {e}"); return; } };
    let result = c.execute("INSERT INTO activity_logs(user_id,user_name,user_role,user_identifier,action,entity_id,entity_name,before_data,after_data) VALUES(?,?,?,?,?,?,?,?,?)", libsql::params![user_id, get_text(&row, 0), get_text(&row, 1), get_text(&row, 2), action, entity_id, entity_name, before.map(|v| v.to_string()), after.map(|v| v.to_string())]).await;
    if let Err(error) = result { eprintln!("[activity-log] failed to record {action}: {error}"); }
}
async fn profile(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| err(lang))?;
    let mut q = c.query("SELECT u.name,u.nim,u.email,p.study_program,p.faculty,p.phone,p.address,p.bio,p.photo FROM users u LEFT JOIN student_profiles p ON p.user_id=u.id WHERE u.id=?", [u.0.id]).await.map_err(|_| err(lang))?;
    let r = q
        .next()
        .await
        .map_err(|_| err(lang))?
        .ok_or_else(|| notfound(lang, "Profil tidak ditemukan."))?;
    Ok(Json(
        json!({"profile":{"name":get_text(&r,0),"nim":get_text(&r,1),"email":get_text(&r,2),"studyProgram":get_text(&r,3),"faculty":get_text(&r,4),"phone":get_text(&r,5),"address":get_text(&r,6),"bio":get_text(&r,7),"photo":get_text(&r,8)}}),
    ))
}
async fn profile_update(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
    Json(b): Json<Value>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let name = val(&b, "name");
    let nim = val(&b, "nim");
    let email = val(&b, "email").to_lowercase();
    let faculty = normalize_faculty(&val(&b, "faculty")).to_string();
    let study_program = val(&b, "studyProgram");
    if name.trim().is_empty() || nim.trim().is_empty() || !email.contains('@') || !valid_academic_pair(&faculty, &study_program) {
        return Err(bad(lang, "Fakultas dan program studi tidak valid."));
    }
    let c = s.connect().map_err(|_| err(lang))?;
    c.execute(
        "UPDATE users SET name=?,nim=?,email=?,updated_at=datetime('now') WHERE id=?",
        params![name.clone(), nim.clone(), email.clone(), u.0.id],
    )
    .await
    .map_err(|_| bad(lang, "Email atau NIM sudah digunakan."))?;
    c.execute("INSERT INTO student_profiles(user_id,study_program,faculty,phone,address,bio,photo) VALUES(?,?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET study_program=excluded.study_program,faculty=excluded.faculty,phone=excluded.phone,address=excluded.address,bio=excluded.bio,photo=excluded.photo",params![u.0.id,study_program.clone(),faculty,val(&b,"phone"),val(&b,"address"),val(&b,"bio"),val(&b,"photo")]).await.map_err(|_|err(lang))?;
    record_activity(&c, u.0.id, "update", Some(u.0.id), "Profil mahasiswa", None, Some(json!({"name": name, "nim": nim, "email": email, "studyProgram": study_program}))).await;
    profile(State(s), u, lang).await
}
async fn dashboard(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| err(lang))?;
    let mut a=c.query("SELECT id,name,LOWER(status),category,activity_date,updated_at,description FROM student_achievements WHERE user_id=? ORDER BY updated_at DESC",[u.0.id]).await.map_err(|_|err(lang))?;
    let (mut achievements, mut activities) = (vec![], vec![]);
    while let Some(r) = a.next().await.map_err(|_| err(lang))? {
        let status = get_text(&r, 2);
        let date = get_text(&r, 4);
        achievements.push(
            json!({"status":status,"year":date.get(..4).unwrap_or(""),"category":get_text(&r,3)}),
        );
        if activities.len() < 5 {
            activities.push(json!({"id":get_i64(&r,0),"title":get_text(&r,1),"status":status,"createdAt":get_text(&r,5),"description":get_text(&r,6)}));
        }
    }
    let count = |idx| achievements.iter().filter(|a| a["status"] == idx).count();
    let mut o = c
        .query(
            "SELECT COUNT(*) FROM student_organizations WHERE user_id=?",
            [u.0.id],
        )
        .await
        .map_err(|_| err(lang))?;
    let org = o
        .next()
        .await
        .map_err(|_| err(lang))?
        .and_then(|r| r.get::<i64>(0).ok())
        .unwrap_or(0);
    let mut tq = c
        .query(
            "SELECT COUNT(*) FROM student_trainings WHERE user_id=?",
            [u.0.id],
        )
        .await
        .map_err(|_| err(lang))?;
    let train = tq
        .next()
        .await
        .map_err(|_| err(lang))?
        .and_then(|r| r.get::<i64>(0).ok())
        .unwrap_or(0);
    let total = achievements.len();
    let mut years: HashMap<String, usize> = HashMap::new();
    let mut cats: HashMap<String, usize> = HashMap::new();
    for a in &achievements {
        *years
            .entry(a["year"].as_str().unwrap_or("").into())
            .or_default() += 1;
        *cats
            .entry(a["category"].as_str().unwrap_or("").into())
            .or_default() += 1;
    }
    Ok(Json(
        json!({"achievements":achievements,"organizations":org,"trainings":train,"activities":activities,"total":total,"verified":count("verified"),"pending":count("pending"),"rejected":count("rejected"),"years":years.into_iter().map(|(label,value)|json!({"label":label,"value":value})).collect::<Vec<_>>(),"categories":cats.into_iter().map(|(label,value)|json!({"label":label,"value":value})).collect::<Vec<_>>()}),
    ))
}
async fn achievement_list(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
    Query(f): Query<HashMap<String, String>>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| err(lang))?;
    let mut q=c.query("SELECT id,name,category,level,organizer,activity_date,award,description,status,rejection_reason,created_at,updated_at,certificate,photos FROM student_achievements WHERE user_id=? ORDER BY activity_date DESC,id DESC",[u.0.id]).await.map_err(|_|err(lang))?;
    let mut all = vec![];
    while let Some(r) = q.next().await.map_err(|_| err(lang))? {
        let name = get_text(&r, 1);
        let cat = get_text(&r, 2);
        let status = get_text(&r, 8);
        let date = get_text(&r, 5);
        let search = f.get("search").map(|x| x.to_lowercase());
        if search.as_ref().is_some_and(|x| {
            !format!("{name} {} {}", get_text(&r, 4), get_text(&r, 6))
                .to_lowercase()
                .contains(x)
        }) || f
            .get("category")
            .is_some_and(|x| !x.is_empty() && x != &cat)
            || f.get("status")
                .is_some_and(|x| !x.is_empty() && x != &status)
            || f.get("year")
                .is_some_and(|x| !x.is_empty() && !date.starts_with(x))
        {
            continue;
        }
        all.push(json!({"id":get_i64(&r,0),"name":name,"category":cat,"level":get_text(&r,3),"organizer":get_text(&r,4),"activityDate":date,"award":get_text(&r,6),"description":get_text(&r,7),"status":status,"rejectionReason":get_text(&r,9),"createdAt":get_text(&r,10),"updatedAt":get_text(&r,11),"certificate":attachment(&r,12),"photos":attachment(&r,13)}));
    }
    let mut count_query = c.query("SELECT COUNT(*), SUM(CASE WHEN status='Verified' THEN 1 ELSE 0 END), SUM(CASE WHEN status='Pending' THEN 1 ELSE 0 END), SUM(CASE WHEN status='Rejected' THEN 1 ELSE 0 END) FROM student_achievements WHERE user_id=?", [u.0.id]).await.map_err(|_| err(lang))?;
    let counts = count_query.next().await.map_err(|_| err(lang))?;
    let count = |index| {
        counts
            .as_ref()
            .and_then(|row| row.get::<i64>(index).ok())
            .unwrap_or(0)
    };
    let summary =
        json!({"total":count(0),"verified":count(1),"pending":count(2),"rejected":count(3)});
    let total = all.len();
    let size = f
        .get("pageSize")
        .or(f.get("limit"))
        .and_then(|x| x.parse().ok())
        .unwrap_or(8usize)
        .clamp(1, 100);
    let page = f
        .get("page")
        .and_then(|x| x.parse().ok())
        .unwrap_or(1usize)
        .max(1);
    let pages = total.div_ceil(size).max(1);
    let items: Vec<_> = all
        .into_iter()
        .skip((page.min(pages) - 1) * size)
        .take(size)
        .collect();
    let mut yq=c.query("SELECT DISTINCT substr(activity_date,1,4) FROM student_achievements WHERE user_id=? ORDER BY 1 DESC",[u.0.id]).await.map_err(|_|err(lang))?;
    let mut years = vec![];
    while let Some(r) = yq.next().await.map_err(|_| err(lang))? {
        years.push(r.get::<String>(0).unwrap_or_default())
    }
    Ok(Json(
        json!({"items":items,"total":total,"page":page.min(pages),"pages":pages,"pageSize":size,"pagination":page_info(total,page.min(pages),size),"summary":summary,"years":years}),
    ))
}
async fn achievement_detail(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
    Path(id): Path<i64>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| err(lang))?;
    let mut q=c.query("SELECT id,name,category,level,organizer,activity_date,award,description,status,rejection_reason,created_at,updated_at,certificate,photos FROM student_achievements WHERE user_id=? AND id=?",params![u.0.id,id]).await.map_err(|_|err(lang))?;
    let r = q
        .next()
        .await
        .map_err(|_| err(lang))?
        .ok_or_else(|| notfound(lang, "Prestasi tidak ditemukan."))?;
    Ok(Json(
        json!({"achievement":{"id":get_i64(&r,0),"name":get_text(&r,1),"category":get_text(&r,2),"level":get_text(&r,3),"organizer":get_text(&r,4),"activityDate":get_text(&r,5),"award":get_text(&r,6),"description":get_text(&r,7),"status":get_text(&r,8),"rejectionReason":get_text(&r,9),"createdAt":get_text(&r,10),"updatedAt":get_text(&r,11),"certificate":attachment(&r,12),"photos":attachment(&r,13)}}),
    ))
}
async fn achievement_save(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
    id: Option<Path<i64>>,
    Json(b): Json<Value>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    const C: [&str; 7] = [
        "Akademik",
        "Non-akademik",
        "Penelitian",
        "Kompetisi",
        "Organisasi",
        "Pelatihan",
        "Pengabdian masyarakat",
    ];
    let category = val(&b, "category");
    let level = val(&b, "level");
    if !C.contains(&category.as_str())
        || !["Universitas", "Regional", "Nasional", "Internasional"].contains(&level.as_str())
    {
        return Err(bad(lang, "Kategori atau tingkat prestasi tidak valid."));
    }
    let c = s.connect().map_err(|_| err(lang))?;
    let id = id.map(|p| p.0);
    let data = (
        val(&b, "name"),
        category,
        level,
        val(&b, "organizer"),
        val(&b, "activityDate"),
        val(&b, "award"),
        val(&b, "description"),
        b.get("certificate")
            .filter(|v| !v.is_null())
            .map(Value::to_string),
        b.get("photos").unwrap_or(&json!([])).to_string(),
    );
    if let Some(i) = id {
        c.execute("UPDATE student_achievements SET name=?,category=?,level=?,organizer=?,activity_date=?,award=?,description=?,certificate=?,photos=?,status='Pending',rejection_reason='',updated_at=datetime('now') WHERE user_id=? AND id=?",params![data.0.clone(),data.1.clone(),data.2.clone(),data.3.clone(),data.4.clone(),data.5.clone(),data.6.clone(),data.7.clone(),data.8.clone(),u.0.id,i]).await.map_err(|_|bad(lang, "Data prestasi tidak valid."))?;
        let changed = c
            .query("SELECT changes()", ())
            .await
            .map_err(|_| err(lang))?
            .next()
            .await
            .map_err(|_| err(lang))?
            .and_then(|r| r.get::<i64>(0).ok())
            .unwrap_or(0);
        if changed == 0 {
            return Err(notfound(lang, "Prestasi tidak ditemukan."));
        }
        record_activity(&c, u.0.id, "update", Some(i), "Prestasi", None, Some(json!({"name": data.0, "category": data.1, "activityDate": data.4}))).await;
        achievement_detail(State(s), u, lang, Path(i)).await
    } else {
        c.execute("INSERT INTO student_achievements(name,category,level,organizer,activity_date,award,description,certificate,photos,user_id) VALUES(?,?,?,?,?,?,?,?,?,?)",params![data.0.clone(),data.1.clone(),data.2.clone(),data.3.clone(),data.4.clone(),data.5.clone(),data.6.clone(),data.7.clone(),data.8.clone(),u.0.id]).await.map_err(|_|bad(lang, "Data prestasi tidak valid."))?;
        let target = c.last_insert_rowid();
        record_activity(&c, u.0.id, "create", Some(target), "Prestasi", None, Some(json!({"name": data.0, "category": data.1, "activityDate": data.4}))).await;
        achievement_detail(State(s), u, lang, Path(target)).await
    }
}
async fn achievement_create(
    s: State<AppState>,
    u: StudentUser,
    lang: Lang,
    b: Json<Value>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    achievement_save(s, u, lang, None, b).await
}
async fn achievement_update(
    s: State<AppState>,
    u: StudentUser,
    lang: Lang,
    id: Path<i64>,
    b: Json<Value>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    achievement_save(s, u, lang, Some(id), b).await
}
async fn achievement_delete(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
    Path(id): Path<i64>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| err(lang))?;
    c.execute("DELETE FROM student_notifications WHERE user_id=? AND achievement_name=(SELECT name FROM student_achievements WHERE id=? AND user_id=?)",params![u.0.id,id,u.0.id]).await.map_err(|_|err(lang))?;
    let mut name_query = c.query("SELECT name FROM student_achievements WHERE id=? AND user_id=?", params![id, u.0.id]).await.map_err(|_| err(lang))?;
    let name = name_query.next().await.map_err(|_| err(lang))?.map(|r| get_text(&r, 0)).unwrap_or_else(|| "Prestasi".into());
    let n = c
        .execute(
            "DELETE FROM student_achievements WHERE id=? AND user_id=?",
            params![id, u.0.id],
        )
        .await
        .map_err(|_| err(lang))?;
    if n == 0 {
        return Err(notfound(lang, "Prestasi tidak ditemukan."));
    }
    record_activity(&c, u.0.id, "delete", Some(id), "Prestasi", Some(json!({"name": name})), None).await;
    Ok(Json(json!({"message":t(lang,"Prestasi berhasil dihapus.")})))
}
async fn orgs(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
    Query(f): Query<HashMap<String, String>>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| err(lang))?;
    let mut q=c.query("SELECT id,organization_name,position,start_date,end_date,description,documentation,created_at,updated_at FROM student_organizations WHERE user_id=? ORDER BY start_date DESC,id DESC",[u.0.id]).await.map_err(|_|err(lang))?;
    let today = chrono::Utc::now().format("%Y-%m-%d").to_string();
    let mut all = vec![];
    while let Some(r) = q.next().await.map_err(|_| err(lang))? {
        let name = get_text(&r, 1);
        let pos = get_text(&r, 2);
        let end = r.get::<String>(4).ok();
        if f.get("search").is_some_and(|x| {
            !x.is_empty()
                && !format!("{name} {pos}")
                    .to_lowercase()
                    .contains(&x.to_lowercase())
        }) || f.get("period").is_some_and(|x| {
            x == "active" && end.as_ref().is_some_and(|e| e < &today)
                || x == "completed" && end.as_ref().is_none_or(|e| e >= &today)
        }) {
            continue;
        }
        all.push(json!({"id":get_i64(&r,0),"organizationName":name,"position":pos,"startDate":get_text(&r,3),"endDate":end,"description":get_text(&r,5),"documentation":attachment(&r,6),"hasDocumentation":!r.get::<String>(6).ok().is_none_or(|x|x=="null"),"createdAt":get_text(&r,7),"updatedAt":get_text(&r,8)}));
    }
    let total = all.len();
    let summary = json!({"total":total,"active":all.iter().filter(|x|x["endDate"].is_null()||x["endDate"].as_str().unwrap_or("")>=today.as_str()).count(),"completed":all.iter().filter(|x|x["endDate"].as_str().is_some_and(|e|e<today.as_str())).count()});
    let page = f
        .get("page")
        .and_then(|x| x.parse().ok())
        .unwrap_or(1usize)
        .max(1);
    let size = f
        .get("pageSize")
        .and_then(|x| x.parse().ok())
        .unwrap_or(8usize)
        .clamp(1, 100);
    let pages = total.div_ceil(size).max(1);
    let items: Vec<_> = all
        .into_iter()
        .skip((page.min(pages) - 1) * size)
        .take(size)
        .collect();
    Ok(Json(
        json!({"items":items,"total":total,"page":page.min(pages),"pages":pages,"pageSize":size,"pagination":page_info(total,page.min(pages),size),"summary":summary}),
    ))
}
async fn trainings(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
    Query(f): Query<HashMap<String, String>>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| err(lang))?;
    let mut q=c.query("SELECT id,name,organizer,type,activity_date,description,certificate,created_at,updated_at FROM student_trainings WHERE user_id=? ORDER BY activity_date DESC,id DESC",[u.0.id]).await.map_err(|_|err(lang))?;
    let today = chrono::Utc::now().format("%Y-%m-%d").to_string();
    let mut all = vec![];
    while let Some(r) = q.next().await.map_err(|_| err(lang))? {
        let name = get_text(&r, 1);
        let typ = get_text(&r, 3);
        let date = get_text(&r, 4);
        if f.get("search").is_some_and(|x| {
            !x.is_empty()
                && !format!("{name} {}", get_text(&r, 2))
                    .to_lowercase()
                    .contains(&x.to_lowercase())
        }) || f.get("type").is_some_and(|x| !x.is_empty() && x != &typ)
            || f.get("year")
                .is_some_and(|x| !x.is_empty() && !date.starts_with(x))
        {
            continue;
        }
        all.push(json!({"id":get_i64(&r,0),"name":name,"organizer":get_text(&r,2),"type":typ,"activityDate":date,"description":get_text(&r,5),"certificate":attachment(&r,6),"createdAt":get_text(&r,7),"updatedAt":get_text(&r,8),"upcoming":date>today}));
    }
    let total = all.len();
    let summary = json!({"total":total,"upcoming":all.iter().filter(|x|x["upcoming"]==true).count(),"attended":all.iter().filter(|x|x["upcoming"]==false).count()});
    let page = f
        .get("page")
        .and_then(|x| x.parse().ok())
        .unwrap_or(1usize)
        .max(1);
    let size = f
        .get("pageSize")
        .and_then(|x| x.parse().ok())
        .unwrap_or(8usize)
        .clamp(1, 100);
    let pages = total.div_ceil(size).max(1);
    let items: Vec<_> = all
        .into_iter()
        .skip((page.min(pages) - 1) * size)
        .take(size)
        .collect();
    Ok(Json(
        json!({"items":items,"total":total,"page":page.min(pages),"pages":pages,"pageSize":size,"pagination":page_info(total,page.min(pages),size),"summary":summary}),
    ))
}
async fn organization_detail(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
    Path(id): Path<i64>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| err(lang))?;
    let mut q=c.query("SELECT id,organization_name,position,start_date,end_date,description,documentation,created_at,updated_at FROM student_organizations WHERE user_id=? AND id=?",params![u.0.id,id]).await.map_err(|_|err(lang))?;
    let r = q
        .next()
        .await
        .map_err(|_| err(lang))?
        .ok_or_else(|| notfound(lang, "Pengalaman organisasi tidak ditemukan."))?;
    Ok(Json(
        json!({"organization":{"id":get_i64(&r,0),"organizationName":get_text(&r,1),"position":get_text(&r,2),"startDate":get_text(&r,3),"endDate":r.get::<String>(4).ok(),"description":get_text(&r,5),"documentation":attachment(&r,6),"createdAt":get_text(&r,7),"updatedAt":get_text(&r,8)}}),
    ))
}
async fn organization_save(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
    id: Option<Path<i64>>,
    Json(b): Json<Value>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let name = val(&b, "organizationName");
    let position = val(&b, "position");
    let start = val(&b, "startDate");
    let end = b
        .get("endDate")
        .and_then(Value::as_str)
        .filter(|x| !x.is_empty())
        .map(str::to_string);
    let description = val(&b, "description");
    if name.trim().len() < 3 || position.trim().len() < 2 || start.is_empty() {
        return Err(bad(lang, "Data organisasi tidak valid."));
    }
    let c = s.connect().map_err(|_| err(lang))?;
    let doc = b
        .get("documentation")
        .filter(|v| !v.is_null())
        .map(Value::to_string);
    let id = id.map(|x| x.0);
    let target = if let Some(i) = id {
        let changed = c.execute("UPDATE student_organizations SET organization_name=?,position=?,start_date=?,end_date=?,description=?,documentation=?,updated_at=datetime('now') WHERE user_id=? AND id=?",params![name.clone(),position.clone(),start,end,description,doc,u.0.id,i]).await.map_err(|_|bad(lang, "Data organisasi tidak valid."))?;
        if changed == 0 {
            return Err(notfound(lang, "Pengalaman organisasi tidak ditemukan."));
        }
        i
    } else {
        c.execute("INSERT INTO student_organizations(organization_name,position,start_date,end_date,description,documentation,user_id) VALUES(?,?,?,?,?,?,?)",params![name.clone(),position.clone(),start,end,description,doc,u.0.id]).await.map_err(|_|bad(lang, "Data organisasi tidak valid."))?;
        c.last_insert_rowid()
    };
    record_activity(&c, u.0.id, if id.is_some() { "update" } else { "create" }, Some(target), "Organisasi", None, Some(json!({"organizationName": name, "position": position}))).await;
    organization_detail(State(s), u, lang, Path(target)).await
}
async fn organization_create(
    s: State<AppState>,
    u: StudentUser,
    lang: Lang,
    b: Json<Value>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    organization_save(s, u, lang, None, b).await
}
async fn organization_update(
    s: State<AppState>,
    u: StudentUser,
    lang: Lang,
    id: Path<i64>,
    b: Json<Value>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    organization_save(s, u, lang, Some(id), b).await
}
async fn organization_delete(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
    Path(id): Path<i64>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| err(lang))?;
    let n = c.execute("DELETE FROM student_organizations WHERE user_id=? AND id=?", params![u.0.id, id]).await.map_err(|_| err(lang))?;
    if n == 0 { return Err(notfound(lang, "Pengalaman organisasi tidak ditemukan.")); }
    record_activity(&c, u.0.id, "delete", Some(id), "Organisasi", None, None).await;
    Ok(Json(json!({"message":t(lang,"Pengalaman organisasi berhasil dihapus.")})))
}
async fn training_detail(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
    Path(id): Path<i64>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| err(lang))?;
    let mut q=c.query("SELECT id,name,organizer,type,activity_date,description,certificate,created_at,updated_at FROM student_trainings WHERE user_id=? AND id=?",params![u.0.id,id]).await.map_err(|_|err(lang))?;
    let r = q
        .next()
        .await
        .map_err(|_| err(lang))?
        .ok_or_else(|| notfound(lang, "Kegiatan tidak ditemukan."))?;
    Ok(Json(
        json!({"training":{"id":get_i64(&r,0),"name":get_text(&r,1),"organizer":get_text(&r,2),"type":get_text(&r,3),"activityDate":get_text(&r,4),"description":get_text(&r,5),"certificate":attachment(&r,6),"createdAt":get_text(&r,7),"updatedAt":get_text(&r,8)}}),
    ))
}
async fn training_save(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
    id: Option<Path<i64>>,
    Json(b): Json<Value>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let name = val(&b, "name");
    let organizer = val(&b, "organizer");
    let typ = val(&b, "type");
    let date = val(&b, "activityDate");
    let description = val(&b, "description");
    if name.trim().len() < 3
        || organizer.trim().len() < 2
        || !["Pelatihan", "Seminar"].contains(&typ.as_str())
        || date.is_empty()
    {
        return Err(bad(lang, "Data kegiatan tidak valid."));
    }
    let c = s.connect().map_err(|_| err(lang))?;
    let cert = b
        .get("certificate")
        .filter(|v| !v.is_null())
        .map(Value::to_string);
    let id = id.map(|x| x.0);
    let target = if let Some(i) = id {
        if c.execute("UPDATE student_trainings SET name=?,organizer=?,type=?,activity_date=?,description=?,certificate=?,updated_at=datetime('now') WHERE user_id=? AND id=?",params![name.clone(),organizer.clone(),typ.clone(),date,description,cert,u.0.id,i]).await.map_err(|_|bad(lang, "Data kegiatan tidak valid."))?==0{return Err(notfound(lang, "Kegiatan tidak ditemukan."));}
        i
    } else {
        c.execute("INSERT INTO student_trainings(name,organizer,type,activity_date,description,certificate,user_id) VALUES(?,?,?,?,?,?,?)",params![name.clone(),organizer.clone(),typ.clone(),date,description,cert,u.0.id]).await.map_err(|_|bad(lang, "Data kegiatan tidak valid."))?;
        c.last_insert_rowid()
    };
    record_activity(&c, u.0.id, if id.is_some() { "update" } else { "create" }, Some(target), "Pelatihan/Seminar", None, Some(json!({"name": name, "type": typ, "organizer": organizer}))).await;
    training_detail(State(s), u, lang, Path(target)).await
}
async fn training_create(
    s: State<AppState>,
    u: StudentUser,
    lang: Lang,
    b: Json<Value>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    training_save(s, u, lang, None, b).await
}
async fn training_update(
    s: State<AppState>,
    u: StudentUser,
    lang: Lang,
    id: Path<i64>,
    b: Json<Value>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    training_save(s, u, lang, Some(id), b).await
}
async fn training_delete(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
    Path(id): Path<i64>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| err(lang))?;
    let n = c.execute("DELETE FROM student_trainings WHERE user_id=? AND id=?", params![u.0.id, id]).await.map_err(|_| err(lang))?;
    if n == 0 { return Err(notfound(lang, "Kegiatan tidak ditemukan.")); }
    record_activity(&c, u.0.id, "delete", Some(id), "Pelatihan/Seminar", None, None).await;
    Ok(Json(json!({"message":t(lang,"Kegiatan berhasil dihapus.")})))
}

async fn portfolio(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| err(lang))?;
    let mut q=c.query("SELECT u.name,u.nim,u.email,u.created_at,p.study_program,p.faculty,p.phone,p.address,p.bio,p.photo,COALESCE(v.visibility,'private') FROM users u LEFT JOIN student_profiles p ON p.user_id=u.id LEFT JOIN student_portfolio_settings v ON v.user_id=u.id WHERE u.id=?", [u.0.id]).await.map_err(|_|err(lang))?;
    let r = q.next().await.map_err(|_| err(lang))?.ok_or_else(|| err(lang))?;
    let profile = json!({"name":get_text(&r,0),"nim":get_text(&r,1),"email":get_text(&r,2),"createdAt":get_text(&r,3),"studyProgram":get_text(&r,4),"faculty":get_text(&r,5),"phone":get_text(&r,6),"address":get_text(&r,7),"bio":get_text(&r,8),"photo":get_text(&r,9)});
    let visibility = get_text(&r, 10);
    let student_id = u.0.id;
    let ach = achievement_list(
        State(s.clone()),
        StudentUser(crate::auth::AuthUser {
            id: student_id,
            role: "mahasiswa".into(),
        }),
        lang,
        Query(HashMap::new()),
    )
    .await?
    .0["items"]
        .clone();
    let org = orgs(
        State(s.clone()),
        StudentUser(crate::auth::AuthUser {
            id: student_id,
            role: "mahasiswa".into(),
        }),
        lang,
        Query(HashMap::new()),
    )
    .await?
    .0["items"]
        .clone();
    let train = trainings(
        State(s.clone()),
        StudentUser(crate::auth::AuthUser {
            id: student_id,
            role: "mahasiswa".into(),
        }),
        lang,
        Query(HashMap::new()),
    )
    .await?
    .0["items"]
        .clone();
    Ok(Json(
        json!({"profile":profile,"visibility":visibility,"achievements":ach.as_array().unwrap_or(&vec![]).iter().filter(|x|x["status"]=="Verified").cloned().collect::<Vec<_>>(),"organizations":org,"trainings":train}),
    ))
}
#[derive(serde::Deserialize)]
struct PageFilter {
    page: Option<usize>,
    search: Option<String>,
    category: Option<String>,
    read: Option<String>,
}
async fn notifications(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
    Query(f): Query<PageFilter>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| err(lang))?;
    let mut q=c.query("SELECT id,achievement_name,category,previous_status,status,rejection_reason,read_at,created_at FROM student_notifications WHERE user_id=? ORDER BY created_at DESC,id DESC",[u.0.id]).await.map_err(|_|err(lang))?;
    let mut all = vec![];
    while let Some(r) = q.next().await.map_err(|_| err(lang))? {
        let name = get_text(&r, 1);
        let cat = get_text(&r, 2);
        let read = r.get::<String>(6).ok();
        if f.search.as_ref().is_some_and(|x| {
            !format!("{name} {cat}")
                .to_lowercase()
                .contains(&x.to_lowercase())
        }) || f
            .category
            .as_ref()
            .is_some_and(|x| !x.is_empty() && x != &cat)
            || f.read
                .as_deref()
                .is_some_and(|x| x == "unread" && read.is_some() || x == "read" && read.is_none())
        {
            continue;
        }
        all.push(json!({"id":get_i64(&r,0),"achievementName":name,"category":cat,"previousStatus":r.get::<String>(3).ok(),"status":get_text(&r,4),"rejectionReason":get_text(&r,5),"readAt":read,"createdAt":get_text(&r,7)}));
    }
    let total = all.len();
    let unread = all.iter().filter(|x| x["readAt"].is_null()).count();
    let page = f.page.unwrap_or(1).max(1);
    let size = 10;
    let pages = total.div_ceil(size).max(1);
    let items: Vec<_> = all
        .into_iter()
        .skip((page.min(pages) - 1) * size)
        .take(size)
        .collect();
    Ok(Json(
        json!({"items":items,"summary":{"total":total,"unread":unread,"read":total-unread},"total":total,"page":page.min(pages),"pages":pages,"pagination":page_info(total,page.min(pages),size)}),
    ))
}
async fn notification_read(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
    Path(id): Path<i64>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| err(lang))?;
    c.execute("UPDATE student_notifications SET read_at=COALESCE(read_at,datetime('now')) WHERE id=? AND user_id=?",params![id,u.0.id]).await.map_err(|_|err(lang))?;
    let mut q=c.query("SELECT id,achievement_name,category,previous_status,status,rejection_reason,read_at,created_at FROM student_notifications WHERE id=? AND user_id=?",params![id,u.0.id]).await.map_err(|_|err(lang))?;
    let r = q
        .next()
        .await
        .map_err(|_| err(lang))?
        .ok_or_else(|| notfound(lang, "Notifikasi tidak ditemukan."))?;
    Ok(Json(
        json!({"notification":{"id":get_i64(&r,0),"achievementName":get_text(&r,1),"category":get_text(&r,2),"previousStatus":r.get::<String>(3).ok(),"status":get_text(&r,4),"rejectionReason":get_text(&r,5),"readAt":r.get::<String>(6).ok(),"createdAt":get_text(&r,7)}}),
    ))
}
async fn notification_all(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| err(lang))?;
    c.execute("UPDATE student_notifications SET read_at=datetime('now') WHERE user_id=? AND read_at IS NULL",[u.0.id]).await.map_err(|_|err(lang))?;
    Ok(Json(json!({"message":t(lang,"Notifikasi ditandai telah dibaca.")})))
}
async fn favorites(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
    Query(f): Query<HashMap<String, String>>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    favorite_query(s, u, f, false, lang).await
}
async fn discover(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
    Query(f): Query<HashMap<String, String>>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    favorite_query(s, u, f, true, lang).await
}
async fn favorite_query(
    s: AppState,
    u: StudentUser,
    f: HashMap<String, String>,
    discover: bool,
    lang: Lang,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| err(lang))?;
    let sql = if discover {
        "SELECT u.id,u.name,u.nim,COALESCE(p.study_program,''),COALESCE(p.photo,''),(SELECT COUNT(*) FROM student_achievements a WHERE a.user_id=u.id AND a.status='Verified'),EXISTS(SELECT 1 FROM student_portfolio_favorites f WHERE f.student_id=? AND f.portfolio_owner_id=u.id) FROM users u JOIN student_portfolio_settings v ON v.user_id=u.id LEFT JOIN student_profiles p ON p.user_id=u.id WHERE u.role='mahasiswa' AND u.id<>? AND v.visibility='public' ORDER BY u.name"
    } else {
        "SELECT u.id,u.name,u.nim,COALESCE(p.study_program,''),COALESCE(p.photo,''),(SELECT COUNT(*) FROM student_achievements a WHERE a.user_id=u.id AND a.status='Verified'),1 FROM student_portfolio_favorites f JOIN users u ON u.id=f.portfolio_owner_id JOIN student_portfolio_settings v ON v.user_id=u.id LEFT JOIN student_profiles p ON p.user_id=u.id WHERE f.student_id=? AND v.visibility='public' ORDER BY f.created_at DESC"
    };
    let mut q = if discover {
        c.query(sql, params![u.0.id, u.0.id]).await
    } else {
        c.query(sql, [u.0.id]).await
    }
    .map_err(|_| err(lang))?;
    let search = f.get("search").cloned().unwrap_or_default().to_lowercase();
    let program = f.get("studyProgram").cloned().unwrap_or_default();
    let mut items = vec![];
    while let Some(r) = q.next().await.map_err(|_| err(lang))? {
        let name = get_text(&r, 1);
        let nim = get_text(&r, 2);
        let study = get_text(&r, 3);
        if !name.to_lowercase().contains(&search) && !nim.to_lowercase().contains(&search)
            || !program.is_empty() && program != study
        {
            continue;
        }
        items.push(json!({"id":get_i64(&r,0),"name":name,"nim":nim,"studyProgram":study,"photo":get_text(&r,4),"verifiedAchievements":get_i64(&r,5),"isFavorite":r.get::<i64>(6).unwrap_or(0)!=0}));
    }
    let mut programs = items
        .iter()
        .filter_map(|i| i["studyProgram"].as_str())
        .filter(|x| !x.is_empty())
        .map(str::to_string)
        .collect::<Vec<_>>();
    programs.sort();
    programs.dedup();
    let mut total_query=c.query("SELECT COUNT(*) FROM student_portfolio_favorites f JOIN users u ON u.id=f.portfolio_owner_id JOIN student_portfolio_settings v ON v.user_id=u.id WHERE f.student_id=? AND u.role='mahasiswa' AND v.visibility='public'",[u.0.id]).await.map_err(|_|err(lang))?;
    let saved_total = total_query
        .next()
        .await
        .map_err(|_| err(lang))?
        .and_then(|r| r.get::<i64>(0).ok())
        .unwrap_or(0);
    Ok(Json(
        json!({"items":items,"programs":programs,"total":saved_total}),
    ))
}
async fn favorite_add(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
    Json(b): Json<Value>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| err(lang))?;
    let nim = val(&b, "nim");
    let mut q = c
        .query(
            "SELECT id FROM users WHERE nim=? AND role='mahasiswa' AND id<>?",
            params![nim, u.0.id],
        )
        .await
        .map_err(|_| err(lang))?;
    let r = q
        .next()
        .await
        .map_err(|_| err(lang))?
        .ok_or_else(|| notfound(lang, "Portofolio tidak tersedia untuk disimpan."))?;
    let id = get_i64(&r, 0);
    let mut v = c
        .query(
            "SELECT visibility FROM student_portfolio_settings WHERE user_id=?",
            [id],
        )
        .await
        .map_err(|_| err(lang))?;
    let row = v
        .next()
        .await
        .map_err(|_| err(lang))?
        .ok_or_else(|| notfound(lang, "Portofolio tidak tersedia."))?;
    let allow = get_text(&row, 0) == "public";
    if !allow {
        return Err(notfound(lang, "Portofolio tidak tersedia untuk disimpan."));
    }
    c.execute("INSERT INTO student_portfolio_favorites(student_id,portfolio_owner_id) VALUES(?,?) ON CONFLICT DO NOTHING",params![u.0.id,id]).await.map_err(|_|err(lang))?;
    Ok(Json(json!({"message":t(lang,"Portofolio berhasil disimpan.")})))
}
async fn favorite_delete(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
    Path(id): Path<i64>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| err(lang))?;
    if c.execute(
        "DELETE FROM student_portfolio_favorites WHERE student_id=? AND portfolio_owner_id=?",
        params![u.0.id, id],
    )
    .await
    .map_err(|_| err(lang))?
        == 0
    {
        return Err(notfound(lang, "Portofolio tidak ditemukan di daftar favorit."));
    }
    Ok(Json(json!({"message":t(lang,"Portofolio dihapus dari favorit.")})))
}
async fn settings(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let c = s.connect().map_err(|_| err(lang))?;
    let mut q=c.query("SELECT u.name,u.nim,u.email,u.created_at,COALESCE(p.study_program,''),COALESCE(a.language,'id'),COALESCE(v.visibility,'private') FROM users u LEFT JOIN student_profiles p ON p.user_id=u.id LEFT JOIN student_account_preferences a ON a.user_id=u.id LEFT JOIN student_portfolio_settings v ON v.user_id=u.id WHERE u.id=?",[u.0.id]).await.map_err(|_|err(lang))?;
    let r = q.next().await.map_err(|_| err(lang))?.ok_or_else(|| err(lang))?;
    Ok(Json(
        json!({"account":{"name":get_text(&r,0),"nim":get_text(&r,1),"email":get_text(&r,2),"createdAt":get_text(&r,3),"studyProgram":get_text(&r,4)},"preferences":{"language":get_text(&r,5),"visibility":get_text(&r,6)}}),
    ))
}
async fn preference(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
    Json(b): Json<Value>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let language = val(&b, "language");
    let vis = b
        .get("visibility")
        .and_then(Value::as_str)
        .unwrap_or("private");
    if !["id", "en"].contains(&language.as_str()) || !["private", "public"].contains(&vis)
    {
        return Err(bad(lang, "Preferensi tidak valid."));
    }
    let c = s.connect().map_err(|_| err(lang))?;
    c.execute("INSERT INTO student_account_preferences(user_id,language) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET language=excluded.language,updated_at=datetime('now')",params![u.0.id,language.clone()]).await.map_err(|_|err(lang))?;
    c.execute("INSERT INTO student_portfolio_settings(user_id,visibility) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET visibility=excluded.visibility,updated_at=datetime('now')",params![u.0.id,vis]).await.map_err(|_|err(lang))?;
    Ok(Json(
        json!({"preferences":{"language":language,"visibility":vis}}),
    ))
}
async fn password(
    State(s): State<AppState>,
    u: StudentUser,
    lang: Lang,
    Json(b): Json<Value>,
) -> Result<Json<Value>, (StatusCode, Json<Value>)> {
    let old = val(&b, "currentPassword");
    let new = val(&b, "newPassword");
    let confirm = val(&b, "confirmPassword");
    if new.len() < 8
        || new.len() > 72
        || !new.chars().any(char::is_alphabetic)
        || !new.chars().any(|c| c.is_ascii_digit())
        || new != confirm
    {
        return Err(bad(lang, "Kata sandi baru tidak valid."));
    }
    let c = s.connect().map_err(|_| err(lang))?;
    let mut q = c
        .query("SELECT password_hash FROM users WHERE id=?", [u.0.id])
        .await
        .map_err(|_| err(lang))?;
    let r = q.next().await.map_err(|_| err(lang))?.ok_or_else(|| err(lang))?;
    if !verify(old, &get_text(&r, 0)).unwrap_or(false) {
        return Err(bad(lang, "Kata sandi lama tidak sesuai."));
    }
    let h = hash(new, DEFAULT_COST).map_err(|_| err(lang))?;
    c.execute(
        "UPDATE users SET password_hash=?,updated_at=datetime('now') WHERE id=?",
        params![h, u.0.id],
    )
    .await
    .map_err(|_| err(lang))?;
    Ok(Json(json!({"message":t(lang,"Kata sandi berhasil diperbarui.")})))
}
#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::Arc;

    async fn test_state() -> AppState {
        let path = std::env::temp_dir().join(format!(
            "portfolio-visibility-student-{}-{}.db",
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
                "INSERT INTO users(id,name,nim,email,password_hash,role) VALUES (1,'Viewer','VIEW1','viewer@test.local','x','mahasiswa'),(2,'Public Owner','PUB1','pub@test.local','x','mahasiswa'),(3,'Private Owner','PRIV1','priv@test.local','x','mahasiswa')",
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
                "INSERT INTO student_portfolio_settings(user_id,visibility) VALUES (1,'public'),(2,'public'),(3,'private')",
                (),
            )
            .await
            .unwrap();
        connection
            .execute(
                "INSERT INTO student_portfolio_favorites(student_id,portfolio_owner_id) VALUES (1,2),(1,3)",
                (),
            )
            .await
            .unwrap();
        AppState {
            database: Arc::new(database),
            jwt_secret: "test-secret".into(),
        }
    }

    fn viewer() -> StudentUser {
        StudentUser(crate::auth::AuthUser {
            id: 1,
            role: "mahasiswa".into(),
        })
    }

    #[tokio::test]
    async fn saved_and_discover_lists_hide_private_portfolios() {
        let state = test_state().await;

        let saved = favorite_query(state.clone(), viewer(), HashMap::new(), false, Lang::Id)
            .await
            .unwrap();
        let saved_items = saved.0["items"].as_array().unwrap();
        assert_eq!(saved_items.len(), 1);
        assert_eq!(saved_items[0]["nim"], "PUB1");
        assert_eq!(saved.0["total"], 1);

        let discover = favorite_query(state.clone(), viewer(), HashMap::new(), true, Lang::Id)
            .await
            .unwrap();
        let discovered = discover.0["items"].as_array().unwrap();
        assert!(discovered.iter().any(|item| item["nim"] == "PUB1"));
        assert!(discovered.iter().all(|item| item["nim"] != "PRIV1"));
    }

    #[tokio::test]
    async fn bookmarking_private_portfolio_is_rejected() {
        let state = test_state().await;
        let result = favorite_add(State(state), viewer(), Lang::Id, Json(json!({"nim": "PRIV1"}))).await;
        assert_eq!(result.unwrap_err().0, StatusCode::NOT_FOUND);
    }
}
pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/api/student/profile", get(profile).put(profile_update))
        .route("/api/student/dashboard", get(dashboard))
        .route(
            "/api/student/achievements",
            get(achievement_list).post(achievement_create),
        )
        .route(
            "/api/student/achievements/{id}",
            get(achievement_detail)
                .put(achievement_update)
                .delete(achievement_delete),
        )
        .route(
            "/api/student/organizations",
            get(orgs).post(organization_create),
        )
        .route(
            "/api/student/organizations/{id}",
            get(organization_detail)
                .put(organization_update)
                .delete(organization_delete),
        )
        .route(
            "/api/student/trainings",
            get(trainings).post(training_create),
        )
        .route(
            "/api/student/trainings/{id}",
            get(training_detail)
                .put(training_update)
                .delete(training_delete),
        )
        .route("/api/student/portfolio", get(portfolio))
        .route("/api/student/notifications", get(notifications))
        .route(
            "/api/student/notifications/{id}/read",
            patch(notification_read),
        )
        .route(
            "/api/student/notifications/read-all",
            patch(notification_all),
        )
        .route("/api/student/favorites", get(favorites).post(favorite_add))
        .route("/api/student/favorites/discover", get(discover))
        .route("/api/student/favorites/{nim}", delete(favorite_delete))
        .route("/api/student/settings", get(settings))
        .route("/api/student/settings/preferences", put(preference))
        .route("/api/student/settings/password", put(password))
}
