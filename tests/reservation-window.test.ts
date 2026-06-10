import { describe, it, expect } from "vitest";
import {
  todayJst,
  mondayOfWeek,
  openingInstant,
  checkReservable,
  selectableDates,
} from "../src/lib/reservation-window";

// JST の壁時計時刻から実時刻（UTC）の Date を作る
function jst(y: number, mo: number, d: number, h = 0, min = 0): Date {
  return new Date(Date.UTC(y, mo - 1, d, h - 9, min));
}

describe("todayJst", () => {
  it("UTC 深夜でも日本時間の日付を返す", () => {
    // 2026-06-09 23:00 UTC = 2026-06-10 08:00 JST
    expect(todayJst(new Date(Date.UTC(2026, 5, 9, 23, 0)))).toBe("2026-06-10");
  });
});

describe("mondayOfWeek", () => {
  it("水曜日からその週の月曜日を返す", () => {
    expect(mondayOfWeek("2026-06-10")).toBe("2026-06-08");
  });
  it("月曜日はそのまま", () => {
    expect(mondayOfWeek("2026-06-08")).toBe("2026-06-08");
  });
  it("日曜日は同じ週（前の月曜）に属する", () => {
    expect(mondayOfWeek("2026-06-14")).toBe("2026-06-08");
  });
});

describe("openingInstant", () => {
  it("利用週の前週月曜 10:00 JST に開放される", () => {
    // 2026-06-10（水）を含む週の月曜は 6/8。その前週月曜 6/1 の 10:00 JST。
    const opens = openingInstant("2026-06-10");
    expect(opens.toISOString()).toBe("2026-06-01T01:00:00.000Z"); // 10:00 JST
  });
});

describe("checkReservable", () => {
  it("過去の日付は不可", () => {
    const now = jst(2026, 6, 10, 12, 0);
    expect(checkReservable("2026-06-09", now).ok).toBe(false);
  });

  it("今週の日付は常に予約可能", () => {
    const now = jst(2026, 6, 10, 12, 0); // 水曜
    expect(checkReservable("2026-06-10", now).ok).toBe(true);
    expect(checkReservable("2026-06-14", now).ok).toBe(true); // 今週日曜
  });

  it("来週分は今週月曜 10:00 より前は不可", () => {
    const beforeOpen = jst(2026, 6, 8, 9, 59); // 月曜 9:59
    expect(checkReservable("2026-06-15", beforeOpen).ok).toBe(false);
  });

  it("来週分は今週月曜 10:00 ちょうどから可能", () => {
    const atOpen = jst(2026, 6, 8, 10, 0); // 月曜 10:00
    expect(checkReservable("2026-06-15", atOpen).ok).toBe(true);
    expect(checkReservable("2026-06-21", atOpen).ok).toBe(true); // 来週日曜まで
  });

  it("再来週分はまだ不可", () => {
    const now = jst(2026, 6, 10, 12, 0);
    expect(checkReservable("2026-06-22", now).ok).toBe(false);
  });
});

describe("selectableDates", () => {
  it("月曜 10:00 前は今週のみ開放、来週はロック", () => {
    const now = jst(2026, 6, 8, 9, 0); // 月曜 9:00
    const dates = selectableDates(now);
    expect(dates[0].date).toBe("2026-06-08");
    expect(dates.filter((d) => d.isOpen).map((d) => d.date)).toEqual([
      "2026-06-08", "2026-06-09", "2026-06-10", "2026-06-11",
      "2026-06-12", "2026-06-13", "2026-06-14",
    ]);
    const locked = dates.filter((d) => !d.isOpen);
    expect(locked).toHaveLength(7);
    expect(locked[0].opensAt?.toISOString()).toBe("2026-06-08T01:00:00.000Z");
  });

  it("月曜 10:00 以降は来週も開放される", () => {
    const now = jst(2026, 6, 8, 10, 0);
    const dates = selectableDates(now);
    expect(dates.every((d) => d.isOpen)).toBe(true);
    expect(dates).toHaveLength(14);
  });

  it("週の途中では過ぎた日は表示されない", () => {
    const now = jst(2026, 6, 10, 12, 0); // 水曜
    const dates = selectableDates(now);
    expect(dates[0].date).toBe("2026-06-10");
    expect(dates).toHaveLength(12); // 水〜日(5日) + 来週7日
  });
});
