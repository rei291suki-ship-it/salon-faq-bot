// 1人のお客さんとBotのやりとりを、LINEのような吹き出しで表示するページです（/admin/history/〇〇〇）。
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/supabase/auth";
import { formatDate, formatTime } from "@/lib/format-date";

// LINEのユーザーIDの形（Uのあとに英数字32文字）。違う形ならデータベースに問い合わせずに「見つかりません」にします
const LINE_USER_ID = /^U[0-9a-f]{32}$/;
const LIMIT = 100;

export default async function ConversationPage({ params }: PageProps<"/admin/history/[userId]">) {
  const { supabase } = await requireOwner();
  const { userId } = await params;
  if (!LINE_USER_ID.test(userId)) notFound();

  const [user, msgs] = await Promise.all([
    supabase.from("line_users").select("display_name, is_following").eq("line_user_id", userId).maybeSingle(),
    // 新しい順に100件取って、あとで古い順に並べ直す（最新の100件を表示するため）
    supabase
      .from("messages")
      .select("id, role, content, created_at")
      .eq("line_user_id", userId)
      .order("created_at", { ascending: false })
      .limit(LIMIT),
  ]);
  if (!user.data) notFound();
  const messages = (msgs.data ?? []).reverse();

  return (
    <section>
      <Link href="/admin/history" className="mb-3 inline-block text-sm text-zinc-500">
        ← 一覧に戻る
      </Link>
      <h1 className="mb-1 text-xl font-bold">{user.data.display_name ?? "（名前不明）"} さん</h1>
      <p className="mb-4 text-xs text-zinc-500">
        {user.data.is_following ? "友だち" : "ブロック中"}
        {messages.length === LIMIT && `　※最新の${LIMIT}件を表示しています`}
        　｜ 返信はLINE公式アカウントのアプリから行ってください
      </p>

      <ol className="flex flex-col gap-2 rounded-xl bg-sky-50 p-3">
        {messages.map((m, i) => {
          // 前のメッセージと日付が違うときだけ、日付の区切りを表示する
          const date = formatDate(m.created_at);
          const showDate = i === 0 || formatDate(messages[i - 1].created_at) !== date;
          const isBot = m.role === "bot";
          return (
            <li key={m.id} className="flex flex-col">
              {showDate && (
                <p className="my-2 self-center rounded-full bg-zinc-400/30 px-3 py-0.5 text-xs text-zinc-600">{date}</p>
              )}
              {/* お客さんは左、Botは右に表示 */}
              <div className={`flex items-end gap-1 ${isBot ? "flex-row-reverse" : ""}`}>
                <p
                  className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm ${
                    isBot ? "bg-emerald-500 text-white" : "bg-white text-zinc-900"
                  }`}
                >
                  {m.content}
                </p>
                <span className="shrink-0 text-[10px] text-zinc-500">{formatTime(m.created_at)}</span>
              </div>
            </li>
          );
        })}
        {messages.length === 0 && <p className="py-8 text-center text-sm text-zinc-500">メッセージはありません。</p>}
      </ol>
    </section>
  );
}
