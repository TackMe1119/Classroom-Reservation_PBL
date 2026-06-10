"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSessionOrg } from "@/lib/auth";
import { reserve } from "@/lib/reservations";

export interface ReserveActionState {
  ok: boolean | null;
  message: string | null;
}

export async function reserveAction(
  _prev: ReserveActionState,
  formData: FormData
): Promise<ReserveActionState> {
  const org = await getSessionOrg();
  if (!org) redirect("/login");

  const classroomId = Number(formData.get("classroomId"));
  const date = String(formData.get("date") ?? "");
  const purpose = String(formData.get("purpose") ?? "");
  const participants = Number(formData.get("participants"));

  if (!Number.isInteger(classroomId) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { ok: false, message: "リクエストが不正です。" };
  }

  const result = reserve(org.id, classroomId, date, purpose, participants);

  if (result.ok) {
    revalidatePath("/reserve");
    revalidatePath("/");
    return {
      ok: true,
      message: `${result.roomLabel} の予約が確定しました。`,
    };
  }
  revalidatePath("/reserve");
  return { ok: false, message: result.error };
}
