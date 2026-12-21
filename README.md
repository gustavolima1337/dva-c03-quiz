# DVA-C03 · Simulador

App de estudo para a **AWS Certified Developer – Associate (DVA-C03)**, com questões originais focadas em código, CLI e console.

- 110 questões originais nos 4 domínios (Desenvolvimento, Segurança, Implantação, Troubleshooting), incluindo IA com Bedrock
- Tipos: conceito, código (Python/boto3), CLI, console, cálculo RCU/WCU, erro → causa, ordem, múltipla escolha
- Todas as alternativas vêm com explicação, inclusive as erradas
- Tela **Conceitos**: resumo teórico de 33 serviços (quando usar, números da prova, comparações, código/CLI, pegadinhas), com atalho "ver teoria" em cada questão corrigida
- Modos: simulado (65 questões / 130 min), rodada rápida, revisão de erros, inéditas e treino por domínio/serviço/tipo
- XP, sequência, conquistas e análise por domínio/serviço (salvos no `localStorage`)
- Importação de questões extras em JSON

Projeto de estudo independente, sem afiliação com a AWS.

## Rodar localmente

```bash
npm install
npm run dev
npm run check   # valida o banco de questões
```

Deploy automático no GitHub Pages a cada push na `main` (`.github/workflows/deploy.yml`).
