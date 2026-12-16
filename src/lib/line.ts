// =====================================================================
// LINEとのやりとりをまとめたファイル
// Webhook・オーナー通知・一斉配信など、LINEを使う場所はすべてここを通す
// （同じ設定をあちこちに書かずに済み、修正も1か所で済むため）
// =====================================================================
import { messagingApi, validateSignature } from "@line/bot-sdk";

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

// 返信する（replyToken を使う返信は無料で、送れる回数の上限もない）
export async function replyText(replyToken: string, text: string): Promise<void> {
  await getLineClient().replyMessage({
    replyToken,
    messages: [{ type: "text", text }],
  });
}
