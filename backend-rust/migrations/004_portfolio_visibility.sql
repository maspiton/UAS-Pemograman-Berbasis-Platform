PRAGMA foreign_keys = OFF;

DROP TABLE IF EXISTS student_portfolio_settings_new;
CREATE TABLE student_portfolio_settings_new (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  visibility TEXT NOT NULL DEFAULT 'private' CHECK(visibility IN ('private','public')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
INSERT INTO student_portfolio_settings_new(user_id, visibility, updated_at)
SELECT user_id,
       CASE WHEN visibility = 'public' THEN 'public' ELSE 'private' END,
       updated_at
FROM student_portfolio_settings;
DROP TABLE student_portfolio_settings;
ALTER TABLE student_portfolio_settings_new RENAME TO student_portfolio_settings;

PRAGMA foreign_keys = ON;
