# Dashboard, datos y semilla — HU-05

Responsable de esta entrega: Juan Manuel Razo Gayosso. Fecha: 30 de noviembre de 2026.
Base: develop en `178921c`. Rama: `feature/r3-dashboard-datos-semilla`.

## Comportamiento

`public/dashboard.html` muestra los conteos de reportadas, en proceso y resueltas.
Agrupa únicamente las abiertas por días completos desde su creación: menos de 3,
de 3 a 7 inclusive y más de 7. Las retiradas no participan en ninguna cifra.

El controlador llama a `requiereRol(['responsable', 'admin'])` antes de consultar
datos. Un reportante recibe un mensaje de permisos y no ve cifras; una sesión
ausente se dirige al login. La navegación muestra el enlace solo al personal.

La consulta utiliza `incidencias-ui.js` y `incidencias.js`, igual que el listado.
La opción `desdeServidor: true` exige una lectura del servidor al actualizar el
dashboard; una desconexión muestra error y oculta cifras anteriores. Los demás
consumidores conservan el comportamiento habitual de su servicio.

Las métricas corresponden al listado general, sin filtros, consultado en el mismo
momento. Después de cambios en otra pestaña se usa **Actualizar métricas**.
Los enlaces de estado abren el listado con su filtro correspondiente.

`metricas.js` reutiliza `calcularAntiguedad` de `antiguedad.js`. Las fechas inválidas
y estados desconocidos se señalan como registros incompletos; no se convierten en
incidencias recientes. Con datos válidos se cumplen estas igualdades:

- Total = reportadas + en proceso + resueltas.
- Abiertas = reportadas + en proceso.
- Abiertas = recientes + atención + rezagadas.

## Archivos

| Archivo | Función |
|---|---|
| `public/dashboard.html` | Pantalla responsiva con identidad UG |
| `public/js/pages/dashboard.js` | Guarda de roles, carga, error y actualización |
| `public/js/metricas.js` | Agregación de estados y rangos |
| `public/js/incidencias.js` | Consulta compartida con opción de lectura del servidor |
| `public/js/incidencias-ui.js` | Exclusión de retiradas y paso de opciones |
| `public/js/catalogos.js` | Servicio existente de catálogos reutilizado |
| `public/js/seed.js` | Escrituras `setDoc` con IDs fijos y reanudación |
| `public/js/datos-semilla.js` | Construcción del conjunto que se guarda en Firestore |
| `public/js/pages/semilla.js` | Botón de carga, confirmación y resultados |
| `public/seed.html` | Herramienta para administradores en desarrollo |
| `firestore.rules` | Permisos normales y excepción acotada de semilla |
| `firestore.indexes.json` | 31 índices de filtros/propietario existentes, verificados |

## Comprobar la entrega

1. Iniciar sesión como responsable o administrador y abrir `dashboard.html`.
2. Comparar el total con `incidencias.html` sin filtros y los tres conteos con
   sus respectivos enlaces de estado.
3. Revisar los tres rangos de antigüedad; las resueltas no deben sumarse a ellos.
4. Cambiar un estado o retirar una incidencia como usuario autorizado, regresar
   al dashboard y pulsar Actualizar métricas.
5. Repetir por URL como reportante y sin sesión: debe bloquearse o redirigir.

La semilla y su configuración están descritas en [datos semilla](datos-semilla.md).
La eliminación de `demo-data.js` ya estaba integrada en develop. Se verificó que
ningún HTML ni módulo público contiene referencias a ese archivo o a `getDemoReports`.

## Índices

Se comprobaron las 31 combinaciones del archivo existente: igualdad por estado,
prioridad, categoría y edificio, con/sin propietario, ordenadas por fecha descendente.
El dashboard no incorpora filtros nuevos ni requiere otro índice compuesto.

El emulador verifica consultas, permisos y escrituras, pero no exige los índices
compuestos del servidor remoto. El integrante con acceso al proyecto debe publicar
el archivo mediante Firebase CLI y verificar que los índices estén listos en la
consola antes de la demostración remota. La configuración se conserva en `firebase.json`.

## Evidencia

Resultados en `pruebas/resultados-dashboard-r3.json` y
`pruebas/resultados-metricas-r3.tap`; capturas en `capturas/revision-3/`.
Se ejecutaron con SDK Firebase web 10.8.0, Authentication/Firestore Emulator y Edge.
Resultado: 22 comprobaciones de integración y 6 pruebas de métricas/índices correctas,
sin errores JavaScript del navegador. La revisión estática verifica 28 módulos y
83 referencias locales, sin errores (`pruebas/estructura-dashboard-r3.json`).
Las cuentas y documentos de esas capturas son de prueba; no se modificó el proyecto
Firebase remoto. La revisión de otro integrante y la integración se realizan por PR.
