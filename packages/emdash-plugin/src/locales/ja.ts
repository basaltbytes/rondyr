import type { Strings } from "./en.ts";

export const ja: Strings = {
  messages: {
    title: "メッセージ",
    folders: { accepted: "受信トレイ", quarantined: "要確認", archived: "アーカイブ済み" },
    allForms: "すべてのフォーム",
    formFilter: "フォーム",
    empty: "このフォルダにはメッセージがありません。",
    loadMore: "さらに読み込む",
    loading: "読み込み中…",
    back: "一覧に戻る",
    received: "{date}に受信",
    reasonLabel: "確認が必要な理由",
    accept: "承認",
    archive: "アーカイブ",
    working: "保存中…",
    alreadyDecided: "このメッセージはすでに処理されています。一覧を最新の状態に更新しました。",
    noFields: "このメッセージには項目がありません。",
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
    ambiguous: "分類が不確実",
    "low-relevance": "業務との関連性が低い",
    solicitation: "望まれない営業メッセージ",
    "classification-error": "分析を利用できません",
    honeypot: "ハニーポットフィールドに入力あり",
    repetition: "繰り返しの送信",
    "turnstile-failed": "Turnstile認証に失敗",
    "blocked-term": "ブロックされた語句を含む",
    quota: "1日の分類上限に到達",
    unknown: "確認のため保留中",
  },
  errors: {
    unreachable: "現在Rondyrに接続できません。応答が戻るまで何も表示されません。",
    unauthorized:
      "RondyrがAPIトークンを拒否しました。Rondyrでトークンを作成し、RONDYR_API_TOKENに設定してからサイトを再デプロイしてください。",
    "not-found": "このメッセージはRondyrに存在しないか、別の組織に属しています。",
    conflict: "このメッセージはすでに処理されています。",
    unexpected: "このプラグインが解釈できない応答をRondyrから受け取りました。",
    "token-missing":
      "RONDYR_API_TOKENが設定されていません。送信はキューで待機しており、このページはRondyrを読み取れません。",
    "token-malformed":
      "RONDYR_API_TOKENは有効なRondyr APIトークンではありません（rdr_で始まる47文字である必要があります）。Rondyrに表示されたトークンを再設定するまで、送信はキューで待機します。",
    failed: "リクエストに失敗しました。しばらくしてからもう一度お試しください。",
  },
  setup: {
    webhookSecretMissing:
      "RONDYR_WEBHOOK_SECRETが設定されていません。サイトがRondyrのWebhookを拒否するため、承認されたメッセージのメールは送信されません。",
  },
  queue: {
    summary:
      "Rondyrへの送信待ち: {pending}件 · 失敗: {failed}件 · Rondyrフォーム未連携: {unlinked}件",
    retry: "失敗した送信を再試行",
    retrying: "再試行中…",
    statusUnavailable: "Rondyr向けの送信キューを読み取れません。",
    unqueued:
      "{date}以降に受け付けた{count}件の送信をRondyrのキューに追加できなかったため、Rondyrには保存されていません。Formsプラグインに保持されているため、管理者はRondyr設定からダウンロードできます。",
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
      "1つのフォームの多言語版など、複数のフォームで同じRondyrフォームを共有できます。メッセージは送信元フォームの宛先に届きます。",
    notLinked: "未連携",
    recipients: "通知の送信先",
    recipientsHelp:
      "1行につき1つのメールアドレスを入力してください。Rondyrがこのフォームのメッセージを承認すると、各アドレスにメールが届きます。",
    save: "保存",
    saved: "保存しました。",
    invalidEmail: "{email}は有効なメールアドレスではありません。",
    tooManyRecipients: "1つのフォームに設定できる送信先は最大{max}件です。",
    webhookUrl: "連携する各Rondyrフォームの送信先として追加するWebhook URL",
    unavailable: "Rondyrフォームの一覧を読み取れません：",
    formsEmailsHeld:
      "このフォームでは、Formsプラグイン独自の通知や日次ダイジェストは送信されません。Rondyrがメッセージを承認した後に、以下の送信先へ届きます。/api/formを経由しない送信には、引き続きFormsプラグインのメールが送信されます。",
    autoReplyHeld:
      "Formsで設定された自動返信は、Rondyrがメッセージを承認した後に訪問者へ送信されます（それ以前には送信されません）。隔離中のメッセージには、誰かが承認した場合にのみ送信されます。",
    formsEmailsNotHeld:
      "サイトがformsPlugin()を読み込んでいるため、このフォームの直近のメッセージはRondyrによる分類の前にFormsプラグインから即座にメール送信されました。astro.config.mjsで、@basaltbytes/emdash-plugin-rondyrのformsWithoutSubmissions()またはformsWithRondyr()に置き換えてください。",
    bypassed:
      "このフォームの{first}から{last}までの{count}件の送信はFormsプラグインへ直接送信されたため、Rondyrには保存されていません。Formsプラグインが独自のメールを送信しました。FormsプラグインのFormブロックはこの方法で送信します。代わりに/api/formへ送信するブロックでフォームを表示してください。",
    unqueued:
      "このフォームの{first}から{last}までの{count}件の送信はRondyrのキューに追加できなかったため、Rondyrには保存されておらず、メールも送信されていません。Formsプラグインに保持されているため、それ以降の送信をダウンロードして確認してください。",
    download: "Formsプラグインからダウンロード",
    clearUnqueued: "対応済みにする",
  },
};
