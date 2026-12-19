// 管理画面の「店舗情報」ページです（/admin/salon）。
// 今保存されている内容を読み込んで、入力欄に表示します。
import { requireOwner } from "@/lib/supabase/auth";
import { SALON_FIELDS, type SalonValues } from "./fields";
import { SalonForm } from "./salon-form";

export default async function SalonPage() {
  // オーナー本人か確認（ログインしていなければログイン画面へ）
  const { supabase } = await requireOwner();

  const { data, error } = await supabase.from("salon_info").select("*").eq("id", 1).single();

  if (error || !data) {
    console.error("店舗情報の読み込みに失敗しました:", error);
    return <p className="py-12 text-center text-sm text-red-600">店舗情報を読み込めませんでした。</p>;
  }

  // データベースの「未設定（null）」は、入力欄では空にします
  const initialValues = Object.fromEntries(
    SALON_FIELDS.map((f) => [f.key, (data[f.key] as string | null) ?? ""]),
  ) as SalonValues;

  return (
    <section>
      <h1 className="mb-1 text-xl font-bold">店舗情報</h1>
      <p className="mb-5 text-sm text-zinc-500">
        Botはここに書かれた内容をもとに答えます。空の欄については、Botは「スタッフに確認します」と答えます。
      </p>
      <SalonForm initialValues={initialValues} />
    </section>
  );
}
