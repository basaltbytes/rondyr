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
    reasonLabel: "Motivo della revisione",
    accept: "Accetta",
    archive: "Archivia",
    working: "Salvataggio…",
    alreadyDecided: "Questo messaggio è già stato gestito. L’elenco è stato aggiornato.",
    noFields: "Questo messaggio non contiene campi.",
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
      "Impossibile raggiungere Rondyr in questo momento. Non viene mostrato nulla finché non torna a rispondere.",
    unauthorized:
      "Rondyr ha rifiutato il token API. Crea un token in Rondyr, impostalo come RONDYR_API_TOKEN ed esegui di nuovo il deploy del sito.",
    "not-found": "Rondyr non trova questo messaggio, oppure appartiene a un’altra organizzazione.",
    conflict: "Questo messaggio è già stato gestito.",
    unexpected: "Rondyr ha restituito una risposta che questo plugin non riconosce.",
    "token-missing":
      "RONDYR_API_TOKEN non è impostato. Gli invii restano in coda e questa pagina non può leggere i dati da Rondyr.",
    "token-malformed":
      "RONDYR_API_TOKEN non è un token API Rondyr valido (deve iniziare con rdr_ ed essere lungo 47 caratteri). Gli invii restano in coda finché non imposti il token mostrato da Rondyr.",
    failed: "La richiesta non è riuscita. Riprova tra poco.",
  },
  setup: {
    webhookSecretMissing:
      "RONDYR_WEBHOOK_SECRET non è impostato. Il sito rifiuta il webhook di Rondyr, quindi per i messaggi accettati non viene inviata alcuna email.",
  },
  queue: {
    summary:
      "In attesa di invio a Rondyr: {pending}. Non riusciti: {failed}. Senza modulo Rondyr: {unlinked}.",
    retry: "Riprova gli invii non riusciti",
    retrying: "Nuovo tentativo in corso…",
    statusUnavailable: "Impossibile leggere la coda degli invii per Rondyr.",
    unqueued:
      "Non è stato possibile mettere in coda per Rondyr {count} invii accettati dal {date}, quindi Rondyr non li ha ricevuti. Il plugin Forms li ha conservati: un amministratore può scaricarli dalle impostazioni di Rondyr.",
  },
  widget: {
    toReview: "Messaggi da esaminare",
    open: "Apri messaggi",
  },
  settings: {
    title: "Rondyr",
    adminOnly: "Solo gli amministratori possono modificare queste impostazioni.",
    noForms: "Nessun modulo disponibile. Creane prima uno nella sezione Moduli.",
    noDeclaredForms: "Dichiara prima un modulo in astro.config.mjs.",
    rondyrForm: "Modulo Rondyr",
    rondyrFormHelp:
      "Più moduli possono condividere lo stesso modulo Rondyr, ad esempio le diverse versioni linguistiche di un modulo. Ogni messaggio viene inviato ai destinatari del modulo da cui è stato inviato.",
    notLinked: "Non collegato",
    recipients: "Destinatari delle notifiche",
    recipientsHelp:
      "Un indirizzo per riga. Ogni destinatario riceve un’email quando Rondyr accetta un messaggio di questo modulo.",
    save: "Salva",
    saved: "Salvato.",
    invalidEmail: "{email} non è un indirizzo email valido.",
    tooManyRecipients: "Un modulo può avere al massimo {max} destinatari.",
    webhookUrl: "URL del webhook da aggiungere come destinazione in ogni modulo Rondyr collegato",
    unavailable: "Impossibile leggere l’elenco dei moduli Rondyr:",
    formsEmailsHeld:
      "Il plugin Forms non invia la propria notifica né il riepilogo giornaliero per questo modulo: i destinatari qui sotto ricevono ogni messaggio solo dopo che Rondyr lo ha accettato. Gli invii che non passano da /api/form ricevono comunque le email del plugin Forms.",
    autoReplyHeld:
      "La risposta automatica configurata in Forms viene inviata al visitatore solo quando Rondyr accetta il messaggio, non prima. Un messaggio in quarantena la riceve solo se viene accettato.",
    formsEmailsNotHeld:
      "Il plugin Forms ha inviato via email l’ultimo messaggio di questo modulo appena arrivato, prima che Rondyr lo classificasse, perché il sito carica formsPlugin(). In astro.config.mjs, sostituiscilo con formsWithoutSubmissions() o formsWithRondyr() da @basaltbytes/emdash-plugin-rondyr.",
    bypassed:
      "{count} invii di questo modulo, dal {first} al {last}, sono stati inoltrati direttamente al plugin Forms, quindi Rondyr non li ha ricevuti. Il plugin Forms ha inviato le proprie email per questi messaggi. Il blocco Form del plugin Forms invia in questo modo: usa invece un blocco che invii a /api/form.",
    unqueued:
      "Non è stato possibile mettere in coda per Rondyr {count} invii di questo modulo (dal {first} al {last}), quindi Rondyr non li ha ricevuti e non ha inviato alcuna email. Il plugin Forms li ha conservati: scarica gli invii a partire da quella data per leggerli.",
    download: "Scarica dal plugin Forms",
    clearUnqueued: "Segna come gestiti",
  },
};
