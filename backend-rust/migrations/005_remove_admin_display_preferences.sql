PRAGMA foreign_keys = OFF;
CREATE TABLE admin_account_preferences_new (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  language TEXT NOT NULL DEFAULT 'id' CHECK(language IN ('id','en')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
INSERT INTO admin_account_preferences_new(user_id,language,updated_at)
SELECT user_id,language,updated_at FROM admin_account_preferences;
DROP TABLE admin_account_preferences;
ALTER TABLE admin_account_preferences_new RENAME TO admin_account_preferences;
PRAGMA foreign_keys = ON;
PRAGMA foreign_key_check;
