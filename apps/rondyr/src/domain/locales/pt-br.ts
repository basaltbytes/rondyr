import type { DomainMessages } from "./en.ts";

export const ptBr: DomainMessages = {
  confirmationPage: {
    title: "Mensagem recebida",
    body: "Sua mensagem foi registrada.",
  },
  emailLayout: {
    brand: "Rondyr",
    linkFallback: "Se o botão não funcionar, copie este link no seu navegador:",
    footer: "Rondyr, backend de formulários auto-hospedado.",
  },
  submissionEmail: {
    colon: ":",
    empty: "(vazio)",
    subject: "Nova mensagem",
    intro: (form) => `Nova mensagem recebida pelo formulário “${form}”.`,
    form: "Formulário",
    received: "Recebida em",
    deliveryId: "ID de entrega",
    duplicates:
      "O Rondyr pode enviar a mesma entrega duas vezes. Duas mensagens com o mesmo ID de entrega são duplicadas.",
    testSubject: "Mensagem de teste",
    testIntro: (form) =>
      `Mensagem de teste enviada pelo painel do Rondyr para o formulário “${form}”.`,
    testNote:
      "Nenhum visitante enviou esta mensagem. Ela verifica se os e-mails deste formulário chegam a estes destinatários.",
    sent: "Enviada em",
    testId: "ID do teste",
  },
  recipientConfirmationEmail: {
    subject: "Confirme seu endereço de e-mail para o Rondyr",
    title: "Confirme seu endereço de e-mail",
    greeting: "Olá,",
    intro:
      "Alguém adicionou este endereço como destinatário das mensagens de um formulário de site gerenciado pelo Rondyr. Você só começará a recebê-las depois de confirmar.",
    open: (until) =>
      `Para confirmar, abra este link e clique no botão. Ele funciona uma vez, até ${until} UTC:`,
    action: "Confirmar endereço de e-mail",
    ignore:
      "Se você não quiser receber estas mensagens, ignore este e-mail: nada será enviado para você.",
    reason:
      "Você está recebendo este e-mail porque este endereço foi adicionado a um destino de formulário do Rondyr.",
  },
  invitationEmail: {
    subject: "Convite para o Rondyr",
    title: "Convite para o Rondyr",
    greeting: "Olá,",
    intro:
      "Alguém convidou você para participar de uma organização no Rondyr, onde as mensagens dos formulários do site são revisadas.",
    open: (until) =>
      `Abra este link para ver a organização e aceitar. Ele funciona uma vez, até ${until} UTC:`,
    action: "Ver convite",
    ignore:
      "Se você não esperava este convite, ignore este e-mail: nada acontece sem a sua confirmação.",
    reason:
      "Você está recebendo este e-mail porque um administrador convidou este endereço para o Rondyr.",
  },
  otpEmail: {
    subject: "Seu código de acesso ao Rondyr",
    title: "Seu código de acesso",
    greeting: "Olá,",
    enterCode: "Digite este código na página de login do Rondyr:",
    validity:
      "Este código vale por 10 minutos e funciona uma vez. Se você não o solicitou, ignore este e-mail.",
    reason:
      "Você está recebendo este e-mail porque alguém solicitou um código de acesso para sua conta do Rondyr.",
  },
  autoReply: {
    starter: {
      subject: "Recebemos sua mensagem ({{form.name}})",
      body: [
        "Olá,",
        "",
        "Recebemos sua mensagem enviada por {{form.name}} em {{submission.received_at}}.",
        "",
        "Referência: {{submission.id}}",
      ].join("\n"),
    },
    subjectPrefix: "Confirmação:",
    testPrefix: "[Teste]",
    testBanner: (formName) =>
      `Resposta automática de teste enviada pelo painel do Rondyr para “${formName}”. Nenhum visitante recebeu este e-mail.`,
  },
};
