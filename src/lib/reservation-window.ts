// 予約開放ルール（完全先着制）
//
// ある日付 D の予約は「D を含む週の前の週の月曜日 朝10:00（日本時間）」に開放される。
// 開放後は早い者勝ちで、空いている教室をその場で即確定できる。
//
// すべての計算は日本時間（UTC+9、夏時間なし）で行う。

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** Date を日本時間の壁時計で読むための UTC シフト済み Date を返す */
function shiftToJst(instant: Date): Date {
  return new Date(instant.getTime() + JST_OFFSET_MS);
}

/** 'YYYY-MM-DD' をその日の正午（UTC）として安全にパースする */
function parseDateStr(dateStr: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!m) throw new Error(`不正な日付形式です: ${dateStr}`);
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12));
}

function toDateStr(d: Date): string {
  const y = d.getUTCFullYear();
  const mo = String(d.getUTCMonth() + 1).padStart(2, "0");
  const da = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${mo}-${da}`;
}

/** 日本時間での今日の日付を 'YYYY-MM-DD' で返す */
export function todayJst(now: Date = new Date()): string {
  return toDateStr(shiftToJst(now));
}

/** dateStr を含む週の月曜日を 'YYYY-MM-DD' で返す */
export function mondayOfWeek(dateStr: string): string {
  const d = parseDateStr(dateStr);
  const dow = d.getUTCDay(); // 0=日, 1=月, ...
  const diff = dow === 0 ? -6 : 1 - dow;
  d.setUTCDate(d.getUTCDate() + diff);
  return toDateStr(d);
}

export function addDays(dateStr: string, days: number): string {
  const d = parseDateStr(dateStr);
  d.setUTCDate(d.getUTCDate() + days);
  return toDateStr(d);
}

/** dateStr の予約が開放される瞬間（前週月曜 朝10:00 JST）を実時刻で返す */
export function openingInstant(dateStr: string): Date {
  const prevMonday = addDays(mondayOfWeek(dateStr), -7);
  const d = parseDateStr(prevMonday);
  // 10:00 JST = 01:00 UTC
  return new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 1, 0, 0)
  );
}

export type ReservabilityCheck =
  | { ok: true }
  | { ok: false; reason: string };

/** dateStr が今この瞬間に予約可能かを判定する */
export function checkReservable(
  dateStr: string,
  now: Date = new Date()
): ReservabilityCheck {
  const today = todayJst(now);
  if (dateStr < today) {
    return { ok: false, reason: "過去の日付は予約できません。" };
  }
  const opensAt = openingInstant(dateStr);
  if (now.getTime() < opensAt.getTime()) {
    return {
      ok: false,
      reason: `この日付の予約は ${formatOpening(opensAt)} に開放されます。`,
    };
  }
  return { ok: true };
}

export function formatOpening(opensAt: Date): string {
  const jst = shiftToJst(opensAt);
  const w = ["日", "月", "火", "水", "木", "金", "土"][jst.getUTCDay()];
  return `${jst.getUTCMonth() + 1}/${jst.getUTCDate()}（${w}）10:00`;
}

export interface SelectableDate {
  date: string; // 'YYYY-MM-DD'
  isOpen: boolean;
  opensAt: Date | null; // 未開放の場合の開放時刻
}

/**
 * 予約画面に表示する日付一覧を返す。
 * 内容: 今日〜今週日曜（常に開放済み）+ 来週月〜日（今週月曜10:00以降に開放）
 */
export function selectableDates(now: Date = new Date()): SelectableDate[] {
  const today = todayJst(now);
  const thisMonday = mondayOfWeek(today);
  const result: SelectableDate[] = [];

  // 今週: 今日から日曜まで（開放時刻は先週月曜10:00 なので常に開放済み）
  for (let i = 0; i < 7; i++) {
    const date = addDays(thisMonday, i);
    if (date < today) continue;
    result.push({ date, isOpen: true, opensAt: null });
  }

  // 来週: 月〜日
  const nextMonday = addDays(thisMonday, 7);
  for (let i = 0; i < 7; i++) {
    const date = addDays(nextMonday, i);
    const opensAt = openingInstant(date);
    const isOpen = now.getTime() >= opensAt.getTime();
    result.push({ date, isOpen, opensAt: isOpen ? null : opensAt });
  }

  return result;
}

export function formatDateJa(dateStr: string): string {
  const d = parseDateStr(dateStr);
  const w = ["日", "月", "火", "水", "木", "金", "土"][d.getUTCDay()];
  return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${w}）`;
}

export function dayOfWeekJa(dateStr: string): string {
  return ["日", "月", "火", "水", "木", "金", "土"][
    parseDateStr(dateStr).getUTCDay()
  ];
}
