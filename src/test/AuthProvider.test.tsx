import { act, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AuthProvider from "@/features/auth/context/AuthProvider";
import { useAuth } from "@/features/auth/hooks/useAuth";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  save: vi.fn(),
  remove: vi.fn(),
  login: vi.fn(),
  me: vi.fn(),
}));

vi.mock("@/features/auth/storage/tokenStorage", () => ({
  default: {
    get: mocks.get,
    save: mocks.save,
    remove: mocks.remove,
  },
}));

vi.mock("@/features/auth/services/authService", () => ({
  default: { login: mocks.login },
}));

vi.mock("@/features/auth/services/UserService", () => ({
  default: { me: mocks.me },
}));

function AuthProbe() {
  const { token, user, login, logout } = useAuth();
  return (
    <div>
      <span>{token ?? "sem-token"}</span>
      <span>{user?.login ?? "sem-user"}</span>
      <button onClick={() => void login({ login: "admin", senha: "123456" })}>Entrar</button>
      <button onClick={logout}>Sair</button>
    </div>
  );
}

describe("AuthProvider", () => {
  it("não restaura sessão quando não existe token", async () => {
    mocks.get.mockReturnValue(null);
    render(<AuthProvider><AuthProbe /></AuthProvider>);

    expect(await screen.findByText("sem-token")).toBeInTheDocument();
    expect(mocks.me).not.toHaveBeenCalled();
  });

  it("restaura token e usuário armazenados", async () => {
    mocks.get.mockReturnValue("jwt");
    mocks.me.mockResolvedValue({ id: 1, login: "admin", role: "ADMIN", ativo: true });

    render(<AuthProvider><AuthProbe /></AuthProvider>);

    await waitFor(() => expect(screen.getByText("jwt")).toBeInTheDocument());
    expect(await screen.findByText("admin")).toBeInTheDocument();
  });

  it("faz login e logout", async () => {
    mocks.get.mockReturnValue(null);
    mocks.login.mockResolvedValue({ token: "novo-token" });
    mocks.me.mockResolvedValue({ id: 1, login: "novo", role: "ADMIN", ativo: true });
    render(<AuthProvider><AuthProbe /></AuthProvider>);

    await act(async () => {
      screen.getByText("Entrar").click();
    });

    expect(mocks.save).toHaveBeenCalledWith("novo-token");
    expect(await screen.findByText("novo-token")).toBeInTheDocument();
    expect(await screen.findByText("novo")).toBeInTheDocument();

    act(() => screen.getByText("Sair").click());

    expect(mocks.remove).toHaveBeenCalled();
    expect(screen.getByText("sem-token")).toBeInTheDocument();
  });
});
