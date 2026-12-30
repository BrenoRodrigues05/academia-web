import BaseCrudService from "@/api/BaseCrudService";
import api from "@/api/axios";
import AlunoService from "@/features/alunos/services/AlunoService";
import PlanoService from "@/features/planos/api/PlanoService";
import type { Matricula } from "../types";

class MatriculaService extends BaseCrudService<Matricula> {
    constructor() {
        super("/matriculas");
    }

    async loadReferenceData() {
        const [alunos, planos] = await Promise.all([
        AlunoService.findAll(),
        PlanoService.findAll(),
        ]);

        return {
        alunos: alunos.content,
        planos: planos.content,
        };
    }

    async getAlunos() {
        return AlunoService.findAll();
    }

    async getPlanos() {
        return PlanoService.findAll();
    }

    async getMeuPlano() {
        const response = await api.get(`${this.endpoint}/me`);
        return response.data;
    }

    async findByAluno(id: number) {
        const response = await api.get(`${this.endpoint}/aluno/${id}`);
        return response.data;
    }

    async findByPlano(id: number) {
        const response = await api.get(`${this.endpoint}/plano/${id}`);
        return response.data;
    }

    async findAtivas() {
        const response = await api.get(`${this.endpoint}/ativas`);
        return response.data;
    }

    async alterarStatus(id: number, novoStatus: boolean) {
        const response = await api.patch(`${this.endpoint}/${id}/ativo`, null, {
        params: { novoStatus },
        });
        return response.data;
    }

    async editarPlano(
        idMatricula: number,
        idPlano: number,
        diaVencimento?: number
    ) {
        const response = await api.put<Matricula>(
        `${this.endpoint}/${idMatricula}/plano/${idPlano}`,
        diaVencimento === undefined ? undefined : { diaVencimento }
        );
        return response.data;
    }
}

export default new MatriculaService();