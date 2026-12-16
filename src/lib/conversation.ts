// =====================================================================
// 会話履歴の保存・読み込みをまとめた部品
//   line_users … お客さん（友だち）の一覧
//   messages   … お客さんとBotのやりとり
//
// ここでのエラーは「記録に失敗した」だけなので、お客さんへの返信は止めない。
// そのため、各関数の中でエラーを記録して、呼び出し元には投げない作りにしている
// =====================================================================
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { getLineClient } from "@/lib/line";

export type ChatRole = "user" | "bot";
export type ChatMessage = { role: ChatRole; content: string };

// Claude に渡す直近の会話の件数と、「新しい話題」とみなす間隔
const HISTORY_LIMIT = 10;
const HISTORY_WINDOW_MINUTES = 30;

// ---------------------------------------------------------------------
// お客さんを登録する（すでにいれば、最終メッセージ日時などを更新する）
// ---------------------------------------------------------------------
export async function upsertLineUser(userId: string): Promise<void> {
  try {
    const db = getSupabaseAdmin();

    // 表示名がまだなければ、LINEから取得する（毎回取得すると無駄なので）
    const { data: existing } = await db
      .from("line_users")
      .select("display_name")
      .eq("line_user_id", userId)
      .maybeSingle();

    let displayName = existing?.display_name ?? null;
    if (!displayName) {
      try {
        const profile = await getLineClient().getProfile(userId);
        displayName = profile.displayName;
      } catch (error) {
        console.warn("LINEの表示名を取得できませんでした:", error);
      }
    }

    const { error } = await db.from("line_users").upsert({
      line_user_id: userId,
      display_name: displayName,
      is_following: true,
      last_message_at: new Date().toISOString(),
    });
    if (error) throw error;
  } catch (error) {
    console.error("お客さんの登録に失敗しました:", error);
  }
}

// ---------------------------------------------------------------------
// 友だち追加（true）・ブロック（false）を記録する
// ---------------------------------------------------------------------
export async function setFollowing(userId: string, isFollowing: boolean): Promise<void> {
  try {
    const { error } = await getSupabaseAdmin()
      .from("line_users")
      .upsert({ line_user_id: userId, is_following: isFollowing });
    if (error) throw error;
  } catch (error) {
    console.error("友だち状態の記録に失敗しました:", error);
  }
}

// ---------------------------------------------------------------------
// メッセージを1件保存する。保存できたら、そのメッセージのIDを返す
// （IDは、ステップ6で「答えられなかった質問」と結びつけるのに使う）
// ---------------------------------------------------------------------
export async function saveMessage(
  userId: string,
  role: ChatRole,
  content: string,
): Promise<string | null> {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from("messages")
      .insert({ line_user_id: userId, role, content })
      .select("id")
      .single();
    if (error) throw error;
    return data.id as string;
  } catch (error) {
    console.error("メッセージの保存に失敗しました:", error);
    return null;
  }
}

// ---------------------------------------------------------------------
// 直近の会話を、古い順に取り出す（Claude に会話の流れを伝えるため）
// 30分以上前のやりとりは「別の話題」とみなして含めない
// ---------------------------------------------------------------------
export async function getRecentHistory(userId: string): Promise<ChatMessage[]> {
  try {
    const since = new Date(Date.now() - HISTORY_WINDOW_MINUTES * 60 * 1000).toISOString();
    const { data, error } = await getSupabaseAdmin()
      .from("messages")
      .select("role, content")
      .eq("line_user_id", userId)
      .gte("created_at", since)
      .order("created_at", { ascending: false }) // 新しい順に10件取り…
      .limit(HISTORY_LIMIT);
    if (error) throw error;
    return (data as ChatMessage[]).reverse(); // …古い順に並べ直す
  } catch (error) {
    console.error("会話履歴の読み込みに失敗しました:", error);
    return []; // 読めなくても、今のメッセージだけで回答はできる
  }
}
