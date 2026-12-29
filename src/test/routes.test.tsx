import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthContext } from "@/features/auth/context/AuthContext";
import ProtectedRoute from "@/routes/ProtectedRoute";
import PublicRoute from "@/routes/PublicRoute";
import { UserRole } from "@/shared/enums/UserRole";
import type { User } from "@/features/auth/types/User";
import type { ReactNode } from "react";

const renderWithAuth = (
  element: ReactNode,
  auth: { token: string | null; user: User | null },
  initialEntries: string[] = ["/"],
) => render(
  <AuthContext.Provider value={{ ...auth, login: vi.fn(), logout: vi.fn() }}>
    <MemoryRouter initialEntries={initialEntries}>
      {element}
    </MemoryRouter>
  </AuthContext.Provider>,
);

describe("rotas protegidas", () => {
  it("redireciona usuário sem token", () => {
    renderWithAuth(
      <Routes>
        <Route path="/" element={<div>Login</div>} />
        <Route path="/privado" element={<ProtectedRoute><div>Privado</div></ProtectedRoute>} />
      </Routes>,
      { token: null, user: null },
      ["/privado"],
    );
    expect(screen.queryByText("Privado")).not.toBeInTheDocument();
  });

  it("permite usuário autorizado", () => {
    renderWithAuth(
      <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
        <div>Área administrativa</div>
      </ProtectedRoute>,
      { token: "token", user: { id: 1, login: "admin", role: UserRole.ADMIN, ativo: true } },
    );
    expect(screen.getByText("Área administrativa")).toBeInTheDocument();
  });

  it("bloqueia usuário sem papel permitido", () => {
    renderWithAuth(
      <Routes>
        <Route path="/" element={<div>Dashboard</div>} />
        <Route path="/produtos" element={
          <ProtectedRoute allowedRoles={[UserRole.ADMIN]}><div>Produtos</div></ProtectedRoute>
        } />
      </Routes>,
      { token: "token", user: { id: 2, login: "aluno", role: UserRole.ALUNO, ativo: true } },
      ["/produtos"],
    );
    expect(screen.queryByText("Produtos")).not.toBeInTheDocument();
  });

  it("redireciona usuário autenticado fora de rota pública", () => {
    renderWithAuth(
      <Routes>
        <Route path="/" element={<PublicRoute><div>Login</div></PublicRoute>} />
        <Route path="/dashboard" element={<div>Dashboard</div>} />
      </Routes>,
      { token: "token", user: null },
    );
    expect(screen.queryByText("Login")).not.toBeInTheDocument();
  });
});
