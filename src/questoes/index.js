import d1 from "./d1.js";
import d2 from "./d2.js";
import d3 from "./d3.js";
import d4 from "./d4.js";

export const DOMINIOS = {
  1: { nome: "Desenvolvimento", curto: "Dev" },
  2: { nome: "Segurança", curto: "Seg" },
  3: { nome: "Implantação", curto: "Deploy" },
  4: { nome: "Troubleshooting e otimização", curto: "Trouble" },
};

export const TIPOS = {
  conceito: "Conceito",
  codigo: "Código",
  cli: "CLI",
  console: "Console",
  calculo: "Cálculo",
  erro: "Erro → causa",
  ordem: "Ordem",
  multipla: "Múltipla escolha",
};

// Normaliza: a: [[texto, ok, porque]] ou [{texto, correta, porque}]
export function normalizar(q) {
  const a = (q.a || q.alternativas || []).map((x) =>
    Array.isArray(x) ? { texto: x[0], ok: !!x[1], porque: x[2] || "" } : { texto: x.texto, ok: !!(x.correta ?? x.ok), porque: x.porque || "" }
  );
  return {
    id: String(q.id),
    d: Number(q.d ?? q.dominio ?? 1),
    s: q.s || q.servico || "Geral",
    t: q.t || q.tipo || "conceito",
    e: q.e || q.enunciado || "",
    c: q.c || q.codigo || "",
    a,
    x: q.x || q.explicacao || "",
    multi: a.filter((y) => y.ok).length > 1,
  };
}

export const BANCO = [...d1, ...d2, ...d3, ...d4].map(normalizar);
