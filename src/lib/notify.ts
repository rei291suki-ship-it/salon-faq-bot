// =====================================================================
// Botが答えられなかった質問を記録し、オーナーにLINEで知らせる部品
//
//   ・すべて unanswered_questions 表に記録する（管理画面の「未対応一覧」で使う）
//   ・オーナーへの通知は、同じお客さんにつき30分に1回まで
//     （プッシュは月200通の上限があるので、続けて届いたときに使い切らないため）
//
// ここでのエラーは、お客さんへの返信には関係しないので、記録だけして投げない
// =====================================================================
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { pushText } from "@/lib/line";

const NOTIFY_INTERVAL_MINUTES = 30;
const QUESTION_PREVIEW_LIMIT = 300; // 通知に載せる質問の最大文字数

type UnansweredInput = {
  userId: string;
  messageId: string | null; // messages 表に保存した、お客さんのメッセージのID
  question: string;
  reason: "unanswered" | "error"; // AIが答えられなかった／エラーで答えを作れなかった
};

export async function recordUnanswered({ userId, messageId, question, reason }: UnansweredInput): Promise<void> {
  try {
    const db = getSupabaseAdmin();

    // ① 同じお客さんについて、30分以内にもう通知していないか調べる
    //    （①を②より先に行うことで、今回の記録が判定に混ざらないようにしている）
    const since = new Date(Date.now() - NOTIFY_INTERVAL_MINUTES * 60 * 1000).toISOString();
    const { data: recent, error: recentError } = await db
      .from("unanswered_questions")
      .select("id")
      .eq("line_user_id", userId)
      .eq("owner_notified", true)
      .gte("created_at", since)
      .limit(1);
    if (recentError) throw recentError;
    const alreadyNotified = (recent ?? []).length > 0;

    // ② 答えられなかった質問として記録する
    const { data: row, error: insertError } = await db
      .from("unanswered_questions")
      .insert({ line_user_id: userId, message_id: messageId, question })
      .select("id")
      .single();
    if (insertError) throw insertError;

    if (alreadyNotified) {
      console.log("30分以内に通知済みのお客さんなので、今回は通知せず記録だけしました");
      return;
    }

    // ③ オーナーのIDが設定されていなければ、通知はできない
    const ownerId = process.env.LINE_OWNER_USER_ID;
    if (!ownerId) {
      console.warn("LINE_OWNER_USER_ID が未設定のため、オーナーに通知できませんでした");
      return;
    }

    // ④ 通知文を作る（お客さんの表示名を入れて、誰からの質問かわかるようにする）
    const { data: user } = await db
      .from("line_users")
      .select("display_name")
      .eq("line_user_id", userId)
      .maybeSingle();
    const name = user?.display_name ?? "（名前不明）";
    const preview =
      question.length > QUESTION_PREVIEW_LIMIT ? `${question.slice(0, QUESTION_PREVIEW_LIMIT)}…` : question;
    const headline =
      reason === "error"
        ? "【要対応】自動応答でエラーが起き、お客様に回答できませんでした"
        : "【要対応】Botが答えられなかった質問です";

    // お客さんに何と伝えたかを、オーナーにも知らせる（返信するときの参考にするため）
    const toldCustomer =
      reason === "error"
        ? "お客様には「お電話でお問い合わせください」とお伝えしています。"
        : "お客様には「スタッフから改めて連絡する」とお伝えしています。";

    const text = `${headline}

お客様：${name} さん
質問：${preview}

${toldCustomer}
LINE公式アカウントアプリのチャットから返信してください。`;

    // ⑤ 送って、「通知済み」の印を付ける
    await pushText(ownerId, text);
    const { error: updateError } = await db
      .from("unanswered_questions")
      .update({ owner_notified: true })
      .eq("id", row.id);
    if (updateError) throw updateError;
  } catch (error) {
    console.error("答えられなかった質問の記録・通知に失敗しました:", error);
  }
}
