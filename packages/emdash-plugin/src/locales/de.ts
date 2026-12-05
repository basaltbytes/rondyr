import type { Strings } from "./en.ts";

export const de: Strings = {
  messages: {
    title: "Nachrichten",
    folders: { accepted: "Posteingang", quarantined: "Zur Prüfung", archived: "Archiviert" },
    allForms: "Alle Formulare",
    formFilter: "Formular",
    empty: "Keine Nachrichten in diesem Ordner.",
    loadMore: "Mehr laden",
    loading: "Wird geladen…",
    back: "Zurück zur Liste",
    received: "Eingegangen am {date}",
    reasonLabel: "Grund für die Prüfung",
    accept: "Akzeptieren",
    archive: "Archivieren",
    working: "Wird gespeichert…",
    alreadyDecided: "Über diese Nachricht wurde bereits entschieden. Die Liste wurde aktualisiert.",
    noFields: "Diese Nachricht enthält keine Felder.",
  },
  status: {
    received: "Eingegangen",
    classifying: "Wird analysiert",
    accepted: "Akzeptiert",
    quarantined: "Zur Prüfung",
    archived: "Archiviert",
  },
  reasons: {
    "probable-spam": "Wahrscheinlicher Spam",
    ambiguous: "Unsichere Klassifizierung",
    "low-relevance": "Kein Bezug zu Ihrer Tätigkeit",
    solicitation: "Unerwünschte Kaltakquise",
    "classification-error": "Analyse nicht verfügbar",
    honeypot: "Honeypot-Feld ausgefüllt",
    repetition: "Wiederholte Einsendungen",
    "turnstile-failed": "Turnstile-Prüfung fehlgeschlagen",
    "blocked-term": "Gesperrtes Wort oder gesperrte Phrase",
    quota: "Tageslimit für Klassifizierungen erreicht",
    unknown: "Zur Prüfung zurückgehalten",
  },
  errors: {
    unreachable:
      "Rondyr ist derzeit nicht erreichbar. Es wird nichts angezeigt, bis wieder eine Antwort eingeht.",
    unauthorized:
      "Rondyr hat das API-Token abgelehnt. Erstellen Sie ein Token in Rondyr, setzen Sie es als RONDYR_API_TOKEN und deployen Sie die Website erneut.",
    "not-found":
      "Rondyr kennt diese Nachricht nicht oder sie gehört zu einer anderen Organisation.",
    conflict: "Über diese Nachricht wurde bereits entschieden.",
    unexpected: "Rondyr hat eine Antwort geliefert, die dieses Plugin nicht versteht.",
    "token-missing":
      "RONDYR_API_TOKEN ist nicht gesetzt. Einsendungen warten in der Warteschlange, und diese Seite kann Rondyr nicht abfragen.",
    "token-malformed":
      "RONDYR_API_TOKEN ist kein gültiges Rondyr-API-Token (beginnt mit rdr_ und hat 47 Zeichen). Einsendungen warten in der Warteschlange, bis wieder das von Rondyr angezeigte Token gesetzt ist.",
    failed: "Die Anfrage ist fehlgeschlagen. Versuchen Sie es gleich erneut.",
  },
  setup: {
    webhookSecretMissing:
      "RONDYR_WEBHOOK_SECRET ist nicht gesetzt. Die Website lehnt den Webhook von Rondyr ab, sodass akzeptierte Nachrichten keine E-Mail auslösen.",
  },
  queue: {
    summary:
      "Warten auf Versand an Rondyr: {pending}. Fehlgeschlagen: {failed}. Ohne Rondyr-Formular: {unlinked}.",
    retry: "Fehlgeschlagene Einsendungen erneut senden",
    retrying: "Wird erneut gesendet…",
    statusUnavailable: "Die Warteschlange der Einsendungen für Rondyr kann nicht gelesen werden.",
    unqueued:
      "{count} seit dem {date} akzeptierte Einsendungen konnten nicht in die Warteschlange für Rondyr gestellt werden und liegen Rondyr daher nicht vor. Das Forms-Plugin hat sie behalten: Ein Administrator kann sie in den Rondyr-Einstellungen herunterladen.",
  },
  widget: {
    toReview: "Nachrichten zur Prüfung",
    open: "Nachrichten öffnen",
  },
  settings: {
    title: "Rondyr",
    adminOnly: "Nur Administratoren können diese Einstellungen ändern.",
    noForms: "Noch keine Formulare. Erstellen Sie zuerst eines unter „Formulare“.",
    noDeclaredForms: "Deklarieren Sie zuerst ein Formular in astro.config.mjs.",
    rondyrForm: "Rondyr-Formular",
    rondyrFormHelp:
      "Mehrere Formulare können sich ein Rondyr-Formular teilen, zum Beispiel Sprachversionen desselben Formulars. Jede Nachricht geht an die Empfänger des Formulars, über das sie gesendet wurde.",
    notLinked: "Nicht verknüpft",
    recipients: "Benachrichtigungsempfänger",
    recipientsHelp:
      "Eine Adresse pro Zeile. Jede erhält eine E-Mail, sobald Rondyr eine Nachricht aus diesem Formular akzeptiert.",
    save: "Speichern",
    saved: "Gespeichert.",
    invalidEmail: "{email} ist keine gültige E-Mail-Adresse.",
    tooManyRecipients: "Ein Formular kann höchstens {max} Empfänger haben.",
    webhookUrl:
      "Webhook-URL, die bei jedem verknüpften Rondyr-Formular als Ziel eingetragen werden muss",
    unavailable: "Die Liste der Rondyr-Formulare kann nicht abgerufen werden:",
    formsEmailsHeld:
      "Das Forms-Plugin sendet für dieses Formular keine eigene Benachrichtigung und keine tägliche Zusammenfassung: Die Empfänger unten erhalten jede Nachricht, sobald Rondyr sie akzeptiert. Einsendungen, die nicht über /api/form laufen, lösen weiterhin die E-Mails des Forms-Plugins aus.",
    autoReplyHeld:
      "Die in Forms eingerichtete automatische Antwort wird erst an den Besucher gesendet, wenn Rondyr die Nachricht akzeptiert, nicht vorher. Eine zur Prüfung zurückgehaltene Nachricht löst sie erst aus, wenn sie akzeptiert wird.",
    formsEmailsNotHeld:
      "Das Forms-Plugin hat die letzte Nachricht dieses Formulars sofort beim Eingang per E-Mail versendet, bevor Rondyr sie klassifiziert hat, weil die Website formsPlugin() lädt. Ersetzen Sie es in astro.config.mjs durch formsWithoutSubmissions() oder formsWithRondyr() aus @basaltbytes/emdash-plugin-rondyr.",
    bypassed:
      "{count} Einsendungen dieses Formulars zwischen {first} und {last} wurden direkt an das Forms-Plugin gesendet und liegen Rondyr daher nicht vor. Das Forms-Plugin hat dafür eigene E-Mails versendet. Der Form-Block des Forms-Plugins sendet auf diesem Weg: Binden Sie das Formular stattdessen mit einem Block ein, der an /api/form sendet.",
    unqueued:
      "{count} Einsendungen dieses Formulars zwischen {first} und {last} konnten nicht in die Warteschlange für Rondyr gestellt werden. Sie liegen Rondyr daher nicht vor und es wurde keine E-Mail dafür gesendet. Das Forms-Plugin hat sie behalten: Laden Sie die Einsendungen ab diesem Zeitpunkt herunter, um sie zu lesen.",
    download: "Aus dem Forms-Plugin herunterladen",
    clearUnqueued: "Als erledigt markieren",
  },
};
