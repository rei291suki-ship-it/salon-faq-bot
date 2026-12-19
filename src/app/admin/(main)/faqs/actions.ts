// FAQの「保存」「削除」「Botに使う／使わない」ボタンを押したときに、サーバー側で動く処理です。
"use server";

import { redirect } from "next/navigation";
import { refresh, revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/supabase/auth";

// 入力できる文字数の上限
const LIMITS = { category: 30, question: 200, answer: 1000 } as const;

export type FaqFormState = {
  error: string | null;
  values: { category: string; question: string; answer: string };
};

// 「保存する」ボタン（新規追加と編集の両方）
export async function saveFaq(_prev: FaqFormState, formData: FormData): Promise<FaqFormState> {
  // 保存の前にも、オーナー本人か確認します
  const { supabase } = await requireOwner();

  const id = String(formData.get("id") ?? ""); // 空なら新規追加
  const values = {
    category: String(formData.get("category") ?? "").trim() || "その他",
    question: String(formData.get("question") ?? "").trim(),
    answer: String(formData.get("answer") ?? "").trim(),
  };

  // 入力チェック
  if (!values.question) return { error: "「質問」を入力してください。", values };
  if (!values.answer) return { error: "「答え」を入力してください。", values };
  if (values.category.length > LIMITS.category) return { error: `「分類」は${LIMITS.category}文字以内にしてください。`, values };
  if (values.question.length > LIMITS.question) return { error: `「質問」は${LIMITS.question}文字以内にしてください。`, values };
  if (values.answer.length > LIMITS.answer) return { error: `「答え」は${LIMITS.answer}文字以内にしてください。`, values };

  if (id) {
    // 編集：今あるFAQを書き換える
    const { error } = await supabase.from("faqs").update(values).eq("id", id).select("id").single();
    if (error) {
      console.error("FAQの更新に失敗しました:", error);
      return { error: "保存できませんでした。時間をおいてもう一度お試しください。", values };
    }
  } else {
    // 新規追加：同じ分類の中で一番うしろに並ぶように、並び順の番号を決める
    const { data: last } = await supabase
      .from("faqs")
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { error } = await supabase.from("faqs").insert({ ...values, sort_order: (last?.sort_order ?? 0) + 1 });
    if (error) {
      console.error("FAQの追加に失敗しました:", error);
      return { error: "追加できませんでした。時間をおいてもう一度お試しください。", values };
    }
  }

  // 一覧の古い表示を捨てて、最新の一覧に戻る
  revalidatePath("/admin/faqs");
  redirect("/admin/faqs");
}

// 「削除」ボタン
export async function deleteFaq(formData: FormData) {
  const { supabase } = await requireOwner();
  const id = String(formData.get("id") ?? "");

  const { error } = await supabase.from("faqs").delete().eq("id", id);
  if (error) {
    console.error("FAQの削除に失敗しました:", error);
    throw new Error("削除できませんでした。");
  }

  revalidatePath("/admin/faqs");
  redirect("/admin/faqs");
}

// 「Botに使う／使わない」の切り替えボタン
export async function toggleFaqPublished(formData: FormData) {
  const { supabase } = await requireOwner();
  const id = String(formData.get("id") ?? "");
  const next = formData.get("next") === "true";

  const { error } = await supabase.from("faqs").update({ is_published: next }).eq("id", id);
  if (error) {
    console.error("FAQの切り替えに失敗しました:", error);
    throw new Error("切り替えできませんでした。");
  }

  // 今の一覧ページを最新の内容で表示し直す
  refresh();
}
