import { beforeEach, describe, expect, it, vi } from "vitest";

const apiMock = vi.hoisted(() => ({
  get: vi.fn(),
  put: vi.fn(),
}));

vi.mock("@/api/axios", () => ({ default: apiMock }));

import MatriculaService from "@/features/matriculas/api/MatriculaService";

describe("MatriculaService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("envia o dia de vencimento e retorna os dados Pix da API ao alterar o plano", async () => {
    const response = {
      matricula: 12,
      diaVencimento: 10,
      pixCopiaECola: "pix-copia-e-cola",
      qrCodeBase64: "qr-code",
    };
    apiMock.put.mockResolvedValue({ data: response });

    await expect(
      MatriculaService.editarPlano(12, 3, 10)
    ).resolves.toEqual(response);
    expect(apiMock.put).toHaveBeenCalledWith(
      "/matriculas/12/plano/3",
      { diaVencimento: 10 }
    );
  });
});
