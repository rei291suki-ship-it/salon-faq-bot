// 管理画面の「会話履歴」ページです（/admin/history）。
// お客さんの一覧を、最後にメッセージが来た順に表示します。
import Link from "next/link";
import { requireOwner } from "@/lib/supabase/auth";
import { formatDateTime } from "@/lib/format-date";

export default async function HistoryPage() {
  // オーナー本人か確認（ログインしていなければログイン画面へ）
  const { supabase } = await requireOwner();

  const [users, recent] = await Promise.all([
    supabase
      .from("line_users")
      .select("line_user_id, display_name, is_following, last_message_at")
      .not("last_message_at", "is", null) // 友だち追加だけでメッセージがない人は除く
      .order("last_message_at", { ascending: false })
      .limit(100),
    // 最後のメッセージの一部を表示するため、新しいメッセージをまとめて取ってくる
    supabase.from("messages").select("line_user_id, role, content").order("created_at", { ascending: false }).limit(500),
  ]);

  if (users.error) {
    console.error("お客さん一覧の読み込みに失敗しました:", users.error);
    return <p className="py-12 text-center text-sm text-red-600">読み込めませんでした。</p>;
  }

  // お客さんごとの「最後のメッセージ」（新しい順に並んでいるので、最初に出てきたものが最後のメッセージ）
  const lastMessage = new Map<string, { role: string; content: string }>();
  for (const m of recent.data ?? []) {
    if (!lastMessage.has(m.line_user_id)) lastMessage.set(m.line_user_id, m);
  }

  return (
    <section>
      <h1 className="mb-1 text-xl font-bold">会話履歴</h1>
      <p className="mb-4 text-sm text-zinc-500">お客さんを選ぶと、Botとのやりとりを見られます。</p>

      {users.data.length === 0 && <p className="py-12 text-center text-sm text-zinc-500">まだ会話がありません。</p>}

      <ul className="flex flex-col divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
        {users.data.map((u) => {
          const last = lastMessage.get(u.line_user_id);
          return (
            <li key={u.line_user_id}>
              <Link href={`/admin/history/${u.line_user_id}`} className="block px-4 py-3 active:bg-zinc-50">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">
                    {u.display_name ?? "（名前不明）"} さん
                    {!u.is_following && <span className="ml-2 text-xs text-zinc-400">ブロック中</span>}
                  </span>
                  <span className="shrink-0 text-xs text-zinc-500">{formatDateTime(u.last_message_at!)}</span>
                </div>
                {last && (
                  <p className="mt-1 truncate text-sm text-zinc-500">
                    {last.role === "bot" ? "Bot：" : ""}
                    {last.content}
                  </p>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
