// =====================================================================
// LINE Webhook の受け取り窓口
// URL：https://（公開したアドレス）/api/line/webhook
// お客さんがLINEでメッセージを送ると、LINEがここに「届いたよ」と連絡してくる
//
// 今の段階（ステップ4）：Claude が、お店の情報をもとに回答する
// =====================================================================
import { after } from "next/server";
import type { webhook } from "@line/bot-sdk";
import { isValidLineSignature, replyText, showLoading } from "@/lib/line";
import { answerQuestion, FALLBACK_REPLY } from "@/lib/claude";

// この窓口が動いてよい最長の時間（秒）。Claude の回答を待つ時間を含む
export const maxDuration = 60;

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

  // ④ 返信の作業は「LINEに受け取りましたと返したあと」に行う（after）
  //    Claude の回答には数秒かかるが、LINEは素早い返事を求めるため
  after(async () => {
    const results = await Promise.allSettled(events.map(handleEvent));
    for (const r of results) {
      if (r.status === "rejected") console.error("イベント処理でエラー:", r.reason);
    }
  });

  // ⑤ LINEに「受け取りました」とすぐに返す
  return new Response("OK", { status: 200 });
}

// できごと1つ分の処理
async function handleEvent(event: webhook.Event): Promise<void> {
  // 今はテキストメッセージだけに反応する
  // （友だち追加・スタンプ・画像などは、あとのステップで対応）
  if (event.type !== "message" || event.message.type !== "text") return;
  if (!event.replyToken) return;

  const userId = event.source?.type === "user" ? event.source.userId : undefined;

  // トーク画面に「…」を出して、考え中であることを伝える
  if (userId) await showLoading(userId);

  let reply: string;
  try {
    const answer = await answerQuestion(event.message.text);
    reply = answer.reply;
    // answered（答えられたか）は、ステップ6のオーナー通知で使う。今は記録だけ
    if (!answer.answered) console.log("回答できなかった質問:", event.message.text);
  } catch (error) {
    // Claude やデータベースでエラーが起きても、お客さんを無視しないように謝罪文を返す
    console.error("回答の作成に失敗しました:", error);
    reply = FALLBACK_REPLY;
  }

  await replyText(event.replyToken, reply);
}
