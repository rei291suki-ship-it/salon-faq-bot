// 日時を日本時間で、読みやすい形に直す関数です。
// サーバー（シドニー）の時刻ではなく、必ず日本時間で表示するために使います。

const TZ = "Asia/Tokyo";

// 例：12/20(日) 18:05
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat("ja-JP", { timeZone: TZ, month: "numeric", day: "numeric", weekday: "short" }).format(d);
  const time = new Intl.DateTimeFormat("ja-JP", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(d);
  return `${date} ${time}`;
}

// 例：2026年12月20日(日)
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("ja-JP", { timeZone: TZ, year: "numeric", month: "long", day: "numeric", weekday: "short" }).format(new Date(iso));
}

// 例：18:05
export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("ja-JP", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}
