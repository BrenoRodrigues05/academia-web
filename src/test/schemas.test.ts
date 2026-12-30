import { describe, expect, it } from "vitest";
import { alunoSchema } from "@/features/alunos/validation/alunoSchema";
import { personalSchema } from "@/features/personais/validation/personalSchema";
import { matriculaSchema } from "@/features/matriculas/validation/matriculasSchema";
import { produtoSchema } from "@/features/loja/validation/produtoSchema";
import { planoSchema } from "@/features/planos/validation/planoSchema";
import { exercicioSchema } from "@/features/exercicios/validation/exercicioSchema";
import { treinoSchema } from "@/features/treinos/validation/treinoSchema";
import { registerSchema } from "@/features/auth/validation/registerSchema";
import { GrupoMuscular } from "@/shared/enums/GrupoMuscular";
import { TipoPlano } from "@/shared/enums/TipoPlano";

describe("schemas de validação", () => {
  it("valida dados válidos de aluno", () => {
    const result = alunoSchema.safeParse({
      nome: "Ana Silva",
      email: "ana@teste.com",
      telefone: "11999999999",
      dataNascimento: "2000-01-01",
      sexo: "FEMININO",
    });
    expect(result.success).toBe(true);
  });

  it("rejeita e-mail inválido de aluno", () => {
    const result = alunoSchema.safeParse({
      nome: "Ana Silva", email: "invalido", telefone: "11999999999",
      dataNascimento: "2000-01-01", sexo: "FEMININO",
    });
    expect(result.success).toBe(false);
  });

  it("valida dados válidos de personal", () => {
    expect(personalSchema.safeParse({
      nome: "Bruno", sobrenome: "Costa", email: "bruno@teste.com",
      telefone: "11999999999", cref: "123456-G/SP", sexo: "MASCULINO",
    }).success).toBe(true);
  });

  it("valida matrícula com aluno e plano positivos", () => {
    expect(matriculaSchema.safeParse({
      alunoId: 1, planoId: 2, ativa: true, diaVencimento: 31,
    }).success).toBe(true);
    expect(matriculaSchema.safeParse({
      alunoId: 0, planoId: 0, ativa: true, diaVencimento: 28,
    }).success).toBe(false);
    expect(matriculaSchema.safeParse({
      alunoId: 1, planoId: 2, ativa: true, diaVencimento: 32,
    }).success).toBe(false);
    expect(matriculaSchema.safeParse({
      alunoId: 1, planoId: 2, ativa: true,
    }).success).toBe(false);
  });

  it("converte preço e estoque de produto", () => {
    const parsed = produtoSchema.parse({ nome: "Whey", preco: "89.90", estoque: "12" });
    expect(parsed.preco).toBe(89.9);
    expect(parsed.estoque).toBe(12);
  });

  it("rejeita preço negativo e estoque decimal", () => {
    expect(produtoSchema.safeParse({ nome: "Whey", preco: -1, estoque: 1 }).success).toBe(false);
    expect(produtoSchema.safeParse({ nome: "Whey", preco: 10, estoque: 1.5 }).success).toBe(false);
  });

  it("valida plano e imagem opcional", () => {
    expect(planoSchema.safeParse({
      nome: "Mensal", descricao: "Plano completo", valor: "99.90",
      tipo: TipoPlano.MENSAL, imagemUrl: "",
    }).success).toBe(true);
  });

  it("valida exercício com grupo muscular", () => {
    expect(exercicioSchema.safeParse({
      nome: "Supino", grupoMuscular: GrupoMuscular.PEITORAL,
      descricao: "Movimento de peito",
    }).success).toBe(true);
  });

  it("valida cadastro completo", () => {
    expect(registerSchema.safeParse({
      login: "aluno1", senha: "123456", nome: "Aluno Teste",
      email: "aluno@teste.com", dataNascimento: "2000-01-01",
      telefone: "11999999999", sexo: "MASCULINO", planoId: 1, diaVencimento: 10,
    }).success).toBe(true);
  });

  it("exige um dia de vencimento válido no cadastro", () => {
    const base = {
      login: "aluno1", senha: "123456", nome: "Aluno Teste",
      email: "aluno@teste.com", dataNascimento: "2000-01-01",
      telefone: "11999999999", sexo: "MASCULINO", planoId: 1,
    };
    expect(registerSchema.safeParse(base).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, diaVencimento: 15 }).success).toBe(true);
  });

  it("rejeita período inválido e exercícios duplicados", () => {
    const base = {
      nome: "Treino A", alunoId: 1, personalId: 2,
      dataInicio: "2026-10-10", dataFim: "2026-10-01",
      itens: [{ exercicioId: 3, series: 3, repeticoes: 12, descansoSegundos: 60 }],
    };
    expect(treinoSchema.safeParse(base).success).toBe(false);

    const duplicate = {
      ...base,
      dataFim: "2026-10-20",
      itens: [
        { exercicioId: 3, series: 3, repeticoes: 12, descansoSegundos: 60 },
        { exercicioId: 3, series: 4, repeticoes: 10, descansoSegundos: 60 },
      ],
    };
    expect(treinoSchema.safeParse(duplicate).success).toBe(false);
  });
});
