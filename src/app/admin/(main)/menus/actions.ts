// メニューの「保存」「削除」「Botに使う／使わない」ボタンを押したときに、サーバー側で動く処理です。
"use server";

import { redirect } from "next/navigation";
import { refresh, revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/supabase/auth";
import { parseNumber, type MenuFormState, type MenuValues } from "./fields";

const MAX = { category: 30, name: 100, price_note: 200, description: 500 } as const;

// 「保存する」ボタン（新規追加と編集の両方）
export async function saveMenu(_prev: MenuFormState, formData: FormData): Promise<MenuFormState> {
  // 保存の前にも、オーナー本人か確認します
  const { supabase } = await requireOwner();

  const id = String(formData.get("id") ?? ""); // 空なら新規追加
  const get = (k: keyof MenuValues) => String(formData.get(k) ?? "").trim();
  const values: MenuValues = {
    category: get("category"),
    name: get("name"),
    price: get("price"),
    price_note: get("price_note"),
    duration_minutes: get("duration_minutes"),
    description: get("description"),
  };
  const fail = (error: string): MenuFormState => ({ error, values });

  // 入力チェック
  if (!values.name) return fail("「メニュー名」を入力してください。");
  for (const [key, label] of [["category", "分類"], ["name", "メニュー名"], ["price_note", "料金の補足"], ["description", "説明"]] as const) {
    if (values[key].length > MAX[key]) return fail(`「${label}」は${MAX[key]}文字以内にしてください。`);
  }
  const price = parseNumber(values.price);
  if (Number.isNaN(price) || (price !== null && price > 10_000_000)) return fail("「料金」は数字だけで入力してください（例：4950）。");
  const duration = parseNumber(values.duration_minutes);
  if (Number.isNaN(duration) || duration === 0 || (duration !== null && duration > 1440)) {
    return fail("「所要時間」は分の数字で入力してください（例：60）。");
  }

  // データベースに入れる形にする（空欄は null＝未設定）
  const row = {
    category: values.category || "その他",
    name: values.name,
    price,
    price_note: values.price_note || null,
    duration_minutes: duration,
    description: values.description || null,
  };

  if (id) {
    const { error } = await supabase.from("menus").update(row).eq("id", id).select("id").single();
    if (error) {
      console.error("メニューの更新に失敗しました:", error);
      return fail("保存できませんでした。時間をおいてもう一度お試しください。");
    }
  } else {
    // 新規追加：一番うしろに並ぶように、並び順の番号を決める
    const { data: last } = await supabase
      .from("menus")
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { error } = await supabase.from("menus").insert({ ...row, sort_order: (last?.sort_order ?? 0) + 1 });
    if (error) {
      console.error("メニューの追加に失敗しました:", error);
      return fail("追加できませんでした。時間をおいてもう一度お試しください。");
    }
  }

  revalidatePath("/admin/menus");
  redirect("/admin/menus");
}

// 「削除」ボタン
export async function deleteMenu(formData: FormData) {
  const { supabase } = await requireOwner();
  const { error } = await supabase.from("menus").delete().eq("id", String(formData.get("id") ?? ""));
  if (error) {
    console.error("メニューの削除に失敗しました:", error);
    throw new Error("削除できませんでした。");
  }
  revalidatePath("/admin/menus");
  redirect("/admin/menus");
}

// 「Botに使う／使わない」の切り替えボタン
export async function toggleMenuPublished(formData: FormData) {
  const { supabase } = await requireOwner();
  const { error } = await supabase
    .from("menus")
    .update({ is_published: formData.get("next") === "true" })
    .eq("id", String(formData.get("id") ?? ""));
  if (error) {
    console.error("メニューの切り替えに失敗しました:", error);
    throw new Error("切り替えできませんでした。");
  }
  refresh();
}
