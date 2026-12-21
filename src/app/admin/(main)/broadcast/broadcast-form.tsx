// お知らせの入力欄と「配信する」ボタンです。
// 文字数を数えたり、送る前に確認を出したりするため、ブラウザ側で動かします。
"use client";

import { useActionState, useState } from "react";
import { sendBroadcast, type BroadcastFormState } from "./actions";

type Props = {
  retryKey: string; // 今回の配信の受付番号（二重送信を防ぐため）
  friendCount: number; // 記録上の友だちの人数
  canSend: boolean; // 残り通数が足りるかどうか
};

const MAX_LENGTH = 500;

export function BroadcastForm({ retryKey, friendCount, canSend }: Props) {
  const [text, setText] = useState("");

  // 送信が成功したら、入力欄を空にします
  const [state, formAction, isPending] = useActionState(
    async (prev: BroadcastFormState, formData: FormData) => {
      const result = await sendBroadcast(prev, formData);
      if (result.success) setText("");
      return result;
    },
    { error: null, success: null },
  );

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        // 送ったあとは取り消せないので、必ず確認を出します
        if (!window.confirm(`友だち全員（記録上 ${friendCount}人）にこのお知らせを送ります。\n送ったあとは取り消せません。よろしいですか？`)) {
          e.preventDefault();
        }
      }}
      className="flex flex-col gap-3"
    >
      <input type="hidden" name="retryKey" value={retryKey} />

      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">お知らせの文章</span>
        <textarea
          name="content"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={7}
          maxLength={MAX_LENGTH}
          placeholder={"例：いつもご来店ありがとうございます。\n年末年始は12/30〜1/3までお休みをいただきます。"}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base"
        />
        <span className="self-end text-xs text-zinc-500">
          {text.length} / {MAX_LENGTH}文字
        </span>
      </label>

      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          ✅ {state.success}
        </p>
      )}

      <button
        type="submit"
        // 送信中は押せないようにして、ボタンの2度押しを防ぎます
        disabled={isPending || !canSend || text.trim() === ""}
        className="rounded-lg bg-emerald-600 py-3 text-base font-bold text-white disabled:opacity-50"
      >
        {isPending ? "配信中…" : "友だち全員に配信する"}
      </button>
    </form>
  );
}
