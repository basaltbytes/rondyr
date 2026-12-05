import type { Strings } from "./en.ts";

export const ja: Strings = {
  messages: {
    title: "メッセージ",
    folders: { accepted: "受信トレイ", quarantined: "要確認", archived: "アーカイブ済み" },
    allForms: "すべてのフォーム",
    formFilter: "フォーム",
    empty: "このフォルダにメッセージはありません。",
    loadMore: "さらに読み込む",
    loading: "読み込み中…",
    back: "一覧に戻る",
    received: "{date}に受信",
    reasonLabel: "要確認の理由",
    accept: "承認",
    archive: "アーカイブ",
    working: "保存中…",
    alreadyDecided: "このメッセージはすでに処理済みです。一覧を最新の状態に更新しました。",
    noFields: "このメッセージには入力項目がありません。",
  },
  status: {
    received: "受信済み",
    classifying: "分析中",
    accepted: "承認済み",
    quarantined: "要確認",
    archived: "アーカイブ済み",
  },
  reasons: {
    "probable-spam": "スパムの可能性高",
    ambiguous: "判定が不確実",
    "low-relevance": "事業との関連性が低い",
    solicitation: "営業目的のメッセージ",
    "classification-error": "AI分析エラー",
    honeypot: "ハニーポット入力あり",
    repetition: "繰り返し送信",
    "turnstile-failed": "Turnstile検証に失敗",
    "blocked-term": "ブロックワードに一致",
    quota: "1日の分類上限に到達",
    unknown: "要確認のため保留中",
  },
  errors: {
    unreachable: "現在Rondyrに接続できません。応答が戻るまで一覧は表示されません。",
    unauthorized:
      "RondyrでAPIトークンが拒否されました。Rondyrでトークンを作成し、RONDYR_API_TOKENに設定してからサイトを再デプロイしてください。",
    "not-found": "このメッセージはRondyrに存在しないか、別の組織に属しています。",
    conflict: "このメッセージはすでに処理済みです。",
    unexpected: "Rondyrから解釈できない応答が返されました。",
    "token-missing":
      "RONDYR_API_TOKENが設定されていません。送信データはキューで待機しており、このページからRondyrのデータを取得できません。",
    "token-malformed":
      "RONDYR_API_TOKENの形式が無効です（rdr_で始まる47文字のトークンである必要があります）。Rondyrで発行されたトークンを再設定するまで、送信データはキューで待機します。",
    failed: "リクエストに失敗しました。しばらくしてから再度お試しください。",
  },
  setup: {
    webhookSecretMissing:
      "RONDYR_WEBHOOK_SECRETが設定されていません。RondyrからのWebhookが拒否されるため、承認済みメッセージの通知メールは送信されません。",
  },
  queue: {
    summary: "Rondyrへの送信待ち：{pending}件 · 失敗：{failed}件 · フォーム未連携：{unlinked}件",
    retry: "失敗した送信を再試行",
    retrying: "再試行中…",
    statusUnavailable: "Rondyr向けの送信キューを読み取れませんでした。",
    unqueued:
      "{date}以降に受け付けた{count}件の送信データをRondyrのキューに追加できなかったため、Rondyrには保存されていません。Formsプラグインに保持されているため、管理者はRondyr設定からダウンロードできます。",
  },
  widget: {
    toReview: "要確認のメッセージ",
    open: "メッセージを開く",
  },
  settings: {
    title: "Rondyr",
    adminOnly: "これらの設定を変更できるのは管理者のみです。",
    noForms: "フォームがまだありません。先に「Forms」で作成してください。",
    noDeclaredForms: "先にastro.config.mjsでフォームを宣言してください。",
    rondyrForm: "Rondyrフォーム",
    rondyrFormHelp:
      "同じフォームの多言語版など、複数のフォームで1つのRondyrフォームを共有できます。メッセージは送信元フォームの通知先に届きます。",
    notLinked: "未連携",
    recipients: "通知の送信先",
    recipientsHelp:
      "1行につき1件のメールアドレスを入力してください。Rondyrがこのフォームのメッセージを承認すると、各アドレスにメールが届きます。",
    save: "保存",
    saved: "保存しました。",
    invalidEmail: "{email}は有効なメールアドレスではありません。",
    tooManyRecipients: "1つのフォームに設定できる通知先は最大{max}件です。",
    webhookUrl: "連携する各Rondyrフォームの配信先として追加するWebhook URL",
    unavailable: "Rondyrフォームの一覧を読み取れませんでした：",
    formsEmailsHeld:
      "このフォームでは、Formsプラグイン独自の通知メールや日次ダイジェストは送信されません。Rondyrがメッセージを承認した後に、以下の通知先へ届きます。/api/formを経由しない送信には、引き続きFormsプラグインからメールが送信されます。",
    autoReplyHeld:
      "Formsで設定された自動返信は、Rondyrがメッセージを承認した後に訪問者へ送信されます（それ以前には送信されません）。要確認のメッセージは、承認された場合にのみ送信されます。",
    formsEmailsNotHeld:
      "サイトがformsPlugin()を読み込んでいるため、このフォームの直近のメッセージはRondyrの分類を待たずにFormsプラグインから即座にメール送信されました。astro.config.mjsで、@basaltbytes/emdash-plugin-rondyrのformsWithoutSubmissions()またはformsWithRondyr()に置き換えてください。",
    bypassed:
      "{first}から{last}までの{count}件の送信がFormsプラグインへ直接送られたため、Rondyrには保存されていません（Formsプラグインから独自のメールが送信されています）。FormsプラグインのFormブロックはこの方法で送信されるため、代わりに/api/formへ送信するブロックを使用してください。",
    unqueued:
      "{first}から{last}までの{count}件の送信をRondyrのキューに追加できなかったため、Rondyrには保存されておらず、メールも送信されていません。Formsプラグインに保持されているため、それ以降の送信データをダウンロードして確認してください。",
    download: "Formsプラグインからダウンロード",
    clearUnqueued: "対応済みにする",
  },
};
