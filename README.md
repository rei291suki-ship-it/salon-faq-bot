# サロンFAQ Bot

美容室向けの **LINE FAQ自動応答Bot** です。
お客さんがLINEで送った質問に、お店の情報（営業時間・料金・駐車場・施術内容など）をもとにAIが自動で返事をします。
答えられない質問はオーナーに通知し、スマホの管理画面からFAQやメニューを直せます。

- 本番の住所：https://salon-faq-bot.vercel.app
- 管理画面：https://salon-faq-bot.vercel.app/admin （オーナーのみログイン可）

> ⚠️ このファイルには、鍵などの秘密の値は書きません。実際の値は `.env.local`（GitHubには上がらない）と Vercel の設定に入っています。

---

## 1. できること

| # | 機能 | 説明 |
|---|---|---|
| 1 | 自動返信 | LINEで届いた質問に、数秒で返事をします |
| 2 | FAQ回答 | 管理画面に登録した店舗情報・FAQ・メニューだけをもとに答えます（書いていないことは勝手に答えません） |
| 3 | オーナー通知 | 答えられなかった質問は、オーナーのLINEに通知し、「未対応」として記録します |
| 4 | 管理画面 | スマホで、店舗情報・FAQ・メニュー・料金を編集できます |
| 5 | 一斉配信 | LINEの友だち全員にお知らせを送れます |
| 6 | 会話履歴 | お客さんとBotのやりとりをすべて保存し、管理画面で見られます |

---

## 2. 使っているサービスと役割

| サービス | 役割 |
|---|---|
| **LINE Messaging API** | お客さんとのやりとりの窓口。質問を受け取り、返事・通知・配信を送る |
| **Claude API**（モデル：`claude-opus-5-5`） | お店の情報を読んで、返事の文章を作る。答えられたかどうかも判断する |
| **Supabase**（シドニー） | データの保管場所（店舗情報・FAQ・メニュー・会話・未対応・配信の記録）と、管理画面のログイン |
| **Vercel**（シドニー `syd1`） | プログラムを動かす場所。GitHubに上げると自動で公開される |
| **Next.js / TypeScript / Tailwind CSS** | プログラムと画面を作る道具 |

> Vercel の実行場所を Supabase と同じシドニーにしています（`vercel.json`）。離れていると管理画面が遅くなるためです。

### 質問が来たときの流れ

```
お客さん（LINE）
   │ 質問
   ▼
LINE ──→ Vercel（/api/line/webhook）
            │ ① 本当にLINEからの連絡か確かめる（署名の確認）
            │ ② 質問を保存し、直近の会話を読む
            │ ③ Claude に、店舗情報・FAQ・メニューをもとに返事を作ってもらう
            │ ④ LINEで返事を送り、返事も保存する
            │ ⑤ 答えられなかったら「未対応」に記録し、オーナーに通知
            ▼
         お客さんに返事が届く
```

---

## 3. 管理画面の使い方

スマホで https://salon-faq-bot.vercel.app/admin を開き、オーナーのメールアドレスとパスワードでログインします。
画面の下にタブが6つあります。

| タブ | できること |
|---|---|
| 🔔 未対応 | Botが答えられなかった質問の一覧。「会話を見る」で前後のやりとりを確認し、対応したら「対応済みにする」 |
| 💬 FAQ | よくある質問と答えの追加・編集・削除・一時停止 |
| ✂️ メニュー | メニュー名・料金・所要時間の追加・編集・削除・一時停止（料金を空にすると「料金はお問い合わせ」） |
| 🏠 店舗 | 店名・営業時間・定休日・住所・駐車場などの編集 |
| 🕘 履歴 | お客さんごとの会話を、LINEのような吹き出しで表示 |
| 📣 配信 | 友だち全員へのお知らせ送信。今月あと送れる通数と、過去の配信の記録も見られます |

- 編集した内容は、**次の質問からすぐに**Botの返事に反映されます。
- FAQとメニューで内容が食い違うと、Botが迷うので注意してください（例：料金をFAQにも書いた場合）。
- 新しい管理者アカウントは作れない設定です（知らない人が登録できないようにするため）。

### 画面の様子（スマホ表示）

<!-- 画像は docs/screenshots/ にあります。お客さんの名前は「お客さんA」に置き換えています -->
| 🔔 未対応 | 💬 FAQ | ✂️ メニュー |
|---|---|---|
| <img src="docs/screenshots/01-unanswered.png" width="240" alt="未対応の一覧"> | <img src="docs/screenshots/02-faqs.png" width="240" alt="FAQの一覧"> | <img src="docs/screenshots/03-menus.png" width="240" alt="メニュー・料金の一覧"> |

| 🏠 店舗 | 🕘 履歴 | 📣 配信 |
|---|---|---|
| <img src="docs/screenshots/04-salon.png" width="240" alt="店舗情報の編集"> | <img src="docs/screenshots/05-history.png" width="240" alt="会話履歴（主要5質問への回答）"> | <img src="docs/screenshots/06-broadcast.png" width="240" alt="一斉配信"> |

---

## 4. 設定（環境変数）の一覧

見本は `.env.example` にあります。パソコンでは `.env.local` に、本番では Vercel に同じ名前で登録します。

| 名前 | 内容 | どこで手に入れるか |
|---|---|---|
| `LINE_CHANNEL_SECRET` | LINEからの連絡が本物か確かめる合言葉 | LINE Developers → チャネル →「チャネル基本設定」 |
| `LINE_CHANNEL_ACCESS_TOKEN` | Botがメッセージを送るための鍵（長期） | LINE Developers → チャネル →「Messaging API設定」 |
| `LINE_OWNER_USER_ID` | オーナーへの通知先のLINEユーザーID | オーナーがBotに話しかけたときの記録から取得 |
| `ANTHROPIC_API_KEY` | Claude を使うための鍵 | platform.claude.com → API Keys |
| `NEXT_PUBLIC_SUPABASE_URL` | データベースの住所（公開してOK） | Supabase → Project Settings → Data API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 公開用の鍵（公開してOK） | Supabase → Project Settings → API Keys |
| `SUPABASE_SERVICE_ROLE_KEY` | サーバーだけで使う強力な鍵。**絶対に公開しない** | Supabase → Project Settings → API Keys |

Vercel への登録（ターミナルで）：

```bash
vercel env add 名前 production
```

---

## 5. 動かし方

### パソコンで動かす

```bash
npm install          # 必要な部品を入れる（最初の1回だけ）
npm run dev          # 開発用に起動 → http://localhost:3000
```

公開前の確認：

```bash
npx tsc --noEmit     # 型のまちがいがないか
npm run lint         # 書き方のまちがいがないか
npm run build        # 本番用に組み立てられるか
npm start -- -p 3100 # 組み立てたものを起動して確認
```

> パソコンで動かしても、LINEからの連絡は本番（Vercel）に届きます。LINEで試すときは本番に公開してから確かめます。

### 本番に公開する

`main` ブランチを GitHub に上げると、Vercel が自動で公開します（1〜2分）。

```bash
git add -A
git commit -m "変更内容"
git push
```

### データベースの表を作り直すとき

表の設計図は `supabase/migrations/` にあります。Supabase の SQL Editor に貼り付けて実行します。
すべての表は「ログインしたオーナーだけが使える」設定（RLS）になっています。

---

## 6. 困ったときの確認場所

| 症状 | 見る場所 |
|---|---|
| Botが返事をしない | Vercel → プロジェクト → Logs（エラーが出ていないか） |
| 返事の内容がおかしい | 管理画面の FAQ・メニュー・店舗情報に、食い違いや古い情報がないか |
| 通知が来ない | 今月の通数が残っているか（📣 配信タブ）、`LINE_OWNER_USER_ID` が正しいか |
| 管理画面に入れない | Supabase → Authentication → Users（オーナーのアカウントがあるか） |

- ⚠️ Vercel の無料プランでは、**記録（ログ）は30分しか残りません。** おかしいと思ったら、すぐに確認してください。
- Claude でエラーが起きたときは、お客さんに「ただいま自動応答がうまく動いていません。お電話で…」と返すようになっています。

---

## 7. 気をつけること

- **LINEの送信上限**：無料プランでは、こちらから送るメッセージ（オーナー通知・一斉配信）は**月200通まで**です。一斉配信は「1回 × 友だちの人数」だけ使います。返事（お客さんへの返信）は数に入りません。友だちが増えたら、LINE公式アカウントの有料プランを検討してください。
- **Vercelの商用利用**：Vercel の無料プラン（Hobby）は、お店の仕事などの**商用利用ができません**。実際のお店で使うときは Pro プラン（月20ドル〜）にしてください。
- **Claude の料金**：質問1件ごとに料金がかかります。安くしたい場合は `src/lib/claude.ts` の `MODEL` を変更できます。
- **個人情報**：お客さんのLINEの表示名と会話を保存しています。お店で使うときは、そのことをお客さんに知らせる文章（プライバシーのお知らせ）を用意すると安心です。

---

## 8. ファイルの場所（主なもの）

```
src/
├── app/
│   ├── api/line/webhook/route.ts   LINEからの連絡を受け取る入口
│   └── admin/                      管理画面
│       ├── login/                  ログイン画面
│       └── (main)/                 ログイン後の画面（タブごとにフォルダ）
│           ├── page.tsx            🔔 未対応
│           ├── faqs/               💬 FAQ
│           ├── menus/              ✂️ メニュー
│           ├── salon/              🏠 店舗
│           ├── history/            🕘 履歴
│           └── broadcast/          📣 配信
├── lib/
│   ├── line.ts                     LINEとのやりとり（返信・通知・配信）
│   ├── claude.ts                   Claudeに返事を作ってもらう
│   ├── conversation.ts             会話の保存・読み込み
│   ├── notify.ts                   未対応の記録とオーナー通知
│   ├── format-date.ts              日時を日本時間で表示
│   └── supabase/                   データベースとログインの接続
└── proxy.ts                        管理画面の見張り役（未ログインならログイン画面へ）
supabase/migrations/                データベースの表の設計図
vercel.json                         Vercelの設定（実行場所：シドニー）
```
