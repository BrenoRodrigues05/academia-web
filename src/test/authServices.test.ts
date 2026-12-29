import { beforeEach, describe, expect, it, vi } from "vitest";

const apiMock = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
}));

vi.mock("@/api/axios", () => ({ default: apiMock }));

import authService from "@/features/auth/services/authService";
import UserService from "@/features/auth/services/UserService";

describe("serviços de autenticação", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("faz login e retorna a resposta da API", async () => {
    apiMock.post.mockResolvedValue({ data: { token: "jwt" } });

    await expect(authService.login({ login: "admin", senha: "123456" })).resolves.toEqual({ token: "jwt" });
    expect(apiMock.post).toHaveBeenCalledWith("/auth/login", { login: "admin", senha: "123456" });
  });

  it("registra aluno e retorna dados do PIX", async () => {
    const data = { login: "aluno", senha: "123456", nome: "Aluno" } as never;
    const response = { pixCopiaECola: "pix", statusPagamento: "PENDENTE" } as never;
    apiMock.post.mockResolvedValue({ data: response });

    await expect(authService.register(data)).resolves.toBe(response);
    expect(apiMock.post).toHaveBeenCalledWith("/auth/register", data);
  });

  it("busca o usuário autenticado", async () => {
    const user = { id: 1, login: "admin", role: "ADMIN", ativo: true };
    apiMock.get.mockResolvedValue({ data: user });

    await expect(UserService.me()).resolves.toEqual(user);
    expect(apiMock.get).toHaveBeenCalledWith("/auth/me");
  });
});
