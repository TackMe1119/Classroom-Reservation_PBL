import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";

// DB を一時ディレクトリに作らせてから import する
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "reservation-test-"));
process.env.DATA_DIR = tmpDir;

const { getDb } = await import("../src/lib/db");
const { reserve, cancelReservation, getAvailability, DAILY_RESERVATION_LIMIT } =
  await import("../src/lib/reservations");

// 2026-06-10（水）12:00 JST に固定。この時点で 6/10〜6/14 が予約可能。
const NOW = new Date(Date.UTC(2026, 5, 10, 3, 0)); // 12:00 JST

const ORG_A = 2; // シードされた一般団体
const ORG_B = 3;

beforeAll(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  getDb(); // シード実行
});

afterAll(() => {
  vi.useRealTimers();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

beforeEach(() => {
  getDb().prepare("DELETE FROM reservations").run();
  getDb().prepare("DELETE FROM classroom_closures").run();
});

describe("reserve（完全先着制）", () => {
  it("空いている教室は即確定する", () => {
    const result = reserve(ORG_A, 1, "2026-06-12", "定期練習", 30);
    expect(result.ok).toBe(true);
  });

  it("同じ教室・同じ日は後から来た団体は予約できない", () => {
    expect(reserve(ORG_A, 1, "2026-06-12", "練習", 30).ok).toBe(true);
    const second = reserve(ORG_B, 1, "2026-06-12", "ミーティング", 10);
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.error).toContain("他の団体に予約されました");
  });

  it("別の日なら同じ教室を予約できる", () => {
    expect(reserve(ORG_A, 1, "2026-06-12", "練習", 30).ok).toBe(true);
    expect(reserve(ORG_B, 1, "2026-06-13", "練習", 30).ok).toBe(true);
  });

  it("1日の上限を超えると予約できない", () => {
    for (let i = 1; i <= DAILY_RESERVATION_LIMIT; i++) {
      expect(reserve(ORG_A, i, "2026-06-12", "練習", 10).ok).toBe(true);
    }
    const over = reserve(ORG_A, DAILY_RESERVATION_LIMIT + 1, "2026-06-12", "練習", 10);
    expect(over.ok).toBe(false);
    if (!over.ok) expect(over.error).toContain("上限");
  });

  it("未開放の日付（再来週）は予約できない", () => {
    const result = reserve(ORG_A, 1, "2026-06-22", "練習", 10);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("開放");
  });

  it("過去の日付は予約できない", () => {
    expect(reserve(ORG_A, 1, "2026-06-09", "練習", 10).ok).toBe(false);
  });

  it("使用不可に設定された教室は予約できない", () => {
    getDb()
      .prepare(
        `INSERT INTO classroom_closures (classroom_id, date, restriction_type, created_by)
         VALUES (1, '2026-06-12', 'closed', 1)`
      )
      .run();
    const result = reserve(ORG_A, 1, "2026-06-12", "練習", 10);
    expect(result.ok).toBe(false);
  });

  it("音出し禁止の教室は予約自体は可能", () => {
    getDb()
      .prepare(
        `INSERT INTO classroom_closures (classroom_id, date, restriction_type, created_by)
         VALUES (1, '2026-06-12', 'no-sound', 1)`
      )
      .run();
    expect(reserve(ORG_A, 1, "2026-06-12", "ミーティング", 10).ok).toBe(true);
  });
});

describe("cancelReservation", () => {
  it("キャンセルすると他団体が同じ枠を予約できる", () => {
    expect(reserve(ORG_A, 1, "2026-06-12", "練習", 30).ok).toBe(true);
    const id = (
      getDb()
        .prepare("SELECT id FROM reservations WHERE organization_id = ?")
        .get(ORG_A) as { id: number }
    ).id;

    expect(cancelReservation(ORG_A, id).ok).toBe(true);
    expect(reserve(ORG_B, 1, "2026-06-12", "練習", 20).ok).toBe(true);
  });

  it("他団体の予約はキャンセルできない", () => {
    expect(reserve(ORG_A, 1, "2026-06-12", "練習", 30).ok).toBe(true);
    const id = (
      getDb()
        .prepare("SELECT id FROM reservations WHERE organization_id = ?")
        .get(ORG_A) as { id: number }
    ).id;

    expect(cancelReservation(ORG_B, id).ok).toBe(false);
  });
});

describe("getAvailability", () => {
  it("予約・制限・自団体の状態を正しく返す", () => {
    reserve(ORG_A, 1, "2026-06-12", "練習", 30);
    reserve(ORG_B, 2, "2026-06-12", "練習", 30);
    getDb()
      .prepare(
        `INSERT INTO classroom_closures (classroom_id, date, restriction_type, created_by)
         VALUES (3, '2026-06-12', 'closed', 1), (4, '2026-06-12', 'no-sound', 1)`
      )
      .run();

    const rooms = getAvailability("2026-06-12", ORG_A);
    const byId = new Map(rooms.map((r) => [r.id, r]));
    expect(byId.get(1)?.status).toBe("mine");
    expect(byId.get(2)?.status).toBe("reserved");
    expect(byId.get(3)?.status).toBe("closed");
    expect(byId.get(4)?.status).toBe("no-sound");
    expect(byId.get(5)?.status).toBe("available");
  });
});
