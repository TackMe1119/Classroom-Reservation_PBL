import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import fs from "fs";
import path from "path";

// Next.js の HMR でモジュールが再評価されても接続を使い回す
const globalForDb = globalThis as unknown as { __db?: Database.Database };

export function getDb(): Database.Database {
  if (globalForDb.__db) return globalForDb.__db;

  const dataDir = process.env.DATA_DIR || path.join(process.cwd(), "data");
  fs.mkdirSync(dataDir, { recursive: true });

  const db = new Database(path.join(dataDir, "app.db"));
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  migrate(db);
  seed(db);

  globalForDb.__db = db;
  return db;
}

function migrate(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS organizations (
      id INTEGER PRIMARY KEY,
      login_id TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
      is_first_login INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS buildings (
      id INTEGER PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS classrooms (
      id INTEGER PRIMARY KEY,
      building_id INTEGER NOT NULL REFERENCES buildings(id),
      floor INTEGER NOT NULL,
      room_number TEXT NOT NULL,
      room_name TEXT,
      capacity INTEGER NOT NULL,
      seat_type TEXT,
      is_usable INTEGER NOT NULL DEFAULT 1,
      UNIQUE (building_id, room_number)
    );

    -- 完全先着制の核心:
    -- (classroom_id, date) の UNIQUE 制約により、同時にリクエストが来ても
    -- 二重予約はデータベースのレベルで不可能。
    CREATE TABLE IF NOT EXISTS reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      organization_id INTEGER NOT NULL REFERENCES organizations(id),
      classroom_id INTEGER NOT NULL REFERENCES classrooms(id),
      date TEXT NOT NULL,
      purpose TEXT NOT NULL,
      participants INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (classroom_id, date)
    );

    CREATE INDEX IF NOT EXISTS idx_reservations_org_date
      ON reservations (organization_id, date);

    CREATE TABLE IF NOT EXISTS classroom_closures (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      classroom_id INTEGER NOT NULL REFERENCES classrooms(id),
      date TEXT NOT NULL,
      restriction_type TEXT NOT NULL CHECK (restriction_type IN ('closed', 'no-sound')),
      reason TEXT,
      created_by INTEGER NOT NULL REFERENCES organizations(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (classroom_id, date)
    );

    CREATE TABLE IF NOT EXISTS system_notices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      body TEXT NOT NULL,
      updated_by INTEGER NOT NULL REFERENCES organizations(id),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

function seed(db: Database.Database) {
  const orgCount = db
    .prepare("SELECT COUNT(*) AS c FROM organizations")
    .get() as { c: number };
  if (orgCount.c > 0) return;

  const insertBuilding = db.prepare(
    "INSERT INTO buildings (name, description) VALUES (?, ?)"
  );
  const buildingId = insertBuilding.run("C棟", "第3教育棟")
    .lastInsertRowid as number;

  const insertRoom = db.prepare(
    `INSERT INTO classrooms (building_id, floor, room_number, room_name, capacity, seat_type)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  const rooms: [number, string, string, number, string][] = [
    [1, "C101", "講義室C101", 105, "固定"],
    [1, "C104", "講義室C104", 52, "セパレート"],
    [1, "C105", "講義室C105", 68, "セパレート"],
    [1, "C106", "講義室C106", 102, "セパレート"],
    [2, "C202", "講義室C202", 156, "固定"],
    [2, "C203", "講義室C203", 73, "固定"],
    [2, "C204", "講義室C204", 44, "セパレート"],
    [2, "C205", "講義室C205", 60, "固定"],
    [2, "C208", "講義室C208", 108, "固定"],
    [3, "C301", "講義室C301", 105, "固定"],
    [3, "C302", "講義室C302", 156, "固定"],
    [3, "C303", "講義室C303", 72, "固定"],
    [3, "C304", "講義室C304", 51, "セパレート"],
    [3, "C305", "講義室C305", 54, "固定"],
    [3, "C306", "講義室C306", 106, "固定"],
    [3, "C307", "講義室C307", 72, "固定"],
    [3, "C308", "講義室C308", 72, "固定"],
    [4, "C401", "講義室C401", 105, "固定"],
    [4, "C402", "講義室C402", 156, "固定"],
    [4, "C403", "講義室C403", 72, "固定"],
    [4, "C404", "講義室C404", 53, "セパレート"],
    [4, "C405", "講義室C405", 54, "固定"],
    [4, "C406", "講義室C406", 106, "固定"],
    [4, "C407", "講義室C407", 36, "セパレート"],
    [4, "C408", "講義室C408", 36, "セパレート"],
    [4, "C409", "講義室C409", 36, "セパレート"],
    [1, "大講義室", "大講義室", 309, "固定"],
  ];
  for (const [floor, num, name, cap, seat] of rooms) {
    insertRoom.run(buildingId, floor, num, name, cap, seat);
  }

  const insertOrg = db.prepare(
    `INSERT INTO organizations (login_id, password_hash, name, role)
     VALUES (?, ?, ?, ?)`
  );

  const adminPassword = process.env.ADMIN_INITIAL_PASSWORD || "adminpass";
  insertOrg.run(
    "admin",
    bcrypt.hashSync(adminPassword, 10),
    "システム管理者",
    "admin"
  );

  const clubs = [
    "交響01", "交響02", "交響03", "交響04", "交響05",
    "混成01", "混成02", "混成03", "混成04", "混成05",
    "ロボ01", "ロボ02", "ロボ03", "ロボ04", "ロボ05",
  ];
  console.log("--- 団体アカウントの初期パスワード ---");
  for (const club of clubs) {
    const password = crypto.randomBytes(4).toString("hex");
    insertOrg.run(club, bcrypt.hashSync(password, 10), club, "user");
    console.log(`  ${club}: ${password}`);
  }
  console.log("------------------------------------");

  db.prepare(
    "INSERT INTO system_notices (body, updated_by) VALUES (?, 1)"
  ).run("システムからのお知らせがここに表示されます。");
}

// --- 型定義 ---

export interface Organization {
  id: number;
  login_id: string;
  password_hash: string;
  name: string;
  role: "user" | "admin";
  is_first_login: number;
  created_at: string;
}

export interface Classroom {
  id: number;
  building_id: number;
  floor: number;
  room_number: string;
  room_name: string | null;
  capacity: number;
  seat_type: string | null;
  is_usable: number;
}

export interface Reservation {
  id: number;
  organization_id: number;
  classroom_id: number;
  date: string;
  purpose: string;
  participants: number;
  created_at: string;
}

export interface Closure {
  id: number;
  classroom_id: number;
  date: string;
  restriction_type: "closed" | "no-sound";
  reason: string | null;
  created_by: number;
  created_at: string;
}
