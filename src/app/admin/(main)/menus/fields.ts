// メニューの入力欄で使う型と、文字を数字に直す処理です。
// 画面（ブラウザ）とサーバーの両方から使います。

// 入力欄の値（入力欄はすべて文字として扱います）
export type MenuValues = {
  category: string;
  name: string;
  price: string;
  price_note: string;
  duration_minutes: string;
  description: string;
};

export type MenuFormState = { error: string | null; values: MenuValues };

// 「4,950」「４９５０」「4950円」のような入力を、4950 という数字に直します。
// 空なら null（未設定）、数字として読めなければ NaN を返します。
export function parseNumber(text: string): number | null {
  const normalized = text
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)) // 全角数字→半角
    .replace(/[,，円分\s]/g, "");
  if (normalized === "") return null;
  return /^\d+$/.test(normalized) ? Number(normalized) : NaN;
}

// 一覧で使う料金の表示（例：4,950円）
export function formatPrice(price: number | null): string {
  return price == null ? "料金はお問い合わせ" : `${price.toLocaleString("ja-JP")}円`;
}
