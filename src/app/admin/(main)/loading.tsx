// ページの中身を読み込んでいる間に表示する「読み込み中」の画面です。
// （ログインの確認やデータの読み込みは毎回行うので、その間これが表示されます）
export default function Loading() {
  return <p className="py-12 text-center text-sm text-zinc-500">読み込み中…</p>;
}
