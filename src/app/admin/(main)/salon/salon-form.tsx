// 店舗情報の入力欄と保存ボタンです。
// 保存中の表示や「保存しました」の表示のため、ブラウザ側で動く部品にしています。
"use client";

import { useActionState } from "react";
import { saveSalonInfo } from "./actions";
import { SALON_FIELDS, type SalonValues, type SaveState } from "./fields";

export function SalonForm({ initialValues }: { initialValues: SalonValues }) {
  const [state, formAction, isPending] = useActionState<SaveState, FormData>(saveSalonInfo, {
    status: "idle",
    message: "",
    values: initialValues,
  });

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {SALON_FIELDS.map((f) => (
        <label key={f.key} className="flex flex-col gap-1">
          <span className="text-sm font-medium">
            {f.label}
            {"required" in f && f.required && <span className="ml-1 text-red-600">*</span>}
          </span>
          {/* defaultValue に「最後に保存（入力）した内容」を入れておくと、保存後も内容が残ります */}
          {f.rows === 1 ? (
            <input
              name={f.key}
              defaultValue={state.values[f.key]}
              maxLength={f.max}
              placeholder={f.placeholder}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base"
            />
          ) : (
            <textarea
              name={f.key}
              defaultValue={state.values[f.key]}
              rows={f.rows}
              maxLength={f.max}
              placeholder={f.placeholder}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base"
            />
          )}
        </label>
      ))}

      {/* 保存ボタンは画面の下（タブの上）に固定して、長い画面でもすぐ押せるようにします */}
      <div className="sticky bottom-20 flex flex-col gap-2">
        {state.message && (
          <p
            role="status"
            className={`rounded-lg px-4 py-3 text-sm shadow-sm ${
              state.status === "success" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
            }`}
          >
            {state.message}
          </p>
        )}
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-emerald-600 py-3 text-base font-bold text-white shadow disabled:opacity-50"
        >
          {isPending ? "保存中…" : "保存する"}
        </button>
      </div>
    </form>
  );
}
