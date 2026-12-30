import { z } from "zod";
import { DIAS_VENCIMENTO } from "@/features/matriculas/constants";

export const registerSchema = z.object({
    login: z.string().min(3, "O login deve ter pelo menos 3 caracteres"),
    senha: z.string().min(6, "A senha deve ter pelo menos 6 caracteres"),
    nome: z.string().min(3, "Informe seu nome completo"),
    email: z.string().email("E-mail inválido"),
    dataNascimento: z.string().min(1, "Data de nascimento é obrigatória"),
    telefone: z.string().min(8, "Informe um telefone válido"),
    sexo: z.string().min(1, "Selecione o sexo"),
    planoId: z.number().min(1, "Selecione um plano"),
    diaVencimento: z
        .number({ message: "Selecione o dia do vencimento." })
        .int("Selecione um dia válido.")
        .min(DIAS_VENCIMENTO[0], "Selecione um dia válido.")
        .max(DIAS_VENCIMENTO[DIAS_VENCIMENTO.length - 1], "Selecione um dia entre 1 e 31."),
});

export type RegisterFormData = z.infer<typeof registerSchema>;