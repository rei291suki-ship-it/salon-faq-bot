// 管理画面の「メニュー・料金」一覧ページです（/admin/menus）。
import Link from "next/link";
import { requireOwner } from "@/lib/supabase/auth";
import { toggleMenuPublished } from "./actions";
import type { Menu } from "./data";
import { formatPrice } from "./fields";

export default async function MenusPage() {
  // オーナー本人か確認（ログインしていなければログイン画面へ）
  const { supabase } = await requireOwner();

  const { data, error } = await supabase
    .from("menus")
    .select("id, category, name, price, price_note, duration_minutes, description, is_published")
    .order("sort_order")
    .order("created_at");

  if (error) {
    console.error("メニューの読み込みに失敗しました:", error);
    return <p className="py-12 text-center text-sm text-red-600">メニューを読み込めませんでした。</p>;
  }

  // 分類ごとにまとめる（分類が最初に出てきた順）
  const groups = new Map<string, Menu[]>();
  for (const menu of data as Menu[]) {
    groups.set(menu.category, [...(groups.get(menu.category) ?? []), menu]);
  }

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h1 className="text-xl font-bold">メニュー・料金</h1>
        <Link href="/admin/menus/new" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white">
          ＋ メニューを追加
        </Link>
      </div>

      <p className="mb-5 rounded-lg bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
        ⚠️ メニューとFAQで料金などが食い違っていると、Botが正しく答えられません。料金を変えたときは、FAQも確認してください。
      </p>

      {groups.size === 0 && <p className="py-8 text-center text-sm text-zinc-500">まだメニューがありません。</p>}

      {[...groups].map(([category, menus]) => (
        <div key={category} className="mb-6">
          <h2 className="mb-2 text-sm font-bold text-zinc-500">{category}</h2>
          <ul className="flex flex-col gap-2">
            {menus.map((menu) => (
              <li
                key={menu.id}
                className={`rounded-xl border bg-white shadow-sm ${menu.is_published ? "border-zinc-200" : "border-dashed border-zinc-300 opacity-60"}`}
              >
                <Link href={`/admin/menus/${menu.id}`} className="block px-4 pt-3 pb-2">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-medium">{menu.name}</p>
                    <p className="shrink-0 font-bold">{formatPrice(menu.price)}</p>
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">
                    {[menu.duration_minutes && `約${menu.duration_minutes}分`, menu.price_note].filter(Boolean).join("　")}
                  </p>
                </Link>
                <form action={toggleMenuPublished} className="flex items-center justify-between border-t border-zinc-100 px-4 py-2">
                  <input type="hidden" name="id" value={menu.id} />
                  <input type="hidden" name="next" value={String(!menu.is_published)} />
                  <span className={`text-xs ${menu.is_published ? "text-emerald-700" : "text-zinc-500"}`}>
                    {menu.is_published ? "● Botに使う" : "○ Botに使わない（停止中）"}
                  </span>
                  <button type="submit" className="rounded-md border border-zinc-300 px-3 py-1 text-xs active:bg-zinc-100">
                    {menu.is_published ? "停止する" : "使う"}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
