// Domínio 1 — Desenvolvimento com serviços AWS
// Formato: { id, d, s, t, e, c?, a: [[texto, correta, porque]], x }
// t: conceito | codigo | cli | console | calculo | erro | ordem | multipla
// Regra de estilo (igual à prova): cenário no enunciado e alternativas erradas
// plausíveis, com tamanho e nível de detalhe parecidos com a correta.
export default [
  {
    id: "lam-01", d: 1, s: "Lambda", t: "codigo",
    e: "Uma função Lambda em Python consulta um banco MySQL no Amazon RDS. As métricas mostram que boa parte da duração de cada invocação é gasta abrindo a conexão com o banco, mesmo quando a função já está aquecida. Qual mudança no código reduz esse custo nas invocações seguintes?",
    c: `import pymysql

def handler(event, context):
    conn = pymysql.connect(host=HOST, user=USER, password=PWD)
    ...`,
    a: [
      ["Mover pymysql.connect para fora do handler, reaproveitando a conexão entre invocações no mesmo ambiente.", true, "Código fora do handler roda só no init; o ambiente reaproveitado mantém a conexão aberta."],
      ["Ativar Provisioned Concurrency e manter pymysql.connect dentro do handler para garantir conexões novas.", false, "Remove o cold start, mas a conexão continua sendo aberta em toda invocação."],
      ["Serializar o objeto de conexão em /tmp ao final do handler e carregá-lo no início da próxima invocação.", false, "/tmp guarda arquivos, não sockets abertos; conexões não são serializáveis assim."],
      ["Aumentar o timeout da função para 15 minutos para que a conexão com o banco tenha mais tempo para ser estabelecida.", false, "Timeout maior não reduz o tempo gasto abrindo a conexão."],
    ],
    x: "Inicialize SDK clients e conexões fora do handler. Com RDS em produção, combine com RDS Proxy para não estourar o limite de conexões.",
  },
  {
    id: "lam-02", d: 1, s: "Lambda", t: "conceito",
    e: "Uma API de cotações usa uma função Lambda em Java. Todos os dias úteis, entre 9h e 10h, o tráfego sobe muito e os primeiros usuários sofrem com latência alta causada por cold starts. O time quer latência baixa e previsível nesse horário, sem pagar pela solução o dia inteiro. O que configurar?",
    a: [
      ["Provisioned Concurrency em um alias, com Application Auto Scaling agendado para o horário de pico.", true, "Mantém ambientes inicializados; só funciona em versão ou alias, e o agendamento evita custo fora do pico."],
      ["Reserved Concurrency igual ao pico de execuções simultâneas, configurada no alias de produção.", false, "Reserved concurrency reserva e limita a cota; não pré-aquece ambientes."],
      ["Memória máxima de 10 GB no horário de pico por meio de uma regra agendada do EventBridge.", false, "Mais memória acelera o init, mas não elimina o cold start."],
      ["Uma regra do EventBridge que invoca a função a cada minuto durante todo o dia para mantê-la aquecida.", false, "Mantém um ambiente aquecido, mas não os vários necessários no pico; é um paliativo."],
    ],
    x: "Reserved = reserva e teto. Provisioned = ambientes pré-inicializados (cobrado enquanto ativo). Em Java, SnapStart também reduz o cold start.",
  },
  {
    id: "lam-03", d: 1, s: "Lambda", t: "calculo",
    e: "Uma função Lambda recebe em média 200 requisições por segundo, e cada execução dura em média 500 ms. O time precisa estimar quantas execuções simultâneas a função vai exigir para pedir, se necessário, um aumento de cota. Qual é a concorrência aproximada?",
    a: [
      ["100", true, "Concorrência ≈ requisições/s × duração média (s) = 200 × 0,5 = 100."],
      ["200", false, "Seria verdade se cada execução durasse 1 segundo."],
      ["400", false, "Dividiu por 0,5 em vez de multiplicar."],
      ["1.000", false, "É o limite padrão da conta por região, não a necessidade."],
    ],
    x: "Fórmula clássica de prova: concorrência = taxa de requisições × duração média.",
  },
  {
    id: "lam-04", d: 1, s: "Lambda", t: "conceito",
    e: "Um bucket S3 envia eventos de criação de objetos para uma função Lambda. Algumas invocações falham por erro no código. O time precisa entender o que o Lambda faz com esses eventos com falha, considerando a configuração padrão de invocações assíncronas. Qual afirmação está correta?",
    a: [
      ["O Lambda faz até 2 novas tentativas e depois pode enviar o evento a uma DLQ ou a um destino on-failure.", true, "Padrão: 2 retentativas (configurável de 0 a 2) e idade máxima do evento de até 6 horas."],
      ["O S3 recebe o erro da função e reenvia a notificação até que a função consiga processar o evento com sucesso.", false, "Na invocação assíncrona o S3 não recebe o erro; quem retenta é o Lambda."],
      ["O Lambda retenta o evento indefinidamente, na ordem, até ele expirar após 24 horas de retenção.", false, "Esse é o comportamento de event source mappings com streams (Kinesis, DynamoDB)."],
      ["O Lambda descarta o evento imediatamente, pois invocações assíncronas não têm retentativas padrão.", false, "Há duas retentativas por padrão."],
    ],
    x: "Síncrono: o cliente trata o erro. Assíncrono: fila interna + 2 retentativas + DLQ/destinos. Streams: retenta até expirar ou até o limite configurado.",
  },
  {
    id: "lam-05", d: 1, s: "Lambda", t: "cli",
    e: "Um desenvolvedor quer testar, pela AWS CLI v2, como uma função Lambda se comporta quando é invocada de forma assíncrona, enviando o payload JSON {\"id\":1}. O comando deve retornar imediatamente, sem esperar a execução terminar. Qual comando atende?",
    a: [
      ["aws lambda invoke --function-name minhaFn --invocation-type Event --cli-binary-format raw-in-base64-out --payload '{\"id\":1}' out.json", true, "Event = assíncrono; o parâmetro de formato faz a CLI v2 aceitar o JSON sem base64."],
      ["aws lambda invoke --function-name minhaFn --invocation-type RequestResponse --cli-binary-format raw-in-base64-out --payload '{\"id\":1}' out.json", false, "RequestResponse é síncrono (o padrão) e espera a execução terminar."],
      ["aws lambda invoke --function-name minhaFn --invocation-type DryRun --cli-binary-format raw-in-base64-out --payload '{\"id\":1}' out.json", false, "DryRun só valida parâmetros e permissões; não executa a função."],
      ["aws lambda invoke-async --function-name minhaFn --invocation-type Event --payload '{\"id\":1}' out.json", false, "invoke-async é uma API antiga e não aceita --invocation-type."],
    ],
    x: "Tipos de invocação: RequestResponse (síncrono), Event (assíncrono), DryRun (validação).",
  },
  {
    id: "lam-06", d: 1, s: "Lambda", t: "conceito",
    e: "Uma função Lambda baixa vídeos de até 2 GB do S3, processa cada arquivo localmente e grava o resultado de volta no S3. Os arquivos temporários não precisam ser compartilhados entre execuções nem entre funções. Qual é a solução MAIS simples para o espaço em disco necessário?",
    a: [
      ["Aumentar o armazenamento efêmero (/tmp) da função, configurável até 10 GB.", true, "/tmp vai de 512 MB a 10.240 MB e é o espaço de trabalho local da função."],
      ["Montar um sistema de arquivos Amazon EFS na função por meio de um access point.", false, "Funciona, mas exige VPC e é indicado para dados compartilhados; mais complexo."],
      ["Montar um volume Amazon EBS gp3 de 5 GB na função durante a inicialização.", false, "O Lambda não monta volumes EBS."],
      ["Empacotar um arquivo vazio de 2 GB em uma Layer para reservar espaço em /opt.", false, "Layers são somente leitura e contam no limite de 250 MB."],
    ],
    x: "Para dados compartilhados entre execuções ou funções, EFS. Para rascunho temporário, /tmp.",
  },
  {
    id: "lam-07", d: 1, s: "Lambda", t: "multipla",
    e: "Uma função Lambda em Python com 128 MB tem cold starts de cerca de 4 segundos. O pacote tem 45 MB e importa bibliotecas inteiras, embora use poucas funções delas. O time quer reduzir a duração do cold start sem usar Provisioned Concurrency. Quais ações ajudam? (Escolha 2)",
    a: [
      ["Reduzir o tamanho do pacote e importar apenas os módulos realmente usados.", true, "Menos código para baixar, descompactar e inicializar."],
      ["Aumentar a memória configurada, o que aumenta proporcionalmente a CPU do init.", true, "CPU escala com a memória e acelera a inicialização."],
      ["Mover os imports e a criação dos clientes para dentro do handler da função.", false, "Piora as invocações warm e não reduz o trabalho total do cold start."],
      ["Publicar uma versão e invocar o alias em vez de invocar a versão $LATEST.", false, "Versões e aliases não mudam o tempo de inicialização."],
      ["Aumentar o timeout da função para dar mais tempo à fase de inicialização.", false, "O timeout não acelera o init."],
    ],
    x: "Para eliminar o cold start (e não só reduzir): Provisioned Concurrency. Em Java, SnapStart.",
  },
  {
    id: "lam-08", d: 1, s: "Lambda", t: "conceito",
    e: "Uma API invoca o alias 'prod' de uma função Lambda, que aponta para a versão 5. O time publicou a versão 6 e quer enviar só 10% do tráfego de produção para ela antes de promovê-la, sem alterar a configuração da API nem os clientes. Qual é a solução?",
    a: [
      ["Configurar o alias 'prod' com a versão 5 principal e peso adicional de 0.1 para a versão 6.", true, "Alias com roteamento ponderado entre duas versões publicadas."],
      ["Criar o alias 'canary' para a versão 6 e trocar a API para chamar esse alias em 10% dos casos.", false, "Exige mudar a configuração da API, o que o cenário proíbe."],
      ["Configurar o alias 'prod' com a versão 5 principal e peso adicional de 0.1 para a $LATEST.", false, "O roteamento ponderado só aceita versões publicadas, não $LATEST."],
      ["Configurar reserved concurrency de 10% na versão 6 e de 90% na versão 5 da função.", false, "Concorrência limita execuções; não divide o tráfego."],
    ],
    x: "No CodeDeploy, as configurações Canary e Linear para Lambda usam exatamente esse mecanismo de alias ponderado.",
  },
  {
    id: "lam-09", d: 1, s: "Lambda", t: "codigo",
    e: "Uma função Lambda consome mensagens de uma fila SQS em lotes de 10. Quando uma mensagem falha, o lote inteiro volta para a fila e as mensagens já processadas são processadas de novo. O time ativou ReportBatchItemFailures no event source mapping. O que o handler deve retornar?",
    c: `def handler(event, context):
    falhas = []
    for r in event["Records"]:
        try:
            processar(r["body"])
        except Exception:
            falhas.append(???)
    return ???`,
    a: [
      ["{\"batchItemFailures\": [{\"itemIdentifier\": r[\"messageId\"]}, ...]}", true, "Formato exigido: só as mensagens listadas voltam para a fila."],
      ["{\"batchItemFailures\": [{\"itemIdentifier\": r[\"receiptHandle\"]}, ...]}", false, "O identificador esperado é o messageId, não o receiptHandle."],
      ["{\"failedMessages\": [{\"messageId\": r[\"messageId\"]}, ...], \"status\": 207}", false, "Chave e formato inexistentes; o event source mapping ignoraria."],
      ["{\"statusCode\": 207, \"body\": json.dumps(falhas)}", false, "Formato de resposta do API Gateway, ignorado pelo event source mapping."],
    ],
    x: "Resposta parcial de lote vale para SQS, Kinesis e DynamoDB Streams.",
  },
  {
    id: "lam-10", d: 1, s: "Lambda", t: "conceito",
    e: "Uma função Lambda processa registros em um laço e precisa parar com segurança, salvando o progresso, quando estiver perto de atingir o timeout configurado. Onde o código obtém, durante a execução, quanto tempo resta antes do timeout?",
    a: [
      ["No objeto context, com context.get_remaining_time_in_millis().", true, "O context traz metadados da execução: request id, memória e tempo restante."],
      ["No objeto event, na chave deadline que o Lambda adiciona ao payload.", false, "O event é o payload de quem invocou; o Lambda não adiciona essa chave."],
      ["Na variável de ambiente AWS_LAMBDA_FUNCTION_TIMEOUT da função.", false, "Essa variável não existe; e o timeout total não diz quanto resta."],
      ["Na métrica Duration do CloudWatch, consultada pelo SDK no laço.", false, "A métrica só existe depois da execução e não é feita para isso."],
    ],
    x: "event = dados de entrada; context = dados do runtime.",
  },
  {
    id: "lam-11", d: 1, s: "Lambda", t: "console",
    e: "Uma função Lambda é invocada de forma assíncrona pelo EventBridge. O time quer que os eventos que falharem após todas as retentativas sejam enviados, com detalhes do erro, para uma fila SQS de análise. Onde isso é configurado no console do Lambda?",
    a: [
      ["Configuration → Destinations → Add destination, com condição On failure.", true, "Destinos são definidos para invocações assíncronas e event source mappings."],
      ["Configuration → Triggers → Add trigger, escolhendo a fila SQS de análise.", false, "Um trigger SQS faz a fila invocar a função, o contrário do pedido."],
      ["Configuration → Permissions → Resource-based policy, liberando a fila SQS.", false, "Ali se controla quem invoca a função, não para onde vão as falhas."],
      ["Monitor → Logs → Create metric filter, com a fila SQS como destino.", false, "Metric filters geram métricas; não enviam eventos a filas."],
    ],
    x: "Destinations é a evolução da DLQ: recebe sucesso ou falha, com mais contexto do erro.",
  },
  {
    id: "lam-12", d: 1, s: "Lambda", t: "conceito",
    e: "Doze funções Lambda usam a mesma biblioteca interna de validação, copiada em cada pacote. Toda correção na biblioteca exige reempacotar as doze funções. O time quer manter a biblioteca em um só lugar e reduzir o tamanho de cada pacote. O que deve ser usado?",
    a: [
      ["Uma Lambda Layer versionada com a biblioteca, referenciada pelas funções.", true, "Até 5 layers por função; o total descompactado conta no limite de 250 MB."],
      ["Um bucket S3 com a biblioteca, baixada para /tmp no init de cada função.", false, "Funciona, mas é lento e repetido a cada cold start."],
      ["Um sistema de arquivos EFS com a biblioteca, montado em cada uma das funções.", false, "Possível, mas exige VPC e mais configuração; layer é o recurso próprio."],
      ["Uma função central com a biblioteca, chamada pelas outras de forma síncrona.", false, "Adiciona latência, custo e acoplamento a cada validação."],
    ],
    x: "Ao publicar uma nova versão da layer, cada função precisa ser atualizada para usá-la.",
  },
  {
    id: "lam-13", d: 1, s: "Lambda", t: "erro",
    e: "Um desenvolvedor criou duas filas SQS e uma função Lambda cuja role de execução tem apenas a policy gerenciada AWSLambdaBasicExecutionRole. Ao configurar uma das filas como destino OnSuccess pela CLI, o comando falha com: 'InvalidParameterValueException: The function execution role does not have permissions to call SendMessage'. Qual é a correção?",
    a: [
      ["Adicionar à role de execução da função uma policy que permita sqs:SendMessage nos ARNs das filas de destino.", true, "O Lambda entrega o registro com as credenciais da role de execução e valida isso já na configuração."],
      ["Adicionar à access policy da fila uma permissão para o principal lambda.amazonaws.com executar sqs:SendMessage.", false, "Quem envia é a função, usando a role de execução; a policy da fila não supre a falta na role."],
      ["Anexar à role de execução a policy AWSLambdaSQSQueueExecutionRole, que concede as permissões de fila ao Lambda.", false, "Essa policy dá ReceiveMessage, DeleteMessage e GetQueueAttributes para consumir de SQS, não SendMessage."],
      ["Conceder ao usuário IAM que executa o comando da CLI a permissão sqs:SendMessage nas duas filas de destino.", false, "As permissões de quem configura não são usadas na entrega; vale a role da função."],
    ],
    x: "Para destinos e DLQ, a role de execução precisa da permissão de escrita no alvo: sqs:SendMessage, sns:Publish, lambda:InvokeFunction ou events:PutEvents. Para consumir de uma fila (event source mapping), as permissões são outras.",
  },
  {
    id: "lam-14", d: 1, s: "Lambda", t: "multipla",
    e: "Uma função Lambda invocada de forma assíncrona usa hoje uma dead-letter queue SQS para guardar os eventos que falham. O time avalia trocar a DLQ por Lambda Destinations. Quais são vantagens dos destinos em relação à DLQ? (Escolha 2)",
    a: [
      ["Podem registrar também as invocações bem-sucedidas, com um destino OnSuccess separado do OnFailure.", true, "A DLQ recebe apenas falhas."],
      ["O registro traz o contexto da invocação, como a condição da falha e a resposta da função, além do evento.", true, "A DLQ guarda o evento original; os destinos incluem requestContext, responseContext e responsePayload."],
      ["Garantem entrega exactly-once do registro, enquanto a DLQ pode receber o mesmo evento mais de uma vez.", false, "Nenhum dos dois mecanismos garante exactly-once."],
      ["Eliminam as retentativas automáticas, entregando a falha ao destino logo após a primeira tentativa.", false, "As retentativas continuam; o destino recebe o registro depois que elas se esgotam."],
      ["Também funcionam em invocações síncronas, o que permite capturar os erros de chamadas do API Gateway.", false, "Destinos valem para invocação assíncrona e alguns event source mappings, não para síncrona."],
    ],
    x: "DLQ: só falhas, só SQS ou SNS, só o evento. Destinos: sucesso e falha; SQS, SNS, Lambda, EventBridge (e S3 para falhas), com o contexto completo da invocação.",
  },
  {
    id: "lam-15", d: 1, s: "Lambda", t: "cli",
    e: "Uma função tem destinos OnSuccess e OnFailure apontando para filas SQS, e a role de execução tem as permissões necessárias. Para testar, o desenvolvedor roda 'aws lambda invoke --function-name minhaFn out.json' várias vezes. A função executa com sucesso, mas nenhuma mensagem chega à fila de sucesso. Qual é a causa mais provável?",
    a: [
      ["O comando usa a invocação síncrona padrão, e os destinos só são acionados em invocações assíncronas.", true, "Sem --invocation-type Event, o tipo é RequestResponse e o resultado volta só para quem chamou."],
      ["A fila de sucesso tem visibility timeout menor que a duração da função, e por isso as mensagens somem.", false, "Visibility timeout só esconde a mensagem por um tempo; ela não é apagada."],
      ["Os destinos levam até uma hora para serem aplicados depois de configurados na função pela AWS CLI.", false, "A configuração passa a valer em segundos."],
      ["O destino OnSuccess só recebe registros quando a função devolve explicitamente um statusCode 200.", false, "Qualquer execução sem erro conta como sucesso; não há exigência de statusCode."],
    ],
    x: "Para testar destinos pela CLI: aws lambda invoke --invocation-type Event ... A resposta é 202 e o resultado vai para o destino.",
  },
  {
    id: "lam-16", d: 1, s: "Lambda", t: "calculo",
    e: "Uma função Lambda é invocada de forma assíncrona, com MaximumRetryAttempts igual a 2 e um destino OnFailure. Um evento específico faz o código lançar uma exceção em toda execução. Quantas vezes a função executa esse evento antes de o registro chegar ao destino de falha?",
    a: [
      ["3", true, "1 tentativa original + 2 retentativas."],
      ["2", false, "Esqueceu a tentativa original; 2 são só as retentativas."],
      ["1", false, "Seria o caso com MaximumRetryAttempts igual a 0."],
      ["4", false, "Não há tentativa além da original e das 2 retentativas configuradas."],
    ],
    x: "Entre as tentativas o Lambda espera cerca de 1 minuto e depois cerca de 2 minutos. MaximumRetryAttempts vai de 0 a 2.",
  },
  {
    id: "lam-17", d: 1, s: "Lambda", t: "cli",
    e: "Uma função assíncrona processa cotações que perdem o valor depois de 10 minutos. Quando a função sofre throttling, o Lambda continua tentando entregar esses eventos por horas. O time quer descartar eventos com mais de 10 minutos e registrá-los em uma fila de falhas. Qual comando atende?",
    a: [
      ["aws lambda put-function-event-invoke-config --function-name fn --maximum-event-age-in-seconds 600 --destination-config 'OnFailure={Destination=<arn-fila>}'", true, "A idade máxima vai de 60 s a 21600 s (6 h); ao expirar, o evento vai para o OnFailure."],
      ["aws lambda put-function-event-invoke-config --function-name fn --maximum-retry-attempts 0 --maximum-event-age-in-seconds 21600 --destination-config 'OnFailure={Destination=<arn-fila>}'", false, "Retentativas contam erros da função; com idade de 6 h, após throttling o Lambda segue tentando até a idade máxima."],
      ["aws lambda update-function-configuration --function-name fn --timeout 600 --dead-letter-config TargetArn=<arn-fila-de-falhas>", false, "Timeout limita a duração de uma execução, não a idade do evento na fila interna."],
      ["aws sqs set-queue-attributes --queue-url <url-fila-de-falhas> --attributes MessageRetentionPeriod=600,VisibilityTimeout=600", false, "A retenção da fila de destino não controla a fila interna de eventos do Lambda."],
    ],
    x: "MaximumRetryAttempts (0–2) trata erros da função. MaximumEventAgeInSeconds (60–21600) limita quanto tempo o evento pode esperar, inclusive em throttling.",
  },
  {
    id: "lam-18", d: 1, s: "Lambda", t: "codigo",
    e: "O registro abaixo chegou à fila configurada como destino OnFailure de uma função invocada de forma assíncrona. O que ele indica?",
    c: `{
  "requestContext": {
    "condition": "EventAgeExceeded",
    "functionArn": "arn:aws:lambda:us-east-1:<conta>:function:fn:$LATEST"
  },
  "requestPayload": { "pedido": 42 }
}`,
    a: [
      ["O evento ficou na fila interna além da idade máxima configurada, sem ser processado a tempo.", true, "EventAgeExceeded: o evento expirou, por exemplo, durante throttling."],
      ["A função executou o evento e lançou uma exceção em todas as tentativas permitidas na configuração.", false, "Esse caso aparece com a condição RetriesExhausted."],
      ["A função terminou com sucesso, mas passou do timeout configurado antes de registrar a resposta.", false, "Timeout é erro de função e entra em RetriesExhausted; sucesso vai para OnSuccess."],
      ["O registro ficou grande demais para a fila de destino e foi truncado antes da entrega pelo Lambda.", false, "Não existe essa condição; o campo condition indica o motivo da falha."],
    ],
    x: "Condições comuns no registro de falha: RetriesExhausted (erros esgotaram as retentativas) e EventAgeExceeded (o evento expirou).",
  },
  {
    id: "lam-19", d: 1, s: "Lambda", t: "multipla",
    e: "Uma função assíncrona grava cobranças em uma tabela DynamoDB. O time notou cobranças duplicadas: às vezes o mesmo evento é processado duas vezes, mesmo sem erro no código. Quais ações evitam a duplicidade? (Escolha 2)",
    a: [
      ["Usar um identificador único do evento como chave e gravar com a condição attribute_not_exists.", true, "A escrita condicional falha se o item já existe, tornando a gravação idempotente."],
      ["Usar o utilitário de idempotência do Powertools for AWS Lambda com uma tabela de persistência.", true, "Guarda o resultado por chave de idempotência e devolve o mesmo resultado em repetições."],
      ["Definir MaximumRetryAttempts como 0, o que garante que cada evento seja entregue uma única vez.", false, "Reduz retentativas por erro, mas a entrega assíncrona é at-least-once."],
      ["Configurar um destino OnSuccess, que bloqueia novas entregas de eventos já processados com sucesso.", false, "OnSuccess só registra o resultado; não deduplica."],
      ["Aumentar a reserved concurrency para que cada evento seja processado por um só ambiente de execução.", false, "Concorrência não impede reentregas do mesmo evento."],
    ],
    x: "A invocação assíncrona é at-least-once: o mesmo evento pode chegar mais de uma vez. Torne o processamento idempotente.",
  },
  {
    id: "lam-20", d: 1, s: "Lambda", t: "conceito",
    e: "Uma função Lambda consome uma fila SQS por meio de um event source mapping. O time quer que as mensagens que falharem repetidamente sejam separadas para análise, sem bloquear as demais. Qual configuração atende?",
    a: [
      ["Uma redrive policy na fila de origem, com maxReceiveCount e uma DLQ SQS de destino.", true, "No polling de SQS, quem controla as retentativas é a fila; o Lambda apenas lê as mensagens."],
      ["Um destino OnFailure na função, criado com o comando put-function-event-invoke-config.", false, "Essa configuração vale para invocações assíncronas, não para o polling de SQS."],
      ["Uma dead-letter queue na configuração da função, definida com o parâmetro --dead-letter-config.", false, "A DLQ da função vale para invocações assíncronas; no polling de SQS ela não é usada."],
      ["MaximumRetryAttempts igual a 2 no event source mapping, junto com um destino de falha.", false, "Esse parâmetro do mapping existe para streams (Kinesis, DynamoDB), não para SQS."],
    ],
    x: "Assíncrona: retentativas, DLQ e destinos são da função. SQS: retentativas e DLQ são da fila (redrive). Streams: retentativas e destino de falha são do event source mapping.",
  },
  {
    id: "cmp-dlq-01", d: 1, s: "Lambda", t: "conceito",
    e: "Uma função Lambda é invocada de forma assíncrona pelo EventBridge para processar pedidos. Sempre que um pedido for processado com sucesso, uma segunda função precisa receber o resultado para emitir a nota fiscal. O time quer a solução com MENOR esforço de código e sem acoplar as duas funções. O que deve ser feito?",
    a: [
      ["Configurar um destino OnSuccess apontando para a segunda função, que recebe o resultado no responsePayload.", true, "O Lambda entrega o registro de sucesso à outra função sem código extra de integração."],
      ["Configurar uma DLQ do tipo SNS na primeira função e inscrever a segunda função no tópico de notificações.", false, "A DLQ só recebe eventos que falharam; sucessos nunca chegam a ela."],
      ["Adicionar ao fim do handler uma chamada lambda.invoke assíncrona para a segunda função, com o resultado.", false, "Funciona, mas exige código, permissão extra e acopla as duas funções."],
      ["Criar uma máquina de estados no Step Functions que chama as duas funções em sequência a cada pedido.", false, "Funciona, mas é mais esforço que um destino para um encadeamento simples."],
    ],
    x: "OnSuccess aceita SQS, SNS, Lambda e EventBridge como alvo. É a forma nativa de encadear uma ação após o sucesso de uma invocação assíncrona.",
  },
  {
    id: "cmp-dlq-02", d: 4, s: "Lambda", t: "codigo",
    e: "Um desenvolvedor investiga eventos que falharam numa função assíncrona. Com a DLQ antiga, ele só via o evento original. Agora a função usa um destino OnFailure e o registro abaixo chegou à fila. Em qual campo ele encontra a mensagem da exceção e o stack trace?",
    c: `{
  "requestContext": { "condition": "RetriesExhausted", "approximateInvokeCount": 3 },
  "requestPayload":  { "pedido": 42 },
  "responseContext": { "statusCode": 200, "executedVersion": "$LATEST", "functionError": "Unhandled" },
  "responsePayload": { ... }
}`,
    a: [
      ["responsePayload", true, "Traz errorMessage, errorType e stackTrace da última tentativa."],
      ["requestPayload", false, "É o evento que a função recebeu, igual ao que a DLQ guardava."],
      ["requestContext.condition", false, "Diz só o motivo do envio ao destino (RetriesExhausted)."],
      ["responseContext.functionError", false, "Indica apenas que houve erro não tratado, sem detalhes."],
    ],
    x: "requestContext = metadados da invocação; requestPayload = evento; responseContext = status e versão executada; responsePayload = retorno da função ou o erro.",
  },
  {
    id: "cmp-dlq-03", d: 1, s: "Lambda", t: "multipla",
    e: "Uma empresa mantém funções antigas que usam dead-letter queue em vez de Lambda Destinations e quer padronizar o alvo de falhas. Quais recursos podem ser configurados como DLQ de uma função Lambda? (Escolha 2)",
    a: [
      ["Uma fila Amazon SQS standard", true, "Tipo aceito como DLQ da função."],
      ["Um tópico Amazon SNS standard", true, "Tipo aceito como DLQ da função."],
      ["Uma fila Amazon SQS FIFO", false, "A DLQ da função não aceita filas FIFO."],
      ["Um event bus do EventBridge", false, "EventBridge é aceito como destino, não como DLQ."],
      ["Outra função AWS Lambda", false, "Lambda é aceito como destino, não como DLQ."],
    ],
    x: "DLQ: só SQS standard ou SNS. Destinations: SQS, SNS, Lambda, EventBridge e S3 (para falhas).",
  },
  {
    id: "cmp-dlq-04", d: 1, s: "Lambda", t: "cli",
    e: "Um script de infraestrutura antigo precisa configurar uma dead-letter queue SQS em uma função Lambda já existente, no modelo legado, sem usar Lambda Destinations. Qual comando da AWS CLI faz isso?",
    a: [
      ["aws lambda update-function-configuration --function-name fn --dead-letter-config TargetArn=<arn-fila>", true, "A DLQ faz parte da configuração da função (DeadLetterConfig)."],
      ["aws lambda put-function-event-invoke-config --function-name fn --dead-letter-config TargetArn=<arn-fila>", false, "Esse comando configura retentativas e destinos; não tem --dead-letter-config."],
      ["aws lambda create-event-source-mapping --function-name fn --event-source-arn <arn-fila> --batch-size 1", false, "Isso faz a função consumir a fila, o contrário de enviar falhas para ela."],
      ["aws sqs set-queue-attributes --queue-url <url-fila> --attributes Policy=<policy-lambda-sendmessage>", false, "Ajusta a policy da fila, mas não liga a fila à função como DLQ."],
    ],
    x: "DLQ: update-function-configuration --dead-letter-config. Destinos: put-function-event-invoke-config --destination-config.",
  },
  {
    id: "cmp-dlq-05", d: 3, s: "Lambda", t: "conceito",
    e: "Uma função Lambda tem os aliases DEV e PROD. Os eventos assíncronos que falharem em PROD devem ir para uma fila monitorada pelo time de operações; os de DEV, para uma fila de testes. O time quer fazer isso sem duplicar a função. O que atende?",
    a: [
      ["Usar put-function-event-invoke-config com --qualifier em cada alias e um destino OnFailure diferente.", true, "A configuração de invocação assíncrona pode ser definida por versão ou alias."],
      ["Usar update-alias com --dead-letter-config em cada alias, apontando para uma DLQ diferente em cada um.", false, "update-alias não tem esse parâmetro; a DLQ fica na configuração da função."],
      ["Usar uma variável de ambiente com o ARN da fila e enviar a mensagem de falha no bloco except do código.", false, "Variáveis pertencem à versão e o envio manual não cobre falhas como timeout."],
      ["Usar uma única DLQ e um filtro de assinatura SNS por alias para separar as mensagens de cada ambiente.", false, "A DLQ não informa o alias de forma filtrável; é uma solução mais complexa e frágil."],
    ],
    x: "EventInvokeConfig aceita --qualifier (versão ou alias). Assim cada ambiente tem suas próprias retentativas e destinos.",
  },
  {
    id: "cmp-dlq-06", d: 4, s: "Lambda", t: "conceito",
    e: "Uma função Lambda consome um Kinesis Data Stream. Quando um lote falha repetidamente, o time quer guardar informações sobre ele para reprocessar depois, sem bloquear o shard. Foi configurado um destino on-failure SQS no event source mapping. O que chega a essa fila?",
    a: [
      ["Metadados do lote, como shard e sequence numbers; os dados precisam ser lidos do stream depois.", true, "Em streams, o registro aponta onde estão os dados; eles continuam no stream até expirar."],
      ["Os registros completos do lote que falhou, prontos para serem reprocessados diretamente da fila.", false, "Para streams, o destino recebe só metadados, não os registros em si."],
      ["Nada, porque destinos on-failure funcionam apenas para invocações assíncronas da função Lambda.", false, "O event source mapping de streams também aceita destino on-failure."],
      ["O evento original com os atributos ErrorCode e ErrorMessage, no mesmo formato de uma DLQ da função.", false, "Esse é o formato da DLQ em invocação assíncrona, não de streams."],
    ],
    x: "Em Kinesis e DynamoDB Streams, combine o destino on-failure com MaximumRetryAttempts, MaximumRecordAgeInSeconds e BisectBatchOnFunctionError. Reprocesse antes que a retenção do stream expire.",
  },
  {
    id: "apigw-01", d: 1, s: "API Gateway", t: "codigo",
    e: "Uma API REST no API Gateway usa integração Lambda proxy. A função abaixo executa sem erros, conforme o log, mas o cliente sempre recebe 502 Bad Gateway, e o log de execução da API mostra 'Malformed Lambda proxy response'. Qual é a causa?",
    c: `def handler(event, context):
    return {"mensagem": "ok"}`,
    a: [
      ["Na integração proxy, a resposta precisa ter statusCode e body (string), além de headers opcionais.", true, "Formato inválido gera 'Malformed Lambda proxy response' e 502."],
      ["Na integração proxy, a resposta precisa ser uma string JSON, então falta aplicar json.dumps no retorno.", false, "A resposta deve ser um objeto com statusCode e body; só o body é string."],
      ["Falta uma resource-based policy permitindo que o API Gateway invoque a função Lambda.", false, "Sem permissão a função nem executaria; o log mostra que ela executou."],
      ["A função não retornou o header Content-Type, obrigatório em integrações proxy.", false, "Headers são opcionais na resposta proxy."],
    ],
    x: "Correto: return {'statusCode': 200, 'headers': {...}, 'body': json.dumps({...})}.",
  },
  {
    id: "apigw-02", d: 1, s: "API Gateway", t: "conceito",
    e: "Uma API REST no API Gateway retorna cotações que são atualizadas a cada 5 minutos. A maior parte das requisições pede exatamente os mesmos dados, e o backend Lambda está recebendo milhares de chamadas repetidas. Qual recurso reduz as chamadas ao backend com MENOR esforço?",
    a: [
      ["Habilitar o cache de API no stage, com TTL de 300 segundos.", true, "Cache por stage; TTL de 0 a 3.600 s (padrão 300 s)."],
      ["Criar um usage plan com throttling para limitar as chamadas.", false, "Limita o volume, mas rejeita requisições em vez de reaproveitar respostas."],
      ["Ativar Provisioned Concurrency na função Lambda de cotações.", false, "Reduz cold starts, mas as chamadas ao backend continuam."],
      ["Usar um mapping template para guardar a resposta da Lambda.", false, "Mapping templates transformam payloads; não armazenam respostas."],
    ],
    x: "Clientes podem pedir invalidação com Cache-Control: max-age=0, se a política do stage permitir.",
  },
  {
    id: "apigw-03", d: 1, s: "API Gateway", t: "conceito",
    e: "Uma empresa vende acesso a uma API REST para clientes B2B. Cada cliente pode fazer no máximo 1.000 requisições por dia e deve ser identificado por uma chave própria, que pode ser revogada individualmente. O que configurar no API Gateway?",
    a: [
      ["API keys associadas a um usage plan com quota diária e limites de throttling.", true, "Usage plan = quota + rate/burst por chave."],
      ["Um Cognito User Pool authorizer com um usuário diferente para cada cliente.", false, "Autentica usuários, mas não aplica quota diária por cliente."],
      ["Uma regra rate-based do AWS WAF com limite de 1.000 requisições por cliente.", false, "Rate-based rules limitam por IP em janelas de minutos, não quota diária."],
      ["Throttling no stage com limite de 1.000 requisições e burst igual ao limite.", false, "O throttling do stage é por segundo e vale para todos os clientes juntos."],
    ],
    x: "API key não é autenticação forte; combine com um authorizer quando precisar de identidade.",
  },
  {
    id: "apigw-04", d: 1, s: "API Gateway", t: "conceito",
    e: "Um front-end em https://app.exemplo.com chama uma API REST em outro domínio. O time habilitou CORS no console do API Gateway e a requisição OPTIONS funciona, mas o navegador continua bloqueando a resposta do GET. A integração é Lambda proxy. O que falta?",
    a: [
      ["A função Lambda também precisa retornar o header Access-Control-Allow-Origin nas respostas.", true, "Em integração proxy, quem monta a resposta real é a função."],
      ["O stage precisa ser reimplantado usando o endpoint regional em vez do endpoint edge-optimized.", false, "O tipo de endpoint não afeta os cabeçalhos CORS."],
      ["O método GET precisa de uma API key para que o navegador aceite a resposta da API.", false, "API keys não têm relação com CORS."],
      ["A API precisa ser privada, acessível só por um VPC endpoint do domínio do site.", false, "API privada restringe o acesso à VPC; não resolve CORS."],
    ],
    x: "CORS é aplicado pelo navegador; o servidor só precisa devolver os cabeçalhos certos.",
  },
  {
    id: "apigw-05", d: 1, s: "API Gateway", t: "multipla",
    e: "Um time vai criar uma nova API com o API Gateway e está decidindo entre HTTP API e REST API. Os requisitos incluem cache de respostas, API keys com usage plans e integração com o AWS WAF. Quais afirmações sobre os dois tipos são verdadeiras? (Escolha 2)",
    a: [
      ["HTTP API costuma ser mais barata e ter menor latência, mas oferece menos recursos que a REST API.", true, "Foco em proxy simples para Lambda e HTTP."],
      ["Cache de API, usage plans com API keys e WAF integrado são recursos da REST API.", true, "Com esses requisitos, a escolha é REST API."],
      ["Somente a HTTP API oferece integração com funções Lambda e com JWT authorizers do Cognito.", false, "As duas integram com Lambda; a REST também usa Cognito via authorizer."],
      ["HTTP API oferece mapping templates em VTL para transformar requisições e respostas.", false, "Mapping templates VTL são da REST API."],
      ["REST API não aceita autenticação por Cognito, apenas por IAM e Lambda authorizers.", false, "A REST API tem Cognito User Pool authorizers."],
    ],
    x: "Regra prática: 'mais simples e barato' → HTTP API; 'cache, quota, transformação' → REST API.",
  },
  {
    id: "apigw-06", d: 1, s: "API Gateway", t: "conceito",
    e: "Uma API REST tem os stages dev e prod. No stage dev, a integração deve chamar o alias dev da função Lambda 'pedidos'; no stage prod, o alias prod. O time quer manter uma única definição da API, sem duplicar recursos e métodos. O que usar?",
    a: [
      ["Stage variables na ARN da integração, como pedidos:${stageVariables.alias}.", true, "Parametriza o destino da integração por stage."],
      ["Variáveis de ambiente do API Gateway, definidas em cada stage da API.", false, "O API Gateway não tem variáveis de ambiente; o recurso são stage variables."],
      ["Canary release no stage prod, enviando 100% do tráfego ao alias prod.", false, "Canary divide tráfego entre deploys; não troca o destino por ambiente."],
      ["Um custom domain com base path mapping diferente para cada alias.", false, "Mapeia caminhos para stages; não muda a integração."],
    ],
    x: "Dê permissão (lambda add-permission) ao API Gateway para cada alias referenciado.",
  },
  {
    id: "ddb-01", d: 1, s: "DynamoDB", t: "calculo",
    e: "Uma tabela DynamoDB em modo provisionado precisa suportar 10 leituras fortemente consistentes por segundo. Cada item tem 6 KB. Quantas unidades de capacidade de leitura (RCU) devem ser provisionadas?",
    a: [
      ["20 RCU", true, "6 KB arredonda para 8 KB = 2 blocos de 4 KB. 10 × 2 = 20 (forte = 1 RCU por bloco)."],
      ["10 RCU", false, "Ignorou o tamanho do item."],
      ["15 RCU", false, "Usou 1,5 bloco sem arredondar para múltiplo de 4 KB."],
      ["40 RCU", false, "Dobrou como se fosse leitura transacional."],
    ],
    x: "1 RCU = 1 leitura forte/s de até 4 KB, ou 2 eventualmente consistentes. Transacional custa o dobro.",
  },
  {
    id: "ddb-02", d: 1, s: "DynamoDB", t: "calculo",
    e: "Uma aplicação grava 5 itens por segundo em uma tabela DynamoDB em modo provisionado. Cada item tem 2,5 KB e as escritas são padrão (não transacionais). Quantas unidades de capacidade de escrita (WCU) são necessárias?",
    a: [
      ["15 WCU", true, "2,5 KB arredonda para 3 KB (WCU é por bloco de 1 KB). 5 × 3 = 15."],
      ["5 WCU", false, "Ignorou o tamanho do item."],
      ["12,5 WCU", false, "Não arredondou o tamanho para cima."],
      ["30 WCU", false, "Dobrou como se fosse escrita transacional."],
    ],
    x: "1 WCU = 1 escrita/s de até 1 KB. Escrita transacional = 2 WCU por KB.",
  },
  {
    id: "ddb-03", d: 1, s: "DynamoDB", t: "calculo",
    e: "Um painel lê 16 itens por segundo de uma tabela DynamoDB em modo provisionado. Cada item tem 10 KB, e o painel aceita leituras eventualmente consistentes. Quantas RCU são necessárias?",
    a: [
      ["24 RCU", true, "10 KB arredonda para 12 KB = 3 blocos. 16 × 3 = 48 fortes; eventual = metade = 24."],
      ["48 RCU", false, "Valor para leitura fortemente consistente."],
      ["40 RCU", false, "Usou 2,5 blocos sem arredondar e não dividiu por 2."],
      ["20 RCU", false, "Usou 2,5 blocos sem arredondar."],
    ],
    x: "Ordem: arredonde o tamanho para blocos de 4 KB, multiplique pela taxa, divida por 2 se for eventual.",
  },
  {
    id: "ddb-04", d: 1, s: "DynamoDB", t: "conceito",
    e: "Uma tabela DynamoDB de pedidos, já em produção, tem partition key clienteId e sort key pedidoId. Um novo relatório precisa consultar todos os pedidos por status, ordenados pela data, sem ler a tabela inteira. Qual é a solução?",
    a: [
      ["Criar um Global Secondary Index com partition key status e sort key data.", true, "GSI pode ter outra partition key e ser criado a qualquer momento."],
      ["Criar um Local Secondary Index com partition key status e sort key data.", false, "LSI mantém a partition key da tabela e só pode ser criado junto com ela."],
      ["Executar Scan com FilterExpression no status e ordenar os itens no código.", false, "Funciona, mas lê a tabela inteira: caro e lento."],
      ["Alterar a partition key da tabela para status e a sort key para data.", false, "Não é possível alterar a chave primária de uma tabela existente."],
    ],
    x: "LSI: mesma partition key, outra sort key, só na criação, aceita leitura forte. GSI: chaves livres, eventual, capacidade própria.",
  },
  {
    id: "ddb-05", d: 1, s: "DynamoDB", t: "codigo",
    e: "Dois processos leem o mesmo item de conta no DynamoDB, calculam um novo saldo e gravam o resultado. Às vezes uma das atualizações é perdida porque um processo sobrescreve o outro. O item tem um atributo numérico versao. Qual trecho implementa optimistic locking?",
    a: [
      ["update_item(..., UpdateExpression='SET saldo = :s, versao = :nova', ConditionExpression='versao = :atual')", true, "Só grava se a versão não mudou; senão retorna ConditionalCheckFailedException."],
      ["update_item(..., UpdateExpression='SET saldo = :s, versao = :nova', ConditionExpression='attribute_exists(versao)')", false, "Só verifica se o atributo existe; não detecta que outro processo gravou antes."],
      ["get_item(..., ConsistentRead=True) seguido de put_item(...) com o novo saldo e a versão incrementada", false, "A leitura forte não impede que outro processo grave entre as duas chamadas."],
      ["put_item(...) com o novo saldo e depois get_item(...) para conferir se o valor gravado continua lá", false, "Há uma janela de corrida entre as chamadas, e a atualização já foi perdida."],
    ],
    x: "Conditional writes são a base do optimistic locking; para vários itens ou tabelas, TransactWriteItems.",
  },
  {
    id: "ddb-06", d: 1, s: "DynamoDB", t: "conceito",
    e: "Uma aplicação de catálogo faz milhares de leituras por segundo dos mesmos itens de uma tabela DynamoDB e agora precisa de latência na ordem de microssegundos. O time quer a solução com o MENOR esforço de alteração no código, que já usa o SDK do DynamoDB. O que usar?",
    a: [
      ["DynamoDB Accelerator (DAX).", true, "Cache em memória compatível com a API do DynamoDB."],
      ["ElastiCache for Redis com lazy loading.", false, "Funciona, mas exige escrever a lógica de cache."],
      ["DynamoDB Global Tables em várias regiões.", false, "Replica entre regiões; não é um cache."],
      ["Mais RCU com leituras eventualmente consistentes.", false, "A latência continua em milissegundos."],
    ],
    x: "DAX = cache write-through para itens e consultas. Não ajuda em cargas de escrita pesadas.",
  },
  {
    id: "ddb-07", d: 1, s: "DynamoDB", t: "conceito",
    e: "Sempre que um item da tabela de preços for inserido ou alterado, uma função Lambda deve enviar um e-mail ao time comercial com o valor antigo e o valor novo do item. A solução deve reagir às mudanças em tempo quase real, sem consultas periódicas. O que configurar?",
    a: [
      ["DynamoDB Streams com NEW_AND_OLD_IMAGES e um event source mapping para a função.", true, "O stream entrega as mudanças em ordem por chave, com as duas imagens."],
      ["DynamoDB Streams com KEYS_ONLY e um event source mapping para a função Lambda de e-mail.", false, "KEYS_ONLY não traz os valores antigo e novo do item."],
      ["Uma regra agendada do EventBridge que executa Scan na tabela a cada minuto.", false, "Polling caro, com atraso, e sem o valor antigo do item."],
      ["Um trail do CloudTrail com data events do DynamoDB ligado a uma regra.", false, "Registra a chamada de API, não as imagens antiga e nova do item."],
    ],
    x: "Opções: KEYS_ONLY, NEW_IMAGE, OLD_IMAGE, NEW_AND_OLD_IMAGES. Retenção do stream: 24 h.",
  },
  {
    id: "ddb-08", d: 1, s: "DynamoDB", t: "multipla",
    e: "Uma tabela DynamoDB em modo provisionado tem capacidade total suficiente, mas sofre ProvisionedThroughputExceededException concentrada em uma única partition key, muito mais acessada que as demais (hot partition). A maior parte dos acessos a essa chave são leituras repetidas. Quais ações ajudam? (Escolha 2)",
    a: [
      ["Adotar uma partition key de maior cardinalidade ou write sharding com sufixo.", true, "Distribui a carga entre mais partições."],
      ["Usar o DAX para absorver as leituras repetidas da chave muito acessada.", true, "Tira as leituras repetidas da tabela."],
      ["Criar um LSI com outra sort key para distribuir as leituras da chave.", false, "O LSI compartilha a mesma partition key; a partição continua quente."],
      ["Trocar as consultas Query por Scan paralelo com vários segmentos.", false, "Scan consome muito mais capacidade e não resolve a chave quente."],
      ["Desativar as retentativas do SDK para reduzir as requisições à tabela.", false, "Retry com backoff é recomendado; desativar só aumenta erros."],
    ],
    x: "Erros de throttling: retry com exponential backoff + jitter e correção da modelagem.",
  },
  {
    id: "ddb-09", d: 1, s: "DynamoDB", t: "codigo",
    e: "Uma tabela DynamoDB de pedidos tem partition key clienteId e sort key data, no formato ISO 8601 (por exemplo, 2026-03-15T10:00:00Z). Qual chamada boto3 retorna os pedidos do cliente c42 feitos em 2026, consumindo a MENOR capacidade?",
    a: [
      ["table.query(KeyConditionExpression=Key('clienteId').eq('c42') & Key('data').begins_with('2026'))", true, "Query com igualdade na partition key e condição na sort key lê só os itens necessários."],
      ["table.query(KeyConditionExpression=Key('clienteId').eq('c42'), FilterExpression=Attr('data').begins_with('2026'))", false, "Funciona, mas o filtro é aplicado depois da leitura de todos os pedidos do cliente."],
      ["table.scan(FilterExpression=Attr('clienteId').eq('c42') & Attr('data').begins_with('2026'))", false, "Scan lê a tabela inteira e filtra depois."],
      ["table.query(KeyConditionExpression=Key('clienteId').eq('c42') & Key('data').between('2026', '2026'))", false, "between('2026', '2026') só aceita a string exata '2026'; datas como '2026-03-15T...' ficam de fora."],
    ],
    x: "FilterExpression é aplicado depois da leitura: não economiza RCU.",
  },
  {
    id: "ddb-10", d: 1, s: "DynamoDB", t: "conceito",
    e: "Uma aplicação guarda sessões de usuário em uma tabela DynamoDB. Cada sessão deve ser removida automaticamente cerca de 24 horas após a criação, sem consumir capacidade de escrita para a exclusão e sem código adicional. O que usar?",
    a: [
      ["TTL em um atributo numérico com o horário de expiração em epoch (segundos).", true, "A exclusão ocorre em segundo plano, sem consumir WCU."],
      ["Uma função Lambda agendada que faz Scan e apaga as sessões vencidas.", false, "Funciona, mas consome capacidade e exige código."],
      ["DynamoDB Streams com OLD_IMAGE para remover as sessões após 24 horas.", false, "Streams registram mudanças; não apagam itens."],
      ["Point-in-time recovery com janela de retenção de 1 dia na tabela.", false, "É um recurso de backup, não de expiração."],
    ],
    x: "A exclusão por TTL não é instantânea; filtre itens expirados na leitura se isso importar.",
  },
  {
    id: "s3-01", d: 1, s: "S3", t: "codigo",
    e: "Um aplicativo web precisa permitir que o navegador do usuário envie fotos diretamente para um bucket S3 privado, sem passar os arquivos pelo servidor da aplicação e sem expor credenciais AWS no front-end. O backend tem uma role com s3:PutObject no bucket. Qual abordagem atende?",
    c: `url = s3.generate_presigned_url(
    "put_object",
    Params={"Bucket": "uploads", "Key": "u/123/foto.jpg"},
    ExpiresIn=300,
)`,
    a: [
      ["O backend gera uma presigned URL de PUT, como no código, e o navegador envia o arquivo para ela.", true, "A URL carrega a assinatura de quem a gerou, com prazo de validade."],
      ["O backend gera uma presigned URL de GET, e o navegador envia o arquivo para ela com o método PUT.", false, "A assinatura vale só para a operação assinada; um PUT numa URL de GET falha."],
      ["O backend devolve ao navegador credenciais temporárias da sua própria role via sts:GetSessionToken.", false, "Expõe credenciais AWS no front-end, o que o cenário proíbe."],
      ["O bucket recebe uma policy que permite s3:PutObject a qualquer principal com o prefixo u/.", false, "Qualquer pessoa poderia gravar no bucket: grave falha de segurança."],
    ],
    x: "A URL só funciona se quem a assinou tiver s3:PutObject no momento do upload.",
  },
  {
    id: "s3-02", d: 1, s: "S3", t: "conceito",
    e: "Uma aplicação envia backups de cerca de 5 GB para o S3 pela internet. Com frequência a conexão cai no meio do envio e o upload precisa recomeçar do zero, o que leva horas. O que o desenvolvedor deve implementar?",
    a: [
      ["Multipart upload, enviando as partes em paralelo e reenviando só as que falharem.", true, "Recomendado acima de 100 MB e obrigatório acima de 5 GB."],
      ["Um único PUT com timeout maior no cliente e retentativas automáticas configuradas no SDK.", false, "Aceita até 5 GB, mas uma falha obriga a reenviar o arquivo inteiro."],
      ["S3 Transfer Acceleration com um único PUT por arquivo e checksum MD5.", false, "Pode acelerar o envio, mas uma falha ainda reenvia tudo."],
      ["A classe S3 Glacier Instant Retrieval no PUT para reduzir o tamanho.", false, "A classe de armazenamento não muda o processo de upload."],
    ],
    x: "Crie uma lifecycle rule para abortar multipart uploads incompletos; as partes órfãs são cobradas.",
  },
  {
    id: "s3-03", d: 1, s: "S3", t: "codigo",
    e: "Uma função Lambda é acionada por eventos de criação de objetos no S3 e lê a chave com event['Records'][0]['s3']['object']['key']. Para o arquivo 'relatorio final.pdf', o get_object falha com NoSuchKey, enquanto arquivos sem espaços funcionam. Qual é a correção?",
    a: [
      ["Decodificar a chave com urllib.parse.unquote_plus antes de chamar get_object.", true, "No evento a chave vem codificada para URL (espaço vira '+')."],
      ["Conceder s3:ListBucket à função para que o S3 encontre chaves com espaços.", false, "Sem ListBucket o erro seria AccessDenied; o problema é a chave."],
      ["Codificar a chave com urllib.parse.quote antes de chamar o get_object.", false, "A chave já vem codificada; codificar de novo piora."],
      ["Ativar o versionamento no bucket e passar o VersionId do evento na chamada.", false, "O VersionId não corrige a chave codificada."],
    ],
    x: "Pegadinha frequente em labs de processamento de arquivos.",
  },
  {
    id: "s3-04", d: 1, s: "S3", t: "conceito",
    e: "Uma função Lambda é acionada por eventos de criação de objetos em um bucket S3, gera uma miniatura de cada imagem e grava o resultado no mesmo bucket. Após o deploy, o número de invocações e de objetos cresce sem parar. Como resolver com a MENOR mudança?",
    a: [
      ["Filtrar a notificação por prefixo (ex.: entrada/) e gravar as miniaturas em outro prefixo.", true, "A saída deixa de disparar o evento novamente."],
      ["Ativar o versionamento no bucket para que as novas versões dos objetos não disparem a notificação.", false, "Cada nova versão também gera um evento de criação."],
      ["Configurar reserved concurrency igual a 1 para impedir execuções em paralelo.", false, "Só deixa o loop mais lento; não o interrompe."],
      ["Trocar a notificação do S3 por uma regra do EventBridge com o mesmo bucket.", false, "O loop continua: a gravação gera um novo evento."],
    ],
    x: "Loops recursivos geram custo alto rapidamente; o Lambda detecta alguns, mas não conte com isso.",
  },
  {
    id: "cache-01", d: 1, s: "ElastiCache", t: "conceito",
    e: "Uma aplicação usa o ElastiCache na frente de um banco relacional. O time quer que apenas os dados realmente solicitados sejam colocados no cache, aceitando que eles possam ficar desatualizados até expirarem. Qual estratégia de cache atende?",
    a: [
      ["Lazy loading (cache-aside)", true, "Lê do cache; no miss, busca no banco e popula o cache."],
      ["Write-through", false, "Grava no cache a cada escrita, inclusive dados que nunca serão lidos."],
      ["Write-behind (write-back)", false, "Grava primeiro no cache e depois no banco; foca em escritas."],
      ["Read replica do banco", false, "Recurso do banco, não estratégia de cache."],
    ],
    x: "Combine lazy loading com TTL (e jitter) para limitar dados velhos e evitar expiração em massa.",
  },
  {
    id: "cache-02", d: 1, s: "ElastiCache", t: "multipla",
    e: "Um jogo online precisa de um cache para um ranking de jogadores, atualizado em tempo real, e para avisar os servidores quando o ranking mudar. O cache deve sobreviver à falha de um nó, com failover automático entre zonas de disponibilidade. Por que escolher Redis OSS/Valkey em vez de Memcached? (Escolha 2)",
    a: [
      ["Oferece replicação, persistência e failover automático Multi-AZ.", true, "O Memcached não replica nem persiste dados."],
      ["Oferece estruturas como sorted sets para ranking e mensagens pub/sub.", true, "Recursos exclusivos do Redis OSS/Valkey."],
      ["Oferece arquitetura multithread mais simples, sem gestão de réplicas.", false, "Esse é o perfil do Memcached."],
      ["Oferece escala só horizontal, adicionando nós sem replicação de dados.", false, "Também é o perfil do Memcached."],
    ],
    x: "Ranking ou leaderboard na prova → Redis sorted sets.",
  },
  {
    id: "sqs-01", d: 1, s: "SQS", t: "conceito",
    e: "Um consumidor de uma fila SQS Standard leva até 2 minutos para processar cada mensagem. O time percebe que algumas mensagens são processadas duas vezes por consumidores diferentes, mesmo sem erros. A fila usa as configurações padrão. O que deve ser feito?",
    a: [
      ["Aumentar o visibility timeout para mais que o tempo máximo de processamento.", true, "O padrão é 30 s: a mensagem volta a ficar visível antes de o consumidor terminar."],
      ["Ativar long polling na fila com ReceiveMessageWaitTimeSeconds de 20 segundos.", false, "Reduz respostas vazias, mas não evita a reentrega."],
      ["Configurar DelaySeconds de 120 segundos para que a mensagem chegue já processada.", false, "O delay só atrasa a primeira entrega da mensagem."],
      ["Reduzir o período de retenção da fila para 2 minutos, igual ao processamento.", false, "As mensagens seriam apagadas antes de serem processadas."],
    ],
    x: "Com Lambda como consumidor, recomenda-se visibility timeout de pelo menos 6× o timeout da função.",
  },
  {
    id: "sqs-02", d: 1, s: "SQS", t: "conceito",
    e: "Um sistema de pagamentos recebe eventos por fila. Os eventos de um mesmo cliente precisam ser processados na ordem e sem duplicidade, mas eventos de clientes diferentes devem ser processados em paralelo para atender ao volume. Qual configuração atende?",
    a: [
      ["Fila FIFO com MessageGroupId igual ao clienteId e deduplicação habilitada.", true, "Ordem dentro de cada grupo e paralelismo entre grupos."],
      ["Fila FIFO com o mesmo MessageGroupId em todas as mensagens e deduplicação.", false, "Garante a ordem, mas processa tudo em série."],
      ["Fila Standard com deduplicação no consumidor por um ID gravado no DynamoDB.", false, "Evita duplicidade, mas a fila Standard não garante a ordem."],
      ["Fila Standard com DelaySeconds por cliente para espaçar as mensagens.", false, "Delay não garante ordem nem entrega única."],
    ],
    x: "O nome da fila FIFO termina em .fifo. Janela de deduplicação: 5 minutos.",
  },
  {
    id: "sqs-03", d: 1, s: "SQS", t: "cli",
    e: "Um time quer ativar long polling para todas as chamadas ReceiveMessage de uma fila SQS existente, sem alterar o código dos consumidores. Qual comando deve ser executado?",
    a: [
      ["aws sqs set-queue-attributes --queue-url URL --attributes ReceiveMessageWaitTimeSeconds=20", true, "Um valor entre 1 e 20 s ativa long polling na fila."],
      ["aws sqs set-queue-attributes --queue-url URL --attributes VisibilityTimeout=20", false, "Controla o tempo em que a mensagem fica invisível após o recebimento."],
      ["aws sqs set-queue-attributes --queue-url URL --attributes DelaySeconds=20", false, "Atrasa a entrega de novas mensagens."],
      ["aws sqs receive-message --queue-url URL --wait-time-seconds 20 --max-number-of-messages 10", false, "Ativa long polling só nessa chamada, não na fila."],
    ],
    x: "Long polling reduz respostas vazias e custo.",
  },
  {
    id: "sqs-04", d: 1, s: "SQS", t: "conceito",
    e: "Algumas mensagens de uma fila SQS têm erro de formato e falham sempre no processamento. Elas voltam para a fila repetidamente, consomem recursos dos consumidores e atrasam as demais mensagens. O time quer isolar essas mensagens para análise posterior. Qual é a solução padrão?",
    a: [
      ["Configurar uma dead-letter queue com uma redrive policy e maxReceiveCount.", true, "Após N recebimentos sem sucesso, a mensagem vai para a DLQ."],
      ["Aumentar o período de retenção da fila para 14 dias para analisar depois.", false, "A mensagem só ficaria mais tempo falhando na fila principal."],
      ["Converter a fila para FIFO para que as mensagens com erro fiquem separadas.", false, "Em FIFO a mensagem com erro bloqueia ainda mais o seu grupo."],
      ["Aumentar o visibility timeout para 12 horas nas mensagens com falha.", false, "Só adia a reentrega; a mensagem continua na fila principal."],
    ],
    x: "A DLQ de uma fila FIFO também precisa ser FIFO. Após corrigir o problema, use redrive para devolver as mensagens.",
  },
  {
    id: "sns-01", d: 1, s: "SNS", t: "conceito",
    e: "Quando um pedido é criado, três sistemas independentes (faturamento, estoque e notificações) precisam receber o evento. Cada sistema processa no seu próprio ritmo, pode ficar indisponível por algum tempo e precisa ter retentativas próprias, sem afetar os outros. Qual padrão atende?",
    a: [
      ["Um tópico SNS com três filas SQS assinantes, uma para cada sistema (fan-out).", true, "Cada fila guarda as mensagens para o seu consumidor, de forma independente."],
      ["Uma única fila SQS Standard consumida pelos três sistemas ao mesmo tempo.", false, "Cada mensagem seria processada por apenas um dos sistemas."],
      ["Um tópico SNS com os três sistemas assinando diretamente por endpoints HTTPS.", false, "Sem filas, um sistema indisponível pode perder mensagens após as retentativas."],
      ["Três chamadas síncronas do serviço de pedidos, uma para cada sistema.", false, "Acopla os sistemas e propaga falhas para o serviço de pedidos."],
    ],
    x: "A access policy de cada fila precisa permitir sqs:SendMessage a partir do tópico.",
  },
  {
    id: "sns-02", d: 1, s: "SNS", t: "codigo",
    e: "Um tópico SNS publica todos os pedidos, cada um com o message attribute numérico valor. Uma fila SQS assinante deve receber apenas pedidos com valor acima de 1000, sem que o consumidor precise descartar os demais. Qual filter policy deve ser aplicada à assinatura?",
    a: [
      ["{\"valor\": [{\"numeric\": [\">\", 1000]}]}", true, "Filtro numérico sobre o message attribute."],
      ["{\"valor\": [{\"numeric\": \">1000\"}]}", false, "O operador e o número devem ser itens separados de uma lista."],
      ["{\"valor\": [{\"range\": [1000, null]}]}", false, "Sintaxe inexistente em filter policies do SNS."],
      ["{\"valor\": [\">1000\"]}", false, "Seria uma comparação literal com a string '>1000'."],
    ],
    x: "Por padrão o filtro age nos message attributes; é possível mudar o escopo para MessageBody.",
  },
  {
    id: "eb-01", d: 1, s: "EventBridge", t: "codigo",
    e: "Uma regra do EventBridge deve acionar uma função Lambda sempre que um objeto for criado no bucket S3 'notas'. O envio de eventos ao EventBridge já está ativado nas propriedades do bucket. Qual event pattern deve ser usado na regra?",
    a: [
      ["{\"source\": [\"aws.s3\"], \"detail-type\": [\"Object Created\"], \"detail\": {\"bucket\": {\"name\": [\"notas\"]}}}", true, "Pattern com source, detail-type e detail; os valores são listas."],
      ["{\"source\": [\"aws.s3\"], \"detail-type\": [\"Object Created:Put\"], \"detail\": {\"bucket\": {\"name\": [\"notas\"]}}}", false, "O detail-type é exatamente 'Object Created'; o sufixo :Put é do formato da notificação direta do S3."],
      ["{\"source\": \"aws.s3\", \"detail-type\": \"Object Created\", \"detail\": {\"bucket\": {\"name\": \"notas\"}}}", false, "Em event patterns os valores devem ser listas."],
      ["{\"Records\": [{\"eventSource\": [\"aws:s3\"], \"eventName\": [\"ObjectCreated:Put\"]}]}", false, "Formato da notificação direta do S3, não de eventos no EventBridge."],
    ],
    x: "O EventBridge permite filtros ricos, vários destinos, arquivamento e replay.",
  },
  {
    id: "sfn-01", d: 1, s: "Step Functions", t: "codigo",
    e: "Em uma state machine do Step Functions, um estado Task invoca uma função Lambda que às vezes sofre throttling. O time quer repetir a tarefa até 3 vezes com espera crescente nesses erros e, se ainda falhar, desviar para o estado Notificar. Qual bloco deve substituir ????",
    c: `"ProcessarPedido": {
  "Type": "Task",
  "Resource": "arn:aws:states:::lambda:invoke",
  ???
}`,
    a: [
      ["\"Retry\": [{\"ErrorEquals\": [\"Lambda.TooManyRequestsException\"], \"MaxAttempts\": 3, \"BackoffRate\": 2}], \"Catch\": [{\"ErrorEquals\": [\"States.ALL\"], \"Next\": \"Notificar\"}]", true, "Retry com backoff; Catch desvia o fluxo depois que as tentativas acabam."],
      ["\"Catch\": [{\"ErrorEquals\": [\"Lambda.TooManyRequestsException\"], \"MaxAttempts\": 3, \"BackoffRate\": 2, \"Next\": \"Notificar\"}]", false, "MaxAttempts e BackoffRate pertencem ao Retry, não ao Catch."],
      ["\"Retry\": [{\"ErrorEquals\": [\"Lambda.TooManyRequestsException\"], \"MaxAttempts\": 3, \"BackoffRate\": 2, \"Next\": \"Notificar\"}]", false, "Retry não tem Next; o desvio após falhar é feito pelo Catch."],
      ["\"Retry\": [{\"ErrorEquals\": [\"States.Timeout\"], \"MaxAttempts\": 3, \"BackoffRate\": 2}], \"Catch\": [{\"ErrorEquals\": [\"States.ALL\"], \"Next\": \"Notificar\"}]", false, "Retenta só em timeout; os erros de throttling iriam direto para o Catch."],
    ],
    x: "O Retry roda antes do Catch. States.ALL captura qualquer erro.",
  },
  {
    id: "sfn-02", d: 1, s: "Step Functions", t: "conceito",
    e: "Uma empresa processa eventos de sensores IoT com o Step Functions. São milhares de execuções por segundo, cada uma dura menos de 10 segundos, e o processamento é idempotente, então não é necessário garantir execução exatamente uma vez. Qual tipo de workflow tem o MENOR custo?",
    a: [
      ["Express Workflows", true, "Alto volume e curta duração (até 5 min), cobrado por execução e duração."],
      ["Standard Workflows", false, "Exactly-once, até 1 ano, cobrado por transição: caro para alto volume."],
      ["Standard com Map distribuído", false, "Ainda é Standard, cobrado por transição de estado."],
      ["Standard com activity workers", false, "Activities são um padrão de integração, não um tipo mais barato."],
    ],
    x: "Standard: auditável, longo, exactly-once. Express: barato, curto, at-least-once (no modo assíncrono).",
  },
  {
    id: "kin-01", d: 1, s: "Kinesis", t: "conceito",
    e: "Uma plataforma coleta eventos de cliques de usuários. Os eventos de cada usuário precisam ser processados na ordem, ficar retidos por alguns dias para reprocessamento e ser lidos ao mesmo tempo por várias aplicações independentes. Qual serviço atende?",
    a: [
      ["Kinesis Data Streams, com o userId como partition key.", true, "Ordem por shard, retenção configurável, vários consumidores e replay."],
      ["SQS FIFO, com o userId como MessageGroupId da fila.", false, "Mantém a ordem, mas a mensagem some após o consumo e tem um só consumidor."],
      ["Amazon Data Firehose, entregando os eventos no S3.", false, "Entrega dados, mas não oferece vários consumidores com replay."],
      ["SNS FIFO, com uma assinatura para cada aplicação.", false, "Distribui as mensagens, mas não guarda para reprocessamento."],
    ],
    x: "Firehose = entrega gerenciada (S3, OpenSearch, Redshift), near real time, sem gestão de shards.",
  },
  {
    id: "ia-01", d: 1, s: "Bedrock", t: "codigo",
    e: "Um desenvolvedor quer testar modelos de fornecedores diferentes no Amazon Bedrock trocando apenas o modelId, sem reescrever o formato da requisição para cada fornecedor. Qual operação deve substituir ??? no código abaixo?",
    c: `client = boto3.client("bedrock-runtime")
resp = client.???(
    modelId=MODEL_ID,
    messages=[{"role": "user", "content": [{"text": "Resuma o log"}]}],
    inferenceConfig={"maxTokens": 300, "temperature": 0.2},
)`,
    a: [
      ["converse", true, "A Converse API usa o mesmo formato de mensagens para os modelos suportados."],
      ["invoke_model", false, "Funciona, mas o body segue o formato nativo de cada fornecedor."],
      ["invoke_agent", false, "Invoca um Bedrock Agent, não um modelo diretamente."],
      ["retrieve_and_generate", false, "Consulta uma Knowledge Base; exige a configuração da base."],
    ],
    x: "Para streaming: converse_stream. Para respostas mais determinísticas: temperature baixa.",
  },
  {
    id: "ia-02", d: 1, s: "Bedrock", t: "conceito",
    e: "Um chatbot de suporte interno deve responder com base em centenas de manuais armazenados no S3, citando os trechos usados como fonte. Os manuais são atualizados toda semana, e o time não quer treinar nem ajustar nenhum modelo. Qual recurso do Amazon Bedrock atende?",
    a: [
      ["Knowledge Bases (RAG) com os manuais do S3 como fonte de dados.", true, "Busca os trechos relevantes, injeta no prompt e retorna as citações."],
      ["Fine-tuning de um modelo com os manuais, repetido a cada atualização.", false, "Caro, demorado, exige retreino semanal e não cita fontes."],
      ["Guardrails com os manuais cadastrados como tópicos permitidos.", false, "Guardrails filtram conteúdo; não fornecem conhecimento ao modelo."],
      ["Prompt de sistema com o conteúdo de todos os manuais concatenados.", false, "Estoura a janela de contexto e encarece cada chamada."],
    ],
    x: "RAG = recuperar + gerar. Atualizar os documentos e sincronizar a base é mais barato que retreinar.",
  },
  {
    id: "ia-03", d: 1, s: "Bedrock", t: "conceito",
    e: "Uma empresa quer um assistente que entenda pedidos em linguagem natural, como 'abra um chamado para o pedido 123', decida os passos necessários e execute ações chamando APIs internas existentes. Qual solução atende com MENOR esforço de orquestração?",
    a: [
      ["Bedrock Agents com action groups ligados a funções Lambda que chamam as APIs.", true, "O agente interpreta o pedido, planeja os passos e chama as ferramentas."],
      ["Uma chamada InvokeModel com a documentação das APIs incluída no prompt de sistema.", false, "O modelo gera texto, mas não chama as APIs sozinho."],
      ["Uma state machine do Step Functions com um estado Choice para cada tipo de pedido.", false, "Orquestra fluxos fixos, mas não interpreta linguagem natural."],
      ["Uma Knowledge Base com a documentação das APIs como fonte de dados do assistente.", false, "Responde sobre as APIs, mas não executa ações."],
    ],
    x: "Proteja as ações: permissões mínimas, confirmação do usuário para ações destrutivas e Guardrails.",
  },
];
