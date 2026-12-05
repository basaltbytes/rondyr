import type { Strings } from "./en.ts";

export const nl: Strings = {
  messages: {
    title: "Berichten",
    folders: { accepted: "Inbox", quarantined: "Te beoordelen", archived: "Gearchiveerd" },
    allForms: "Alle formulieren",
    formFilter: "Formulier",
    empty: "Geen berichten in deze map.",
    loadMore: "Meer laden",
    loading: "Laden…",
    back: "Terug naar de lijst",
    received: "Ontvangen op {date}",
    reasonLabel: "Reden voor beoordeling",
    accept: "Accepteren",
    archive: "Archiveren",
    working: "Opslaan…",
    alreadyDecided:
      "Iemand heeft al een beslissing genomen over dit bericht. De lijst is weer bijgewerkt.",
    noFields: "Dit bericht heeft geen velden.",
  },
  status: {
    received: "Ontvangen",
    classifying: "Wordt geanalyseerd",
    accepted: "Geaccepteerd",
    quarantined: "Te beoordelen",
    archived: "Gearchiveerd",
  },
  reasons: {
    "probable-spam": "Waarschijnlijk spam",
    ambiguous: "Onzekere classificatie",
    "low-relevance": "Niet relevant voor je organisatie",
    solicitation: "Ongevraagde commerciële acquisitie",
    "classification-error": "Analyse niet beschikbaar",
    honeypot: "Honeypotveld ingevuld",
    repetition: "Herhaalde inzendingen",
    "turnstile-failed": "Turnstile-verificatie mislukt",
    "blocked-term": "Geblokkeerd woord of zinsdeel",
    quota: "Daglimiet voor classificatie bereikt",
    unknown: "Vastgehouden ter beoordeling",
  },
  errors: {
    unreachable:
      "Rondyr is op dit moment niet bereikbaar. Er wordt niets getoond totdat Rondyr weer reageert.",
    unauthorized:
      "Rondyr heeft het API-token geweigerd. Maak een token aan in Rondyr, stel het in als RONDYR_API_TOKEN en deploy de site opnieuw.",
    "not-found": "Rondyr kent dit bericht niet, of het hoort bij een andere organisatie.",
    conflict: "Iemand heeft al een beslissing genomen over dit bericht.",
    unexpected: "Rondyr gaf een antwoord dat deze plugin niet begrijpt.",
    "token-missing":
      "RONDYR_API_TOKEN is niet ingesteld. Inzendingen wachten in de wachtrij en deze pagina kan Rondyr niet uitlezen.",
    "token-malformed":
      "RONDYR_API_TOKEN is geen geldig Rondyr API-token (dat begint met rdr_ en is 47 tekens lang). Inzendingen wachten in de wachtrij totdat je het opnieuw instelt met het token uit Rondyr.",
    failed: "Het verzoek is mislukt. Probeer het straks opnieuw.",
  },
  setup: {
    webhookSecretMissing:
      "RONDYR_WEBHOOK_SECRET is niet ingesteld. De site weigert de webhook van Rondyr, waardoor geaccepteerde berichten geen e-mail versturen.",
  },
  queue: {
    summary:
      "In wachtrij voor Rondyr: {pending}. Mislukt: {failed}. Zonder Rondyr-formulier: {unlinked}.",
    retry: "Mislukte inzendingen opnieuw proberen",
    retrying: "Opnieuw proberen…",
    statusUnavailable: "De wachtrij met inzendingen voor Rondyr kan niet worden uitgelezen.",
    unqueued:
      "{count} inzendingen die sinds {date} zijn geaccepteerd, konden niet in de wachtrij voor Rondyr worden geplaatst en staan dus niet in Rondyr. De Forms-plugin heeft ze bewaard: een beheerder kan ze downloaden bij de Rondyr-instellingen.",
  },
  widget: {
    toReview: "Te beoordelen berichten",
    open: "Berichten openen",
  },
  settings: {
    title: "Rondyr",
    adminOnly: "Alleen beheerders kunnen deze instellingen wijzigen.",
    noForms: "Nog geen formulieren. Maak er eerst een aan onder Forms.",
    noDeclaredForms: "Declareer eerst een formulier in astro.config.mjs.",
    rondyrForm: "Rondyr-formulier",
    rondyrFormHelp:
      "Meerdere formulieren kunnen hetzelfde Rondyr-formulier delen, zoals taalversies van één formulier. Een bericht gaat naar de ontvangers van het formulier waarmee het is verstuurd.",
    notLinked: "Niet gekoppeld",
    recipients: "Ontvangers van meldingen",
    recipientsHelp:
      "Eén adres per regel. Elk adres ontvangt een e-mail zodra Rondyr een bericht van dit formulier accepteert.",
    save: "Opslaan",
    saved: "Opgeslagen.",
    invalidEmail: "{email} is geen geldig e-mailadres.",
    tooManyRecipients: "Een formulier mag maximaal {max} ontvangers hebben.",
    webhookUrl: "Webhook-URL om toe te voegen als bestemming van elk gekoppeld Rondyr-formulier",
    unavailable: "De lijst met Rondyr-formulieren kan niet worden geladen:",
    formsEmailsHeld:
      "De Forms-plugin verstuurt geen eigen melding of dagelijks overzicht voor dit formulier: de ontvangers hieronder ontvangen elk bericht zodra Rondyr het accepteert. Een inzending die niet via /api/form loopt, krijgt nog wel de e-mails van de Forms-plugin.",
    autoReplyHeld:
      "Het automatische antwoord dat in Forms is ingesteld, gaat pas naar de bezoeker zodra Rondyr het bericht accepteert, niet eerder. Een bericht in quarantaine krijgt het alleen als iemand het accepteert.",
    formsEmailsNotHeld:
      "De Forms-plugin heeft het laatste bericht van dit formulier direct bij aankomst gemaild, voordat Rondyr het kon classificeren, omdat de site formsPlugin() laadt. Vervang dit in astro.config.mjs door formsWithoutSubmissions() of formsWithRondyr() uit @basaltbytes/emdash-plugin-rondyr.",
    bypassed:
      "{count} inzendingen van dit formulier, van {first} tot {last}, zijn rechtstreeks naar de Forms-plugin verstuurd en staan dus niet in Rondyr. De Forms-plugin heeft er eigen e-mails voor verstuurd. Het Form-blok van de Forms-plugin werkt op deze manier: gebruik in plaats daarvan een blok dat naar /api/form verstuurt.",
    unqueued:
      "{count} inzendingen van dit formulier, van {first} tot {last}, konden niet in de wachtrij voor Rondyr worden geplaatst. Ze staan dus niet in Rondyr en er is geen e-mail voor verstuurd. De Forms-plugin heeft ze bewaard: download de inzendingen sindsdien om ze te lezen.",
    download: "Downloaden uit de Forms-plugin",
    clearUnqueued: "Markeren als afgehandeld",
  },
};
