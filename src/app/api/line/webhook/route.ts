// =====================================================================
// LINE Webhook の受け取り窓口
// URL：https://（公開したアドレス）/api/line/webhook
// お客さんがLINEでメッセージを送ると、LINEがここに「届いたよ」と連絡してくる
//
// 今の段階（ステップ3）：届いた文字をそのまま返す「オウム返し」だけ
// ステップ4で、ここをClaudeの回答に入れ替える
// =====================================================================
import type { webhook } from "@line/bot-sdk";
import { isValidLineSignature, replyText } from "@/lib/line";

export async function POST(request: Request) {
  // ① 本文を「加工前の文字列」のまま受け取る
  //    署名の確認は、LINEが送ってきたそのままの文字列で計算する必要があるため
  const body = await request.text();
  const signature = request.headers.get("x-line-signature");

  // ② 本物のLINEからの連絡か確認する。偽物なら、何もせずに断る
  if (!isValidLineSignature(body, signature)) {
    console.warn("署名が一致しないリクエストを拒否しました");
    return new Response("Invalid signature", { status: 401 });
  }

  // ③ 中身を読む。1回の連絡に、複数のできごと（events）がまとめて入っていることがある
  const { events } = JSON.parse(body) as webhook.CallbackRequest;

  // ④ できごとを1つずつ処理する
  //    1つが失敗しても、ほかは処理を続けられるように allSettled を使う
  const results = await Promise.allSettled(events.map(handleEvent));
  for (const r of results) {
    if (r.status === "rejected") console.error("イベント処理でエラー:", r.reason);
  }

  // ⑤ LINEに「受け取りました」と返す
  //    ここで200（成功）を返さないと、LINEはエラーとして扱ってしまう
  return new Response("OK", { status: 200 });
}

// できごと1つ分の処理
async function handleEvent(event: webhook.Event): Promise<void> {
  // 今はテキストメッセージだけに反応する
  // （友だち追加・スタンプ・画像などは、あとのステップで対応）
  if (event.type !== "message" || event.message.type !== "text") return;
  if (!event.replyToken) return;

  // オウム返し
  await replyText(event.replyToken, `「${event.message.text}」と受け取りました`);
}
