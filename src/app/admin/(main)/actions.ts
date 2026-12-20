// 未対応の質問の「対応済みにする」「未対応に戻す」ボタンを押したときに、サーバー側で動く処理です。
"use server";

import { refresh } from "next/cache";
import { requireOwner } from "@/lib/supabase/auth";

export async function setQuestionStatus(formData: FormData) {
  // ボタンの処理の前にも、オーナー本人か確認します
  const { supabase } = await requireOwner();

  const id = String(formData.get("id") ?? "");
  const resolved = formData.get("status") === "resolved";

  const { error } = await supabase
    .from("unanswered_questions")
    .update({
      status: resolved ? "resolved" : "open",
      // 対応済みにした日時を記録（未対応に戻したら消す）
      resolved_at: resolved ? new Date().toISOString() : null,
    })
    .eq("id", id);

  if (error) {
    console.error("未対応の質問の更新に失敗しました:", error);
    throw new Error("更新できませんでした。");
  }

  // 今の一覧を最新の内容で表示し直す
  refresh();
}
