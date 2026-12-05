import type { Strings } from "./en.ts";

export const es: Strings = {
  messages: {
    title: "Mensajes",
    folders: { accepted: "Bandeja de entrada", quarantined: "Por revisar", archived: "Archivados" },
    allForms: "Todos los formularios",
    formFilter: "Formulario",
    empty: "No hay mensajes en esta carpeta.",
    loadMore: "Cargar más",
    loading: "Cargando…",
    back: "Volver a la lista",
    received: "Recibido el {date}",
    reasonLabel: "Por qué requiere revisión",
    accept: "Aceptar",
    archive: "Archivar",
    working: "Guardando…",
    alreadyDecided: "Alguien ya tomó una decisión sobre este mensaje. La lista está actualizada.",
    noFields: "Este mensaje no tiene campos.",
  },
  status: {
    received: "Recibido",
    classifying: "Analizando",
    accepted: "Aceptado",
    quarantined: "Por revisar",
    archived: "Archivado",
  },
  reasons: {
    "probable-spam": "Spam probable",
    ambiguous: "Clasificación incierta",
    "low-relevance": "Sin relación con tu actividad",
    solicitation: "Prospección comercial no solicitada",
    "classification-error": "Análisis no disponible",
    honeypot: "Campo trampa rellenado",
    repetition: "Envíos repetidos",
    "turnstile-failed": "Falló la verificación de Turnstile",
    "blocked-term": "Palabra o frase bloqueada",
    quota: "Cuota diaria de clasificación alcanzada",
    unknown: "Retenido para revisión",
  },
  errors: {
    unreachable:
      "No se puede conectar con Rondyr en este momento. No se muestra nada hasta que vuelva a responder.",
    unauthorized:
      "Rondyr rechazó el token de API. Crea un token en Rondyr, configúralo como RONDYR_API_TOKEN y vuelve a desplegar el sitio.",
    "not-found": "Rondyr no conoce este mensaje, o pertenece a otra organización.",
    conflict: "Alguien ya tomó una decisión sobre este mensaje.",
    unexpected: "Rondyr devolvió una respuesta que este plugin no entiende.",
    "token-missing":
      "RONDYR_API_TOKEN no está definido. Los envíos esperan en la cola y esta página no puede leer Rondyr.",
    "token-malformed":
      "RONDYR_API_TOKEN no es un token de API de Rondyr, que empieza por rdr_ y tiene 47 caracteres. Los envíos esperan en la cola hasta que vuelvas a configurarlo con el token que mostró Rondyr.",
    failed: "La petición falló. Inténtalo de nuevo en un momento.",
  },
  setup: {
    webhookSecretMissing:
      "RONDYR_WEBHOOK_SECRET no está definido. El sitio rechaza el webhook de Rondyr, así que los mensajes aceptados no envían ningún correo.",
  },
  queue: {
    summary:
      "Pendientes de envío a Rondyr: {pending}. Fallidos: {failed}. Sin formulario de Rondyr: {unlinked}.",
    retry: "Reintentar envíos fallidos",
    retrying: "Reintentando…",
    statusUnavailable: "No se puede leer la cola de envíos para Rondyr.",
    unqueued:
      "{count} envíos aceptados desde el {date} no se pudieron añadir a la cola para Rondyr, así que Rondyr no los tiene. El plugin Forms los conservó: un administrador puede descargarlos en la configuración de Rondyr.",
  },
  widget: {
    toReview: "Mensajes por revisar",
    open: "Abrir mensajes",
  },
  settings: {
    title: "Rondyr",
    adminOnly: "Solo los administradores pueden cambiar esta configuración.",
    noForms: "Todavía no hay formularios. Crea uno primero en Formularios.",
    noDeclaredForms: "Declara primero un formulario en astro.config.mjs.",
    rondyrForm: "Formulario de Rondyr",
    rondyrFormHelp:
      "Varios formularios pueden compartir un mismo formulario de Rondyr, como las versiones en distintos idiomas de un formulario. Cada mensaje va a los destinatarios del formulario desde el que se envió.",
    notLinked: "Sin vincular",
    recipients: "Destinatarios de las notificaciones",
    recipientsHelp:
      "Una dirección por línea. Cada una recibe un correo cuando Rondyr acepta un mensaje de este formulario.",
    save: "Guardar",
    saved: "Guardado.",
    invalidEmail: "{email} no es una dirección de correo electrónico válida.",
    tooManyRecipients: "Un formulario puede tener como máximo {max} destinatarios.",
    webhookUrl:
      "URL de Webhook que debes añadir como destino en cada formulario de Rondyr vinculado",
    unavailable: "No se puede leer la lista de formularios de Rondyr:",
    formsEmailsHeld:
      "El plugin Forms no envía su propia notificación ni su resumen diario para este formulario: los destinatarios de abajo reciben cada mensaje cuando Rondyr lo acepta. Un envío que no pase por /api/form sigue recibiendo los correos del plugin Forms.",
    autoReplyHeld:
      "La respuesta automática configurada en Forms se envía al visitante cuando Rondyr acepta el mensaje, no antes. Un mensaje en cuarentena solo la recibe si alguien lo acepta.",
    formsEmailsNotHeld:
      "El plugin Forms envió por correo el último mensaje de este formulario nada más llegar, antes de que Rondyr lo clasificara, porque el sitio carga formsPlugin(). En astro.config.mjs, reemplázalo por formsWithoutSubmissions() o formsWithRondyr() de @basaltbytes/emdash-plugin-rondyr.",
    bypassed:
      "{count} envíos de este formulario, del {first} al {last}, se enviaron directamente al plugin Forms, así que Rondyr no los tiene. El plugin Forms envió sus propios correos para ellos. El bloque Form del plugin Forms envía de esta forma: muestra el formulario con un bloque que envíe a /api/form.",
    unqueued:
      "{count} envíos de este formulario, del {first} al {last}, no se pudieron añadir a la cola para Rondyr, así que Rondyr no los tiene y no envió ningún correo por ellos. El plugin Forms los conservó: descarga sus envíos desde esa fecha para leerlos.",
    download: "Descargar desde el plugin Forms",
    clearUnqueued: "Marcar como tratado",
  },
};
