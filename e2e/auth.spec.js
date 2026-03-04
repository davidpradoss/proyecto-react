import { expect, test } from "@playwright/test";
import { loginAs, uniqueValue } from "./helpers";

test("registro de usuario e inicio de sesion", async ({ page }) => {
  const username = uniqueValue("e2e-user");
  const email = `${username}@mail.com`;
  const password = "1234";

  await page.goto("/register");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password (min 4)").fill(password);
  await page.getByRole("button", { name: "Crear cuenta" }).click();

  await expect(page).toHaveURL(/\/videojuegos$/);
  await expect(page.getByText(new RegExp(`${username}\\s*\\(user\\)`))).toBeVisible();

  await page.getByRole("button", { name: "Salir" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.getByLabel("Username o email").fill(username);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/videojuegos$/);
});

test("login incorrecto muestra error", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Username o email").fill("usuario_que_no_existe");
  await page.getByLabel("Password").fill("clave-invalida");
  await page.getByRole("button", { name: "Entrar" }).click();

  await expect(page.getByText(/Credenciales invalidas|No se pudo iniciar sesion/)).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("redireccion por ruta protegida sin sesion", async ({ page }) => {
  await page.goto("/games");
  await expect(page).toHaveURL(/\/login$/);
});

test("logout bloquea rutas protegidas", async ({ page }) => {
  await loginAs(page);
  await page.getByRole("button", { name: "Salir" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.goto("/videojuegos");
  await expect(page).toHaveURL(/\/login$/);
});
