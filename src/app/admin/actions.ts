// ログイン・ログアウトのボタンを押したときに、サーバー側で動く処理です。
// "use server" と書くと、ブラウザではなくサーバーで動くので、パスワードの確認を安全に行えます。
"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/auth";

// ログイン画面に表示する結果（エラーがあればその文章）
export type LoginState = { error: string | null };

// ログインボタンを押したときの処理
export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "メールアドレスとパスワードを入力してください。" };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    // どちらが違うかは、あえて教えません（他人がメールアドレスを探れないようにするため）
    console.warn("ログインに失敗しました:", error.message);
    return { error: "メールアドレスかパスワードが違います。" };
  }

  // 成功したら管理画面のトップへ（ログインの印はクッキーに保存済み）
  redirect("/admin");
}

// ログアウトボタンを押したときの処理
export async function logout() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
