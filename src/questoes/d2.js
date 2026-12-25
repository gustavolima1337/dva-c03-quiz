// Domínio 2 — Segurança
export default [
  {
    id: "iam-01", d: 2, s: "IAM", t: "codigo",
    e: "Uma função Lambda de pedidos precisa ler itens, gravar novos itens, atualizar itens e fazer consultas por chave de partição na tabela DynamoDB 'Pedidos'. A equipe de segurança exige o princípio do menor privilégio. Qual statement de policy deve ser anexado à execution role?",
    a: [
      ["Allow dynamodb:GetItem, PutItem, UpdateItem e Query em arn:aws:dynamodb:REGIAO:CONTA:table/Pedidos", true, "Apenas as ações necessárias, apenas no recurso necessário."],
      ["Allow dynamodb:* em arn:aws:dynamodb:REGIAO:CONTA:table/Pedidos, restrito à tabela da função", false, "Restringe a tabela, mas inclui DeleteTable e outras ações desnecessárias."],
      ["Allow dynamodb:GetItem, PutItem, UpdateItem e Query em arn:aws:dynamodb:REGIAO:CONTA:table/*", false, "As ações estão corretas, mas valem para todas as tabelas da conta."],
      ["Allow dynamodb:Get*, Put*, Update* e Query em * com condição aws:RequestedRegion igual à REGIAO da função", false, "Curingas nas ações e no recurso: acesso amplo demais."],
    ],
    x: "Para Query em um índice secundário, inclua também table/Pedidos/index/*.",
  },
  {
    id: "iam-02", d: 2, s: "IAM", t: "conceito",
    e: "Um usuário IAM tem uma identity-based policy com Allow s3:* em todos os recursos. O bucket 'financeiro', na mesma conta, tem uma bucket policy com Deny em s3:DeleteObject para esse usuário. O usuário tenta apagar um objeto do bucket. Qual é o resultado?",
    a: [
      ["A ação é negada, porque um Deny explícito em qualquer policy prevalece sobre qualquer Allow.", true, "Ordem de avaliação: Deny explícito → Allow → Deny implícito."],
      ["A ação é permitida, porque na mesma conta a identity-based policy tem prioridade sobre a bucket policy.", false, "Não há prioridade de tipo de policy sobre um Deny explícito."],
      ["A ação é permitida, porque s3:* é mais abrangente e sobrepõe ações específicas negadas.", false, "Abrangência não importa; um Deny explícito sempre vence."],
      ["A ação é negada só se a bucket policy tiver sido criada depois da identity-based policy.", false, "A ordem de criação das policies não importa."],
    ],
    x: "Na prova: procure primeiro um Deny explícito em qualquer policy (SCP, boundary, resource, identity).",
  },
  {
    id: "iam-03", d: 2, s: "IAM", t: "conceito",
    e: "Uma empresa quer permitir que os desenvolvedores criem suas próprias roles para funções Lambda, sem depender do time de segurança. Porém, nenhuma role criada por eles pode ter mais permissões do que um conjunto máximo definido pela segurança, mesmo que o desenvolvedor anexe policies amplas. O que usar?",
    a: [
      ["Uma permissions boundary, exigida pela condição iam:PermissionsBoundary na permissão de criar roles.", true, "A permissão efetiva é a interseção entre as policies da role e a boundary."],
      ["Uma trust policy padrão em todas as roles, permitindo que só o serviço Lambda as assuma.", false, "A trust policy define quem assume a role, não o que ela pode fazer."],
      ["Uma policy gerenciada da AWS anexada a todas as roles, que substitui as policies amplas anexadas por eles.", false, "Policies se somam; anexar outra não limita as existentes."],
      ["Uma resource-based policy em cada função Lambda, limitando as ações que a role pode executar.", false, "Resource-based policy da função controla quem invoca a função."],
    ],
    x: "Uma boundary não concede nada sozinha: só limita.",
  },
  {
    id: "iam-04", d: 2, s: "IAM", t: "codigo",
    e: "Um desenvolvedor criou uma role IAM com a policy AWSLambdaBasicExecutionRole e tentou criar uma função Lambda usando essa role. A criação falha com 'The role defined for the function cannot be assumed by Lambda'. O que deve ser corrigido?",
    a: [
      ["A trust policy da role deve permitir sts:AssumeRole ao Principal {\"Service\": \"lambda.amazonaws.com\"}.", true, "A trust policy define quem pode assumir a role."],
      ["A permission policy da role deve incluir lambda:InvokeFunction no ARN da função Lambda que será criada.", false, "InvokeFunction é a ação de invocar, não de assumir a role."],
      ["A role deve ter uma permissions boundary que permita ao serviço Lambda executar sts:AssumeRole.", false, "Boundary limita permissões; não estabelece confiança."],
      ["O usuário que cria a função deve ter sts:AssumeRole na role, em vez de iam:PassRole.", false, "Para entregar a role à função o usuário precisa de iam:PassRole; o erro é a confiança."],
    ],
    x: "Execution role = trust policy (quem assume) + permission policies (o que pode fazer).",
  },
  {
    id: "iam-05", d: 2, s: "IAM", t: "conceito",
    e: "Uma aplicação rodando em instâncias EC2 de um Auto Scaling group precisa ler e gravar objetos em um bucket S3. A equipe de segurança proíbe credenciais de longo prazo e exige rotação automática das credenciais. Qual é a forma recomendada de fornecer as credenciais?",
    a: [
      ["Anexar uma IAM role por meio de um instance profile no launch template.", true, "O SDK obtém credenciais temporárias pelo IMDS, rotacionadas automaticamente."],
      ["Gravar access keys no Secrets Manager com rotação e lê-las ao iniciar a aplicação.", false, "Ainda são credenciais de usuário IAM; a role é a solução nativa."],
      ["Passar access keys como variáveis de ambiente no user data do launch template.", false, "Ficam visíveis no user data e não rotacionam."],
      ["Gravar access keys em ~/.aws/credentials na AMI usada pelo Auto Scaling group.", false, "Credenciais de longo prazo embutidas na imagem."],
    ],
    x: "O mesmo vale para ECS (task role), Lambda (execution role) e CodeBuild (service role).",
  },
  {
    id: "iam-06", d: 2, s: "IAM", t: "conceito",
    e: "Uma aplicação Python roda em uma instância EC2 que tem uma IAM role anexada. Mesmo assim, as chamadas ao S3 estão sendo feitas com as permissões de um usuário IAM antigo. Considerando a cadeia padrão de credenciais dos SDKs, qual ordem de prioridade explica o comportamento?",
    a: [
      ["Código → variáveis de ambiente → arquivo de credenciais/config → role do container ou da instância", true, "A role da instância é a última fonte; qualquer fonte anterior a sobrepõe."],
      ["Código → role do container ou da instância → variáveis de ambiente → arquivo de credenciais/config", false, "A role da instância é a última fonte da cadeia, não a segunda."],
      ["Variáveis de ambiente → código → role do container ou da instância → arquivo de credenciais/config", false, "Credenciais passadas no código têm a maior prioridade."],
      ["Arquivo de credenciais/config → variáveis de ambiente → código → role do container ou da instância", false, "Variáveis de ambiente vêm antes do arquivo de credenciais."],
    ],
    x: "Causa comum: AWS_ACCESS_KEY_ID esquecida no ambiente ou um ~/.aws/credentials na instância sobrepõe a role.",
  },
  {
    id: "sts-01", d: 2, s: "STS", t: "codigo",
    e: "Uma aplicação na conta A precisa ler relatórios em um bucket S3 da conta B. A conta B criou a role 'LeitorRelatorios', com permissão de leitura no bucket e uma trust policy que confia na conta A. A role da aplicação na conta A tem sts:AssumeRole nessa role. Qual chamada a aplicação deve fazer primeiro?",
    a: [
      ["sts.assume_role(RoleArn='arn:aws:iam::CONTA_B:role/LeitorRelatorios', RoleSessionName='rel')", true, "Retorna credenciais temporárias (AccessKeyId, SecretAccessKey, SessionToken) da role."],
      ["sts.get_session_token(SerialNumber='arn:aws:iam::CONTA_B:mfa/LeitorRelatorios', TokenCode='123456')", false, "get_session_token gera credenciais temporárias do próprio usuário, não de uma role."],
      ["sts.get_federation_token(Name='LeitorRelatorios', PolicyArns=[...])", false, "Gera credenciais para usuários federados na própria conta, não cross-account."],
      ["s3.get_object(Bucket='relatorios-conta-b', Key='...') com as credenciais da conta A", false, "Sem assumir a role, a conta B nega o acesso."],
    ],
    x: "A identidade da conta A precisa de sts:AssumeRole e a trust policy da conta B precisa confiar nela.",
  },
  {
    id: "sts-02", d: 2, s: "STS", t: "cli",
    e: "Ao tentar iniciar uma instância EC2 pela CLI, um desenvolvedor recebe UnauthorizedOperation com uma longa mensagem codificada ('Encoded authorization failure message'). Ele precisa descobrir qual permissão e qual condição causaram a negação. Qual comando deve usar?",
    a: [
      ["aws sts decode-authorization-message --encoded-message <mensagem>", true, "Decodifica o motivo; requer a permissão sts:DecodeAuthorizationMessage."],
      ["aws iam simulate-principal-policy --encoded-message <mensagem>", false, "simulate-principal-policy testa policies; não decodifica mensagens."],
      ["aws sts get-caller-identity --encoded-message <mensagem>", false, "get-caller-identity mostra a identidade ativa; não decodifica."],
      ["aws kms decrypt --ciphertext-blob <mensagem> --output text", false, "A mensagem não é um ciphertext do KMS do usuário."],
    ],
    x: "get-caller-identity é o primeiro comando quando não se sabe qual identidade está ativa.",
  },
  {
    id: "cog-01", d: 2, s: "Cognito", t: "conceito",
    e: "Um aplicativo mobile precisa permitir cadastro e login de usuários com e-mail e senha. Depois do login, o app deve enviar fotos diretamente para um bucket S3, usando credenciais AWS temporárias com permissão limitada à pasta de cada usuário. Quais componentes do Amazon Cognito devem ser usados?",
    a: [
      ["Um User Pool para autenticação e um Identity Pool para trocar o token por credenciais AWS temporárias.", true, "User Pool = quem é o usuário; Identity Pool = credenciais para acessar serviços AWS."],
      ["Um User Pool com app client e scopes personalizados para que o JWT seja aceito diretamente pelo S3.", false, "O S3 não aceita JWT do User Pool; são necessárias credenciais AWS."],
      ["Um Identity Pool com acesso não autenticado (guest) e uma role com permissão de escrita no bucket.", false, "Daria acesso a anônimos, sem cadastro nem login."],
      ["Um User Pool com grupos e uma IAM role para cada grupo, assumida pelo app com as access keys do usuário.", false, "Usuários do User Pool não têm access keys; quem troca o token é o Identity Pool."],
    ],
    x: "Pegadinha clássica: 'acessar recursos AWS diretamente do app' → Identity Pool.",
  },
  {
    id: "cog-02", d: 2, s: "Cognito", t: "conceito",
    e: "Uma API REST no API Gateway deve aceitar apenas requisições de usuários autenticados em um aplicativo que já usa um Amazon Cognito User Pool. O time quer a solução com a MENOR quantidade de código personalizado. O que deve ser configurado nos métodos da API?",
    a: [
      ["Um Cognito User Pool authorizer que valida o JWT enviado no header Authorization.", true, "Validação nativa do token, sem código."],
      ["Um Lambda authorizer do tipo token que valida a assinatura do JWT do User Pool.", false, "Funciona, mas exige escrever e manter código."],
      ["IAM authorization, com o app assinando as requisições com SigV4 após o login.", false, "Exigiria obter credenciais AWS no cliente; mais complexo."],
      ["Uma API key em um usage plan, entregue ao app logo depois do login de cada usuário.", false, "API key não identifica nem autentica o usuário."],
    ],
    x: "Lambda authorizer é para tokens de terceiros ou lógica personalizada (token ou request based).",
  },
  {
    id: "cog-03", d: 2, s: "Cognito", t: "conceito",
    e: "Após o login em um Amazon Cognito User Pool, o aplicativo recebe três tokens. A API de backend usa scopes OAuth personalizados (por exemplo, pedidos/leitura) para decidir o que cada cliente pode fazer. Qual token o app deve enviar à API?",
    a: [
      ["O access token, que contém os scopes e os grupos do usuário.", true, "O access token é feito para autorizar chamadas a APIs."],
      ["O ID token, que contém os claims de identidade do usuário.", false, "O ID token traz nome, e-mail etc. para o cliente, sem scopes."],
      ["O refresh token, que é válido por mais tempo que os outros.", false, "O refresh token serve só para obter novos tokens."],
      ["O session token, obtido do STS depois de trocar os tokens.", false, "Faz parte das credenciais AWS, não do fluxo OAuth."],
    ],
    x: "OIDC: ID token = quem é. OAuth: access token = o que pode acessar.",
  },
  {
    id: "kms-01", d: 2, s: "KMS", t: "conceito",
    e: "Um desenvolvedor precisa criptografar arquivos de cerca de 50 MB com uma chave gerenciada pelo cliente no AWS KMS antes de gravá-los em um sistema de arquivos. Ao chamar kms:Encrypt passando o arquivo inteiro, a chamada falha. Qual é a causa e a abordagem correta?",
    a: [
      ["Encrypt aceita no máximo 4 KB; usar envelope encryption com GenerateDataKey.", true, "A data key cifra o arquivo localmente; a chave KMS cifra só a data key."],
      ["Encrypt só aceita chaves gerenciadas pela AWS; trocar para uma chave aws/s3.", false, "Encrypt funciona com chaves gerenciadas pelo cliente."],
      ["Encrypt exige upload prévio no S3; gravar o arquivo no bucket e usar SSE-KMS.", false, "O KMS não exige S3; SSE-KMS seria outra solução, não a causa."],
      ["Encrypt tem limite de 10 MB; dividir o arquivo em partes e cifrar cada uma.", false, "O limite é 4 KB; dividir em milhares de chamadas não é a prática."],
    ],
    x: "O AWS Encryption SDK faz o envelope encryption automaticamente.",
  },
  {
    id: "kms-02", d: 2, s: "KMS", t: "ordem",
    e: "Uma aplicação implementa envelope encryption com o AWS KMS para criptografar arquivos grandes antes de armazená-los. Qual é a sequência correta de passos para CRIPTOGRAFAR um arquivo?",
    a: [
      ["GenerateDataKey → cifrar o arquivo com a chave em texto puro → descartar essa chave → guardar a chave cifrada com o arquivo", true, "Na leitura: Decrypt da chave cifrada → decifrar o arquivo localmente."],
      ["GenerateDataKey → cifrar o arquivo com a chave cifrada → guardar a chave em texto puro junto ao arquivo para a leitura posterior", false, "O arquivo é cifrado com a chave em texto puro, e ela nunca é armazenada."],
      ["GenerateDataKey → enviar o arquivo ao KMS com a data key → guardar o ciphertext retornado e descartar a data key", false, "O arquivo nunca é enviado ao KMS; a cifragem é local."],
      ["CreateKey para o arquivo → Encrypt da chave nova → cifrar o arquivo com a chave → agendar a exclusão da chave", false, "Criar uma chave KMS por arquivo é caro e desnecessário."],
    ],
    x: "Nunca grave a data key em texto puro em disco ou em logs.",
  },
  {
    id: "kms-03", d: 2, s: "KMS", t: "erro",
    e: "Uma função Lambda lê objetos de um bucket S3 criptografado com SSE-KMS usando uma chave gerenciada pelo cliente. A execution role tem s3:GetObject no bucket, mas as leituras retornam AccessDenied. Objetos de outro bucket com SSE-S3 são lidos normalmente. O que falta?",
    a: [
      ["Permissão kms:Decrypt na chave, na role e permitida pela key policy.", true, "Ler um objeto SSE-KMS exige decifrar a data key com a chave KMS."],
      ["Permissão kms:GenerateDataKey na chave, concedida na execution role.", false, "GenerateDataKey é necessário para gravar, não para ler."],
      ["Permissão s3:ListBucket no bucket, para localizar o objeto cifrado.", false, "ListBucket afeta listagens, não a leitura de um objeto cifrado."],
      ["Permissão kms:CreateGrant em todas as chaves da conta para a role.", false, "Excessivo e não é a permissão que falta."],
    ],
    x: "Para gravar com SSE-KMS: kms:GenerateDataKey. Volume alto pode bater cota do KMS; S3 Bucket Keys reduz as chamadas.",
  },
  {
    id: "kms-04", d: 2, s: "S3", t: "conceito",
    e: "Uma auditoria exige que todos os uploads para um bucket S3 usem criptografia do lado do servidor com o AWS KMS (SSE-KMS). Requisições de upload que pedirem outro tipo de criptografia devem ser rejeitadas. Como garantir o requisito?",
    a: [
      ["Bucket policy com Deny em s3:PutObject quando s3:x-amz-server-side-encryption for diferente de aws:kms.", true, "Rejeita uploads que pedem outro tipo de criptografia."],
      ["Criptografia padrão do bucket com SSE-S3, que criptografa os objetos automaticamente com chaves do AWS KMS.", false, "SSE-S3 usa chaves gerenciadas pelo S3, não pelo KMS."],
      ["Bucket policy com Deny em s3:PutObject quando aws:SecureTransport for igual a false.", false, "Exige HTTPS, mas não o tipo de criptografia."],
      ["Key policy da chave KMS com Deny em kms:Encrypt para requisições vindas de fora do S3.", false, "Não impede uploads com outros tipos de criptografia."],
    ],
    x: "Hoje a criptografia padrão também pode ser SSE-KMS; a bucket policy garante que nenhum upload peça outro tipo.",
  },
  {
    id: "sec-01", d: 2, s: "Secrets Manager", t: "conceito",
    e: "Uma aplicação conecta-se a um banco Amazon RDS for MySQL. A política de segurança exige que a senha do banco seja trocada automaticamente a cada 30 dias, sem alterações no código ou no deploy da aplicação a cada troca. Qual solução atende com o MENOR esforço?",
    a: [
      ["Guardar a senha no Secrets Manager com rotação automática a cada 30 dias.", true, "Rotação nativa para RDS, com função Lambda de rotação gerenciada."],
      ["Guardar a senha no Parameter Store como SecureString com uma política de expiração.", false, "Parameter Store não rotaciona a senha no banco; a expiração só notifica."],
      ["Ativar a rotação automática da chave KMS usada para cifrar a senha do banco.", false, "Rotaciona a chave de criptografia, não a senha do banco."],
      ["Guardar a senha em uma variável de ambiente cifrada e atualizá-la com um EventBridge.", false, "Exige atualizar a configuração da aplicação a cada troca."],
    ],
    x: "Parameter Store: configs e segredos simples, camada padrão sem custo. Secrets Manager: rotação e cobrança por segredo.",
  },
  {
    id: "sec-02", d: 2, s: "Secrets Manager", t: "codigo",
    e: "Uma função Lambda de alto volume busca a credencial do banco no Secrets Manager em toda invocação, como no código abaixo. A latência média e o custo com chamadas de API subiram. A senha é rotacionada a cada 30 dias. Qual melhoria atende?",
    c: `def handler(event, context):
    sm = boto3.client("secretsmanager")
    segredo = sm.get_secret_value(SecretId="prod/db")["SecretString"]
    ...`,
    a: [
      ["Criar o cliente fora do handler e manter o segredo em cache com um TTL curto.", true, "Reaproveita o valor entre invocações e ainda pega a nova senha após a rotação."],
      ["Mover o segredo para uma variável de ambiente da função, cifrada com KMS.", false, "Exigiria atualizar a função a cada rotação."],
      ["Aumentar a memória da função para reduzir o tempo de cada chamada ao serviço.", false, "Não reduz o número de chamadas de API."],
      ["Trocar para ssm.get_parameter com WithDecryption=False para evitar o KMS.", false, "Muda de serviço e retornaria o valor ainda cifrado."],
    ],
    x: "Alternativa sem código de cache: AWS Parameters and Secrets Lambda Extension.",
  },
  {
    id: "sec-03", d: 2, s: "SSM Parameter Store", t: "cli",
    e: "Uma senha foi armazenada no Systems Manager Parameter Store como SecureString, no caminho /app/prod/db-senha. Um script de deploy precisa obter o valor já decifrado pela AWS CLI. Qual comando deve ser usado?",
    a: [
      ["aws ssm get-parameter --name /app/prod/db-senha --with-decryption", true, "Também exige kms:Decrypt na chave usada pelo parâmetro."],
      ["aws ssm get-parameter --name /app/prod/db-senha --decrypt true", false, "A flag --decrypt não existe."],
      ["aws ssm get-parameter --name /app/prod/db-senha --type SecureString", false, "--type é usado ao gravar (put-parameter), não ao ler."],
      ["aws kms decrypt --key-id alias/aws/ssm --parameter /app/prod/db-senha", false, "O KMS não lê parâmetros do SSM."],
    ],
    x: "get-parameters-by-path --recursive --with-decryption lê uma hierarquia inteira (ex.: /app/prod/).",
  },
  {
    id: "sec-04", d: 2, s: "CloudFormation", t: "codigo",
    e: "Um template CloudFormation cria uma instância RDS e precisa definir a senha mestre usando um valor já armazenado no Secrets Manager, no segredo prod/db, chave senha. A senha não pode aparecer no template nem nos parâmetros da stack. Qual sintaxe deve ser usada na propriedade MasterUserPassword?",
    a: [
      ["{{resolve:secretsmanager:prod/db:SecretString:senha}}", true, "Dynamic reference resolvida no deploy, sem expor o valor."],
      ["{{resolve:ssm-secure:prod/db:SecretString:senha}}", false, "ssm-secure resolve parâmetros SecureString do Parameter Store."],
      ["!Sub '{{secretsmanager:prod/db:SecretString:senha}}'", false, "Falta o prefixo resolve: o texto seria usado literalmente como senha."],
      ["!ImportValue prod-db-senha", false, "Importa outputs de outra stack, não segredos."],
    ],
    x: "Para Parameter Store: {{resolve:ssm:/caminho}} e {{resolve:ssm-secure:/caminho}}.",
  },
  {
    id: "sec-05", d: 2, s: "EC2", t: "cli",
    e: "Uma instância EC2 foi configurada com IMDSv2 obrigatório. Um script precisa ler o ID da instância pelo serviço de metadados. A primeira linha já obtém o token de sessão. O que deve substituir ??? na segunda chamada?",
    c: `TOKEN=$(curl -s -X PUT "http://169.254.169.254/latest/api/token" \\
  -H "X-aws-ec2-metadata-token-ttl-seconds: 21600")
curl -s ??? http://169.254.169.254/latest/meta-data/instance-id`,
    a: [
      ["-H \"X-aws-ec2-metadata-token: $TOKEN\"", true, "IMDSv2 exige o token de sessão nesse header em cada requisição."],
      ["-H \"Authorization: Bearer $TOKEN\"", false, "O IMDS não usa o header Authorization."],
      ["-X PUT -H \"X-aws-ec2-metadata-token-ttl-seconds: $TOKEN\"", false, "Esse header define a validade ao criar o token, não o envia."],
      ["-H \"X-Amz-Security-Token: $TOKEN\"", false, "Header usado com credenciais temporárias em APIs da AWS, não no IMDS."],
    ],
    x: "IMDSv2 protege contra SSRF. O IP do metadata é 169.254.169.254.",
  },
  {
    id: "sec-06", d: 2, s: "CloudFront", t: "conceito",
    e: "Uma plataforma de cursos distribui vídeos pelo CloudFront. Apenas assinantes podem acessar a área premium, que tem centenas de vídeos. O time quer controlar o acesso a todos esses arquivos sem alterar as URLs existentes nos players e nas páginas. O que deve ser usado?",
    a: [
      ["CloudFront signed cookies", true, "Um cookie assinado autoriza o acesso a vários arquivos sem mudar as URLs."],
      ["CloudFront signed URLs", false, "Funcionam, mas exigem gerar e trocar a URL de cada vídeo."],
      ["S3 presigned URLs", false, "Dão acesso direto ao S3, sem passar pelo CloudFront, e mudam as URLs."],
      ["Origin Access Control", false, "Restringe o bucket ao CloudFront, mas não identifica assinantes."],
    ],
    x: "Para o bucket só aceitar o CloudFront: Origin Access Control (OAC) + bucket policy.",
  },
  {
    id: "ia-04", d: 2, s: "Bedrock", t: "conceito",
    e: "Uma empresa criou um chatbot com o Amazon Bedrock. Ele não pode revelar CPFs presentes nos documentos, não pode falar sobre concorrentes e deve resistir a tentativas de prompt injection dos usuários. O time quer controles aplicados de forma consistente na entrada e na saída do modelo. O que configurar?",
    a: [
      ["Bedrock Guardrails com denied topics, filtro de PII e proteção contra prompt attacks.", true, "Guardrails avaliam a entrada e a saída do modelo de forma consistente."],
      ["Instruções detalhadas no prompt de sistema proibindo CPFs, concorrentes e injeções.", false, "Ajuda, mas pode ser contornado; não é um controle confiável."],
      ["Temperatura 0 e top-p baixo para que o modelo siga as regras de forma determinística.", false, "Reduz a variação das respostas, mas não filtra conteúdo."],
      ["Criptografia com chave KMS gerenciada pelo cliente nas invocações e nos logs do modelo.", false, "Criptografia protege dados, mas não filtra o conteúdo gerado."],
    ],
    x: "Guardrails podem bloquear ou mascarar (anonymize) PII.",
  },
  {
    id: "ia-05", d: 2, s: "Bedrock", t: "multipla",
    e: "Uma aplicação em subnets privadas de uma VPC chama o Amazon Bedrock. A empresa exige que esse tráfego não passe pela internet e que a role da aplicação possa invocar apenas um modelo específico aprovado pelo time de segurança. Quais ações atendem aos requisitos? (Escolha 2)",
    a: [
      ["Criar um VPC interface endpoint (PrivateLink) para o serviço bedrock-runtime.", true, "O tráfego fica na rede da AWS, sem internet."],
      ["Restringir a policy da role a bedrock:InvokeModel apenas no ARN do modelo aprovado.", true, "Menor privilégio por modelo."],
      ["Criar um VPC gateway endpoint para o Bedrock e associá-lo às route tables privadas.", false, "Gateway endpoints existem só para S3 e DynamoDB."],
      ["Colocar um NAT Gateway nas subnets privadas para acessar o endpoint público do Bedrock.", false, "O tráfego sairia pela internet."],
      ["Conceder bedrock:* na role e usar Guardrails para bloquear os modelos não aprovados.", false, "Guardrails filtram conteúdo; não restringem quais modelos a role invoca."],
    ],
    x: "Os prompts enviados ao Bedrock não são usados para treinar os modelos base.",
  },
];
