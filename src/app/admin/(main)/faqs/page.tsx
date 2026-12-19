// 管理画面の「FAQ」ページです（中身は次の回で作ります）。
import { requireOwner } from "@/lib/supabase/auth";
import { ComingSoon } from "../coming-soon";

export default async function FaqsPage() {
  // オーナー本人か確認（ログインしていなければログイン画面へ）
  await requireOwner();
  return <ComingSoon title="FAQ" description="よくある質問と答えを、追加・編集・削除できるようにします。" />;
}
