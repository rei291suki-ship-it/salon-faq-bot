// 管理画面の「メニュー・料金」ページです（中身は次の回で作ります）。
import { requireOwner } from "@/lib/supabase/auth";
import { ComingSoon } from "../coming-soon";

export default async function MenusPage() {
  // オーナー本人か確認（ログインしていなければログイン画面へ）
  await requireOwner();
  return <ComingSoon title="メニュー・料金" description="メニュー名・料金・所要時間を、追加・編集・削除できるようにします。" />;
}
