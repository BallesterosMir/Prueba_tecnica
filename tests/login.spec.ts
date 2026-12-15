import { test, expect } from '@playwright/test';
import datos from './fixtures/datos.json';

test.describe('Inicio de sesión', () => {
  test('TC01_Validar el inicio de sesión con credenciales correctas', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('username').fill(datos.usuario);
    await page.getByTestId('password').fill(datos.contrasena);
    await page.getByTestId('login-button').click();
    await expect(page.getByTestId('title')).toHaveText('Products');
    await expect(page).toHaveURL(/\/inventory\.html$/);
  });

  test('TC04_Validar el inicio de sesión con contraseña incorrecta', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('username').fill(datos.usuario);
    await page.getByTestId('password').fill(datos.contrasenaIncorrecta);
    await page.getByTestId('login-button').click();

    await expect(page.getByTestId('error')).toContainText('Username and password do not match');
    await expect(page.getByTestId('login-button')).toBeVisible();
  });
});
