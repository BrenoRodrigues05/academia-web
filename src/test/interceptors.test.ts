import { describe, expect, it, vi } from "vitest";
import { setupInterceptors } from "@/api/interceptors";

describe("interceptors da API", () => {
  it("adiciona Bearer token às requisições", () => {
    let requestFulfilled: ((config: any) => any) | undefined;
    const api = {
      interceptors: {
        request: { use: vi.fn((onFulfilled) => { requestFulfilled = onFulfilled; }) },
        response: { use: vi.fn() },
      },
    };
    localStorage.setItem("academia.token", "jwt");

    setupInterceptors(api as never);

    const config = { headers: {} };
    expect(requestFulfilled?.(config)).toEqual({
      headers: { Authorization: "Bearer jwt" },
    });
  });

  it("mantém requisição sem token sem adicionar Authorization", () => {
    let requestFulfilled: ((config: any) => any) | undefined;
    const api = {
      interceptors: {
        request: { use: vi.fn((onFulfilled) => { requestFulfilled = onFulfilled; }) },
        response: { use: vi.fn() },
      },
    };

    setupInterceptors(api as never);

    const config = { headers: {} };
    expect(requestFulfilled?.(config)).toBe(config);
  });

  it("registra tratamento de respostas HTTP", () => {
    const responseUse = vi.fn();
    const api = {
      interceptors: {
        request: { use: vi.fn() },
        response: { use: responseUse },
      },
    };

    setupInterceptors(api as never);

    expect(responseUse).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));
  });
});
