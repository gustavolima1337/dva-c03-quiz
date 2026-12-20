// Domínio 2 — Segurança
export default [
  {
    id: "iam-01", d: 2, s: "IAM", t: "codigo",
    e: "Uma função Lambda só deve ler e gravar itens na tabela 'Pedidos'. Qual policy segue o menor privilégio?",
    a: [
      ["Allow dynamodb:GetItem, PutItem, UpdateItem, Query em arn:aws:dynamodb:REGIAO:CONTA:table/Pedidos", true, "Ações específicas no recurso específico."],
      ["Allow dynamodb:* em *", false, "Acesso total a todas as tabelas."],
      ["Allow dynamodb:* em table/Pedidos", false, "Inclui DeleteTable e outras ações desnecessárias."],
      ["Anexar AdministratorAccess à role.", false, "O oposto do menor privilégio."],
    ],
    x: "Para Query num índice, inclua também table/Pedidos/index/*.",
  },
  {
    id: "iam-02", d: 2, s: "IAM", t: "conceito",
    e: "Um usuário tem uma identity policy com Allow s3:* e o bucket tem uma bucket policy com Deny s3:DeleteObject para esse usuário. Ele consegue apagar objetos?",
    a: [
      ["Não. Um Deny explícito sempre vence qualquer Allow.", true, "Ordem: Deny explícito → Allow → Deny implícito."],
      ["Sim, porque a identity policy tem prioridade.", false, "Não existe prioridade de tipo de policy sobre um Deny explícito."],
      ["Sim, se ele estiver na mesma conta.", false, "Deny explícito vale em qualquer caso."],
      ["Depende da ordem em que as policies foram criadas.", false, "A ordem de criação não importa."],
    ],
    x: "Na prova: procure primeiro um Deny explícito em qualquer policy (SCP, boundary, resource, identity).",
  },
  {
    id: "iam-03", d: 2, s: "IAM", t: "conceito",
    e: "Desenvolvedores podem criar roles para suas Lambdas, mas a empresa quer garantir que essas roles nunca tenham mais permissão que um conjunto definido. O que usar?",
    a: [
      ["Permissions boundary, exigida via condição iam:PermissionsBoundary na criação da role.", true, "A permissão efetiva é a interseção entre a identity policy e a boundary."],
      ["Uma inline policy com Allow *.", false, "Aumenta a permissão."],
      ["Uma bucket policy.", false, "Afeta só o bucket."],
      ["Trust policy.", false, "Define quem assume a role, não o que ela pode fazer."],
    ],
    x: "Boundary não concede nada sozinha: só limita.",
  },
  {
    id: "iam-04", d: 2, s: "IAM", t: "codigo",
    e: "A role da função Lambda não pode ser assumida pelo serviço e a criação falha com 'The role defined for the function cannot be assumed by Lambda'. O que falta?",
    a: [
      ["Na trust policy: Allow sts:AssumeRole para o Principal {\"Service\": \"lambda.amazonaws.com\"}.", true, "A trust policy define quem pode assumir a role."],
      ["Adicionar AWSLambdaBasicExecutionRole como permission policy.", false, "Dá permissão de logs, mas não resolve a confiança."],
      ["Adicionar lambda:InvokeFunction à role.", false, "Ação de invocar, não de assumir."],
      ["Criar access keys para a role.", false, "Roles não têm access keys permanentes."],
    ],
    x: "Execution role = trust policy (quem assume) + permission policies (o que pode fazer).",
  },
  {
    id: "iam-05", d: 2, s: "IAM", t: "conceito",
    e: "Uma aplicação em EC2 precisa acessar o S3. Qual a forma recomendada de fornecer credenciais?",
    a: [
      ["Anexar uma IAM role via instance profile; o SDK obtém credenciais temporárias pelo metadata service.", true, "Credenciais rotacionadas automaticamente."],
      ["Gravar access keys em ~/.aws/credentials na AMI.", false, "Credenciais longas expostas na imagem."],
      ["Variáveis de ambiente com access keys no user data.", false, "Ficam visíveis e não rotacionam."],
      ["Usar as credenciais do root.", false, "Nunca."],
    ],
    x: "O mesmo vale para ECS (task role), Lambda (execution role) e CodeBuild (service role).",
  },
  {
    id: "iam-06", d: 2, s: "IAM", t: "conceito",
    e: "Qual é a ordem de busca de credenciais padrão dos SDKs da AWS? Escolha a que coloca as fontes na ordem certa de prioridade.",
    a: [
      ["Parâmetros no código → variáveis de ambiente → arquivo de credenciais/config (profile) → role do container/instância.", true, "A role de instância/container é a última opção."],
      ["Role da instância → variáveis de ambiente → código.", false, "Ordem invertida."],
      ["Arquivo de credenciais → código → variáveis de ambiente.", false, "Variáveis de ambiente vêm antes do arquivo."],
      ["Só existe uma fonte: o arquivo de credenciais.", false, "Existem várias fontes na cadeia."],
    ],
    x: "Problema comum: variáveis AWS_ACCESS_KEY_ID esquecidas no ambiente sobrepõem a role.",
  },
  {
    id: "sts-01", d: 2, s: "STS", t: "codigo",
    e: "Uma aplicação na conta A precisa ler um bucket na conta B. A conta B criou uma role 'LeitorRelatorios' que confia na conta A. Qual chamada a aplicação faz primeiro?",
    a: [
      ["sts.assume_role(RoleArn='arn:aws:iam::CONTA_B:role/LeitorRelatorios', RoleSessionName='relatorios')", true, "Retorna credenciais temporárias (AccessKeyId, SecretAccessKey, SessionToken)."],
      ["sts.get_session_token()", false, "Serve para MFA/credenciais temporárias do próprio usuário."],
      ["iam.create_access_key(UserName='LeitorRelatorios')", false, "Cria credenciais permanentes; má prática."],
      ["s3.get_object direto com as credenciais da conta A.", false, "Sem assumir a role, a conta B nega."],
    ],
    x: "Na conta A, a identidade também precisa de permissão sts:AssumeRole para essa role.",
  },
  {
    id: "sts-02", d: 2, s: "STS", t: "cli",
    e: "Uma API retornou uma mensagem de erro de autorização codificada. Qual comando revela o motivo?",
    a: [
      ["aws sts decode-authorization-message --encoded-message <mensagem>", true, "Requer a permissão sts:DecodeAuthorizationMessage."],
      ["aws iam simulate-principal-policy --encoded-message ...", false, "simulate testa policies, não decodifica mensagens."],
      ["aws sts get-caller-identity --decode", false, "get-caller-identity mostra quem você é, sem decodificar."],
      ["base64 -d", false, "A mensagem é criptografada, não só base64."],
    ],
    x: "get-caller-identity é o primeiro comando a rodar quando não se sabe qual identidade está ativa.",
  },
  {
    id: "cog-01", d: 2, s: "Cognito", t: "conceito",
    e: "Um app mobile precisa de cadastro/login de usuários e, depois do login, enviar fotos DIRETO para o S3 com credenciais AWS temporárias. Quais componentes do Cognito?",
    a: [
      ["User Pool para autenticação e Identity Pool para trocar o token por credenciais AWS temporárias.", true, "User Pool = quem é o usuário; Identity Pool = acesso a serviços AWS."],
      ["Só User Pool.", false, "User Pool emite JWT, não credenciais AWS."],
      ["Só Identity Pool sem autenticação.", false, "Daria acesso a anônimos (guest)."],
      ["IAM users para cada usuário do app.", false, "Não escala e é má prática."],
    ],
    x: "Pegadinha clássica: 'acessar recursos AWS diretamente' → Identity Pool.",
  },
  {
    id: "cog-02", d: 2, s: "Cognito", t: "conceito",
    e: "Uma API REST no API Gateway deve aceitar apenas usuários logados no app, que já usa um Cognito User Pool. Qual a solução com menos código?",
    a: [
      ["Um Cognito User Pool authorizer no método, validando o JWT do header Authorization.", true, "Validação nativa, sem Lambda."],
      ["Lambda authorizer que valida o token manualmente.", false, "Funciona, mas exige código."],
      ["IAM authorization com SigV4.", false, "Exigiria credenciais AWS no cliente."],
      ["API key.", false, "Não identifica o usuário."],
    ],
    x: "Lambda authorizer é para tokens de terceiros ou lógica personalizada (token ou request based).",
  },
  {
    id: "cog-03", d: 2, s: "Cognito", t: "conceito",
    e: "Qual token emitido pelo Cognito User Pool é o adequado para autorizar chamadas a uma API (scopes)?",
    a: [
      ["Access token.", true, "Contém scopes e grupos para autorização."],
      ["ID token.", false, "Traz claims de identidade (nome, e-mail) para o cliente."],
      ["Refresh token.", false, "Serve para obter novos tokens."],
      ["Session token do STS.", false, "Faz parte das credenciais AWS, não do OAuth."],
    ],
    x: "OIDC: ID token = quem é. OAuth: access token = o que pode acessar.",
  },
  {
    id: "kms-01", d: 2, s: "KMS", t: "conceito",
    e: "Um arquivo de 50 MB precisa ser criptografado com uma chave do KMS. Por que não chamar kms:Encrypt diretamente com o arquivo?",
    a: [
      ["Encrypt aceita no máximo 4 KB; para dados maiores usa-se envelope encryption com GenerateDataKey.", true, "A data key cifra os dados localmente; a CMK cifra só a data key."],
      ["Encrypt só funciona com chaves AWS managed.", false, "Funciona com customer managed também."],
      ["KMS só criptografa dados do S3.", false, "KMS é genérico."],
      ["Encrypt é assíncrono.", false, "Não é."],
    ],
    x: "Os SDKs de criptografia (AWS Encryption SDK) fazem esse envelope automaticamente.",
  },
  {
    id: "kms-02", d: 2, s: "KMS", t: "ordem",
    e: "Qual a sequência correta de envelope encryption ao CRIPTOGRAFAR um arquivo?",
    a: [
      ["GenerateDataKey → cifrar o arquivo com a data key em texto puro → descartar a chave em texto puro → guardar a data key cifrada junto ao arquivo.", true, "Na leitura: Decrypt da data key → decifrar o arquivo localmente."],
      ["Encrypt do arquivo → GenerateDataKey → guardar a chave.", false, "Encrypt direto não serve para arquivos grandes."],
      ["GenerateDataKey → enviar o arquivo ao KMS → guardar o retorno.", false, "O arquivo não vai ao KMS."],
      ["CreateKey para cada arquivo → Encrypt.", false, "Criar uma CMK por arquivo é caro e desnecessário."],
    ],
    x: "Nunca grave a data key em texto puro em disco ou log.",
  },
  {
    id: "kms-03", d: 2, s: "KMS", t: "erro",
    e: "Uma Lambda lê objetos de um bucket criptografado com SSE-KMS (customer managed key) e recebe AccessDenied, embora tenha s3:GetObject. O que falta?",
    a: [
      ["Permissão kms:Decrypt na chave (na role e permitida pela key policy).", true, "Ler um objeto SSE-KMS exige decifrar com a chave."],
      ["s3:ListBucket.", false, "Afeta listagem e o tipo de erro para chave inexistente."],
      ["Ativar versionamento.", false, "Não tem relação."],
      ["kms:CreateGrant na conta inteira.", false, "Excessivo e não é o problema."],
    ],
    x: "Para gravar com SSE-KMS: kms:GenerateDataKey. Volume alto de chamadas pode bater cota do KMS (ThrottlingException); S3 Bucket Keys reduz isso.",
  },
  {
    id: "kms-04", d: 2, s: "S3", t: "conceito",
    e: "Uma auditoria exige que todos os uploads para um bucket usem criptografia SSE-KMS e rejeite os demais. Como garantir?",
    a: [
      ["Bucket policy com Deny em s3:PutObject quando s3:x-amz-server-side-encryption for diferente de 'aws:kms'.", true, "Bloqueia requisições que não pedem SSE-KMS."],
      ["Só ativar a criptografia padrão SSE-S3.", false, "Não garante o uso de KMS."],
      ["CORS no bucket.", false, "Não tem relação."],
      ["Ativar MFA Delete.", false, "Protege exclusões."],
    ],
    x: "Para exigir HTTPS: Deny quando aws:SecureTransport = false.",
  },
  {
    id: "sec-01", d: 2, s: "Secrets Manager", t: "conceito",
    e: "A senha do banco RDS precisa ser trocada automaticamente a cada 30 dias sem alterar o código da aplicação. Qual serviço?",
    a: [
      ["Secrets Manager com rotação automática.", true, "Rotação nativa para RDS, via Lambda de rotação."],
      ["SSM Parameter Store SecureString.", false, "Não tem rotação nativa."],
      ["Variável de ambiente criptografada no Lambda.", false, "Exigiria atualizar a função a cada troca."],
      ["KMS key rotation.", false, "Rotaciona a chave de criptografia, não a senha."],
    ],
    x: "Parameter Store: configs e segredos simples, camada padrão sem custo. Secrets Manager: rotação e cobrança por segredo.",
  },
  {
    id: "sec-02", d: 2, s: "Secrets Manager", t: "codigo",
    e: "Uma Lambda busca um segredo do Secrets Manager em TODA invocação e o custo e a latência subiram. Qual melhoria?",
    c: `def handler(event, context):
    sm = boto3.client("secretsmanager")
    segredo = sm.get_secret_value(SecretId="prod/db")["SecretString"]
    ...`,
    a: [
      ["Criar o cliente fora do handler e cachear o segredo (ou usar a extensão de cache Parameters and Secrets Lambda Extension).", true, "Reduz chamadas de API repetidas."],
      ["Colocar a senha no código.", false, "Expõe o segredo."],
      ["Aumentar a memória.", false, "Não reduz o número de chamadas."],
      ["Trocar para get_parameter com WithDecryption=False.", false, "Muda de serviço e não decifra."],
    ],
    x: "Com cache, defina um TTL curto para pegar a nova senha após a rotação.",
  },
  {
    id: "sec-03", d: 2, s: "SSM Parameter Store", t: "cli",
    e: "Qual comando lê um parâmetro SecureString já decifrado?",
    a: [
      ["aws ssm get-parameter --name /app/prod/db-senha --with-decryption", true, "Requer também kms:Decrypt na chave usada."],
      ["aws ssm get-parameter --name /app/prod/db-senha --decrypt true", false, "Flag inexistente."],
      ["aws secretsmanager get-secret-value --secret-id /app/prod/db-senha", false, "Serviço diferente."],
      ["aws kms decrypt --parameter /app/prod/db-senha", false, "Não é assim que se lê um parâmetro."],
    ],
    x: "get-parameters-by-path --recursive lê uma hierarquia inteira (ex.: /app/prod/).",
  },
  {
    id: "sec-04", d: 2, s: "CloudFormation", t: "codigo",
    e: "Um template CloudFormation precisa usar a senha guardada no Secrets Manager sem expô-la no template. Qual sintaxe?",
    a: [
      ["{{resolve:secretsmanager:prod/db:SecretString:senha}}", true, "Dynamic reference resolvida no deploy."],
      ["!GetAtt Secret.Senha", false, "Não lê o valor do segredo dessa forma."],
      ["Parâmetro com Default: 'minhaSenha'.", false, "A senha fica no template."],
      ["!ImportValue prod-db-senha", false, "Importa outputs de outra stack, não segredos."],
    ],
    x: "Para Parameter Store: {{resolve:ssm:/caminho}} e {{resolve:ssm-secure:/caminho}}.",
  },
  {
    id: "sec-05", d: 2, s: "EC2", t: "cli",
    e: "Uma instância com IMDSv2 obrigatório precisa ler o ID da instância pelo metadata service. Qual sequência?",
    c: `TOKEN=$(curl -s -X PUT "http://169.254.169.254/latest/api/token" \\
  -H "X-aws-ec2-metadata-token-ttl-seconds: 21600")
curl -s ??? http://169.254.169.254/latest/meta-data/instance-id`,
    a: [
      ["-H \"X-aws-ec2-metadata-token: $TOKEN\"", true, "IMDSv2 exige o token de sessão em cada requisição."],
      ["-H \"Authorization: Bearer $TOKEN\"", false, "Header errado."],
      ["--token $TOKEN", false, "curl não tem essa flag."],
      ["Nada: com o token já criado, basta o GET.", false, "Sem o header, a resposta é 401."],
    ],
    x: "IMDSv2 protege contra SSRF. O IP do metadata é 169.254.169.254.",
  },
  {
    id: "sec-06", d: 2, s: "CloudFront", t: "conceito",
    e: "Um site de cursos quer que só assinantes acessem VÁRIOS vídeos de uma área premium distribuída pelo CloudFront, sem mudar as URLs. O que usar?",
    a: [
      ["CloudFront signed cookies.", true, "Um cookie autoriza vários arquivos."],
      ["Uma signed URL por vídeo.", false, "Funciona, mas obriga a mudar cada URL; bom para arquivos individuais."],
      ["S3 presigned URL.", false, "Acesso direto ao S3, sem CDN."],
      ["Bucket público.", false, "Sem controle."],
    ],
    x: "Para o bucket só aceitar o CloudFront: Origin Access Control (OAC) + bucket policy.",
  },
  {
    id: "ia-04", d: 2, s: "Bedrock", t: "conceito",
    e: "Um chatbot com Bedrock não pode revelar CPFs nem falar de concorrentes, e deve bloquear tentativas de prompt injection. O que configurar?",
    a: [
      ["Bedrock Guardrails com filtros de conteúdo, denied topics, filtro de informações sensíveis (PII) e proteção contra prompt attack.", true, "Guardrails avaliam a entrada e a saída do modelo."],
      ["Temperatura 0.", false, "Torna a resposta mais determinística, mas não filtra."],
      ["Instruções no prompt de sistema apenas.", false, "Ajuda, mas pode ser contornado; não é controle confiável."],
      ["KMS na conta.", false, "Criptografia não filtra conteúdo."],
    ],
    x: "Guardrails podem bloquear ou mascarar (anonymize) PII.",
  },
  {
    id: "ia-05", d: 2, s: "Bedrock", t: "multipla",
    e: "Uma empresa quer que o tráfego para o Bedrock não passe pela internet e que só a role da aplicação invoque um modelo específico. O que fazer? (Escolha 2)",
    a: [
      ["Criar um VPC interface endpoint (PrivateLink) para bedrock-runtime.", true, "Tráfego privado dentro da AWS."],
      ["Policy da role com Allow bedrock:InvokeModel apenas na ARN do modelo escolhido.", true, "Menor privilégio por modelo."],
      ["Liberar 0.0.0.0/0 no security group.", false, "Amplia o acesso."],
      ["Usar a access key do root no código.", false, "Nunca."],
      ["Desativar o CloudTrail.", false, "Perde auditoria."],
    ],
    x: "Os prompts enviados ao Bedrock não são usados para treinar os modelos base.",
  },
];
