# Prueba técnica QA

Este proyecto reúne las pruebas de interfaz, API y rendimiento de la prueba técnica. Las pruebas de interfaz utilizan SauceDemo; las de API y rendimiento utilizan Restful Booker.

Se utiliza Playwright con TypeScript para las pruebas funcionales de interfaz y API, y JMeter para ejecutar la carga y revisar sus métricas.

## Qué incluye

- Cinco casos de interfaz: ingreso correcto e incorrecto, compra, validación de datos obligatorios y actualización del carrito.
- Un flujo de API que crea, consulta, actualiza y elimina una reserva.
- Un plan de JMeter para consultar `GET /booking` con la carga solicitada.

Las pruebas están en [tests](tests), el plan de carga en [performance](performance) y los documentos en [documentation](documentation).

## Requisitos e instalación

Para ejecutar las pruebas se necesita Node.js 22.15 o superior. Para rendimiento también se necesita Java y JMeter; la prueba registrada se ejecutó con JMeter 5.4.3.

Desde la carpeta del proyecto:

```powershell
npm ci
npx playwright install chromium
```

Los archivos de [datos de interfaz](tests/fixtures/datos.json) y [reserva](tests/fixtures/reserva.json) contienen datos ficticios. Las credenciales de SauceDemo y Restful Booker son las públicas de demostración. Si se usan otras credenciales de API, se pueden configurar con `BOOKER_USER` y `BOOKER_PASSWORD`; no deben guardarse en el repositorio.

El archivo `.npmrc` permite usar los certificados confiables del sistema, sin desactivar la validación TLS.

## Cómo ejecutar las pruebas

Para abrir la interfaz de Playwright y elegir los casos:

```powershell
npm run test:ui
```

Para ejecutar todas las pruebas de interfaz y API:

```powershell
npm run test:run
```

Para ejecutar solamente la API:

```powershell
npm run test:api
```

Para abrir el reporte de Playwright:

```powershell
npm run report
```

Las pruebas son independientes. Los productos se seleccionan según sus precios y el total de la compra se valida en centavos. En la API se utiliza el identificador de la reserva creada y se intenta limpiarla si ocurre un fallo.

## Prueba de rendimiento

El [plan de JMeter](performance/carga-reservas.jmx) usa 10 usuarios, 30 segundos de incremento y 2 minutos de duración total, incluyendo el incremento. Entre solicitudes hay una pausa de un segundo por usuario.

Antes de medir, hay que hacer una petición aparte a `https://restful-booker.herokuapp.com/booking` para activar el servicio. Esa petición no debe incluirse en las métricas.

Con JMeter disponible en el PATH, la carga se puede ejecutar desde PowerShell:

```powershell
$fecha = Get-Date -Format 'yyyyMMdd-HHmmss'
jmeter -n -t performance\carga-reservas.jmx -l "performance\resultados-$fecha.jtl"
```

El archivo JTL guarda las muestras y se puede cargar en **Aggregate Report**. Cada ejecución debe usar un archivo nuevo para no mezclar resultados.

## Resultados

- En la última ejecución del pipeline pasaron los cinco casos de interfaz y la prueba de API.
- La prueba de carga registró 809 solicitudes, un promedio de 306 ms y 0 % de errores. El [resumen de JMeter](documentation/Resultados_JMeter.csv) y las [conclusiones](documentation/conclusiones.docx) contienen el detalle.

## Integración continua

GitHub Actions ejecuta las pruebas de interfaz y API en cada push y pull request. El reporte se puede descargar desde la pestaña **Actions**, incluso si las pruebas fallan. JMeter se ejecuta por separado para evitar cargas frecuentes sobre el servicio público.
