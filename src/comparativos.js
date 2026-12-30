// Comparativos lado a lado de recursos que a prova costuma confundir (texto original).
// Campos: id, titulo, sub, resumo, colunas[], linhas[[aspecto, ...valores]],
// lados[{nome, conceito, fluxo[], codigo}], decisao[], pegadinhas[], questoes[ids]

export const COMPARATIVOS = [
  {
    id: "dlq-destinations",
    titulo: "DLQ × Lambda Destinations",
    sub: "O que acontece com um evento assíncrono que falha (ou dá certo)",
    resumo:
      "Os dois mecanismos resolvem o mesmo problema de base: na invocação assíncrona ninguém está esperando a resposta, então se a função falhar o erro se perde. A DLQ (dead-letter queue) é o mecanismo antigo e guarda só os eventos que falharam. Destinations é a evolução: registra falhas e sucessos, aceita mais tipos de alvo e envia junto o contexto da execução. Nenhum dos dois funciona em invocação síncrona, e nenhum dos dois é a DLQ de uma fila SQS, que é um terceiro conceito.",
    colunas: ["DLQ da função", "Lambda Destinations", "DLQ da fila SQS (redrive)"],
    linhas: [
      ["Onde se configura", "Na função: DeadLetterConfig", "Na função, versão ou alias: EventInvokeConfig", "Na fila de origem: RedrivePolicy"],
      ["Comando CLI", "update-function-configuration --dead-letter-config", "put-function-event-invoke-config --destination-config", "sqs set-queue-attributes (RedrivePolicy)"],
      ["Vale para", "Invocação assíncrona", "Invocação assíncrona e on-failure de streams (Kinesis, DynamoDB) e Kafka", "Qualquer consumidor da fila, inclusive Lambda via event source mapping"],
      ["Registra sucesso?", "Não", "Sim (OnSuccess)", "Não"],
      ["Registra falha?", "Sim", "Sim (OnFailure)", "Sim, após maxReceiveCount recebimentos"],
      ["Alvos aceitos", "Fila SQS standard ou tópico SNS", "SQS, SNS, Lambda, EventBridge (e S3 para falhas)", "Outra fila SQS do mesmo tipo (standard ou FIFO)"],
      ["O que chega no alvo", "Só o evento original + atributos ErrorCode, ErrorMessage e RequestID", "Registro JSON: requestContext, requestPayload, responseContext, responsePayload", "A própria mensagem, sem mudanças"],
      ["Quem controla as retentativas", "Lambda: MaximumRetryAttempts (0–2) e MaximumEventAgeInSeconds", "Lambda: os mesmos dois parâmetros", "A fila: maxReceiveCount e visibility timeout"],
      ["Permissão necessária", "Role de execução: sqs:SendMessage ou sns:Publish", "Role de execução: SendMessage, Publish, InvokeFunction, PutEvents ou PutObject", "Nenhuma da função; o SQS move a mensagem"],
      ["Status hoje", "Legado, ainda suportado", "Recomendado para projetos novos", "Padrão para filas"],
    ],
    lados: [
      {
        nome: "DLQ da função",
        conceito:
          "É uma fila SQS ou um tópico SNS ligado à configuração da função. Quando um evento assíncrono esgota as retentativas ou passa da idade máxima, o Lambda envia o evento original para lá. Você recebe o payload que a função recebeu, mais três atributos de mensagem (RequestID, ErrorCode, ErrorMessage), mas não a resposta completa da função nem o motivo detalhado da falha. Como faz parte da configuração da função, a DLQ é congelada junto quando você publica uma versão.",
        fluxo: [
          "Evento chega por invocação assíncrona (S3, SNS, EventBridge, invoke --invocation-type Event)",
          "Fila interna do Lambda → execução",
          "Erro → espera ~1 min → 2ª tentativa → espera ~2 min → 3ª tentativa",
          "Ainda falhou (ou o evento expirou) → evento original vai para a DLQ",
        ],
        codigo: `aws lambda update-function-configuration \\
  --function-name fn \\
  --dead-letter-config TargetArn=arn:aws:sqs:us-east-1:<conta>:minha-dlq`,
      },
      {
        nome: "Lambda Destinations",
        conceito:
          "É a configuração de invocação assíncrona da função (EventInvokeConfig), que pode ser diferente por versão ou alias. Você define até dois alvos: OnSuccess e OnFailure. O Lambda envia um registro JSON com o contexto completo: requestContext (requestId, functionArn, condition, approximateInvokeCount), requestPayload (o evento), responseContext (statusCode, executedVersion, functionError) e responsePayload (o retorno da função ou o erro com errorMessage, errorType e stackTrace). Como o alvo pode ser outra Lambda ou o EventBridge, dá para encadear fluxos sem código de orquestração.",
        fluxo: [
          "Evento chega por invocação assíncrona",
          "Execução com sucesso → registro vai para o OnSuccess",
          "Erro → mesmas retentativas da DLQ",
          "Esgotou (condition: RetriesExhausted) ou expirou (condition: EventAgeExceeded) → registro vai para o OnFailure",
        ],
        codigo: `aws lambda put-function-event-invoke-config \\
  --function-name fn --qualifier PROD \\
  --maximum-retry-attempts 2 \\
  --maximum-event-age-in-seconds 3600 \\
  --destination-config 'OnSuccess={Destination=<arn>},OnFailure={Destination=<arn>}'`,
      },
      {
        nome: "DLQ da fila SQS (redrive)",
        conceito:
          "Aqui a função não é invocada de forma assíncrona: o Lambda faz polling da fila (event source mapping) e chama a função de forma síncrona com um lote. Se a função falha, a mensagem não é apagada e volta a ficar visível depois do visibility timeout. Depois de maxReceiveCount recebimentos, o próprio SQS move a mensagem para a DLQ da fila. Nesse cenário, a DLQ e os destinos da função não são usados.",
        fluxo: [
          "Lambda lê um lote da fila (event source mapping)",
          "Falha → mensagem não é apagada e reaparece após o visibility timeout",
          "Recebida maxReceiveCount vezes → SQS move para a DLQ da fila",
          "Depois de corrigir o bug → redrive devolve as mensagens à fila original",
        ],
        codigo: `aws sqs set-queue-attributes --queue-url <url-origem> \\
  --attributes '{"RedrivePolicy":"{\\"deadLetterTargetArn\\":\\"<arn-dlq>\\",\\"maxReceiveCount\\":\\"5\\"}"}'`,
      },
    ],
    decisao: [
      "Precisa registrar sucessos ou encadear outra ação após o sucesso → Destinations (OnSuccess).",
      "Precisa do motivo da falha e da resposta da função para depurar → Destinations (OnFailure).",
      "O alvo precisa ser EventBridge, outra Lambda ou S3 → Destinations.",
      "Configuração diferente por alias (PROD e DEV) → Destinations com --qualifier.",
      "Sistema legado que já consome a DLQ e só precisa do evento original → DLQ continua válida.",
      "A função consome de uma fila SQS → redrive policy na fila de origem, não DLQ nem destinos da função.",
      "A função consome Kinesis ou DynamoDB Streams → destino on-failure no event source mapping.",
    ],
    pegadinhas: [
      "Invocação síncrona (API Gateway, invoke padrão da CLI) não aciona DLQ nem destinos: o erro volta para quem chamou.",
      "A permissão para enviar ao alvo fica na role de execução da função, não na policy da fila. Sem ela, a configuração é recusada.",
      "MaximumRetryAttempts conta erros da função. Em throttling, o Lambda continua tentando até MaximumEventAgeInSeconds (máximo de 6 h).",
      "A DLQ da função não aceita fila FIFO.",
      "Nem DLQ nem destinos garantem exactly-once: a invocação assíncrona é at-least-once, então a função deve ser idempotente.",
      "Em streams, o registro de falha traz só metadados do lote (shard e sequence numbers); os dados precisam ser lidos do stream antes de expirarem.",
    ],
    questoes: ["lam-04", "lam-11", "lam-13", "lam-14", "lam-15", "lam-16", "lam-17", "lam-18", "lam-19", "lam-20",
      "cmp-dlq-01", "cmp-dlq-02", "cmp-dlq-03", "cmp-dlq-04", "cmp-dlq-05", "cmp-dlq-06"],
  },
];
