// Domínio 3 — Implantação (deploy, CI/CD, IaC)
export default [
  {
    id: "cb-01", d: 3, s: "CodeBuild", t: "codigo",
    e: "Em qual fase do buildspec.yml devem ficar os testes unitários que, se falharem, devem interromper o build?",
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
      ["build (ou pre_build), pois um comando com falha encerra a fase com erro.", true, "Ordem: install → pre_build → build → post_build."],
      ["artifacts", false, "Seção de saída, não de comandos."],
      ["post_build, que só roda se o build passar.", false, "post_build roda mesmo após falha no build."],
      ["env", false, "Seção de variáveis."],
    ],
    x: "Segredos no buildspec: env.secrets-manager ou env.parameter-store, nunca em texto.",
  },
  {
    id: "cb-02", d: 3, s: "CodeBuild", t: "conceito",
    e: "Os builds estão lentos porque baixam as mesmas dependências a cada execução. O que configurar?",
    a: [
      ["Cache do CodeBuild (S3 ou local) com os caminhos das dependências em cache.paths.", true, "Reutiliza dependências entre builds."],
      ["Aumentar o timeout do projeto.", false, "O build continua lento."],
      ["Rodar o build no CodeDeploy.", false, "CodeDeploy implanta, não compila."],
      ["Usar uma fase post_build.", false, "Não reduz downloads."],
    ],
    x: "Para depurar localmente: CodeBuild local agent com Docker.",
  },
  {
    id: "cd-01", d: 3, s: "CodeDeploy", t: "ordem",
    e: "Num deploy in-place do CodeDeploy em EC2, qual a ordem dos hooks do appspec que o time pode usar?",
    a: [
      ["ApplicationStop → BeforeInstall → AfterInstall → ApplicationStart → ValidateService", true, "DownloadBundle e Install são etapas internas entre eles."],
      ["BeforeInstall → ApplicationStop → ApplicationStart → AfterInstall → ValidateService", false, "A aplicação para antes de instalar."],
      ["ValidateService → ApplicationStart → AfterInstall", false, "Ordem invertida."],
      ["BeforeAllowTraffic → AfterAllowTraffic → ApplicationStop", false, "Esses hooks são de Lambda/ECS."],
    ],
    x: "Em Lambda e ECS, os hooks do appspec são BeforeAllowTraffic e AfterAllowTraffic.",
  },
  {
    id: "cd-02", d: 3, s: "CodeDeploy", t: "conceito",
    e: "Uma função Lambda deve receber a nova versão em 10% do tráfego por 5 minutos e, se nenhum alarme disparar, receber 100%. Qual deployment configuration?",
    a: [
      ["LambdaCanary10Percent5Minutes", true, "Canary = dois passos: 10% e depois 100%."],
      ["LambdaLinear10PercentEvery1Minute", false, "Linear aumenta 10% a cada minuto."],
      ["LambdaAllAtOnce", false, "Troca 100% de uma vez."],
      ["CodeDeployDefault.OneAtATime", false, "Configuração de EC2."],
    ],
    x: "Associe alarmes do CloudWatch ao deployment group para rollback automático.",
  },
  {
    id: "cd-03", d: 3, s: "CodeDeploy", t: "codigo",
    e: "Qual appspec.yml é válido para um deploy de Lambda pelo CodeDeploy?",
    a: [
      ["version: 0.0 / Resources: - minhaFn: Type: AWS::Lambda::Function, Properties: Name, Alias, CurrentVersion, TargetVersion / Hooks: BeforeAllowTraffic", true, "Lambda usa Resources com alias e versões."],
      ["version: 0.0 / os: linux / files: - source: / destination: /var/www", false, "Formato de EC2/on-premises."],
      ["version: 0.2 / phases: build: commands", false, "Formato de buildspec."],
      ["AWSTemplateFormatVersion: '2010-09-09'", false, "Template CloudFormation."],
    ],
    x: "EC2: files + hooks de ciclo de vida. Lambda/ECS: Resources + hooks de tráfego.",
  },
  {
    id: "cd-04", d: 3, s: "CodeDeploy", t: "erro",
    e: "O deploy no EC2 falha logo no início com instâncias sem status, e o log mostra que o agente não está rodando. O que verificar?",
    a: [
      ["Instalar/iniciar o CodeDeploy agent e garantir que o instance profile permita ler o bundle no S3.", true, "Sem agente ativo, a instância não recebe o deploy."],
      ["Aumentar a capacidade do Auto Scaling.", false, "Não resolve o agente."],
      ["Trocar para Lambda.", false, "Muda a arquitetura."],
      ["Mudar a região do bucket para us-east-1.", false, "O bucket deve estar na mesma região do deploy, não em us-east-1 por obrigação."],
    ],
    x: "Log do agente: /var/log/aws/codedeploy-agent/codedeploy-agent.log.",
  },
  {
    id: "cp-01", d: 3, s: "CodePipeline", t: "conceito",
    e: "O pipeline deve parar antes de produção até um gerente aprovar. Como fazer?",
    a: [
      ["Adicionar uma ação de Manual approval (com notificação SNS opcional) antes do stage de produção.", true, "O pipeline espera até aprovar ou rejeitar."],
      ["Adicionar um sleep no buildspec.", false, "Cobra tempo de build e não registra aprovação."],
      ["Desativar a transição manualmente toda vez.", false, "Funciona, mas não é o recurso próprio."],
      ["Criar um segundo pipeline.", false, "Complexo e sem aprovação."],
    ],
    x: "A ação de aprovação pode ter URL para revisão e comentários.",
  },
  {
    id: "cfn-01", d: 3, s: "CloudFormation", t: "codigo",
    e: "Um template precisa criar um bucket com nome derivado do nome da stack e exportar o ARN para outra stack. Quais funções usar?",
    a: [
      ["!Sub '${AWS::StackName}-dados' no nome e Outputs com Export: Name, lido na outra stack com !ImportValue.", true, "Sub monta strings; Export/ImportValue ligam stacks."],
      ["!Ref no nome e !GetAtt na outra stack.", false, "GetAtt não lê recursos de outra stack."],
      ["!Join no Export e !Ref na outra stack.", false, "Ref não importa outputs."],
      ["Parâmetro Default com o ARN fixo.", false, "Acopla valores fixos."],
    ],
    x: "Um output exportado não pode ser apagado enquanto outra stack o importa.",
  },
  {
    id: "cfn-02", d: 3, s: "CloudFormation", t: "conceito",
    e: "Ao apagar uma stack, o banco RDS deve ser preservado como snapshot. O que definir no recurso?",
    a: [
      ["DeletionPolicy: Snapshot", true, "Gera snapshot antes de remover."],
      ["DeletionPolicy: Delete", false, "Padrão para a maioria dos recursos."],
      ["UpdateReplacePolicy: Retain", false, "Atua quando há substituição em update, não na exclusão da stack."],
      ["DependsOn: Banco", false, "Controla ordem de criação."],
    ],
    x: "Retain mantém o recurso fora da stack. Termination protection impede apagar a stack inteira.",
  },
  {
    id: "cfn-03", d: 3, s: "CloudFormation", t: "erro",
    e: "O deploy de um template que cria IAM roles com nomes personalizados falha com InsufficientCapabilitiesException. Qual a correção?",
    a: [
      ["Passar --capabilities CAPABILITY_NAMED_IAM no deploy.", true, "Reconhece que o template cria recursos IAM com nome."],
      ["Dar AdministratorAccess ao usuário.", false, "Não é permissão: é reconhecimento explícito."],
      ["Remover as roles do template.", false, "Contorna, não corrige."],
      ["Usar CAPABILITY_AUTO_EXPAND.", false, "Essa é para macros/transform (ex.: SAM)."],
    ],
    x: "SAM normalmente pede CAPABILITY_IAM e CAPABILITY_AUTO_EXPAND.",
  },
  {
    id: "cfn-04", d: 3, s: "CloudFormation", t: "conceito",
    e: "Antes de atualizar uma stack de produção, o time quer ver o que será substituído ou removido. O que usar?",
    a: [
      ["Change set: criar, revisar e então executar.", true, "Mostra Add/Modify/Remove e se haverá Replacement."],
      ["Drift detection.", false, "Mostra diferenças feitas fora do CloudFormation."],
      ["Stack policy.", false, "Protege recursos contra update, sem pré-visualizar."],
      ["StackSets.", false, "Implanta em várias contas/regiões."],
    ],
    x: "Drift = alguém mudou na mão. Change set = o que meu update vai mudar.",
  },
  {
    id: "sam-01", d: 3, s: "SAM", t: "cli",
    e: "Qual sequência de comandos SAM testa uma função localmente e depois implanta pela primeira vez com assistente interativo?",
    a: [
      ["sam build → sam local invoke MinhaFn -e evento.json → sam deploy --guided", true, "--guided cria o samconfig.toml para os próximos deploys."],
      ["sam init → sam publish → sam deploy", false, "publish envia para o Serverless Application Repository."],
      ["sam package → cdk deploy", false, "Mistura ferramentas."],
      ["sam local start-api → aws cloudformation delete-stack", false, "O segundo apaga a stack."],
    ],
    x: "sam local start-api sobe uma API local; sam logs e sam sync ajudam no ciclo de desenvolvimento.",
  },
  {
    id: "sam-02", d: 3, s: "SAM", t: "codigo",
    e: "Qual linha transforma um template CloudFormation em template SAM?",
    a: [
      ["Transform: AWS::Serverless-2016-10-31", true, "Habilita recursos como AWS::Serverless::Function."],
      ["AWSTemplateFormatVersion: SAM", false, "Valor inválido."],
      ["Type: AWS::SAM::Template", false, "Não existe."],
      ["Resources: Serverless: true", false, "Não existe."],
    ],
    x: "Atalhos SAM: Function, Api, HttpApi, SimpleTable, LayerVersion, StateMachine.",
  },
  {
    id: "sam-03", d: 3, s: "SAM", t: "conceito",
    e: "Num template SAM, como implantar uma função com canary e rollback automático por alarme, sem configurar o CodeDeploy à parte?",
    a: [
      ["AutoPublishAlias e DeploymentPreference (Type: Canary10Percent5Minutes, Alarms, Hooks).", true, "O SAM cria o CodeDeploy por trás."],
      ["Só aumentar o número de versões.", false, "Não cria tráfego gradual."],
      ["Usar Elastic Beanstalk.", false, "Outra plataforma."],
      ["Layers.", false, "Não controla deploy."],
    ],
    x: "Hooks PreTraffic/PostTraffic são Lambdas de validação.",
  },
  {
    id: "cdk-01", d: 3, s: "CDK", t: "cli",
    e: "É a primeira vez que se usa o CDK numa conta/região e o deploy falha pedindo recursos de suporte (bucket de assets, roles). Qual comando resolve?",
    a: [
      ["cdk bootstrap", true, "Cria a stack CDKToolkit com bucket, ECR e roles."],
      ["cdk synth", false, "Só gera o template CloudFormation."],
      ["cdk init", false, "Cria o projeto local."],
      ["cdk diff", false, "Compara com o que está implantado."],
    ],
    x: "Fluxo: init → (bootstrap uma vez) → synth/diff → deploy → destroy.",
  },
  {
    id: "cdk-02", d: 3, s: "CDK", t: "conceito",
    e: "No CDK, como se chamam os constructs de alto nível com padrões prontos (ex.: bucket.grant_read(fn) adicionando a policy certa)?",
    a: [
      ["L2 constructs (e L3 = patterns que combinam vários recursos).", true, "L1 = CfnXxx, mapeamento direto do CloudFormation."],
      ["L1 constructs.", false, "L1 não traz métodos como grant_read."],
      ["Nested stacks.", false, "Conceito do CloudFormation."],
      ["Mapping templates.", false, "Recurso do API Gateway."],
    ],
    x: "Na prova: 'menos código e boas práticas embutidas' → L2/L3.",
  },
  {
    id: "eb-dep-01", d: 3, s: "Elastic Beanstalk", t: "conceito",
    e: "Um ambiente Beanstalk em produção deve ser atualizado sem reduzir a capacidade durante o deploy e com rollback rápido, mantendo o mesmo ambiente. Qual política?",
    a: [
      ["Immutable: sobe instâncias novas num ASG temporário e só troca depois de saudáveis.", true, "Capacidade total e rollback simples (apagar as novas)."],
      ["All at once.", false, "Causa indisponibilidade."],
      ["Rolling.", false, "Reduz a capacidade durante os lotes."],
      ["Rolling with additional batch.", false, "Mantém a capacidade, mas o rollback é mais lento que no immutable."],
    ],
    x: "Blue/green no Beanstalk = outro ambiente + swap de URL (CNAME). Traffic splitting = canary dentro do ambiente.",
  },
  {
    id: "eb-dep-02", d: 3, s: "Elastic Beanstalk", t: "codigo",
    e: "Onde colocar arquivos de configuração para instalar pacotes e definir opções do ambiente junto com o código?",
    a: [
      ["Numa pasta .ebextensions/ na raiz do pacote, com arquivos .config em YAML/JSON.", true, "Lidos durante o deploy."],
      ["Em appspec.yml.", false, "Arquivo do CodeDeploy."],
      ["Em buildspec.yml.", false, "Arquivo do CodeBuild."],
      ["Em template.yaml do SAM.", false, "Não é lido pelo Beanstalk."],
    ],
    x: "Para tarefas periódicas no worker environment: cron.yaml.",
  },
  {
    id: "ecs-01", d: 3, s: "ECS", t: "conceito",
    e: "Uma task Fargate não consegue baixar a imagem do ECR (CannotPullContainerError) e não grava logs no CloudWatch. Qual role ajustar?",
    a: [
      ["Task execution role (pull do ECR e envio de logs).", true, "Usada pelo agente do ECS, não pelo seu código."],
      ["Task role.", false, "Dá permissões para o código da aplicação (ex.: S3, DynamoDB)."],
      ["Service-linked role do Auto Scaling.", false, "Não tem relação."],
      ["Role da conta root.", false, "Não existe esse uso."],
    ],
    x: "Execution role = infraestrutura. Task role = aplicação.",
  },
  {
    id: "ecr-01", d: 3, s: "ECR", t: "cli",
    e: "Qual comando autentica o Docker no ECR antes do push?",
    a: [
      ["aws ecr get-login-password --region REGIAO | docker login --username AWS --password-stdin CONTA.dkr.ecr.REGIAO.amazonaws.com", true, "O token vale 12 horas."],
      ["docker login ecr.aws -u root", false, "Usuário e endpoint errados."],
      ["aws ecr get-login --no-include-email", false, "Comando antigo da CLI v1, removido na v2."],
      ["aws ecr create-repository --login", false, "Não existe."],
    ],
    x: "Depois: docker tag img CONTA.dkr.ecr.REGIAO.amazonaws.com/repo:tag e docker push.",
  },
  {
    id: "amp-01", d: 3, s: "Amplify", t: "conceito",
    e: "Um time front-end quer hospedar um app React com deploy automático a cada push na branch e previews por pull request, sem montar pipeline. Qual serviço?",
    a: [
      ["AWS Amplify Hosting conectado ao repositório.", true, "CI/CD gerenciado para web apps."],
      ["CodeDeploy em EC2.", false, "Exige servidores e pipeline."],
      ["Elastic Beanstalk.", false, "Voltado a aplicações com servidor."],
      ["ECS com Fargate.", false, "Excesso para site estático."],
    ],
    x: "Amplify Gen 2 define backend (auth, data) em TypeScript.",
  },
  {
    id: "ia-06", d: 3, s: "IA no desenvolvimento", t: "conceito",
    e: "Um time usa um assistente de IA (ex.: Kiro) e quer que ele siga sempre as convenções do projeto (estilo de código, bibliotecas aprovadas). Onde registrar isso?",
    a: [
      ["Em arquivos de steering/regras do projeto, versionados junto com o código.", true, "Contexto persistente que o assistente lê sempre."],
      ["Repetir as regras em cada prompt.", false, "Funciona, mas é frágil e manual."],
      ["Num comentário no README sem referência.", false, "O assistente pode não considerar."],
      ["Em variáveis de ambiente do Lambda.", false, "Não tem relação."],
    ],
    x: "Specs (requisitos → design → tarefas) e hooks automatizam fluxos; o código gerado continua passando por revisão e testes no pipeline.",
  },
];
