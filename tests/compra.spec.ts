import { test, expect } from '@playwright/test';
import datos from './fixtures/datos.json';
import { articuloPorNombre, convertirACentavos, obtenerProductos } from './soporte';

test.describe('Compra', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('username').fill(datos.usuario);
    await page.getByTestId('password').fill(datos.contrasena);
    await page.getByTestId('login-button').click();
    await expect(page.getByTestId('title')).toHaveText('Products');
  });

  test('TC02_Validar la compra y el total del pedido', async ({ page }) => {
    await page.getByTestId('product-sort-container').selectOption('lohi');
    const productos = await obtenerProductos(page);
    expect(productos.length).toBeGreaterThanOrEqual(2);
    const precios = productos.map(producto => producto.precio);
    expect(precios).toEqual([...precios].sort((a, b) => a - b));

    const menor = productos.reduce((actual, producto) =>
      producto.precio < actual.precio ? producto : actual);
    const mayor = productos.reduce((actual, producto) =>
      producto.precio > actual.precio ? producto : actual);
    expect(menor.nombre).not.toBe(mayor.nombre);

    await articuloPorNombre(page, menor.nombre).getByRole('button', { name: 'Add to cart' }).click();
    await articuloPorNombre(page, mayor.nombre).getByRole('button', { name: 'Add to cart' }).click();
    await expect(page.getByTestId('shopping-cart-badge')).toHaveText('2');
    await page.getByTestId('shopping-cart-link').click();

    await expect(page.getByTestId('inventory-item')).toHaveCount(2);
    await expect(articuloPorNombre(page, menor.nombre)).toBeVisible();
    await expect(articuloPorNombre(page, mayor.nombre)).toBeVisible();
    await page.getByTestId('checkout').click();
    await page.getByTestId('firstName').fill(datos.cliente.nombre);
    await page.getByTestId('lastName').fill(datos.cliente.apellido);
    await page.getByTestId('postalCode').fill(datos.cliente.codigoPostal);
    await page.getByTestId('continue').click();

    await expect(page.getByTestId('inventory-item')).toHaveCount(2);
    await expect(articuloPorNombre(page, menor.nombre)).toBeVisible();
    await expect(articuloPorNombre(page, mayor.nombre)).toBeVisible();
    const subtotal = convertirACentavos(await page.getByTestId('subtotal-label').innerText());
    const impuesto = convertirACentavos(await page.getByTestId('tax-label').innerText());
    const total = convertirACentavos(await page.getByTestId('total-label').innerText());
    expect(subtotal).toBe(menor.precio + mayor.precio);
    expect(subtotal + impuesto).toBe(total);

    await page.getByTestId('finish').click();
    await expect(page.getByTestId('complete-header')).toHaveText('Thank you for your order!');
  });
});
