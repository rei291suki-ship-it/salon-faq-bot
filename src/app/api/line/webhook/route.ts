// =====================================================================
// LINE Webhook の受け取り窓口
// URL：https://（公開したアドレス）/api/line/webhook
// お客さんがLINEでメッセージを送ると、LINEがここに「届いたよ」と連絡してくる
//
// 今の段階（ステップ6）：Claude が、お店の情報と直前の会話をもとに回答し、やりとりを保存する。
//                       答えられなかった質問は記録して、オーナーにLINEで知らせる
// =====================================================================
import { after } from "next/server";
import type { webhook } from "@line/bot-sdk";
import { isValidLineSignature, replyText, showLoading } from "@/lib/line";
import { answerQuestion, FALLBACK_REPLY } from "@/lib/claude";
import { getRecentHistory, saveMessage, setFollowing, upsertLineUser } from "@/lib/conversation";
import { recordUnanswered } from "@/lib/notify";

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
  // 1対1のトークのときだけ、お客さんのIDがわかる（グループ招待などは対象外）
  const userId = event.source?.type === "user" ? event.source.userId : undefined;

  // 友だち追加・ブロックを記録する
  // （友だち追加のあいさつは、LINE公式アカウントの「あいさつメッセージ」が送る）
  if (event.type === "follow" && userId) {
    await upsertLineUser(userId);
    return;
  }
  if (event.type === "unfollow" && userId) {
    await setFollowing(userId, false);
    return;
  }

  // ここから先はテキストメッセージだけに反応する（スタンプ・画像などは対象外）
  if (event.type !== "message" || event.message.type !== "text") return;
  if (!event.replyToken || !userId) return;
  const question = event.message.text;

  // トーク画面に「…」を出して、考え中であることを伝える
  await showLoading(userId);

  // ① お客さんを登録し、直近の会話を読み込む（同時に行って時間を短縮）
  //    履歴は「今回のメッセージを保存する前」に読むので、今回の分は含まれない
  const [, history] = await Promise.all([upsertLineUser(userId), getRecentHistory(userId)]);

  // ② お客さんのメッセージを保存する（回答に失敗しても、質問は記録に残るように先に保存）
  const messageId = await saveMessage(userId, "user", question);

  // ③ Claude に回答を作ってもらう
  let reply: string;
  let needsOwner: "unanswered" | "error" | null = null; // オーナーに知らせる必要があるか
  try {
    const answer = await answerQuestion(question, history);
    reply = answer.reply;
    if (!answer.answered) needsOwner = "unanswered";
  } catch (error) {
    // Claude やデータベースでエラーが起きても、お客さんを無視しないように謝罪文を返す
    console.error("回答の作成に失敗しました:", error);
    reply = FALLBACK_REPLY;
    needsOwner = "error";
  }

  // ④ 返信して、Botの返信も保存する（お客さんを待たせないよう、通知より先に返信する）
  await replyText(event.replyToken, reply);
  await saveMessage(userId, "bot", reply);

  // ⑤ 答えられなかったときは、記録してオーナーに知らせる
  if (needsOwner) {
    await recordUnanswered({ userId, messageId, question, reason: needsOwner });
  }
}
