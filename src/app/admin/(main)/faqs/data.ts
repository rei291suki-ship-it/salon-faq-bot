// FAQページで共通に使う、データの読み込み処理です。
import type { SupabaseClient } from "@supabase/supabase-js";

export type Faq = {
  id: string;
  category: string;
  question: string;
  answer: string;
  is_published: boolean;
};

// 今ある分類の一覧（重なりなし、並び順どおり）
export async function loadCategories(supabase: SupabaseClient): Promise<string[]> {
  const { data } = await supabase.from("faqs").select("category").order("sort_order");
  return [...new Set((data ?? []).map((r) => r.category as string))];
}
