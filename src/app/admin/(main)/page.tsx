// 管理画面のトップ（/admin）：Botが答えられなかった質問（未対応）の一覧です。
import Link from "next/link";
import { requireOwner } from "@/lib/supabase/auth";
import { formatDateTime } from "@/lib/format-date";
import { setQuestionStatus } from "./actions";

type Question = {
  id: string;
  line_user_id: string;
  question: string;
  status: "open" | "resolved";
  created_at: string;
  resolved_at: string | null;
  line_users: { display_name: string | null } | null;
};

export default async function UnansweredPage({ searchParams }: PageProps<"/admin">) {
  // オーナー本人か確認（ログインしていなければログイン画面へ）
  const { supabase } = await requireOwner();

  // URLの ?show=resolved で「対応済み」を表示する
  const { show } = await searchParams;
  const status = show === "resolved" ? "resolved" : "open";

  const [list, openCount] = await Promise.all([
    supabase
      .from("unanswered_questions")
      // line_users(display_name)：つながっている「お客さん」の表から名前も一緒に取ってくる書き方
      .select("id, line_user_id, question, status, created_at, resolved_at, line_users(display_name)")
      .eq("status", status)
      .order(status === "open" ? "created_at" : "resolved_at", { ascending: false })
      .limit(100),
    supabase.from("unanswered_questions").select("id", { count: "exact", head: true }).eq("status", "open"),
  ]);

  if (list.error) {
    console.error("未対応の質問の読み込みに失敗しました:", list.error);
    return <p className="py-12 text-center text-sm text-red-600">読み込めませんでした。</p>;
  }
  const questions = list.data as unknown as Question[];

  const tabClass = (active: boolean) =>
    `flex-1 rounded-md py-2 text-center text-sm ${active ? "bg-white font-bold shadow-sm" : "text-zinc-500"}`;

  return (
    <section>
      <h1 className="mb-1 text-xl font-bold">Botが答えられなかった質問</h1>
      <p className="mb-4 text-sm text-zinc-500">
        LINE公式アカウントのアプリでお客さんに返信したら、「対応済みにする」を押してください。
      </p>

      {/* 未対応／対応済みの切り替え */}
      <div className="mb-4 flex gap-1 rounded-lg bg-zinc-200 p-1">
        <Link href="/admin" className={tabClass(status === "open")}>
          未対応（{openCount.count ?? 0}）
        </Link>
        <Link href="/admin?show=resolved" className={tabClass(status === "resolved")}>
          対応済み
        </Link>
      </div>

      {questions.length === 0 && (
        <p className="py-12 text-center text-sm text-zinc-500">
          {status === "open" ? "未対応の質問はありません 🎉" : "対応済みの質問はまだありません。"}
        </p>
      )}

      <ul className="flex flex-col gap-3">
        {questions.map((q) => (
          <li key={q.id} className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
            <div className="mb-2 flex items-center justify-between text-xs text-zinc-500">
              <span className="font-medium text-zinc-700">{q.line_users?.display_name ?? "（名前不明）"} さん</span>
              <span>{formatDateTime(q.created_at)}</span>
            </div>
            <p className="mb-3 whitespace-pre-wrap">{q.question}</p>
            {q.resolved_at && <p className="mb-3 text-xs text-emerald-700">✓ {formatDateTime(q.resolved_at)} に対応済み</p>}
            <div className="flex gap-2">
              <Link
                href={`/admin/history/${q.line_user_id}`}
                className="flex-1 rounded-lg border border-zinc-300 py-2 text-center text-sm"
              >
                会話を見る
              </Link>
              <form action={setQuestionStatus} className="flex-1">
                <input type="hidden" name="id" value={q.id} />
                <input type="hidden" name="status" value={status === "open" ? "resolved" : "open"} />
                <button
                  type="submit"
                  className={`w-full rounded-lg py-2 text-sm ${
                    status === "open" ? "bg-emerald-600 font-bold text-white" : "border border-zinc-300 text-zinc-600"
                  }`}
                >
                  {status === "open" ? "対応済みにする" : "未対応に戻す"}
                </button>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
