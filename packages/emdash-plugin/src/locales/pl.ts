import type { Strings } from "./en.ts";

export const pl: Strings = {
  messages: {
    title: "Wiadomości",
    folders: {
      accepted: "Skrzynka odbiorcza",
      quarantined: "Do sprawdzenia",
      archived: "Zarchiwizowane",
    },
    allForms: "Wszystkie formularze",
    formFilter: "Formularz",
    empty: "Brak wiadomości w tym folderze.",
    loadMore: "Załaduj więcej",
    loading: "Ładowanie…",
    back: "Powrót do listy",
    received: "Odebrano {date}",
    reasonLabel: "Dlaczego wymaga sprawdzenia",
    accept: "Zaakceptuj",
    archive: "Archiwizuj",
    working: "Zapisywanie…",
    alreadyDecided:
      "Ktoś już podjął decyzję w sprawie tej wiadomości. Lista została zaktualizowana.",
    noFields: "Ta wiadomość nie zawiera żadnych pól.",
  },
  status: {
    received: "Odebrana",
    classifying: "W trakcie analizy",
    accepted: "Zaakceptowana",
    quarantined: "Do sprawdzenia",
    archived: "Zarchiwizowana",
  },
  reasons: {
    "probable-spam": "Prawdopodobny spam",
    ambiguous: "Niepewna klasyfikacja",
    "low-relevance": "Niezwiązane z Twoją działalnością",
    solicitation: "Niezamówiona oferta handlowa",
    "classification-error": "Analiza niedostępna",
    honeypot: "Wypełniono pole honeypot",
    repetition: "Powtarzające się zgłoszenia",
    "turnstile-failed": "Nieudana weryfikacja Turnstile",
    "blocked-term": "Zablokowane słowo lub fraza",
    quota: "Osiągnięto dzienny limit klasyfikacji",
    unknown: "Wstrzymane do sprawdzenia",
  },
  errors: {
    unreachable:
      "Nie można teraz połączyć się z Rondyrem. Do czasu przywrócenia połączenia nic nie zostanie wyświetlone.",
    unauthorized:
      "Rondyr odrzucił token API. Utwórz token w Rondyrze, zapisz go jako RONDYR_API_TOKEN i ponownie wdróż stronę.",
    "not-found": "Rondyr nie rozpoznał tej wiadomości lub należy ona do innej organizacji.",
    conflict: "Ktoś już podjął decyzję w sprawie tej wiadomości.",
    unexpected: "Rondyr zwrócił odpowiedź, której ta wtyczka nie rozumie.",
    "token-missing":
      "Zmienna RONDYR_API_TOKEN nie jest ustawiona. Zgłoszenia czekają w kolejce, a ta strona nie może odczytać danych z Rondyra.",
    "token-malformed":
      "RONDYR_API_TOKEN nie jest prawidłowym tokenem API Rondyra (zaczyna się od rdr_ i ma 47 znaków). Zgłoszenia czekają w kolejce, dopóki nie ustawisz tokenu pokazanego przez Rondyr.",
    failed: "Żądanie nie powiodło się. Spróbuj ponownie za chwilę.",
  },
  setup: {
    webhookSecretMissing:
      "Zmienna RONDYR_WEBHOOK_SECRET nie jest ustawiona. Strona odrzuca webhook Rondyra, więc zaakceptowane wiadomości nie wysyłają e-maili.",
  },
  queue: {
    summary:
      "Oczekujące na wysłanie do Rondyra: {pending}. Nieudane: {failed}. Bez formularza Rondyra: {unlinked}.",
    retry: "Ponów nieudane zgłoszenia",
    retrying: "Ponawianie…",
    statusUnavailable: "Nie można odczytać kolejki zgłoszeń do Rondyra.",
    unqueued:
      "Liczba zgłoszeń zaakceptowanych od {date}, których nie udało się dodać do kolejki Rondyra: {count}. Rondyr ich nie ma. Wtyczka Forms je zachowała: administrator może je pobrać w ustawieniach Rondyra.",
  },
  widget: {
    toReview: "Wiadomości do sprawdzenia",
    open: "Otwórz wiadomości",
  },
  settings: {
    title: "Rondyr",
    adminOnly: "Tylko administratorzy mogą zmieniać te ustawienia.",
    noForms: "Brak formularzy. Najpierw utwórz formularz w sekcji Formularze.",
    noDeclaredForms: "Najpierw zadeklaruj formularz w astro.config.mjs.",
    rondyrForm: "Formularz Rondyra",
    rondyrFormHelp:
      "Kilka formularzy może współdzielić jeden formularz Rondyra, na przykład różne wersje językowe tego samego formularza. Wiadomość trafia do odbiorców formularza, z którego została wysłana.",
    notLinked: "Niepowiązany",
    recipients: "Odbiorcy powiadomień",
    recipientsHelp:
      "Jeden adres w wierszu. Każdy odbiorca dostaje e-mail, gdy Rondyr zaakceptuje wiadomość z tego formularza.",
    save: "Zapisz",
    saved: "Zapisano.",
    invalidEmail: "{email} nie jest prawidłowym adresem e-mail.",
    tooManyRecipients: "Formularz może mieć maksymalnie {max} odbiorców.",
    webhookUrl:
      "URL webhooka do dodania jako miejsce docelowe każdego powiązanego formularza Rondyra",
    unavailable: "Nie można odczytać listy formularzy Rondyra:",
    formsEmailsHeld:
      "Wtyczka Forms nie wysyła własnych powiadomień ani dziennego podsumowania dla tego formularza: poniżsi odbiorcy otrzymują każdą wiadomość po jej zaakceptowaniu przez Rondyr. Zgłoszenie wysłane z pominięciem /api/form nadal uruchamia e-maile wtyczki Forms.",
    autoReplyHeld:
      "Automatyczna odpowiedź skonfigurowana we wtyczce Forms jest wysyłana do odwiedzającego dopiero po zaakceptowaniu wiadomości przez Rondyr. Wiadomość w kwarantannie otrzyma ją tylko wtedy, gdy ktoś ją zaakceptuje.",
    formsEmailsNotHeld:
      "Wtyczka Forms wysłała e-mail z ostatnią wiadomością z tego formularza natychmiast po jej nadejściu, zanim Rondyr ją sklasyfikował, ponieważ strona ładuje formsPlugin(). W pliku astro.config.mjs zamień je na formsWithoutSubmissions() lub formsWithRondyr() z @basaltbytes/emdash-plugin-rondyr.",
    bypassed:
      "Liczba zgłoszeń z tego formularza (od {first} do {last}) wysłanych bezpośrednio do wtyczki Forms: {count}. Rondyr ich nie ma, a wtyczka Forms wysłała dla nich własne e-maile. Tak działa blok Form wtyczki Forms: zamiast niego użyj bloku wysyłającego dane na /api/form.",
    unqueued:
      "Liczba zgłoszeń z tego formularza (od {first} do {last}), których nie udało się dodać do kolejki Rondyra: {count}. Rondyr ich nie ma i nie wysłał dla nich żadnego e-maila. Wtyczka Forms je zachowała: pobierz jej zgłoszenia z tego okresu, aby je przeczytać.",
    download: "Pobierz z wtyczki Forms",
    clearUnqueued: "Oznacz jako obsłużone",
  },
};
