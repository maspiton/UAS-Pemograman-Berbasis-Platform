-- Idempotent development seed. Passwords are bcrypt hashes; replace via SEED_* in later auth implementation.
INSERT OR IGNORE INTO users(id,name,nim,email,password_hash,role) VALUES
(1,'Administrator',NULL,'admin@example.com','$2b$12$LQv3c1yqBW2cYjJ7xJ5H4uJ8r1Jw5xQGQ9JrQ2xQYqQfQ0xQ0xQ0u','admin'),
(2,'Siti Aminah','2200012345','siti@example.com','$2b$12$LQv3c1yqBW2cYjJ7xJ5H4uJ8r1Jw5xQGQ9JrQ2xQYqQfQ0xQ0xQ0u','mahasiswa'),
(3,'Budi Santoso','2200012346','budi@example.com','$2b$12$LQv3c1yqBW2cYjJ7xJ5H4uJ8r1Jw5xQGQ9JrQ2xQYqQfQ0xQ0xQ0u','mahasiswa'),
(4,'Dewi Lestari','2200012347','dewi@example.com','$2b$12$LQv3c1yqBW2cYjJ7xJ5H4uJ8r1Jw5xQGQ9JrQ2xQYqQfQ0xQ0xQ0u','mahasiswa');
INSERT OR IGNORE INTO student_profiles(user_id,study_program,faculty,bio) VALUES (2,'Teknik Informatika','Fakultas Sains dan Teknologi','Mahasiswa Teknik Informatika'),(3,'Sistem Informasi','Fakultas Sains dan Teknologi','Mahasiswa Sistem Informasi'),(4,'Teknik Informatika','Fakultas Sains dan Teknologi','Mahasiswa Teknik Informatika');
INSERT OR IGNORE INTO student_portfolio_settings(user_id,visibility,updated_at) VALUES (2,'public',datetime('now')),(3,'public',datetime('now')),(4,'private',datetime('now'));
INSERT OR IGNORE INTO student_account_preferences(user_id) VALUES (2),(3),(4);
INSERT OR IGNORE INTO admin_account_preferences(user_id) VALUES (1);
INSERT OR IGNORE INTO student_achievements(id,user_id,name,category,level,organizer,activity_date,award,status) VALUES (1,2,'Olimpiade Sains','Akademik','Nasional','Universitas Contoh','2024-05-01','Juara 1','Pending'),(2,2,'Hackathon Nasional','Teknologi','Nasional','Komunitas IT','2023-08-12','Juara 2','Verified'),(3,3,'Lomba Seni','Seni','Regional','Kampus','2023-03-10','Finalis','Rejected');
INSERT OR IGNORE INTO student_organizations(id,user_id,organization_name,position,start_date,end_date) VALUES (1,2,'BEM Fakultas','Anggota','2023-01-01',NULL),(2,3,'Himpunan Mahasiswa','Ketua','2022-01-01','2023-12-31');
INSERT OR IGNORE INTO student_trainings(id,user_id,name,organizer,type,activity_date) VALUES (1,2,'Pelatihan Rust','Komunitas Rust','Pelatihan','2024-02-10'),(2,3,'Seminar Karier','CDC Kampus','Seminar','2023-09-20');
INSERT OR IGNORE INTO student_portfolio_favorites(student_id,portfolio_owner_id) VALUES (2,3),(4,2);
INSERT OR IGNORE INTO student_notifications(id,user_id,achievement_name,category,status,read_at) VALUES (1,2,'Hackathon Nasional','verified','Verified',datetime('now')),(2,3,'Lomba Seni','rejected','Rejected',NULL);
INSERT OR IGNORE INTO activity_logs(id,user_id,user_name,user_role,user_identifier,action,entity_id,entity_name) VALUES (1,1,'Administrator','admin','admin@example.com','login',NULL,'Login'),(2,2,'Siti Aminah','mahasiswa','2200012345','create',2,'Hackathon Nasional');
