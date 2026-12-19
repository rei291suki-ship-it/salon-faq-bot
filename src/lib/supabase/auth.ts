// 管理画面用：ログインしている人として Supabase を使うための部品です。
//
// ・server.ts の「管理者用の鍵（何でもできる鍵）」とは違い、こちらは
//   ブラウザのクッキーに入っている「ログイン中の印」を使います。
// ・データベースの決まり（RLS）で「ログインした人だけ読み書きOK」にしてあるので、
//   ログインしていなければ、この部品を使ってもデータは読めません（二重の守り）。
import { cookies } from "next/headers";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";

// 画面やボタンの処理（サーバー側）から使う Supabase を作ります。
// 注意：お客さんごとに中身が違うので、使うたびに新しく作ります（使い回さない）。
export async function createSupabaseServerClient() {
  // io()：「ここから先は、アクセスのたびに毎回処理する」という目印です。
  // ログインの確認は内部で「今の時刻」を使うため、Next.jsがタブを先読みするときに
  // 前もって作っておくことができません。この目印がないと警告が出ます。
  await io();
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        // ブラウザから届いたクッキーを渡す
        getAll() {
          return cookieStore.getAll();
        },
        // ログイン・ログアウト・印の更新のときに、クッキーを書き込む
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // 画面の表示中はクッキーを書き込めません（Next.jsの決まり）。
            // その場合は、入口の見張り役（src/proxy.ts）が印を更新するので問題ありません。
          }
        },
      },
    },
  );
}

// 「オーナー本人か」を確かめる関数です。
// 管理画面のページやボタンの処理の最初に必ず呼びます。
// ログインしていなければ、ログイン画面へ移動させます。
export async function requireOwner() {
  const supabase = await createSupabaseServerClient();

  // getUser() は Supabase のサーバーに問い合わせて本物か確かめるので、
  // クッキーを偽造されても見破れます（いちばん確実な確認方法）。
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  return { supabase, user };
}
