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
    reasonLabel: "Motivo da revisão",
    accept: "Aceitar",
    archive: "Arquivar",
    working: "Salvando…",
    alreadyDecided: "Alguém já tomou uma decisão sobre esta mensagem. A lista foi atualizada.",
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
    "turnstile-failed": "Falha na verificação do Turnstile",
    "blocked-term": "Palavra ou expressão bloqueada",
    quota: "Cota diária de classificação atingida",
    unknown: "Retida para revisão",
  },
  errors: {
    unreachable:
      "Não foi possível conectar ao Rondyr no momento. Nada será exibido até ele voltar a responder.",
    unauthorized:
      "O Rondyr recusou o token de API. Crie um token no Rondyr, configure-o em RONDYR_API_TOKEN e faça o deploy do site novamente.",
    "not-found": "O Rondyr não encontrou esta mensagem, ou ela pertence a outra organização.",
    conflict: "Alguém já tomou uma decisão sobre esta mensagem.",
    unexpected: "O Rondyr retornou uma resposta que este plugin não conseguiu interpretar.",
    "token-missing":
      "RONDYR_API_TOKEN não está configurado. Os envios aguardam na fila, e esta página não consegue consultar o Rondyr.",
    "token-malformed":
      "RONDYR_API_TOKEN não é um token de API válido do Rondyr (deve começar com rdr_ e ter 47 caracteres). Os envios aguardam na fila até que ele seja configurado novamente com o token exibido pelo Rondyr.",
    failed: "A requisição falhou. Tente novamente em instantes.",
  },
  setup: {
    webhookSecretMissing:
      "RONDYR_WEBHOOK_SECRET não está configurado. O site recusa o webhook do Rondyr, por isso mensagens aceitas não enviam e-mail.",
  },
  queue: {
    summary:
      "Aguardando envio ao Rondyr: {pending}. Com falha: {failed}. Sem formulário do Rondyr: {unlinked}.",
    retry: "Tentar novamente envios com falha",
    retrying: "Tentando novamente…",
    statusUnavailable: "Não foi possível ler a fila de envios para o Rondyr.",
    unqueued:
      "{count} envios aceitos desde {date} não puderam entrar na fila do Rondyr, por isso o Rondyr não recebeu essas mensagens. O plugin Forms manteve os registros: um administrador pode baixá-los nas configurações do Rondyr.",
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
    rondyrForm: "Formulário do Rondyr",
    rondyrFormHelp:
      "Vários formulários podem compartilhar o mesmo formulário do Rondyr, como versões em diferentes idiomas de um formulário. Cada mensagem vai para os destinatários do formulário pelo qual foi enviada.",
    notLinked: "Não vinculado",
    recipients: "Destinatários das notificações",
    recipientsHelp:
      "Um endereço por linha. Cada destinatário recebe um e-mail quando o Rondyr aceita uma mensagem deste formulário.",
    save: "Salvar",
    saved: "Salvo.",
    invalidEmail: "{email} não é um endereço de e-mail válido.",
    tooManyRecipients: "Um formulário pode ter no máximo {max} destinatários.",
    webhookUrl: "URL do webhook para adicionar como destino em cada formulário do Rondyr vinculado",
    unavailable: "Não foi possível carregar a lista de formulários do Rondyr:",
    formsEmailsHeld:
      "O plugin Forms não envia sua própria notificação nem o resumo diário para este formulário: os destinatários abaixo recebem cada mensagem assim que o Rondyr a aceita. Envios que não passem por /api/form continuam recebendo os e-mails do plugin Forms.",
    autoReplyHeld:
      "A resposta automática configurada em Forms é enviada ao visitante quando o Rondyr aceita a mensagem, não antes. Mensagens em revisão só recebem a resposta automática se alguém aceitá-las.",
    formsEmailsNotHeld:
      "O plugin Forms enviou por e-mail a última mensagem deste formulário assim que ela chegou, antes de o Rondyr classificá-la, porque o site carrega formsPlugin(). Em astro.config.mjs, substitua por formsWithoutSubmissions() ou formsWithRondyr() de @basaltbytes/emdash-plugin-rondyr.",
    bypassed:
      "{count} envios deste formulário, de {first} a {last}, foram enviados diretamente ao plugin Forms, por isso o Rondyr não recebeu essas mensagens. O plugin Forms enviou os próprios e-mails para eles. O bloco Form do plugin Forms envia dessa forma: renderize o formulário com um bloco que envie para /api/form.",
    unqueued:
      "{count} envios deste formulário, de {first} a {last}, não puderam entrar na fila do Rondyr, por isso o Rondyr não recebeu essas mensagens e não enviou e-mails. O plugin Forms manteve os registros: baixe os envios desse período para lê-los.",
    download: "Baixar do plugin Forms",
    clearUnqueued: "Marcar como tratado",
  },
};
