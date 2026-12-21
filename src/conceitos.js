// Resumos teóricos por serviço (texto original, foco na prova DVA-C03).
// A chave `s` precisa bater com o campo `s` das questões.
// Campos: s, cat, resumo, quando[], numeros[], comparar[], codigo, pegadinhas[]

export const CATEGORIAS = [
  "Computação",
  "APIs e integração",
  "Dados e armazenamento",
  "Segurança e identidade",
  "Deploy e IaC",
  "Observabilidade",
  "IA",
];

export const CONCEITOS = [
  /* ───────────── Computação ───────────── */
  {
    s: "Lambda", cat: "Computação",
    resumo: "Executa código sob demanda, sem servidor para gerenciar. Cobra por requisição e por duração × memória. Cada execução roda num ambiente isolado que pode ser reaproveitado (warm) ou criado do zero (cold start).",
    quando: ["Processamento orientado a eventos (S3, SQS, DynamoDB Streams, EventBridge)", "Back-end de APIs com API Gateway", "Tarefas curtas e intermitentes"],
    numeros: [
      "Timeout: padrão 3 s, máximo 900 s (15 min)",
      "Memória: 128 MB a 10.240 MB; a CPU cresce junto com a memória",
      "/tmp: 512 MB a 10.240 MB",
      "Variáveis de ambiente: 4 KB no total",
      "Pacote: 50 MB zipado no upload direto, 250 MB descompactado (com layers); imagem de container até 10 GB",
      "Até 5 layers por função",
      "Payload síncrono: 6 MB",
      "Concorrência padrão: 1.000 por conta/região (cota ajustável)",
      "Concorrência ≈ requisições/s × duração média (s)",
    ],
    comparar: [
      "Reserved concurrency: reserva E limita a concorrência da função. Grátis.",
      "Provisioned concurrency: ambientes já inicializados, sem cold start. Pago mesmo parado; só em versão/alias.",
      "Invocação síncrona (RequestResponse): o chamador recebe o erro e trata.",
      "Assíncrona (Event): fila interna, 2 retentativas, depois DLQ ou destino On-failure.",
      "Event source mapping (SQS, Kinesis, DynamoDB Streams): o Lambda faz o polling; em streams, retenta até o registro expirar.",
      "Versão = snapshot imutável. Alias = ponteiro para versão, que pode dividir tráfego (weighted).",
    ],
    codigo: `import os, boto3

s3 = boto3.client("s3")              # fora do handler: reaproveitado no warm start
AMBIENTE = os.environ["APP_ENV"]

def handler(event, context):         # event = dados de entrada; context = runtime
    restante = context.get_remaining_time_in_millis()
    return {"statusCode": 200, "body": "ok"}`,
    pegadinhas: [
      "Conexões e clientes do SDK ficam FORA do handler.",
      "Mais memória pode deixar a função mais barata, porque ela termina mais rápido.",
      "Lambda em VPC sem NAT Gateway ou VPC endpoint não acessa a internet nem serviços AWS: a chamada fica esperando até o timeout.",
      "Logs precisam de logs:CreateLogGroup/CreateLogStream/PutLogEvents na execution role.",
      "Gravar no mesmo bucket que dispara a função causa loop recursivo.",
    ],
  },
  {
    s: "EC2", cat: "Computação",
    resumo: "Máquinas virtuais com controle total de SO. Na prova de Developer, o foco é como a aplicação obtém credenciais e metadados.",
    quando: ["Aplicações que precisam de SO completo ou processos longos", "Cargas que não cabem nos limites do Lambda"],
    numeros: ["Metadata service: 169.254.169.254", "IMDSv2: token via PUT /latest/api/token, enviado no header X-aws-ec2-metadata-token"],
    comparar: ["IMDSv1: GET simples, vulnerável a SSRF.", "IMDSv2: sessão com token; pode ser exigido na instância."],
    codigo: `TOKEN=$(curl -s -X PUT "http://169.254.169.254/latest/api/token" \\
  -H "X-aws-ec2-metadata-token-ttl-seconds: 21600")
curl -s -H "X-aws-ec2-metadata-token: $TOKEN" \\
  http://169.254.169.254/latest/meta-data/iam/security-credentials/`,
    pegadinhas: ["Credencial em EC2 = IAM role via instance profile, nunca access key na AMI.", "User data roda como root, uma vez, na primeira inicialização (por padrão)."],
  },
  {
    s: "ECS", cat: "Computação",
    resumo: "Orquestrador de containers da AWS. A task definition descreve os containers; o service mantém N tasks rodando e integra com load balancer. Roda em EC2 (você gerencia as instâncias) ou Fargate (serverless).",
    quando: ["Aplicações em container de longa duração", "Microsserviços com deploy contínuo"],
    numeros: ["Fargate: paga por vCPU e memória da task", "Deploy rolling controlado por minimumHealthyPercent e maximumPercent"],
    comparar: [
      "Task execution role: o agente do ECS usa para baixar a imagem do ECR e enviar logs.",
      "Task role: o SEU código usa para acessar S3, DynamoDB etc.",
      "EC2 launch type: mais controle e possível economia. Fargate: sem servidores.",
      "ECS × EKS: EKS é Kubernetes gerenciado; escolha quando o time já usa Kubernetes.",
    ],
    codigo: `aws ecs update-service --cluster prod --service api \\
  --task-definition api:42 --force-new-deployment`,
    pegadinhas: ["CannotPullContainerError → execution role ou rede até o ECR.", "Deployment circuit breaker faz rollback automático de deploy que não estabiliza.", "Blue/green no ECS é feito pelo CodeDeploy."],
  },
  {
    s: "ECR", cat: "Computação",
    resumo: "Registro privado de imagens Docker integrado ao IAM.",
    quando: ["Guardar imagens para ECS, EKS, Lambda (container image) e CodeBuild"],
    numeros: ["Token de login do Docker vale 12 horas"],
    comparar: ["Lifecycle policy: apaga imagens antigas ou sem tag automaticamente.", "Image scanning: busca vulnerabilidades no push ou contínuo."],
    codigo: `aws ecr get-login-password --region us-east-1 | \\
  docker login --username AWS --password-stdin CONTA.dkr.ecr.us-east-1.amazonaws.com
docker tag app:1.0 CONTA.dkr.ecr.us-east-1.amazonaws.com/app:1.0
docker push CONTA.dkr.ecr.us-east-1.amazonaws.com/app:1.0`,
    pegadinhas: ["aws ecr get-login (sem -password) é da CLI v1 e não existe na v2."],
  },
  {
    s: "Elastic Beanstalk", cat: "Computação",
    resumo: "PaaS: você envia o código e o Beanstalk cria EC2, Auto Scaling, load balancer e monitoramento. Você ainda tem acesso aos recursos criados.",
    quando: ["Aplicações web tradicionais com mínimo de operação", "Times que querem deploy simples sem montar infraestrutura"],
    numeros: ["Configuração no pacote: pasta .ebextensions/*.config", "Tarefas periódicas em worker environment: cron.yaml"],
    comparar: [
      "All at once: mais rápido, com indisponibilidade.",
      "Rolling: lotes; capacidade reduzida durante o deploy.",
      "Rolling with additional batch: cria um lote extra; mantém a capacidade.",
      "Immutable: novas instâncias num ASG temporário; rollback mais rápido e seguro.",
      "Traffic splitting: canary, uma parte do tráfego vai para as novas instâncias.",
      "Blue/green: outro ambiente + swap de URL (CNAME). Não é uma política interna do ambiente.",
    ],
    codigo: `# .ebextensions/01-pacotes.config
packages:
  yum:
    git: []
option_settings:
  aws:elasticbeanstalk:application:environment:
    APP_ENV: producao`,
    pegadinhas: ["Banco RDS criado DENTRO do ambiente é apagado junto com ele; em produção, crie o RDS separado.", "'Sem indisponibilidade e rollback rápido' → Immutable ou blue/green."],
  },

  /* ───────────── APIs e integração ───────────── */
  {
    s: "API Gateway", cat: "APIs e integração",
    resumo: "Porta de entrada gerenciada para APIs: autenticação, throttling, cache, transformação e stages. Tipos: REST API, HTTP API e WebSocket API.",
    quando: ["Expor Lambdas ou serviços HTTP como API pública ou privada", "Aplicar limites por cliente com usage plans"],
    numeros: ["Timeout de integração: 29 s por padrão", "Cache por stage: TTL padrão 300 s, máximo 3600 s", "Throttling padrão por conta: 10.000 req/s com burst de 5.000"],
    comparar: [
      "REST API: cache, usage plans/API keys, WAF, mapping templates (VTL), validação de requisição.",
      "HTTP API: mais barata e rápida, menos recursos; JWT authorizer nativo.",
      "Integração proxy: repassa a requisição inteira; a Lambda monta statusCode/headers/body.",
      "Integração não-proxy: mapping templates transformam entrada e saída.",
      "Authorizers: IAM (SigV4), Cognito User Pool, Lambda authorizer (token ou request).",
    ],
    codigo: `import json

def handler(event, context):          # formato exigido pela integração proxy
    return {
        "statusCode": 200,
        "headers": {"Access-Control-Allow-Origin": "https://app.exemplo.com"},
        "body": json.dumps({"ok": True}),
    }`,
    pegadinhas: [
      "502 = resposta malformada da Lambda. 504 = timeout de integração. 429 = throttling.",
      "Em proxy, CORS também exige o header na resposta da Lambda.",
      "Mudança na API só vale depois de um novo deploy no stage.",
      "Stage variables parametrizam a integração por ambiente (ex.: alias da Lambda).",
    ],
  },
  {
    s: "SQS", cat: "APIs e integração",
    resumo: "Fila de mensagens totalmente gerenciada para desacoplar produtores e consumidores. O consumidor faz polling e apaga a mensagem depois de processar.",
    quando: ["Absorver picos e desacoplar serviços", "Processamento assíncrono com retentativa"],
    numeros: [
      "Visibility timeout: padrão 30 s, máximo 12 h",
      "Retenção: padrão 4 dias, de 1 min a 14 dias",
      "Long polling: WaitTimeSeconds de 1 a 20 s",
      "Delay queue: até 15 min",
      "Lote: até 10 mensagens por chamada",
      "FIFO: deduplicação em janela de 5 min",
    ],
    comparar: [
      "Standard: throughput praticamente ilimitado, entrega pelo menos uma vez, sem ordem garantida.",
      "FIFO: ordem por MessageGroupId, sem duplicidade; nome termina em .fifo.",
      "DLQ: recebe mensagens após maxReceiveCount recebimentos; a DLQ de FIFO também é FIFO.",
    ],
    codigo: `def handler(event, context):        # Lambda com ReportBatchItemFailures ativo
    falhas = []
    for r in event["Records"]:
        try:
            processar(r["body"])
        except Exception:
            falhas.append({"itemIdentifier": r["messageId"]})
    return {"batchItemFailures": falhas}`,
    pegadinhas: [
      "Mensagem processada duas vezes → visibility timeout menor que o processamento.",
      "Muitas respostas vazias → ative long polling.",
      "Com Lambda, use visibility timeout ≥ 6× o timeout da função.",
      "Mensagens grandes: guarde o conteúdo no S3 e envie só a referência (Extended Client).",
    ],
  },
  {
    s: "SNS", cat: "APIs e integração",
    resumo: "Pub/sub: um tópico entrega cada mensagem para todos os assinantes (SQS, Lambda, HTTP, e-mail, SMS). Push, sem retenção para reprocessamento.",
    quando: ["Fan-out: um evento para vários sistemas", "Notificações"],
    numeros: ["Tópicos FIFO só entregam para filas SQS FIFO"],
    comparar: [
      "SNS + SQS (fan-out): cada sistema tem sua fila e processa no seu ritmo.",
      "Filter policy: o assinante recebe só as mensagens que casam com o filtro (por atributo ou corpo).",
    ],
    codigo: `{
  "tipo": ["pedido"],
  "valor": [{"numeric": [">", 1000]}]
}`,
    pegadinhas: ["A fila assinante precisa de access policy permitindo sqs:SendMessage pelo tópico.", "Uma única fila com vários consumidores NÃO é fan-out: cada mensagem vai para um só."],
  },
  {
    s: "EventBridge", cat: "APIs e integração",
    resumo: "Barramento de eventos serverless. Regras com event pattern roteiam eventos de serviços AWS, apps próprios ou SaaS para vários destinos. Também agenda tarefas.",
    quando: ["Reagir a eventos de serviços AWS", "Integração entre aplicações com filtros ricos", "Agendamentos (cron/rate)"],
    numeros: ["Até 5 destinos por regra", "Agendamento: rate(5 minutes) ou cron(0 12 * * ? *)"],
    comparar: [
      "EventBridge × SNS: EventBridge filtra por qualquer campo do JSON, tem schema registry, archive e replay; SNS tem throughput maior e entrega para SMS/e-mail.",
      "Antigo nome: CloudWatch Events.",
    ],
    codigo: `{
  "source": ["aws.s3"],
  "detail-type": ["Object Created"],
  "detail": { "bucket": { "name": ["notas"] } }
}`,
    pegadinhas: ["Os valores no event pattern são listas.", "Para receber eventos do S3 no EventBridge, ative essa opção no bucket."],
  },
  {
    s: "Step Functions", cat: "APIs e integração",
    resumo: "Orquestra passos (Lambda, serviços AWS, esperas, decisões) numa máquina de estados escrita em ASL (JSON). Trata retentativa e erro de forma declarativa.",
    quando: ["Fluxos com várias etapas, decisões e tratamento de erro", "Processos longos ou com aprovação humana"],
    numeros: ["Standard: até 1 ano, exatamente uma vez, cobrado por transição", "Express: até 5 min, alto volume, cobrado por execução e duração"],
    comparar: [
      "Retry: tenta de novo (IntervalSeconds, MaxAttempts, BackoffRate). Roda antes do Catch.",
      "Catch: desvia para outro estado depois de esgotar as retentativas.",
      "Estados: Task, Choice, Parallel, Map, Wait, Pass, Succeed, Fail.",
    ],
    codigo: `"Retry": [{
  "ErrorEquals": ["Lambda.TooManyRequestsException"],
  "IntervalSeconds": 2, "MaxAttempts": 3, "BackoffRate": 2
}],
"Catch": [{ "ErrorEquals": ["States.ALL"], "Next": "Notificar" }]`,
    pegadinhas: ["Encadear Lambdas chamando umas às outras é antipadrão: use Step Functions.", "Callback com task token permite esperar aprovação humana."],
  },
  {
    s: "Kinesis", cat: "APIs e integração",
    resumo: "Kinesis Data Streams: streaming em tempo real com ordem por shard, retenção e vários consumidores com replay. Amazon Data Firehose: entrega gerenciada para S3, Redshift, OpenSearch etc.",
    quando: ["Cliques, logs e telemetria em tempo real", "Vários consumidores lendo o mesmo fluxo"],
    numeros: ["Shard: 1 MB/s ou 1.000 registros/s de escrita; 2 MB/s de leitura", "Retenção: padrão 24 h, até 365 dias"],
    comparar: [
      "Data Streams × SQS: Kinesis mantém os dados para replay e vários consumidores; na SQS a mensagem some depois de apagada.",
      "Data Streams × Firehose: Firehose é near real time, sem shards para gerenciar, só entrega.",
      "Partition key define o shard: mesma chave = mesma ordem.",
    ],
    codigo: `kinesis.put_record(StreamName="cliques",
                   Data=json.dumps(evento),
                   PartitionKey=evento["userId"])`,
    pegadinhas: ["ProvisionedThroughputExceeded → partition key mal distribuída ou poucos shards.", "Enhanced fan-out dá 2 MB/s dedicados por consumidor."],
  },

  /* ───────────── Dados e armazenamento ───────────── */
  {
    s: "DynamoDB", cat: "Dados e armazenamento",
    resumo: "Banco NoSQL chave-valor serverless com latência de milissegundos. A modelagem começa pelos padrões de acesso: partition key (PK) distribui os dados e sort key (SK) ordena dentro da partição.",
    quando: ["Alta escala com acesso por chave", "Sessões, carrinhos, catálogos, eventos"],
    numeros: [
      "Item: até 400 KB",
      "1 RCU = 1 leitura forte/s de até 4 KB (ou 2 eventuais). Transacional = 2 RCU",
      "1 WCU = 1 escrita/s de até 1 KB. Transacional = 2 WCU",
      "Arredonde SEMPRE o tamanho para cima (4 KB na leitura, 1 KB na escrita)",
      "Até 5 LSI e 20 GSI (padrão) por tabela",
      "Streams: retenção de 24 h",
    ],
    comparar: [
      "Query: usa a PK (igualdade) e condição opcional na SK. Scan: lê a tabela toda.",
      "LSI: mesma PK, outra SK; só na criação da tabela; permite leitura forte.",
      "GSI: PK e SK livres; a qualquer momento; leitura eventual; capacidade própria.",
      "Provisioned (com auto scaling) × On-demand (paga por requisição, sem planejar capacidade).",
      "DAX: cache em memória compatível com a API, microssegundos.",
      "Streams view types: KEYS_ONLY, NEW_IMAGE, OLD_IMAGE, NEW_AND_OLD_IMAGES.",
    ],
    codigo: `from boto3.dynamodb.conditions import Key

tabela.query(KeyConditionExpression=
             Key("clienteId").eq("c42") & Key("data").begins_with("2026"))

tabela.update_item(                    # optimistic locking
    Key={"id": "42"},
    UpdateExpression="SET saldo = :s, versao = :nova",
    ConditionExpression="versao = :atual",
    ExpressionAttributeValues={":s": 90, ":nova": 8, ":atual": 7})`,
    pegadinhas: [
      "FilterExpression é aplicado DEPOIS da leitura: não economiza RCU.",
      "Hot partition → PK com mais cardinalidade ou write sharding.",
      "TTL apaga itens expirados sem consumir WCU (não é instantâneo).",
      "Free tier sempre gratuito (25 GB + 25 RCU/WCU) vale só para o modo provisionado.",
    ],
  },
  {
    s: "S3", cat: "Dados e armazenamento",
    resumo: "Armazenamento de objetos em buckets, com durabilidade de 11 noves. Acesso controlado por IAM, bucket policy e Block Public Access.",
    quando: ["Arquivos, backups, sites estáticos, data lake", "Gatilho de processamento por eventos"],
    numeros: ["Objeto: até 5 TB", "PUT único: até 5 GB; multipart recomendado acima de 100 MB", "Presigned URL via IAM user: até 7 dias; via role: limitada à sessão"],
    comparar: [
      "SSE-S3: chaves da AWS, padrão. SSE-KMS: chave no KMS, auditável, conta nas cotas do KMS. SSE-C: o cliente envia a chave. Client-side: cifra antes de enviar.",
      "Event notifications: SQS, SNS, Lambda ou EventBridge.",
      "Presigned URL (S3) × signed URL/cookie (CloudFront).",
      "Transfer Acceleration: uploads de longe pela rede de edge da AWS.",
    ],
    codigo: `url = s3.generate_presigned_url("put_object",
    Params={"Bucket": "uploads", "Key": "u/123/foto.jpg"},
    ExpiresIn=300)

# na Lambda acionada pelo S3:
from urllib.parse import unquote_plus
chave = unquote_plus(event["Records"][0]["s3"]["object"]["key"])`,
    pegadinhas: [
      "A chave no evento vem URL-encoded: use unquote_plus.",
      "CORS do bucket resolve erro de navegador, não de permissão.",
      "Exigir HTTPS: Deny quando aws:SecureTransport = false.",
      "Lifecycle rule para abortar multipart incompleto.",
    ],
  },
  {
    s: "ElastiCache", cat: "Dados e armazenamento",
    resumo: "Cache em memória gerenciado (Redis/Valkey ou Memcached) para reduzir carga e latência de bancos.",
    quando: ["Leituras repetidas e caras", "Sessões de usuário", "Rankings e contadores"],
    numeros: ["Latência abaixo de 1 ms", "Use TTL com jitter para evitar expiração em massa"],
    comparar: [
      "Lazy loading (cache-aside): popula no miss; pode servir dado velho.",
      "Write-through: grava no cache a cada escrita; sempre atualizado, mas pode encher de dado não lido.",
      "Redis/Valkey: réplicas, Multi-AZ, persistência, sorted sets, pub/sub.",
      "Memcached: simples, multithread, sem replicação.",
    ],
    codigo: `def get_produto(pid):
    v = cache.get(f"p:{pid}")
    if v: return json.loads(v)                   # hit
    p = banco.buscar(pid)                         # miss
    cache.setex(f"p:{pid}", 300 + random.randint(0, 60), json.dumps(p))
    return p`,
    pegadinhas: ["Ranking/leaderboard → Redis sorted sets.", "Cache para DynamoDB com mínimo de mudança de código → DAX, não ElastiCache."],
  },
  {
    s: "CloudFront", cat: "Dados e armazenamento",
    resumo: "CDN global: armazena conteúdo em edge locations perto dos usuários. Origens: S3, ALB, API Gateway, HTTP qualquer.",
    quando: ["Reduzir latência global", "Proteger o bucket de origem", "Conteúdo privado com URLs assinadas"],
    numeros: ["TTL padrão de cache: 24 h", "Invalidação: /* ou caminhos específicos"],
    comparar: [
      "Signed URL: um arquivo. Signed cookies: vários arquivos sem mudar URLs.",
      "OAC (Origin Access Control): só o CloudFront lê o bucket; substitui o antigo OAI.",
      "CloudFront Functions (leve, só viewer) × Lambda@Edge (mais poderoso, mais caro).",
    ],
    codigo: `aws cloudfront create-invalidation --distribution-id EDFDVBD6EXAMPLE --paths "/index.html"`,
    pegadinhas: ["Nome de arquivo versionado (app.3f9a.js) evita invalidações.", "Transfer Acceleration é para upload ao S3, não CDN."],
  },

  /* ───────────── Segurança e identidade ───────────── */
  {
    s: "IAM", cat: "Segurança e identidade",
    resumo: "Controla quem (principal) pode fazer o quê (action) em qual recurso (resource), sob quais condições. Roles fornecem credenciais temporárias para serviços e pessoas.",
    quando: ["Toda chamada à AWS é autorizada pelo IAM"],
    numeros: ["Ordem de avaliação: Deny explícito → Allow → Deny implícito (padrão)"],
    comparar: [
      "Identity policy (no usuário/role) × resource policy (no bucket, fila, chave KMS).",
      "Trust policy: quem pode assumir a role. Permission policy: o que a role pode fazer.",
      "Permissions boundary: limite máximo; a permissão efetiva é a interseção.",
      "SCP (Organizations): limita contas inteiras; não concede nada.",
      "Cadeia de credenciais do SDK: código → variáveis de ambiente → arquivo de profile → role do container/instância.",
    ],
    codigo: `{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:Query"],
    "Resource": "arn:aws:dynamodb:us-east-1:111122223333:table/Pedidos"
  }]
}`,
    pegadinhas: [
      "Um Deny explícito em qualquer policy vence todos os Allow.",
      "Credencial em código ou variável de ambiente nunca é a resposta certa: use roles.",
      "Diagnóstico: aws sts get-caller-identity mostra QUEM está chamando.",
      "Policy Simulator testa policies sem executar a ação.",
    ],
  },
  {
    s: "STS", cat: "Segurança e identidade",
    resumo: "Emite credenciais temporárias (AccessKeyId, SecretAccessKey, SessionToken) para assumir roles, inclusive entre contas e via federação.",
    quando: ["Acesso entre contas", "Federação (SAML, OIDC)", "MFA para chamadas de API"],
    numeros: ["Sessão de AssumeRole: 15 min a 12 h (padrão 1 h)"],
    comparar: [
      "AssumeRole: assume uma role (mesma conta ou outra).",
      "AssumeRoleWithWebIdentity: com token OIDC (prefira Cognito para apps).",
      "GetSessionToken: credenciais temporárias do próprio usuário, com MFA.",
      "DecodeAuthorizationMessage: revela o motivo de um erro de autorização codificado.",
    ],
    codigo: `cred = sts.assume_role(
    RoleArn="arn:aws:iam::444455556666:role/LeitorRelatorios",
    RoleSessionName="relatorios")["Credentials"]

s3 = boto3.client("s3",
    aws_access_key_id=cred["AccessKeyId"],
    aws_secret_access_key=cred["SecretAccessKey"],
    aws_session_token=cred["SessionToken"])`,
    pegadinhas: ["Cross-account precisa dos dois lados: trust policy na conta B e sts:AssumeRole permitido na conta A."],
  },
  {
    s: "Cognito", cat: "Segurança e identidade",
    resumo: "User Pools fazem cadastro e login e emitem JWT. Identity Pools trocam um token (do User Pool, Google etc.) por credenciais AWS temporárias.",
    quando: ["Login em apps web/mobile", "App que acessa S3/DynamoDB direto com permissão por usuário"],
    numeros: ["Tokens: ID, access e refresh"],
    comparar: [
      "User Pool = QUEM é o usuário (autenticação).",
      "Identity Pool = O QUE ele pode acessar na AWS (credenciais IAM).",
      "ID token: claims de identidade para o cliente. Access token: scopes para autorizar APIs.",
      "Cognito authorizer no API Gateway: valida o JWT sem código.",
    ],
    codigo: `# chamada à API com o token do User Pool
curl -H "Authorization: Bearer $ACCESS_TOKEN" https://api.exemplo.com/pedidos`,
    pegadinhas: ["'Acessar recursos AWS diretamente do app' → Identity Pool.", "Identity Pool com acesso guest permite usuários não autenticados: cuidado."],
  },
  {
    s: "KMS", cat: "Segurança e identidade",
    resumo: "Gerencia chaves de criptografia. As chaves nunca saem do serviço; o uso é auditado no CloudTrail e controlado por key policy + IAM.",
    quando: ["Criptografia em repouso de S3, DynamoDB, EBS, Secrets", "Criptografar dados próprios com envelope encryption"],
    numeros: ["Encrypt/Decrypt direto: até 4 KB", "Customer managed key: custo mensal por chave", "Rotação automática anual opcional"],
    comparar: [
      "AWS owned × AWS managed (aws/s3) × customer managed (você controla policy e rotação).",
      "Envelope: GenerateDataKey → cifra local com a chave em texto puro → descarta → guarda a chave cifrada junto.",
      "Simétrica (padrão) × assimétrica (assinatura, criptografia fora da AWS).",
    ],
    codigo: `dk = kms.generate_data_key(KeyId="alias/app", KeySpec="AES_256")
# dk["Plaintext"]      -> usa para cifrar localmente e descarta
# dk["CiphertextBlob"] -> guarda junto com os dados
original = kms.decrypt(CiphertextBlob=chave_cifrada)["Plaintext"]`,
    pegadinhas: [
      "Ler objeto SSE-KMS exige kms:Decrypt; gravar exige kms:GenerateDataKey.",
      "ThrottlingException do KMS em alto volume → S3 Bucket Keys ou cache de data keys.",
      "A key policy precisa permitir o uso; só o IAM não basta se ela não delegar.",
    ],
  },
  {
    s: "Secrets Manager", cat: "Segurança e identidade",
    resumo: "Guarda segredos (senhas, tokens) cifrados com KMS e faz rotação automática, nativa para RDS, Redshift e DocumentDB.",
    quando: ["Senha de banco com rotação", "Segredos compartilhados entre contas"],
    numeros: ["Cobrança por segredo/mês + chamadas de API"],
    comparar: [
      "Secrets Manager: rotação, replicação entre regiões, pago.",
      "Parameter Store: configs e segredos simples; camada padrão sem custo; sem rotação nativa.",
    ],
    codigo: `sm = boto3.client("secretsmanager")    # fora do handler
_cache = {}

def senha_db():
    if "db" not in _cache:
        _cache["db"] = json.loads(
            sm.get_secret_value(SecretId="prod/db")["SecretString"])
    return _cache["db"]`,
    pegadinhas: ["Busque o segredo uma vez por ambiente (cache) e não em toda invocação.", "No CloudFormation: {{resolve:secretsmanager:prod/db:SecretString:senha}}."],
  },
  {
    s: "SSM Parameter Store", cat: "Segurança e identidade",
    resumo: "Armazena configurações hierárquicas (/app/prod/...) como String, StringList ou SecureString (cifrado com KMS).",
    quando: ["Configurações por ambiente", "Segredos simples sem rotação"],
    numeros: ["Standard: até 4 KB por parâmetro, sem custo", "Advanced: até 8 KB, com políticas (ex.: expiração), pago"],
    comparar: ["get-parameters-by-path lê uma hierarquia inteira.", "SecureString precisa de --with-decryption e kms:Decrypt."],
    codigo: `aws ssm put-parameter --name /app/prod/db-senha --type SecureString --value '***'
aws ssm get-parameter --name /app/prod/db-senha --with-decryption
aws ssm get-parameters-by-path --path /app/prod --recursive --with-decryption`,
    pegadinhas: ["CloudFormation: {{resolve:ssm:/caminho}} e {{resolve:ssm-secure:/caminho}}."],
  },

  /* ───────────── Deploy e IaC ───────────── */
  {
    s: "CodeBuild", cat: "Deploy e IaC",
    resumo: "Serviço de build gerenciado: roda os comandos do buildspec.yml num container temporário e gera artefatos.",
    quando: ["Compilar, testar e empacotar dentro de um pipeline"],
    numeros: ["Fases: install → pre_build → build → post_build", "post_build roda mesmo se o build falhar"],
    comparar: [
      "env.variables: valores simples. env.parameter-store / env.secrets-manager: segredos.",
      "Cache (S3 ou local) acelera builds que baixam as mesmas dependências.",
      "reports: publica resultados de testes (JUnit etc.).",
    ],
    codigo: `version: 0.2
env:
  secrets-manager:
    TOKEN: prod/token:valor
phases:
  install:
    runtime-versions: { python: 3.12 }
    commands: [pip install -r requirements.txt]
  build:
    commands: [pytest]
artifacts:
  files: ['**/*']
cache:
  paths: ['/root/.cache/pip/**/*']`,
    pegadinhas: ["Logs do build vão para CloudWatch Logs e/ou S3.", "A service role do CodeBuild precisa das permissões que o build usa."],
  },
  {
    s: "CodeDeploy", cat: "Deploy e IaC",
    resumo: "Automatiza deploy em EC2/on-premises, Lambda e ECS, com estratégias graduais e rollback por alarme.",
    quando: ["Deploy controlado com canary, linear ou blue/green"],
    numeros: [
      "EC2 in-place: ApplicationStop → BeforeInstall → AfterInstall → ApplicationStart → ValidateService",
      "Lambda/ECS: BeforeAllowTraffic → AfterAllowTraffic",
    ],
    comparar: [
      "Canary: dois passos (ex.: 10% por 5 min e depois 100%).",
      "Linear: incrementos iguais (ex.: +10% a cada minuto).",
      "AllAtOnce: tudo de uma vez.",
      "In-place (EC2) × blue/green (novas instâncias ou novo task set).",
    ],
    codigo: `version: 0.0
Resources:
  - minhaFn:
      Type: AWS::Lambda::Function
      Properties:
        Name: minhaFn
        Alias: prod
        CurrentVersion: 5
        TargetVersion: 6
Hooks:
  - BeforeAllowTraffic: validarFn`,
    pegadinhas: ["EC2 exige o CodeDeploy agent rodando e instance profile com acesso ao bundle no S3.", "Rollback automático: associe alarmes do CloudWatch ao deployment group."],
  },
  {
    s: "CodePipeline", cat: "Deploy e IaC",
    resumo: "Orquestra o fluxo de entrega: source → build → test → deploy, com stages e actions.",
    quando: ["CI/CD de ponta a ponta"],
    numeros: ["Artefatos trafegam por um bucket S3 do pipeline"],
    comparar: ["Manual approval: pausa até alguém aprovar (com SNS opcional).", "Source pode ser GitHub/Bitbucket (via CodeConnections), S3 ou ECR."],
    codigo: `aws codepipeline start-pipeline-execution --name app-prod
aws codepipeline get-pipeline-state --name app-prod`,
    pegadinhas: ["Falha de uma action para o stage; veja o detalhe no console ou em get-pipeline-state."],
  },
  {
    s: "CloudFormation", cat: "Deploy e IaC",
    resumo: "Infraestrutura como código em YAML/JSON: o template descreve os recursos e a stack os cria, atualiza e remove de forma ordenada e com rollback.",
    quando: ["Ambientes reproduzíveis", "Base do SAM e do CDK"],
    numeros: ["Seções: Parameters, Mappings, Conditions, Resources (obrigatória), Outputs"],
    comparar: [
      "!Ref: ID ou valor do parâmetro. !GetAtt: atributo (ex.: Arn). !Sub: montar strings. !ImportValue: output exportado de outra stack.",
      "Change set: pré-visualiza o update. Drift detection: mostra mudanças manuais.",
      "DeletionPolicy: Delete (padrão), Retain, Snapshot.",
      "StackSets: várias contas e regiões. Nested stacks: reutilização de templates.",
      "Custom resource: Lambda executa lógica própria durante o deploy.",
    ],
    codigo: `Resources:
  Bucket:
    Type: AWS::S3::Bucket
    DeletionPolicy: Retain
    Properties:
      BucketName: !Sub '\${AWS::StackName}-dados'
Outputs:
  BucketArn:
    Value: !GetAtt Bucket.Arn
    Export: { Name: dados-bucket-arn }`,
    pegadinhas: [
      "Criar recursos IAM com nome → CAPABILITY_NAMED_IAM; macros/SAM → CAPABILITY_AUTO_EXPAND.",
      "Output exportado não pode ser apagado enquanto outra stack o importa.",
      "Segredos: dynamic references, nunca valor em Default.",
    ],
  },
  {
    s: "SAM", cat: "Deploy e IaC",
    resumo: "Extensão do CloudFormation para serverless: a linha Transform expande recursos curtos (Function, Api, SimpleTable) em CloudFormation completo. Inclui a CLI para testar local e implantar.",
    quando: ["Projetos Lambda + API Gateway + DynamoDB"],
    numeros: ["Transform: AWS::Serverless-2016-10-31"],
    comparar: [
      "sam build → sam local invoke / start-api → sam deploy --guided (cria samconfig.toml).",
      "AutoPublishAlias + DeploymentPreference: canary/linear via CodeDeploy automaticamente.",
      "SAM × CDK: SAM é YAML declarativo; CDK é código numa linguagem de programação.",
    ],
    codigo: `Transform: AWS::Serverless-2016-10-31
Resources:
  Api:
    Type: AWS::Serverless::Function
    Properties:
      Runtime: python3.12
      Handler: app.handler
      AutoPublishAlias: live
      DeploymentPreference:
        Type: Canary10Percent5Minutes
      Events:
        Get: { Type: HttpApi, Properties: { Path: /itens, Method: get } }`,
    pegadinhas: ["sam local precisa de Docker.", "Policy templates (ex.: DynamoDBCrudPolicy) geram permissões de menor privilégio."],
  },
  {
    s: "CDK", cat: "Deploy e IaC",
    resumo: "Define infraestrutura com código (TypeScript, Python, Java…) e sintetiza para CloudFormation.",
    quando: ["Times que preferem código, loops e abstrações reutilizáveis"],
    numeros: ["Fluxo: cdk init → cdk bootstrap (uma vez por conta/região) → cdk synth/diff → cdk deploy → cdk destroy"],
    comparar: [
      "L1 (CfnXxx): mapeamento 1:1 do CloudFormation.",
      "L2: recursos com padrões e métodos (bucket.grant_read(fn)).",
      "L3 (patterns): vários recursos combinados.",
    ],
    codigo: `bucket = s3.Bucket(self, "Dados")
fn = _lambda.Function(self, "Proc",
    runtime=_lambda.Runtime.PYTHON_3_12,
    handler="app.handler",
    code=_lambda.Code.from_asset("src"))
bucket.grant_read(fn)          # L2 gera a policy certa`,
    pegadinhas: ["Erro pedindo bucket de assets ou roles → falta cdk bootstrap."],
  },
  {
    s: "Amplify", cat: "Deploy e IaC",
    resumo: "Hospedagem e CI/CD para web apps (React, Next.js, Vue…) e ferramentas para backend (auth, dados, storage).",
    quando: ["Front-end com deploy por branch e previews de PR", "Full-stack com mínimo de infraestrutura"],
    numeros: ["Gen 2: backend definido em TypeScript, com sandbox por desenvolvedor"],
    comparar: ["Amplify Hosting × S3 + CloudFront: Amplify adiciona CI/CD, previews e domínio com menos configuração."],
    codigo: `# amplify.yml (build no Amplify Hosting)
frontend:
  phases:
    build:
      commands: [npm ci, npm run build]
  artifacts:
    baseDirectory: dist
    files: ['**/*']`,
    pegadinhas: ["'Front-end com deploy automático por branch, sem montar pipeline' → Amplify Hosting."],
  },

  /* ───────────── Observabilidade ───────────── */
  {
    s: "CloudWatch", cat: "Observabilidade",
    resumo: "Métricas, logs, alarmes e dashboards. Logs Insights consulta logs com uma linguagem própria.",
    quando: ["Monitorar e alertar", "Investigar erros pelos logs"],
    numeros: ["Métrica padrão: 1 min (ou 5 min no EC2 básico); alta resolução: 1 s", "Retenção de logs configurável (padrão: nunca expira)"],
    comparar: [
      "PutMetricData: API síncrona. EMF: JSON no log que vira métrica, sem chamada de API.",
      "Metric filter: padrão no log vira métrica (só a partir da criação).",
      "Subscription filter: envia logs em tempo real para Lambda, Kinesis ou Firehose.",
      "Alarme: estados OK, ALARM, INSUFFICIENT_DATA; ações SNS, Auto Scaling, EC2.",
    ],
    codigo: `filter @type = "REPORT"
| stats max(@maxMemoryUsed / 1000 / 1000) as memMB,
        avg(@duration) as mediaMs by bin(5m)

# EMF (print no log da Lambda)
{"_aws": {"Timestamp": 1735000000000, "CloudWatchMetrics": [{
  "Namespace": "Loja", "Dimensions": [["Servico"]],
  "Metrics": [{"Name": "Pedidos", "Unit": "Count"}]}]},
 "Servico": "checkout", "Pedidos": 1}`,
    pegadinhas: ["Memória e disco do EC2 não são métricas padrão: precisa do CloudWatch agent.", "Lambda sem logs → permissões de logs na execution role."],
  },
  {
    s: "X-Ray", cat: "Observabilidade",
    resumo: "Rastreamento distribuído: mostra o caminho de uma requisição entre serviços (service map), latências e erros por segmento.",
    quando: ["Achar gargalos e erros em microsserviços"],
    numeros: ["Daemon escuta em UDP 2000", "Sampling padrão: 1 req/s + 5% do restante"],
    comparar: [
      "Annotations: indexadas, usadas em filter expressions.",
      "Metadata: não indexado, só detalhe.",
      "Segment (serviço) × subsegment (chamada interna, ex.: DynamoDB).",
      "Lambda: ativar Active tracing. EC2: daemon. ECS: daemon como sidecar.",
    ],
    codigo: `from aws_xray_sdk.core import xray_recorder, patch_all
patch_all()                                   # instrumenta boto3, requests...

@xray_recorder.capture("calcular_frete")
def calcular_frete(pedido):
    xray_recorder.put_annotation("clienteId", pedido["cliente"])`,
    pegadinhas: ["Sem traces → daemon parado ou falta xray:PutTraceSegments/PutTelemetryRecords.", "ADOT (OpenTelemetry) é a alternativa recomendada para novos projetos."],
  },
  {
    s: "SDK", cat: "Observabilidade",
    resumo: "Os SDKs (boto3, JS v3…) assinam requisições, buscam credenciais na cadeia padrão e fazem retentativas automáticas em erros transitórios.",
    quando: ["Toda chamada programática à AWS"],
    numeros: ["Erros retentáveis: throttling (429/ThrottlingException) e 5xx", "Erros 4xx de validação/permissão não devem ser retentados"],
    comparar: [
      "Backoff exponencial com jitter: espera cresce a cada tentativa, com aleatoriedade.",
      "Modos de retry do boto3: legacy, standard, adaptive.",
    ],
    codigo: `from botocore.config import Config
cfg = Config(retries={"max_attempts": 10, "mode": "adaptive"},
             connect_timeout=2, read_timeout=5)
ddb = boto3.client("dynamodb", config=cfg)`,
    pegadinhas: ["Paginação: use paginators (get_paginator) em listagens grandes.", "Variáveis AWS_ACCESS_KEY_ID esquecidas no ambiente sobrepõem a role."],
  },

  /* ───────────── IA ───────────── */
  {
    s: "Bedrock", cat: "IA",
    resumo: "Acesso serverless a modelos fundacionais de vários fornecedores via API, com Knowledge Bases (RAG), Agents, Guardrails e avaliação de modelos.",
    quando: ["Adicionar geração de texto, resumo, chat ou extração a uma aplicação", "Assistentes que consultam documentos ou executam ações"],
    numeros: ["temperature baixa = respostas mais determinísticas", "maxTokens limita o tamanho (e custo) da resposta"],
    comparar: [
      "Converse API: mesmo formato para todos os modelos. InvokeModel: body no formato nativo de cada fornecedor.",
      "ConverseStream: resposta em streaming (melhor latência percebida).",
      "Knowledge Bases (RAG) × fine-tuning: RAG usa documentos sem treinar; fine-tuning muda o modelo.",
      "Agents / AgentCore: o modelo planeja e chama ferramentas (Lambda/APIs).",
      "Guardrails: filtros de conteúdo, tópicos negados, PII, prompt attack; na entrada e na saída.",
    ],
    codigo: `brt = boto3.client("bedrock-runtime")
resp = brt.converse(
    modelId=MODEL_ID,
    system=[{"text": "Responda em português, de forma curta."}],
    messages=[{"role": "user", "content": [{"text": "Resuma este log: ..."}]}],
    inferenceConfig={"maxTokens": 300, "temperature": 0.2},
    guardrailConfig={"guardrailIdentifier": GR_ID, "guardrailVersion": "1"})
print(resp["output"]["message"]["content"][0]["text"])`,
    pegadinhas: [
      "Permissão: bedrock:InvokeModel na ARN do modelo; tráfego privado com VPC endpoint.",
      "Prompts não são usados para treinar os modelos base.",
      "Auditoria de prompts e respostas: model invocation logging (desativado por padrão).",
      "ThrottlingException: backoff com jitter, fila, ou pedir aumento de cota.",
    ],
  },
  {
    s: "IA no desenvolvimento", cat: "IA",
    resumo: "Assistentes de código (como Kiro e Amazon Q Developer) ajudam a gerar, revisar, testar e depurar código. O desenvolvedor continua responsável pelo que vai para produção.",
    quando: ["Gerar testes e código repetitivo", "Explicar erros e logs", "Planejar features com specs"],
    numeros: ["Specs: requisitos → design → tarefas", "Steering: regras persistentes do projeto", "Hooks: ações automáticas em eventos (ex.: ao salvar)"],
    comparar: [
      "Prompt avulso × steering versionado: o steering garante consistência para todo o time.",
      "Código gerado passa pelo mesmo pipeline: testes, revisão e análise de segurança.",
    ],
    codigo: `# buildspec: publicar testes (inclusive os gerados por IA) como relatório
reports:
  testes-unitarios:
    files: ['relatorio.xml']
    file-format: JUNITXML`,
    pegadinhas: ["Nunca cole segredos ou dados de clientes em prompts.", "IA também erra: valide com testes antes de confiar."],
  },
];

export const conceitoPorServico = Object.fromEntries(CONCEITOS.map((c) => [c.s, c]));
