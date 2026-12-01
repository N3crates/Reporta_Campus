# Semilla repetible para el dashboard

La herramienta `public/seed.html` guarda documentos ficticios en Firestore usando
`setDoc` y referencias con IDs fijos. Las pantallas consultan esos documentos con
sus servicios habituales; no cargan un arreglo de ejemplos como fuente de datos.

## Habilitar en un entorno de pruebas

1. Seleccionar el proyecto de desarrollo del equipo y activar Email/Password.
2. Disponer de una cuenta de Authentication y su perfil `usuarios/{uid}` con rol
   `admin`. La semilla registra ese UID real como autor de sus incidencias.
3. Publicar las reglas e índices del repositorio con la cuenta autorizada del proyecto.
4. Desde Firebase Console, crear `configuracion/entorno` con el campo booleano
   `permitirSemilla: true`. Esta configuración solo se modifica desde la consola
   o un entorno administrativo autorizado; las reglas impiden escribirla desde la app.
5. Abrir `public/seed.html` con Live Server e iniciar sesión como administrador.
6. Confirmar que se trata del entorno de pruebas y pulsar **Cargar o completar semilla**.
7. Revisar el resultado y abrir el dashboard. Al terminar, desactivar el campo
   `permitirSemilla` en la consola.

La página está excluida de Firebase Hosting en `firebase.json`. Es una herramienta
del equipo para el entorno de desarrollo, accesible mediante Live Server.
Por defecto la carga está deshabilitada. Responsable y reportante no pueden usarla.

## Documentos del conjunto

| Colección | IDs y contenido |
|---|---|
| `categorias` | `iluminacion`, `computo`, `limpieza`, `mantenimiento`, `mobiliario` |
| `edificios` | 4 IDs estables: edificio A, edificio B, biblioteca y laboratorio |
| `incidencias` | `rc-semilla-001` a `rc-semilla-006` |
| Historial por incidencia | IDs `00-reportado`, `01-en-proceso` y `02-resuelto`, según su estado |
| `contadores` | `semilla-v1`, prefijo SEM y último número 6 |
| `semillas` | `reportacampus-v1`, con la fecha base fijada por el servidor |

El conjunto completo contiene 27 documentos: 9 catálogos, 6 incidencias,
10 movimientos, 1 contador de semilla y 1 metadato de fecha base.

Los folios de muestra son `SEM-2026-0001` a `SEM-2026-0006`. Los contadores anuales
`folios-{año}` y los folios reales RC conservan sus valores. El cargador no crea
cuentas, contraseñas ni perfiles ficticios de Authentication.

## Cifras iniciales esperadas

| Incidencia | Estado | Días desde creación al cargar por primera vez |
|---|---|---|
| 001 | reportado | 0 |
| 002 | en_proceso | 2 |
| 003 | reportado | 3 |
| 004 | en_proceso | 7 |
| 005 | reportado | 8 |
| 006 | resuelto | 12; resolución a los 10 días |

Inicialmente hay **6 incidencias: 3 reportadas, 2 en proceso y 1 resuelta**.
Las **5 abiertas** se agrupan en **2 recientes, 2 de 3 a 7 días y 1 de más de 7**.
Las fechas son Timestamp de Firestore calculadas desde una fecha base persistida.
La antigüedad aumenta con el paso del tiempo; repetir la carga no rejuvenece reportes.

## Repetición y reanudación

- La fecha base se inicializa una sola vez en una transacción.
- Los catálogos usan `setDoc` con `merge: true`; sus IDs permanecen estables.
- Las incidencias existentes de semilla se conservan, incluidos cambios de estado
  y retiros hechos durante la demostración. La repetición no restaura un reporte retirado.
- Los movimientos base existentes también se conservan. Se escriben únicamente
  las incidencias o movimientos faltantes, por lo que una carga interrumpida se reanuda.
- Un documento con ID reservado que no tenga `origen: semilla-v1` produce error
  antes de escribir en los catálogos o incidencias. Se conserva el documento encontrado.

Para obtener otra vez las cifras iniciales después de modificar los reportes,
utilizar un proyecto de desarrollo limpio o restablecer el conjunto mediante la
consola autorizada. El cargador preserva las modificaciones de la demostración.
Conviene completar/reanudar la carga con el administrador que la inició, porque
los historiales conservan su UID.

## Permisos

La excepción de reglas requiere simultáneamente rol admin, la habilitación del
entorno y IDs de incidencia dentro del rango reservado de seis documentos.
Solo permite crear las incidencias y sus movimientos base; no abre el historial
normal a ediciones o borrados. El contador de semilla también tiene un ID reservado.
Los permisos de los reportes reales y el flujo de atención mantienen sus validaciones.

`public/data/seed.json` y las capturas de Revisión 1 son material histórico. La
herramienta actual usa `datos-semilla.js`, cuyo conjunto cubre los rangos de HU-05.
No se necesitan reglas globales abiertas ni dependencias Node en la aplicación.
