# Prueba técnica QA

Este proyecto reúne las pruebas de interfaz, API y rendimiento de la prueba técnica. Las pruebas de interfaz utilizan SauceDemo; las de API y rendimiento utilizan Restful Booker.

Playwright con TypeScript permite mantener las pruebas funcionales en una misma herramienta. Para rendimiento se utiliza JMeter, que permite ejecutar la carga y revisar sus métricas.

## Qué incluye

- Cinco casos de interfaz: ingreso correcto e incorrecto, compra, validación de datos obligatorios y actualización del carrito.
- Un flujo de API que crea, consulta, actualiza y elimina una reserva.
- Un plan de JMeter para consultar `GET /booking` con la carga solicitada.

Las pruebas están separadas por funcionalidad:

```text
tests\
  login.spec.ts
  compra.spec.ts
  carrito.spec.ts
  soporte.ts
  fixtures\
    datos.json
    reserva.json
  api\
    reservas.spec.ts
performance\
  carga-reservas.jmx
  aggregate.csv
documentation\
  Plan_de_pruebas.docx
  casos_de_pruebas.docx
  resultados_playwithg.docx
  Resultados_JMeter.csv
```

En [documentation](documentation) están el [plan de pruebas](documentation/Plan_de_pruebas.docx), los [casos de interfaz](documentation/casos_de_pruebas.docx), el [resultado de UI con sus capturas](documentation/resultados_playwithg.docx) y el [reporte agregado de JMeter](documentation/Resultados_JMeter.csv).

## Requisitos e instalación

Para ejecutar las pruebas se necesita Node.js 22.15 o superior. Para rendimiento también se necesita Java y JMeter; la prueba registrada se ejecutó con JMeter 5.4.3.

Desde la carpeta del proyecto:

```powershell
npm ci
npx playwright install chromium
```

Los archivos de [datos de interfaz](tests/fixtures/datos.json) y [reserva](tests/fixtures/reserva.json) contienen datos ficticios. Las credenciales de SauceDemo y Restful Booker son las públicas de demostración. Si se usan otras credenciales de API, se pueden configurar con `BOOKER_USER` y `BOOKER_PASSWORD`; no deben guardarse en el repositorio.

Durante la ejecución local de la API se presentó un error de certificados. Por eso, `.npmrc` configura Node.js para usar los certificados confiables del sistema, sin desactivar la validación TLS.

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

Cada prueba empieza de forma independiente. Los productos se eligen según los nombres y precios obtenidos del catálogo, sin depender de un producto o una posición fija. Los elementos se localizan mediante `data-test` y roles, y se utilizan las esperas de Playwright en lugar de pausas fijas.

El cálculo del pedido se compara en centavos para evitar diferencias de precisión decimal. En la API se reutiliza el `bookingid` de la creación y, si el flujo falla, se intenta eliminar la reserva y se registra cualquier problema de limpieza. Cada solicitud tiene un límite de 30 segundos, que no equivale a un objetivo de rendimiento.

## Prueba de rendimiento

El [plan de JMeter](performance/carga-reservas.jmx) usa 10 usuarios, 30 segundos de incremento y 2 minutos de duración total, incluyendo el incremento. Entre solicitudes hay una pausa de un segundo por usuario.

Antes de medir, hay que hacer una petición aparte a `https://restful-booker.herokuapp.com/booking` para activar el servicio. Esa petición no debe incluirse en las métricas.

Con JMeter disponible en el PATH, la carga se puede ejecutar desde PowerShell:

```powershell
$fecha = Get-Date -Format 'yyyyMMdd-HHmmss'
jmeter -n -t performance\carga-reservas.jmx -l "performance\resultados-$fecha.jtl"
```

El archivo JTL guarda las muestras y se puede cargar en **Aggregate Report**. Desde allí también se puede exportar la tabla con **Save Table Data**. Cada ejecución debe usar un archivo nuevo para no mezclar resultados.

## Resultados y reportes

En las ejecuciones locales pasaron los cinco casos de interfaz y el flujo de API. Al principio hubo bloqueos locales por la instalación del navegador y los certificados; no se registraron como defectos de las aplicaciones.

Playwright genera capturas y trazas en `test-results` y un reporte HTML en `playwright-report`. Después de ejecutar las pruebas, el reporte se abre con:

```powershell
npm run report
```

Las respuestas y los tiempos de API quedan adjuntos al reporte, sin el token de autenticación. La documentación Word y el reporte de JMeter están incluidos en [documentation](documentation).

La tabla de rendimiento está disponible en [Resultados_JMeter.csv](documentation/Resultados_JMeter.csv):

| Métrica | Resultado |
|---|---:|
| Solicitudes | 809 |
| Promedio | 306 ms |
| P90 | 431 ms |
| P95 | 451 ms |
| Throughput | 6,78 solicitudes/s |
| Errores | 0 % |
| Máximo | 6.538 ms |

En esta ejecución el servicio respondió sin errores y el 95 % de las respuestas tardó hasta 451 ms. El resultado fue favorable para la carga probada, aunque hubo una respuesta máxima de 6,5 segundos. Como la consigna no define umbrales, no es posible afirmar que se cumpla un SLA.

Se conservó la tabla agregada, pero no las muestras individuales ni evidencia del warm-up de esa ejecución. Para repetir la medición, se recomienda guardar el JTL desde el inicio y usar el modo de terminal para reducir la influencia de la interfaz gráfica.

## Qué queda pendiente

El workflow de GitHub Actions está en `.github/workflows/pruebas.yml`. Está configurado para instalar Node.js y Chromium, ejecutar las pruebas UI y API y guardar los reportes y evidencias disponibles como artefacto, incluso cuando alguna prueba falla. Los artefactos se conservan durante 14 días. La primera ejecución en GitHub terminó correctamente.

JMeter no se ejecuta en cada cambio porque enviaría carga repetida a un servicio público. Su plan y los resultados de la ejecución controlada están en `performance` y `documentation`.

Las ejecuciones y sus artefactos se pueden revisar desde la pestaña **Actions** de GitHub. Queda pendiente guardar evidencia de una ejecución fallida; no se han generado ejecuciones artificiales. También queda completar el documento de hallazgos y las respuestas de feedback y conclusiones.
