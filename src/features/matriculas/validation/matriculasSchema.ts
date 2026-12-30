import { z } from "zod";
import { DIAS_VENCIMENTO } from "../constants";

export const matriculaSchema = z.object({
    alunoId: z
        .number({ message: "Selecione um aluno." })
        .positive("Aluno inválido."),

    planoId: z
        .number({ message: "Selecione um plano." })
        .positive("Plano inválido."),

    ativa: z.boolean(),

    diaVencimento: z
        .number({ message: "Selecione o dia do vencimento." })
        .int("Selecione um dia válido.")
        .min(DIAS_VENCIMENTO[0], "Selecione um dia válido.")
        .max(DIAS_VENCIMENTO[DIAS_VENCIMENTO.length - 1], "Selecione um dia entre 1 e 31."),
});

export type MatriculaFormData = z.infer<typeof matriculaSchema>;