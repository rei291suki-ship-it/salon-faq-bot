// 店舗情報の「保存」ボタンを押したときに、サーバー側で動く処理です。
"use server";

import { requireOwner } from "@/lib/supabase/auth";
import { SALON_FIELDS, type SalonValues, type SaveState } from "./fields";

export async function saveSalonInfo(_prev: SaveState, formData: FormData): Promise<SaveState> {
  // ボタンの処理は誰でも呼び出せてしまうので、保存の前にもオーナー本人か確認します
  const { supabase } = await requireOwner();

  // 入力された内容を取り出し、前後の空白を取り除きます
  const values = Object.fromEntries(
    SALON_FIELDS.map((f) => [f.key, String(formData.get(f.key) ?? "").trim()]),
  ) as SalonValues;

  // 入力のチェック（必須の欄が空、長すぎる）
  for (const f of SALON_FIELDS) {
    if ("required" in f && f.required && !values[f.key]) {
      return { status: "error", message: `「${f.label}」を入力してください。`, values };
    }
    if (values[f.key].length > f.max) {
      return { status: "error", message: `「${f.label}」は${f.max}文字以内にしてください。`, values };
    }
  }

  // 空の欄は「未設定（null）」として保存します（Botは未設定の項目には触れません）
  const row = Object.fromEntries(
    Object.entries(values).map(([k, v]) => [k, v === "" ? null : v]),
  );

  // ログインしている人として保存します（RLSで守られた書き込み）
  const { error } = await supabase.from("salon_info").update(row).eq("id", 1).select("id").single();

  if (error) {
    console.error("店舗情報の保存に失敗しました:", error);
    return { status: "error", message: "保存できませんでした。時間をおいてもう一度お試しください。", values };
  }

  return { status: "success", message: "保存しました。次の質問から、Botの答えに反映されます。", values };
}
