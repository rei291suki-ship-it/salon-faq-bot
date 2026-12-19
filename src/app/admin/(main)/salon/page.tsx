// 管理画面の「店舗情報」ページです（中身は次の回で作ります）。
import { requireOwner } from "@/lib/supabase/auth";
import { ComingSoon } from "../coming-soon";

export default async function SalonPage() {
  // オーナー本人か確認（ログインしていなければログイン画面へ）
  await requireOwner();
  return <ComingSoon title="店舗情報" description="営業時間・定休日・駐車場などを編集できるようにします。" />;
}
