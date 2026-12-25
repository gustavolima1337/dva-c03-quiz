// Domínio 4 — Troubleshooting e otimização
export default [
  {
    id: "cw-01", d: 4, s: "CloudWatch", t: "codigo",
    e: "Um desenvolvedor mantém uma função Lambda que processa pedidos e recebeu reclamações de lentidão em alguns horários. Ele quer usar o CloudWatch Logs Insights no log group da função para listar as 20 invocações com maior duração, sem exportar os logs para outro serviço. Qual consulta atende ao requisito?",
    a: [
      ["filter @type = \"REPORT\" | sort @duration desc | limit 20", true, "As linhas REPORT trazem @duration, @billedDuration, @maxMemoryUsed e Init Duration de cada invocação."],
      ["filter @type = \"START\" | sort @duration desc | limit 20", false, "A linha START só marca o início da invocação e não traz o campo @duration."],
      ["fields @timestamp, @duration | sort @timestamp desc | limit 20", false, "Ordena pelas mais recentes, não pelas mais lentas."],
      ["stats max(@duration) by bin(5m) | sort @duration desc | limit 20", false, "Agrupa por intervalo de 5 minutos; não lista invocações individuais."],
    ],
    x: "Para dimensionar memória, use stats max(@maxMemoryUsed) nas linhas REPORT.",
  },
  {
    id: "cw-02", d: 4, s: "CloudWatch", t: "conceito",
    e: "Uma função Lambda de alto volume precisa publicar uma métrica de negócio personalizada (pedidos processados por tipo de cliente). O time quer que a publicação não adicione latência ao caminho da requisição nem gere chamadas extras de API, e quer poder usar dimensões. Qual solução atende com o MENOR overhead?",
    a: [
      ["Imprimir no log um JSON no Embedded Metric Format (EMF), que o CloudWatch extrai como métrica.", true, "A métrica é extraída de forma assíncrona do log, sem chamada de API na requisição, e suporta dimensões."],
      ["Chamar PutMetricData de forma síncrona no handler a cada pedido, com as dimensões desejadas.", false, "Funciona, mas adiciona latência e uma chamada de API por invocação."],
      ["Gravar a contagem em uma tabela DynamoDB e criar um alarme sobre as WCU consumidas pela tabela.", false, "WCU mede capacidade de escrita, não a métrica de negócio; adiciona latência e custo."],
      ["Gravar annotations no X-Ray com o tipo de cliente e consultar o gráfico de serviços periodicamente.", false, "Annotations filtram traces; não geram métricas do CloudWatch."],
    ],
    x: "Metric filters também transformam padrões de log em métrica, mas só a partir da criação do filtro e sem estrutura tão rica quanto o EMF.",
  },
  {
    id: "cw-03", d: 4, s: "CloudWatch", t: "conceito",
    e: "Um time de operações quer receber um e-mail quando a taxa de erros de uma função Lambda passar de 5% durante 3 períodos consecutivos de 1 minuto. Picos isolados de um único minuto não devem gerar notificação. Qual solução atende aos requisitos?",
    a: [
      ["Um alarme do CloudWatch com metric math (Errors/Invocations), período de 1 min, 3 de 3 datapoints e ação SNS.", true, "O metric math calcula a taxa e a avaliação de 3 datapoints ignora picos isolados."],
      ["Um alarme do CloudWatch sobre a métrica Errors com limite de 5, período de 3 minutos e ação SNS para enviar o e-mail.", false, "Mede contagem absoluta, não taxa percentual, e um pico concentrado já dispara."],
      ["Uma consulta do Logs Insights agendada a cada minuto que procura 'ERROR' e envia o resultado ao SNS.", false, "Logs Insights não tem agendamento nativo com ação; não é o mecanismo de alarme."],
      ["Uma regra de amostragem do X-Ray com taxa de 5% que publica no SNS quando encontra traces com falha.", false, "Sampling rules controlam quanto é amostrado; não enviam notificações."],
    ],
    x: "Para detectar picos em segundos, use métricas de alta resolução (storage resolution de 1 s) com alarmes de 10 ou 30 s.",
  },
  {
    id: "cw-04", d: 4, s: "CloudWatch", t: "console",
    e: "Um desenvolvedor criou uma função Lambda usando uma role IAM personalizada. A função executa e retorna a resposta esperada, mas nenhum log group /aws/lambda/<nome> aparece no CloudWatch Logs, nem mesmo as linhas START e REPORT. Qual é a causa MAIS provável?",
    a: [
      ["A execution role não tem as permissões logs:CreateLogGroup, logs:CreateLogStream e logs:PutLogEvents.", true, "Sem essas permissões (ex.: AWSLambdaBasicExecutionRole), o Lambda não consegue gravar logs."],
      ["A resource-based policy da função não autoriza o serviço logs.amazonaws.com a invocar a função Lambda.", false, "Resource-based policy controla quem invoca a função; não a gravação de logs."],
      ["O código não chama print nem logging, então o Lambda não cria o log group para a função.", false, "As linhas START, END e REPORT são gravadas mesmo sem nenhum print no código."],
      ["A função está configurada com reserved concurrency, que desativa o envio de logs ao CloudWatch.", false, "Reserved concurrency limita execuções simultâneas; não afeta logs."],
    ],
    x: "Log group padrão: /aws/lambda/<nome-da-função>. Também é possível escolher outro log group e o formato JSON nas configurações de log.",
  },
  {
    id: "xray-01", d: 4, s: "X-Ray", t: "conceito",
    e: "Uma aplicação instrumentada com o X-Ray SDK grava em cada segmento o ID do cliente e o payload completo da requisição. O time de suporte quer filtrar, no console do X-Ray, todos os traces de um cliente específico usando filter expressions. Onde o ID do cliente deve ser gravado?",
    a: [
      ["Em annotations, que são pares chave-valor indexados e podem ser usados em filter expressions.", true, "Annotations são indexadas; ex.: annotation.clienteId = \"42\"."],
      ["Em metadata, que aceita objetos de qualquer tipo e aparece no detalhe de cada segmento.", false, "Metadata não é indexado e não pode ser usado em filter expressions."],
      ["Em subsegmentos nomeados com o ID do cliente, criando um subsegmento por cliente atendido.", false, "Mistura identificação com estrutura do trace e não é filtrável de forma prática."],
      ["Em uma sampling rule com o ID do cliente no campo service name, para separar os traces por cliente.", false, "Sampling rules controlam quanto é amostrado; não servem para indexar dados."],
    ],
    x: "Ex.: xray_recorder.put_annotation('clienteId', '42'). Payloads grandes vão em metadata.",
  },
  {
    id: "xray-02", d: 4, s: "X-Ray", t: "multipla",
    e: "Uma aplicação Java roda em instâncias EC2 e foi instrumentada com o X-Ray SDK. O código gera segmentos sem erros, mas nenhum trace aparece no console do X-Ray. Quais verificações são necessárias? (Escolha 2)",
    a: [
      ["Verificar se o X-Ray daemon (ou o CloudWatch agent/ADOT) está instalado e em execução na instância.", true, "O SDK envia os segmentos via UDP 2000 para o daemon, que os repassa ao X-Ray."],
      ["Verificar se o instance profile tem xray:PutTraceSegments e xray:PutTelemetryRecords.", true, "Ex.: policy gerenciada AWSXRayDaemonWriteAccess."],
      ["Verificar se o Active tracing está ativado nas configurações da instância EC2 no console.", false, "Active tracing é uma configuração do Lambda, não do EC2."],
      ["Verificar se o security group da instância libera entrada na porta TCP 2000 a partir da internet.", false, "O daemon recebe do SDK localmente via UDP e envia ao X-Ray por HTTPS de saída."],
      ["Verificar se o CloudTrail está ativado na região, pois o X-Ray lê os traces a partir dele.", false, "O X-Ray não depende do CloudTrail para receber traces."],
    ],
    x: "No Lambda basta ativar Active tracing; no ECS, o daemon roda como container sidecar.",
  },
  {
    id: "err-01", d: 4, s: "Lambda", t: "erro",
    e: "Uma API REST no API Gateway usa integração proxy com uma função Lambda configurada com timeout de 60 segundos. Para alguns relatórios grandes a função leva cerca de 40 segundos e o cliente recebe HTTP 504, embora o log da função mostre que ela terminou com sucesso. Qual é a causa e a solução recomendada?",
    a: [
      ["O API Gateway tem limite padrão de 29 s de integração; processar de forma assíncrona e retornar 202.", true, "O gateway desiste antes da função terminar e devolve 504 (gateway timeout)."],
      ["O timeout de 60 s da função é baixo demais; aumentar para 900 s resolve o 504 para o cliente.", false, "A função já termina em 40 s; quem expira é o API Gateway."],
      ["A resposta passou do limite de 6 MB do payload síncrono do Lambda; compactar o relatório antes de retornar.", false, "Payload grande gera erro de tamanho (502/413), não 504 por tempo."],
      ["Falta permissão lambda:InvokeFunction para o API Gateway, que só falha em execuções mais longas.", false, "Falta de permissão falha sempre e imediatamente, não só nas execuções longas."],
    ],
    x: "Padrão: retornar 202 com um ID, processar via SQS/Step Functions e oferecer um endpoint de status ou notificação.",
  },
  {
    id: "err-02", d: 4, s: "Lambda", t: "erro",
    e: "Durante uma campanha, chamadas síncronas a uma função Lambda começaram a retornar TooManyRequestsException (HTTP 429). As métricas mostram duração estável, nenhum erro de execução e ConcurrentExecutions no mesmo valor configurado para a função. Qual é a causa MAIS provável?",
    a: [
      ["A função atingiu a reserved concurrency configurada (ou o limite de concorrência da conta na região).", true, "Acima do limite de concorrência, as invocações síncronas sofrem throttling com 429."],
      ["A memória configurada é insuficiente e o Lambda rejeita novas invocações até liberar memória.", false, "Falta de memória gera erro de execução na própria invocação, não 429."],
      ["O timeout é curto e as invocações expiradas são devolvidas ao cliente como TooManyRequests.", false, "Timeout gera 'Task timed out', não throttling."],
      ["A execution role perdeu permissões e o Lambda passou a limitar as chamadas da função como medida de segurança.", false, "Permissões ausentes geram AccessDenied, não 429."],
    ],
    x: "Soluções: pedir aumento de cota, ajustar a reserved concurrency, colocar uma fila na frente ou usar retry com backoff no cliente.",
  },
  {
    id: "err-03", d: 4, s: "Lambda", t: "erro",
    e: "Uma função Lambda conectada a subnets privadas de uma VPC precisa chamar uma API pública de pagamentos. Após o deploy, todas as invocações falham com 'Task timed out after 3.00 seconds'. Em testes locais, a chamada à API leva cerca de 1 segundo. Quais ações resolvem o problema? (Escolha 2)",
    a: [
      ["Garantir uma rota das subnets privadas para a internet por meio de um NAT Gateway em subnet pública.", true, "Lambda em VPC sem NAT não alcança a internet e fica esperando até o timeout."],
      ["Aumentar o timeout para refletir o tempo real da chamada, com margem para a latência da API externa.", true, "O padrão de 3 s é apertado para chamadas externas; o máximo é 900 s."],
      ["Associar um Elastic IP diretamente à ENI da função para dar acesso de saída à internet.", false, "As ENIs do Lambda não recebem IP público; o caminho é via NAT Gateway."],
      ["Criar um VPC gateway endpoint para a API de pagamentos, mantendo o tráfego dentro da AWS.", false, "Gateway endpoints existem só para S3 e DynamoDB, não para APIs externas."],
      ["Mudar a arquitetura da função para arm64, que tem rede mais rápida para chamadas externas.", false, "arm64 pode reduzir custo, mas não cria rota para a internet."],
    ],
    x: "Lambda em VPC: subnets privadas + NAT para a internet, ou VPC endpoints para serviços AWS.",
  },
  {
    id: "err-04", d: 4, s: "SDK", t: "codigo",
    e: "Uma aplicação grava itens no DynamoDB com o SDK e, em picos, recebe ThrottlingException esporádicas. O desenvolvedor escreveu o laço de retentativa abaixo e precisa definir o tempo de espera entre as tentativas seguindo a prática recomendada pela AWS. O que deve substituir ???",
    c: `for tentativa in range(5):
    try:
        return tabela.put_item(Item=item)
    except ClientError as e:
        if e.response["Error"]["Code"] not in RETRYAVEIS:
            raise
        time.sleep(???)`,
    a: [
      ["min(MAX, BASE * 2 ** tentativa) + random.uniform(0, BASE)", true, "Backoff exponencial com jitter: a espera cresce e é aleatória, evitando rajadas sincronizadas."],
      ["min(MAX, BASE * 2 ** tentativa) + BASE / 2", false, "Tem backoff, mas o acréscimo é fixo (sem jitter): clientes que falharam juntos retentam juntos."],
      ["BASE * tentativa + random.uniform(0, 1)", false, "Crescimento linear: a espera aumenta devagar demais sob throttling contínuo."],
      ["max(MAX, BASE * 2 ** tentativa) + random.uniform(0, BASE)", false, "Com max, a espera nunca é menor que MAX: não há teto e já começa no tempo máximo."],
    ],
    x: "Os SDKs já fazem retry com backoff; ajuste via config (max_attempts, modo standard ou adaptive).",
  },
  {
    id: "err-05", d: 4, s: "IAM", t: "erro",
    e: "Uma aplicação em uma instância EC2 passa a receber AccessDeniedException com a mensagem 'no identity-based policy allows the dynamodb:PutItem action'. O desenvolvedor confirmou que a role da instância tem uma policy com dynamodb:PutItem na tabela. Qual deve ser o PRIMEIRO passo de diagnóstico?",
    a: [
      ["Executar aws sts get-caller-identity na instância para confirmar qual identidade a aplicação está usando.", true, "É comum o código usar credenciais de outro perfil ou variáveis de ambiente esquecidas, e não a role."],
      ["Recriar a tabela DynamoDB, pois a policy pode ter sido criada antes da tabela e por isso não se aplica a ela.", false, "Policies se aplicam pelo ARN, independente da ordem de criação."],
      ["Solicitar aumento da cota de WCU da tabela, pois o DynamoDB nega acesso quando a capacidade acaba.", false, "Falta de capacidade gera ProvisionedThroughputExceeded, não AccessDenied."],
      ["Mover a aplicação para a mesma região da tabela, já que roles não funcionam entre regiões.", false, "IAM é global; roles funcionam em qualquer região."],
    ],
    x: "IAM Policy Simulator e CloudTrail (eventos com errorCode AccessDenied) ajudam a ver qual identidade e ação foram negadas.",
  },
  {
    id: "err-06", d: 4, s: "S3", t: "erro",
    e: "Um front-end hospedado em https://app.exemplo.com faz fetch de um arquivo JSON em um bucket S3. O navegador mostra 'blocked by CORS policy', mas abrir a URL do objeto diretamente no navegador ou com curl funciona normalmente. O que o desenvolvedor deve configurar?",
    a: [
      ["Uma configuração CORS no bucket com AllowedOrigins para o domínio do site e os métodos e cabeçalhos necessários.", true, "Com a regra CORS, o S3 devolve Access-Control-Allow-Origin e o navegador libera a leitura."],
      ["Uma bucket policy com Principal \"*\" e s3:GetObject para tornar o objeto acessível ao navegador do usuário.", false, "O objeto já está acessível; o que falta é o cabeçalho CORS na resposta."],
      ["Transfer Acceleration no bucket, para que o navegador use o endpoint de borda com CORS liberado.", false, "Transfer Acceleration acelera transferências; não adiciona cabeçalhos CORS."],
      ["O cabeçalho Content-Type: application/json nos metadados do objeto para o navegador aceitar.", false, "Content-Type errado não gera erro de CORS."],
    ],
    x: "CORS só afeta navegadores; curl e o acesso direto pela URL não são bloqueados.",
  },
  {
    id: "opt-01", d: 4, s: "Lambda", t: "conceito",
    e: "Uma função Lambda configurada com 128 MB redimensiona imagens, usa intensivamente a CPU e leva em média 10 segundos por invocação. O uso de memória fica abaixo de 100 MB. O time quer reduzir a duração e, se possível, o custo. Qual ajuste é MAIS indicado?",
    a: [
      ["Aumentar a memória configurada da função, pois a CPU é alocada de forma proporcional.", true, "Mais memória dá mais CPU; a duração menor pode compensar o preço maior por ms."],
      ["Ativar Provisioned Concurrency para manter ambientes de execução pré-aquecidos.", false, "Elimina cold start, mas não acelera o processamento em si."],
      ["Aumentar o armazenamento efêmero /tmp de 512 MB para 10 GB.", false, "Mais disco não dá mais CPU."],
      ["Manter 128 MB, já que o uso de memória está abaixo do limite.", false, "Ignora que a CPU é proporcional à memória configurada."],
    ],
    x: "AWS Lambda Power Tuning e Compute Optimizer ajudam a achar a memória com melhor custo-benefício.",
  },
  {
    id: "opt-02", d: 4, s: "DynamoDB", t: "multipla",
    e: "Um relatório noturno executa Scan em uma tabela DynamoDB grande, em modo provisionado, e consome toda a capacidade de leitura. Nesse período, a aplicação principal sofre throttling nas leituras. Quais medidas reduzem o impacto? (Escolha 2)",
    a: [
      ["Substituir o Scan por Query em uma chave ou índice que atenda ao relatório.", true, "Query lê só os itens da partição necessária."],
      ["Usar Limit e paginação para espalhar a leitura ao longo do tempo, fora do pico.", true, "Controla a taxa de consumo de RCU."],
      ["Adicionar uma FilterExpression ao Scan para reduzir os itens lidos da tabela.", false, "O filtro é aplicado depois da leitura; o consumo de RCU é o mesmo."],
      ["Usar ConsistentRead=True no Scan para que cada leitura termine mais rápido.", false, "Leitura fortemente consistente consome o dobro de RCU."],
      ["Reduzir as WCU da tabela para liberar capacidade de leitura para o relatório.", false, "WCU e RCU são independentes; o problema é leitura."],
    ],
    x: "Para análises pesadas: exportar a tabela para o S3 e consultar com Athena.",
  },
  {
    id: "opt-03", d: 4, s: "CloudFront", t: "conceito",
    e: "Um site estático está hospedado em um bucket S3 na região us-east-1. Usuários da Ásia e da Europa relatam carregamento lento das páginas e imagens. O time quer reduzir a latência global com o MENOR esforço operacional, mantendo o bucket privado. Qual solução atende?",
    a: [
      ["Criar uma distribuição CloudFront com o bucket como origem e Origin Access Control (OAC).", true, "Cache em edge locations próximas dos usuários; o OAC mantém o bucket privado."],
      ["Ativar S3 Transfer Acceleration no bucket e divulgar o endpoint acelerado aos usuários.", false, "Acelera transferências via edge, mas sem cache; é pensado para uploads."],
      ["Configurar Cross-Region Replication para buckets na Ásia e na Europa com roteamento por DNS.", false, "Funciona, mas exige vários buckets, replicação e DNS: mais esforço e custo."],
      ["Mover o bucket para uma região central e ativar o website endpoint com HTTPS.", false, "Ainda haveria uma única origem distante para parte dos usuários."],
    ],
    x: "Ao publicar nova versão, use nomes de arquivo versionados ou invalidação do cache.",
  },
  {
    id: "opt-04", d: 4, s: "SQS", t: "conceito",
    e: "Um consumidor de uma fila SQS Standard chama ReceiveMessage em um laço contínuo. A fila recebe mensagens de forma irregular e as métricas mostram que a maioria das chamadas retorna vazia, gerando custo desnecessário. O que deve ser feito para reduzir as respostas vazias?",
    a: [
      ["Ativar long polling, com WaitTimeSeconds de até 20 segundos na fila ou na chamada.", true, "A chamada espera a chegada de mensagens antes de responder, reduzindo respostas vazias."],
      ["Reduzir o visibility timeout da fila para 0 segundos para liberar mensagens.", false, "Faz mensagens voltarem à fila mais cedo; não reduz respostas vazias."],
      ["Configurar DelaySeconds de 15 minutos nas mensagens enviadas à fila.", false, "Atrasa a entrega das mensagens sem reduzir as chamadas vazias."],
      ["Migrar a fila para FIFO para garantir a ordem de entrega das mensagens.", false, "FIFO trata ordem e deduplicação, não respostas vazias."],
    ],
    x: "Combine com MaxNumberOfMessages=10 para processar em lote e reduzir ainda mais as chamadas.",
  },
  {
    id: "ia-07", d: 4, s: "Bedrock", t: "conceito",
    e: "Uma empresa usa o Amazon Bedrock em um assistente interno. A área de compliance exige registrar o texto completo dos prompts e das respostas de cada invocação, com retenção de 1 ano, para auditoria. Qual solução atende ao requisito?",
    a: [
      ["Ativar o model invocation logging do Bedrock, enviando para CloudWatch Logs e/ou S3.", true, "Registra entrada, saída e metadados de cada invocação, com retenção configurável."],
      ["Ativar um trail do CloudTrail com data events e guardar os logs no S3 por 1 ano.", false, "O CloudTrail registra a chamada de API, não o conteúdo completo dos prompts."],
      ["Gravar o prompt e a resposta inteiros como annotations do X-Ray em cada invocação.", false, "Annotations têm limite de tamanho e retenção curta; não é mecanismo de auditoria."],
      ["Nada adicional, pois o Bedrock já grava prompts e respostas por padrão no CloudWatch.", false, "O invocation logging vem desativado por padrão."],
    ],
    x: "Cuidado com PII nos logs: combine com Guardrails, criptografia KMS e controle de acesso aos logs.",
  },
  {
    id: "ia-08", d: 4, s: "Bedrock", t: "erro",
    e: "Um chatbot chama o Amazon Bedrock com InvokeModel. Em horários de pico, parte das chamadas falha com ThrottlingException. Além disso, os usuários reclamam que respostas longas demoram muito para começar a aparecer na tela. Quais melhorias atendem aos dois problemas? (Escolha 2)",
    a: [
      ["Implementar retry com backoff exponencial e jitter, ou uma fila para suavizar os picos.", true, "Throttling é transitório e deve ser retentado de forma espaçada."],
      ["Usar ConverseStream (ou InvokeModelWithResponseStream) para exibir a resposta conforme é gerada.", true, "O streaming reduz a latência percebida pelo usuário."],
      ["Aumentar o maxTokens para 100.000 para que o modelo gere a resposta inteira de uma vez.", false, "Respostas maiores demoram mais e consomem mais cota."],
      ["Enviar cada pedido duas vezes em paralelo e usar a resposta que chegar primeiro.", false, "Dobra o consumo e agrava o throttling."],
      ["Remover o timeout do cliente HTTP para que nenhuma chamada seja interrompida.", false, "Só mascara o problema; não reduz throttling nem latência."],
    ],
    x: "Também é possível pedir aumento de cota, usar inferência entre regiões ou throughput provisionado.",
  },
];
