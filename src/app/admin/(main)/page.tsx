// 管理画面のトップ（/admin）：Botが答えられなかった質問（未対応）のページです。
// 今回は「件数」だけ表示します。一覧は7-Cで作ります。
import { requireOwner } from "@/lib/supabase/auth";
import { ComingSoon } from "./coming-soon";

export default async function UnansweredPage() {
  // まずオーナー本人か確認（ログインしていなければログイン画面へ）
  const { supabase } = await requireOwner();

  // ログインしている人として件数を数えます（RLSで守られた読み方）
  const { count, error } = await supabase
    .from("unanswered_questions")
    .select("id", { count: "exact", head: true })
    .eq("status", "open");

  return (
    <>
      <div className="mb-6 rounded-xl bg-white p-5 shadow-sm">
        <p className="text-sm text-zinc-500">未対応の質問</p>
        <p className="text-3xl font-bold">{error ? "—" : `${count ?? 0}件`}</p>
        {error && <p className="mt-1 text-xs text-red-600">件数を読み込めませんでした</p>}
      </div>
      <ComingSoon title="未対応の質問" description="Botが答えられなかった質問の一覧と「対応済み」ボタンを、ここに作ります。" />
    </>
  );
}
