// Domínio 4 — Troubleshooting e otimização
export default [
  {
    id: "cw-01", d: 4, s: "CloudWatch", t: "codigo",
    e: "Qual consulta do CloudWatch Logs Insights lista as 20 invocações Lambda mais lentas?",
    a: [
      ["filter @type = \"REPORT\" | sort @duration desc | limit 20", true, "As linhas REPORT trazem @duration, @maxMemoryUsed e Init Duration."],
      ["SELECT * FROM logs ORDER BY duration LIMIT 20", false, "Logs Insights não usa SQL."],
      ["fields @message | filter @message like /ERROR/", false, "Busca erros, não ordena por duração."],
      ["stats count(*) by bin(5m)", false, "Contagem por intervalo."],
    ],
    x: "Para memória: stats max(@maxMemoryUsed) ajuda a dimensionar a função.",
  },
  {
    id: "cw-02", d: 4, s: "CloudWatch", t: "conceito",
    e: "Uma Lambda precisa publicar uma métrica de negócio (pedidos processados) com o mínimo de latência e sem chamar PutMetricData. O que usar?",
    a: [
      ["Embedded Metric Format (EMF): imprimir um JSON estruturado no log, que vira métrica automaticamente.", true, "Assíncrono e sem chamada de API no caminho da requisição."],
      ["PutMetricData a cada requisição.", false, "Adiciona latência e chamadas de API."],
      ["Metric filter em texto livre.", false, "Possível, mas a pergunta pede algo estruturado e direto."],
      ["X-Ray annotations.", false, "Servem para filtrar traces, não criar métricas."],
    ],
    x: "Metric filter também transforma padrões do log em métrica, mas só a partir da criação do filtro.",
  },
  {
    id: "cw-03", d: 4, s: "CloudWatch", t: "conceito",
    e: "Um time quer ser notificado quando a taxa de erros de uma função passar de 5% por 3 períodos seguidos de 1 minuto. O que criar?",
    a: [
      ["Um CloudWatch alarm (metric math Errors/Invocations) com 3 datapoints de 1 minuto e ação SNS.", true, "Alarme com avaliação de vários períodos."],
      ["Um dashboard.", false, "Só visualiza."],
      ["Logs Insights agendado.", false, "Não é o mecanismo de alarme."],
      ["X-Ray sampling rule.", false, "Controla amostragem."],
    ],
    x: "Para métricas de alta resolução (1 s), use storage resolution de 1 segundo no PutMetricData.",
  },
  {
    id: "cw-04", d: 4, s: "CloudWatch", t: "console",
    e: "Uma Lambda executa mas nenhum log aparece no CloudWatch. Onde verificar primeiro?",
    a: [
      ["Na execution role: permissões logs:CreateLogGroup, CreateLogStream e PutLogEvents (ex.: AWSLambdaBasicExecutionRole).", true, "Sem essas permissões, o Lambda não grava logs."],
      ["No timeout da função.", false, "Logs aparecem mesmo com timeout."],
      ["Na concorrência reservada.", false, "Não tem relação."],
      ["No tamanho do pacote.", false, "Não tem relação."],
    ],
    x: "Log group padrão: /aws/lambda/<nome-da-função>.",
  },
  {
    id: "xray-01", d: 4, s: "X-Ray", t: "conceito",
    e: "Num trace do X-Ray, o time quer filtrar requisições pelo ID do cliente. Onde gravar esse dado?",
    a: [
      ["Em annotations, que são indexadas e usáveis em filter expressions.", true, "Annotations: chave/valor simples e indexado."],
      ["Em metadata.", false, "Metadata não é indexado: só aparece no detalhe."],
      ["No nome do segmento.", false, "Mistura identificação com dado."],
      ["No sampling rule.", false, "Regra controla quanto é amostrado."],
    ],
    x: "Ex.: xray_recorder.put_annotation('clienteId', '42').",
  },
  {
    id: "xray-02", d: 4, s: "X-Ray", t: "multipla",
    e: "Uma aplicação em EC2 com o X-Ray SDK não envia traces. Quais verificações são necessárias? (Escolha 2)",
    a: [
      ["Se o X-Ray daemon (ou o CloudWatch agent/ADOT) está rodando na instância.", true, "O SDK envia via UDP 2000 para o daemon."],
      ["Se o instance profile tem permissão xray:PutTraceSegments e PutTelemetryRecords.", true, "Ex.: policy AWSXRayDaemonWriteAccess."],
      ["Se o bucket S3 tem versionamento.", false, "Não tem relação."],
      ["Se a tabela DynamoDB tem Streams.", false, "Não tem relação."],
      ["Se o Active tracing está ativado no Lambda.", false, "A aplicação está em EC2."],
    ],
    x: "No Lambda basta ativar Active tracing; no ECS, o daemon roda como sidecar.",
  },
  {
    id: "err-01", d: 4, s: "Lambda", t: "erro",
    e: "Uma função Lambda atrás do API Gateway às vezes demora 40 segundos e o cliente recebe 504. O que acontece?",
    a: [
      ["O tempo de integração do API Gateway (padrão 29 s) foi excedido; otimizar ou tornar o processamento assíncrono.", true, "504 = gateway timeout."],
      ["Falta permissão de invocação.", false, "Daria outro erro, imediato."],
      ["O payload passou de 6 MB.", false, "Daria erro de tamanho, não timeout."],
      ["O cliente precisa de CORS.", false, "CORS não causa 504."],
    ],
    x: "Para processamento longo: retornar 202 e processar via SQS/Step Functions, com consulta de status.",
  },
  {
    id: "err-02", d: 4, s: "Lambda", t: "erro",
    e: "Num pico, chamadas síncronas à função começam a retornar TooManyRequestsException (429). Qual a causa provável?",
    a: [
      ["O limite de concorrência da conta/região (ou a reserved concurrency da função) foi atingido.", true, "Throttling de concorrência."],
      ["Memória insuficiente.", false, "Daria erro de execução, não 429."],
      ["Timeout curto.", false, "Daria Task timed out."],
      ["Permissão de logs ausente.", false, "Não causa 429."],
    ],
    x: "Soluções: pedir aumento de cota, ajustar reserved concurrency, colocar uma fila na frente, retry com backoff.",
  },
  {
    id: "err-03", d: 4, s: "Lambda", t: "erro",
    e: "O log mostra 'Task timed out after 3.00 seconds' numa função que chama uma API externa. Quais ações fazem sentido? (Escolha 2)",
    a: [
      ["Aumentar o timeout da função de acordo com o tempo real da chamada.", true, "O padrão é 3 s; o máximo é 900 s."],
      ["Se a função estiver em VPC, verificar se há rota para a internet (NAT Gateway) ou VPC endpoint.", true, "Lambda em VPC sem NAT não acessa a internet e fica esperando até o timeout."],
      ["Aumentar o armazenamento /tmp.", false, "Não tem relação."],
      ["Adicionar uma Layer.", false, "Não tem relação."],
      ["Mudar a arquitetura para arm64.", false, "Pode baratear, mas não resolve o timeout."],
    ],
    x: "Lambda em VPC: subnets privadas + NAT para internet, ou endpoints para serviços AWS.",
  },
  {
    id: "err-04", d: 4, s: "SDK", t: "codigo",
    e: "Chamadas ao DynamoDB falham esporadicamente com ThrottlingException. Qual a prática recomendada no cliente?",
    c: `for tentativa in range(5):
    try:
        return tabela.put_item(Item=item)
    except ClientError as e:
        if e.response["Error"]["Code"] not in RETRYAVEIS:
            raise
        time.sleep(???)`,
    a: [
      ["min(MAX, BASE * 2 ** tentativa) + random.uniform(0, BASE) — backoff exponencial com jitter.", true, "Evita que todos os clientes retentem juntos."],
      ["0 — retentar imediatamente.", false, "Piora o throttling."],
      ["1 — sempre 1 segundo.", false, "Sem crescimento nem jitter, gera rajadas sincronizadas."],
      ["Não retentar e retornar erro ao usuário.", false, "Erros 5xx/throttling são transitórios e devem ser retentados."],
    ],
    x: "Os SDKs já fazem retry com backoff; ajuste via config (retries/max_attempts, modo adaptive).",
  },
  {
    id: "err-05", d: 4, s: "IAM", t: "erro",
    e: "Uma chamada retorna AccessDeniedException mencionando 'no identity-based policy allows the action'. Qual o primeiro passo de diagnóstico?",
    a: [
      ["Confirmar a identidade ativa (aws sts get-caller-identity) e conferir as policies anexadas a ela.", true, "Muitas vezes o código usa outra role/perfil."],
      ["Recriar o recurso.", false, "Não ajuda."],
      ["Aumentar a cota do serviço.", false, "Cota gera throttling, não AccessDenied."],
      ["Mudar a região.", false, "Não resolve a falta de Allow."],
    ],
    x: "IAM Policy Simulator e CloudTrail (eventos com errorCode AccessDenied) ajudam a ver qual ação foi negada.",
  },
  {
    id: "err-06", d: 4, s: "S3", t: "erro",
    e: "O front-end em outro domínio faz fetch de um JSON num bucket e o navegador mostra 'blocked by CORS policy'. O acesso direto pela URL funciona. O que configurar?",
    a: [
      ["A configuração CORS do bucket com AllowedOrigins (domínio do site), AllowedMethods e AllowedHeaders.", true, "O S3 passa a devolver os headers CORS."],
      ["Bucket policy pública.", false, "O acesso já funciona; o problema é o header CORS."],
      ["Ativar versionamento.", false, "Não tem relação."],
      ["Transfer Acceleration.", false, "Não tem relação."],
    ],
    x: "CORS só afeta navegadores; curl e o acesso direto pela URL não são bloqueados.",
  },
  {
    id: "opt-01", d: 4, s: "Lambda", t: "conceito",
    e: "Uma função usa 128 MB, faz muito processamento de CPU e demora 10 s. Qual ajuste costuma reduzir tempo e às vezes até custo?",
    a: [
      ["Aumentar a memória, pois a CPU é alocada proporcionalmente.", true, "Duração menor pode compensar o preço maior por ms."],
      ["Reduzir o timeout.", false, "A função passaria a falhar."],
      ["Ativar Provisioned Concurrency.", false, "Elimina cold start, não acelera o processamento."],
      ["Usar mais Layers.", false, "Não tem relação."],
    ],
    x: "AWS Lambda Power Tuning e Compute Optimizer ajudam a achar a memória ideal.",
  },
  {
    id: "opt-02", d: 4, s: "DynamoDB", t: "conceito",
    e: "Um relatório usa Scan numa tabela grande e consome toda a capacidade, causando throttling na aplicação principal. Quais medidas ajudam? (Escolha 2)",
    a: [
      ["Usar Query com uma chave/índice adequado em vez de Scan.", true, "Lê só o necessário."],
      ["Usar Limit e paginação (ou parallel scan controlado) fora do horário de pico.", true, "Distribui o consumo."],
      ["Adicionar FilterExpression ao Scan.", false, "O filtro é aplicado depois da leitura; consome o mesmo."],
      ["Usar ConsistentRead=True.", false, "Dobra o consumo de RCU."],
      ["Reduzir as WCU.", false, "O problema é leitura."],
    ],
    x: "Para análises pesadas: exportar para o S3 e consultar com Athena.",
  },
  {
    id: "opt-03", d: 4, s: "CloudFront", t: "conceito",
    e: "Um site estático no S3 tem usuários no mundo todo com alta latência. O que reduz a latência com menos esforço?",
    a: [
      ["Distribuição CloudFront na frente do bucket (com OAC).", true, "Cache em edge locations próximas dos usuários."],
      ["Replicar o bucket para todas as regiões manualmente.", false, "Complexo e caro."],
      ["Transfer Acceleration para downloads do site.", false, "Pensado para uploads/transferências, não para servir site com cache."],
      ["Aumentar o tamanho dos objetos.", false, "Não tem lógica."],
    ],
    x: "Ao publicar nova versão, use nomes versionados ou invalidação.",
  },
  {
    id: "opt-04", d: 4, s: "SQS", t: "conceito",
    e: "Um consumidor SQS faz polling constante e a maioria das respostas volta vazia, gerando custo. O que fazer?",
    a: [
      ["Ativar long polling (WaitTimeSeconds até 20).", true, "Espera chegar mensagem antes de responder."],
      ["Diminuir o visibility timeout.", false, "Não reduz respostas vazias."],
      ["Usar FIFO.", false, "Não resolve."],
      ["Aumentar o delay.", false, "Atrasa entregas."],
    ],
    x: "Também: ReceiveMessage com MaxNumberOfMessages=10 para processar em lote.",
  },
  {
    id: "ia-07", d: 4, s: "Bedrock", t: "conceito",
    e: "Uma aplicação com Bedrock precisa registrar prompts e respostas para auditoria. O que ativar?",
    a: [
      ["Model invocation logging do Bedrock, enviando para CloudWatch Logs e/ou S3.", true, "Registra entrada, saída e metadados das invocações."],
      ["Apenas o CloudTrail.", false, "O CloudTrail registra a chamada de API, não o conteúdo completo dos prompts."],
      ["X-Ray annotations com o prompt inteiro.", false, "Não é o mecanismo indicado e pode expor dados."],
      ["Nada: o Bedrock já grava tudo por padrão.", false, "O invocation logging vem desativado."],
    ],
    x: "Cuidado com PII nos logs: combine com Guardrails e controle de acesso aos logs.",
  },
  {
    id: "ia-08", d: 4, s: "Bedrock", t: "erro",
    e: "Uma aplicação recebe ThrottlingException ao chamar o Bedrock em picos e as respostas longas demoram para aparecer na tela. Quais melhorias? (Escolha 2)",
    a: [
      ["Retry com backoff exponencial e jitter (ou fila para suavizar picos).", true, "Throttling é transitório."],
      ["Usar ConverseStream para exibir a resposta conforme é gerada.", true, "Melhora a latência percebida."],
      ["Aumentar maxTokens para 100.000.", false, "Respostas maiores demoram mais."],
      ["Chamar o modelo duas vezes em paralelo para cada pedido.", false, "Dobra o consumo e o throttling."],
      ["Remover o timeout do cliente.", false, "Só mascara o problema."],
    ],
    x: "Também é possível pedir aumento de cota ou usar throughput provisionado/inferência entre regiões.",
  },
];
