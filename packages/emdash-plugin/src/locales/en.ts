/**
 * Every text the plugin shows in the EmDash admin, in English. Other locale
 * files implement `Strings`, so TypeScript catches any missing or mismatched key.
 */
export const en = {
  messages: {
    title: "Messages",
    folders: { accepted: "Inbox", quarantined: "To review", archived: "Archived" },
    allForms: "All forms",
    formFilter: "Form",
    empty: "No messages in this folder.",
    loadMore: "Load more",
    loading: "Loading…",
    back: "Back to the list",
    received: "Received {date}",
    reasonLabel: "Why it needs a review",
    accept: "Accept",
    archive: "Archive",
    working: "Saving…",
    alreadyDecided: "Someone already decided on this message. The list is up to date again.",
    noFields: "This message has no fields.",
  },
  status: {
    received: "Received",
    classifying: "Being analyzed",
    accepted: "Accepted",
    quarantined: "To review",
    archived: "Archived",
  },
  reasons: {
    "probable-spam": "Probable spam",
    ambiguous: "Uncertain classification",
    "low-relevance": "Unrelated to your business",
    solicitation: "Unsolicited sales outreach",
    "classification-error": "Analysis unavailable",
    honeypot: "Honeypot field filled",
    repetition: "Repeated submissions",
    "turnstile-failed": "Turnstile verification failed",
    "blocked-term": "Blocked word or phrase",
    quota: "Daily classification quota reached",
    unknown: "Held for review",
  },
  errors: {
    unreachable: "Rondyr can't be reached right now. Nothing is shown until it answers again.",
    unauthorized:
      "Rondyr refused the API token. Create a token in Rondyr, set it as RONDYR_API_TOKEN, and deploy the site again.",
    "not-found": "Rondyr doesn't know this message, or it belongs to another organization.",
    conflict: "Someone already decided on this message.",
    unexpected: "Rondyr sent an answer this plugin doesn't understand.",
    "token-missing":
      "RONDYR_API_TOKEN isn't set. Submissions wait in the queue, and this page can't read Rondyr.",
    "token-malformed":
      "RONDYR_API_TOKEN isn't a Rondyr API token, which starts with rdr_ and has 47 characters. Submissions wait in the queue until it is set again with the token Rondyr showed.",
    failed: "The request failed. Try again in a moment.",
  },
  setup: {
    webhookSecretMissing:
      "RONDYR_WEBHOOK_SECRET isn't set. The site refuses Rondyr's webhook, so accepted messages send no email.",
  },
  queue: {
    summary:
      "Waiting to be sent to Rondyr: {pending}. Failed: {failed}. Without a Rondyr form: {unlinked}.",
    retry: "Retry failed submissions",
    retrying: "Retrying…",
    statusUnavailable: "The queue of submissions for Rondyr can't be read.",
    unqueued:
      "{count} submissions accepted since {date} could not be put in the queue for Rondyr, so Rondyr doesn't have them. The Forms plugin kept them: an administrator can download them in Rondyr settings.",
  },
  widget: {
    toReview: "Messages to review",
    open: "Open messages",
  },
  settings: {
    title: "Rondyr",
    adminOnly: "Only administrators can change these settings.",
    noForms: "No forms yet. Create one under Forms first.",
    noDeclaredForms: "Declare a form in astro.config.mjs first.",
    rondyrForm: "Rondyr form",
    rondyrFormHelp:
      "Several forms can share a Rondyr form, such as the language versions of one form. A message goes to the recipients of the form it was sent from.",
    notLinked: "Not linked",
    recipients: "Notification recipients",
    recipientsHelp:
      "One address per line. Each one gets an email when Rondyr accepts a message of this form.",
    save: "Save",
    saved: "Saved.",
    invalidEmail: "{email} isn't a valid email address.",
    tooManyRecipients: "A form can have at most {max} recipients.",
    webhookUrl: "Webhook URL to add as a destination of each linked Rondyr form",
    unavailable: "The list of Rondyr forms can't be read:",
    formsEmailsHeld:
      "The Forms plugin doesn't send its own notification or daily digest for this form: the recipients below get each message once Rondyr accepts it. A post that doesn't go through /api/form still gets the Forms plugin's emails.",
    autoReplyHeld:
      "The auto-reply set in Forms goes to the visitor when Rondyr accepts the message, not before. A message in quarantine gets it only if someone accepts it.",
    formsEmailsNotHeld:
      "The Forms plugin emailed the last message of this form as soon as it arrived, before Rondyr classified it, because the site loads formsPlugin(). In astro.config.mjs, replace it with formsWithoutSubmissions() or formsWithRondyr() from @basaltbytes/emdash-plugin-rondyr.",
    bypassed:
      "{count} submissions of this form, from {first} to {last}, were posted straight to the Forms plugin, so Rondyr doesn't have them. The Forms plugin sent its own emails for them. The Forms plugin's Form block posts this way: render the form with a block that posts to /api/form instead.",
    unqueued:
      "{count} submissions of this form, from {first} to {last}, could not be put in the queue for Rondyr, so Rondyr doesn't have them and sent no email for them. The Forms plugin kept them: download its submissions since then to read them.",
    download: "Download from the Forms plugin",
    clearUnqueued: "Mark as handled",
  },
};

export type Strings = typeof en;
