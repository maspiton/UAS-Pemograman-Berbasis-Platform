# -*- coding: utf-8 -*-
"""Generate the ERD for Gambar 3.1 (backend-rust/migrations/001-005).

Output: docs/submission/assets/erd-student-portfolio.svg
Rendered to PNG with headless Chrome at 2x device scale.
"""
from html import escape

# ---- geometry ----
W, H = 1155, 1355
CARD_W = 275
GUTTER = 130
FIELD_H = 18
HEAD_H = 36
NOTE_H = 16
AX = 40
BX = AX + CARD_W + GUTTER          # 445
CX = BX + CARD_W + GUTTER          # 850
LBUS = AX + CARD_W + GUTTER // 2   # 380
RBUS = BX + CARD_W + GUTTER // 2   # 755
TOP = 64
GAP = 16

NAVY = "#1E3A8A"
INK = "#111827"
MUTED = "#4B5563"
PK_BG = "#FFF7DC"
PURPLE = "#7C3AED"
FONT = "Segoe UI, Arial, sans-serif"
MONO = "Consolas, 'Cascadia Mono', 'DejaVu Sans Mono', monospace"

out = []


def add(s):
    out.append(s)


def card(x, y, title, rows, note=None):
    h = HEAD_H + FIELD_H * len(rows) + (NOTE_H + 4 if note else 0) + 6
    add(f'<rect x="{x}" y="{y}" width="{CARD_W}" height="{h}" rx="4" fill="#FFFFFF" '
        f'stroke="{NAVY}" stroke-width="2"/>')
    add(f'<path d="M{x+2} {y+HEAD_H} V{y+4} a4 4 0 0 1 4 -4 H{x+CARD_W-6} a4 4 0 0 1 4 4 V{y+HEAD_H} Z" fill="{NAVY}"/>')
    add(f'<text x="{x+11}" y="{y+23}" font-family="{FONT}" font-size="16" font-weight="700" '
        f'fill="#FFFFFF">{escape(title)}</text>')
    cy = y + HEAD_H
    for i, (name, typ, flags) in enumerate(rows):
        ry = cy + i * FIELD_H
        if "PK" in flags:
            add(f'<rect x="{x+2}" y="{ry}" width="{CARD_W-4}" height="{FIELD_H}" fill="{PK_BG}"/>')
        add(f'<line x1="{x+2}" y1="{ry}" x2="{x+CARD_W-2}" y2="{ry}" stroke="#E5E7EB" stroke-width="0.8"/>')
        add(f'<text x="{x+10}" y="{ry+13}" font-family="{MONO}" font-size="14" fill="{INK}">{escape(name)}</text>')
        fw = len(flags) * 7.8 + (6 if flags else 0)
        if flags:
            colour = "#0F766E" if "FK" in flags else NAVY
            add(f'<text x="{x+CARD_W-10}" y="{ry+13}" text-anchor="end" font-family="{MONO}" '
                f'font-size="12.5" font-weight="700" fill="{colour}">{escape(flags)}</text>')
        add(f'<text x="{x+CARD_W-10-fw}" y="{ry+13}" text-anchor="end" font-family="{MONO}" '
            f'font-size="12.5" fill="{MUTED}">{escape(typ)}</text>')
    if note:
        add(f'<text x="{x+10}" y="{cy+len(rows)*FIELD_H+14}" font-family="{FONT}" font-size="11" '
            f'font-style="italic" fill="#6B7280">{escape(note)}</text>')
    return y + h


def chip(x, y, text, anchor="start"):
    w = len(text) * 6.1 + 8
    x0 = x - w if anchor == "end" else x
    add(f'<rect x="{x0}" y="{y-11}" width="{w}" height="15" rx="2" fill="#FFFFFF" '
        f'stroke="#CBD5E1" stroke-width="0.7"/>')
    add(f'<text x="{x0+4}" y="{y}" font-family="{FONT}" font-size="11" font-weight="700" '
        f'fill="{NAVY}">{escape(text)}</text>')


def line(pts, color=NAVY, width=1.8, dash=None):
    points = " ".join(f"{px},{py}" for px, py in pts)
    d = f' stroke-dasharray="{dash}"' if dash else ""
    add(f'<polyline points="{points}" fill="none" stroke="{color}" stroke-width="{width}"{d} '
        f'stroke-linejoin="round"/>')


# ---------------- left column: tables owned by users 1:N / 1:0..1 ----------------
profiles = [
    ("user_id", "INTEGER", "PK,FK"), ("study_program", "TEXT", ""), ("faculty", "TEXT", ""),
    ("phone", "TEXT", ""), ("address", "TEXT", ""), ("bio", "TEXT", ""), ("photo", "TEXT", ""),
]
achievements = [
    ("id", "INTEGER", "PK"), ("user_id", "INTEGER", "FK"), ("name", "TEXT", ""),
    ("category", "TEXT", ""), ("level", "TEXT", ""), ("organizer", "TEXT", ""),
    ("activity_date", "TEXT", ""), ("award", "TEXT", ""), ("description", "TEXT", ""),
    ("certificate", "TEXT (JSON)", ""), ("photos", "TEXT (JSON)", ""), ("status", "TEXT", ""),
    ("rejection_reason", "TEXT", ""), ("created_at", "TEXT", ""), ("updated_at", "TEXT", ""),
]
organizations = [
    ("id", "INTEGER", "PK"), ("user_id", "INTEGER", "FK"), ("organization_name", "TEXT", ""),
    ("position", "TEXT", ""), ("start_date", "TEXT", ""), ("end_date", "TEXT", ""),
    ("description", "TEXT", ""), ("documentation", "TEXT (JSON)", ""),
    ("created_at", "TEXT", ""), ("updated_at", "TEXT", ""),
]
trainings = [
    ("id", "INTEGER", "PK"), ("user_id", "INTEGER", "FK"), ("name", "TEXT", ""),
    ("organizer", "TEXT", ""), ("type", "TEXT", ""), ("activity_date", "TEXT", ""),
    ("description", "TEXT", ""), ("certificate", "TEXT (JSON)", ""),
    ("created_at", "TEXT", ""), ("updated_at", "TEXT", ""),
]
notifications = [
    ("id", "INTEGER", "PK"), ("user_id", "INTEGER", "FK"), ("achievement_name", "TEXT", ""),
    ("category", "TEXT", ""), ("previous_status", "TEXT", ""), ("status", "TEXT", ""),
    ("rejection_reason", "TEXT", ""), ("read_at", "TEXT", ""), ("created_at", "TEXT", ""),
]

y = TOP
prof_top = y
prof_bot = card(AX, y, "student_profiles", profiles)
prof_mid = prof_top + HEAD_H + FIELD_H // 2 + 4
y = prof_bot + GAP
ach_top = y
ach_bot = card(AX, y, "student_achievements", achievements)
ach_mid = ach_top + HEAD_H + FIELD_H // 2 + 4
y = ach_bot + GAP
org_top = y
org_bot = card(AX, y, "student_organizations", organizations)
org_mid = org_top + HEAD_H + FIELD_H // 2 + 4
y = org_bot + GAP
trn_top = y
trn_bot = card(AX, y, "student_trainings", trainings)
trn_mid = trn_top + HEAD_H + FIELD_H // 2 + 4
y = trn_bot + GAP
ntf_top = y
ntf_bot = card(AX, y, "student_notifications", notifications)
ntf_mid = ntf_top + HEAD_H + FIELD_H // 2 + 4

# ---------------- center column: users + standalone tables ----------------
users_bot = card(BX, TOP, "users", [
    ("id", "INTEGER", "PK"), ("name", "TEXT", ""), ("nim", "TEXT", "UQ"),
    ("email", "TEXT", "UQ"), ("password_hash", "TEXT", ""), ("role", "TEXT", ""),
    ("created_at", "TEXT", ""), ("updated_at", "TEXT", ""),
])
card(BX, 400, "activity_logs", [
    ("id", "INTEGER", "PK"), ("user_id", "INTEGER NULL, tanpa FK", ""), ("user_name", "TEXT", ""),
    ("user_role", "TEXT", ""), ("user_identifier", "TEXT", ""), ("action", "TEXT", ""),
    ("entity_id", "INTEGER", ""), ("entity_name", "TEXT", ""),
    ("before_data", "TEXT (JSON)", ""), ("after_data", "TEXT (JSON)", ""),
    ("occurred_at", "TEXT", ""), ("hidden_at", "TEXT", ""), ("hidden_by", "INTEGER", ""),
], note="tabel audit mandiri tanpa relasi ke users")
card(BX, 890, "schema_migrations", [
    ("version", "TEXT", "PK"), ("applied_at", "TEXT", ""),
], note="dikelola migration runner; tanpa relasi")

# ---------------- right column ----------------
y = TOP
set_top = y
set_bot = card(CX, y, "student_portfolio_settings", [
    ("user_id", "INTEGER", "PK,FK"), ("visibility", "TEXT", ""), ("updated_at", "TEXT", ""),
])
set_mid = set_top + HEAD_H + FIELD_H // 2
y = set_bot + GAP
ses_top = y
ses_bot = card(CX, y, "sessions", [
    ("id", "INTEGER", "PK"), ("user_id", "INTEGER", "FK"), ("token_hash", "TEXT", "UQ"),
    ("expires_at", "TEXT", ""), ("created_at", "TEXT", ""),
], note="historis; auth aktif memakai JWT")
ses_mid = ses_top + HEAD_H + FIELD_H // 2 + 4
y = ses_bot + GAP
pwr_top = y
pwr_bot = card(CX, y, "password_resets", [
    ("id", "INTEGER", "PK"), ("user_id", "INTEGER", "UQ,FK"), ("token_hash", "TEXT", "UQ"),
    ("expires_at", "TEXT", ""), ("created_at", "TEXT", ""),
])
pwr_mid = pwr_top + HEAD_H + FIELD_H // 2
y = pwr_bot + GAP
acc_top = y
acc_bot = card(CX, y, "student_account_preferences", [
    ("user_id", "INTEGER", "PK,FK"), ("language", "TEXT", ""), ("updated_at", "TEXT", ""),
])
acc_mid = acc_top + HEAD_H + FIELD_H // 2
y = acc_bot + GAP
adm_top = y
adm_bot = card(CX, y, "admin_account_preferences", [
    ("user_id", "INTEGER", "PK,FK"), ("language", "TEXT", ""), ("updated_at", "TEXT", ""),
])
adm_mid = adm_top + HEAD_H + FIELD_H // 2
y = adm_bot + GAP
fav_top = y
fav_bot = card(CX, y, "student_portfolio_favorites", [
    ("student_id", "INTEGER", "PK,FK"), ("portfolio_owner_id", "INTEGER", "PK,FK"),
    ("created_at", "TEXT", ""),
])
fav_row1 = fav_top + HEAD_H + FIELD_H // 2
fav_row2 = fav_row1 + FIELD_H

# ---------------- connectors ----------------
UY = TOP + 26  # bus entry height on users

# left bus
line([(BX, UY), (LBUS, UY), (LBUS, ntf_mid)])
for mid, label in ((prof_mid, "1 : 0..1"), (ach_mid, "1 : N"), (org_mid, "1 : N"),
                   (trn_mid, "1 : N"), (ntf_mid, "1 : N")):
    line([(LBUS, mid), (AX + CARD_W, mid)])
    add(f'<circle cx="{LBUS}" cy="{mid}" r="3.2" fill="{NAVY}"/>')
    chip(LBUS - 6, mid - 7, label, anchor="end")

# right bus
line([(BX + CARD_W, UY), (RBUS, UY), (RBUS, fav_row2)])
for mid, label in ((set_mid, "1 : 0..1"), (ses_mid, "1 : N"), (pwr_mid, "1 : 0..1"),
                   (acc_mid, "1 : 0..1"), (adm_mid, "1 : 0..1")):
    line([(RBUS, mid), (CX, mid)])
    add(f'<circle cx="{RBUS}" cy="{mid}" r="3.2" fill="{NAVY}"/>')
    chip(RBUS + 6, mid - 7, label)

# favorites: two FK branches
line([(RBUS, fav_row1), (CX, fav_row1)])
add(f'<circle cx="{RBUS}" cy="{fav_row1}" r="3.2" fill="{NAVY}"/>')
line([(RBUS, fav_row1), (RBUS, fav_row2), (CX, fav_row2)])
add(f'<circle cx="{RBUS}" cy="{fav_row2}" r="3.2" fill="{NAVY}"/>')
chip(RBUS - 6, fav_row1 - 7, "student_id  1 : N", anchor="end")
chip(RBUS - 6, fav_row2 + 12, "portfolio_owner_id  1 : N", anchor="end")

# trigger: student_achievements -> student_notifications (dashed purple)
tx = 20
ty = (ach_top + 170 + ntf_top + 50) / 2
line([(AX, ach_top + 170), (tx, ach_top + 170), (tx, ntf_top + 50), (AX, ntf_top + 50)],
     color=PURPLE, width=2.2, dash="7 5")
add(f'<rect x="{tx-10}" y="{ty-62}" width="19" height="124" fill="#FFFFFF"/>')
add(f'<text x="{tx-1}" y="{ty}" transform="rotate(-90 {tx-1} {ty})" text-anchor="middle" '
    f'font-family="{FONT}" font-size="11.5" font-weight="700" fill="{PURPLE}">trigger status</text>')

# ---------------- legend + footnote ----------------
ly = 1300
add(f'<line x1="40" y1="{ly-4}" x2="70" y2="{ly-4}" stroke="{NAVY}" stroke-width="2.2"/>')
add(f'<text x="77" y="{ly}" font-family="{FONT}" font-size="11.5" fill="{MUTED}">'
    f'relasi foreign key (ON DELETE CASCADE)</text>')
add(f'<line x1="335" y1="{ly-4}" x2="365" y2="{ly-4}" stroke="{PURPLE}" stroke-width="2.2" stroke-dasharray="7 5"/>')
add(f'<text x="372" y="{ly}" font-family="{FONT}" font-size="11.5" fill="{MUTED}">'
    f'trigger notifikasi status prestasi</text>')
add(f'<rect x="625" y="{ly-13}" width="16" height="12" fill="{PK_BG}" stroke="#D6C68A" stroke-width="0.8"/>')
add(f'<text x="647" y="{ly}" font-family="{FONT}" font-size="11.5" fill="{MUTED}">'
    f'baris primary key; PK/FK/UQ dan TEXT (JSON) ditandai pada kolom</text>')
add(f'<text x="40" y="{ly+26}" font-family="{FONT}" font-size="12" fill="{INK}">'
    f'Kolom lengkap, CHECK, UNIQUE, dan indeks dijelaskan pada Tabel 3.3–3.16. '
    f'Sumber: backend-rust/migrations/001–005.</text>')
add(f'<text x="40" y="{ly+44}" font-family="{FONT}" font-size="11" fill="{MUTED}">'
    f'13 tabel domain + schema_migrations; activity_logs dan schema_migrations digambar mandiri '
    f'tanpa garis foreign key.</text>')

svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">'
       f'<rect width="{W}" height="{H}" fill="#FFFFFF"/>' + "".join(out) + "</svg>")
with open("docs/submission/assets/erd-student-portfolio.svg", "w", encoding="utf-8") as f:
    f.write(svg)
print("svg ok", W, H, "| bottom left", ntf_bot, "| fav", fav_bot, "| schema bottom 984")
