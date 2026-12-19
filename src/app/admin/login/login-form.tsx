// ログインの入力欄とボタンです。
// "use client" は「ブラウザ側で動く部品」という意味です。
// 送信中にボタンを押せなくしたり、エラーを表示したりするために使います。
"use client";

import { useActionState } from "react";
import { login, type LoginState } from "../actions";

const initialState: LoginState = { error: null };

export function LoginForm() {
  // useActionState：ボタンを押したらサーバーの login() を呼び、その結果（エラー文）を受け取る仕組み
  const [state, formAction, isPending] = useActionState(login, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">メールアドレス</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          className="rounded-lg border border-zinc-300 bg-white px-4 py-3 text-base"
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">パスワード</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="rounded-lg border border-zinc-300 bg-white px-4 py-3 text-base"
        />
      </label>

      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="mt-2 rounded-lg bg-emerald-600 py-3 text-base font-bold text-white disabled:opacity-50"
      >
        {isPending ? "ログイン中…" : "ログイン"}
      </button>
    </form>
  );
}
