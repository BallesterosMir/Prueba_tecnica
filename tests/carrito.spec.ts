import { test, expect } from '@playwright/test';
import datos from './fixtures/datos.json';
import { articuloPorNombre, obtenerProductos } from './soporte';

test.describe('Carrito', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('username').fill(datos.usuario);
    await page.getByTestId('password').fill(datos.contrasena);
    await page.getByTestId('login-button').click();
    await expect(page.getByTestId('title')).toHaveText('Products');
  });

  test('TC03_Validar el checkout sin datos obligatorios', async ({ page }) => {
    const productos = await obtenerProductos(page);
    expect(productos.length).toBeGreaterThanOrEqual(3);
    const seleccionados = [...productos].sort((a, b) => a.precio - b.precio).slice(0, 3);

    for (const producto of seleccionados) {
      await articuloPorNombre(page, producto.nombre).getByRole('button', { name: 'Add to cart' }).click();
    }
    await expect(page.getByTestId('shopping-cart-badge')).toHaveText('3');
    await page.getByTestId('shopping-cart-link').click();
    await expect(page.getByTestId('inventory-item')).toHaveCount(3);

    const mayor = seleccionados.reduce((actual, producto) =>
      producto.precio > actual.precio ? producto : actual);
    await articuloPorNombre(page, mayor.nombre).getByRole('button', { name: 'Remove' }).click();
    await expect(articuloPorNombre(page, mayor.nombre)).toHaveCount(0);
    await expect(page.getByTestId('inventory-item')).toHaveCount(2);
    for (const producto of seleccionados.filter(producto => producto.nombre !== mayor.nombre)) {
      await expect(articuloPorNombre(page, producto.nombre)).toBeVisible();
    }
    await expect(page.getByTestId('shopping-cart-badge')).toHaveText('2');

    await page.getByTestId('checkout').click();
    await page.getByTestId('continue').click();
    await expect(page.getByTestId('error')).toHaveText('Error: First Name is required');
    await expect(page).toHaveURL(/\/checkout-step-one\.html$/);
  });

  test('TC05_Validar la actualización del carrito al retirar un producto', async ({ page }) => {
    const productos = await obtenerProductos(page);
    expect(productos.length).toBeGreaterThanOrEqual(2);
    const seleccionados = [...productos].sort((a, b) => a.precio - b.precio).slice(0, 2);

    for (const producto of seleccionados) {
      await articuloPorNombre(page, producto.nombre).getByRole('button', { name: 'Add to cart' }).click();
    }
    await expect(page.getByTestId('shopping-cart-badge')).toHaveText('2');
    await page.getByTestId('shopping-cart-link').click();
    await expect(page.getByTestId('inventory-item')).toHaveCount(2);

    await articuloPorNombre(page, seleccionados[0].nombre).getByRole('button', { name: 'Remove' }).click();
    await expect(articuloPorNombre(page, seleccionados[0].nombre)).toHaveCount(0);
    await expect(articuloPorNombre(page, seleccionados[1].nombre)).toBeVisible();
    await expect(page.getByTestId('inventory-item')).toHaveCount(1);
    await expect(page.getByTestId('shopping-cart-badge')).toHaveText('1');
  });
});
