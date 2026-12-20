// メニューを新しく追加するページです（/admin/menus/new）。
import { requireOwner } from "@/lib/supabase/auth";
import { loadMenuCategories } from "../data";
import { MenuForm } from "../menu-form";

export default async function NewMenuPage() {
  const { supabase } = await requireOwner();
  const categories = await loadMenuCategories(supabase);
  const empty = { category: "", name: "", price: "", price_note: "", duration_minutes: "", description: "" };

  return (
    <section>
      <h1 className="mb-5 text-xl font-bold">メニューを追加</h1>
      <MenuForm initial={empty} categories={categories} />
    </section>
  );
}
