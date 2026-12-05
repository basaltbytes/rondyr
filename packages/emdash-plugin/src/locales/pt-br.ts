import type { Strings } from "./en.ts";

export const ptBr: Strings = {
  messages: {
    title: "Mensagens",
    folders: { accepted: "Caixa de entrada", quarantined: "Para revisar", archived: "Arquivadas" },
    allForms: "Todos os formulários",
    formFilter: "Formulário",
    empty: "Nenhuma mensagem nesta pasta.",
    loadMore: "Carregar mais",
    loading: "Carregando…",
    back: "Voltar para a lista",
    received: "Recebida em {date}",
    reasonLabel: "Por que precisa de revisão",
    accept: "Aceitar",
    archive: "Arquivar",
    working: "Salvando…",
    alreadyDecided: "Alguém já decidiu sobre esta mensagem. A lista foi atualizada.",
    noFields: "Esta mensagem não tem campos.",
  },
  status: {
    received: "Recebida",
    classifying: "Em análise",
    accepted: "Aceita",
    quarantined: "Para revisar",
    archived: "Arquivada",
  },
  reasons: {
    "probable-spam": "Spam provável",
    ambiguous: "Classificação incerta",
    "low-relevance": "Sem relação com o seu negócio",
    solicitation: "Prospecção comercial não solicitada",
    "classification-error": "Análise indisponível",
    honeypot: "Campo honeypot preenchido",
    repetition: "Envios repetidos",
    "turnstile-failed": "Falha na verificação Turnstile",
    "blocked-term": "Palavra ou expressão bloqueada",
    quota: "Cota diária de classificação atingida",
    unknown: "Retida para revisão",
  },
  errors: {
    unreachable:
      "Não é possível alcançar o Rondyr no momento. Nada será exibido até ele voltar a responder.",
    unauthorized:
      "O Rondyr recusou o token de API. Crie um token no Rondyr, defina-o em RONDYR_API_TOKEN e faça o deploy do site novamente.",
    "not-found": "O Rondyr não conhece esta mensagem, ou ela pertence a outra organização.",
    conflict: "Alguém já decidiu sobre esta mensagem.",
    unexpected: "O Rondyr enviou uma resposta que este plugin não entende.",
    "token-missing":
      "RONDYR_API_TOKEN não está definido. Os envios aguardam na fila, e esta página não consegue ler o Rondyr.",
    "token-malformed":
      "RONDYR_API_TOKEN não é um token de API do Rondyr, que começa com rdr_ e tem 47 caracteres. Os envios aguardam na fila até ele ser definido novamente com o token exibido pelo Rondyr.",
    failed: "A requisição falhou. Tente novamente em instantes.",
  },
  setup: {
    webhookSecretMissing:
      "RONDYR_WEBHOOK_SECRET não está definido. O site recusa o webhook do Rondyr, então mensagens aceitas não enviam e-mail.",
  },
  queue: {
    summary:
      "Aguardando envio para o Rondyr: {pending}. Com falha: {failed}. Sem formulário Rondyr: {unlinked}.",
    retry: "Tentar novamente os envios com falha",
    retrying: "Tentando novamente…",
    statusUnavailable: "Não foi possível ler a fila de envios para o Rondyr.",
    unqueued:
      "{count} envios aceitos desde {date} não puderam entrar na fila para o Rondyr, então o Rondyr não os possui. O plugin Forms os manteve: um administrador pode baixá-los nas configurações do Rondyr.",
  },
  widget: {
    toReview: "Mensagens para revisar",
    open: "Abrir mensagens",
  },
  settings: {
    title: "Rondyr",
    adminOnly: "Apenas administradores podem alterar estas configurações.",
    noForms: "Nenhum formulário ainda. Crie um primeiro em Formulários.",
    noDeclaredForms: "Declare primeiro um formulário em astro.config.mjs.",
    rondyrForm: "Formulário Rondyr",
    rondyrFormHelp:
      "Vários formulários podem compartilhar um mesmo formulário Rondyr, como as versões em vários idiomas de um formulário. Cada mensagem vai para os destinatários do formulário pelo qual foi enviada.",
    notLinked: "Não vinculado",
    recipients: "Destinatários das notificações",
    recipientsHelp:
      "Um endereço por linha. Cada um recebe um e-mail quando o Rondyr aceita uma mensagem deste formulário.",
    save: "Salvar",
    saved: "Salvo.",
    invalidEmail: "{email} não é um endereço de e-mail válido.",
    tooManyRecipients: "Um formulário pode ter no máximo {max} destinatários.",
    webhookUrl: "URL do webhook para adicionar como destino de cada formulário Rondyr vinculado",
    unavailable: "Não foi possível ler a lista de formulários do Rondyr:",
    formsEmailsHeld:
      "O plugin Forms não envia sua própria notificação nem o resumo diário para este formulário: os destinatários abaixo recebem cada mensagem assim que o Rondyr a aceita. Um envio que não passe por /api/form ainda recebe os e-mails do plugin Forms.",
    autoReplyHeld:
      "A resposta automática configurada em Forms é enviada ao visitante quando o Rondyr aceita a mensagem, não antes. Uma mensagem em quarentena só a recebe se alguém a aceitar.",
    formsEmailsNotHeld:
      "O plugin Forms enviou por e-mail a última mensagem deste formulário assim que ela chegou, antes de o Rondyr classificá-la, porque o site carrega formsPlugin(). Em astro.config.mjs, substitua por formsWithoutSubmissions() ou formsWithRondyr() de @basaltbytes/emdash-plugin-rondyr.",
    bypassed:
      "{count} envios deste formulário, de {first} a {last}, foram enviados diretamente ao plugin Forms, então o Rondyr não os possui. O plugin Forms enviou seus próprios e-mails para eles. O bloco Form do plugin Forms envia dessa forma: renderize o formulário com um bloco que envie para /api/form.",
    unqueued:
      "{count} envios deste formulário, de {first} a {last}, não puderam entrar na fila para o Rondyr, então o Rondyr não os possui e não enviou nenhum e-mail para eles. O plugin Forms os manteve: baixe os envios dele desde então para lê-los.",
    download: "Baixar do plugin Forms",
    clearUnqueued: "Marcar como tratado",
  },
};
