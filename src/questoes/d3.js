// Domínio 3 — Implantação (deploy, CI/CD, IaC)
export default [
  {
    id: "cb-01", d: 3, s: "CodeBuild", t: "codigo",
    e: "Um projeto Python usa o CodeBuild como estágio de build no CodePipeline. O time quer que os testes unitários rodem em todo build e que uma falha nos testes interrompa o build, impedindo que o artefato siga para o deploy. Em qual fase do buildspec.yml o comando pytest deve ficar?",
    c: `version: 0.2
phases:
  install:
    runtime-versions:
      python: 3.12
    commands:
      - pip install -r requirements.txt
  ???:
    commands:
      - pytest
artifacts:
  files:
    - '**/*'`,
    a: [
      ["build, pois um comando com código de saída diferente de zero marca a fase como falha.", true, "Ordem: install → pre_build → build → post_build. Falha no build impede o artefato de seguir."],
      ["post_build, pois essa fase só é executada quando a fase build termina com sucesso.", false, "post_build roda mesmo se o build falhar; não é a garantia pedida."],
      ["finally, pois os comandos dessa seção sempre rodam e interrompem o build quando falham.", false, "finally é um bloco opcional de limpeza dentro de uma fase, não uma fase de testes."],
      ["artifacts, pois os testes devem validar os arquivos antes de eles serem empacotados.", false, "artifacts declara a saída do build; não executa comandos."],
    ],
    x: "Segredos no buildspec: env.secrets-manager ou env.parameter-store, nunca em texto puro.",
  },
  {
    id: "cb-02", d: 3, s: "CodeBuild", t: "conceito",
    e: "Um projeto Node.js no CodeBuild leva 12 minutos por build, sendo 8 minutos apenas baixando as mesmas dependências do npm a cada execução. O time quer reduzir o tempo de build sem mudar a ferramenta de CI. O que deve ser configurado?",
    a: [
      ["Cache do CodeBuild (S3 ou local) com o diretório de dependências em cache.paths no buildspec.", true, "As dependências são reaproveitadas entre builds."],
      ["Um tipo de computação maior no projeto, pois o download do npm usa principalmente a CPU.", false, "O gargalo é rede e repetição de downloads; mais CPU quase não ajuda."],
      ["A fase pre_build com npm ci, que reaproveita automaticamente os pacotes do build anterior.", false, "npm ci não reaproveita nada entre builds sem um cache configurado."],
      ["Um timeout maior no projeto para evitar que o download das dependências seja interrompido.", false, "O build continuaria igualmente lento."],
    ],
    x: "Para depurar o buildspec localmente: CodeBuild local agent com Docker.",
  },
  {
    id: "cd-01", d: 3, s: "CodeDeploy", t: "ordem",
    e: "Um time usa o CodeDeploy para fazer deploy in-place em instâncias EC2 e quer executar scripts próprios em cada etapa: parar o serviço, preparar o diretório, configurar a aplicação, subir o serviço e validar com um health check. Em qual ordem os hooks do appspec.yml são executados?",
    a: [
      ["ApplicationStop → BeforeInstall → AfterInstall → ApplicationStart → ValidateService", true, "DownloadBundle e Install são etapas internas entre ApplicationStop e AfterInstall."],
      ["BeforeInstall → ApplicationStop → AfterInstall → ApplicationStart → ValidateService", false, "A aplicação antiga é parada antes da preparação da instalação."],
      ["ApplicationStop → BeforeInstall → ApplicationStart → AfterInstall → ValidateService", false, "A aplicação só sobe depois que a instalação foi configurada (AfterInstall)."],
      ["BeforeAllowTraffic → ApplicationStop → AfterInstall → ApplicationStart → AfterAllowTraffic", false, "BeforeAllowTraffic/AfterAllowTraffic são hooks de deploys de Lambda e ECS."],
    ],
    x: "Em Lambda e ECS, os hooks do appspec são BeforeAllowTraffic e AfterAllowTraffic.",
  },
  {
    id: "cd-02", d: 3, s: "CodeDeploy", t: "conceito",
    e: "Uma função Lambda é implantada pelo CodeDeploy usando um alias. A nova versão deve receber 10% do tráfego por 5 minutos e, se nenhum alarme do CloudWatch disparar nesse período, passar a receber 100% de uma só vez. Qual deployment configuration atende?",
    a: [
      ["LambdaCanary10Percent5Minutes", true, "Canary = dois passos: 10% e, depois do intervalo, 100%."],
      ["LambdaLinear10PercentEvery5Minutes", false, "Linear aumenta 10% a cada 5 minutos até chegar a 100%."],
      ["LambdaAllAtOnceWithAlarm5Minutes", false, "Não existe; AllAtOnce troca 100% imediatamente."],
      ["CodeDeployDefault.HalfAtATime", false, "Configuração de deploys em EC2/on-premises."],
    ],
    x: "Associe alarmes do CloudWatch ao deployment group para rollback automático.",
  },
  {
    id: "cd-03", d: 3, s: "CodeDeploy", t: "codigo",
    e: "Um desenvolvedor precisa escrever o arquivo appspec.yml para o CodeDeploy deslocar o tráfego de um alias de uma função Lambda da versão atual para uma nova versão, executando uma função de validação antes de liberar o tráfego. Qual estrutura de appspec é válida?",
    a: [
      ["version: 0.0 / Resources: função com Name, Alias, CurrentVersion e TargetVersion / Hooks: BeforeAllowTraffic", true, "Deploys de Lambda usam Resources com alias e versões, e hooks de tráfego."],
      ["version: 0.0 / os: linux / files: source e destination / Hooks: BeforeInstall e ValidateService", false, "Formato de deploys em EC2/on-premises."],
      ["version: 0.2 / phases: install, build e post_build / artifacts com a versão nova e o alias da função", false, "Formato de buildspec do CodeBuild."],
      ["version: 0.0 / Resources: AWS::ECS::Service com TaskDefinition e LoadBalancerInfo / Hooks: BeforeAllowTraffic", false, "Formato de deploys de ECS."],
    ],
    x: "EC2: files + hooks de ciclo de vida. Lambda/ECS: Resources + hooks de tráfego.",
  },
  {
    id: "cd-04", d: 3, s: "CodeDeploy", t: "erro",
    e: "Um deployment do CodeDeploy para um grupo de instâncias EC2 falha logo no início, com as instâncias sem nenhum evento de ciclo de vida registrado. Na instância, o comando de status mostra que o CodeDeploy agent não está em execução. O que o desenvolvedor deve fazer?",
    a: [
      ["Instalar ou iniciar o CodeDeploy agent e garantir que o instance profile permita ler o bundle no S3.", true, "Sem agente ativo, a instância não recebe os comandos do deploy."],
      ["Aumentar a capacidade desejada do Auto Scaling group para que novas instâncias recebam o deploy.", false, "Novas instâncias teriam o mesmo problema se o agente não estiver instalado."],
      ["Adicionar à role de serviço do CodeDeploy permissão ssm:SendCommand para iniciar o agente.", false, "O CodeDeploy não inicia o agente via SSM por conta própria."],
      ["Mover o bucket com o bundle para us-east-1, região exigida pelo CodeDeploy agent.", false, "O bucket deve estar na mesma região do deploy, não obrigatoriamente em us-east-1."],
    ],
    x: "Log do agente: /var/log/aws/codedeploy-agent/codedeploy-agent.log.",
  },
  {
    id: "cp-01", d: 3, s: "CodePipeline", t: "conceito",
    e: "Um pipeline no CodePipeline tem os estágios Source, Build, Staging e Production. A empresa exige que um gerente revise o ambiente de staging e autorize explicitamente cada liberação para produção, com registro de quem aprovou. Qual é a solução com MENOR esforço?",
    a: [
      ["Adicionar uma ação Manual approval, com notificação SNS, antes do estágio Production.", true, "O pipeline aguarda a aprovação ou rejeição, que fica registrada."],
      ["Desativar a transição para Production e pedir ao gerente que a reative a cada liberação.", false, "Funciona, mas não é o recurso próprio e não registra a aprovação."],
      ["Adicionar um comando sleep de 24 horas no buildspec para dar tempo à revisão do gerente.", false, "Gasta tempo de build e não registra nenhuma aprovação."],
      ["Criar um segundo pipeline para Production que o gerente dispara manualmente no console.", false, "Mais complexo e sem um registro de aprovação no fluxo."],
    ],
    x: "A ação de aprovação pode incluir uma URL para revisão e permite comentários.",
  },
  {
    id: "cfn-01", d: 3, s: "CloudFormation", t: "codigo",
    e: "Um template CloudFormation cria um bucket S3 cujo nome deve ser formado pelo nome da stack seguido de '-dados'. O ARN do bucket precisa ser usado por outra stack, mantida por outro time, sem copiar valores manualmente. Quais funções e seções devem ser usadas?",
    a: [
      ["!Sub '${AWS::StackName}-dados' no nome; Outputs com Export, lido na outra stack com !ImportValue.", true, "Sub monta strings com pseudoparâmetros; Export/ImportValue ligam stacks."],
      ["!Ref AWS::StackName no nome; na outra stack, !GetAtt NomeDaStack.Bucket.Arn para obter o ARN.", false, "GetAtt só lê atributos de recursos do mesmo template."],
      ["!Join no nome; Outputs com Export, lido na outra stack com !Ref NomeDoExport.", false, "Ref não importa outputs de outra stack; o certo é ImportValue."],
      ["!Sub no nome; um parâmetro na outra stack com o ARN do bucket como valor Default.", false, "Copiar o ARN fixo no Default acopla valores manualmente."],
    ],
    x: "Um output exportado não pode ser apagado nem alterado enquanto outra stack o importa.",
  },
  {
    id: "cfn-02", d: 3, s: "CloudFormation", t: "conceito",
    e: "Uma stack CloudFormation de um ambiente temporário inclui uma instância RDS. Quando a stack for apagada ao final do projeto, a empresa quer remover a instância, mas manter um backup final dos dados para consulta futura. O que deve ser definido no recurso do banco?",
    a: [
      ["DeletionPolicy: Snapshot", true, "Gera um snapshot final antes de remover a instância."],
      ["DeletionPolicy: Retain", false, "Mantém a instância rodando (e cobrando) fora da stack."],
      ["UpdateReplacePolicy: Snapshot", false, "Atua na substituição durante um update, não na exclusão."],
      ["DependsOn: BackupVault", false, "Controla apenas a ordem de criação dos recursos."],
    ],
    x: "Retain mantém o recurso. Termination protection impede apagar a stack inteira.",
  },
  {
    id: "cfn-03", d: 3, s: "CloudFormation", t: "erro",
    e: "Um desenvolvedor executa aws cloudformation deploy com um template que cria IAM roles com a propriedade RoleName definida. O deploy falha imediatamente com InsufficientCapabilitiesException, embora o usuário tenha permissões de administrador. Qual é a correção?",
    a: [
      ["Adicionar --capabilities CAPABILITY_NAMED_IAM ao comando de deploy.", true, "Reconhece explicitamente que o template cria recursos IAM com nome personalizado."],
      ["Adicionar --capabilities CAPABILITY_IAM ao comando de deploy.", false, "CAPABILITY_IAM não basta quando as roles têm nome personalizado."],
      ["Adicionar --capabilities CAPABILITY_AUTO_EXPAND ao comando de deploy.", false, "Essa capability é para macros e transforms, como o SAM."],
      ["Adicionar --role-arn com uma role de serviço que tenha AdministratorAccess.", false, "Não é falta de permissão, e sim de reconhecimento explícito."],
    ],
    x: "O SAM normalmente pede CAPABILITY_IAM e CAPABILITY_AUTO_EXPAND.",
  },
  {
    id: "cfn-04", d: 3, s: "CloudFormation", t: "conceito",
    e: "Antes de aplicar uma alteração em um template de uma stack de produção, o time quer saber exatamente quais recursos serão adicionados, modificados ou removidos e se algum deles será substituído (com troca do ID físico). O que deve ser usado?",
    a: [
      ["Um change set: criar, revisar as mudanças e só então executar.", true, "Mostra Add/Modify/Remove e indica se haverá Replacement."],
      ["Drift detection na stack antes de enviar o novo template.", false, "Mostra mudanças feitas fora do CloudFormation, não o efeito do update."],
      ["Uma stack policy que liste os recursos que podem ser trocados.", false, "Protege recursos contra updates, mas não pré-visualiza mudanças."],
      ["O comando validate-template com o template novo antes do update.", false, "Só valida a sintaxe; não compara com a stack implantada."],
    ],
    x: "Drift = alguém mudou na mão. Change set = o que o meu update vai mudar.",
  },
  {
    id: "sam-01", d: 3, s: "SAM", t: "cli",
    e: "Um desenvolvedor criou uma aplicação serverless com o AWS SAM. Ele quer compilar o projeto, testar uma função localmente com um evento de exemplo e, em seguida, fazer o primeiro deploy respondendo às perguntas de configuração e salvando as respostas para os próximos deploys. Qual sequência de comandos atende?",
    a: [
      ["sam build → sam local invoke MinhaFn -e evento.json → sam deploy --guided", true, "--guided pergunta as configurações e grava o samconfig.toml."],
      ["sam init → sam local invoke MinhaFn -e evento.json → sam publish --guided", false, "sam publish envia ao Serverless Application Repository e não tem --guided."],
      ["sam build → sam local start-lambda -e evento.json → sam sync --watch", false, "sync --watch é para desenvolvimento contínuo, não salva as respostas de deploy."],
      ["sam package → sam local invoke MinhaFn -e evento.json → sam deploy --no-prompt", false, "--no-prompt não faz perguntas; o primeiro deploy pede --guided."],
    ],
    x: "sam local start-api sobe uma API local; sam logs e sam sync ajudam no ciclo de desenvolvimento.",
  },
  {
    id: "sam-02", d: 3, s: "SAM", t: "codigo",
    e: "Um desenvolvedor tem um template CloudFormation e quer passar a usar tipos simplificados como AWS::Serverless::Function e AWS::Serverless::Api no mesmo arquivo. Qual linha precisa ser adicionada ao template?",
    a: [
      ["Transform: AWS::Serverless-2016-10-31", true, "Habilita os recursos AWS::Serverless::*, expandidos no deploy."],
      ["AWSTemplateFormatVersion: Serverless-2016-10-31", false, "AWSTemplateFormatVersion só aceita '2010-09-09'."],
      ["Transform: AWS::Include::Serverless", false, "AWS::Include insere trechos de outro arquivo; não ativa o SAM."],
      ["Metadata: AWS::ServerlessRepo::Application", false, "Metadados para publicar no SAR; não ativam o SAM."],
    ],
    x: "Atalhos SAM: Function, Api, HttpApi, SimpleTable, LayerVersion, StateMachine.",
  },
  {
    id: "sam-03", d: 3, s: "SAM", t: "conceito",
    e: "Um time usa um template SAM para implantar uma função Lambda crítica. Eles querem que cada deploy envie 10% do tráfego para a nova versão por 5 minutos e faça rollback automático se um alarme do CloudWatch disparar, sem configurar o CodeDeploy manualmente. O que adicionar à função no template?",
    a: [
      ["AutoPublishAlias e DeploymentPreference com Type: Canary10Percent5Minutes e Alarms.", true, "O SAM cria a aplicação e o deployment group do CodeDeploy por trás."],
      ["AutoPublishAlias e ProvisionedConcurrencyConfig com 10% das execuções na nova versão.", false, "Provisioned concurrency pré-aquece ambientes; não divide tráfego."],
      ["Um recurso AWS::Lambda::Alias com RoutingConfig de 10% e um alarme que chame a API.", false, "Divide o tráfego, mas sem promoção nem rollback automáticos."],
      ["DeploymentPreference com Type: Linear10PercentEvery5Minutes, sem AutoPublishAlias.", false, "DeploymentPreference exige AutoPublishAlias, e linear não é o padrão pedido."],
    ],
    x: "Hooks PreTraffic/PostTraffic são funções Lambda de validação executadas pelo CodeDeploy.",
  },
  {
    id: "cdk-01", d: 3, s: "CDK", t: "cli",
    e: "Um desenvolvedor vai usar o AWS CDK pela primeira vez em uma nova conta e região. Ao executar cdk deploy, a operação falha informando que os recursos de suporte do CDK, como o bucket de assets e as roles de deploy, não foram encontrados. Qual comando resolve?",
    a: [
      ["cdk bootstrap", true, "Cria a stack CDKToolkit com bucket de assets, repositório ECR e roles."],
      ["cdk synth --all", false, "Só gera os templates CloudFormation localmente."],
      ["cdk init app", false, "Cria a estrutura de um projeto local novo."],
      ["cdk doctor", false, "Mostra informações do ambiente; não cria recursos."],
    ],
    x: "Fluxo: init → (bootstrap uma vez por conta/região) → synth/diff → deploy → destroy.",
  },
  {
    id: "cdk-02", d: 3, s: "CDK", t: "conceito",
    e: "Em um app CDK, o desenvolvedor chama bucket.grant_read(minha_funcao) e o CDK adiciona automaticamente a policy IAM correta à role da função, com valores padrão seguros. Como se chama esse nível de construct?",
    a: [
      ["L2, construct de alto nível com padrões e métodos auxiliares.", true, "L1 = CfnXxx (mapeamento direto do CloudFormation); L3 = patterns."],
      ["L1, construct gerado a partir da especificação do CloudFormation.", false, "L1 (CfnBucket) não oferece métodos como grant_read."],
      ["L3, construct que representa um único recurso com padrões.", false, "L3 (patterns) combina vários recursos em uma arquitetura."],
      ["Aspect, construct aplicado a todos os recursos de um escopo.", false, "Aspects inspecionam ou alteram constructs; não são um nível."],
    ],
    x: "Na prova: 'menos código e boas práticas embutidas' → L2/L3.",
  },
  {
    id: "eb-dep-01", d: 3, s: "Elastic Beanstalk", t: "conceito",
    e: "Uma aplicação em produção no Elastic Beanstalk precisa ser atualizada sem nenhuma redução de capacidade durante o deploy. Se a nova versão apresentar falhas, o rollback deve ser rápido e não pode afetar as instâncias atuais. Não se deseja criar um segundo ambiente. Qual política de deploy atende?",
    a: [
      ["Immutable", true, "Sobe instâncias novas em um ASG temporário; o rollback é apagar as novas."],
      ["Rolling", false, "Atualiza em lotes e reduz a capacidade durante o deploy."],
      ["Rolling with additional batch", false, "Mantém a capacidade, mas atualiza as instâncias existentes; o rollback é lento."],
      ["All at once", false, "Atualiza todas as instâncias juntas e causa indisponibilidade."],
    ],
    x: "Blue/green no Beanstalk = outro ambiente + swap de URL (CNAME). Traffic splitting = canary dentro do ambiente.",
  },
  {
    id: "eb-dep-02", d: 3, s: "Elastic Beanstalk", t: "codigo",
    e: "Uma aplicação no Elastic Beanstalk precisa instalar um pacote do sistema operacional e definir opções do ambiente, como o tipo de instância e variáveis de ambiente. O time quer que essas configurações sejam versionadas junto com o código e aplicadas a cada deploy. Onde colocá-las?",
    a: [
      ["Em arquivos .config (YAML ou JSON) dentro da pasta .ebextensions na raiz do pacote.", true, "São lidos e aplicados durante o deploy."],
      ["Em um arquivo appspec.yml na raiz do pacote, com hooks BeforeInstall e AfterInstall.", false, "appspec.yml é lido pelo CodeDeploy, não pelo Beanstalk."],
      ["Em um arquivo buildspec.yml na raiz do pacote, com os comandos na fase install.", false, "buildspec.yml é lido pelo CodeBuild."],
      ["Em um arquivo cron.yaml na raiz do pacote, com as opções de ambiente em cada entrada.", false, "cron.yaml agenda tarefas em worker environments."],
    ],
    x: "Para tarefas periódicas em worker environments: cron.yaml.",
  },
  {
    id: "ecs-01", d: 3, s: "ECS", t: "conceito",
    e: "Uma task no ECS com Fargate não inicia e mostra o erro CannotPullContainerError ao tentar baixar a imagem de um repositório privado no ECR. Além disso, nenhum log da task chega ao CloudWatch Logs. O código da aplicação não acessa nenhum outro serviço AWS. Qual role deve ser ajustada?",
    a: [
      ["A task execution role, usada pelo agente para baixar a imagem e enviar logs.", true, "Precisa de permissões como as da policy AmazonECSTaskExecutionRolePolicy."],
      ["A task role, usada pelos containers da task para acessar outros serviços AWS.", false, "A task role dá permissões ao código da aplicação (ex.: S3, DynamoDB)."],
      ["A service-linked role do ECS, que o desenvolvedor deve editar com as permissões.", false, "Service-linked roles são gerenciadas pela AWS e não são editáveis."],
      ["A role do Auto Scaling do serviço, que inicia as tasks e baixa as imagens do ECR.", false, "O Auto Scaling ajusta a quantidade de tasks; não baixa imagens."],
    ],
    x: "Execution role = infraestrutura (pull e logs). Task role = aplicação.",
  },
  {
    id: "ecr-01", d: 3, s: "ECR", t: "cli",
    e: "Um pipeline precisa enviar uma imagem Docker para um repositório privado no Amazon ECR usando a AWS CLI v2. O comando docker push falha com 'no basic auth credentials'. Qual comando autentica o Docker no registro do ECR?",
    a: [
      ["aws ecr get-login-password | docker login --username AWS --password-stdin CONTA.dkr.ecr.REGIAO.amazonaws.com", true, "Gera um token válido por 12 horas e o passa ao docker login."],
      ["aws ecr get-login --no-include-email --region REGIAO | docker login CONTA.dkr.ecr.REGIAO.amazonaws.com", false, "get-login existia na CLI v1 e foi removido na v2."],
      ["aws ecr get-authorization-token | docker login --username root --password-stdin public.ecr.aws", false, "Usuário e endpoint errados: o usuário é AWS e o registro é o privado da conta."],
      ["aws sts get-session-token | docker login --username AWS --password-stdin CONTA.dkr.ecr.REGIAO.amazonaws.com", false, "Credenciais do STS não são aceitas como senha do registro."],
    ],
    x: "Depois: docker tag img CONTA.dkr.ecr.REGIAO.amazonaws.com/repo:tag e docker push.",
  },
  {
    id: "amp-01", d: 3, s: "Amplify", t: "conceito",
    e: "Um time front-end desenvolve uma aplicação React com o código no GitHub. Eles querem deploy automático a cada push na branch principal, ambientes de preview para cada pull request e domínio personalizado com HTTPS, sem montar e manter um pipeline de CI/CD. Qual serviço atende com o MENOR esforço?",
    a: [
      ["AWS Amplify Hosting conectado ao repositório.", true, "CI/CD gerenciado para web apps, com previews por pull request."],
      ["CodePipeline com CodeBuild e deploy no S3.", false, "Funciona, mas exige montar e manter o pipeline."],
      ["Elastic Beanstalk com deploy pela EB CLI.", false, "Voltado a aplicações com servidor e sem previews por PR."],
      ["ECS com Fargate atrás de um ALB.", false, "Excesso de infraestrutura para um site front-end."],
    ],
    x: "Amplify Gen 2 define o backend (auth, data) em TypeScript.",
  },
  {
    id: "ia-06", d: 3, s: "IA no desenvolvimento", t: "conceito",
    e: "Um time usa um assistente de IA para desenvolvimento, como o Kiro, e quer que ele siga sempre as convenções do projeto, como estilo de código e bibliotecas aprovadas, para todos os desenvolvedores e em todas as sessões. Qual abordagem atende com MENOR esforço contínuo?",
    a: [
      ["Registrar as convenções em arquivos de steering do projeto, versionados com o código.", true, "Contexto persistente que o assistente lê em todas as sessões."],
      ["Pedir a cada desenvolvedor que repita as convenções no início de cada prompt.", false, "Funciona, mas é manual, frágil e inconsistente entre pessoas."],
      ["Criar um hook que corrija o código gerado depois de cada commit no repositório.", false, "Corrige depois, em vez de orientar a geração."],
      ["Treinar um modelo próprio com o código do projeto para cada nova convenção.", false, "Custo e esforço desproporcionais ao problema."],
    ],
    x: "Specs (requisitos → design → tarefas) e hooks automatizam fluxos; o código gerado continua passando por revisão e testes no pipeline.",
  },
];
