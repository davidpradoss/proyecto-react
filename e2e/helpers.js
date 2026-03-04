import { expect } from "@playwright/test";

export async function loginAs(page, username = "admin", password = "admin123") {
  await page.goto("/login");
  await page.getByLabel("Username o email").fill(username);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/videojuegos$/);
}

export function uniqueValue(prefix) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

export async function createGameFromForm(page, nombre) {
  await page.goto("/videojuegos/nuevo");
  await expect(page.getByRole("heading", { name: "Nuevo videojuego" })).toBeVisible();

  await page.getByLabel("Nombre").fill(nombre);
  await page.getByLabel("Descripcion").fill("Descripcion creada por test E2E");
  await page.getByLabel("Compania").fill("E2E Studios");
  await page.getByLabel("Precio").fill("12.5");
  await page.getByLabel("URL imagen").fill("https://picsum.photos/seed/e2e/500/300");
  await page.getByLabel("URL video").fill("https://www.youtube.com/watch?v=dQw4w9WgXcQ");

  await page.getByRole("checkbox", { name: "PC" }).check();
  await page.getByRole("checkbox", { name: "Estrategia" }).check();

  await page.getByRole("button", { name: "Crear videojuego" }).click();
  await expect(page).toHaveURL(/\/videojuegos\/.+/);
  await expect(page.getByRole("heading", { name: nombre })).toBeVisible();
}
