import { BANCO, DOMINIOS } from "../src/questoes/index.js";
import { conceitoPorServico } from "../src/conceitos.js";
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
  if (prob.length) { erros++; console.log(q.id, prob.join("; ")); }
}
const por = {};
for (const q of BANCO) por[q.d] = (por[q.d] || 0) + 1;
console.log("Total:", BANCO.length, "| por domínio:", por, "| múltiplas:", BANCO.filter((q) => q.multi).length);
process.exit(erros ? 1 : 0);
