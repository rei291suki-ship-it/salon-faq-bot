// メニューの入力欄と、保存・削除ボタンです。新規追加と編集で同じ部品を使います。
"use client";

import Link from "next/link";
import { useActionState } from "react";
import { deleteMenu, saveMenu } from "./actions";
import type { MenuValues } from "./fields";

type Props = { id?: string; initial: MenuValues; categories: string[] };

const inputClass = "rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base";

export function MenuForm({ id, initial, categories }: Props) {
  const [state, formAction, isPending] = useActionState(saveMenu, { error: null, values: initial });
  const v = state.values;

  return (
    <div className="flex flex-col gap-8">
      <form action={formAction} className="flex flex-col gap-5">
        {id && <input type="hidden" name="id" value={id} />}

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">分類</span>
          <input name="category" list="menu-categories" defaultValue={v.category} maxLength={30} placeholder="例：カット" className={inputClass} />
          <datalist id="menu-categories">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">
            メニュー名<span className="ml-1 text-red-600">*</span>
          </span>
          <input name="name" defaultValue={v.name} maxLength={100} placeholder="例：カット＋シャンプー" className={inputClass} />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">料金（円）</span>
            {/* inputMode="numeric"：スマホで数字のキーボードを出すための指定 */}
            <input name="price" inputMode="numeric" defaultValue={v.price} placeholder="例：4950" className={inputClass} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">所要時間（分）</span>
            <input name="duration_minutes" inputMode="numeric" defaultValue={v.duration_minutes} placeholder="例：60" className={inputClass} />
          </label>
        </div>
        <p className="-mt-3 text-xs text-zinc-500">料金を空にすると、Botは「料金はお問い合わせください」と答えます。</p>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">料金の補足</span>
          <input name="price_note" defaultValue={v.price_note} maxLength={200} placeholder="例：〜（長さにより変動）／ロングは+1,100円" className={inputClass} />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">説明</span>
          <textarea name="description" defaultValue={v.description} rows={4} maxLength={500} placeholder="例：髪のダメージを補修し、ツヤのある仕上がりに。" className={inputClass} />
        </label>

        {state.error && (
          <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {state.error}
          </p>
        )}

        <div className="flex gap-3">
          <Link href="/admin/menus" className="flex-1 rounded-lg border border-zinc-300 bg-white py-3 text-center text-base">
            戻る
          </Link>
          <button type="submit" disabled={isPending} className="flex-[2] rounded-lg bg-emerald-600 py-3 text-base font-bold text-white disabled:opacity-50">
            {isPending ? "保存中…" : "保存する"}
          </button>
        </div>
      </form>

      {id && (
        <form
          action={deleteMenu}
          onSubmit={(e) => {
            if (!window.confirm("このメニューを削除しますか？元に戻せません。")) e.preventDefault();
          }}
          className="border-t border-zinc-200 pt-6"
        >
          <input type="hidden" name="id" value={id} />
          <button type="submit" className="w-full rounded-lg border border-red-300 bg-white py-3 text-base text-red-600">
            このメニューを削除する
          </button>
        </form>
      )}
    </div>
  );
}
