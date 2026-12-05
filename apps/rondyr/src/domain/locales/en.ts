/**
 * All user-facing texts produced by the Worker domain: the visitor confirmation
 * page and every transactional or notification email. Other locale files implement
 * `DomainMessages`, so TypeScript catches any missing or mismatched entry.
 */
export interface DomainMessages {
  readonly confirmationPage: {
    readonly title: string;
    readonly body: string;
  };
  readonly emailLayout: {
    readonly brand: string;
    readonly linkFallback: string;
    readonly footer: string;
  };
  readonly submissionEmail: {
    /** Punctuation between a label and its value (for example `:` in English, ` :` in French). */
    readonly colon: string;
    readonly empty: string;
    readonly subject: string;
    readonly intro: (form: string) => string;
    readonly form: string;
    readonly received: string;
    readonly deliveryId: string;
    readonly duplicates: string;
    readonly testSubject: string;
    readonly testIntro: (form: string) => string;
    readonly testNote: string;
    readonly sent: string;
    readonly testId: string;
  };
  readonly recipientConfirmationEmail: {
    readonly subject: string;
    readonly title: string;
    readonly greeting: string;
    readonly intro: string;
    readonly open: (until: string) => string;
    readonly action: string;
    readonly ignore: string;
    readonly reason: string;
  };
  readonly invitationEmail: {
    readonly subject: string;
    readonly title: string;
    readonly greeting: string;
    readonly intro: string;
    readonly open: (until: string) => string;
    readonly action: string;
    readonly ignore: string;
    readonly reason: string;
  };
  readonly otpEmail: {
    readonly subject: string;
    readonly title: string;
    readonly greeting: string;
    readonly enterCode: string;
    readonly validity: string;
    readonly reason: string;
  };
  readonly autoReply: {
    readonly starter: {
      readonly subject: string;
      readonly body: string;
    };
    readonly subjectPrefix: string;
    readonly testPrefix: string;
    readonly testBanner: (formName: string) => string;
  };
}

export const en: DomainMessages = {
  confirmationPage: {
    title: "Message received",
    body: "Your message has been recorded.",
  },
  emailLayout: {
    brand: "Rondyr",
    linkFallback: "If the button does not work, copy this link into your browser:",
    footer: "Rondyr, self-hosted form backend.",
  },
  submissionEmail: {
    colon: ":",
    empty: "(empty)",
    subject: "New message",
    intro: (form) => `New message received through the form “${form}”.`,
    form: "Form",
    received: "Received",
    deliveryId: "Delivery ID",
    duplicates:
      "Rondyr may send the same delivery twice. Two messages with the same delivery ID are duplicates.",
    testSubject: "Test message",
    testIntro: (form) => `Test message sent from the Rondyr dashboard for the form “${form}”.`,
    testNote:
      "No visitor sent this message. It checks that the emails of this form reach these recipients.",
    sent: "Sent",
    testId: "Test ID",
  },
  recipientConfirmationEmail: {
    subject: "Confirm your email address for Rondyr",
    title: "Confirm your email address",
    greeting: "Hello,",
    intro:
      "Someone added this address as a recipient of the messages of a website form handled by Rondyr. You will get them only after you confirm.",
    open: (until) =>
      `To confirm, open this link and press the button. It works once, until ${until} UTC:`,
    action: "Confirm email address",
    ignore: "If you do not want these messages, ignore this email: nothing will be sent to you.",
    reason:
      "You are receiving this email because this address was added to a Rondyr form destination.",
  },
  invitationEmail: {
    subject: "Invitation to Rondyr",
    title: "Invitation to Rondyr",
    greeting: "Hello,",
    intro:
      "Someone invited you to join an organization on Rondyr, where the messages of its website forms are reviewed.",
    open: (until) =>
      `Open this link to see the organization and accept. It works once, until ${until} UTC:`,
    action: "View invitation",
    ignore:
      "If you did not expect this invitation, ignore this email: nothing happens without you.",
    reason: "You are receiving this email because an administrator invited this address to Rondyr.",
  },
  otpEmail: {
    subject: "Your Rondyr sign-in code",
    title: "Your sign-in code",
    greeting: "Hello,",
    enterCode: "Enter this code on the Rondyr sign-in page:",
    validity:
      "This code stays valid for 10 minutes and works once. If you did not ask for it, ignore this email.",
    reason:
      "You are receiving this email because someone asked for a sign-in code for your Rondyr account.",
  },
  autoReply: {
    starter: {
      subject: "We received your message ({{form.name}})",
      body: [
        "Hello,",
        "",
        "We received your message sent through {{form.name}} on {{submission.received_at}}.",
        "",
        "Reference: {{submission.id}}",
      ].join("\n"),
    },
    subjectPrefix: "Confirmation:",
    testPrefix: "[Test]",
    testBanner: (formName) =>
      `Test auto-reply sent from the Rondyr dashboard for “${formName}”. No visitor received this email.`,
  },
};
