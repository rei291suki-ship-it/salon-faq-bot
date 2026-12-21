// 「配信する」ボタンを押したときに、サーバー側で動く処理です。
"use server";

import { refresh } from "next/cache";
import { requireOwner } from "@/lib/supabase/auth";
import { broadcastText } from "@/lib/line";

// お知らせの文字数の上限（長すぎるとスマホで読みにくいため、LINEの上限より短くしています）
const MAX_LENGTH = 500;

// 受付番号（UUID）の形かどうかを確かめるための決まり
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type BroadcastFormState = { error: string | null; success: string | null };

export async function sendBroadcast(_prev: BroadcastFormState, formData: FormData): Promise<BroadcastFormState> {
  // 送る前に、オーナー本人か確認します（他の人に勝手に配信されないように）
  const { supabase } = await requireOwner();

  const content = String(formData.get("content") ?? "").trim();
  const retryKey = String(formData.get("retryKey") ?? "");

  if (!content) return { error: "お知らせの文章を入力してください。", success: null };
  if (content.length > MAX_LENGTH) return { error: `${MAX_LENGTH}文字以内で入力してください。`, success: null };
  if (!UUID_PATTERN.test(retryKey)) return { error: "画面を開き直してから、もう一度お試しください。", success: null };

  const result = await broadcastText(content, retryKey);

  // 成功しても失敗しても、配信の記録を残します（あとで「送れたかどうか」を確かめられるように）
  const { error: saveError } = await supabase.from("broadcasts").insert({
    content,
    status: result.ok ? "sent" : "failed",
    error_message: result.ok ? null : result.detail,
  });
  if (saveError) console.error("配信の記録の保存に失敗しました:", saveError);

  if (!result.ok) {
    console.error("一斉配信に失敗しました:", result.detail);
    return {
      error:
        result.reason === "quota"
          ? "今月送れる通数の上限に達しているため、送れませんでした。"
          : "送信できませんでした。少し時間をおいて、もう一度お試しください。",
      success: null,
    };
  }

  // 画面を最新の内容に表示し直します（残り通数・配信の記録・新しい受付番号）
  refresh();
  return { error: null, success: "配信しました。" };
}
