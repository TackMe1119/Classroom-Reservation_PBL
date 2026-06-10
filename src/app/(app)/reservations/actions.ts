"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSessionOrg } from "@/lib/auth";
import { cancelReservation } from "@/lib/reservations";

export interface CancelActionState {
  error: string | null;
}

export async function cancelAction(
  _prev: CancelActionState,
  formData: FormData
): Promise<CancelActionState> {
  const org = await getSessionOrg();
  if (!org) redirect("/login");

  const id = Number(formData.get("reservationId"));
  if (!Number.isInteger(id)) {
    return { error: "リクエストが不正です。" };
  }

  const result = cancelReservation(org.id, id);
  if (!result.ok) return { error: result.error };

  revalidatePath("/reservations");
  revalidatePath("/reserve");
  revalidatePath("/");
  return { error: null };
}
