// メニューページで共通に使う、データの読み込み処理です。
import type { SupabaseClient } from "@supabase/supabase-js";

export type Menu = {
  id: string;
  category: string;
  name: string;
  price: number | null;
  price_note: string | null;
  duration_minutes: number | null;
  description: string | null;
  is_published: boolean;
};

// 今ある分類の一覧（重なりなし、並び順どおり）
export async function loadMenuCategories(supabase: SupabaseClient): Promise<string[]> {
  const { data } = await supabase.from("menus").select("category").order("sort_order");
  return [...new Set((data ?? []).map((r) => r.category as string))];
}
