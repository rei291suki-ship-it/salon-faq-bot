// 管理画面の「FAQ」一覧ページです（/admin/faqs）。
import Link from "next/link";
import { requireOwner } from "@/lib/supabase/auth";
import { toggleFaqPublished } from "./actions";
import type { Faq } from "./data";

export default async function FaqsPage() {
  // オーナー本人か確認（ログインしていなければログイン画面へ）
  const { supabase } = await requireOwner();

  const { data, error } = await supabase
    .from("faqs")
    .select("id, category, question, answer, is_published")
    .order("sort_order")
    .order("created_at");

  if (error) {
    console.error("FAQの読み込みに失敗しました:", error);
    return <p className="py-12 text-center text-sm text-red-600">FAQを読み込めませんでした。</p>;
  }

  // 分類ごとにまとめる（分類が最初に出てきた順で並べる）
  const groups = new Map<string, Faq[]>();
  for (const faq of data as Faq[]) {
    groups.set(faq.category, [...(groups.get(faq.category) ?? []), faq]);
  }

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h1 className="text-xl font-bold">FAQ</h1>
        <Link href="/admin/faqs/new" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white">
          ＋ FAQを追加
        </Link>
      </div>

      <p className="mb-5 rounded-lg bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
        ⚠️ FAQとメニューで料金などが食い違っていると、Botが正しく答えられません。料金を変えたときは、両方を確認してください。
      </p>

      {groups.size === 0 && <p className="py-8 text-center text-sm text-zinc-500">まだFAQがありません。</p>}

      {[...groups].map(([category, faqs]) => (
        <div key={category} className="mb-6">
          <h2 className="mb-2 text-sm font-bold text-zinc-500">{category}</h2>
          <ul className="flex flex-col gap-2">
            {faqs.map((faq) => (
              <li
                key={faq.id}
                className={`rounded-xl border bg-white shadow-sm ${faq.is_published ? "border-zinc-200" : "border-dashed border-zinc-300 opacity-60"}`}
              >
                {/* 押すと編集画面へ */}
                <Link href={`/admin/faqs/${faq.id}`} className="block px-4 pt-3 pb-2">
                  <p className="font-medium">Q. {faq.question}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-zinc-600">A. {faq.answer}</p>
                </Link>
                {/* Botに使う／使わないの切り替え */}
                <form action={toggleFaqPublished} className="flex items-center justify-between border-t border-zinc-100 px-4 py-2">
                  <input type="hidden" name="id" value={faq.id} />
                  <input type="hidden" name="next" value={String(!faq.is_published)} />
                  <span className={`text-xs ${faq.is_published ? "text-emerald-700" : "text-zinc-500"}`}>
                    {faq.is_published ? "● Botに使う" : "○ Botに使わない（停止中）"}
                  </span>
                  <button type="submit" className="rounded-md border border-zinc-300 px-3 py-1 text-xs active:bg-zinc-100">
                    {faq.is_published ? "停止する" : "使う"}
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
