// 管理画面の「一斉配信」ページです（/admin/broadcast）。
// 友だち全員にお知らせを送る画面と、過去に送ったお知らせの記録を表示します。
import { requireOwner } from "@/lib/supabase/auth";
import { getMonthlyQuota, type MonthlyQuota } from "@/lib/line";
import { formatDateTime } from "@/lib/format-date";
import { BroadcastForm } from "./broadcast-form";

export default async function BroadcastPage() {
  // オーナー本人か確認（ログインしていなければログイン画面へ）
  const { supabase } = await requireOwner();

  // 3つの情報は関係がないので、同時に取ってきて待ち時間を短くします
  const [quota, friends, history] = await Promise.all([
    // 今月の残り通数（LINEに問い合わせ）。失敗しても画面は表示できるように null にします
    getMonthlyQuota().catch((error): MonthlyQuota | null => {
      console.error("今月の送信状況を取得できませんでした:", error);
      return null;
    }),
    // ブロックしていない友だちの人数（Botが記録している分）
    supabase.from("line_users").select("*", { count: "exact", head: true }).eq("is_following", true),
    // 過去の配信の記録（新しい順に20件）
    supabase.from("broadcasts").select("id, content, status, sent_at").order("sent_at", { ascending: false }).limit(20),
  ]);

  const friendCount = friends.count ?? 0;
  const remaining = quota && quota.limit !== null ? Math.max(quota.limit - quota.used, 0) : null;
  // 残りが友だちの人数より少ないと、LINEに断られるので送れません
  const canSend = remaining === null || remaining >= friendCount;

  // 受付番号：画面を開くたびに新しく作ります（同じ配信を2回送ってしまうのを防ぐため）
  const retryKey = crypto.randomUUID();

  return (
    <section className="flex flex-col gap-6">
      <div>
        <h1 className="mb-1 text-xl font-bold">一斉配信</h1>
        <p className="text-sm text-zinc-500">LINEの友だち全員に、お知らせを送ります。</p>
      </div>

      {/* 今月の送信状況 */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
          <p className="text-xs text-zinc-500">今月あと送れる通数</p>
          <p className="mt-1 text-2xl font-bold">
            {quota === null ? "—" : remaining === null ? "上限なし" : `${remaining}通`}
          </p>
          {quota && quota.limit !== null && <p className="text-xs text-zinc-500">（{quota.limit}通のうち {quota.used}通 使用）</p>}
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
          <p className="text-xs text-zinc-500">友だちの人数（記録上）</p>
          <p className="mt-1 text-2xl font-bold">{friendCount}人</p>
          <p className="text-xs text-zinc-500">1回の配信で {friendCount}通 使います</p>
        </div>
      </div>

      <p className="rounded-lg bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
        ※「記録上の人数」は、Botを動かし始めてから友だち追加・メッセージをくれた人の数です。それより前からの友だちにも届くため、実際に使う通数はこれより多くなることがあります。
      </p>

      {!canSend && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          今月の残り通数が友だちの人数より少ないため、配信できません。来月1日に回復します。
        </p>
      )}

      <BroadcastForm retryKey={retryKey} friendCount={friendCount} canSend={canSend} />

      {/* 過去の配信の記録 */}
      <div>
        <h2 className="mb-2 text-base font-bold">これまでの配信</h2>
        {history.error && <p className="text-sm text-red-600">記録を読み込めませんでした。</p>}
        {history.data?.length === 0 && <p className="py-6 text-center text-sm text-zinc-500">まだ配信していません。</p>}
        <ul className="flex flex-col gap-3">
          {history.data?.map((b) => (
            <li key={b.id} className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="text-zinc-500">{formatDateTime(b.sent_at)}</span>
                {b.status === "sent" ? (
                  <span className="font-bold text-emerald-600">送信済み</span>
                ) : (
                  <span className="font-bold text-red-600">送信失敗</span>
                )}
              </div>
              <p className="whitespace-pre-wrap text-sm">{b.content}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
