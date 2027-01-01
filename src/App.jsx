import { useState, useEffect, useMemo, useRef, useCallback, useContext, createContext } from "react";
import { BANCO, DOMINIOS, TIPOS, normalizar } from "./questoes/index.js";
import { CONCEITOS, CATEGORIAS, conceitoPorServico } from "./conceitos.js";
import { COMPARATIVOS } from "./comparativos.js";
import { COMANDOS } from "./comandos.js";

const ConceitoCtx = createContext(() => {});

/* ───────────────────────── constantes ───────────────────────── */
const LS = "dva_c03_v1";
const SIMULADO_N = 65;
const SIMULADO_MIN = 130;
const NOTA_REF = 72; // 720/1000 é pontuação escalada; 72% é só referência

const BADGES_DEF = [
  { id: "start", icon: "🚀", nome: "Primeiro passo", desc: "Respondeu a primeira questão" },
  { id: "streak3", icon: "🔥", nome: "Aquecendo", desc: "3 acertos seguidos" },
  { id: "streak5", icon: "⚡", nome: "Em ritmo", desc: "5 acertos seguidos" },
  { id: "streak10", icon: "🏆", nome: "Imparável", desc: "10 acertos seguidos" },
  { id: "half", icon: "🗺️", nome: "Meio caminho", desc: "Viu metade do banco" },
  { id: "complete", icon: "📚", nome: "Banco completo", desc: "Viu todas as questões" },
  { id: "pass", icon: "✅", nome: "Aprovado", desc: `Simulado com ≥${NOTA_REF}%` },
  { id: "ace", icon: "💯", nome: "Gabaritou", desc: "100% numa sessão de 10+" },
  { id: "code", icon: "⌨️", nome: "Dev de verdade", desc: "10 acertos em código/CLI" },
];

const MARQUEE = ["Lambda", "API Gateway", "DynamoDB", "S3", "SQS", "SNS", "EventBridge", "Step Functions", "Cognito", "IAM", "STS", "KMS", "Secrets Manager", "CloudFormation", "SAM", "CDK", "CodeBuild", "CodeDeploy", "CodePipeline", "ECS", "ECR", "CloudWatch", "X-Ray", "Bedrock", "ElastiCache", "Kinesis"];

const MOTIVACIONAL = [
  "Leia a última frase do enunciado primeiro: ela diz o que é pedido.",
  "'Menor esforço operacional' quase sempre aponta para serviço gerenciado.",
  "Deny explícito vence tudo. Procure por ele antes de qualquer Allow.",
  "RCU: arredonde para 4 KB. WCU: arredonde para 1 KB.",
  "Erro 429 = throttling. 504 = timeout. 502 = resposta malformada.",
  "Credencial no código nunca é a resposta certa.",
  "Elimine as alternativas absurdas primeiro e compare as duas que sobrarem.",
];

const PROMPT_TEMPLATE = `Gere 10 questões ORIGINAIS no estilo da prova AWS Certified Developer – Associate (DVA-C03), em português, sobre <TEMA>.
Misture tipos: conceito, código (Python/boto3), CLI, console, cálculo, erro→causa.
Responda APENAS com JSON válido neste formato:
{
  "questoes": [
    {
      "id": "extra-001",
      "d": 1,
      "s": "Lambda",
      "t": "codigo",
      "e": "Enunciado. Para múltipla resposta, termine com (Escolha 2).",
      "c": "código opcional (string, pode ser vazio)",
      "a": [
        { "texto": "alternativa", "correta": true,  "porque": "por que está certa" },
        { "texto": "alternativa", "correta": false, "porque": "por que está errada" }
      ],
      "x": "explicação geral / dica de prova"
    }
  ]
}
Domínios (d): 1=Desenvolvimento, 2=Segurança, 3=Implantação, 4=Troubleshooting e otimização.
Use 4 ou 5 alternativas e explique TODAS.`;

/* ───────────────────────── utilidades ───────────────────────── */
const embaralhar = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const prepararQuestao = (q) => ({ ...q, alt: embaralhar(q.a.map((a, i) => ({ ...a, k: i }))) });

const estadoInicial = () => ({
  nome: "",
  xp: 0,
  streak: 0,
  melhorStreak: 0,
  acertos: 0,
  erros: 0,
  hist: {}, // id -> {n, ok, ultimaOk}
  badges: [],
  sessoes: [],
  extras: [],
});

const carregar = () => {
  try {
    const s = JSON.parse(localStorage.getItem(LS));
    return s ? { ...estadoInicial(), ...s } : estadoInicial();
  } catch {
    return estadoInicial();
  }
};

const fmtTempo = (seg) => {
  const h = Math.floor(seg / 3600), m = Math.floor((seg % 3600) / 60), s = seg % 60;
  return (h ? `${h}:` : "") + `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

// Seleção estratificada por domínio, proporcional ao banco
function selecionarSimulado(banco, n) {
  const porDom = {};
  banco.forEach((q) => (porDom[q.d] = porDom[q.d] || []).push(q));
  const total = banco.length;
  let escolhidas = [];
  Object.values(porDom).forEach((lista) => {
    const k = Math.round((lista.length / total) * n);
    escolhidas.push(...embaralhar(lista).slice(0, k));
  });
  const resto = embaralhar(banco.filter((q) => !escolhidas.includes(q)));
  while (escolhidas.length < n && resto.length) escolhidas.push(resto.pop());
  return embaralhar(escolhidas.slice(0, n));
}

function useClock() {
  const [t, setT] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setT(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return t.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

/* ───────────────────────── estilos ───────────────────────── */
const S = `
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:ital,wght@0,400;0,500;0,700;1,400&family=Space+Mono:wght@400;700&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
:root{
  --bg:#090909;--s1:#111;--s2:#181818;--b1:#222;--b2:#333;
  --tx:#f0ece4;--t2:#a3a3a3;--t3:#5f5f5f;
  --ac:#ff9900;
  --ok:#7ee081;--ok-bg:rgba(126,224,129,.07);--ok-b:rgba(126,224,129,.3);
  --er:#ff4f4f;--er-bg:rgba(255,79,79,.07);--er-b:rgba(255,79,79,.28);
  --F:'Syne',sans-serif;--B:'DM Sans',sans-serif;--M:'Space Mono',monospace;
}
html{scroll-behavior:smooth}
body{background:var(--bg);font-family:var(--B);color:var(--tx);min-height:100vh}
button{font:inherit;color:inherit}
::-webkit-scrollbar{width:4px;height:4px}::-webkit-scrollbar-thumb{background:var(--b2)}
.grid-bg{position:fixed;inset:0;pointer-events:none;z-index:0;
  background-image:linear-gradient(rgba(255,255,255,.016) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.016) 1px,transparent 1px);
  background-size:60px 60px}
@keyframes fadeUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-7px)}50%{transform:translateX(7px)}75%{transform:translateX(-4px)}}
@keyframes popOk{0%{transform:scale(.97);opacity:.5}60%{transform:scale(1.01)}100%{transform:scale(1);opacity:1}}
@keyframes xpUp{0%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(-44px)}}
@keyframes marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@keyframes toast{0%{opacity:0;transform:translate(-50%,20px)}12%,85%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,0)}}
.screen{animation:fadeUp .38s cubic-bezier(.22,1,.36,1);position:relative;z-index:1}
.xp-float{position:fixed;pointer-events:none;z-index:9000;font-family:var(--M);font-size:.8rem;font-weight:700;color:var(--ac);animation:xpUp 1s ease forwards}
.toast{position:fixed;left:50%;bottom:2rem;z-index:9001;background:var(--s2);border:1px solid var(--ac);padding:.8rem 1.2rem;font-family:var(--M);font-size:.72rem;animation:toast 3.2s ease forwards}

/* welcome */
.welcome{min-height:100vh;display:grid;grid-template-rows:auto 1fr auto auto}
.w-top{display:flex;justify-content:space-between;align-items:center;padding:1.4rem 2.5rem;border-bottom:1px solid var(--b1)}
.brand{font-family:var(--F);font-size:.8rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
.brand b{color:var(--ac)}
.mono-s{font-family:var(--M);font-size:.66rem;color:var(--t3)}
.w-hero{display:flex;flex-direction:column;justify-content:center;padding:4rem 2.5rem 2rem}
.eyebrow{font-family:var(--M);font-size:.62rem;color:var(--t3);letter-spacing:.18em;text-transform:uppercase;margin-bottom:1.6rem;display:flex;align-items:center;gap:.75rem}
.eyebrow::before{content:'';width:24px;height:1px;background:var(--b2)}
.w-h1{font-family:var(--F);font-weight:800;font-size:clamp(3rem,9vw,8rem);line-height:.92;letter-spacing:-.04em;margin-bottom:2rem;max-width:1000px}
.w-h1 em{font-style:italic;color:var(--ac)}
.w-sub{color:var(--t2);max-width:620px;line-height:1.7;font-size:.95rem}
.w-form{display:grid;grid-template-columns:1fr auto;border-top:1px solid var(--b1)}
.w-field{padding:1.4rem 2.5rem;display:flex;flex-direction:column;gap:.4rem;border-right:1px solid var(--b1)}
.flabel{font-family:var(--M);font-size:.56rem;text-transform:uppercase;letter-spacing:.14em;color:var(--t3)}
.w-input{background:transparent;border:none;outline:none;font-size:1.05rem;color:var(--tx)}
.w-input::placeholder{color:var(--t3)}
.w-btn{padding:1.4rem 2.5rem;background:var(--ac);border:none;cursor:pointer;font-family:var(--F);font-size:.82rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#090909}
.w-btn:disabled{opacity:.3;cursor:not-allowed}
.marquee{overflow:hidden;border-top:1px solid var(--b1);padding:.9rem 0;white-space:nowrap}
.marquee-in{display:inline-block;animation:marquee 60s linear infinite}
.marquee span{font-family:var(--F);font-weight:700;font-size:.9rem;color:var(--t3);margin:0 1.4rem}
.marquee span:nth-child(3n){color:var(--ac)}
@media(max-width:600px){.w-form{grid-template-columns:1fr}.w-field{border-right:none;border-bottom:1px solid var(--b1)}.w-top,.w-hero,.w-field{padding-left:1.25rem;padding-right:1.25rem}}

/* topbar */
.topbar{position:sticky;top:0;z-index:50;background:rgba(9,9,9,.92);backdrop-filter:blur(8px);border-bottom:1px solid var(--b1);display:flex;align-items:center;gap:1.5rem;padding:.9rem 2rem;flex-wrap:wrap}
.tb-stats{display:flex;gap:1.3rem;margin-left:auto;flex-wrap:wrap}
.tb-stat{display:flex;flex-direction:column;align-items:flex-end}
.tb-v{font-family:var(--M);font-size:.86rem;font-weight:700}
.tb-l{font-family:var(--M);font-size:.5rem;text-transform:uppercase;letter-spacing:.14em;color:var(--t3)}
.tb-v.ac{color:var(--ac)}.tb-v.ok{color:var(--ok)}.tb-v.er{color:var(--er)}
.link{background:none;border:none;cursor:pointer;font-family:var(--M);font-size:.62rem;text-transform:uppercase;letter-spacing:.12em;color:var(--t3)}
.link:hover{color:var(--ac)}
.progress{height:2px;background:var(--b1);width:100%}
.progress i{display:block;height:100%;background:var(--ac);transition:width .3s}

/* layout geral */
.wrap{max-width:980px;margin:0 auto;padding:2.5rem 1.5rem 6rem}
.h2{font-family:var(--F);font-weight:800;font-size:clamp(2rem,5vw,3.4rem);letter-spacing:-.04em;line-height:1;margin-bottom:.6rem}
.h2 em{font-style:italic;color:var(--ac)}
.lead{color:var(--t2);margin-bottom:2rem;line-height:1.65;font-size:.92rem}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));border:1px solid var(--b1);margin-bottom:2.5rem}
.card{padding:1.6rem 1.4rem;border-right:1px solid var(--b1);border-bottom:1px solid var(--b1);cursor:pointer;background:transparent;border-top:none;border-left:none;text-align:left;transition:background .18s}
.card:hover{background:var(--s1)}
.card:disabled{opacity:.35;cursor:not-allowed}
.card-n{font-family:var(--F);font-size:2.4rem;font-weight:800;color:var(--b2);line-height:1;margin-bottom:.8rem}
.card:hover .card-n{color:var(--ac)}
.card-t{font-family:var(--F);font-weight:700;font-size:.95rem;margin-bottom:.35rem}
.card-d{font-size:.8rem;color:var(--t2);line-height:1.6}
.sec-label{font-family:var(--M);font-size:.58rem;text-transform:uppercase;letter-spacing:.14em;color:var(--ac);margin:2rem 0 .9rem}
.chips{display:flex;flex-wrap:wrap;gap:.45rem}
.chip{padding:.38rem .75rem;border:1px solid var(--b2);background:transparent;cursor:pointer;font-family:var(--M);font-size:.64rem;color:var(--t2)}
.chip:hover{border-color:var(--t2)}
.chip.on{background:var(--ac);border-color:var(--ac);color:#090909;font-weight:700}
.chip small{opacity:.65;margin-left:.3rem}
.row{display:flex;gap:.75rem;align-items:center;flex-wrap:wrap;margin-top:2rem}
.btn{padding:.75rem 1.5rem;border:1px solid var(--b2);background:transparent;color:var(--t2);font-family:var(--F);font-size:.8rem;font-weight:700;cursor:pointer}
.btn:hover{border-color:var(--tx);color:var(--tx)}
.btn.pri{background:var(--ac);border-color:var(--ac);color:#090909;font-weight:800}
.btn.pri:hover{opacity:.88}
.btn:disabled{opacity:.3;cursor:not-allowed}
.motiv{border-left:2px solid var(--ac);padding:.6rem 1rem;color:var(--t2);font-size:.86rem;font-style:italic;margin-bottom:2rem}

/* quiz */
.q-meta{display:flex;gap:.5rem;flex-wrap:wrap;margin-bottom:1.1rem;align-items:center}
.tag{font-family:var(--M);font-size:.58rem;text-transform:uppercase;letter-spacing:.1em;padding:.22rem .55rem;border:1px solid var(--b2);color:var(--t2)}
.tag.ac{border-color:var(--ac);color:var(--ac)}
.q-num{font-family:var(--M);font-size:.68rem;color:var(--t3);margin-left:auto}
.q-enun{font-size:1.08rem;line-height:1.7;margin-bottom:1.2rem;white-space:pre-wrap}
.code{background:#0d0d0d;border:1px solid var(--b1);border-left:2px solid var(--ac);padding:1rem 1.2rem;font-family:var(--M);font-size:.74rem;line-height:1.75;color:#e6d9c2;overflow-x:auto;white-space:pre;margin-bottom:1.4rem}
.alts{display:flex;flex-direction:column;gap:.55rem}
.alt{display:grid;grid-template-columns:2rem 1fr;gap:.6rem;align-items:start;text-align:left;padding:.9rem 1rem;border:1px solid var(--b1);background:var(--s1);cursor:pointer;transition:border-color .15s,background .15s}
.alt:hover:not(:disabled){border-color:var(--t3)}
.alt:disabled{cursor:default}
.alt-k{font-family:var(--M);font-size:.72rem;font-weight:700;color:var(--t3);border:1px solid var(--b2);width:1.6rem;height:1.6rem;display:flex;align-items:center;justify-content:center}
.alt-t{font-size:.9rem;line-height:1.6;word-break:break-word}
.alt-t.mono{font-family:var(--M);font-size:.76rem}
.alt.sel{border-color:var(--ac);background:rgba(255,153,0,.06)}
.alt.sel .alt-k{background:var(--ac);color:#090909;border-color:var(--ac)}
.alt.ok{border-color:var(--ok-b);background:var(--ok-bg);animation:popOk .35s}
.alt.ok .alt-k{background:var(--ok);color:#090909;border-color:var(--ok)}
.alt.er{border-color:var(--er-b);background:var(--er-bg);animation:shake .35s}
.alt.er .alt-k{background:var(--er);color:#090909;border-color:var(--er)}
.alt-why{grid-column:2;font-size:.8rem;color:var(--t2);margin-top:.35rem;line-height:1.55}
.alt.ok .alt-why{color:#bfe8c0}
.explic{margin-top:1.4rem;border:1px solid var(--b1);padding:1.1rem 1.3rem;background:var(--s1)}
.explic-l{font-family:var(--M);font-size:.56rem;text-transform:uppercase;letter-spacing:.14em;margin-bottom:.5rem}
.explic-l.ok{color:var(--ok)}.explic-l.er{color:var(--er)}
.explic p{font-size:.88rem;color:var(--t2);line-height:1.65}
.q-nav{display:flex;justify-content:space-between;align-items:center;margin-top:1.6rem;gap:.75rem;flex-wrap:wrap}
.hint{font-family:var(--M);font-size:.58rem;color:var(--t3)}
.timer{font-family:var(--M);font-size:.86rem;font-weight:700;color:var(--ac)}
.timer.low{color:var(--er)}
.grade{display:flex;flex-wrap:wrap;gap:.3rem;margin-top:2rem}
.grade button{width:2rem;height:2rem;border:1px solid var(--b2);background:transparent;font-family:var(--M);font-size:.6rem;color:var(--t3);cursor:pointer}
.grade button.resp{border-color:var(--t3);color:var(--tx)}
.grade button.mark{border-color:var(--ac);color:var(--ac)}
.grade button.cur{background:var(--ac);color:#090909;border-color:var(--ac)}

/* resultado / análise */
.big{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));border:1px solid var(--b1);margin-bottom:2rem}
.big div{padding:1.3rem;border-right:1px solid var(--b1)}
.big b{display:block;font-family:var(--F);font-size:2.2rem;font-weight:800;letter-spacing:-.03em}
.big span{font-family:var(--M);font-size:.56rem;text-transform:uppercase;letter-spacing:.14em;color:var(--t3)}
.bars{display:flex;flex-direction:column;gap:.65rem}
.bar{display:grid;grid-template-columns:minmax(120px,220px) 1fr 3.5rem;gap:.8rem;align-items:center;font-size:.82rem}
.bar-n{color:var(--t2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bar-track{height:8px;background:var(--b1);position:relative}
.bar-track i{position:absolute;left:0;top:0;bottom:0}
.bar-v{font-family:var(--M);font-size:.7rem;text-align:right}
.verdict{font-family:var(--F);font-weight:800;font-size:1.4rem;margin-bottom:1.2rem}
.verdict.ok{color:var(--ok)}.verdict.er{color:var(--er)}
.rev{border:1px solid var(--b1);margin-top:.6rem}
.rev summary{padding:.8rem 1rem;cursor:pointer;font-size:.86rem;display:flex;gap:.6rem;align-items:baseline;list-style:none}
.rev summary::-webkit-details-marker{display:none}
.rev[open] summary{border-bottom:1px solid var(--b1)}
.rev-body{padding:1rem}
.dot{width:.55rem;height:.55rem;border-radius:50%;flex-shrink:0;display:inline-block}
.badges{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:.5rem}
.badge{border:1px solid var(--b1);padding:.9rem;display:flex;gap:.7rem;align-items:center;opacity:.32}
.badge.on{opacity:1;border-color:var(--b2)}
.badge-i{font-size:1.4rem}
.badge-n{font-family:var(--F);font-weight:700;font-size:.8rem}
.badge-d{font-size:.7rem;color:var(--t3)}

/* conceitos */
.btn-teoria{margin-top:1rem;background:transparent;border:1px solid var(--b2);padding:.55rem .9rem;cursor:pointer;font-family:var(--M);font-size:.66rem;color:var(--ac);letter-spacing:.04em}
.btn-teoria:hover{border-color:var(--ac)}
.busca{width:100%;background:var(--s1);border:1px solid var(--b2);padding:.85rem 1rem;color:var(--tx);font-size:.95rem;outline:none}
.busca:focus{border-color:var(--ac)}
.conc summary{align-items:center}
.cc-nome{font-family:var(--F);font-weight:700;font-size:1rem}
.cc-h{font-family:var(--F);font-weight:800;font-size:1.9rem;letter-spacing:-.03em;margin-top:.4rem}
.cc-resumo{font-size:.93rem;line-height:1.7;color:var(--tx);margin-bottom:.4rem}
.cc-l{font-family:var(--M);font-size:.56rem;text-transform:uppercase;letter-spacing:.14em;color:var(--ac);margin:1.2rem 0 .5rem}
.cc-l.er{color:var(--er)}
.cc ul{list-style:none;display:flex;flex-direction:column;gap:.4rem}
.cc li{font-size:.86rem;color:var(--t2);line-height:1.6;display:flex;gap:.6rem}
.cc li::before{content:'—';color:var(--t3);flex-shrink:0}
.cc-num li{color:var(--tx);font-family:var(--M);font-size:.74rem}
.cc-num li::before{content:'#';color:var(--ac)}
.cc-peg li::before{content:'!';color:var(--er);font-weight:700}
.cc .code{margin-bottom:0}
.modal-bg{position:fixed;inset:0;z-index:8000;background:rgba(0,0,0,.72);display:flex;justify-content:center;align-items:flex-start;padding:4vh 1rem;overflow-y:auto}
.modal{background:var(--bg);border:1px solid var(--b2);max-width:860px;width:100%;padding:1.6rem 1.8rem 2rem;animation:fadeUp .3s cubic-bezier(.22,1,.36,1)}
.modal-top{display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;margin-bottom:1rem;border-bottom:1px solid var(--b1);padding-bottom:1rem}

/* comparativos */
.cmp-tab{width:100%;overflow-x:auto;margin:.4rem 0 .2rem}
.cmp-tab table{width:100%;border-collapse:collapse;font-size:.8rem;min-width:720px}
.cmp-tab th,.cmp-tab td{border:1px solid var(--b1);padding:.55rem .7rem;text-align:left;vertical-align:top;line-height:1.5}
.cmp-tab thead th{font-family:var(--M);font-size:.6rem;text-transform:uppercase;letter-spacing:.1em;color:var(--ac);background:var(--s1)}
.cmp-tab tbody th{color:var(--tx);font-weight:500;background:var(--s1);width:17%}
.cmp-tab td{color:var(--t2)}
.cmp-lados{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:.8rem;margin-top:.4rem}
.cmp-lado{border:1px solid var(--b1);padding:1rem;background:var(--s1);min-width:0}
.cmp-lado h4{font-family:var(--F);font-size:1rem;margin-bottom:.5rem}
.cmp-lado p{font-size:.84rem;line-height:1.65;color:var(--t2)}
.cmp-lado ol{margin:.7rem 0 .8rem 1.1rem;font-size:.8rem;color:var(--tx);line-height:1.6}
.cmp-lado .code{font-size:.64rem;margin:0;white-space:pre-wrap;word-break:break-all}
.cmp-lado ol{list-style:none;margin-left:0;counter-reset:passo}
.cmp-lado ol li{counter-increment:passo}
.cmp-lado ol li::before{content:counter(passo) ".";color:var(--ac);font-family:var(--M)}

/* comandos */
.cmd{border-top:1px solid var(--b1);padding:.85rem 0}
.cmd:first-child{border-top:0;padding-top:.2rem}
.cmd-top{display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;margin-bottom:.45rem}
.cmd-api{font-family:var(--M);font-size:.66rem;color:var(--ac);border:1px solid rgba(255,153,0,.35);padding:.1rem .45rem}
.cmd-o{font-size:.86rem;color:var(--tx);line-height:1.55}
.cmd .code{margin:.2rem 0 .45rem;white-space:pre-wrap;word-break:break-all;font-size:.7rem;padding:.7rem .9rem}
.cmd-p{font-size:.8rem;color:var(--t2);line-height:1.55}
.cmd-p b{color:var(--ac);font-family:var(--M);font-size:.6rem;letter-spacing:.1em;margin-right:.4rem}
.cmd-copy{margin-left:auto;font-family:var(--M);font-size:.6rem;background:none;border:1px solid var(--b2);color:var(--t2);padding:.15rem .5rem;cursor:pointer}
.cmd-copy:hover{border-color:var(--ac);color:var(--ac)}

/* importar */
.drop{border:1px dashed var(--b2);padding:3rem 1.5rem;text-align:center;cursor:pointer;transition:border-color .2s,background .2s}
.drop:hover,.drop.over{border-color:var(--ac);background:rgba(255,153,0,.03)}
.prompt{background:#0d0d0d;border:1px solid var(--b1);padding:1rem;font-family:var(--M);font-size:.68rem;color:var(--t2);white-space:pre-wrap;max-height:320px;overflow:auto;line-height:1.7}
.err-box{margin-top:1rem;border:1px solid var(--er-b);background:var(--er-bg);padding:.8rem 1rem;font-size:.82rem}
footer.ft{border-top:1px solid var(--b1);padding:1.1rem 2rem;font-family:var(--M);font-size:.58rem;color:var(--t3);display:flex;justify-content:space-between;flex-wrap:wrap;gap:.5rem;position:relative;z-index:1}
@media(max-width:640px){.bar{grid-template-columns:100px 1fr 3rem}.topbar{padding:.8rem 1rem}.tb-stats{gap:.9rem}}
`;

/* ───────────────────────── componentes ───────────────────────── */
function WelcomeScreen({ onStart }) {
  const clock = useClock();
  const [nome, setNome] = useState("");
  return (
    <div className="welcome screen">
      <div className="w-top">
        <div className="brand">DVA<b>·</b>C03 <b>Simulador</b></div>
        <div className="mono-s">{clock}</div>
      </div>
      <div className="w-hero">
        <div className="eyebrow">AWS Certified Developer – Associate</div>
        <h1 className="w-h1">Treine para a <em>DVA-C03</em> com código e console.</h1>
        <p className="w-sub">
          {BANCO.length} questões originais nos 4 domínios: código Python/boto3, CLI, console, cálculo de RCU/WCU,
          erro → causa e IA (Bedrock). Toda alternativa vem explicada, inclusive as erradas.
        </p>
      </div>
      <form className="w-form" onSubmit={(e) => { e.preventDefault(); onStart(nome.trim()); }}>
        <label className="w-field">
          <span className="flabel">Como quer ser chamado?</span>
          <input className="w-input" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Seu nome" maxLength={30} autoFocus />
        </label>
        <button className="w-btn" disabled={!nome.trim()}>Começar →</button>
      </form>
      <div className="marquee"><div className="marquee-in">{[...MARQUEE, ...MARQUEE].map((m, i) => <span key={i}>{m}</span>)}</div></div>
    </div>
  );
}

function TopBar({ st, go, progresso, timer }) {
  return (
    <>
      <div className="topbar">
        <button className="link brand" style={{ fontSize: ".78rem", color: "var(--tx)" }} onClick={() => go("home")}>DVA<b style={{ color: "var(--ac)" }}>·</b>C03</button>
        <button className="link" onClick={() => go("home")}>Início</button>
        <button className="link" onClick={() => go("analise")}>Análise</button>
        <button className="link" onClick={() => go("conceitos")}>Conceitos</button>
        <button className="link" onClick={() => go("comparativos")}>Comparativos</button>
        <button className="link" onClick={() => go("comandos")}>Comandos</button>
        <button className="link" onClick={() => go("importar")}>Importar</button>
        <div className="tb-stats">
          {timer}
          <div className="tb-stat"><span className="tb-v ac">{st.xp}</span><span className="tb-l">XP</span></div>
          <div className="tb-stat"><span className="tb-v">{st.streak}🔥</span><span className="tb-l">Sequência</span></div>
          <div className="tb-stat"><span className="tb-v ok">{st.acertos}</span><span className="tb-l">Acertos</span></div>
          <div className="tb-stat"><span className="tb-v er">{st.erros}</span><span className="tb-l">Erros</span></div>
        </div>
      </div>
      {progresso != null && <div className="progress"><i style={{ width: `${progresso}%` }} /></div>}
    </>
  );
}

function HomeScreen({ st, banco, iniciar }) {
  const [doms, setDoms] = useState([]);
  const [servs, setServs] = useState([]);
  const [tipos, setTipos] = useState([]);
  const [qtd, setQtd] = useState(15);
  const frase = useMemo(() => MOTIVACIONAL[Math.floor(Math.random() * MOTIVACIONAL.length)], []);

  const servicos = useMemo(() => {
    const m = {};
    banco.forEach((q) => (m[q.s] = (m[q.s] || 0) + 1));
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [banco]);

  const filtradas = banco.filter(
    (q) => (!doms.length || doms.includes(q.d)) && (!servs.length || servs.includes(q.s)) && (!tipos.length || tipos.includes(q.multi ? "multipla" : q.t) || tipos.includes(q.t))
  );
  const errosIds = Object.entries(st.hist).filter(([, h]) => h.ultimaOk === false).map(([id]) => id);
  const errosQs = banco.filter((q) => errosIds.includes(q.id));
  const naoVistas = banco.filter((q) => !st.hist[q.id]);
  const toggle = (arr, set, v) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  return (
    <div className="wrap screen">
      <h2 className="h2">Olá, <em>{st.nome}</em>.</h2>
      <p className="lead">Escolha um modo. O progresso fica salvo neste navegador.</p>
      <div className="motiv">{frase}</div>

      <div className="cards">
        <button className="card" onClick={() => iniciar("simulado", selecionarSimulado(banco, Math.min(SIMULADO_N, banco.length)))}>
          <div className="card-n">01</div>
          <div className="card-t">Simulado completo</div>
          <div className="card-d">{Math.min(SIMULADO_N, banco.length)} questões, {SIMULADO_MIN} min, gabarito só no final, como na prova.</div>
        </button>
        <button className="card" onClick={() => iniciar("treino", embaralhar(banco).slice(0, 10))}>
          <div className="card-n">02</div>
          <div className="card-t">Rodada rápida</div>
          <div className="card-d">10 questões aleatórias com correção imediata.</div>
        </button>
        <button className="card" disabled={!errosQs.length} onClick={() => iniciar("revisao", embaralhar(errosQs))}>
          <div className="card-n">03</div>
          <div className="card-t">Revisar erros</div>
          <div className="card-d">{errosQs.length ? `${errosQs.length} questões que você errou da última vez.` : "Nenhum erro pendente."}</div>
        </button>
        <button className="card" disabled={!naoVistas.length} onClick={() => iniciar("treino", embaralhar(naoVistas).slice(0, 15))}>
          <div className="card-n">04</div>
          <div className="card-t">Questões inéditas</div>
          <div className="card-d">{naoVistas.length} questões que você ainda não viu.</div>
        </button>
      </div>

      <h3 className="h2" style={{ fontSize: "1.8rem" }}>Treino <em>direcionado</em></h3>
      <p className="lead" style={{ marginBottom: 0 }}>Combine filtros. Sem filtro = todas.</p>

      <div className="sec-label">Domínio</div>
      <div className="chips">
        {Object.entries(DOMINIOS).map(([k, v]) => (
          <button key={k} className={`chip ${doms.includes(+k) ? "on" : ""}`} onClick={() => toggle(doms, setDoms, +k)}>
            {k}. {v.nome}<small>{banco.filter((q) => q.d === +k).length}</small>
          </button>
        ))}
      </div>

      <div className="sec-label">Tipo de questão</div>
      <div className="chips">
        {Object.entries(TIPOS).map(([k, v]) => {
          const n = banco.filter((q) => (k === "multipla" ? q.multi : q.t === k)).length;
          return n ? (
            <button key={k} className={`chip ${tipos.includes(k) ? "on" : ""}`} onClick={() => toggle(tipos, setTipos, k)}>
              {v}<small>{n}</small>
            </button>
          ) : null;
        })}
      </div>

      <div className="sec-label">Serviço</div>
      <div className="chips">
        {servicos.map(([s, n]) => (
          <button key={s} className={`chip ${servs.includes(s) ? "on" : ""}`} onClick={() => toggle(servs, setServs, s)}>
            {s}<small>{n}</small>
          </button>
        ))}
      </div>

      <div className="row">
        <span className="mono-s">{filtradas.length} disponíveis · quantidade:</span>
        {[10, 15, 25, 40].map((n) => (
          <button key={n} className={`chip ${qtd === n ? "on" : ""}`} onClick={() => setQtd(n)}>{n}</button>
        ))}
        <button className="btn pri" disabled={!filtradas.length} onClick={() => iniciar("treino", embaralhar(filtradas).slice(0, qtd))}>
          Iniciar treino →
        </button>
      </div>
    </div>
  );
}

function Questao({ q, sel, setSel, corrigida, mostrarPorque = true }) {
  const abrirConceito = useContext(ConceitoCtx);
  const certas = q.alt.filter((a) => a.ok).map((a) => a.k);
  const clicar = (k) => {
    if (corrigida) return;
    if (q.multi) setSel(sel.includes(k) ? sel.filter((x) => x !== k) : [...sel, k]);
    else setSel([k]);
  };
  return (
    <>
      <div className="q-enun">{q.e}</div>
      {q.c && <pre className="code">{q.c}</pre>}
      {q.multi && !corrigida && <div className="hint" style={{ marginBottom: ".6rem" }}>Selecione {certas.length} alternativas.</div>}
      <div className="alts">
        {q.alt.map((a, i) => {
          let cls = "";
          if (corrigida) {
            if (a.ok) cls = "ok";
            else if (sel.includes(a.k)) cls = "er";
          } else if (sel.includes(a.k)) cls = "sel";
          return (
            <button key={a.k} className={`alt ${cls}`} disabled={corrigida} onClick={() => clicar(a.k)}>
              <span className="alt-k">{String.fromCharCode(65 + i)}</span>
              <span className={`alt-t ${["codigo", "cli"].includes(q.t) && /[(=\-{\/]/.test(a.texto) ? "mono" : ""}`}>{a.texto}</span>
              {corrigida && mostrarPorque && a.porque && <span className="alt-why">{a.ok ? "✓ " : "✗ "}{a.porque}</span>}
            </button>
          );
        })}
      </div>
      {corrigida && conceitoPorServico[q.s] && (
        <button className="btn-teoria" onClick={() => abrirConceito(q.s)}>📖 Ver teoria de {q.s}</button>
      )}
    </>
  );
}

const acertou = (q, sel) => {
  const certas = q.alt.filter((a) => a.ok).map((a) => a.k).sort().join();
  return [...sel].sort().join() === certas;
};

function QuizScreen({ sessao, registrar, finalizar, setTimerNode }) {
  const { modo, questoes } = sessao;
  const simulado = modo === "simulado";
  const [i, setI] = useState(0);
  const [resp, setResp] = useState({}); // idx -> [k]
  const [corr, setCorr] = useState({}); // idx -> bool (treino)
  const [marcadas, setMarcadas] = useState({});
  const [restante, setRestante] = useState(SIMULADO_MIN * 60);
  const [float, setFloat] = useState(null);
  const inicio = useRef(Date.now());
  const q = questoes[i];
  const sel = resp[i] || [];
  const corrigida = !simulado && corr[i] !== undefined;

  const concluir = useCallback(() => {
    finalizar({ respostas: resp, segundos: Math.round((Date.now() - inicio.current) / 1000) });
  }, [resp, finalizar]);

  useEffect(() => {
    if (!simulado) return;
    const id = setInterval(() => setRestante((r) => r - 1), 1000);
    return () => clearInterval(id);
  }, [simulado]);

  useEffect(() => {
    if (simulado && restante <= 0) concluir();
  }, [restante, simulado, concluir]);

  useEffect(() => {
    if (!simulado) { setTimerNode(null); return; }
    setTimerNode(
      <div className="tb-stat"><span className={`timer ${restante < 600 ? "low" : ""}`}>{fmtTempo(Math.max(0, restante))}</span><span className="tb-l">Restante</span></div>
    );
    return () => setTimerNode(null);
  }, [restante, simulado, setTimerNode]);

  const setSel = (v) => setResp((r) => ({ ...r, [i]: v }));
  const nCertas = q.alt.filter((a) => a.ok).length;
  const podeConfirmar = q.multi ? sel.length === nCertas : sel.length === 1;

  const confirmar = (ev) => {
    if (!podeConfirmar || corrigida) return;
    const ok = acertou(q, sel);
    setCorr((c) => ({ ...c, [i]: ok }));
    const xp = registrar(q, ok);
    if (ok && ev?.clientX) {
      setFloat({ x: ev.clientX, y: ev.clientY, xp, key: Date.now() });
    }
  };

  const proxima = () => (i < questoes.length - 1 ? setI(i + 1) : concluir());

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || document.querySelector(".modal")) return;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= q.alt.length && !corrigida) {
        const k = q.alt[n - 1].k;
        if (q.multi) setSel(sel.includes(k) ? sel.filter((x) => x !== k) : [...sel, k]);
        else setSel([k]);
      } else if (e.key === "Enter") {
        if (simulado) { if (i < questoes.length - 1) proxima(); }
        else if (corrigida) proxima();
        else confirmar();
      } else if (e.key === "ArrowRight" && (simulado || corrigida)) proxima();
      else if (e.key === "ArrowLeft" && simulado && i > 0) setI(i - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const respondidas = Object.values(resp).filter((v) => v && v.length).length;

  return (
    <div className="wrap screen" key={i}>
      {float && <div className="xp-float" key={float.key} style={{ left: float.x, top: float.y }}>+{float.xp} XP</div>}
      <div className="q-meta">
        <span className="tag ac">{simulado ? "Simulado" : modo === "revisao" ? "Revisão" : "Treino"}</span>
        <span className="tag">D{q.d} · {DOMINIOS[q.d]?.curto}</span>
        <span className="tag">{q.s}</span>
        <span className="tag">{q.multi ? "Múltipla" : TIPOS[q.t] || q.t}</span>
        <span className="q-num">{String(i + 1).padStart(2, "0")} / {questoes.length}</span>
      </div>

      <Questao q={q} sel={sel} setSel={setSel} corrigida={corrigida} />

      {corrigida && (
        <div className="explic">
          <div className={`explic-l ${corr[i] ? "ok" : "er"}`}>{corr[i] ? "Correto" : "Incorreto"} · dica de prova</div>
          <p>{q.x}</p>
        </div>
      )}

      <div className="q-nav">
        <div style={{ display: "flex", gap: ".6rem", flexWrap: "wrap" }}>
          {simulado && <button className="btn" disabled={i === 0} onClick={() => setI(i - 1)}>← Anterior</button>}
          {simulado && (
            <button className="btn" onClick={() => setMarcadas((m) => ({ ...m, [i]: !m[i] }))}>
              {marcadas[i] ? "★ Marcada" : "☆ Marcar para revisar"}
            </button>
          )}
        </div>
        <div style={{ display: "flex", gap: ".6rem", alignItems: "center", flexWrap: "wrap" }}>
          <span className="hint">teclas 1–{q.alt.length} · Enter</span>
          {simulado ? (
            i < questoes.length - 1 ? (
              <button className="btn pri" onClick={proxima}>Próxima →</button>
            ) : (
              <button className="btn pri" onClick={() => window.confirm(`Entregar o simulado? ${respondidas}/${questoes.length} respondidas.`) && concluir()}>Entregar</button>
            )
          ) : corrigida ? (
            <button className="btn pri" onClick={proxima}>{i < questoes.length - 1 ? "Próxima →" : "Ver resultado"}</button>
          ) : (
            <button className="btn pri" disabled={!podeConfirmar} onClick={confirmar}>Confirmar</button>
          )}
        </div>
      </div>

      {simulado && (
        <>
          <div className="grade">
            {questoes.map((_, k) => (
              <button key={k} className={`${resp[k]?.length ? "resp" : ""} ${marcadas[k] ? "mark" : ""} ${k === i ? "cur" : ""}`} onClick={() => setI(k)}>
                {k + 1}
              </button>
            ))}
          </div>
          <div className="row" style={{ marginTop: "1rem" }}>
            <span className="mono-s">{respondidas}/{questoes.length} respondidas · {Object.values(marcadas).filter(Boolean).length} marcadas</span>
            <button className="btn" onClick={() => window.confirm(`Entregar agora? ${respondidas}/${questoes.length} respondidas.`) && concluir()}>Entregar simulado</button>
          </div>
        </>
      )}
    </div>
  );
}

function Barras({ grupos }) {
  return (
    <div className="bars">
      {grupos.map(({ nome, ok, total }) => {
        const p = pct(ok, total);
        const cor = p >= NOTA_REF ? "var(--ok)" : p >= 50 ? "var(--ac)" : "var(--er)";
        return (
          <div className="bar" key={nome}>
            <span className="bar-n" title={nome}>{nome}</span>
            <span className="bar-track"><i style={{ width: `${p}%`, background: cor }} /></span>
            <span className="bar-v" style={{ color: cor }}>{p}% <span style={{ color: "var(--t3)" }}>({ok}/{total})</span></span>
          </div>
        );
      })}
    </div>
  );
}

function agrupar(itens, chave) {
  const m = {};
  itens.forEach(({ q, ok }) => {
    const k = chave(q);
    m[k] = m[k] || { nome: k, ok: 0, total: 0 };
    m[k].total++;
    if (ok) m[k].ok++;
  });
  return Object.values(m).sort((a, b) => pct(a.ok, a.total) - pct(b.ok, b.total));
}

function ResultScreen({ resultado, go, refazerErros }) {
  const { modo, itens, segundos } = resultado;
  const ok = itens.filter((x) => x.ok).length;
  const p = pct(ok, itens.length);
  const passou = p >= NOTA_REF;
  const [filtro, setFiltro] = useState("erros");
  const lista = itens.filter((x) => (filtro === "erros" ? !x.ok : true));

  return (
    <div className="wrap screen">
      <h2 className="h2">Resultado <em>{modo === "simulado" ? "do simulado" : "da sessão"}</em></h2>
      <div className={`verdict ${passou ? "ok" : "er"}`}>
        {passou ? "Acima da referência de aprovação." : "Abaixo da referência. Revise os erros abaixo."}
      </div>
      <div className="big">
        <div><b style={{ color: passou ? "var(--ok)" : "var(--er)" }}>{p}%</b><span>Aproveitamento</span></div>
        <div><b>{ok}/{itens.length}</b><span>Acertos</span></div>
        <div><b>{fmtTempo(segundos)}</b><span>Tempo</span></div>
        <div><b>{itens.length ? Math.round(segundos / itens.length) : 0}s</b><span>Por questão</span></div>
      </div>
      <p className="mono-s" style={{ marginBottom: "2rem" }}>
        A prova usa pontuação escalada (100–1000, mínimo 720). Os {NOTA_REF}% aqui são só uma referência.
      </p>

      <div className="sec-label">Por domínio</div>
      <Barras grupos={agrupar(itens, (q) => `${q.d}. ${DOMINIOS[q.d]?.nome}`)} />
      <div className="sec-label">Por serviço (piores primeiro)</div>
      <Barras grupos={agrupar(itens, (q) => q.s)} />

      <div className="sec-label">Correção</div>
      <div className="chips">
        <button className={`chip ${filtro === "erros" ? "on" : ""}`} onClick={() => setFiltro("erros")}>Só erros ({itens.length - ok})</button>
        <button className={`chip ${filtro === "todas" ? "on" : ""}`} onClick={() => setFiltro("todas")}>Todas ({itens.length})</button>
      </div>
      {lista.map(({ q, sel, ok: acerto }, n) => (
        <details className="rev" key={q.id + n}>
          <summary>
            <span className="dot" style={{ background: acerto ? "var(--ok)" : "var(--er)" }} />
            <span className="tag">{q.s}</span>
            <span style={{ color: "var(--t2)" }}>{q.e.length > 110 ? q.e.slice(0, 110) + "…" : q.e}</span>
          </summary>
          <div className="rev-body">
            <Questao q={q} sel={sel} setSel={() => {}} corrigida />
            <div className="explic"><div className="explic-l ok">Dica de prova</div><p>{q.x}</p></div>
          </div>
        </details>
      ))}

      <div className="row">
        <button className="btn pri" onClick={() => go("home")}>Voltar ao início</button>
        {itens.some((x) => !x.ok) && <button className="btn" onClick={refazerErros}>Refazer só os erros</button>}
        <button className="btn" onClick={() => go("analise")}>Ver análise geral</button>
      </div>
    </div>
  );
}

function AnaliseScreen({ st, banco, resetar }) {
  const vistos = banco.filter((q) => st.hist[q.id]);
  const itens = vistos.map((q) => ({ q, ok: st.hist[q.id].ultimaOk }));
  const total = st.acertos + st.erros;
  return (
    <div className="wrap screen">
      <h2 className="h2">Sua <em>análise</em></h2>
      <p className="lead">Baseada na última resposta de cada questão. Os piores serviços aparecem primeiro: comece por eles.</p>
      <div className="big">
        <div><b>{vistos.length}/{banco.length}</b><span>Questões vistas</span></div>
        <div><b>{pct(st.acertos, total)}%</b><span>Acerto geral</span></div>
        <div><b>{st.melhorStreak}</b><span>Melhor sequência</span></div>
        <div><b>{st.xp}</b><span>XP</span></div>
      </div>

      {itens.length ? (
        <>
          <div className="sec-label">Por domínio</div>
          <Barras grupos={agrupar(itens, (q) => `${q.d}. ${DOMINIOS[q.d]?.nome}`)} />
          <div className="sec-label">Por tipo</div>
          <Barras grupos={agrupar(itens, (q) => (q.multi ? "Múltipla escolha" : TIPOS[q.t] || q.t))} />
          <div className="sec-label">Por serviço</div>
          <Barras grupos={agrupar(itens, (q) => q.s)} />
        </>
      ) : (
        <p className="lead">Responda algumas questões para ver a análise.</p>
      )}

      <div className="sec-label">Conquistas</div>
      <div className="badges">
        {BADGES_DEF.map((b) => (
          <div key={b.id} className={`badge ${st.badges.includes(b.id) ? "on" : ""}`}>
            <span className="badge-i">{b.icon}</span>
            <span><div className="badge-n">{b.nome}</div><div className="badge-d">{b.desc}</div></span>
          </div>
        ))}
      </div>

      {st.sessoes.length > 0 && (
        <>
          <div className="sec-label">Últimas sessões</div>
          <div className="bars">
            {st.sessoes.slice(-10).reverse().map((s, k) => (
              <div className="bar" key={k}>
                <span className="bar-n">{new Date(s.data).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })} · {s.modo}</span>
                <span className="bar-track"><i style={{ width: `${pct(s.ok, s.total)}%`, background: pct(s.ok, s.total) >= NOTA_REF ? "var(--ok)" : "var(--ac)" }} /></span>
                <span className="bar-v">{pct(s.ok, s.total)}%</span>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="row">
        <button className="btn" onClick={() => window.confirm("Apagar todo o progresso salvo neste navegador?") && resetar()}>Zerar progresso</button>
      </div>
    </div>
  );
}

function ImportarScreen({ st, setExtras }) {
  const [over, setOver] = useState(false);
  const [erro, setErro] = useState("");
  const [copiado, setCopiado] = useState(false);
  const inputRef = useRef();

  const ler = (file) => {
    setErro("");
    const r = new FileReader();
    r.onload = () => {
      try {
        const j = JSON.parse(r.result);
        const lista = (j.questoes || j).map((q, n) => normalizar({ ...q, id: q.id ? `x-${q.id}` : `x-${Date.now()}-${n}` }));
        const invalidas = lista.filter((q) => !q.e || q.a.length < 2 || !q.a.some((a) => a.ok));
        if (!lista.length || invalidas.length) throw new Error(`${invalidas.length} questão(ões) sem enunciado, alternativas ou resposta correta.`);
        const ids = new Set(lista.map((q) => q.id));
        setExtras([...st.extras.filter((q) => !ids.has(q.id)), ...lista]);
      } catch (e) {
        setErro("Não consegui ler o arquivo: " + e.message);
      }
    };
    r.readAsText(file);
  };

  return (
    <div className="wrap screen">
      <h2 className="h2">Importar <em>questões</em></h2>
      <p className="lead">
        Adicione questões extras em JSON (por exemplo, geradas por IA com o prompt abaixo). Elas entram em todos os modos e ficam salvas
        só neste navegador. Revise o conteúdo gerado: IA também erra.
      </p>
      <div
        className={`drop ${over ? "over" : ""}`}
        onClick={() => inputRef.current.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); e.dataTransfer.files[0] && ler(e.dataTransfer.files[0]); }}
      >
        <div style={{ fontSize: "1.8rem", marginBottom: ".6rem" }}>⬆</div>
        <div className="card-t">Arraste um .json ou clique para escolher</div>
        <div className="mono-s">{st.extras.length} questões extras carregadas</div>
        <input ref={inputRef} type="file" accept=".json,application/json" hidden onChange={(e) => e.target.files[0] && ler(e.target.files[0])} />
      </div>
      {erro && <div className="err-box">{erro}</div>}
      {st.extras.length > 0 && (
        <div className="row"><button className="btn" onClick={() => setExtras([])}>Remover questões extras</button></div>
      )}

      <div className="sec-label">Prompt para gerar questões</div>
      <div className="row" style={{ marginTop: 0, marginBottom: ".6rem" }}>
        <button className="btn" onClick={() => { navigator.clipboard.writeText(PROMPT_TEMPLATE); setCopiado(true); setTimeout(() => setCopiado(false), 1800); }}>
          {copiado ? "Copiado ✓" : "Copiar prompt"}
        </button>
      </div>
      <pre className="prompt">{PROMPT_TEMPLATE}</pre>
    </div>
  );
}

/* ───────────────────────── conceitos ───────────────────────── */
function ConceitoCorpo({ c }) {
  return (
    <div className="cc">
      <p className="cc-resumo">{c.resumo}</p>
      {c.quando?.length > 0 && (
        <>
          <div className="cc-l">Quando usar</div>
          <ul>{c.quando.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </>
      )}
      {c.numeros?.length > 0 && (
        <>
          <div className="cc-l">Números que caem na prova</div>
          <ul className="cc-num">{c.numeros.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </>
      )}
      {c.comparar?.length > 0 && (
        <>
          <div className="cc-l">Comparações e conceitos-chave</div>
          <ul>{c.comparar.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </>
      )}
      {c.codigo && (
        <>
          <div className="cc-l">Código / CLI</div>
          <pre className="code">{c.codigo}</pre>
        </>
      )}
      {c.pegadinhas?.length > 0 && (
        <>
          <div className="cc-l er">Pegadinhas</div>
          <ul className="cc-peg">{c.pegadinhas.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </>
      )}
    </div>
  );
}

function ConceitoModal({ s, fechar }) {
  const c = conceitoPorServico[s];
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && fechar();
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [fechar]);
  if (!c) return null;
  return (
    <div className="modal-bg" onClick={fechar}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={`Teoria de ${c.s}`}>
        <div className="modal-top">
          <div><span className="tag">{c.cat}</span><h3 className="cc-h">{c.s}</h3></div>
          <button className="btn" onClick={fechar}>Fechar ✕</button>
        </div>
        <ConceitoCorpo c={c} />
      </div>
    </div>
  );
}

function ConceitosScreen({ banco, st, iniciar }) {
  const [cat, setCat] = useState("");
  const [busca, setBusca] = useState("");
  const [abertos, setAbertos] = useState({});
  const termo = busca.trim().toLowerCase();
  const lista = CONCEITOS.filter(
    (c) => (!cat || c.cat === cat) && (!termo || JSON.stringify(c).toLowerCase().includes(termo))
  );
  const stats = (s) => {
    const qs = banco.filter((q) => q.s === s);
    const vistas = qs.filter((q) => st.hist[q.id]);
    const ok = vistas.filter((q) => st.hist[q.id].ultimaOk).length;
    return { qs, vistas: vistas.length, ok };
  };

  return (
    <div className="wrap screen">
      <h2 className="h2">Conceitos <em>por serviço</em></h2>
      <p className="lead">
        Resumo de cada serviço do banco: quando usar, números que caem na prova, comparações, código e pegadinhas.
        Leia a teoria e treine o serviço logo em seguida.
      </p>
      <input className="busca" placeholder="Buscar (ex.: visibility, RCU, IMDSv2, Guardrails)…" value={busca} onChange={(e) => setBusca(e.target.value)} />
      <div className="chips" style={{ margin: "1rem 0 1.5rem" }}>
        <button className={`chip ${!cat ? "on" : ""}`} onClick={() => setCat("")}>Todos<small>{CONCEITOS.length}</small></button>
        {CATEGORIAS.map((k) => (
          <button key={k} className={`chip ${cat === k ? "on" : ""}`} onClick={() => setCat(k)}>
            {k}<small>{CONCEITOS.filter((c) => c.cat === k).length}</small>
          </button>
        ))}
      </div>
      {!lista.length && <p className="lead">Nada encontrado para “{busca}”.</p>}
      {lista.map((c) => {
        const { qs, vistas, ok } = stats(c.s);
        const aberto = abertos[c.s] || !!termo;
        return (
          <details key={c.s} className="rev conc" open={aberto} onToggle={(e) => { const v = e.currentTarget.open; setAbertos((a) => (a[c.s] === v ? a : { ...a, [c.s]: v })); }}>
            <summary>
              <span className="cc-nome">{c.s}</span>
              <span className="tag">{c.cat}</span>
              <span className="mono-s" style={{ marginLeft: "auto" }}>
                {qs.length} questões{vistas ? ` · ${pct(ok, vistas)}% de acerto` : ""}
              </span>
            </summary>
            <div className="rev-body">
              <ConceitoCorpo c={c} />
              {qs.length > 0 && (
                <div className="row" style={{ marginTop: "1.2rem" }}>
                  <button className="btn pri" onClick={() => iniciar("treino", embaralhar(qs))}>Treinar {c.s} ({qs.length}) →</button>
                </div>
              )}
            </div>
          </details>
        );
      })}
    </div>
  );
}

/* ───────────────────────── comparativos ───────────────────────── */
function ComparativosScreen({ banco, st, iniciar }) {
  return (
    <div className="wrap screen">
      <h2 className="h2">Comparativos <em>lado a lado</em></h2>
      <p className="lead">Recursos que a prova costuma confundir, comparados ponto a ponto, com o conceito de cada um e as questões do tema.</p>
      {COMPARATIVOS.map((c) => {
        const qs = c.questoes.map((id) => banco.find((q) => q.id === id)).filter(Boolean);
        const vistas = qs.filter((q) => st.hist[q.id]);
        const ok = vistas.filter((q) => st.hist[q.id].ultimaOk).length;
        return (
          <details key={c.id} className="rev conc" open={COMPARATIVOS.length === 1}>
            <summary>
              <span className="cc-nome">{c.titulo}</span>
              <span className="mono-s" style={{ marginLeft: "auto" }}>{qs.length} questões{vistas.length ? ` · ${pct(ok, vistas.length)}% de acerto` : ""}</span>
            </summary>
            <div className="rev-body cc">
              <p className="mono-s" style={{ marginBottom: ".6rem" }}>{c.sub}</p>
              <p className="cc-resumo">{c.resumo}</p>
              <div className="cc-l">Tabela comparativa</div>
              <div className="cmp-tab">
                <table>
                  <thead><tr><th>Aspecto</th>{c.colunas.map((k) => <th key={k}>{k}</th>)}</tr></thead>
                  <tbody>{c.linhas.map(([asp, ...vals]) => (
                    <tr key={asp}><th>{asp}</th>{vals.map((v, i) => <td key={i}>{v}</td>)}</tr>
                  ))}</tbody>
                </table>
              </div>
              <div className="cc-l">Conceito de cada um</div>
              <div className="cmp-lados">
                {c.lados.map((l) => (
                  <div key={l.nome} className="cmp-lado">
                    <h4>{l.nome}</h4>
                    <p>{l.conceito}</p>
                    <ol>{l.fluxo.map((f, i) => <li key={i}>{f}</li>)}</ol>
                    <pre className="code">{l.codigo}</pre>
                  </div>
                ))}
              </div>
              <div className="cc-l">Como decidir na prova</div>
              <ul>{c.decisao.map((x, i) => <li key={i}>{x}</li>)}</ul>
              <div className="cc-l er">Pegadinhas</div>
              <ul className="cc-peg">{c.pegadinhas.map((x, i) => <li key={i}>{x}</li>)}</ul>
              {qs.length > 0 && (
                <div className="row" style={{ marginTop: "1.2rem" }}>
                  <button className="btn pri" onClick={() => iniciar("treino", embaralhar(qs))}>Treinar este comparativo ({qs.length}) →</button>
                </div>
              )}
            </div>
          </details>
        );
      })}
    </div>
  );
}

/* ───────────────────────── comandos ───────────────────────── */
function CopiarBtn({ txt }) {
  const [ok, setOk] = useState(false);
  return (
    <button className="cmd-copy" onClick={() => navigator.clipboard?.writeText(txt).then(() => { setOk(true); setTimeout(() => setOk(false), 1200); })}>
      {ok ? "copiado ✓" : "copiar"}
    </button>
  );
}

function ComandosScreen() {
  const [cat, setCat] = useState("");
  const [busca, setBusca] = useState("");
  const [abertos, setAbertos] = useState({});
  const termo = busca.trim().toLowerCase();
  const catDe = (s) => conceitoPorServico[s]?.cat || "";
  const total = COMANDOS.reduce((n, g) => n + g.itens.length, 0);
  const lista = COMANDOS.filter((g) => !cat || catDe(g.s) === cat)
    .map((g) => ({ ...g, itens: !termo || g.s.toLowerCase().includes(termo) ? g.itens : g.itens.filter((i) => JSON.stringify(i).toLowerCase().includes(termo)) }))
    .filter((g) => g.itens.length);
  return (
    <div className="wrap screen">
      <h2 className="h2">Comandos <em>por serviço</em></h2>
      <p className="lead">
        {total} comandos de {COMANDOS.length} serviços, para consulta. Você não precisa decorar a sintaxe: a prova cobra saber
        qual operação (API) resolve cada cenário e os parâmetros que mudam o comportamento. Por isso, cada item mostra o nome da API,
        o que ela faz e a dica de prova.
      </p>
      <input className="busca" placeholder="Buscar (ex.: receipt-handle, assume-role, CAPABILITY, invalidation)…" value={busca} onChange={(e) => setBusca(e.target.value)} />
      <div className="chips" style={{ margin: "1rem 0 1.5rem" }}>
        <button className={`chip ${!cat ? "on" : ""}`} onClick={() => setCat("")}>Todos<small>{COMANDOS.length}</small></button>
        {CATEGORIAS.map((k) => (
          <button key={k} className={`chip ${cat === k ? "on" : ""}`} onClick={() => setCat(k)}>
            {k}<small>{COMANDOS.filter((g) => catDe(g.s) === k).length}</small>
          </button>
        ))}
      </div>
      {!lista.length && <p className="lead">Nada encontrado para “{busca}”.</p>}
      {lista.map((g) => (
        <details key={g.s} className="rev conc" open={abertos[g.s] || !!termo} onToggle={(e) => { const v = e.currentTarget.open; setAbertos((a) => (a[g.s] === v ? a : { ...a, [g.s]: v })); }}>
          <summary>
            <span className="cc-nome">{g.s}</span>
            <span className="tag">{catDe(g.s)}</span>
            <span className="mono-s" style={{ marginLeft: "auto" }}>{g.itens.length} comandos</span>
          </summary>
          <div className="rev-body">
            {g.itens.map((i, n) => (
              <div key={n} className="cmd">
                <div className="cmd-top">
                  <span className="cmd-api">{i.api}</span>
                  <span className="cmd-o">{i.o}</span>
                  <CopiarBtn txt={i.cli} />
                </div>
                <pre className="code">{i.cli}</pre>
                {i.p && <p className="cmd-p"><b>PROVA</b>{i.p}</p>}
              </div>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}

/* ───────────────────────── app ───────────────────────── */
export default function App() {
  const [st, setSt] = useState(carregar);
  const [tela, setTela] = useState(() => (carregar().nome ? "home" : "welcome"));
  const [sessao, setSessao] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [toast, setToast] = useState(null);
  const [timerNode, setTimerNode] = useState(null);
  const [conceito, setConceito] = useState(null);
  const fecharConceito = useCallback(() => setConceito(null), []);

  useEffect(() => {
    localStorage.setItem(LS, JSON.stringify(st));
  }, [st]);

  const banco = useMemo(() => [...BANCO, ...st.extras.map(normalizar)], [st.extras]);

  const ganhar = (ids) => {
    const novos = ids.filter((id) => !st.badges.includes(id));
    if (novos.length) {
      const b = BADGES_DEF.find((x) => x.id === novos[0]);
      setToast({ txt: `${b.icon} Conquista: ${b.nome}`, key: Date.now() });
    }
    return novos;
  };

  const registrar = (q, ok) => {
    const xp = ok ? 10 + Math.min(st.streak, 10) * 2 : 0;
    setSt((s) => {
      const streak = ok ? s.streak + 1 : 0;
      const hist = { ...s.hist, [q.id]: { n: (s.hist[q.id]?.n || 0) + 1, ok: (s.hist[q.id]?.ok || 0) + (ok ? 1 : 0), ultimaOk: ok } };
      const vistas = Object.keys(hist).length;
      const codigoOk = Object.entries(hist).filter(([id, h]) => h.ultimaOk && ["codigo", "cli"].includes(banco.find((b) => b.id === id)?.t)).length;
      const cand = ["start"];
      if (streak >= 3) cand.push("streak3");
      if (streak >= 5) cand.push("streak5");
      if (streak >= 10) cand.push("streak10");
      if (vistas >= banco.length / 2) cand.push("half");
      if (vistas >= banco.length) cand.push("complete");
      if (codigoOk >= 10) cand.push("code");
      const novos = cand.filter((id) => !s.badges.includes(id));
      if (novos.length) {
        const b = BADGES_DEF.find((x) => x.id === novos[0]);
        setTimeout(() => setToast({ txt: `${b.icon} Conquista: ${b.nome}`, key: Date.now() }), 0);
      }
      return {
        ...s,
        xp: s.xp + xp,
        streak,
        melhorStreak: Math.max(s.melhorStreak, streak),
        acertos: s.acertos + (ok ? 1 : 0),
        erros: s.erros + (ok ? 0 : 1),
        hist,
        badges: [...s.badges, ...novos],
      };
    });
    return xp;
  };

  const iniciar = (modo, lista) => {
    if (!lista.length) return;
    setSessao({ modo, questoes: lista.map(prepararQuestao), id: Date.now() });
    setTela("quiz");
    window.scrollTo(0, 0);
  };

  const finalizar = useCallback(
    ({ respostas, segundos }) => {
      const itens = sessao.questoes.map((q, k) => {
        const sel = respostas[k] || [];
        return { q, sel, ok: sel.length > 0 && acertou(q, sel) };
      });
      const ok = itens.filter((x) => x.ok).length;
      const p = pct(ok, itens.length);
      if (sessao.modo === "simulado") itens.forEach(({ q, ok: a }) => registrar(q, a));
      const extra = [];
      if (sessao.modo === "simulado" && p >= NOTA_REF) extra.push("pass");
      if (itens.length >= 10 && ok === itens.length) extra.push("ace");
      const novos = ganhar(extra);
      setSt((s) => ({
        ...s,
        badges: [...new Set([...s.badges, ...novos])],
        sessoes: [...s.sessoes, { data: Date.now(), modo: sessao.modo, ok, total: itens.length }].slice(-50),
      }));
      setResultado({ modo: sessao.modo, itens, segundos });
      setSessao(null);
      setTela("resultado");
      window.scrollTo(0, 0);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sessao, st]
  );

  const go = (t) => {
    if (tela === "quiz" && t !== "quiz" && !window.confirm("Sair da sessão atual? O progresso desta sessão será perdido.")) return;
    setSessao(null);
    setTela(t);
    window.scrollTo(0, 0);
  };

  return (
    <ConceitoCtx.Provider value={setConceito}>
      <style>{S}</style>
      {conceito && <ConceitoModal s={conceito} fechar={fecharConceito} />}
      <div className="grid-bg" />
      {toast && <div className="toast" key={toast.key}>{toast.txt}</div>}

      {tela === "welcome" ? (
        <WelcomeScreen onStart={(nome) => { setSt((s) => ({ ...s, nome })); setTela("home"); }} />
      ) : (
        <>
          <TopBar
            st={st}
            go={go}
            timer={timerNode}
            progresso={tela === "quiz" ? null : pct(Object.keys(st.hist).length, banco.length)}
          />
          {tela === "home" && <HomeScreen st={st} banco={banco} iniciar={iniciar} />}
          {tela === "quiz" && sessao && (
            <QuizScreen key={sessao.id} sessao={sessao} registrar={registrar} finalizar={finalizar} setTimerNode={setTimerNode} />
          )}
          {tela === "resultado" && resultado && (
            <ResultScreen
              resultado={resultado}
              go={go}
              refazerErros={() => iniciar("revisao", embaralhar(resultado.itens.filter((x) => !x.ok).map((x) => banco.find((b) => b.id === x.q.id)).filter(Boolean)))}
            />
          )}
          {tela === "analise" && (
            <AnaliseScreen st={st} banco={banco} resetar={() => { localStorage.removeItem(LS); setSt({ ...estadoInicial(), nome: st.nome }); }} />
          )}
          {tela === "conceitos" && <ConceitosScreen banco={banco} st={st} iniciar={iniciar} />}
          {tela === "comparativos" && <ComparativosScreen banco={banco} st={st} iniciar={iniciar} />}
          {tela === "comandos" && <ComandosScreen />}
          {tela === "importar" && <ImportarScreen st={st} setExtras={(extras) => setSt((s) => ({ ...s, extras }))} />}
          <footer className="ft">
            <span>Projeto de estudo independente · não afiliado à AWS</span>
            <span>{banco.length} questões · progresso salvo localmente</span>
          </footer>
        </>
      )}
    </ConceitoCtx.Provider>
  );
}
