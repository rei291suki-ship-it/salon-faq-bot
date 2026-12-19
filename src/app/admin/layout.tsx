// 管理画面全体（ログイン画面も含む）の共通設定です。
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "管理画面｜サロンFAQ Bot",
  // 検索エンジン（Googleなど）に管理画面を載せないための指示
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  // スマホのダークモードでも読みやすいように、白い背景・濃い文字で固定します
  return <div className="flex min-h-dvh flex-1 flex-col bg-zinc-50 text-zinc-900">{children}</div>;
}
