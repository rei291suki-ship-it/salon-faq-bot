// 画面の下に並ぶタブです。いま開いているタブに色を付けるため、ブラウザ側で動かします。
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin", label: "未対応", icon: "🔔" },
  { href: "/admin/faqs", label: "FAQ", icon: "💬" },
  { href: "/admin/menus", label: "メニュー", icon: "✂️" },
  { href: "/admin/salon", label: "店舗", icon: "🏠" },
  { href: "/admin/history", label: "履歴", icon: "🕘" },
  { href: "/admin/broadcast", label: "配信", icon: "📣" },
] as const;

// 今開いているページのURLを読んで、タブに色を付ける版
export function TabBar() {
  const pathname = usePathname();
  return <TabBarView pathname={pathname} />;
}

// タブの見た目だけの部品。pathname がない（URLをまだ読めない）ときは、どのタブにも色を付けません
export function TabBarView({ pathname }: { pathname?: string }) {
  return (
    // pb-[env(safe-area-inset-bottom)]：iPhoneの画面下のバーとタブが重ならないようにする指定
    <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-zinc-200 bg-white pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-2xl">
        {TABS.map((tab) => {
          const isActive = pathname !== undefined && (tab.href === "/admin" ? pathname === "/admin" : pathname.startsWith(tab.href));
          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 py-2 text-xs ${
                  isActive ? "font-bold text-emerald-600" : "text-zinc-500"
                }`}
              >
                <span className="text-xl" aria-hidden>
                  {tab.icon}
                </span>
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
