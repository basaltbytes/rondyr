import type { Strings } from "./en.ts";

export const it: Strings = {
  messages: {
    title: "Messaggi",
    folders: { accepted: "Posta in arrivo", quarantined: "Da esaminare", archived: "Archiviati" },
    allForms: "Tutti i moduli",
    formFilter: "Modulo",
    empty: "Nessun messaggio in questa cartella.",
    loadMore: "Carica altri",
    loading: "Caricamento…",
    back: "Torna all’elenco",
    received: "Ricevuto il {date}",
    reasonLabel: "Perché richiede una revisione",
    accept: "Accetta",
    archive: "Archivia",
    working: "Salvataggio…",
    alreadyDecided: "Qualcuno ha già deciso su questo messaggio. L’elenco è di nuovo aggiornato.",
    noFields: "Questo messaggio non ha campi.",
  },
  status: {
    received: "Ricevuto",
    classifying: "In analisi",
    accepted: "Accettato",
    quarantined: "Da esaminare",
    archived: "Archiviato",
  },
  reasons: {
    "probable-spam": "Spam probabile",
    ambiguous: "Classificazione incerta",
    "low-relevance": "Non pertinente alla tua attività",
    solicitation: "Proposta commerciale non richiesta",
    "classification-error": "Analisi non disponibile",
    honeypot: "Campo honeypot compilato",
    repetition: "Invii ripetuti",
    "turnstile-failed": "Verifica Turnstile non riuscita",
    "blocked-term": "Parola o frase bloccata",
    quota: "Quota giornaliera di classificazione raggiunta",
    unknown: "Trattenuto per revisione",
  },
  errors: {
    unreachable:
      "Rondyr non è raggiungibile in questo momento. Non viene mostrato nulla finché non torna a rispondere.",
    unauthorized:
      "Rondyr ha rifiutato il token API. Crea un token in Rondyr, impostalo come RONDYR_API_TOKEN e riesegui il deploy del sito.",
    "not-found":
      "Rondyr non conosce questo messaggio, oppure appartiene a un’altra organizzazione.",
    conflict: "Qualcuno ha già deciso su questo messaggio.",
    unexpected: "Rondyr ha inviato una risposta che questo plugin non comprende.",
    "token-missing":
      "RONDYR_API_TOKEN non è impostato. Gli invii attendono in coda e questa pagina non può leggere da Rondyr.",
    "token-malformed":
      "RONDYR_API_TOKEN non è un token API Rondyr, che inizia con rdr_ ed è lungo 47 caratteri. Gli invii attendono in coda finché non viene reimpostato con il token mostrato da Rondyr.",
    failed: "La richiesta non è riuscita. Riprova tra un momento.",
  },
  setup: {
    webhookSecretMissing:
      "RONDYR_WEBHOOK_SECRET non è impostato. Il sito rifiuta il webhook di Rondyr, quindi i messaggi accettati non inviano alcuna email.",
  },
  queue: {
    summary:
      "In attesa di invio a Rondyr: {pending}. Non riusciti: {failed}. Senza un modulo Rondyr: {unlinked}.",
    retry: "Riprova gli invii non riusciti",
    retrying: "Nuovo tentativo…",
    statusUnavailable: "Impossibile leggere la coda degli invii per Rondyr.",
    unqueued:
      "{count} invii accettati dal {date} non hanno potuto essere messi in coda per Rondyr, quindi Rondyr non li ha. Il plugin Forms li ha conservati: un amministratore può scaricarli nelle impostazioni di Rondyr.",
  },
  widget: {
    toReview: "Messaggi da esaminare",
    open: "Apri messaggi",
  },
  settings: {
    title: "Rondyr",
    adminOnly: "Solo gli amministratori possono modificare queste impostazioni.",
    noForms: "Nessun modulo ancora. Creane prima uno in Moduli.",
    noDeclaredForms: "Dichiara prima un modulo in astro.config.mjs.",
    rondyrForm: "Modulo Rondyr",
    rondyrFormHelp:
      "Più moduli possono condividere un modulo Rondyr, come le versioni linguistiche dello stesso modulo. Un messaggio viene inviato ai destinatari del modulo da cui è partito.",
    notLinked: "Non collegato",
    recipients: "Destinatari delle notifiche",
    recipientsHelp:
      "Un indirizzo per riga. Ciascuno riceve un’email quando Rondyr accetta un messaggio di questo modulo.",
    save: "Salva",
    saved: "Salvato.",
    invalidEmail: "{email} non è un indirizzo email valido.",
    tooManyRecipients: "Un modulo può avere al massimo {max} destinatari.",
    webhookUrl: "URL del webhook da aggiungere come destinazione di ogni modulo Rondyr collegato",
    unavailable: "Impossibile leggere l’elenco dei moduli Rondyr:",
    formsEmailsHeld:
      "Il plugin Forms non invia la propria notifica né il riepilogo giornaliero per questo modulo: i destinatari qui sotto ricevono ogni messaggio una volta che Rondyr lo accetta. Un invio che non passa da /api/form riceve comunque le email del plugin Forms.",
    autoReplyHeld:
      "La risposta automatica impostata in Forms viene inviata al visitatore quando Rondyr accetta il messaggio, non prima. Un messaggio in quarantena la riceve solo se qualcuno lo accetta.",
    formsEmailsNotHeld:
      "Il plugin Forms ha inviato via email l’ultimo messaggio di questo modulo appena arrivato, prima che Rondyr lo classificasse, perché il sito carica formsPlugin(). In astro.config.mjs, sostituiscilo con formsWithoutSubmissions() o formsWithRondyr() da @basaltbytes/emdash-plugin-rondyr.",
    bypassed:
      "{count} invii di questo modulo, dal {first} al {last}, sono stati inviati direttamente al plugin Forms, quindi Rondyr non li ha. Il plugin Forms ha inviato le proprie email per essi. Il blocco Form del plugin Forms invia in questo modo: mostra il modulo con un blocco che invia a /api/form.",
    unqueued:
      "{count} invii di questo modulo, dal {first} al {last}, non hanno potuto essere messi in coda per Rondyr, quindi Rondyr non li ha e non ha inviato alcuna email per essi. Il plugin Forms li ha conservati: scarica i suoi invii da quella data per leggerli.",
    download: "Scarica dal plugin Forms",
    clearUnqueued: "Segna come gestiti",
  },
};
