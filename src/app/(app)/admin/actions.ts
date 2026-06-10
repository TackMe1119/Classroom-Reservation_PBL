"use server";

import bcrypt from "bcryptjs";
import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function toggleClassroomUsability(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("classroomId"));
  if (!Number.isInteger(id)) return;

  getDb()
    .prepare(
      "UPDATE classrooms SET is_usable = CASE is_usable WHEN 1 THEN 0 ELSE 1 END WHERE id = ?"
    )
    .run(id);

  revalidatePath("/admin/classrooms");
  revalidatePath("/reserve");
}

export interface ClosureState {
  error: string | null;
  success: string | null;
}

export async function setClosure(
  _prev: ClosureState,
  formData: FormData
): Promise<ClosureState> {
  const admin = await requireAdmin();
  const classroomId = Number(formData.get("classroomId"));
  const date = String(formData.get("date") ?? "");
  const type = String(formData.get("restrictionType") ?? "");
  const reason = String(formData.get("reason") ?? "").trim() || null;

  if (
    !Number.isInteger(classroomId) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !["closed", "no-sound", "available"].includes(type)
  ) {
    return { error: "入力内容が不正です。", success: null };
  }

  const db = getDb();

  if (type === "available") {
    db.prepare(
      "DELETE FROM classroom_closures WHERE classroom_id = ? AND date = ?"
    ).run(classroomId, date);
    revalidatePath("/admin/closures");
    revalidatePath("/reserve");
    return { error: null, success: "使用制限を解除しました。" };
  }

  if (type === "closed") {
    const existing = db
      .prepare(
        "SELECT id FROM reservations WHERE classroom_id = ? AND date = ?"
      )
      .get(classroomId, date);
    if (existing) {
      return {
        error:
          "この日には既に予約があります。先に該当団体に連絡し、予約を整理してください。",
        success: null,
      };
    }
  }

  db.prepare(
    `INSERT INTO classroom_closures (classroom_id, date, restriction_type, reason, created_by)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (classroom_id, date)
     DO UPDATE SET restriction_type = excluded.restriction_type,
                   reason = excluded.reason,
                   created_by = excluded.created_by`
  ).run(classroomId, date, type, reason, admin.id);

  revalidatePath("/admin/closures");
  revalidatePath("/reserve");
  return { error: null, success: "使用制限を設定しました。" };
}

export async function removeClosure(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("closureId"));
  if (!Number.isInteger(id)) return;

  getDb().prepare("DELETE FROM classroom_closures WHERE id = ?").run(id);
  revalidatePath("/admin/closures");
  revalidatePath("/reserve");
}

export interface NoticeState {
  success: boolean;
}

export async function updateNotice(
  _prev: NoticeState,
  formData: FormData
): Promise<NoticeState> {
  const admin = await requireAdmin();
  const body = String(formData.get("body") ?? "").trim();

  getDb()
    .prepare("INSERT INTO system_notices (body, updated_by) VALUES (?, ?)")
    .run(body, admin.id);

  revalidatePath("/");
  revalidatePath("/admin/notice");
  return { success: true };
}

export interface ResetPasswordState {
  error: string | null;
  orgName: string | null;
  newPassword: string | null;
}

export async function resetPassword(
  _prev: ResetPasswordState,
  formData: FormData
): Promise<ResetPasswordState> {
  const admin = await requireAdmin();
  const orgId = Number(formData.get("orgId"));

  const db = getDb();
  const org = db
    .prepare("SELECT id, name FROM organizations WHERE id = ?")
    .get(orgId) as { id: number; name: string } | undefined;

  if (!org) {
    return { error: "該当する団体が見つかりません。", orgName: null, newPassword: null };
  }
  if (org.id === admin.id) {
    return {
      error: "自分自身のパスワードは設定画面から変更してください。",
      orgName: null,
      newPassword: null,
    };
  }

  const newPassword = crypto.randomBytes(4).toString("hex");
  db.prepare(
    "UPDATE organizations SET password_hash = ?, is_first_login = 1 WHERE id = ?"
  ).run(bcrypt.hashSync(newPassword, 10), org.id);

  return { error: null, orgName: org.name, newPassword };
}
