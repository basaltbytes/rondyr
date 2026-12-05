import type { DomainMessages } from "./en.ts";

export const ja: DomainMessages = {
  confirmationPage: {
    title: "メッセージを受け付けました",
    body: "メッセージの送信が完了しました。",
  },
  emailLayout: {
    brand: "Rondyr",
    linkFallback: "ボタンが機能しない場合は、以下のURLをブラウザにコピーして開いてください：",
    footer: "Rondyr · セルフホスト型フォームバックエンド",
  },
  submissionEmail: {
    colon: ":",
    empty: "（未入力）",
    subject: "新着メッセージ",
    intro: (form) => `フォーム「${form}」から新しいメッセージを受信しました。`,
    form: "フォーム",
    received: "受信日時",
    deliveryId: "配信ID",
    duplicates: "同じ配信が複数回送信される場合があります。配信IDが同じメールは重複です。",
    testSubject: "テストメッセージ",
    testIntro: (form) =>
      `フォーム「${form}」のテストメッセージです（Rondyrダッシュボードから送信）。`,
    testNote:
      "訪問者からの送信ではありません。このフォームのメールが宛先に正しく届くことを確認するためのテストです。",
    sent: "送信日時",
    testId: "テストID",
  },
  recipientConfirmationEmail: {
    subject: "Rondyr：メールアドレスの確認",
    title: "メールアドレスの確認",
    greeting: "こんにちは。",
    intro:
      "Rondyrで管理しているWebサイトフォームの通知先として、このメールアドレスが追加されました。確認が完了するまでメッセージは送信されません。",
    open: (until) =>
      `確認するには、以下のリンクを開いてボタンを押してください。このリンクは1回限り、${until} UTCまで有効です：`,
    action: "メールアドレスを確認",
    ignore: "受信を希望されない場合は、このメールを無視してください。メッセージは送信されません。",
    reason:
      "このメールアドレスがRondyrフォームの配信先に追加されたため、このメールをお送りしています。",
  },
  invitationEmail: {
    subject: "Rondyrへの招待",
    title: "Rondyrへの招待",
    greeting: "こんにちは。",
    intro:
      "Rondyrの組織に招待されました。Webサイトフォームから届くメッセージを確認・管理できます。",
    open: (until) =>
      `以下のリンクを開いて組織を確認し、招待を承認してください。このリンクは1回限り、${until} UTCまで有効です：`,
    action: "招待を確認",
    ignore:
      "この招待に心当たりがない場合は、このメールを無視してください。操作しない限り登録は行われません。",
    reason: "管理者がこのメールアドレスをRondyrに招待したため、このメールをお送りしています。",
  },
  otpEmail: {
    subject: "Rondyrサインインコード",
    title: "サインインコード",
    greeting: "こんにちは。",
    enterCode: "Rondyrのサインイン画面で以下のコードを入力してください：",
    validity:
      "このコードは10分間、1回限り有効です。心当たりがない場合は、このメールを無視してください。",
    reason:
      "Rondyrアカウントのサインインコードがリクエストされたため、このメールをお送りしています。",
  },
  autoReply: {
    starter: {
      subject: "メッセージを受け付けました（{{form.name}}）",
      body: [
        "ご連絡ありがとうございます。",
        "",
        "{{submission.received_at}}に「{{form.name}}」から送信されたメッセージを受け付けました。",
        "",
        "受付番号: {{submission.id}}",
      ].join("\n"),
    },
    subjectPrefix: "確認:",
    testPrefix: "[テスト]",
    testBanner: (formName) =>
      `「${formName}」のテスト用自動返信です（Rondyrダッシュボードから送信）。訪問者には送信されていません。`,
  },
};
