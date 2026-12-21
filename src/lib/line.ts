// =====================================================================
// LINEとのやりとりをまとめたファイル
// Webhook・オーナー通知・一斉配信など、LINEを使う場所はすべてここを通す
// （同じ設定をあちこちに書かずに済み、修正も1か所で済むため）
// =====================================================================
import { HTTPFetchError, messagingApi, validateSignature } from "@line/bot-sdk";

// 環境変数を読み込む。入っていなければ、すぐにエラーで止める
// （空のまま動くと「なぜか返信されない」という見つけにくい不具合になるため）
function getEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`環境変数 ${name} が設定されていません（.env.local を確認してください）`);
  }
  return value;
}

// LINEにメッセージを送るための道具（クライアント）
// 必要になったときに1回だけ作り、そのあとは使い回す
let client: messagingApi.MessagingApiClient | null = null;

export function getLineClient(): messagingApi.MessagingApiClient {
  if (!client) {
    client = new messagingApi.MessagingApiClient({
      channelAccessToken: getEnv("LINE_CHANNEL_ACCESS_TOKEN"),
    });
  }
  return client;
}

// 届いた連絡が本当にLINEから来たものかを確かめる
// LINEは「チャネルシークレット」を使って、本文から署名（x-line-signature）を作って送ってくる。
// こちらでも同じ計算をして、一致すれば本物と判断する
export function isValidLineSignature(body: string, signature: string | null): boolean {
  if (!signature) return false;
  return validateSignature(body, getEnv("LINE_CHANNEL_SECRET"), signature);
}

// LINEの1通の文字数の上限（これを超えると送信エラーになる）
const LINE_TEXT_LIMIT = 5000;

// 返信する（replyToken を使う返信は無料で、送れる回数の上限もない）
export async function replyText(replyToken: string, text: string): Promise<void> {
  await getLineClient().replyMessage({
    replyToken,
    messages: [{ type: "text", text: text.slice(0, LINE_TEXT_LIMIT) }],
  });
}

// こちらから送る（プッシュ）。オーナーへの通知などに使う
// ⚠️ 返信と違い、プッシュは無料プランだと月200通までの上限に数えられる
export async function pushText(to: string, text: string): Promise<void> {
  await getLineClient().pushMessage({
    to,
    messages: [{ type: "text", text: text.slice(0, LINE_TEXT_LIMIT) }],
  });
}

// トーク画面に「…」（入力中の表示）を出す。AIが考えている間、お客さんを安心させるため
// 失敗しても返信には影響しないので、エラーは記録だけして無視する
export async function showLoading(userId: string, seconds = 20): Promise<void> {
  try {
    await getLineClient().showLoadingAnimation({ chatId: userId, loadingSeconds: seconds });
  } catch (error) {
    console.warn("入力中の表示に失敗しました:", error);
  }
}

// ---------------------------------------------------------------------
// 一斉配信（友だち全員に送る）
// ⚠️ 「1回の配信 × 友だちの人数」だけ、月の上限（無料プランは200通）を使う
// ---------------------------------------------------------------------

// 配信の結果。失敗したときは、画面に出す理由と、記録用の詳しい理由を返す
export type BroadcastResult =
  | { ok: true }
  | { ok: false; reason: "quota" | "other"; detail: string };

// retryKey：配信1回ごとに付ける「受付番号」（UUID）。
// 電波が悪くて同じ配信をもう一度送ってしまっても、同じ受付番号ならLINEが2回目を受け付けないので、
// お客さんに同じお知らせが2通届くのを防げる
export async function broadcastText(text: string, retryKey: string): Promise<BroadcastResult> {
  try {
    await getLineClient().broadcast({ messages: [{ type: "text", text: text.slice(0, LINE_TEXT_LIMIT) }] }, retryKey);
    return { ok: true };
  } catch (error) {
    if (error instanceof HTTPFetchError) {
      // 409：この受付番号の配信は、もう受け付け済み（＝1回目が届いている）なので成功とみなす
      if (error.status === 409) return { ok: true };
      // 429：今月送れる上限に達している
      if (error.status === 429) return { ok: false, reason: "quota", detail: `429 ${error.body}` };
      return { ok: false, reason: "other", detail: `${error.status} ${error.body}` };
    }
    return { ok: false, reason: "other", detail: String(error) };
  }
}

// 今月の送信状況。limit が null のときは「上限なし」（有料プラン）
export type MonthlyQuota = { limit: number | null; used: number };

export async function getMonthlyQuota(): Promise<MonthlyQuota> {
  const line = getLineClient();
  // 2つの問い合わせは関係がないので、同時に聞いて待ち時間を短くする
  const [quota, consumption] = await Promise.all([line.getMessageQuota(), line.getMessageQuotaConsumption()]);
  return {
    limit: quota.type === "limited" ? (quota.value ?? 0) : null,
    used: consumption.totalUsage,
  };
}
