// Referência de comandos por serviço (texto original), para estudo e consulta.
// A prova não cobra sintaxe decorada; cobra saber QUAL API/operação resolve o cenário.
// Campos por item: cli (comando), api (operação da API/SDK), o (o que faz), p (dica de prova, opcional)

export const COMANDOS = [
  /* ───────────── Computação ───────────── */
  {
    s: "Lambda",
    itens: [
      { cli: "aws lambda create-function --function-name fn --runtime python3.12 --handler app.handler --role <arn-role> --zip-file fileb://fn.zip", api: "CreateFunction", o: "Cria a função a partir de um .zip, com runtime, handler e role de execução.", p: "fileb:// envia binário; file:// envia texto. O handler é arquivo.função." },
      { cli: "aws lambda update-function-code --function-name fn --zip-file fileb://fn.zip", api: "UpdateFunctionCode", o: "Substitui o código do $LATEST.", p: "Código e configuração são atualizados por comandos diferentes." },
      { cli: "aws lambda update-function-configuration --function-name fn --memory-size 512 --timeout 30 --environment \"Variables={STAGE=prod}\"", api: "UpdateFunctionConfiguration", o: "Muda memória, timeout, variáveis, layers, runtime, VPC e DLQ.", p: "--environment substitui TODAS as variáveis, não só a informada." },
      { cli: "aws lambda wait function-updated --function-name fn", api: "(waiter) GetFunction", o: "Espera o LastUpdateStatus sair de InProgress.", p: "Evita ResourceConflictException ao encadear duas atualizações." },
      { cli: "aws lambda invoke --function-name fn --invocation-type Event --cli-binary-format raw-in-base64-out --payload '{\"id\":1}' out.json", api: "Invoke", o: "Invoca a função. RequestResponse = síncrono (padrão), Event = assíncrono, DryRun = só valida permissão.", p: "Event devolve 202 e aciona retentativas, DLQ e destinos." },
      { cli: "aws lambda publish-version --function-name fn", api: "PublishVersion", o: "Cria uma versão imutável a partir do $LATEST.", p: "Versão congela código e configuração; tem ARN com o número no final." },
      { cli: "aws lambda create-alias --function-name fn --name PROD --function-version 1", api: "CreateAlias", o: "Cria um ponteiro estável para uma versão.", p: "Aponte gatilhos e permissões para o alias, não para a versão." },
      { cli: "aws lambda update-alias --function-name fn --name PROD --function-version 1 --routing-config AdditionalVersionWeights={2=0.1}", api: "UpdateAlias", o: "Canary manual: 90% na versão 1 e 10% na versão 2.", p: "Para promover: --function-version 2 e --routing-config AdditionalVersionWeights={}." },
      { cli: "aws lambda publish-layer-version --layer-name libs --zip-file fileb://layer.zip --compatible-runtimes python3.12", api: "PublishLayerVersion", o: "Publica uma nova versão de layer.", p: "Layers são imutáveis; até 5 por função. Em Python o conteúdo fica em python/." },
      { cli: "aws lambda put-function-concurrency --function-name fn --reserved-concurrent-executions 50", api: "PutFunctionConcurrency", o: "Reserved concurrency: reserva e limita a função a 50.", p: "Valor 0 = função desligada (throttle total)." },
      { cli: "aws lambda put-provisioned-concurrency-config --function-name fn --qualifier PROD --provisioned-concurrent-executions 10", api: "PutProvisionedConcurrencyConfig", o: "Mantém 10 ambientes pré-inicializados.", p: "Só em versão ou alias, nunca no $LATEST." },
      { cli: "aws lambda put-function-event-invoke-config --function-name fn --maximum-retry-attempts 1 --destination-config 'OnFailure={Destination=<arn>}'", api: "PutFunctionEventInvokeConfig", o: "Retentativas, idade máxima e destinos da invocação assíncrona.", p: "A role de execução precisa de permissão no destino." },
      { cli: "aws lambda create-event-source-mapping --function-name fn --event-source-arn <arn-fila> --batch-size 10", api: "CreateEventSourceMapping", o: "Faz o Lambda ler de SQS, Kinesis, DynamoDB Streams, MSK ou MQ.", p: "Em streams: --starting-position, --bisect-batch-on-function-error, --maximum-retry-attempts." },
      { cli: "aws lambda add-permission --function-name fn --statement-id s3 --action lambda:InvokeFunction --principal s3.amazonaws.com --source-arn <arn-bucket>", api: "AddPermission", o: "Resource-based policy: autoriza um serviço a invocar a função.", p: "S3, SNS, EventBridge e API Gateway usam isto; SQS e Kinesis usam a role de execução." },
    ],
  },
  {
    s: "EC2",
    itens: [
      { cli: "aws ec2 run-instances --image-id <ami> --instance-type t3.micro --iam-instance-profile Name=perfil --user-data file://init.sh", api: "RunInstances", o: "Cria instâncias com AMI, tipo, instance profile e user data.", p: "Credencial em EC2 = instance profile (role), nunca chave no código." },
      { cli: "aws ec2 describe-instances --filters Name=tag:env,Values=prod --query \"Reservations[].Instances[].InstanceId\"", api: "DescribeInstances", o: "Lista instâncias com filtro e projeção JMESPath.", p: "--filters filtra no servidor; --query filtra na saída." },
      { cli: "aws ec2 modify-instance-metadata-options --instance-id <id> --http-tokens required", api: "ModifyInstanceMetadataOptions", o: "Obriga o uso de IMDSv2 (token de sessão).", p: "IMDSv2: PUT para obter o token, depois GET com o header." },
      { cli: "curl http://169.254.169.254/latest/meta-data/iam/security-credentials/<role>", api: "IMDS (dentro da instância)", o: "Mostra as credenciais temporárias da role da instância.", p: "O SDK faz isso sozinho; o IP 169.254.169.254 é cobrado na prova." },
      { cli: "aws ec2 stop-instances --instance-ids <id>", api: "StopInstances", o: "Para a instância (EBS preservado).", p: "Dados em instance store se perdem ao parar." },
    ],
  },
  {
    s: "ECS",
    itens: [
      { cli: "aws ecs register-task-definition --cli-input-json file://taskdef.json", api: "RegisterTaskDefinition", o: "Registra uma nova revisão da task definition.", p: "taskRoleArn = permissões do app; executionRoleArn = puxar imagem e enviar logs." },
      { cli: "aws ecs create-service --cluster c --service-name web --task-definition web:3 --desired-count 2 --launch-type FARGATE", api: "CreateService", o: "Mantém N tasks rodando, opcionalmente atrás de um load balancer.", p: "Service = longa duração; run-task = execução avulsa." },
      { cli: "aws ecs update-service --cluster c --service web --task-definition web:4 --force-new-deployment", api: "UpdateService", o: "Faz deploy de uma nova revisão (rolling por padrão).", p: "Blue/green no ECS usa CodeDeploy." },
      { cli: "aws ecs run-task --cluster c --task-definition job:1 --launch-type FARGATE", api: "RunTask", o: "Executa uma task avulsa (ex.: job agendado).", p: "" },
      { cli: "aws ecs execute-command --cluster c --task <id> --container app --interactive --command \"/bin/sh\"", api: "ExecuteCommand", o: "Abre um shell dentro do container (ECS Exec).", p: "Depende do SSM e de permissões ssmmessages na task role." },
    ],
  },
  {
    s: "ECR",
    itens: [
      { cli: "aws ecr create-repository --repository-name app --image-scanning-configuration scanOnPush=true", api: "CreateRepository", o: "Cria um repositório de imagens com scan ao enviar.", p: "" },
      { cli: "aws ecr get-login-password | docker login --username AWS --password-stdin <conta>.dkr.ecr.us-east-1.amazonaws.com", api: "GetAuthorizationToken", o: "Autentica o Docker no registry (token vale 12 h).", p: "Usuário é sempre AWS. get-login (sem -password) é da CLI v1." },
      { cli: "docker tag app:1 <conta>.dkr.ecr.us-east-1.amazonaws.com/app:1 && docker push <conta>.dkr.ecr.us-east-1.amazonaws.com/app:1", api: "(Docker) PutImage", o: "Marca a imagem com o endereço do ECR e envia.", p: "" },
      { cli: "aws ecr put-lifecycle-policy --repository-name app --lifecycle-policy-text file://regras.json", api: "PutLifecyclePolicy", o: "Apaga imagens antigas ou sem tag automaticamente.", p: "Resposta típica para “reduzir custo de armazenamento de imagens”." },
    ],
  },
  {
    s: "Elastic Beanstalk",
    itens: [
      { cli: "eb init -p python-3.12 meu-app", api: "(EB CLI) CreateApplication", o: "Configura o projeto local para o Beanstalk.", p: "" },
      { cli: "eb create prod-env", api: "CreateEnvironment", o: "Cria o ambiente (EC2, ASG, ELB) e faz o primeiro deploy.", p: "" },
      { cli: "eb deploy", api: "CreateApplicationVersion + UpdateEnvironment", o: "Empacota e publica uma nova versão no ambiente.", p: "Política (all at once, rolling, immutable, traffic splitting) fica no ambiente." },
      { cli: "aws elasticbeanstalk swap-environment-cnames --source-environment-name azul --destination-environment-name verde", api: "SwapEnvironmentCNAMEs", o: "Blue/green: troca as URLs dos dois ambientes.", p: "Blue/green no Beanstalk = dois ambientes + swap de CNAME." },
      { cli: "eb logs / eb health", api: "RequestEnvironmentInfo", o: "Baixa os logs e mostra a saúde das instâncias.", p: "Configuração extra vai em .ebextensions/*.config." },
    ],
  },

  /* ───────────── APIs e integração ───────────── */
  {
    s: "API Gateway",
    itens: [
      { cli: "aws apigateway create-deployment --rest-api-id <id> --stage-name prod", api: "CreateDeployment", o: "Publica as alterações da API REST em um stage.", p: "Sem deployment, mudanças na API não chegam aos clientes." },
      { cli: "aws apigateway update-stage --rest-api-id <id> --stage-name prod --patch-operations op=replace,path=/variables/alias,value=PROD", api: "UpdateStage", o: "Altera stage variables, cache, throttling e logs do stage.", p: "Stage variable + alias Lambda = um stage por ambiente." },
      { cli: "aws apigateway create-usage-plan --name basico --throttle burstLimit=20,rateLimit=10 --quota limit=1000,period=DAY", api: "CreateUsagePlan", o: "Limita chamadas por API key (throttling e cota).", p: "API key não é autenticação; serve para planos de uso." },
      { cli: "aws apigateway flush-stage-cache --rest-api-id <id> --stage-name prod", api: "FlushStageCache", o: "Limpa o cache do stage.", p: "Cliente pode invalidar com Cache-Control: max-age=0 se tiver permissão." },
      { cli: "aws apigateway test-invoke-method --rest-api-id <id> --resource-id <r> --http-method GET", api: "TestInvokeMethod", o: "Testa um método sem deploy, com log detalhado.", p: "" },
      { cli: "aws apigatewayv2 create-api --name http-api --protocol-type HTTP --target <arn-lambda>", api: "CreateApi (v2)", o: "Cria uma HTTP API (mais barata e simples) ou WebSocket.", p: "REST = v1 (apigateway); HTTP e WebSocket = v2 (apigatewayv2)." },
    ],
  },
  {
    s: "SQS",
    itens: [
      { cli: "aws sqs create-queue --queue-name pedidos --attributes VisibilityTimeout=60,ReceiveMessageWaitTimeSeconds=20", api: "CreateQueue", o: "Cria a fila com visibility timeout e long polling.", p: "WaitTimeSeconds > 0 = long polling: menos chamadas vazias e menos custo." },
      { cli: "aws sqs send-message --queue-url <url> --message-body \"oi\" --delay-seconds 30", api: "SendMessage", o: "Envia uma mensagem (até 256 KB), com atraso opcional.", p: "Maior que 256 KB: Extended Client Library com S3." },
      { cli: "aws sqs send-message --queue-url <url.fifo> --message-body \"oi\" --message-group-id cliente-7 --message-deduplication-id pedido-42", api: "SendMessage (FIFO)", o: "Na FIFO, o group ID define a ordem e o dedup ID evita duplicatas.", p: "Ordem é garantida só dentro do mesmo MessageGroupId." },
      { cli: "aws sqs receive-message --queue-url <url> --max-number-of-messages 10 --wait-time-seconds 20", api: "ReceiveMessage", o: "Lê até 10 mensagens, com long polling.", p: "A mensagem fica invisível pelo visibility timeout; não é apagada." },
      { cli: "aws sqs delete-message --queue-url <url> --receipt-handle <handle>", api: "DeleteMessage", o: "Apaga a mensagem depois de processada.", p: "Usa o ReceiptHandle do recebimento, não o MessageId." },
      { cli: "aws sqs change-message-visibility --queue-url <url> --receipt-handle <handle> --visibility-timeout 300", api: "ChangeMessageVisibility", o: "Estende o prazo de uma mensagem em processamento.", p: "Evita que outra instância pegue a mesma mensagem." },
      { cli: "aws sqs set-queue-attributes --queue-url <url> --attributes file://redrive.json", api: "SetQueueAttributes", o: "Configura RedrivePolicy (DLQ + maxReceiveCount), policy e retenção.", p: "Retenção: padrão 4 dias, máximo 14." },
      { cli: "aws sqs start-message-move-task --source-arn <arn-dlq>", api: "StartMessageMoveTask", o: "Redrive: devolve mensagens da DLQ para a fila original.", p: "" },
    ],
  },
  {
    s: "SNS",
    itens: [
      { cli: "aws sns create-topic --name alertas", api: "CreateTopic", o: "Cria um tópico (standard ou .fifo).", p: "" },
      { cli: "aws sns subscribe --topic-arn <arn> --protocol sqs --notification-endpoint <arn-fila>", api: "Subscribe", o: "Inscreve SQS, Lambda, HTTP(S), e-mail, SMS etc.", p: "Fan-out = SNS + várias filas SQS. A fila precisa de policy permitindo o tópico." },
      { cli: "aws sns publish --topic-arn <arn> --message \"oi\" --message-attributes file://attrs.json", api: "Publish", o: "Publica para todos os assinantes.", p: "" },
      { cli: "aws sns set-subscription-attributes --subscription-arn <arn> --attribute-name FilterPolicy --attribute-value file://filtro.json", api: "SetSubscriptionAttributes", o: "Filter policy: o assinante só recebe o que casa com o filtro.", p: "Filtra por message attributes (ou body, com FilterPolicyScope)." },
      { cli: "aws sns set-subscription-attributes --subscription-arn <arn> --attribute-name RawMessageDelivery --attribute-value true", api: "SetSubscriptionAttributes", o: "Entrega só o corpo da mensagem, sem o envelope JSON do SNS.", p: "" },
    ],
  },
  {
    s: "EventBridge",
    itens: [
      { cli: "aws events put-rule --name pedidos-criados --event-pattern file://padrao.json", api: "PutRule", o: "Cria uma regra que casa eventos por padrão.", p: "Padrão casa por campos do evento (source, detail-type, detail)." },
      { cli: "aws events put-rule --name diario --schedule-expression \"cron(0 12 * * ? *)\"", api: "PutRule", o: "Regra agendada (cron ou rate).", p: "Para novos agendamentos existe também o EventBridge Scheduler." },
      { cli: "aws events put-targets --rule pedidos-criados --targets Id=1,Arn=<arn-lambda>", api: "PutTargets", o: "Liga a regra a até 5 alvos.", p: "Pode transformar a entrada com InputTransformer." },
      { cli: "aws events put-events --entries file://eventos.json", api: "PutEvents", o: "Publica eventos customizados em um event bus.", p: "" },
      { cli: "aws events create-archive --archive-name arq --event-source-arn <arn-bus>", api: "CreateArchive / StartReplay", o: "Arquiva eventos e permite reprocessá-los (replay).", p: "" },
    ],
  },
  {
    s: "Step Functions",
    itens: [
      { cli: "aws stepfunctions create-state-machine --name fluxo --definition file://fluxo.asl.json --role-arn <arn> --type STANDARD", api: "CreateStateMachine", o: "Cria a máquina de estados em ASL (JSON).", p: "STANDARD: até 1 ano, exactly-once. EXPRESS: até 5 min, alto volume." },
      { cli: "aws stepfunctions start-execution --state-machine-arn <arn> --input '{\"pedido\":42}'", api: "StartExecution", o: "Inicia uma execução assíncrona.", p: "start-sync-execution existe só para EXPRESS." },
      { cli: "aws stepfunctions send-task-success --task-token <token> --output '{}'", api: "SendTaskSuccess", o: "Retoma um estado .waitForTaskToken (callback).", p: "Padrão para aprovação humana ou sistema externo." },
      { cli: "aws stepfunctions describe-execution --execution-arn <arn>", api: "DescribeExecution", o: "Mostra status, entrada e saída da execução.", p: "Erros tratados com Retry e Catch no próprio estado." },
    ],
  },
  {
    s: "Kinesis",
    itens: [
      { cli: "aws kinesis create-stream --stream-name cliques --shard-count 2", api: "CreateStream", o: "Cria o stream (ou modo on-demand).", p: "Por shard: 1 MB/s ou 1.000 registros/s de escrita; 2 MB/s de leitura." },
      { cli: "aws kinesis put-record --stream-name cliques --partition-key usuario-7 --cli-binary-format raw-in-base64-out --data '{\"c\":1}'", api: "PutRecord / PutRecords", o: "Escreve um registro; a partition key define o shard.", p: "Hot shard = partition key mal distribuída." },
      { cli: "aws kinesis get-shard-iterator --stream-name cliques --shard-id shardId-000000000000 --shard-iterator-type TRIM_HORIZON", api: "GetShardIterator + GetRecords", o: "Lê do início (TRIM_HORIZON), do fim (LATEST) ou de um ponto.", p: "ProvisionedThroughputExceeded: backoff ou mais shards." },
      { cli: "aws kinesis update-shard-count --stream-name cliques --target-shard-count 4 --scaling-type UNIFORM_SCALING", api: "UpdateShardCount", o: "Reshard: aumenta ou diminui a capacidade.", p: "Com Lambda, use parallelization factor para mais concorrência por shard." },
    ],
  },

  /* ───────────── Dados e armazenamento ───────────── */
  {
    s: "DynamoDB",
    itens: [
      { cli: "aws dynamodb create-table --table-name Pedidos --attribute-definitions AttributeName=pk,AttributeType=S AttributeName=sk,AttributeType=S --key-schema AttributeName=pk,KeyType=HASH AttributeName=sk,KeyType=RANGE --billing-mode PAY_PER_REQUEST", api: "CreateTable", o: "Cria a tabela com partition key (HASH) e sort key (RANGE).", p: "LSI só na criação; GSI a qualquer momento." },
      { cli: "aws dynamodb put-item --table-name Pedidos --item file://item.json --condition-expression \"attribute_not_exists(pk)\"", api: "PutItem", o: "Grava o item inteiro; com condição, não sobrescreve.", p: "Condition expression = escrita idempotente e controle otimista." },
      { cli: "aws dynamodb get-item --table-name Pedidos --key file://chave.json --consistent-read", api: "GetItem", o: "Lê um item pela chave primária completa.", p: "Leitura forte custa o dobro de RCU e não existe em GSI." },
      { cli: "aws dynamodb query --table-name Pedidos --key-condition-expression \"pk = :c AND begins_with(sk, :p)\" --expression-attribute-values file://vals.json", api: "Query", o: "Busca itens de uma partition key, com condição na sort key.", p: "Query usa a chave; Scan lê a tabela inteira. FilterExpression não reduz RCU." },
      { cli: "aws dynamodb scan --table-name Pedidos --total-segments 4 --segment 0", api: "Scan", o: "Lê a tabela inteira (parallel scan com segmentos).", p: "Evite em tabelas grandes; prefira Query ou GSI." },
      { cli: "aws dynamodb update-item --table-name Pedidos --key file://chave.json --update-expression \"SET #s = :s ADD visitas :um\" --expression-attribute-names file://nomes.json --expression-attribute-values file://vals.json", api: "UpdateItem", o: "Altera atributos sem reescrever o item; ADD é contador atômico.", p: "ExpressionAttributeNames resolve palavras reservadas (ex.: status)." },
      { cli: "aws dynamodb batch-write-item --request-items file://lote.json", api: "BatchWriteItem / BatchGetItem", o: "Até 25 escritas (ou 100 leituras) por chamada.", p: "Reenvie os UnprocessedItems com backoff." },
      { cli: "aws dynamodb transact-write-items --transact-items file://tx.json", api: "TransactWriteItems", o: "Até 100 ações tudo-ou-nada.", p: "Custa o dobro de capacidade." },
      { cli: "aws dynamodb update-time-to-live --table-name Sessoes --time-to-live-specification Enabled=true,AttributeName=expira", api: "UpdateTimeToLive", o: "Apaga itens expirados (epoch em segundos) sem custo de WCU.", p: "A exclusão não é imediata." },
      { cli: "aws dynamodb update-table --table-name Pedidos --stream-specification StreamEnabled=true,StreamViewType=NEW_AND_OLD_IMAGES", api: "UpdateTable", o: "Liga o DynamoDB Streams (retenção de 24 h).", p: "Tipos: KEYS_ONLY, NEW_IMAGE, OLD_IMAGE, NEW_AND_OLD_IMAGES." },
    ],
  },
  {
    s: "S3",
    itens: [
      { cli: "aws s3 cp arquivo.txt s3://bucket/pasta/ --sse aws:kms --sse-kms-key-id <id-chave>", api: "PutObject", o: "Envia um objeto, com criptografia SSE-KMS.", p: "Arquivos grandes: a CLI faz multipart sozinha (recomendado acima de 100 MB)." },
      { cli: "aws s3 sync ./site s3://bucket --delete", api: "ListObjectsV2 + PutObject", o: "Sincroniza uma pasta com o bucket.", p: "" },
      { cli: "aws s3 presign s3://bucket/relatorio.pdf --expires-in 3600", api: "(SDK) generate_presigned_url", o: "Gera uma URL temporária com as permissões de quem assinou.", p: "Upload por URL pré-assinada: use PutObject no SDK." },
      { cli: "aws s3api put-bucket-versioning --bucket b --versioning-configuration Status=Enabled", api: "PutBucketVersioning", o: "Ativa o versionamento.", p: "Exigido para replicação (CRR/SRR)." },
      { cli: "aws s3api put-bucket-lifecycle-configuration --bucket b --lifecycle-configuration file://ciclo.json", api: "PutBucketLifecycleConfiguration", o: "Transição de classes e expiração automática.", p: "" },
      { cli: "aws s3api put-bucket-notification-configuration --bucket b --notification-configuration file://notif.json", api: "PutBucketNotificationConfiguration", o: "Envia eventos (ObjectCreated etc.) para Lambda, SQS, SNS ou EventBridge.", p: "Lambda precisa de add-permission para o S3." },
      { cli: "aws s3api put-bucket-cors --bucket b --cors-configuration file://cors.json", api: "PutBucketCors", o: "Permite que um site de outra origem acesse o bucket pelo navegador.", p: "Erro de CORS no navegador = configurar CORS no bucket de destino." },
      { cli: "aws s3api put-public-access-block --bucket b --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true", api: "PutPublicAccessBlock", o: "Bloqueia qualquer acesso público.", p: "" },
      { cli: "aws s3api select-object-content ... (S3 Select)", api: "SelectObjectContent", o: "Lê só parte de um CSV/JSON com SQL.", p: "Recurso antigo; hoje a AWS indica Athena para consultas." },
    ],
  },
  {
    s: "ElastiCache",
    itens: [
      { cli: "aws elasticache create-replication-group --replication-group-id cache --engine redis --cache-node-type cache.t3.micro --num-cache-clusters 2 --automatic-failover-enabled", api: "CreateReplicationGroup", o: "Cria um Redis com réplica e failover automático.", p: "Redis/Valkey: persistência, réplicas, estruturas ricas. Memcached: simples, multithread, sem persistência." },
      { cli: "aws elasticache create-serverless-cache --serverless-cache-name cache --engine valkey", api: "CreateServerlessCache", o: "Cache sem gerenciar nós.", p: "" },
      { cli: "redis-cli -h <endpoint> SET sessao:7 \"...\" EX 300", api: "(Redis) SET com TTL", o: "Grava uma chave com expiração de 300 s.", p: "Lazy loading + TTL evita dados velhos; write-through mantém o cache atualizado." },
    ],
  },
  {
    s: "CloudFront",
    itens: [
      { cli: "aws cloudfront create-invalidation --distribution-id <id> --paths \"/index.html\" \"/img/*\"", api: "CreateInvalidation", o: "Remove arquivos do cache das edges.", p: "Alternativa melhor: versionar o nome do arquivo (app.v2.js)." },
      { cli: "aws cloudfront create-origin-access-control --origin-access-control-config file://oac.json", api: "CreateOriginAccessControl", o: "OAC: só o CloudFront lê o bucket S3.", p: "OAC substitui o antigo OAI." },
      { cli: "aws cloudfront sign --url https://cdn/arquivo --key-pair-id <id> --private-key file://priv.pem --date-less-than 2027-12-31", api: "(SDK) URL assinada", o: "Gera URL assinada para conteúdo privado.", p: "Um arquivo = signed URL; vários arquivos = signed cookies." },
      { cli: "aws cloudfront create-function --name cabecalhos --function-config Comment=x,Runtime=cloudfront-js-2.0 --function-code fileb://fn.js", api: "CreateFunction", o: "CloudFront Functions: código leve no viewer request/response.", p: "Lógica pesada ou acesso à rede: Lambda@Edge." },
    ],
  },

  /* ───────────── Segurança e identidade ───────────── */
  {
    s: "IAM",
    itens: [
      { cli: "aws iam create-role --role-name minha-role --assume-role-policy-document file://trust.json", api: "CreateRole", o: "Cria a role com a trust policy (quem pode assumir).", p: "Trust policy = quem assume. Permission policy = o que pode fazer." },
      { cli: "aws iam attach-role-policy --role-name minha-role --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole", api: "AttachRolePolicy", o: "Anexa uma managed policy.", p: "" },
      { cli: "aws iam put-role-policy --role-name minha-role --policy-name inline --policy-document file://perm.json", api: "PutRolePolicy", o: "Cria ou substitui uma inline policy.", p: "Inline morre junto com a role." },
      { cli: "aws iam simulate-principal-policy --policy-source-arn <arn-role> --action-names s3:GetObject --resource-arns <arn-obj>", api: "SimulatePrincipalPolicy", o: "Testa se uma ação seria permitida.", p: "Deny explícito sempre vence; sem Allow = negado." },
      { cli: "aws iam create-instance-profile --instance-profile-name perfil && aws iam add-role-to-instance-profile --instance-profile-name perfil --role-name minha-role", api: "CreateInstanceProfile", o: "Embrulha a role para ser usada por EC2.", p: "O console cria o instance profile sozinho; a CLI não." },
      { cli: "aws sts get-caller-identity", api: "GetCallerIdentity", o: "Mostra quem você é (conta, ARN).", p: "Primeiro comando para depurar credenciais." },
    ],
  },
  {
    s: "STS",
    itens: [
      { cli: "aws sts assume-role --role-arn <arn> --role-session-name sessao --duration-seconds 3600", api: "AssumeRole", o: "Devolve credenciais temporárias (AccessKeyId, SecretAccessKey, SessionToken).", p: "Cross-account = trust policy na conta de destino + permissão sts:AssumeRole na origem." },
      { cli: "aws sts assume-role --role-arn <arn> --role-session-name s --external-id abc123", api: "AssumeRole + ExternalId", o: "Terceiros assumem a role com um ID combinado.", p: "Evita o problema do confused deputy." },
      { cli: "aws sts get-session-token --serial-number <arn-mfa> --token-code 123456", api: "GetSessionToken", o: "Credenciais temporárias com MFA para o próprio usuário.", p: "Policy com aws:MultiFactorAuthPresent exige isso." },
      { cli: "aws sts assume-role-with-web-identity --role-arn <arn> --web-identity-token <jwt> --role-session-name s", api: "AssumeRoleWithWebIdentity", o: "Troca um token OIDC por credenciais AWS.", p: "Base do OIDC do GitHub Actions e do EKS (IRSA)." },
      { cli: "aws sts decode-authorization-message --encoded-message <msg>", api: "DecodeAuthorizationMessage", o: "Decodifica a mensagem de erro de acesso negado do EC2.", p: "" },
    ],
  },
  {
    s: "Cognito",
    itens: [
      { cli: "aws cognito-idp sign-up --client-id <id> --username ana --password <senha>", api: "SignUp", o: "Cadastra um usuário no user pool.", p: "User pool = autenticação (login, JWT). Identity pool = credenciais AWS." },
      { cli: "aws cognito-idp initiate-auth --client-id <id> --auth-flow USER_PASSWORD_AUTH --auth-parameters USERNAME=ana,PASSWORD=<senha>", api: "InitiateAuth", o: "Faz login e devolve ID token, access token e refresh token.", p: "API Gateway valida o token com um Cognito authorizer." },
      { cli: "aws cognito-idp admin-create-user --user-pool-id <id> --username ana", api: "AdminCreateUser", o: "O administrador cria o usuário (convite por e-mail).", p: "" },
      { cli: "aws cognito-identity get-id --identity-pool-id <id> --logins cognito-idp.us-east-1.amazonaws.com/<pool>=<id-token>", api: "GetId + GetCredentialsForIdentity", o: "Troca o login por credenciais AWS temporárias.", p: "Permite o app acessar S3/DynamoDB direto, com role por usuário." },
    ],
  },
  {
    s: "KMS",
    itens: [
      { cli: "aws kms create-key --description \"app\" && aws kms create-alias --alias-name alias/app --target-key-id <id>", api: "CreateKey / CreateAlias", o: "Cria uma chave gerenciada pelo cliente e um apelido.", p: "" },
      { cli: "aws kms encrypt --key-id alias/app --plaintext fileb://segredo.txt", api: "Encrypt", o: "Criptografa até 4 KB direto no KMS.", p: "Mais de 4 KB: envelope encryption." },
      { cli: "aws kms generate-data-key --key-id alias/app --key-spec AES_256", api: "GenerateDataKey", o: "Devolve a data key em texto e criptografada (envelope encryption).", p: "Use a chave em texto para criptografar localmente e guarde só a versão criptografada." },
      { cli: "aws kms decrypt --ciphertext-blob fileb://dados.enc", api: "Decrypt", o: "Descriptografa (a chave vem embutida no ciphertext).", p: "ThrottlingException no KMS: cache de data keys (Encryption SDK)." },
      { cli: "aws kms enable-key-rotation --key-id <id>", api: "EnableKeyRotation", o: "Rotação automática da chave (padrão: a cada 365 dias).", p: "Dados antigos continuam legíveis; o ARN não muda." },
    ],
  },
  {
    s: "Secrets Manager",
    itens: [
      { cli: "aws secretsmanager create-secret --name prod/db --secret-string file://cred.json", api: "CreateSecret", o: "Guarda um segredo (criptografado com KMS).", p: "" },
      { cli: "aws secretsmanager get-secret-value --secret-id prod/db", api: "GetSecretValue", o: "Lê o segredo em tempo de execução.", p: "Faça cache no código (ou use a extensão de Lambda) para reduzir chamadas." },
      { cli: "aws secretsmanager rotate-secret --secret-id prod/db --rotation-lambda-arn <arn> --rotation-rules AutomaticallyAfterDays=30", api: "RotateSecret", o: "Rotação automática via função Lambda.", p: "Rotação nativa é o diferencial em relação ao Parameter Store." },
      { cli: "aws secretsmanager put-secret-value --secret-id prod/db --secret-string file://nova.json", api: "PutSecretValue", o: "Grava uma nova versão (AWSCURRENT / AWSPREVIOUS).", p: "" },
    ],
  },
  {
    s: "SSM Parameter Store",
    itens: [
      { cli: "aws ssm put-parameter --name /app/prod/db-url --value \"...\" --type SecureString --key-id alias/app", api: "PutParameter", o: "Cria um parâmetro (String, StringList ou SecureString).", p: "Standard: grátis, até 4 KB. Advanced: 8 KB e políticas de expiração." },
      { cli: "aws ssm get-parameter --name /app/prod/db-url --with-decryption", api: "GetParameter", o: "Lê um parâmetro; --with-decryption abre o SecureString.", p: "Precisa de kms:Decrypt na chave." },
      { cli: "aws ssm get-parameters-by-path --path /app/prod --recursive --with-decryption", api: "GetParametersByPath", o: "Lê todos os parâmetros de uma hierarquia.", p: "Hierarquia + IAM por path = permissões por ambiente." },
      { cli: "{{resolve:ssm:/app/prod/db-url}}", api: "(CloudFormation) dynamic reference", o: "Referência dinâmica num template.", p: "SecureString: resolve:ssm-secure. Secrets Manager: resolve:secretsmanager." },
    ],
  },

  /* ───────────── Deploy e IaC ───────────── */
  {
    s: "CodeBuild",
    itens: [
      { cli: "aws codebuild start-build --project-name app --environment-variables-override name=STAGE,value=prod", api: "StartBuild", o: "Dispara um build, opcionalmente sobrescrevendo variáveis.", p: "As fases e comandos ficam no buildspec.yml, na raiz do repositório." },
      { cli: "aws codebuild batch-get-builds --ids <id>", api: "BatchGetBuilds", o: "Mostra status e fases de um build.", p: "Logs vão para CloudWatch Logs e/ou S3." },
      { cli: "buildspec.yml → env: parameter-store / secrets-manager", api: "(buildspec)", o: "Injeta parâmetros e segredos como variáveis no build.", p: "Nunca coloque segredo em texto no buildspec." },
    ],
  },
  {
    s: "CodeDeploy",
    itens: [
      { cli: "aws deploy create-deployment --application-name app --deployment-group-name prod --s3-location bucket=b,key=app.zip,bundleType=zip", api: "CreateDeployment", o: "Inicia um deploy para EC2/on-premises, Lambda ou ECS.", p: "Configuração do deploy (canary, linear, all-at-once) fica no deployment group." },
      { cli: "aws deploy stop-deployment --deployment-id <id> --auto-rollback-enabled", api: "StopDeployment", o: "Interrompe e faz rollback.", p: "Rollback automático por alarme do CloudWatch." },
      { cli: "aws deploy get-deployment --deployment-id <id>", api: "GetDeployment", o: "Status e eventos do deploy.", p: "appspec.yml define os hooks (BeforeInstall, AfterAllowTestTraffic...)." },
    ],
  },
  {
    s: "CodePipeline",
    itens: [
      { cli: "aws codepipeline start-pipeline-execution --name pipe", api: "StartPipelineExecution", o: "Executa o pipeline manualmente.", p: "" },
      { cli: "aws codepipeline get-pipeline-state --name pipe", api: "GetPipelineState", o: "Mostra o estado de cada stage e ação.", p: "" },
      { cli: "aws codepipeline put-approval-result --pipeline-name pipe --stage-name Prod --action-name Aprovar --result summary=ok,status=Approved --token <token>", api: "PutApprovalResult", o: "Aprova ou rejeita uma ação de aprovação manual.", p: "Aprovação manual costuma notificar via SNS." },
      { cli: "aws codepipeline retry-stage-execution --pipeline-name pipe --stage-name Build --pipeline-execution-id <id> --retry-mode FAILED_ACTIONS", api: "RetryStageExecution", o: "Reexecuta só as ações que falharam.", p: "" },
    ],
  },
  {
    s: "CloudFormation",
    itens: [
      { cli: "aws cloudformation deploy --template-file template.yaml --stack-name app --capabilities CAPABILITY_NAMED_IAM --parameter-overrides Env=prod", api: "CreateChangeSet + ExecuteChangeSet", o: "Cria ou atualiza a stack em um comando.", p: "Recursos IAM com nome próprio exigem CAPABILITY_NAMED_IAM; macros/SAM exigem CAPABILITY_AUTO_EXPAND." },
      { cli: "aws cloudformation create-change-set --stack-name app --change-set-name v2 --template-body file://template.yaml", api: "CreateChangeSet", o: "Mostra o que vai mudar antes de aplicar.", p: "Veja se há Replacement: True antes de executar." },
      { cli: "aws cloudformation package --template-file t.yaml --s3-bucket b --output-template-file pronto.yaml", api: "(CLI) package", o: "Envia código local ao S3 e troca os caminhos pelo endereço no S3.", p: "" },
      { cli: "aws cloudformation describe-stack-events --stack-name app", api: "DescribeStackEvents", o: "Mostra o histórico; a causa de um rollback aparece aqui.", p: "Procure o primeiro CREATE_FAILED." },
      { cli: "aws cloudformation detect-stack-drift --stack-name app", api: "DetectStackDrift", o: "Detecta alterações manuais fora do template.", p: "" },
      { cli: "aws cloudformation list-exports", api: "ListExports", o: "Lista os Outputs exportados para Fn::ImportValue.", p: "Export em uso não pode ser apagado." },
    ],
  },
  {
    s: "SAM",
    itens: [
      { cli: "sam init", api: "(SAM CLI)", o: "Cria um projeto a partir de um modelo.", p: "" },
      { cli: "sam build", api: "(SAM CLI)", o: "Instala dependências e prepara os artefatos em .aws-sam/.", p: "" },
      { cli: "sam local invoke Fn --event evento.json", api: "(SAM CLI)", o: "Executa a função localmente em Docker.", p: "sam local start-api sobe a API localmente." },
      { cli: "sam deploy --guided", api: "CloudFormation ChangeSet", o: "Empacota, envia e cria a stack; salva as respostas em samconfig.toml.", p: "Template SAM tem Transform: AWS::Serverless-2016-10-31." },
      { cli: "sam sync --watch", api: "(SAM CLI)", o: "Sincroniza mudanças de código rapidamente no ambiente de dev.", p: "Só para desenvolvimento, não para produção." },
      { cli: "sam logs -n Fn --tail", api: "FilterLogEvents", o: "Acompanha os logs da função.", p: "" },
    ],
  },
  {
    s: "CDK",
    itens: [
      { cli: "cdk bootstrap aws://<conta>/us-east-1", api: "(CDK) CDKToolkit stack", o: "Cria bucket e roles que o CDK usa para publicar.", p: "Primeiro deploy em conta/região nova exige bootstrap." },
      { cli: "cdk synth", api: "(CDK)", o: "Gera o template CloudFormation a partir do código.", p: "" },
      { cli: "cdk diff", api: "(CDK)", o: "Compara o código com a stack publicada.", p: "" },
      { cli: "cdk deploy", api: "CloudFormation", o: "Sintetiza e publica a stack.", p: "" },
      { cli: "cdk destroy", api: "DeleteStack", o: "Remove a stack.", p: "Recursos com RemovalPolicy RETAIN ficam na conta." },
    ],
  },
  {
    s: "Amplify",
    itens: [
      { cli: "npx ampx sandbox", api: "(Amplify Gen 2)", o: "Sobe um backend de desenvolvimento por desenvolvedor.", p: "" },
      { cli: "npx ampx generate outputs", api: "(Amplify Gen 2)", o: "Gera a configuração que o front-end usa.", p: "" },
      { cli: "git push (branch conectada)", api: "Amplify Hosting CI/CD", o: "Cada push na branch conectada faz build e deploy.", p: "Amplify = hosting + CI/CD para front-end e full-stack." },
    ],
  },

  /* ───────────── Observabilidade ───────────── */
  {
    s: "CloudWatch",
    itens: [
      { cli: "aws cloudwatch put-metric-data --namespace App --metric-name Pedidos --value 1 --dimensions Loja=7 --storage-resolution 1", api: "PutMetricData", o: "Publica uma métrica customizada (alta resolução = 1 s).", p: "Alternativa sem chamada de API: log no formato EMF." },
      { cli: "aws cloudwatch put-metric-alarm --alarm-name erros --metric-name Errors --namespace AWS/Lambda --statistic Sum --period 60 --threshold 5 --comparison-operator GreaterThanThreshold --evaluation-periods 1 --alarm-actions <arn-sns>", api: "PutMetricAlarm", o: "Cria um alarme que notifica via SNS.", p: "" },
      { cli: "aws logs tail /aws/lambda/fn --follow", api: "FilterLogEvents", o: "Acompanha os logs em tempo real.", p: "" },
      { cli: "aws logs start-query --log-group-name /aws/lambda/fn --start-time <ini> --end-time <fim> --query-string \"fields @message | filter @message like /ERROR/\"", api: "StartQuery (Logs Insights)", o: "Consulta os logs com a linguagem do Logs Insights.", p: "" },
      { cli: "aws logs put-metric-filter --log-group-name /aws/lambda/fn --filter-name erros --filter-pattern ERROR --metric-transformations metricName=Erros,metricNamespace=App,metricValue=1", api: "PutMetricFilter", o: "Transforma padrões de log em métrica.", p: "Não é retroativo: só conta logs novos." },
      { cli: "aws logs put-retention-policy --log-group-name /aws/lambda/fn --retention-in-days 14", api: "PutRetentionPolicy", o: "Define a retenção (padrão: nunca expira).", p: "" },
    ],
  },
  {
    s: "X-Ray",
    itens: [
      { cli: "aws lambda update-function-configuration --function-name fn --tracing-config Mode=Active", api: "UpdateFunctionConfiguration", o: "Liga o tracing ativo na função.", p: "A role precisa de xray:PutTraceSegments e PutTelemetryRecords." },
      { cli: "aws xray get-trace-summaries --start-time <ini> --end-time <fim> --filter-expression \"responsetime > 2\"", api: "GetTraceSummaries", o: "Busca traces com filtro.", p: "Annotations são indexadas (filtráveis); metadata não." },
      { cli: "aws xray get-service-graph --start-time <ini> --end-time <fim>", api: "GetServiceGraph", o: "Mapa de serviços com latência e erros.", p: "" },
      { cli: "aws xray create-sampling-rule --sampling-rule file://regra.json", api: "CreateSamplingRule", o: "Controla quantas requisições são rastreadas.", p: "Padrão: 1 por segundo + 5% do restante." },
    ],
  },
  {
    s: "SDK",
    itens: [
      { cli: "aws configure --profile dev", api: "(CLI) credenciais", o: "Cria um perfil em ~/.aws/credentials e ~/.aws/config.", p: "Ordem de credenciais: código > variáveis de ambiente > arquivos de perfil > role do container/instância." },
      { cli: "$env:AWS_PROFILE = \"dev\"  (PowerShell) / export AWS_PROFILE=dev", api: "(variável de ambiente)", o: "Escolhe o perfil da sessão.", p: "--profile na linha de comando vence a variável." },
      { cli: "aws s3api list-objects-v2 --bucket b --max-items 100 --starting-token <token>", api: "Paginação", o: "Lê os resultados em páginas.", p: "No SDK: paginators. NextToken/ContinuationToken." },
      { cli: "boto3.client(\"s3\", config=Config(retries={\"max_attempts\": 10, \"mode\": \"adaptive\"}))", api: "(SDK) retries", o: "Ajusta as retentativas automáticas do SDK.", p: "Erros 5xx e throttling: retentativa com exponential backoff e jitter." },
      { cli: "aws dynamodb wait table-exists --table-name Pedidos", api: "Waiters", o: "Espera um recurso chegar num estado.", p: "" },
    ],
  },

  /* ───────────── IA ───────────── */
  {
    s: "Bedrock",
    itens: [
      { cli: "aws bedrock list-foundation-models --by-provider anthropic", api: "ListFoundationModels", o: "Lista os modelos disponíveis na região.", p: "Plano de controle = bedrock; inferência = bedrock-runtime." },
      { cli: "aws bedrock-runtime converse --model-id <id-modelo> --messages file://msgs.json", api: "Converse", o: "Chama um modelo com a API unificada de conversa.", p: "ConverseStream / InvokeModelWithResponseStream = resposta em streaming." },
      { cli: "aws bedrock-runtime invoke-model --model-id <id-modelo> --body fileb://corpo.json saida.json", api: "InvokeModel", o: "Chama o modelo no formato nativo do fornecedor.", p: "" },
      { cli: "aws bedrock-agent-runtime retrieve-and-generate --input text=\"...\" --retrieve-and-generate-configuration file://kb.json", api: "RetrieveAndGenerate", o: "RAG com Knowledge Base: busca e responde.", p: "Guardrails filtram conteúdo e dados sensíveis na entrada e na saída." },
    ],
  },
  {
    s: "IA no desenvolvimento",
    itens: [
      { cli: "Amazon Q Developer / assistentes de código no IDE", api: "—", o: "Geram, explicam e revisam código e comandos.", p: "A prova cobra saber revisar o que a IA gera: permissões mínimas, segredos fora do código, testes." },
      { cli: "aws cloudformation validate-template --template-body file://gerado.yaml", api: "ValidateTemplate", o: "Valida a sintaxe de um template gerado.", p: "Validar não garante que o deploy funcione; use change set." },
      { cli: "aws accessanalyzer validate-policy --policy-document file://gerada.json --policy-type IDENTITY_POLICY", api: "ValidatePolicy", o: "Aponta erros e excessos em policies (ex.: geradas por IA).", p: "" },
    ],
  },
];
