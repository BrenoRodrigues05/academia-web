import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AxiosError } from "axios";
import {
    Box,
    Button,
    Card,
    CardActions,
    CardContent,
    Chip,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    Divider,
    Typography,
    Alert,
    } from "@mui/material";
    import CancelIcon from "@mui/icons-material/Cancel";
    import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
    import CheckCircleIcon from "@mui/icons-material/CheckCircle";
    import FitnessCenterIcon from "@mui/icons-material/FitnessCenter";
    import StarIcon from "@mui/icons-material/Star";
    import ContentCopyIcon from "@mui/icons-material/ContentCopy";
    import QrCode2Icon from "@mui/icons-material/QrCode2";
    import TextField from "@mui/material/TextField";
    import IconButton from "@mui/material/IconButton";
    import Tooltip from "@mui/material/Tooltip";

    import MainLayout from "@/layouts/MainLayout";
    import { AppPageHeader, AppLoading } from "@/components/ui";
    import { AppSnackbar, ErrorState } from "@/components/feedback";
    import CrudDialog from "@/components/crud/CrudDialog";
    import { AppSelectField } from "@/components/forms";

    import MatriculaService from "@/features/matriculas/api/MatriculaService";
    import { DIAS_VENCIMENTO } from "@/features/matriculas/constants";
    import type { Plano } from "../types";
    import useNotification from "@/hooks/useNotification";

    function getErrorMessage(error: unknown, fallback: string) {
        if (error instanceof AxiosError) {
            const message = error.response?.data?.message;
            if (typeof message === "string" && message.trim()) return message;
        }
        return fallback;
    }

    export default function AlunoPlanoView() {
    const [matricula, setMatricula] = useState<any | null>(null);
    const [planosDisponiveis, setPlanosDisponiveis] = useState<Plano[]>([]);
    const [semPlano, setSemPlano] = useState(false);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    const [pixModalData, setPixModalData] = useState<{
    qrCodeBase64?: string;
    pixCopiaECola?: string;
    } | null>(null);
    const [copied, setCopied] = useState(false);

    const [openCancelModal, setOpenCancelModal] = useState(false);
    const [planoSelecionado, setPlanoSelecionado] = useState<any | null>(null);
    const [openContratarModal, setOpenContratarModal] = useState(false);
    const [openAlterarPlanoModal, setOpenAlterarPlanoModal] = useState(false);
    const [novoPlanoId, setNovoPlanoId] = useState("");
    const [diaVencimento, setDiaVencimento] = useState<number | "">("");
    const [loadingPlanos, setLoadingPlanos] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const { notification, showSuccess, showError, closeNotification } = useNotification();

    const isAtiva = Boolean(matricula?.ativa ?? matricula?.ativo);
    const precisaAssinar = semPlano || (matricula && !isAtiva);
    const outrosPlanos = planosDisponiveis.filter(
        (plano) =>
            String(plano.id) !== String(matricula?.plano?.id ?? matricula?.planoId)
    );

    const carregarDados = async () => {
        setLoading(true);
        setError(false);
        setSemPlano(false);

        try {
        const data = await MatriculaService.getMeuPlano();
        setMatricula(data);
        const matriculaAtiva = Boolean(data?.ativa ?? data?.ativo);

        if (data?.qrCodeBase64 || data?.pixCopiaECola) {
        setPixModalData({
        qrCodeBase64: data.qrCodeBase64,
        pixCopiaECola: data.pixCopiaECola,
        });
    }

        if (!matriculaAtiva) {
            await buscarPlanosDisponiveis();
        }
        } catch (err: any) {
        if (err.response?.status === 404) {
            setSemPlano(true);
            await buscarPlanosDisponiveis();
        } else {
            console.error("Erro ao carregar o plano do aluno:", err);
            setError(true);
        }
        } finally {
        setLoading(false);
        }
    };

    const buscarPlanosDisponiveis = async () => {
        try {
        const res = await MatriculaService.getPlanos();
        setPlanosDisponiveis(Array.isArray(res) ? res : res.content ?? []);
        } catch (err) {
        console.error("Erro ao buscar planos disponíveis:", err);
        setError(true);
        }
    };

    const handleOpenAlterarPlano = async () => {
        setNovoPlanoId("");
        setDiaVencimento("");
        setOpenAlterarPlanoModal(true);
        if (planosDisponiveis.length > 0) return;

        setLoadingPlanos(true);
        try {
            const res = await MatriculaService.getPlanos();
            setPlanosDisponiveis(Array.isArray(res) ? res : res.content ?? []);
        } catch (err) {
            console.error("Erro ao buscar planos disponíveis para alteração:", err);
            showError(getErrorMessage(err, "Não foi possível carregar os planos disponíveis."));
        } finally {
            setLoadingPlanos(false);
        }
    };

    const handleAlterarPlano = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!matricula?.matricula || !novoPlanoId || !diaVencimento) return;

        setActionLoading(true);
        try {
            const response = await MatriculaService.editarPlano(
                matricula.matricula,
                Number(novoPlanoId),
                diaVencimento
            );
            setOpenAlterarPlanoModal(false);
            setNovoPlanoId("");
            showSuccess("Solicitação de alteração do plano enviada com sucesso.");

            if (response?.qrCodeBase64 || response?.pixCopiaECola) {
                setPixModalData({
                    qrCodeBase64: response.qrCodeBase64,
                    pixCopiaECola: response.pixCopiaECola,
                });
            }

            await carregarDados();
        } catch (err) {
            console.error("Erro ao alterar plano:", err);
            showError(getErrorMessage(err, "Não foi possível alterar seu plano. Tente novamente."));
        } finally {
            setActionLoading(false);
        }
    };

    useEffect(() => {
        carregarDados();
    }, []);

    const handleCancelarPlano = async () => {
        if (!matricula?.matricula) return;
        setActionLoading(true);
        try {
        await MatriculaService.alterarStatus(matricula.matricula, false);
        setOpenCancelModal(false);
        carregarDados();
        } catch (err) {
        console.error("Erro ao cancelar matrícula:", err);
        } finally {
        setActionLoading(false);
        }
    };

        const handleContratarPlano = async () => {
        if (!planoSelecionado || !diaVencimento) return;
        setActionLoading(true);
        try {
            let response;
            if (matricula && !isAtiva) {
            response = await MatriculaService.editarPlano(
                matricula.matricula,
                planoSelecionado.id,
                diaVencimento
            );
            } else {
            response = await MatriculaService.create({ 
                planoId: planoSelecionado.id,
                diaVencimento,
            });
            }

            setOpenContratarModal(false);
            setPlanoSelecionado(null);

            if (response?.qrCodeBase64 || response?.pixCopiaECola) {
            setPixModalData({
                qrCodeBase64: response.qrCodeBase64,
                pixCopiaECola: response.pixCopiaECola,
            });
            }

            carregarDados();
        } catch (err) {
            console.error("Erro ao contratar plano:", err);
            showError(getErrorMessage(err, "Não foi possível contratar o plano. Tente novamente."));
        } finally {
            setActionLoading(false);
        }
        };
        const handleCopyPix = () => {
        if (pixModalData?.pixCopiaECola) {
            navigator.clipboard.writeText(pixModalData.pixCopiaECola);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        }
        };

    return (
        <MainLayout>
        <AppPageHeader
            title="Meu Plano"
            subtitle="Gerencie os detalhes da sua assinatura e mensalidade"
        />

        {loading ? (
            <AppLoading />
        ) : error ? (
            <ErrorState
            message="Não foi possível carregar as informações do seu plano."
            onRetry={carregarDados}
            />
        ) : precisaAssinar ? (
            <Box sx={{ maxWidth: 900, mx: "auto", mt: 2 }}>
            {semPlano ? (
                <Alert
                severity="info"
                icon={<FitnessCenterIcon fontSize="inherit" />}
                sx={{ mb: 4, borderRadius: 2 }}
                >
                <strong>Você ainda não possui um plano ativo!</strong> Escolha uma das opções abaixo para assinar e liberar seus treinos.
                </Alert>
            ) : (
                <Alert
                severity="warning"
                icon={<CancelIcon fontSize="inherit" />}
                sx={{ mb: 4, borderRadius: 2 }}
                >
                <strong>Sua assinatura do plano ({matricula?.plano?.nome ?? matricula?.nomePlano}) está inativa ou foi cancelada.</strong> Escolha um plano abaixo para reativar seu acesso à academia.
                </Alert>
                )}{pixModalData && (
                    <Box sx={{ textAlign: "center", mb: 3 }}>
                        <Button
                        variant="outlined"
                        color="secondary"
                        startIcon={<QrCode2Icon />}
                        onClick={() => setPixModalData(pixModalData)}
                        >
                        Visualizar QR Code Pix Pendente
                        </Button>
                    </Box>
                )}

            <Typography variant="h5" sx={{ fontWeight: "bold", mb: 3, textAlign: "center" }}>
                Planos Disponíveis
            </Typography>

            <Box
                sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
                gap: 3,
                }}
            >
                {planosDisponiveis.map((plano) => (
                <Card
                    key={plano.id}
                    variant="outlined"
                    sx={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    borderRadius: 3,
                    transition: "transform 0.2s, box-shadow 0.2s",
                    "&:hover": {
                        transform: "translateY(-4px)",
                        boxShadow: 4,
                        borderColor: "primary.main",
                    },
                    }}
                >
                    <CardContent sx={{ p: 3 }}>
                    <Typography variant="h6" color="primary" sx={{ fontWeight: "bold", mb: 1 }}>
                        {plano.nome}
                    </Typography>

                    <Typography variant="h4" sx={{ fontWeight: "bold", my: 2 }}>
                        R$ {(Number(plano.valor ?? 0)).toFixed(2)}
                        <Typography component="span" variant="caption" color="text.secondary">
                        /mês
                        </Typography>
                    </Typography>

                    <Divider sx={{ my: 2 }} />

                    <Typography variant="body2" color="text.secondary" sx={{ minHeight: 60 }}>
                        {plano.descricao ?? "Acesso livre às dependências da academia e acompanhamento do seu treino."}
                    </Typography>
                    </CardContent>

                    <CardActions sx={{ p: 2, pt: 0 }}>
                    <Button
                        fullWidth
                        variant="contained"
                        size="large"
                        startIcon={<StarIcon />}
                        onClick={() => {
                        setPlanoSelecionado(plano);
                        setDiaVencimento("");
                        setOpenContratarModal(true);
                        }}
                    >
                        Contratar Plano
                    </Button>
                    </CardActions>
                </Card>
                ))}
            </Box>
            </Box>
        ) : (
            <Box sx={{ maxWidth: 700, mx: "auto", mt: 3 }}>
            <Card variant="outlined" sx={{ borderRadius: 2, boxShadow: 1 }}>
                <CardContent sx={{ p: 3 }}>
                <Box
                    sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    mb: 2,
                    }}
                >
                    <Typography variant="h5" color="primary" sx={{ fontWeight: "bold" }}>
                    {matricula.plano?.nome ?? matricula.nomePlano ?? "Plano Contratado"}
                    </Typography>

                    <Chip
                    icon={<CheckCircleIcon />}
                    label="Ativo"
                    color="success"
                    variant="filled"
                    />
                </Box>

                <Divider sx={{ my: 2 }} />

                <Box
                    sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                    gap: 2,
                    }}
                >
                    <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                        Valor Mensal
                    </Typography>

                    <Typography variant="h4" sx={{ fontWeight: "bold", color: "text.primary" }}>
                        R$ {((matricula.plano?.valor ?? matricula.valorPlano ?? 0) as number).toFixed(2)}
                        <Typography component="span" variant="caption" color="text.secondary">
                        /mês
                        </Typography>
                    </Typography>
                    </Box>

                    <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                        Data de Início da Matrícula
                    </Typography>
                    <Typography variant="body1" sx={{ fontWeight: 500, mt: 0.5 }}>
                        {matricula.dataMatricula ?? matricula.dataInicio ?? "-"}
                    </Typography>
                    </Box>

                    {matricula.plano?.descricao && (
                    <Box sx={{ gridColumn: { xs: "span 1", sm: "span 2" } }}>
                        <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                        Benefícios do Plano
                        </Typography>
                        <Typography variant="body2" sx={{ mt: 0.5 }}>
                        {matricula.plano.descricao}
                        </Typography>
                    </Box>
                    )}
                </Box>
                </CardContent>

                <Divider />

                <CardActions sx={{ justifyContent: "flex-end", p: 2, gap: 1 }}>
                <Button
                    variant="outlined"
                    color="primary"
                    startIcon={<SwapHorizIcon />}
                    onClick={handleOpenAlterarPlano}
                >
                    Alterar Plano
                </Button>

                <Button
                    variant="outlined"
                    color="error"
                    startIcon={<CancelIcon />}
                    onClick={() => setOpenCancelModal(true)}
                >
                    Cancelar Plano
                </Button>
                </CardActions>
            </Card>
            </Box>
        )}

        <Dialog open={openContratarModal} onClose={() => setOpenContratarModal(false)}>
            <DialogTitle>Confirmar Assinatura</DialogTitle>
            <DialogContent>
            <DialogContentText>
                Deseja confirmar a contratação do plano <strong>{planoSelecionado?.nome}</strong> no valor de{" "}
                <strong>R$ {Number(planoSelecionado?.valor ?? 0).toFixed(2)}/mês</strong>?
            </DialogContentText>
            <AppSelectField
                label="Dia do vencimento"
                value={diaVencimento}
                onChange={(event) =>
                    setDiaVencimento(
                        event.target.value === "" ? "" : Number(event.target.value)
                    )
                }
                options={[
                    { value: "", label: "Selecione o dia do vencimento" },
                    ...DIAS_VENCIMENTO.map((dia) => ({
                        value: dia,
                        label: `Dia ${dia}`,
                    })),
                ]}
                disabled={actionLoading}
            />
            </DialogContent>
            <DialogActions>
            <Button onClick={() => setOpenContratarModal(false)} disabled={actionLoading}>
                Voltar
            </Button>
            <Button
                onClick={handleContratarPlano}
                color="primary"
                variant="contained"
                disabled={actionLoading || !diaVencimento}
            >
                {actionLoading ? "Processando..." : "Confirmar e Assinar"}
            </Button>
            </DialogActions>
        </Dialog>

        <CrudDialog
            open={openAlterarPlanoModal}
            title="Alterar Plano"
            loading={actionLoading}
            maxWidth="sm"
            submitLabel="Solicitar alteração"
            submitDisabled={!novoPlanoId || !diaVencimento || loadingPlanos}
            onClose={() => setOpenAlterarPlanoModal(false)}
        >
            <form id="crud-form" onSubmit={handleAlterarPlano}>
                <Box sx={{ display: "grid", gap: 2 }}>
                    <Typography color="text.secondary">
                        Selecione o plano que deseja contratar no lugar do plano atual.
                    </Typography>
                    <AppSelectField
                        label="Novo plano"
                        value={novoPlanoId}
                        onChange={(event) => setNovoPlanoId(String(event.target.value))}
                        disabled={loadingPlanos || actionLoading}
                        options={outrosPlanos.map((plano) => ({
                                value: String(plano.id),
                                label: `${plano.nome} — R$ ${Number(plano.valor).toFixed(2)}/mês`,
                            }))}
                        helperText={
                            loadingPlanos
                                ? "Carregando planos..."
                                : outrosPlanos.length === 0
                                    ? "Não há outros planos disponíveis para alteração."
                                    : undefined
                        }
                    />
                    <AppSelectField
                        label="Dia do vencimento"
                        value={diaVencimento}
                        onChange={(event) =>
                            setDiaVencimento(
                                event.target.value === "" ? "" : Number(event.target.value)
                            )
                        }
                        options={[
                                    { value: "", label: "Selecione o dia do vencimento" },
                                    ...DIAS_VENCIMENTO.map((dia) => ({
                                        value: dia,
                                        label: `Dia ${dia}`,
                                    })),
                        ]}
                        disabled={actionLoading}
                    />
                </Box>
            </form>
        </CrudDialog>

        <Dialog open={Boolean(pixModalData)} onClose={() => setPixModalData(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ textAlign: "center", fontWeight: "bold" }}>
            Pagamento via Pix
        </DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
            <DialogContentText sx={{ textAlign: "center" }}>
                Escaneie o QR Code abaixo no app do seu banco ou copie a chave Pix para concluir o pagamento:
                </DialogContentText>

            {pixModalData?.qrCodeBase64 && (
            <Box
                component="img"
                src={
                pixModalData.qrCodeBase64.startsWith("data:image")
                    ? pixModalData.qrCodeBase64
                    : `data:image/png;base64,${pixModalData.qrCodeBase64}`
                }
                alt="QR Code Pix"
                sx={{ width: 220, height: 220, border: "1px solid #eee", borderRadius: 2 }}
            />
            )}

            {pixModalData?.pixCopiaECola && (
            <Box sx={{ width: "100%", mt: 1 }}>
                <TextField
                fullWidth
                size="small"
                label="Código Pix Copia e Cola"
                value={pixModalData.pixCopiaECola}
                slotProps={{
                    input: {
                    readOnly: true,
                    endAdornment: (
                        <Tooltip title={copied ? "Copiado!" : "Copiar"}>
                        <IconButton onClick={handleCopyPix} edge="end" color={copied ? "success" : "default"}>
                            <ContentCopyIcon fontSize="small" />
                        </IconButton>
                        </Tooltip>
                    ),
                    },
                }}
                />
            </Box>
            )}
        </DialogContent>
        <DialogActions sx={{ justifyContent: "center", pb: 2 }}>
            <Button variant="contained" onClick={() => setPixModalData(null)}>
            Concluído
            </Button>
        </DialogActions>
        </Dialog>

        <Dialog open={openCancelModal} onClose={() => setOpenCancelModal(false)}>
            <DialogTitle>Confirmar Cancelamento</DialogTitle>
            <DialogContent>
            <DialogContentText>
                Tem certeza de que deseja cancelar a sua matrícula atual no plano{" "}
                <strong>{matricula?.plano?.nome ?? matricula?.nomePlano}</strong>?
            </DialogContentText>
            </DialogContent>
            <DialogActions>
            <Button onClick={() => setOpenCancelModal(false)} disabled={actionLoading}>
                Manter Plano
            </Button>
            <Button
                onClick={handleCancelarPlano}
                color="error"
                variant="contained"
                disabled={actionLoading}
            >
                {actionLoading ? "Cancelando..." : "Confirmar Cancelamento"}
            </Button>
            </DialogActions>
        </Dialog>

        <AppSnackbar
            open={notification.open}
            message={notification.message}
            severity={notification.severity}
            onClose={closeNotification}
        />
        </MainLayout>
    );
}