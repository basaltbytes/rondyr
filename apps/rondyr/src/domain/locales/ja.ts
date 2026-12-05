import type { DomainMessages } from "./en.ts";

export const ja: DomainMessages = {
  confirmationPage: {
    title: "メッセージを受け付けました",
    body: "メッセージを記録しました。",
  },
  emailLayout: {
    brand: "Rondyr",
    linkFallback: "ボタンが機能しない場合は、以下のリンクをブラウザにコピーして開いてください：",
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
    duplicates: "Rondyrは同じ配信を2回送信することがあります。配信IDが同じ2通のメールは重複です。",
    testSubject: "テストメッセージ",
    testIntro: (form) =>
      `フォーム「${form}」について、Rondyrダッシュボードから送信されたテストメッセージです。`,
    testNote:
      "訪問者から送信されたメッセージではありません。このフォームのメールが宛先に届くことを確認するためのものです。",
    sent: "送信日時",
    testId: "テストID",
  },
  recipientConfirmationEmail: {
    subject: "Rondyrのメールアドレスを確認してください",
    title: "メールアドレスの確認",
    greeting: "こんにちは。",
    intro:
      "Rondyrで管理されているWebサイトのフォームから届くメッセージの送信先として、このメールアドレスが追加されました。確認を完了するまでメッセージは送信されません。",
    open: (until) =>
      `確認するには、以下のリンクを開いてボタンを押してください。このリンクは1回限り、${until} UTCまで有効です：`,
    action: "メールアドレスを確認",
    ignore:
      "これらのメッセージを受け取りたくない場合は、このメールを無視してください。何も送信されません。",
    reason:
      "このメールアドレスがRondyrフォームの送信先に追加されたため、このメールをお送りしています。",
  },
  invitationEmail: {
    subject: "Rondyrへの招待",
    title: "Rondyrへの招待",
    greeting: "こんにちは。",
    intro: "Webサイトフォームのメッセージを確認・管理するRondyrの組織に招待されました。",
    open: (until) =>
      `以下のリンクを開いて組織を確認し、招待を承認してください。このリンクは1回限り、${until} UTCまで有効です：`,
    action: "招待を確認",
    ignore:
      "この招待に心当たりがない場合は、このメールを無視してください。操作しない限り何も起こりません。",
    reason: "管理者がこのメールアドレスをRondyrに招待したため、このメールをお送りしています。",
  },
  otpEmail: {
    subject: "Rondyrサインインコード",
    title: "サインインコード",
    greeting: "こんにちは。",
    enterCode: "Rondyrのサインインページで以下のコードを入力してください：",
    validity:
      "このコードは10分間、1回限り有効です。心当たりがない場合は、このメールを無視してください。",
    reason:
      "お使いのRondyrアカウントでサインインコードがリクエストされたため、このメールをお送りしています。",
  },
  autoReply: {
    starter: {
      subject: "メッセージを受け付けました（{{form.name}}）",
      body: [
        "お問い合わせありがとうございます。",
        "",
        "{{submission.received_at}}に{{form.name}}から送信されたメッセージを受け付けました。",
        "",
        "受付番号: {{submission.id}}",
      ].join("\n"),
    },
    subjectPrefix: "確認:",
    testPrefix: "[テスト]",
    testBanner: (formName) =>
      `「${formName}」について、Rondyrダッシュボードから送信されたテスト用自動返信です。訪問者には送信されていません。`,
  },
};
