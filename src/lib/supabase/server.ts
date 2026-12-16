// =====================================================================
// サーバー側だけで使う Supabase の接続
// 管理用の鍵（SUPABASE_SERVICE_ROLE_KEY）を使うので、RLSの制限を受けずに読み書きできる
// ⚠️ この鍵は強力なので、ブラウザ側のコード（"use client" のファイル）からは絶対に使わない
// =====================================================================
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let admin: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (!admin) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      throw new Error("Supabaseの環境変数が設定されていません（.env.local を確認してください）");
    }
    admin = createClient(url, key, {
      // サーバーではログイン状態を保存する必要がないのでオフにする
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return admin;
}
