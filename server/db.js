import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";

export function openDb(file = "data/comeback.db") {
  if (file !== ":memory:") mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, email TEXT, password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'member', created TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS invites (code TEXT PRIMARY KEY, role TEXT NOT NULL, used INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS entries (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
      kind TEXT NOT NULL, body TEXT NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
      parent_id INTEGER REFERENCES posts ON DELETE CASCADE, body TEXT NOT NULL, status TEXT NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS reports (post_id INTEGER NOT NULL REFERENCES posts ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, PRIMARY KEY (post_id, user_id));
    CREATE TABLE IF NOT EXISTS profiles (user_id INTEGER PRIMARY KEY REFERENCES users ON DELETE CASCADE,
      name TEXT NOT NULL, bio TEXT NOT NULL DEFAULT '', photo TEXT);
    CREATE TABLE IF NOT EXISTS reactions (post_id INTEGER NOT NULL REFERENCES posts ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, PRIMARY KEY (post_id, user_id));
    CREATE TABLE IF NOT EXISTS app_state (user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
      key TEXT NOT NULL, value TEXT NOT NULL, updated TEXT DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, key));
  `);
  const userColumns = db.prepare("PRAGMA table_info(users)").all().map((column) => column.name);
  if (!userColumns.includes("email")) db.exec("ALTER TABLE users ADD COLUMN email TEXT;");
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users(email) WHERE email IS NOT NULL;");
  const postColumns = db.prepare("PRAGMA table_info(posts)").all().map((column) => column.name);
  if (!postColumns.includes("image")) db.exec("ALTER TABLE posts ADD COLUMN image TEXT;");
  if (!postColumns.includes("repost_id")) db.exec("ALTER TABLE posts ADD COLUMN repost_id INTEGER REFERENCES posts ON DELETE SET NULL;");
  return db;
}
