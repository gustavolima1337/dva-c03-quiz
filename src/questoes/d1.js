// Domínio 1 — Desenvolvimento com serviços AWS
// Formato: { id, d, s, t, e, c?, a: [[texto, correta, porque]], x }
// t: conceito | codigo | cli | console | calculo | erro | ordem
export default [
  {
    id: "lam-01", d: 1, s: "Lambda", t: "codigo",
    e: "Uma função Lambda em Python abre uma conexão com o banco a cada invocação e a latência está alta. Qual mudança no código reduz o custo de conexão nas invocações seguintes (warm start)?",
    c: `import pymysql

def handler(event, context):
    conn = pymysql.connect(host=HOST, user=USER, password=PWD)
    ...`,
    a: [
      ["Mover pymysql.connect para fora do handler (escopo global), reutilizando a conexão entre invocações no mesmo ambiente.", true, "Código fora do handler roda só no init (cold start); o ambiente reaproveitado mantém a conexão."],
      ["Aumentar o timeout da função para 15 minutos.", false, "Timeout maior não reduz o tempo de abrir a conexão."],
      ["Ativar Provisioned Concurrency e manter a conexão dentro do handler.", false, "Remove o cold start, mas a conexão continua sendo aberta a cada invocação."],
      ["Gravar a conexão em /tmp para reutilizar.", false, "/tmp guarda arquivos, não sockets abertos; objetos de conexão não são serializáveis assim."],
    ],
    x: "Inicialize SDK clients e conexões fora do handler. Em produção com RDS, combine com RDS Proxy para não estourar o limite de conexões.",
  },
  {
    id: "lam-02", d: 1, s: "Lambda", t: "conceito",
    e: "Um time precisa que uma função Lambda responda sempre com latência baixa e previsível, sem cold start, nos horários de pico conhecidos. O que configurar?",
    a: [
      ["Provisioned Concurrency em um alias ou versão publicada, com Application Auto Scaling agendado.", true, "Mantém ambientes já inicializados; só funciona em versão/alias, não em $LATEST."],
      ["Reserved Concurrency igual ao pico.", false, "Reserved apenas garante/limita a cota de concorrência; não pré-aquece ambientes."],
      ["Aumentar a memória para 10 GB.", false, "Mais memória acelera a execução e o init, mas não elimina o cold start."],
      ["Usar invocação assíncrona.", false, "O modo de invocação não muda a existência de cold start."],
    ],
    x: "Reserved = reserva e teto. Provisioned = ambientes pré-inicializados (cobrado mesmo parado).",
  },
  {
    id: "lam-03", d: 1, s: "Lambda", t: "calculo",
    e: "Uma função recebe 200 requisições por segundo e cada execução dura em média 500 ms. Qual a concorrência aproximada necessária?",
    a: [
      ["100", true, "Concorrência ≈ requisições/s × duração (s) = 200 × 0,5 = 100."],
      ["200", false, "Seria verdade se cada execução durasse 1 s."],
      ["400", false, "Multiplicou por 2 em vez de 0,5."],
      ["1000", false, "Esse é o limite padrão da conta por região, não a necessidade."],
    ],
    x: "Fórmula clássica de prova: concorrência = taxa × duração média.",
  },
  {
    id: "lam-04", d: 1, s: "Lambda", t: "conceito",
    e: "Qual combinação descreve corretamente o comportamento de retentativa em invocações ASSÍNCRONAS do Lambda (ex.: evento do S3 ou SNS)?",
    a: [
      ["O Lambda tenta até 2 vezes adicionais em caso de erro; depois pode enviar o evento para uma DLQ ou um destino On-failure.", true, "Padrão: 2 retentativas, configuráveis entre 0 e 2, além da idade máxima do evento."],
      ["O chamador recebe o erro e precisa reenviar.", false, "Isso é o modelo síncrono (ex.: API Gateway)."],
      ["O Lambda retenta indefinidamente até o registro expirar.", false, "Esse comportamento é de event source mapping com streams (Kinesis/DynamoDB)."],
      ["Não há retentativas em invocações assíncronas.", false, "Há, por padrão duas."],
    ],
    x: "Síncrono: o cliente trata. Assíncrono: fila interna + 2 retentativas + DLQ/destinos. Streams: retenta até expirar ou até o limite configurado.",
  },
  {
    id: "lam-05", d: 1, s: "Lambda", t: "cli",
    e: "Qual comando invoca uma função de forma ASSÍNCRONA pela AWS CLI v2, enviando um JSON como payload?",
    a: [
      ["aws lambda invoke --function-name minhaFn --invocation-type Event --cli-binary-format raw-in-base64-out --payload '{\"id\":1}' out.json", true, "Event = assíncrono; o parâmetro de formato evita que a CLI v2 trate o payload como base64."],
      ["aws lambda invoke --function-name minhaFn --invocation-type RequestResponse --payload '{\"id\":1}' out.json", false, "RequestResponse é síncrono (o padrão)."],
      ["aws lambda invoke-async --function-name minhaFn --async true", false, "Comando/flag inexistente nessa forma."],
      ["aws lambda run --function-name minhaFn --mode async", false, "Não existe aws lambda run."],
    ],
    x: "Tipos: RequestResponse (sync), Event (async), DryRun (valida permissão).",
  },
  {
    id: "lam-06", d: 1, s: "Lambda", t: "conceito",
    e: "Uma função processa imagens e precisa de 2 GB de espaço temporário em disco durante a execução. Qual a solução mais simples?",
    a: [
      ["Aumentar o armazenamento efêmero (/tmp) da função, configurável até 10 GB.", true, "/tmp vai de 512 MB a 10.240 MB."],
      ["Montar um volume EBS na função.", false, "Lambda não monta EBS."],
      ["Usar variáveis de ambiente para guardar os bytes.", false, "Variáveis de ambiente têm limite de 4 KB no total."],
      ["Empacotar os dados numa Layer.", false, "Layers são somente leitura e servem para código/dependências."],
    ],
    x: "Para dados compartilhados entre execuções ou funções, EFS é a alternativa; para rascunho temporário, /tmp.",
  },
  {
    id: "lam-07", d: 1, s: "Lambda", t: "multipla",
    e: "Quais práticas reduzem a duração do cold start de uma função Lambda? (Escolha 2)",
    a: [
      ["Reduzir o tamanho do pacote e importar só os módulos necessários.", true, "Menos código para baixar e inicializar."],
      ["Aumentar a memória configurada, o que também aumenta a CPU proporcional.", true, "CPU escala com memória e acelera o init."],
      ["Colocar toda a lógica de inicialização dentro do handler.", false, "Isso piora as invocações warm e não ajuda o cold start."],
      ["Aumentar o timeout.", false, "Timeout não influencia o init."],
      ["Usar a versão $LATEST em vez de alias.", false, "Não muda o cold start."],
    ],
    x: "Para eliminar (e não só reduzir), Provisioned Concurrency; em Java, SnapStart.",
  },
  {
    id: "lam-08", d: 1, s: "Lambda", t: "conceito",
    e: "Um alias 'prod' aponta para a versão 5 de uma função. O time quer mandar 10% do tráfego para a versão 6 antes de promover. Como?",
    a: [
      ["Configurar weighted alias: 'prod' com 90% na versão 5 e 10% na versão 6.", true, "Alias com roteamento ponderado entre duas versões."],
      ["Criar dois aliases e trocar a URL no cliente.", false, "Exige mudança no cliente; o alias ponderado resolve isso."],
      ["Publicar $LATEST com 10% de tráfego.", false, "Alias ponderado não aponta para $LATEST."],
      ["Usar Reserved Concurrency de 10% na versão 6.", false, "Concorrência não divide tráfego."],
    ],
    x: "No CodeDeploy, as configs Canary/Linear para Lambda usam exatamente esse mecanismo de alias ponderado.",
  },
  {
    id: "lam-09", d: 1, s: "Lambda", t: "codigo",
    e: "A função recebe mensagens SQS em lote. Quando uma mensagem falha, o lote inteiro volta para a fila e mensagens já processadas são repetidas. Com ReportBatchItemFailures ativado no event source mapping, o que o handler deve retornar?",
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
      ["{\"failed\": [r[\"receiptHandle\"], ...]}", false, "Chave e identificador errados."],
      ["Lançar exceção no fim do loop.", false, "Exceção faz o lote inteiro voltar, o problema original."],
      ["{\"statusCode\": 500}", false, "Formato de resposta do API Gateway, ignorado pelo ESM."],
    ],
    x: "Resposta parcial de lote vale para SQS, Kinesis e DynamoDB Streams.",
  },
  {
    id: "lam-10", d: 1, s: "Lambda", t: "conceito",
    e: "Onde fica a informação de quanto tempo resta antes do timeout da execução atual?",
    a: [
      ["No objeto context: context.get_remaining_time_in_millis().", true, "O context traz metadados da execução: request id, memória, tempo restante."],
      ["No event, na chave 'timeout'.", false, "O event é o payload de quem invocou."],
      ["Na variável de ambiente AWS_LAMBDA_TIMEOUT.", false, "Não existe essa variável."],
      ["Só no CloudWatch após a execução.", false, "Dá para consultar durante a execução."],
    ],
    x: "event = dados de entrada; context = dados do runtime.",
  },
  {
    id: "lam-11", d: 1, s: "Lambda", t: "console",
    e: "No console do Lambda, onde se configura para onde enviar o resultado de invocações assíncronas que falharam (ex.: uma fila SQS)?",
    a: [
      ["Configuration → Destinations → Add destination (On failure).", true, "Destinos são definidos para async e event source mappings."],
      ["Code → Runtime settings.", false, "Ali ficam runtime e handler."],
      ["Monitor → Logs.", false, "Só visualização."],
      ["Aliases → Weighted alias.", false, "Isso divide tráfego entre versões."],
    ],
    x: "Destinations é a evolução da DLQ: recebe sucesso ou falha, com mais contexto.",
  },
  {
    id: "lam-12", d: 1, s: "Lambda", t: "conceito",
    e: "Várias funções usam a mesma biblioteca de validação. O time quer atualizar a biblioteca em um só lugar e reduzir o tamanho de cada pacote. O que usar?",
    a: [
      ["Uma Lambda Layer versionada, referenciada pelas funções.", true, "Até 5 layers por função; o total descompactado ainda conta no limite de 250 MB."],
      ["Copiar a biblioteca para /tmp no init.", false, "Lento e repetido em cada cold start."],
      ["Variável de ambiente com o código.", false, "Limite de 4 KB e não é para código."],
      ["Step Functions.", false, "Orquestra, não compartilha código."],
    ],
    x: "Atenção: ao publicar nova versão da layer, cada função precisa ser atualizada para a nova versão.",
  },
  {
    id: "apigw-01", d: 1, s: "API Gateway", t: "codigo",
    e: "Uma função Lambda atrás de uma integração Lambda proxy (REST API) retorna o código abaixo e o cliente recebe 502 Bad Gateway. Por quê?",
    c: `def handler(event, context):
    return {"mensagem": "ok"}`,
    a: [
      ["Com proxy, a resposta precisa ter statusCode e body (string), e opcionalmente headers.", true, "Formato inválido gera 'Malformed Lambda proxy response' → 502."],
      ["Falta permissão de invocação da API.", false, "Isso daria 500 de integração ou acesso negado, não malformed response."],
      ["A função excedeu 29 segundos.", false, "Timeout de integração daria 504."],
      ["O body precisa ser XML.", false, "Pode ser qualquer string."],
    ],
    x: "Correto: return {'statusCode': 200, 'headers': {...}, 'body': json.dumps({...})}.",
  },
  {
    id: "apigw-02", d: 1, s: "API Gateway", t: "conceito",
    e: "Uma API REST com dados que mudam a cada 5 minutos recebe muitas leituras iguais. Qual recurso do API Gateway reduz chamadas ao backend?",
    a: [
      ["Habilitar cache no stage com TTL adequado (padrão 300 s).", true, "Cache por stage; TTL de 0 a 3600 s."],
      ["Usage plan com throttling.", false, "Limita, mas não reutiliza respostas."],
      ["Mapping template.", false, "Transforma payload, não armazena."],
      ["Stage variables.", false, "Configuração por stage, sem cache."],
    ],
    x: "Clientes podem pedir invalidação com Cache-Control: max-age=0, se a política permitir.",
  },
  {
    id: "apigw-03", d: 1, s: "API Gateway", t: "conceito",
    e: "Uma API precisa limitar cada cliente B2B a 1.000 requisições por dia, identificando o cliente por chave. O que configurar?",
    a: [
      ["API keys associadas a um Usage Plan com quota diária e throttling.", true, "Usage plan = quota + rate/burst por chave."],
      ["Cognito User Pool authorizer.", false, "Autentica usuários, não aplica quota por chave."],
      ["WAF com rate-based rule.", false, "Limita por IP em janelas curtas, não quota diária por cliente."],
      ["Reserved Concurrency no Lambda.", false, "Limita execuções globais, não por cliente."],
    ],
    x: "API key não é mecanismo de autenticação forte; combine com authorizer quando precisar de identidade.",
  },
  {
    id: "apigw-04", d: 1, s: "API Gateway", t: "conceito",
    e: "Um front-end em https://app.exemplo.com chama uma API em outro domínio e o navegador bloqueia por CORS. A integração é Lambda proxy. O que é necessário?",
    a: [
      ["Habilitar CORS (resposta ao OPTIONS) e a Lambda também retornar Access-Control-Allow-Origin nos headers.", true, "Em proxy, quem monta a resposta real é a Lambda."],
      ["Apenas habilitar CORS no console.", false, "Em proxy, sem o header na resposta da Lambda o erro continua."],
      ["Mudar a API para privada.", false, "Isso restringe a VPC, não resolve CORS."],
      ["Adicionar uma API key.", false, "Não tem relação com CORS."],
    ],
    x: "CORS é aplicado pelo navegador; o servidor só precisa devolver os headers certos.",
  },
  {
    id: "apigw-05", d: 1, s: "API Gateway", t: "conceito",
    e: "Quais diferenças entre HTTP API e REST API costumam aparecer na prova? (Escolha 2)",
    a: [
      ["HTTP API é mais barata e com menor latência, mas tem menos recursos.", true, "Foco em proxy simples."],
      ["Recursos como cache, usage plans/API keys e WAF integrado são da REST API.", true, "Se a questão pedir esses recursos, a resposta é REST."],
      ["Somente HTTP API suporta Lambda.", false, "As duas suportam."],
      ["REST API não suporta Cognito.", false, "Suporta via authorizer."],
      ["HTTP API suporta mapping templates VTL.", false, "VTL é da REST API."],
    ],
    x: "Regra prática: 'mais simples e barato' → HTTP API; 'cache, quota, transformação' → REST API.",
  },
  {
    id: "apigw-06", d: 1, s: "API Gateway", t: "conceito",
    e: "O mesmo código de API precisa chamar a função 'pedidos-dev' no stage dev e 'pedidos-prod' no stage prod, sem duplicar a configuração. O que usar?",
    a: [
      ["Stage variables na ARN da integração, por exemplo apontando para um alias ${stageVariables.alias}.", true, "Parametriza a integração por stage."],
      ["Duas APIs separadas.", false, "Funciona, mas duplica tudo."],
      ["Variáveis de ambiente do API Gateway.", false, "Não existem; o recurso equivalente são stage variables."],
      ["Canary release.", false, "Divide tráfego, não troca destino por ambiente."],
    ],
    x: "Lembre de dar permissão (lambda add-permission) para cada alias/função referenciada.",
  },
  {
    id: "ddb-01", d: 1, s: "DynamoDB", t: "calculo",
    e: "Uma tabela precisa de 10 leituras FORTEMENTE consistentes por segundo de itens com 6 KB. Quantas RCU?",
    a: [
      ["20 RCU", true, "6 KB → arredonda para 8 KB = 2 unidades de 4 KB. 10 × 2 = 20 (forte = 1 RCU por 4 KB)."],
      ["10 RCU", false, "Ignora o tamanho do item."],
      ["15 RCU", false, "Não arredondou para múltiplo de 4 KB."],
      ["40 RCU", false, "Dobrou como se fosse transacional."],
    ],
    x: "1 RCU = 1 leitura forte/s de até 4 KB, ou 2 eventualmente consistentes. Transacional custa o dobro.",
  },
  {
    id: "ddb-02", d: 1, s: "DynamoDB", t: "calculo",
    e: "Quantas WCU são necessárias para 5 escritas por segundo de itens com 2,5 KB?",
    a: [
      ["15 WCU", true, "2,5 KB → arredonda para 3 KB (WCU é por 1 KB). 5 × 3 = 15."],
      ["5 WCU", false, "Ignora o tamanho."],
      ["12,5 WCU", false, "Não arredonda para cima."],
      ["10 WCU", false, "Arredondou para 2 KB (para baixo)."],
    ],
    x: "1 WCU = 1 escrita/s de até 1 KB. Escrita transacional = 2 WCU por KB.",
  },
  {
    id: "ddb-03", d: 1, s: "DynamoDB", t: "calculo",
    e: "Quantas RCU para 16 leituras EVENTUALMENTE consistentes por segundo de itens com 10 KB?",
    a: [
      ["24 RCU", true, "10 KB → 12 KB = 3 unidades. 16 × 3 = 48 fortes; eventual = metade = 24."],
      ["48 RCU", false, "Esse é o valor para leitura forte."],
      ["40 RCU", false, "Não arredondou 10 KB para 12 KB e não dividiu."],
      ["20 RCU", false, "Usou 2,5 unidades sem arredondar."],
    ],
    x: "Ordem: arredonde o tamanho para 4 KB, multiplique pela taxa, divida por 2 se for eventual.",
  },
  {
    id: "ddb-04", d: 1, s: "DynamoDB", t: "conceito",
    e: "Uma tabela de pedidos tem partition key 'clienteId'. Agora é preciso consultar pedidos por 'status' ordenados por data. A tabela já existe. O que criar?",
    a: [
      ["Um Global Secondary Index com PK 'status' e SK 'data'.", true, "GSI pode ter outra PK e ser criado a qualquer momento."],
      ["Um Local Secondary Index com PK 'status'.", false, "LSI mantém a mesma PK da tabela e só pode ser criado junto com ela."],
      ["Fazer Scan com FilterExpression.", false, "Funciona, mas lê a tabela inteira (caro e lento)."],
      ["Mudar a PK da tabela.", false, "Não é possível alterar a chave primária de uma tabela existente."],
    ],
    x: "LSI: mesma PK, outra SK, só na criação, consistência forte possível. GSI: chaves livres, eventual, capacidade própria.",
  },
  {
    id: "ddb-05", d: 1, s: "DynamoDB", t: "codigo",
    e: "Dois processos atualizam o saldo do mesmo item ao mesmo tempo e um sobrescreve o outro. Qual trecho implementa optimistic locking?",
    a: [
      ["update_item(..., UpdateExpression='SET saldo = :s, versao = :nova', ConditionExpression='versao = :atual', ...)", true, "Só grava se a versão não mudou; senão ConditionalCheckFailedException."],
      ["put_item sem condição e depois get_item para conferir.", false, "Há uma janela de corrida entre as duas chamadas."],
      ["Usar ConsistentRead=True no get_item.", false, "Leitura forte não impede escrita concorrente."],
      ["Aumentar WCU.", false, "Capacidade não resolve concorrência."],
    ],
    x: "Conditional writes são a base do optimistic locking; para várias tabelas/itens, TransactWriteItems.",
  },
  {
    id: "ddb-06", d: 1, s: "DynamoDB", t: "conceito",
    e: "Uma aplicação faz milhares de leituras por segundo dos MESMOS itens e precisa de latência em microssegundos, sem mudar muito o código do SDK DynamoDB. O que usar?",
    a: [
      ["DynamoDB Accelerator (DAX).", true, "Cache em memória compatível com a API do DynamoDB."],
      ["ElastiCache Redis com lazy loading.", false, "Funciona, mas exige reescrever a lógica de cache."],
      ["Aumentar RCU.", false, "Continua em milissegundos."],
      ["Global Tables.", false, "Replica entre regiões; não é cache."],
    ],
    x: "DAX = cache write-through para itens e queries. Não ajuda em escritas pesadas.",
  },
  {
    id: "ddb-07", d: 1, s: "DynamoDB", t: "conceito",
    e: "Sempre que um item é inserido ou alterado, uma função Lambda deve enviar um e-mail com os valores antigo e novo. O que configurar?",
    a: [
      ["DynamoDB Streams com StreamViewType NEW_AND_OLD_IMAGES e um event source mapping para a Lambda.", true, "O stream entrega mudanças em ordem por chave."],
      ["Uma regra EventBridge agendada fazendo Scan.", false, "Polling caro e sem o valor antigo."],
      ["TTL na tabela.", false, "TTL apaga itens expirados."],
      ["Streams com KEYS_ONLY.", false, "Não traria os valores."],
    ],
    x: "Opções: KEYS_ONLY, NEW_IMAGE, OLD_IMAGE, NEW_AND_OLD_IMAGES. Retenção do stream: 24 h.",
  },
  {
    id: "ddb-08", d: 1, s: "DynamoDB", t: "multipla",
    e: "Uma tabela sofre ProvisionedThroughputExceededException em uma única partition key muito acessada (hot partition). Quais ações ajudam? (Escolha 2)",
    a: [
      ["Escolher uma partition key de alta cardinalidade ou adicionar sufixo aleatório (write sharding).", true, "Distribui a carga entre partições."],
      ["Usar DAX para absorver leituras repetidas da chave quente.", true, "Tira leituras da tabela."],
      ["Trocar Query por Scan.", false, "Scan consome muito mais capacidade."],
      ["Criar um LSI.", false, "LSI compartilha a mesma partition key."],
      ["Desativar o retry do SDK.", false, "O SDK já faz backoff exponencial; desativar piora."],
    ],
    x: "Erros de throttling: retry com exponential backoff + jitter, e corrigir a modelagem.",
  },
  {
    id: "ddb-09", d: 1, s: "DynamoDB", t: "codigo",
    e: "Qual chamada boto3 retorna os pedidos do cliente 'c42' feitos em 2026, usando PK clienteId e SK data (string ISO)?",
    a: [
      ["table.query(KeyConditionExpression=Key('clienteId').eq('c42') & Key('data').begins_with('2026'))", true, "Query usa a PK obrigatória e condição opcional na SK."],
      ["table.scan(FilterExpression=Attr('clienteId').eq('c42'))", false, "Scan lê a tabela inteira e filtra depois."],
      ["table.get_item(Key={'clienteId': 'c42'})", false, "GetItem exige a chave completa (PK+SK) e devolve um item."],
      ["table.query(KeyConditionExpression=Key('data').begins_with('2026'))", false, "Query exige igualdade na partition key."],
    ],
    x: "FilterExpression é aplicado depois da leitura: não economiza RCU.",
  },
  {
    id: "ddb-10", d: 1, s: "DynamoDB", t: "conceito",
    e: "Sessões de usuário guardadas no DynamoDB devem ser apagadas automaticamente 24 h após a criação, sem custo de WCU para a exclusão. O que usar?",
    a: [
      ["TTL num atributo numérico com o epoch (segundos) de expiração.", true, "Exclusão em segundo plano, sem consumir WCU."],
      ["Lambda agendada que faz Scan e DeleteItem.", false, "Funciona, mas consome capacidade e exige código."],
      ["Streams com OLD_IMAGE.", false, "Streams registram mudanças, não apagam."],
      ["Point-in-time recovery.", false, "É backup."],
    ],
    x: "A exclusão por TTL não é instantânea; filtre itens expirados na leitura se isso importar.",
  },
  {
    id: "s3-01", d: 1, s: "S3", t: "codigo",
    e: "Um app precisa permitir que o navegador do usuário faça upload direto para um bucket privado, sem passar pelo servidor e sem credenciais AWS no cliente. Qual abordagem?",
    c: `url = s3.generate_presigned_url(
    "put_object",
    Params={"Bucket": "uploads", "Key": "u/123/foto.jpg"},
    ExpiresIn=300,
)`,
    a: [
      ["O backend gera uma presigned URL de PUT (como no código) e o cliente faz o upload nela.", true, "A URL carrega a assinatura de quem a gerou, com prazo de validade."],
      ["Tornar o bucket público para escrita.", false, "Grave falha de segurança."],
      ["Enviar a access key para o front-end.", false, "Nunca exponha credenciais."],
      ["Usar Transfer Acceleration.", false, "Acelera, mas não resolve autorização."],
    ],
    x: "A URL só funciona se quem a assinou tiver permissão s3:PutObject naquele momento.",
  },
  {
    id: "s3-02", d: 1, s: "S3", t: "conceito",
    e: "Uploads de arquivos de 5 GB pela internet estão falhando no meio do caminho. O que recomendar?",
    a: [
      ["Multipart upload, que permite enviar partes em paralelo e retransmitir só as que falharem.", true, "Recomendado acima de 100 MB e obrigatório acima de 5 GB."],
      ["Um único PUT com timeout maior.", false, "Um PUT único aceita até 5 GB, mas uma falha refaz tudo."],
      ["S3 Select.", false, "Serve para consultar conteúdo."],
      ["Mudar para S3 Glacier.", false, "Classe de armazenamento não muda o upload."],
    ],
    x: "Crie uma lifecycle rule para abortar multipart uploads incompletos, ou as partes ficam cobradas.",
  },
  {
    id: "s3-03", d: 1, s: "S3", t: "codigo",
    e: "Uma Lambda acionada por evento do S3 não encontra o objeto 'relatorio final.pdf' (NoSuchKey). O código lê event['Records'][0]['s3']['object']['key']. Qual a correção?",
    a: [
      ["Decodificar a chave com urllib.parse.unquote_plus antes do get_object.", true, "No evento, a chave vem URL-encoded (espaço vira '+')."],
      ["Dar s3:ListBucket à função.", false, "Sem ListBucket o erro seria AccessDenied, não NoSuchKey para a chave errada."],
      ["Aumentar o timeout.", false, "Não tem relação."],
      ["Ativar versionamento.", false, "Não resolve a chave codificada."],
    ],
    x: "Pegadinha frequente em labs de processamento de imagens/arquivos.",
  },
  {
    id: "s3-04", d: 1, s: "S3", t: "conceito",
    e: "Uma Lambda acionada por upload no bucket grava o resultado no MESMO bucket e entra em loop infinito. Como evitar?",
    a: [
      ["Usar filtro de prefixo/sufixo na notificação (ex.: só 'entrada/') e gravar em outro prefixo ou bucket.", true, "A saída não dispara de novo o evento."],
      ["Ativar versionamento.", false, "Cada versão nova também gera evento."],
      ["Reduzir a concorrência para 1.", false, "Só deixa o loop mais lento."],
      ["Usar invocação síncrona.", false, "Notificações do S3 são assíncronas."],
    ],
    x: "Loop recursivo gera custo alto rapidamente; o Lambda detecta alguns loops, mas não conte com isso.",
  },
  {
    id: "cache-01", d: 1, s: "ElastiCache", t: "conceito",
    e: "Qual estratégia de cache só grava no cache quando há um cache miss, podendo servir dados desatualizados?",
    a: [
      ["Lazy loading (cache-aside).", true, "Lê do cache; no miss, busca no banco e popula."],
      ["Write-through.", false, "Grava no cache a cada escrita no banco; dados sempre atualizados, mas pode encher de dados não lidos."],
      ["Session store.", false, "Caso de uso, não estratégia."],
      ["Read replica.", false, "Recurso de banco."],
    ],
    x: "Combine lazy loading com TTL (e jitter) para limitar dados velhos e evitar expiração em massa.",
  },
  {
    id: "cache-02", d: 1, s: "ElastiCache", t: "multipla",
    e: "Quando escolher Redis/Valkey em vez de Memcached no ElastiCache? (Escolha 2)",
    a: [
      ["Quando precisar de persistência, réplicas e failover Multi-AZ.", true, "Memcached não replica nem persiste."],
      ["Quando precisar de estruturas como sorted sets (ranking) e pub/sub.", true, "Exclusivo do Redis/Valkey."],
      ["Quando a prioridade for multithread simples sem replicação.", false, "Esse é o perfil do Memcached."],
      ["Quando quiser escalar só horizontalmente sem alta disponibilidade.", false, "Também perfil do Memcached."],
    ],
    x: "Ranking/leaderboard na prova → Redis sorted sets.",
  },
  {
    id: "sqs-01", d: 1, s: "SQS", t: "conceito",
    e: "Uma mensagem SQS leva até 2 minutos para ser processada, mas está sendo entregue duas vezes. O visibility timeout está no padrão. O que fazer?",
    a: [
      ["Aumentar o visibility timeout para mais que o tempo de processamento (ou chamar ChangeMessageVisibility).", true, "Padrão 30 s: a mensagem reaparece antes de terminar."],
      ["Ativar long polling.", false, "Reduz chamadas vazias, não duplicidade."],
      ["Reduzir a retenção.", false, "Não tem relação."],
      ["Aumentar o delay da fila.", false, "Atrasa a primeira entrega apenas."],
    ],
    x: "Se a fonte é Lambda, recomenda-se visibility timeout ≥ 6× o timeout da função.",
  },
  {
    id: "sqs-02", d: 1, s: "SQS", t: "conceito",
    e: "Mensagens de pagamento de um mesmo cliente precisam ser processadas em ordem e sem duplicidade, mas clientes diferentes podem ser processados em paralelo. Qual configuração?",
    a: [
      ["Fila FIFO com MessageGroupId = clienteId e deduplicação (content-based ou MessageDeduplicationId).", true, "Ordem por grupo, paralelismo entre grupos."],
      ["Fila Standard com delay.", false, "Standard não garante ordem nem entrega única."],
      ["FIFO com o mesmo MessageGroupId para todas as mensagens.", false, "Garante ordem, mas serializa tudo."],
      ["SNS Standard.", false, "Sem ordenação."],
    ],
    x: "Nome da fila FIFO termina em .fifo. Janela de deduplicação: 5 minutos.",
  },
  {
    id: "sqs-03", d: 1, s: "SQS", t: "cli",
    e: "Qual atributo ativa long polling em todas as chamadas de recebimento de uma fila existente?",
    a: [
      ["aws sqs set-queue-attributes --queue-url URL --attributes ReceiveMessageWaitTimeSeconds=20", true, "Valor entre 1 e 20 s ativa long polling."],
      ["--attributes VisibilityTimeout=20", false, "Controla o tempo invisível após o recebimento."],
      ["--attributes DelaySeconds=20", false, "Atrasa a entrega de novas mensagens."],
      ["--attributes MessageRetentionPeriod=20", false, "Retenção em segundos (mín. 60)."],
    ],
    x: "Long polling reduz respostas vazias e custo. Também dá para passar --wait-time-seconds no receive-message.",
  },
  {
    id: "sqs-04", d: 1, s: "SQS", t: "conceito",
    e: "Uma mensagem com erro de formato falha sempre e fica voltando para a fila, bloqueando o consumidor. Qual a solução padrão?",
    a: [
      ["Configurar uma Dead-Letter Queue via redrive policy com maxReceiveCount.", true, "Depois de N recebimentos, a mensagem vai para a DLQ para análise."],
      ["Aumentar a retenção para 14 dias.", false, "A mensagem só fica mais tempo falhando."],
      ["Apagar a fila e recriar.", false, "Perde as outras mensagens."],
      ["Ativar FIFO.", false, "Em FIFO, a mensagem com erro bloqueia ainda mais o grupo."],
    ],
    x: "A DLQ de uma fila FIFO também precisa ser FIFO. Depois da correção, use redrive para devolver as mensagens.",
  },
  {
    id: "sns-01", d: 1, s: "SNS", t: "conceito",
    e: "Um evento de pedido criado precisa ser processado por três sistemas independentes, cada um no seu ritmo e com retentativa própria. Qual padrão?",
    a: [
      ["Fan-out: um tópico SNS com três filas SQS assinantes.", true, "Cada fila guarda as mensagens para seu consumidor."],
      ["Uma única fila SQS consumida pelos três sistemas.", false, "Cada mensagem seria processada por só um deles."],
      ["Três chamadas síncronas em sequência.", false, "Acopla e propaga falhas."],
      ["Kinesis com um shard.", false, "Possível, mas o padrão clássico pedido é SNS+SQS."],
    ],
    x: "Lembre da access policy da fila permitindo sqs:SendMessage do tópico.",
  },
  {
    id: "sns-02", d: 1, s: "SNS", t: "codigo",
    e: "Uma fila assinante só deve receber mensagens de pedidos com valor acima de 1000 publicadas no tópico. A mensagem tem o atributo numérico 'valor'. Qual filter policy?",
    a: [
      ["{\"valor\": [{\"numeric\": [\">\", 1000]}]}", true, "Filtro numérico em atributo da mensagem."],
      ["{\"valor\": [\">1000\"]}", false, "Seria comparação literal de string."],
      ["{\"valor\": {\"gt\": 1000}}", false, "Sintaxe inexistente."],
      ["Filtrar no consumidor com if.", false, "Funciona, mas a fila receberia tudo."],
    ],
    x: "Por padrão o filtro age em message attributes; dá para mudar o escopo para MessageBody.",
  },
  {
    id: "eb-01", d: 1, s: "EventBridge", t: "codigo",
    e: "Uma regra do EventBridge deve disparar uma Lambda sempre que um objeto for criado no bucket 'notas'. A notificação para EventBridge já está ativa no bucket. Qual event pattern?",
    a: [
      ["{\"source\": [\"aws.s3\"], \"detail-type\": [\"Object Created\"], \"detail\": {\"bucket\": {\"name\": [\"notas\"]}}}", true, "Formato de pattern com source, detail-type e detail."],
      ["{\"source\": \"s3\", \"event\": \"PutObject\"}", false, "Campos e formato incorretos (valores devem ser listas)."],
      ["{\"Records\": [{\"eventName\": \"ObjectCreated:Put\"}]}", false, "Esse é o formato da notificação direta do S3, não do EventBridge."],
      ["rate(1 minute)", false, "Isso é expressão de agendamento."],
    ],
    x: "EventBridge permite filtros ricos, vários destinos, arquivamento e replay.",
  },
  {
    id: "sfn-01", d: 1, s: "Step Functions", t: "codigo",
    e: "Num estado Task do Step Functions, o time quer tentar de novo 3 vezes com espera crescente em erros de throttling e, se ainda falhar, ir para o estado 'Notificar'. Qual bloco?",
    c: `"ProcessarPedido": {
  "Type": "Task",
  "Resource": "arn:aws:states:::lambda:invoke",
  ???
}`,
    a: [
      ["\"Retry\": [{\"ErrorEquals\": [\"Lambda.TooManyRequestsException\"], \"IntervalSeconds\": 2, \"MaxAttempts\": 3, \"BackoffRate\": 2}], \"Catch\": [{\"ErrorEquals\": [\"States.ALL\"], \"Next\": \"Notificar\"}]", true, "Retry com backoff; Catch desvia o fluxo após esgotar."],
      ["\"OnError\": \"Notificar\", \"Attempts\": 3", false, "Campos inexistentes em ASL."],
      ["\"Catch\": [{\"MaxAttempts\": 3, \"Next\": \"Notificar\"}]", false, "MaxAttempts pertence a Retry."],
      ["\"Type\": \"Choice\", \"Default\": \"Notificar\"", false, "Choice decide por dados, não por erro."],
    ],
    x: "Retry roda antes do Catch. States.ALL captura qualquer erro.",
  },
  {
    id: "sfn-02", d: 1, s: "Step Functions", t: "conceito",
    e: "Um fluxo de processamento de eventos IoT tem alto volume, dura poucos segundos e não precisa de exatamente uma execução. Qual tipo de workflow é mais barato?",
    a: [
      ["Express Workflow.", true, "Alto volume, curta duração (até 5 min), cobrado por execução e duração."],
      ["Standard Workflow.", false, "Até 1 ano, exatamente uma vez, cobrado por transição: caro para volume alto."],
      ["Activity worker.", false, "Padrão de integração, não tipo de workflow."],
      ["Map state.", false, "Estado para iterar, não tipo de workflow."],
    ],
    x: "Standard: auditável, longo, exactly-once. Express: barato, curto, at-least-once (assíncrono).",
  },
  {
    id: "kin-01", d: 1, s: "Kinesis", t: "conceito",
    e: "Eventos de cliques precisam ser processados em ordem por usuário, retidos para reprocessamento e consumidos por várias aplicações. Qual serviço?",
    a: [
      ["Kinesis Data Streams, com partition key = userId.", true, "Ordem por shard, retenção configurável, vários consumidores e replay."],
      ["SQS Standard.", false, "Sem ordem e a mensagem some após o consumo."],
      ["SNS.", false, "Sem retenção para replay."],
      ["Amazon Data Firehose direto para S3.", false, "Entrega, mas não oferece leitura de vários consumidores com replay."],
    ],
    x: "Firehose = entrega gerenciada (S3, OpenSearch, Redshift), near real time, sem gestão de shards.",
  },
  {
    id: "ia-01", d: 1, s: "Bedrock", t: "codigo",
    e: "Um desenvolvedor quer chamar modelos de fornecedores diferentes no Amazon Bedrock com o MESMO formato de requisição. Qual API usar no boto3?",
    c: `client = boto3.client("bedrock-runtime")
resp = client.???(
    modelId=MODEL_ID,
    messages=[{"role": "user", "content": [{"text": "Resuma o log"}]}],
    inferenceConfig={"maxTokens": 300, "temperature": 0.2},
)`,
    a: [
      ["converse", true, "A Converse API unifica o formato de mensagens entre modelos."],
      ["invoke_model", false, "Funciona, mas o body segue o formato nativo de cada fornecedor."],
      ["generate_text", false, "Não existe."],
      ["bedrock.create_model", false, "Cliente e operação errados para inferência."],
    ],
    x: "Para streaming: converse_stream. Para resposta mais determinística: temperature baixa.",
  },
  {
    id: "ia-02", d: 1, s: "Bedrock", t: "conceito",
    e: "Um chatbot de suporte deve responder com base em manuais internos armazenados no S3, citando as fontes, sem treinar um modelo. Qual recurso do Bedrock?",
    a: [
      ["Knowledge Bases (RAG) apontando para os documentos no S3.", true, "Busca trechos relevantes e os injeta no prompt."],
      ["Fine-tuning do modelo com os manuais.", false, "Caro, demorado e não cita fontes de forma natural."],
      ["Guardrails.", false, "Filtra conteúdo, não fornece conhecimento."],
      ["Aumentar maxTokens.", false, "Só muda o tamanho da resposta."],
    ],
    x: "RAG = recuperar + gerar. Atualizar os documentos e sincronizar a base é mais barato que retreinar.",
  },
  {
    id: "ia-03", d: 1, s: "Bedrock", t: "conceito",
    e: "Um assistente precisa executar ações (consultar pedido, abrir chamado) chamando APIs da empresa, decidindo os passos a partir do pedido do usuário. O que usar?",
    a: [
      ["Bedrock Agents (ou AgentCore) com action groups ligados a funções Lambda/APIs.", true, "O agente planeja e chama ferramentas."],
      ["Uma única chamada InvokeModel com o prompt.", false, "O modelo não chama APIs sozinho."],
      ["Step Functions sem modelo.", false, "Orquestra, mas não interpreta linguagem natural."],
      ["CloudFront Functions.", false, "Não tem relação."],
    ],
    x: "Proteja as ações: permissões mínimas na Lambda, confirmação do usuário para ações destrutivas e Guardrails.",
  },
];
