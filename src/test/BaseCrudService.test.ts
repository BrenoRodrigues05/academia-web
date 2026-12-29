import { beforeEach, describe, expect, it, vi } from "vitest";

const apiMock = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
  patch: vi.fn(),
}));

vi.mock("@/api/axios", () => ({ default: apiMock }));

import BaseCrudService from "@/api/BaseCrudService";

interface Item {
  id: number;
  nome: string;
}

describe("BaseCrudService", () => {
  let service: BaseCrudService<Item>;

  beforeEach(() => {
    service = new BaseCrudService<Item>("/itens");
  });

  it("lista recursos com paginação", async () => {
    const page = { content: [], totalElements: 0, totalPages: 0, number: 0, size: 10 };
    apiMock.get.mockResolvedValue({ data: page });

    await expect(service.findAll(2, 20)).resolves.toEqual(page);
    expect(apiMock.get).toHaveBeenCalledWith("/itens", { params: { page: 2, size: 20 } });
  });

  it("consulta contador e recurso por id", async () => {
    apiMock.get
      .mockResolvedValueOnce({ data: 7 })
      .mockResolvedValueOnce({ data: { id: 3, nome: "Item" } });

    await expect(service.count()).resolves.toBe(7);
    await expect(service.findById(3)).resolves.toEqual({ id: 3, nome: "Item" });
    expect(apiMock.get).toHaveBeenNthCalledWith(1, "/itens/contador");
    expect(apiMock.get).toHaveBeenNthCalledWith(2, "/itens/3");
  });

  it("cria, atualiza e remove recurso", async () => {
    const created = { id: 1, nome: "Novo" };
    apiMock.post.mockResolvedValue({ data: created });
    apiMock.put.mockResolvedValue({ data: { id: 1, nome: "Editado" } });
    apiMock.delete.mockResolvedValue({ data: undefined });

    await expect(service.create({ nome: "Novo" })).resolves.toEqual(created);
    await expect(service.update(1, { nome: "Editado" })).resolves.toEqual({ id: 1, nome: "Editado" });
    await service.delete(1);

    expect(apiMock.post).toHaveBeenCalledWith("/itens", { nome: "Novo" });
    expect(apiMock.put).toHaveBeenCalledWith("/itens/1", { nome: "Editado" });
    expect(apiMock.delete).toHaveBeenCalledWith("/itens/1");
  });

  it("altera o status ativo do recurso", async () => {
    apiMock.patch.mockResolvedValue({ data: undefined });

    await service.desativar(5, false);

    expect(apiMock.patch).toHaveBeenCalledWith(
      "/itens/5/ativo",
      null,
      { params: { novoStatus: false } },
    );
  });
});
