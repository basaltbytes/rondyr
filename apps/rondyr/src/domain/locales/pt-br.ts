import type { DomainMessages } from "./en.ts";

export const ptBr: DomainMessages = {
  confirmationPage: {
    title: "Mensagem recebida",
    body: "Sua mensagem foi registrada.",
  },
  emailLayout: {
    brand: "Rondyr",
    linkFallback: "Se o botão não funcionar, copie e cole este link no navegador:",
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
      "Nenhum visitante enviou esta mensagem. Ela serve para verificar se os e-mails deste formulário chegam a estes destinatários.",
    sent: "Enviada em",
    testId: "ID do teste",
  },
  recipientConfirmationEmail: {
    subject: "Confirme seu endereço de e-mail no Rondyr",
    title: "Confirme seu endereço de e-mail",
    greeting: "Olá,",
    intro:
      "Alguém adicionou este endereço como destinatário das mensagens de um formulário gerenciado pelo Rondyr. Você só começará a recebê-las após confirmar.",
    open: (until) =>
      `Para confirmar, abra este link e clique no botão. Ele funciona uma única vez, até ${until} UTC:`,
    action: "Confirmar endereço de e-mail",
    ignore:
      "Se você não quiser receber estas mensagens, basta ignorar este e-mail: nada será enviado para você.",
    reason:
      "Você recebeu este e-mail porque este endereço foi adicionado como destino de um formulário no Rondyr.",
  },
  invitationEmail: {
    subject: "Convite para o Rondyr",
    title: "Convite para o Rondyr",
    greeting: "Olá,",
    intro:
      "Alguém convidou você para participar de uma organização no Rondyr, onde são revisadas as mensagens dos formulários do site.",
    open: (until) =>
      `Abra este link para ver a organização e aceitar o convite. Ele funciona uma única vez, até ${until} UTC:`,
    action: "Ver convite",
    ignore:
      "Se você não esperava este convite, basta ignorar este e-mail: nada será alterado sem a sua confirmação.",
    reason:
      "Você recebeu este e-mail porque um administrador convidou este endereço para o Rondyr.",
  },
  otpEmail: {
    subject: "Seu código de acesso ao Rondyr",
    title: "Seu código de acesso",
    greeting: "Olá,",
    enterCode: "Digite este código na página de login do Rondyr:",
    validity:
      "Este código vale por 10 minutos e pode ser usado apenas uma vez. Se você não o solicitou, basta ignorar este e-mail.",
    reason:
      "Você recebeu este e-mail porque alguém solicitou um código de acesso para a sua conta do Rondyr.",
  },
  autoReply: {
    starter: {
      subject: "Recebemos sua mensagem ({{form.name}})",
      body: [
        "Olá,",
        "",
        "Recebemos sua mensagem enviada via {{form.name}} em {{submission.received_at}}.",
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
