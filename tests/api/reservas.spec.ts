import { test, expect, type APIResponse } from '@playwright/test';
import reserva from '../fixtures/reserva.json';

const api = 'https://restful-booker.herokuapp.com';

test.use({ trace: 'off' });

async function guardarEvidencia(nombre: string, respuesta: APIResponse, tiempo: number) {
  await test.info().attach(nombre, {
    body: JSON.stringify({
      estado: respuesta.status(),
      tiempoMs: tiempo,
      respuesta: await respuesta.text(),
    }, null, 2),
    contentType: 'application/json',
  });
}

test('Validar el ciclo de vida de una reserva', async ({ request }) => {
  test.setTimeout(120_000);

  const autenticacion = await request.post(`${api}/auth`, {
    data: {
      username: process.env.BOOKER_USER ?? 'admin',
      password: process.env.BOOKER_PASSWORD ?? 'password123',
    },
    timeout: 30_000,
  });
  expect(autenticacion.status()).toBe(200);
  const { token } = await autenticacion.json();
  expect(token).toEqual(expect.any(String));
  expect(token.length).toBeGreaterThan(0);

  const autorizacion = { Cookie: `token=${token}` };
  let bookingId: number | undefined;

  try {
    let inicio = Date.now();
    const creacion = await request.post(`${api}/booking`, {
      data: reserva,
      headers: { Accept: 'application/json' },
      timeout: 30_000,
    });
    await guardarEvidencia('01-crear-reserva', creacion, Date.now() - inicio);
    const creada = await creacion.json();
    if (Number.isInteger(creada.bookingid) && creada.bookingid > 0) {
      bookingId = creada.bookingid;
    }
    expect(creacion.status()).toBe(200);
    if (bookingId === undefined) throw new Error('No se recibió el ID de la reserva; no es posible limpiarla automáticamente.');
    expect(creada.booking).toMatchObject(reserva);

    inicio = Date.now();
    const consulta = await request.get(`${api}/booking/${bookingId}`, {
      headers: { Accept: 'application/json' },
      timeout: 30_000,
    });
    await guardarEvidencia('02-consultar-reserva', consulta, Date.now() - inicio);
    expect(consulta.status()).toBe(200);
    expect(await consulta.json()).toMatchObject(reserva);

    const reservaActualizada = { ...reserva, additionalneeds: 'Late checkout' };
    inicio = Date.now();
    const actualizacion = await request.put(`${api}/booking/${bookingId}`, {
      data: reservaActualizada,
      headers: { ...autorizacion, Accept: 'application/json' },
      timeout: 30_000,
    });
    await guardarEvidencia('03-actualizar-reserva', actualizacion, Date.now() - inicio);
    expect(actualizacion.status()).toBe(200);
    expect(await actualizacion.json()).toMatchObject(reservaActualizada);

    inicio = Date.now();
    const consultaActualizada = await request.get(`${api}/booking/${bookingId}`, {
      headers: { Accept: 'application/json' },
      timeout: 30_000,
    });
    await guardarEvidencia('04-consultar-actualizacion', consultaActualizada, Date.now() - inicio);
    expect(consultaActualizada.status()).toBe(200);
    expect(await consultaActualizada.json()).toMatchObject(reservaActualizada);

    inicio = Date.now();
    const eliminacion = await request.delete(`${api}/booking/${bookingId}`, {
      headers: autorizacion,
      timeout: 30_000,
    });
    await guardarEvidencia('05-eliminar-reserva', eliminacion, Date.now() - inicio);
    expect(eliminacion.status()).toBe(201);
    const idEliminado = bookingId;
    bookingId = undefined;

    inicio = Date.now();
    const consultaEliminada = await request.get(`${api}/booking/${idEliminado}`, {
      headers: { Accept: 'application/json' },
      timeout: 30_000,
    });
    await guardarEvidencia('06-consultar-reserva-eliminada', consultaEliminada, Date.now() - inicio);
    expect(consultaEliminada.status()).toBe(404);
  } finally {
    if (bookingId !== undefined) {
      const inicio = Date.now();
      const limpieza = await request.delete(`${api}/booking/${bookingId}`, {
        headers: autorizacion,
        timeout: 30_000,
      });
      await guardarEvidencia('limpieza-reserva', limpieza, Date.now() - inicio);
      expect(limpieza.status(), `No se pudo limpiar la reserva ${bookingId}`).toBe(201);
    }
  }
});
