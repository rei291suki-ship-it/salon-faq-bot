// 入口の見張り役です（Next.js 16 では「proxy」という名前の決まったファイルです）。
//
// 管理画面（/admin から始まるページ）が開かれるたびに、表示より先にここが動きます。
// ・ログインしていない人 → ログイン画面へ移動させる
// ・ログイン済みの人がログイン画面を開いた → 管理画面のトップへ移動させる
// ・ログインの印（クッキー）の期限が近ければ、新しい印に更新する
//
// ※ ここは「最初のふるい分け」です。本当の確認は、各ページで requireOwner() が行います。
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const LOGIN_PATH = "/admin/login";

export async function proxy(request: NextRequest) {
  // 何もしなければ、そのままページを表示する返事
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        // 印が更新されたら、ページ側と、ブラウザへの返事の両方に新しい印を入れる
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
          // ログインの印を含む返事を、途中のサーバーに保存させないための指示
          for (const [key, value] of Object.entries(headers ?? {})) {
            response.headers.set(key, value);
          }
        },
      },
    },
  );

  // ログインの印が本物か確かめます（期限切れなら自動で更新されます）
  const { data } = await supabase.auth.getClaims();
  const isLoggedIn = Boolean(data?.claims);
  const isLoginPage = request.nextUrl.pathname === LOGIN_PATH;

  if (!isLoggedIn && !isLoginPage) {
    return redirectWithCookies(request, response, LOGIN_PATH);
  }
  if (isLoggedIn && isLoginPage) {
    return redirectWithCookies(request, response, "/admin");
  }
  return response;
}

// 別のページへ移動させる返事を作ります。
// 更新された印（クッキー）が消えないように、移し替えてから返します。
function redirectWithCookies(request: NextRequest, from: NextResponse, path: string) {
  const redirect = NextResponse.redirect(new URL(path, request.url));
  for (const cookie of from.cookies.getAll()) {
    redirect.cookies.set(cookie);
  }
  return redirect;
}

// 見張り役を動かすのは、管理画面のページだけにします。
// （LINEのWebhookやトップページでは動かないので、Botの速さには影響しません）
export const config = {
  matcher: ["/admin/:path*"],
};
