// 管理画面の「会話履歴」ページです（中身は次の回で作ります）。
import { requireOwner } from "@/lib/supabase/auth";
import { ComingSoon } from "../coming-soon";

export default async function HistoryPage() {
  // オーナー本人か確認（ログインしていなければログイン画面へ）
  await requireOwner();
  return <ComingSoon title="会話履歴" description="お客さんとBotのやりとりを、お客さんごとに見られるようにします。" />;
}
