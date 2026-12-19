// ログイン画面です（/admin/login）。
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-12">
      <h1 className="mb-2 text-center text-2xl font-bold">管理画面</h1>
      <p className="mb-8 text-center text-sm text-zinc-500">オーナー用のアカウントでログインしてください</p>
      <LoginForm />
    </main>
  );
}
