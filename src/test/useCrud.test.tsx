import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useCrud } from "@/api/hooks/useCrud";

describe("useCrud", () => {
  it("carrega dados e contador", async () => {
    const service = {
      findAll: vi.fn().mockResolvedValue({ content: [{ id: 1 }], totalElements: 1 }),
      count: vi.fn().mockResolvedValue(1),
    };

    const { result } = renderHook(() => useCrud(service, true));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data?.content).toEqual([{ id: 1 }]);
    expect(result.current.count).toBe(1);
  });

  it("altera a página e recarrega", async () => {
    const service = {
      findAll: vi.fn().mockResolvedValue({ content: [], totalElements: 0 }),
    };
    const { result } = renderHook(() => useCrud(service));

    await waitFor(() => expect(service.findAll).toHaveBeenCalledWith(0, 10));

    act(() => result.current.setPage(3));

    await waitFor(() => expect(service.findAll).toHaveBeenCalledWith(3, 10));
  });

  it("encerra loading mesmo quando a busca falha", async () => {
    const service = {
      findAll: vi.fn().mockRejectedValue(new Error("falha")),
    };
    const { result } = renderHook(() => useCrud(service));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toEqual(new Error("falha"));
  });
});
