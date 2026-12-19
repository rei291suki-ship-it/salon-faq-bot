// FAQの入力欄（分類・質問・答え）と、保存・削除ボタンです。
// 新規追加と編集で同じ部品を使います。
"use client";

import Link from "next/link";
import { useActionState } from "react";
import { deleteFaq, saveFaq, type FaqFormState } from "./actions";

type Props = {
  id?: string; // 編集のときだけ入る
  initial: FaqFormState["values"];
  categories: string[]; // 今ある分類（入力の候補として出す）
};

export function FaqForm({ id, initial, categories }: Props) {
  const [state, formAction, isPending] = useActionState(saveFaq, { error: null, values: initial });

  return (
    <div className="flex flex-col gap-8">
      <form action={formAction} className="flex flex-col gap-5">
        {id && <input type="hidden" name="id" value={id} />}

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">分類</span>
          {/* list と datalist：今ある分類を候補として表示しつつ、新しい分類も入力できます */}
          <input
            name="category"
            list="faq-categories"
            defaultValue={state.values.category}
            maxLength={30}
            placeholder="例：予約"
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base"
          />
          <datalist id="faq-categories">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">
            質問<span className="ml-1 text-red-600">*</span>
          </span>
          <input
            name="question"
            defaultValue={state.values.question}
            maxLength={200}
            placeholder="例：当日予約はできますか？"
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">
            答え<span className="ml-1 text-red-600">*</span>
          </span>
          <textarea
            name="answer"
            defaultValue={state.values.answer}
            rows={6}
            maxLength={1000}
            placeholder="例：空きがあれば当日のご予約も承ります。お電話でお問い合わせください。"
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base"
          />
        </label>

        {state.error && (
          <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {state.error}
          </p>
        )}

        <div className="flex gap-3">
          <Link href="/admin/faqs" className="flex-1 rounded-lg border border-zinc-300 bg-white py-3 text-center text-base">
            戻る
          </Link>
          <button
            type="submit"
            disabled={isPending}
            className="flex-[2] rounded-lg bg-emerald-600 py-3 text-base font-bold text-white disabled:opacity-50"
          >
            {isPending ? "保存中…" : "保存する"}
          </button>
        </div>
      </form>

      {/* 削除ボタン：押し間違いを防ぐため、確認の画面を出してから削除します */}
      {id && (
        <form
          action={deleteFaq}
          onSubmit={(e) => {
            if (!window.confirm("このFAQを削除しますか？元に戻せません。")) e.preventDefault();
          }}
          className="border-t border-zinc-200 pt-6"
        >
          <input type="hidden" name="id" value={id} />
          <button type="submit" className="w-full rounded-lg border border-red-300 bg-white py-3 text-base text-red-600">
            このFAQを削除する
          </button>
        </form>
      )}
    </div>
  );
}
