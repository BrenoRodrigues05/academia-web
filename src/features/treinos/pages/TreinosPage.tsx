import { useEffect, useState } from "react";
import { Box, TextField, FormControl, InputLabel, Select, MenuItem } from "@mui/material";

import CrudPage from "@/components/crud/CrudPage";
import CrudToolbar from "@/components/crud/CrudToolbar";
import ConfirmDialog from "@/components/feedback/ConfirmDialog";
import { LoadingOverlay, EmptyState, ErrorState } from "@/components/feedback";
import { AppPagination, AppLoading } from "@/components/ui";
import AppSnackbar from "@/components/feedback/AppSnackbar";

import useTreinos from "../hooks/useTreinos";
import useAlunos from "@/features/alunos/hooks/useAlunos";
import useExercicios from "@/features/exercicios/hooks/useExercicios";
import usePersonais from "@/features/personais/hooks/usePersonais";
import PersonalService from "@/features/personais/api/PersonalService";

import TreinoDialog from "../components/TreinoDialog";
import TreinoTable from "../components/TreinoTable";
import ReatribuirPersonalDialog from "../components/ReatribuirPersonalDialog";
import AlunoTreinoView from "../components/AlunoTreinoView"; 

import type { Treino } from "../types";
import type { TreinoFormData } from "../validation/treinoSchema";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { UserRole } from "@/shared/enums/UserRole"; 

async function findPersonalIdByUser(userId: number, login: string) {
    const normalizedLogin = login.trim().toLowerCase();
    let page = 0;
    let totalPages = 1;

    while (page < totalPages) {
        const response = await PersonalService.findAll(page, 100);
        const personal = response.content.find(
            (candidate) =>
                (candidate.usuario?.id !== undefined &&
                    String(candidate.usuario.id) === String(userId)) ||
                candidate.email.trim().toLowerCase() === normalizedLogin
        );

        if (personal) return personal.id;

        totalPages = response.totalPages;
        page += 1;
    }

    return undefined;
}

export default function TreinoPage() {
    const { user } = useAuth();

    if (user?.role === UserRole.ALUNO) {
        return <AlunoTreinoView />;
    }
    const isAdminOrSuperAdmin = Boolean(
        user?.role && [
            "SUPER_ADMIN", 
            "ADMIN"
        ].includes(user.role)
    );
    const isPersonal = user?.role === UserRole.PERSONAL;

    const { data: personaisData } = usePersonais(); 
    const personais = personaisData?.content ?? (Array.isArray(personaisData) ? personaisData : []);
    const personalLogado = personais.find(
        (personal) =>
            (user?.id !== undefined &&
                personal.usuario?.id !== undefined &&
                String(personal.usuario.id) === String(user.id)) ||
            personal.email?.trim().toLowerCase() === user?.login?.trim().toLowerCase()
    );
    const [personalIdByUser, setPersonalIdByUser] = useState<number>();

    useEffect(() => {
        if (!isPersonal || !user?.login) return;

        let active = true;
        findPersonalIdByUser(user.id, user.login)
            .then((personalId) => {
                if (active && personalId !== undefined) {
                    setPersonalIdByUser(personalId);
                }
            })
            .catch((error) => {
                console.error("Erro ao identificar o cadastro do personal logado:", error);
            });

        return () => {
            active = false;
        };
    }, [isPersonal, user?.login]);

    const currentPersonalId = user?.personalId ?? personalIdByUser ?? personalLogado?.id;
    const formPersonalId = currentPersonalId ?? user?.id ?? 0;

    function canManageTreino(treino: Treino) {
        if (!isPersonal) return true;

        const personalIdTreino = treino.personal?.id ?? treino.personalId;
        const treinoUserId = treino.personal?.usuario?.id;
        const treinoPersonalEmail = treino.personal?.email?.trim().toLowerCase();
        const usuarioLogin = user?.login?.trim().toLowerCase();
        const vinculadoAoUsuarioLogado =
            user?.id !== undefined &&
            treinoUserId !== undefined &&
            String(treinoUserId) === String(user.id);
        const vinculadoAoLoginDoPersonal =
            Boolean(treinoPersonalEmail && usuarioLogin) &&
            treinoPersonalEmail === usuarioLogin;
        const vinculadoAoCadastroDoPersonal =
            currentPersonalId !== undefined &&
            personalIdTreino !== undefined &&
            String(personalIdTreino) === String(currentPersonalId);

        return (
            vinculadoAoUsuarioLogado ||
            vinculadoAoLoginDoPersonal ||
            vinculadoAoCadastroDoPersonal
        );
    }

    const treinoHook = useTreinos();
    const alunoHook = useAlunos();
    const exercicioHook = useExercicios();

    const [dialogOpen, setDialogOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [selectedTreino, setSelectedTreino] = useState<Treino | undefined>();

    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [treinoTarget, setTreinoTarget] = useState<Treino | null>(null);

    const [treinoParaReatribuir, setTreinoParaReatribuir] = useState<Treino | null>(null);

    const [searchTerm, setSearchTerm] = useState("");
    const [alunoFilter, setAlunoFilter] = useState<string>("todos");
    const [personalFilter, setPersonalFilter] = useState<string>("todos");
    const [statusFilter, setStatusFilter] = useState<string>("todos");

    useEffect(() => {
        alunoHook.reload();
        exercicioHook.reload();
    }, []);

    function handleNovo() {
        setSelectedTreino(undefined);
        setDialogOpen(true);
    }

    function handleEditar(treino: Treino) {
        if (!canManageTreino(treino)) return;
        setSelectedTreino(treino);
        setDialogOpen(true);
    }

    function handleClose() {
        if (!submitting) {
            setDialogOpen(false);
            setSelectedTreino(undefined);
        }
    }

    async function handleSubmit(data: TreinoFormData) {
        if (selectedTreino && !canManageTreino(selectedTreino)) {
            handleClose();
            return;
        }
        setSubmitting(true);
        try {
            if (selectedTreino) {
                await treinoHook.update(selectedTreino.id, data);
            } else {
                await treinoHook.create(data);
            }
            handleClose();
        } catch (error) {
            console.error("Erro ao salvar treino:", error);
        } finally {
            setSubmitting(false);
        }
    }

    function handleSolicitarExclusao(treino: Treino) {
        if (!canManageTreino(treino)) return;
        setTreinoTarget(treino);
        setDeleteDialogOpen(true);
    }

    async function confirmExcluir() {
        if (!treinoTarget) return;
        if (!canManageTreino(treinoTarget)) {
            setDeleteDialogOpen(false);
            setTreinoTarget(null);
            return;
        }
        try {
            await treinoHook.remove(treinoTarget.id);
        } catch (error) {
            console.error("Erro ao excluir treino:", error);
        } finally {
            setDeleteDialogOpen(false);
            setTreinoTarget(null);
        }
    }

    async function handleReatribuirConfirm(treinoId: number, novoPersonalId: number) {
        await treinoHook.reatribuirPersonal(treinoId, novoPersonalId);
    }

    const rawList: Treino[] = Array.isArray(treinoHook.data)
        ? treinoHook.data
        : Array.isArray(treinoHook.data?.content)
        ? treinoHook.data.content
        : [];

    const alunosList = Array.isArray(alunoHook.data)
        ? alunoHook.data
        : Array.isArray(alunoHook.data?.content)
        ? alunoHook.data.content
        : [];

    const exerciciosList = Array.isArray(exercicioHook.data)
        ? exercicioHook.data
        : Array.isArray(exercicioHook.data?.content)
        ? exercicioHook.data.content
        : [];

    const filteredTreinos = rawList.filter((treino) => {
        const passaNome =
            !searchTerm ||
            treino.nome?.toLowerCase().includes(searchTerm.trim().toLowerCase());

        const alunoIdTreino = treino.aluno?.id ?? (treino as any).alunoId;
        const passaAluno =
            alunoFilter === "todos" ||
            String(alunoIdTreino) === String(alunoFilter);

        const personalIdTreino = treino.personal?.id ?? (treino as any).personalId;
        const passaPersonal =
            personalFilter === "todos" ||
            String(personalIdTreino) === String(personalFilter);

        const statusTreino = treino.ativo !== undefined 
            ? (treino.ativo ? "ativo" : "inativo")
            : (treino as any).status?.toLowerCase();

        const passaStatus =
            statusFilter === "todos" ||
            statusTreino === statusFilter;

        return passaNome && passaAluno && passaPersonal && passaStatus;
    });

    const renderTableContent = () => {
        if (treinoHook.loading) {
            return <AppLoading />;
        }

        if (!treinoHook.data) {
            return (
                <ErrorState
                    message="Não foi possível carregar os treinos."
                    onRetry={treinoHook.reload}
                />
            );
        }

        if (filteredTreinos.length === 0) {
            return (
                <EmptyState message="Nenhum treino encontrado para os filtros selecionados." />
            );
        }

        return (
            <TreinoTable
                data={filteredTreinos}
                onEdit={handleEditar}
                onDelete={handleSolicitarExclusao}
                onStatus={treinoHook.alterarStatus}
                canManageTreino={canManageTreino}
                onReatribuirPersonal={
                    isAdminOrSuperAdmin
                        ? (treino) => setTreinoParaReatribuir(treino)
                        : undefined
                }
            />
        );
    };

    return (
        <>
            <LoadingOverlay open={submitting} />

            <CrudPage
                toolbar={
                    <Box
                        sx={{
                            display: "flex",
                            flexDirection: "column",
                            gap: 2,
                            width: "100%",
                        }}
                    >
                        <Box sx={{ flexGrow: 1, width: "100%" }}>
                            <CrudToolbar
                                title="Treinos"
                                subtitle="Gerenciamento de fichas de treino dos alunos"
                                createLabel="Novo Treino"
                                onCreate={handleNovo}
                            />
                        </Box>

                        <Box
                            sx={{
                                display: "flex",
                                flexDirection: "row",
                                gap: 2,
                                width: "100%",
                                mt: -1,
                                flexWrap: "wrap",
                            }}
                        >
                            <TextField
                                size="small"
                                label="Buscar por nome"
                                variant="outlined"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                sx={{
                                    minWidth: 200,
                                    flex: { xs: "1 1 100%", sm: "1 1 200px" },
                                }}
                            />

                            <FormControl
                                size="small"
                                sx={{
                                    minWidth: 180,
                                    flex: { xs: "1 1 100%", sm: "1 1 180px" },
                                }}
                            >
                                <InputLabel id="aluno-filter-label">Aluno</InputLabel>
                                <Select
                                    labelId="aluno-filter-label"
                                    value={alunoFilter}
                                    label="Aluno"
                                    onChange={(e) => setAlunoFilter(String(e.target.value))}
                                >
                                    <MenuItem value="todos">Todos os alunos</MenuItem>
                                    {alunosList.map((aluno) => (
                                        <MenuItem key={aluno.id} value={String(aluno.id)}>
                                            {aluno.nome}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>

                            <FormControl
                                size="small"
                                sx={{
                                    minWidth: 180,
                                    flex: { xs: "1 1 100%", sm: "1 1 180px" },
                                }}
                            >
                                <InputLabel id="personal-filter-label">Personal</InputLabel>
                                <Select
                                    labelId="personal-filter-label"
                                    value={personalFilter}
                                    label="Personal"
                                    onChange={(e) => setPersonalFilter(String(e.target.value))}
                                >
                                    <MenuItem value="todos">Todos os personais</MenuItem>
                                    {personais.map((personal: any) => (
                                        <MenuItem key={personal.id} value={String(personal.id)}>
                                            {personal.nome}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>

                            <FormControl
                                size="small"
                                sx={{
                                    minWidth: 140,
                                    flex: { xs: "1 1 100%", sm: "0 1 140px" },
                                }}
                            >
                                <InputLabel id="status-filter-label">Status</InputLabel>
                                <Select
                                    labelId="status-filter-label"
                                    value={statusFilter}
                                    label="Status"
                                    onChange={(e) => setStatusFilter(String(e.target.value))}
                                >
                                    <MenuItem value="todos">Todos</MenuItem>
                                    <MenuItem value="ativo">Ativos</MenuItem>
                                    <MenuItem value="inativo">Inativos</MenuItem>
                                </Select>
                            </FormControl>
                        </Box>
                    </Box>
                }
                table={renderTableContent()}
                pagination={
                    !treinoHook.loading &&
                    treinoHook.data &&
                    filteredTreinos.length > 0 &&
                    "totalPages" in treinoHook.data ? (
                        <AppPagination
                            page={treinoHook.page}
                            totalPages={treinoHook.data.totalPages}
                            totalElements={treinoHook.data.totalElements}
                            onChange={treinoHook.setPage}
                        />
                    ) : undefined
                }
                dialogs={
                    <>
                        <TreinoDialog
                            open={dialogOpen}
                            treino={selectedTreino}
                            alunos={alunosList}
                            exercicios={exerciciosList}
                            personais={personais}
                            isAdminOrSuperAdmin={isAdminOrSuperAdmin}
                            currentPersonalId={formPersonalId}
                            onClose={handleClose}
                            onSubmit={handleSubmit}
                        />

                        <ReatribuirPersonalDialog
                            open={Boolean(treinoParaReatribuir)}
                            treino={treinoParaReatribuir}
                            personais={personais}
                            onClose={() => setTreinoParaReatribuir(null)}
                            onConfirm={handleReatribuirConfirm}
                        />
                    </>
                }
            />

            <ConfirmDialog
                open={deleteDialogOpen}
                severity="error"
                title="Excluir Treino"
                message={`Deseja realmente excluir o treino "${treinoTarget?.nome}"?`}
                confirmText="Excluir"
                onCancel={() => setDeleteDialogOpen(false)}
                onConfirm={confirmExcluir}
            />

            <AppSnackbar
                open={treinoHook.notification.open}
                message={treinoHook.notification.message}
                severity={treinoHook.notification.severity}
                onClose={treinoHook.closeNotification}
            />
        </>
    );
}