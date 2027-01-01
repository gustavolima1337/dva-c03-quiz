import { BANCO, DOMINIOS } from "../src/questoes/index.js";
import { conceitoPorServico } from "../src/conceitos.js";
import { COMPARATIVOS } from "../src/comparativos.js";
import { COMANDOS } from "../src/comandos.js";
let erros = 0;
const ids = new Set();
for (const q of BANCO) {
  const ok = q.a.filter((a) => a.ok).length;
  const prob = [];
  if (ids.has(q.id)) prob.push("id duplicado");
  ids.add(q.id);
  if (!DOMINIOS[q.d]) prob.push("domínio inválido");
  if (q.a.length < 4) prob.push("menos de 4 alternativas");
  if (ok < 1) prob.push("sem alternativa correta");
  if (ok > 1 && !/Escolha \d/.test(q.e)) prob.push("múltipla sem '(Escolha N)'");
  if (ok > 1 && !q.e.includes(`Escolha ${ok}`)) prob.push(`enunciado não bate com ${ok} corretas`);
  if (q.a.some((a) => !a.porque)) prob.push("alternativa sem 'porque'");
  if (!q.x) prob.push("sem explicação");
  if (!conceitoPorServico[q.s]) prob.push(`serviço sem conceito: ${q.s}`);
  // Anti-viés: na prova real as erradas são plausíveis e do mesmo tamanho da correta.
  const media = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
  const mCertas = media(q.a.filter((a) => a.ok).map((a) => a.texto.length));
  const mErradas = media(q.a.filter((a) => !a.ok).map((a) => a.texto.length));
  const curtas = mCertas < 40 && mErradas < 40; // nomes curtos (ex.: "Rolling") não revelam a resposta
  if (!curtas && mCertas > mErradas * 1.3) prob.push(`correta muito mais longa (${mCertas.toFixed(0)} vs ${mErradas.toFixed(0)} car.)`);
  if (!curtas && mCertas < mErradas * 0.6) prob.push(`correta muito mais curta (${mCertas.toFixed(0)} vs ${mErradas.toFixed(0)} car.)`);
  if (prob.length) { erros++; console.log(q.id, prob.join("; ")); }
}
// A correta não pode ser "a mais longa" com frequência (no acaso seria ~25%).
const unicas = BANCO.filter((q) => !q.multi);
const maisLonga = unicas.filter((q) => {
  const c = q.a.find((a) => a.ok).texto.length;
  return q.a.every((a) => a.ok || a.texto.length < c);
}).length;
const taxa = maisLonga / unicas.length;
console.log(`Correta é a mais longa em ${maisLonga}/${unicas.length} (${(taxa * 100).toFixed(0)}%) — aceitável entre 15% e 35%`);
if (taxa > 0.35 || taxa < 0.15) erros++;
for (const c of COMPARATIVOS) for (const id of c.questoes) if (!ids.has(id)) { erros++; console.log(`comparativo ${c.id}: questão inexistente ${id}`); }
for (const g of COMANDOS) if (!conceitoPorServico[g.s]) { erros++; console.log(`comandos: serviço sem conceito ${g.s}`); }
for (const s of Object.keys(conceitoPorServico)) if (!COMANDOS.some((g) => g.s === s)) { erros++; console.log(`comandos: faltam comandos de ${s}`); }
console.log("Comandos:", COMANDOS.reduce((n, g) => n + g.itens.length, 0), "em", COMANDOS.length, "serviços");
const por = {};
for (const q of BANCO) por[q.d] = (por[q.d] || 0) + 1;
console.log("Total:", BANCO.length, "| por domínio:", por, "| múltiplas:", BANCO.filter((q) => q.multi).length);
process.exit(erros ? 1 : 0);
