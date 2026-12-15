import { expect, type Page } from '@playwright/test';
export function convertirACentavos(texto: string): number {
  const importe = texto.match(/\$(\d+)\.(\d{2})/);
  if (!importe) {
    throw new Error(`No se encontró un importe válido en: ${texto}`);
  }
  return Number(importe[1]) * 100 + Number(importe[2]);
}

export async function obtenerProductos(page: Page) {
  const articulos = page.getByTestId('inventory-item');
  await expect(articulos.first()).toBeVisible();
  const nombres = await page.getByTestId('inventory-item-name').allTextContents();
  const precios = await page.getByTestId('inventory-item-price').allTextContents();

  expect(nombres.length).toBe(precios.length);
  expect(new Set(nombres).size).toBe(nombres.length);
  return nombres.map((nombre, indice) => ({
    nombre,
    precio: convertirACentavos(precios[indice]),
  }));
}

export function articuloPorNombre(page: Page, nombre: string) {
  return page.getByTestId('inventory-item').filter({
    has: page.getByText(nombre, { exact: true }),
  });
}
