"use client";

import { useState, useActionState, useEffect } from "react";
import { FLOOR_MAPS } from "@/lib/floor-maps";
import type { RoomAvailability } from "@/lib/reservations";
import { formatDateJa } from "@/lib/reservation-window";
import { reserveAction, type ReserveActionState } from "./actions";

const STATUS_LABEL: Record<RoomAvailability["status"], string> = {
  available: "空き",
  "no-sound": "空き（音出し禁止）",
  mine: "予約済み（自団体）",
  reserved: "予約済み",
  closed: "使用不可",
};

const STATUS_BADGE: Record<RoomAvailability["status"], string> = {
  available: "bg-emerald-100 text-emerald-800",
  "no-sound": "bg-yellow-100 text-yellow-800",
  mine: "bg-indigo-100 text-indigo-800",
  reserved: "bg-slate-200 text-slate-500",
  closed: "bg-red-100 text-red-700",
};

const RECT_FILL: Record<RoomAvailability["status"], string> = {
  available: "fill-emerald-500/70 hover:fill-emerald-600/80 cursor-pointer",
  "no-sound": "fill-yellow-400/70 hover:fill-yellow-500/80 cursor-pointer",
  mine: "fill-indigo-500/70",
  reserved: "fill-slate-400/70",
  closed: "fill-red-400/60",
};

export function ReserveClient({
  date,
  floor,
  rooms,
}: {
  date: string;
  floor: number;
  rooms: RoomAvailability[];
}) {
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);

  const floorRooms = rooms.filter((r) => r.floor === floor);
  const roomByNumber = new Map(floorRooms.map((r) => [r.room_number, r]));
  const map = FLOOR_MAPS[floor];
  const selectedRoom = rooms.find((r) => r.id === selectedRoomId) ?? null;

  const selectRoom = (room: RoomAvailability) => {
    if (room.status === "available" || room.status === "no-sound") {
      setSelectedRoomId(room.id);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        {/* フロアマップ */}
        <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <svg
            viewBox="0 0 800 600"
            className="h-auto w-full"
            role="img"
            aria-label={`${floor}階のフロアマップ`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <image href={map.image} width={800} height={600} />
            {map.rects.map((rect) => {
              const room = roomByNumber.get(rect.room);
              if (!room) return null;
              return (
                <g key={rect.room} onClick={() => selectRoom(room)}>
                  <rect
                    x={rect.x}
                    y={rect.y}
                    width={rect.w}
                    height={rect.h}
                    rx={4}
                    className={`${RECT_FILL[room.status]} ${
                      room.id === selectedRoomId
                        ? "stroke-indigo-700 stroke-[5]"
                        : "stroke-white/60 stroke-2"
                    } transition`}
                  >
                    <title>{`${rect.room}: ${STATUS_LABEL[room.status]}`}</title>
                  </rect>
                  <text
                    x={rect.x + rect.w / 2}
                    y={rect.y + rect.h / 2}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="pointer-events-none fill-white text-[16px] font-bold drop-shadow"
                  >
                    {rect.room}
                  </text>
                </g>
              );
            })}
          </svg>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
            <Legend className="bg-emerald-500" label="空き" />
            <Legend className="bg-yellow-400" label="空き（音出し禁止）" />
            <Legend className="bg-indigo-500" label="自団体の予約" />
            <Legend className="bg-slate-400" label="予約済み" />
            <Legend className="bg-red-400" label="使用不可" />
          </div>
        </div>

        {/* 教室リスト */}
        <div className="rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
          <ul className="divide-y divide-slate-100">
            {floorRooms.map((room) => (
              <li key={room.id}>
                <button
                  type="button"
                  onClick={() => selectRoom(room)}
                  disabled={
                    room.status !== "available" && room.status !== "no-sound"
                  }
                  className={`flex w-full items-center justify-between px-5 py-3.5 text-left transition ${
                    room.id === selectedRoomId
                      ? "bg-indigo-50"
                      : "enabled:hover:bg-slate-50"
                  } disabled:cursor-default`}
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {room.room_number}
                      <span className="ml-2 font-normal text-slate-500">
                        定員{room.capacity}名・{room.seat_type}
                      </span>
                    </p>
                    {room.status === "reserved" && room.reservedBy && (
                      <p className="mt-0.5 text-xs text-slate-400">
                        予約: {room.reservedBy}
                      </p>
                    )}
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_BADGE[room.status]}`}
                  >
                    {STATUS_LABEL[room.status]}
                  </span>
                </button>
              </li>
            ))}
            {floorRooms.length === 0 && (
              <li className="px-5 py-6 text-center text-sm text-slate-400">
                このフロアに利用可能な教室はありません
              </li>
            )}
          </ul>
        </div>
      </div>

      {/* 予約フォーム */}
      <div className="lg:sticky lg:top-6 lg:self-start">
        {selectedRoom ? (
          <ReserveForm
            key={selectedRoom.id}
            room={selectedRoom}
            date={date}
            onClose={() => setSelectedRoomId(null)}
          />
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-400">
            マップまたはリストから
            <br />
            空いている教室を選択してください
          </div>
        )}
      </div>
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`inline-block h-3 w-3 rounded-sm ${className}`} />
      {label}
    </span>
  );
}

const initialState: ReserveActionState = { ok: null, message: null };

function ReserveForm({
  room,
  date,
  onClose,
}: {
  room: RoomAvailability;
  date: string;
  onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState(
    reserveAction,
    initialState
  );

  // 成立後はフォームを閉じる（一覧は revalidate 済み）
  useEffect(() => {
    if (state.ok) {
      const t = setTimeout(onClose, 2500);
      return () => clearTimeout(t);
    }
  }, [state.ok, onClose]);

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            {room.room_number}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            {formatDateJa(date)} / 定員{room.capacity}名
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="閉じる"
          className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
        >
          ✕
        </button>
      </div>

      {room.status === "no-sound" && (
        <p className="mt-3 rounded-lg bg-yellow-50 px-3 py-2 text-xs text-yellow-800">
          この日この教室は音出し禁止です。楽器演奏等はできません。
        </p>
      )}

      <form action={formAction} className="mt-4 space-y-4">
        <input type="hidden" name="classroomId" value={room.id} />
        <input type="hidden" name="date" value={date} />
        <div>
          <label
            htmlFor="purpose"
            className="block text-sm font-medium text-slate-700"
          >
            使用目的
          </label>
          <input
            id="purpose"
            name="purpose"
            type="text"
            required
            maxLength={100}
            placeholder="例: 定期練習"
            className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>
        <div>
          <label
            htmlFor="participants"
            className="block text-sm font-medium text-slate-700"
          >
            参加予定人数
          </label>
          <input
            id="participants"
            name="participants"
            type="number"
            required
            min={1}
            max={999}
            className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        {state.message && (
          <p
            className={`rounded-lg px-3 py-2 text-sm ${
              state.ok
                ? "bg-emerald-50 text-emerald-700"
                : "bg-red-50 text-red-700"
            }`}
          >
            {state.message}
          </p>
        )}

        <button
          type="submit"
          disabled={pending || state.ok === true}
          className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
        >
          {pending ? "予約処理中..." : "この内容で予約を確定する"}
        </button>
        <p className="text-center text-xs text-slate-400">
          先着順のため、確定した時点で予約が成立します
        </p>
      </form>
    </div>
  );
}
