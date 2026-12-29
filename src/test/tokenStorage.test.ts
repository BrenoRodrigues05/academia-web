import { describe, expect, it } from "vitest";
import tokenStorage from "@/features/auth/storage/tokenStorage";

describe("tokenStorage", () => {
  it("salva, lê e remove o token", () => {
    expect(tokenStorage.hasToken()).toBe(false);

    tokenStorage.save("jwt-token");

    expect(tokenStorage.get()).toBe("jwt-token");
    expect(tokenStorage.hasToken()).toBe(true);

    tokenStorage.remove();

    expect(tokenStorage.get()).toBeNull();
    expect(tokenStorage.hasToken()).toBe(false);
  });
});
