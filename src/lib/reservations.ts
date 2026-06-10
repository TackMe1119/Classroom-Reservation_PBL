import "server-only";
import { getDb, type Classroom, type Closure } from "./db";
import { checkReservable, todayJst } from "./reservation-window";

export const DAILY_RESERVATION_LIMIT = 3;

export interface RoomAvailability extends Classroom {
  status: "available" | "reserved" | "mine" | "no-sound" | "closed";
  reservedBy: string | null; // 予約団体名（公開情報として表示）
}

/** 指定日の全教室の空き状況を返す。 */
export function getAvailability(
  date: string,
  viewerOrgId: number
): RoomAvailability[] {
  const db = getDb();

  const rooms = db
    .prepare(
      "SELECT * FROM classrooms WHERE is_usable = 1 ORDER BY floor, room_number"
    )
    .all() as Classroom[];

  const reservations = db
    .prepare(
      `SELECT r.classroom_id, r.organization_id, o.name AS org_name
       FROM reservations r JOIN organizations o ON r.organization_id = o.id
       WHERE r.date = ?`
    )
    .all(date) as {
    classroom_id: number;
    organization_id: number;
    org_name: string;
  }[];
  const reservationMap = new Map(reservations.map((r) => [r.classroom_id, r]));

  const closures = db
    .prepare("SELECT * FROM classroom_closures WHERE date = ?")
    .all(date) as Closure[];
  const closureMap = new Map(closures.map((c) => [c.classroom_id, c]));

  return rooms.map((room) => {
    const closure = closureMap.get(room.id);
    if (closure?.restriction_type === "closed") {
      return { ...room, status: "closed" as const, reservedBy: null };
    }
    const reservation = reservationMap.get(room.id);
    if (reservation) {
      return {
        ...room,
        status:
          reservation.organization_id === viewerOrgId
            ? ("mine" as const)
            : ("reserved" as const),
        reservedBy: reservation.org_name,
      };
    }
    if (closure?.restriction_type === "no-sound") {
      return { ...room, status: "no-sound" as const, reservedBy: null };
    }
    return { ...room, status: "available" as const, reservedBy: null };
  });
}

export type ReserveResult =
  | { ok: true; roomLabel: string }
  | { ok: false; error: string };

/**
 * 予約を即時確定する（完全先着制）。
 * トランザクション + UNIQUE(classroom_id, date) 制約により、
 * 同時アクセス時も先に確定した1件だけが成立する。
 */
export function reserve(
  orgId: number,
  classroomId: number,
  date: string,
  purpose: string,
  participants: number
): ReserveResult {
  const db = getDb();

  const windowCheck = checkReservable(date);
  if (!windowCheck.ok) return { ok: false, error: windowCheck.reason };

  if (!purpose.trim()) {
    return { ok: false, error: "使用目的を入力してください。" };
  }
  if (!Number.isInteger(participants) || participants <= 0) {
    return { ok: false, error: "参加人数は1以上の整数で入力してください。" };
  }

  try {
    const result = db.transaction((): ReserveResult => {
      const room = db
        .prepare("SELECT * FROM classrooms WHERE id = ?")
        .get(classroomId) as Classroom | undefined;
      if (!room || !room.is_usable) {
        return { ok: false, error: "この教室は現在利用できません。" };
      }

      const closure = db
        .prepare(
          "SELECT * FROM classroom_closures WHERE classroom_id = ? AND date = ? AND restriction_type = 'closed'"
        )
        .get(classroomId, date) as Closure | undefined;
      if (closure) {
        return { ok: false, error: "この日は教室が使用不可に設定されています。" };
      }

      const countRow = db
        .prepare(
          "SELECT COUNT(*) AS c FROM reservations WHERE organization_id = ? AND date = ?"
        )
        .get(orgId, date) as { c: number };
      if (countRow.c >= DAILY_RESERVATION_LIMIT) {
        return {
          ok: false,
          error: `1日の予約上限（${DAILY_RESERVATION_LIMIT}件）に達しています。`,
        };
      }

      db.prepare(
        `INSERT INTO reservations (organization_id, classroom_id, date, purpose, participants)
         VALUES (?, ?, ?, ?, ?)`
      ).run(orgId, classroomId, date, purpose.trim(), participants);

      return { ok: true, roomLabel: room.room_number };
    })();
    return result;
  } catch (e: unknown) {
    if (
      e instanceof Error &&
      "code" in e &&
      (e as { code: string }).code === "SQLITE_CONSTRAINT_UNIQUE"
    ) {
      return {
        ok: false,
        error: "ひと足違いで他の団体に予約されました。別の教室をお選びください。",
      };
    }
    throw e;
  }
}

export type CancelResult = { ok: true } | { ok: false; error: string };

/** 自団体の予約をキャンセルする（当日以降のみ）。 */
export function cancelReservation(
  orgId: number,
  reservationId: number
): CancelResult {
  const db = getDb();
  const reservation = db
    .prepare(
      "SELECT * FROM reservations WHERE id = ? AND organization_id = ?"
    )
    .get(reservationId, orgId) as { date: string } | undefined;

  if (!reservation) {
    return { ok: false, error: "該当する予約が見つかりません。" };
  }
  if (reservation.date < todayJst()) {
    return { ok: false, error: "過去の予約はキャンセルできません。" };
  }

  db.prepare("DELETE FROM reservations WHERE id = ?").run(reservationId);
  return { ok: true };
}

export interface MyReservation {
  id: number;
  date: string;
  purpose: string;
  participants: number;
  created_at: string;
  room_number: string;
  room_name: string | null;
  floor: number;
  building_name: string;
}

export function getMyReservations(orgId: number): MyReservation[] {
  return getDb()
    .prepare(
      `SELECT r.id, r.date, r.purpose, r.participants, r.created_at,
              c.room_number, c.room_name, c.floor, b.name AS building_name
       FROM reservations r
       JOIN classrooms c ON r.classroom_id = c.id
       JOIN buildings b ON c.building_id = b.id
       WHERE r.organization_id = ?
       ORDER BY r.date DESC, c.room_number`
    )
    .all(orgId) as MyReservation[];
}

export function getUpcomingReservations(orgId: number): MyReservation[] {
  return getDb()
    .prepare(
      `SELECT r.id, r.date, r.purpose, r.participants, r.created_at,
              c.room_number, c.room_name, c.floor, b.name AS building_name
       FROM reservations r
       JOIN classrooms c ON r.classroom_id = c.id
       JOIN buildings b ON c.building_id = b.id
       WHERE r.organization_id = ? AND r.date >= ?
       ORDER BY r.date, c.room_number`
    )
    .all(orgId, todayJst()) as MyReservation[];
}

export function getLatestNotice(): { body: string; updated_at: string } | null {
  const row = getDb()
    .prepare(
      "SELECT body, updated_at FROM system_notices ORDER BY id DESC LIMIT 1"
    )
    .get() as { body: string; updated_at: string } | undefined;
  return row ?? null;
}
