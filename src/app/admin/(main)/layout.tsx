// ログイン後の管理画面の「枠」です。上に見出しとログアウト、下にタブを置きます。
// ※ ( ) で囲んだフォルダ名「(main)」は、URLには出てこない「グループ分け用」のフォルダです。
import { Suspense } from "react";
import { logout } from "../actions";
import { TabBar, TabBarView } from "./tab-bar";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-200 bg-white px-4 py-3">
        <span className="font-bold">サロンFAQ Bot 管理画面</span>
        <form action={logout}>
          <button type="submit" className="rounded-md px-3 py-1.5 text-sm text-zinc-600 active:bg-zinc-100">
            ログアウト
          </button>
        </form>
      </header>

      {/* pb-24：下のタブに中身が隠れないように、下に余白をあけます */}
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-4 pb-24">{children}</main>

      {/* タブの色付けはURLを読む必要があるので、Suspenseで囲んで「あとから表示」にします。
          それまでの一瞬は、色なしのタブ（fallback）を表示します */}
      <Suspense fallback={<TabBarView />}>
        <TabBar />
      </Suspense>
    </>
  );
}
