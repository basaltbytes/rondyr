import type { DomainMessages } from "./en.ts";

export const es: DomainMessages = {
  confirmationPage: {
    title: "Mensaje recibido",
    body: "Tu mensaje se ha registrado.",
  },
  emailLayout: {
    brand: "Rondyr",
    linkFallback: "Si el botón no funciona, copia este enlace en tu navegador:",
    footer: "Rondyr, backend de formularios autoalojado.",
  },
  submissionEmail: {
    colon: ":",
    empty: "(vacío)",
    subject: "Nuevo mensaje",
    intro: (form) => `Nuevo mensaje recibido a través del formulario “${form}”.`,
    form: "Formulario",
    received: "Recibido",
    deliveryId: "ID de entrega",
    duplicates:
      "Rondyr puede enviar la misma entrega dos veces. Dos mensajes con el mismo ID de entrega son duplicados.",
    testSubject: "Mensaje de prueba",
    testIntro: (form) =>
      `Mensaje de prueba enviado desde el panel de Rondyr para el formulario “${form}”.`,
    testNote:
      "Ningún visitante envió este mensaje. Sirve para comprobar que los correos de este formulario llegan a estos destinatarios.",
    sent: "Enviado",
    testId: "ID de prueba",
  },
  recipientConfirmationEmail: {
    subject: "Confirma tu dirección de correo electrónico para Rondyr",
    title: "Confirma tu dirección de correo electrónico",
    greeting: "Hola:",
    intro:
      "Alguien añadió esta dirección como destinataria de los mensajes de un formulario web gestionado por Rondyr. Solo los recibirás cuando confirmes.",
    open: (until) =>
      `Para confirmar, abre este enlace y pulsa el botón. Funciona una sola vez, hasta el ${until} UTC:`,
    action: "Confirmar dirección de correo",
    ignore: "Si no quieres recibir estos mensajes, ignora este correo: no se te enviará nada.",
    reason:
      "Recibes este correo porque esta dirección se añadió como destino de un formulario en Rondyr.",
  },
  invitationEmail: {
    subject: "Invitación a Rondyr",
    title: "Invitación a Rondyr",
    greeting: "Hola:",
    intro:
      "Alguien te ha invitado a unirte a una organización en Rondyr, donde se revisan los mensajes de los formularios de su sitio web.",
    open: (until) =>
      `Abre este enlace para ver la organización y aceptar. Funciona una sola vez, hasta el ${until} UTC:`,
    action: "Ver invitación",
    ignore: "Si no esperabas esta invitación, ignora este correo: no ocurrirá nada sin tu acción.",
    reason: "Recibes este correo porque un administrador invitó esta dirección a Rondyr.",
  },
  otpEmail: {
    subject: "Tu código de acceso a Rondyr",
    title: "Tu código de acceso",
    greeting: "Hola:",
    enterCode: "Introduce este código en la página de inicio de sesión de Rondyr:",
    validity:
      "Este código es válido durante 10 minutos y funciona una sola vez. Si no lo solicitaste, ignora este correo.",
    reason:
      "Recibes este correo porque alguien solicitó un código de acceso para tu cuenta de Rondyr.",
  },
  autoReply: {
    starter: {
      subject: "Hemos recibido tu mensaje ({{form.name}})",
      body: [
        "Hola:",
        "",
        "Hemos recibido tu mensaje enviado a través de {{form.name}} el {{submission.received_at}}.",
        "",
        "Referencia: {{submission.id}}",
      ].join("\n"),
    },
    subjectPrefix: "Confirmación:",
    testPrefix: "[Prueba]",
    testBanner: (formName) =>
      `Respuesta automática de prueba enviada desde el panel de Rondyr para “${formName}”. Ningún visitante recibió este correo.`,
  },
};
