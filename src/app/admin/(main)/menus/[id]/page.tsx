// メニューを編集するページです（/admin/menus/〇〇〇）。
import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/supabase/auth";
import { loadMenuCategories } from "../data";
import { MenuForm } from "../menu-form";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditMenuPage({ params }: PageProps<"/admin/menus/[id]">) {
  const { supabase } = await requireOwner();
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const [{ data: m }, categories] = await Promise.all([
    supabase.from("menus").select("category, name, price, price_note, duration_minutes, description").eq("id", id).maybeSingle(),
    loadMenuCategories(supabase),
  ]);
  if (!m) notFound();

  // データベースの値を、入力欄に入れる文字に直す（未設定は空欄）
  const initial = {
    category: m.category,
    name: m.name,
    price: m.price?.toString() ?? "",
    price_note: m.price_note ?? "",
    duration_minutes: m.duration_minutes?.toString() ?? "",
    description: m.description ?? "",
  };

  return (
    <section>
      <h1 className="mb-5 text-xl font-bold">メニューを編集</h1>
      <MenuForm id={id} initial={initial} categories={categories} />
    </section>
  );
}
