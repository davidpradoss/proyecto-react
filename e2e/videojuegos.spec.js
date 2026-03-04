import { expect, test } from "@playwright/test";
import { createGameFromForm, loginAs, uniqueValue } from "./helpers";

test.beforeEach(async ({ page }) => {
  await loginAs(page);
});

test("listado renderiza nombre portada y precio", async ({ page }) => {
  await page.goto("/videojuegos");
  await expect(page.getByRole("heading", { name: "Listado de todos los videojuegos" })).toBeVisible();

  const firstCard = page.getByTestId("game-card").first();
  await expect(firstCard).toBeVisible();
  await expect(firstCard.getByTestId("game-name")).toBeVisible();
  await expect(firstCard.locator("img")).toBeVisible();
  await expect(firstCard.getByTestId("game-price")).toBeVisible();
});

test("busqueda filtra resultados", async ({ page }) => {
  await page.goto("/videojuegos");
  await page.getByTestId("search-input").fill("Civilization");

  await expect(page.getByText("Civilization VI")).toBeVisible();
  await expect(page.getByTestId("game-card")).toHaveCount(1);
});

test("filtros por categorias y plataformas cambian resultados", async ({ page }) => {
  await page.goto("/videojuegos");

  await expect(page.getByTestId("categoria-Estrategia")).toBeChecked();
  await page.getByTestId("search-input").fill("Civilization");
  await expect(page.getByText("Civilization VI")).toBeVisible();
  await page.getByTestId("categoria-Estrategia").uncheck();
  await expect(page.getByText("Civilization VI")).toHaveCount(0);

  await expect(page.getByTestId("plataforma-Otras")).toBeChecked();
  await page.getByTestId("search-input").fill("Aprende React");
  await expect(page.getByText("Aprende React: Quiz Basico")).toBeVisible();
  await page.getByTestId("plataforma-Otras").uncheck();
  await expect(page.getByText("Aprende React: Quiz Basico")).toHaveCount(0);
});

test("paginacion cambia pagina y elementos mostrados", async ({ page }) => {
  await page.goto("/videojuegos");

  await page.getByLabel("Por pagina").click();
  await page.getByRole("option", { name: "3 videojuegos" }).click();

  const firstPageName = (await page.getByTestId("game-name").first().textContent())?.trim();
  const pagination = page.getByTestId("pagination");
  const page2Button = pagination.locator("button").filter({ hasText: /^2$/ });

  await page2Button.click();
  await expect(page2Button).toHaveClass(/Mui-selected/);

  const secondPageName = (await page.getByTestId("game-name").first().textContent())?.trim();
  expect(secondPageName).toBeTruthy();
  expect(secondPageName).not.toBe(firstPageName);
});

test("crear videojuego aparece en mis videojuegos", async ({ page }) => {
  const nombre = uniqueValue("Juego-E2E");
  await createGameFromForm(page, nombre);

  await page.getByRole("link", { name: "Mis videojuegos" }).click();
  await expect(page).toHaveURL(/\/mis-videojuegos$/);
  await expect(page.getByText(nombre)).toBeVisible();
});

test("ver detalle muestra campos clave", async ({ page }) => {
  await page.goto("/videojuegos");
  await page.getByRole("link", { name: "Ver detalle" }).first().click();

  await expect(page.getByRole("heading", { name: "Detalle del videojuego" })).toBeVisible();
  await expect(page.getByText("ID:")).toBeVisible();
  await expect(page.getByText("Plataformas:")).toBeVisible();
  await expect(page.getByText("Precio:")).toBeVisible();
});

test("eliminar videojuego desde detalle lo quita del listado", async ({ page }) => {
  const nombre = uniqueValue("Juego-Borrar-E2E");
  await createGameFromForm(page, nombre);

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Eliminar videojuego" }).click();

  await expect(page).toHaveURL(/\/videojuegos$/);
  await page.getByTestId("search-input").fill(nombre);
  await expect(page.getByText(nombre)).toHaveCount(0);
});
