// 店舗情報の入力欄の一覧です。
// 画面（入力欄）と保存処理の両方で同じ一覧を使うので、項目の追加・変更はここだけで済みます。
export const SALON_FIELDS = [
  { key: "name", label: "店名", rows: 1, max: 100, required: true, placeholder: "例：テストサロン" },
  { key: "business_hours", label: "営業時間", rows: 2, max: 500, placeholder: "例：平日 10:00〜20:00 / 土日祝 9:00〜19:00" },
  { key: "closed_days", label: "定休日", rows: 2, max: 500, placeholder: "例：毎週火曜・第3水曜" },
  { key: "address", label: "住所", rows: 2, max: 300, placeholder: "例：東京都世田谷区〇〇1-2-3" },
  { key: "phone", label: "電話番号", rows: 1, max: 50, placeholder: "例：03-0000-0000" },
  { key: "parking", label: "駐車場", rows: 2, max: 500, placeholder: "例：店舗前に2台（無料）" },
  { key: "access", label: "アクセス", rows: 2, max: 500, placeholder: "例：〇〇駅南口から徒歩5分" },
  { key: "reservation", label: "予約方法", rows: 3, max: 1000, placeholder: "例：ホットペッパー・お電話・LINEで受付" },
  { key: "notes", label: "その他（支払い方法など）", rows: 5, max: 2000, placeholder: "例：現金・クレジットカード・PayPay可" },
] as const;

export type SalonKey = (typeof SALON_FIELDS)[number]["key"];
export type SalonValues = Record<SalonKey, string>;

// 保存ボタンを押したあとの結果
export type SaveState = {
  status: "idle" | "success" | "error";
  message: string;
  values: SalonValues; // 画面に表示し直す内容
};
