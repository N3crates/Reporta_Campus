# Casos de dashboard, datos y semilla

Fecha: 30 de noviembre de 2026. Responsable: Juan Manuel Razo Gayosso.
Resultados: 22 comprobaciones de integración y 6 pruebas de métricas/índices.
Entorno: Edge y SDK Firebase web 10.8.0, con Authentication y Firestore Emulator.
Las herramientas de verificación están fuera del repositorio académico.

## Integración

| Caso | Resultado esperado |
|---|---|
| Dashboard sin sesión | Redirige al login |
| Dashboard como reportante | Mensaje de permisos, métricas ocultas y enlace oculto |
| Dashboard como responsable | Acceso; conjunto vacío con ceros |
| Semilla como responsable | Controles ocultos y mensaje de permisos |
| Cargar sin confirmación | Rechazo comprensible, botón habilitado |
| Entorno sin habilitación | No escribe incidencias |
| Intento de habilitación desde cliente admin | Firestore rechaza la escritura de configuración |
| Primera carga | 6 incidencias, 10 movimientos, 5 categorías y 4 edificios |
| Segunda carga | Sin duplicados; fecha base y contador real conservados |
| Carga incompleta | Completa el movimiento faltante, conserva fecha base |
| Conteos por estado/edad | 3/2/1 por estado y 2/2/1 abiertas por edad |
| Contraste con listado | Total 6; filtros de estado con 3, 2 y 1 resultados |
| Vista a 320 px | Sin desborde |
| Vista a 390 px | Sin desborde |
| Vista a 768 px | Sin desborde |
| Vista a 1440 px | Sin desborde |
| Desconexión al actualizar | Error, cifras ocultas y reintento disponible |
| Escrituras de semilla con roles ajenos | Firestore rechaza reportante y responsable |
| Atención de un reporte de muestra y repetición | Conserva cambio de estado e historial |
| Retiro lógico | Dashboard y listado excluyen el mismo documento |
| Deshabilitar semilla | Rechaza nuevas escrituras de su contador |
| Alta normal después de deshabilitar | Continúa el folio real de 37 a 38; no se rompe su transacción |

Los rechazos PERMISSION_DENIED de los casos negativos son resultados esperados.
No se sustituyeron las reglas por permisos abiertos para obtener los resultados.

## Métricas e índices

- Conjunto vacío: ceros.
- Fechas de 0, 2, 3, 7 y 8 días: clasificación 2/2/1; resueltas excluidas de edades.
- Abiertas = reportadas + en proceso; retiradas excluidas.
- Fechas/estados inválidos: aviso de datos incompletos, sin rangos inventados.
- 31 combinaciones de índices: cobertura completa y sin duplicados.
- Sin archivo `demo-data.js` ni referencias a él o a `getDemoReports` en las pantallas/módulos.

## Repetir manualmente

Seguir `../datos-semilla.md` en un proyecto de pruebas, iniciar con un conjunto
limpio, cargar dos veces y comparar dashboard/listado. Cambiar un estado, actualizar
el dashboard y volver a ejecutar la semilla para comprobar que conserva el cambio.

La validación remota de los índices debe realizarse después de desplegarlos y
esperar a que Firebase los marque listos. Las pruebas locales no certifican ese
despliegue ni cambian los permisos del proyecto remoto.
