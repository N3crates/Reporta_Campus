# Entrega Final — ReportaCampus (v1.0.0)

**Proyecto:** ReportaCampus — Sistema Web de Gestión de Incidencias de Mantenimiento Universitario
**Equipo:** Equipo 09 · Aplicaciones de Internet 2026 (Universidad de Guanajuato)
**Revisión / fecha:** Revisión 3 (Entrega final) · 3 de diciembre de 2026
**Repositorio GitHub:** `https://github.com/N3crates/Reporta_Campus`
**Rama de integración:** `release/1.0.0` → `master` (etiqueta `v1.0.0`) y sincronización con `develop`
**Proyecto Firebase:** `reportecampus-8ba16`

## 1. Objetivo de esta entrega

Entregar el MVP completo y estable de ReportaCampus conectado a Firebase Authentication y Cloud Firestore con datos reales, reglas de seguridad por rol, validaciones de formulario, flujo lineal de estados con historial inmutable, dashboard de métricas (HU-05), semilla repetible, documentación reproducible en `README.md` y cierre de versión `v1.0.0`.

## 2. Pull Requests y funcionalidades integradas (Revisión 3)

| PR | Rama origen → destino | Responsable | Módulo / Funcionalidad | Estado |
| :--- | :--- | :--- | :--- | :--- |
| #23 | `feature/validaciones-readme` → `develop` | Juan Carlos Zúñiga | Validaciones de formulario (`validaciones.js`), sanitización de espacios, bloqueo de botón, cálculo de antigüedad (`antiguedad.js`) y `README.md` final | Mergeado |
| #24 y #25 | `feature/r3-auth-permisos` → `develop` | David Zapien | Centralización de imports en `firebase.js` (v10.8.0), guardas `requiereRol`, `firestore.rules` finales, retiro de contraseñas del README y pruebas de permisos en emulador y Chromium | Mergeados |
| #26 | `feature/r3-dashboard-datos-semilla` → `develop` | Juan Manuel Razo | Dashboard HU-05 (`dashboard.html`, `metricas.js`) con conteos por estado y antigüedad de abiertas, semilla repetible con `setDoc` e IDs fijos (`datos-semilla.js`, `seed.js`) y 31 índices compuestos | Mergeado |
| #28 | `feature/interfaz-pantalla` → `develop` | Néstor Hernández | Panel de seguimiento con prioridad en `detalle.html`, estados de carga (*skeletons*), visibilidad de menú según rol y mejoras responsivas | Mergeado |
| #29 | `fix/enlaces-menu-detalle` → `develop` | Juan Carlos Zúñiga | Corrección de enlaces `.html` para Live Server, retiro de `window.alert` de depuración en `detalle.js`, eliminación del enlace duplicado de Dashboard en `encabezado.html` y actualización técnica del `README.md` | Mergeado |
| #30 | `fix/folios-concurrencia` → `develop` | Juan Carlos Zúñiga | Validación del contador `ultimoFolio` y aumento de reintentos (`maxAttempts: 20`) en `runTransaction` de `folio.js` para envíos casi simultáneos | Mergeado |
| Release | `release/1.0.0` → `master` | Néstor Hernández | Estabilización final, comando `npx http-server`, respaldo `#id=` en rutas de detalle/edición, `docs/entrega_revision_3.md` y liberación de etiqueta `v1.0.0` | En integración |

## 3. Instrucciones rápidas de ejecución

1. Clonar el repositorio y entrar a la carpeta:
   ```bash
   git clone https://github.com/N3crates/Reporta_Campus.git
   cd Reporta_Campus
   ```
2. Iniciar el servidor estático en un solo comando (no requiere `npm install` ni backend Node):
   ```bash
   npx http-server public -c-1 -p 3000
   ```
   Como alternativa en VS Code, abrir `public/index.html` con **Open with Live Server**.
3. Abrir `http://localhost:3000` en el navegador. Los pasos de configuración de Firebase, índices, semilla y roles demo están en `README.md`.

## 4. Modelo de datos y cambios en esta revisión

Se mantienen las colecciones `usuarios`, `categorias`, `edificios`, `incidencias` (con subcolección `historial_estados`) y `contadores`, documentadas en `docs/modelo-datos.md`. En esta revisión se añadieron `configuracion/entorno` (`permitirSemilla`) y `semillas/reportacampus-v1` para controlar la carga idempotente de datos semilla sin abrir permisos globales, junto con los 31 índices compuestos en `firestore.indexes.json`.

## 5. Matriz de pruebas funcionales y negativas

| ID | Tipo | Caso de prueba | Rol | Pasos / Entrada | Resultado esperado | Resultado obtenido | Evidencia | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **CP-01** | Positiva | Registro e inicio de sesión | `reportante` | Registrar correo válido en `registro.html` e iniciar sesión | Crea documento en `usuarios/{uid}` con rol `reportante` y muestra sesión activa sin enlaces de Dashboard ni Admin | Cumple | `docs/capturas/revision-2/registro-1440.png` | Pasa |
| **CP-02** | Positiva | Alta de incidencia con folio atómico | `reportante` | Llenar título, categoría, edificio, aula, prioridad y descripción válida en `reportar.html` | Bloquea botón al guardar, genera folio `RC-2026-XXXX` en transacción y crea primer movimiento en `historial_estados` | Cumple | `docs/capturas/revision-2/alta-guardada.png` | Pasa |
| **CP-03** | Positiva | Filtrado combinado en listado | `responsable` | Filtrar en `incidencias.html` por estado + prioridad/edificio | Muestra únicamente las incidencias coincidentes usando los índices compuestos de `firestore.indexes.json` | Cumple | `docs/pruebas/resultados-dashboard-r3.json` | Pasa |
| **CP-04** | Positiva | Flujo de atención y resolución | `responsable` | En `detalle.html`, escribir comentario y avanzar `reportado` → `en_proceso` → `resuelto` | Actualiza estado e historial en una sola transacción, registra `fechaResolucion` y oculta la etiqueta de antigüedad al cerrar | Cumple | `docs/capturas/revision-2/seguimiento-en-proceso.png` | Pasa |
| **CP-05** | Positiva | Dashboard HU-05 y administración | `admin` | Entrar a `dashboard.html` y `admin.html` | Muestra conteos reales por estado y antigüedad de abiertas (`<3`, `3–7`, `>7` días) iguales al listado, y permite gestionar roles de otros usuarios | Cumple | `docs/capturas/revision-3/dashboard-escritorio.png` | Pasa |
| **CP-06** | **Negativa** | Acceso no autorizado a rutas restringidas | `reportante` | Intentar abrir `dashboard.html` o `admin.html` por URL directa | `requiereRol` y `firestore.rules` bloquean el acceso y ocultan los enlaces en la barra de navegación | Cumple | `docs/capturas/revision-3/dashboard-sin-permiso.png` | Pasa |
| **CP-07** | **Negativa** | Transición de estado inválida o cambio de rol propio | `responsable` / `admin` | Intentar brincar de `reportado` a `resuelto`, editar historial o cambiar el propio rol | `estados.js` y `firestore.rules` rechazan la operación (`conflict` / `permission-denied`) | Cumple | `docs/pruebas/revision-2.md` | Pasa |
| **CP-08** | **Negativa** | Validación de formulario y resolución sin comentario | `reportante` / `responsable` | Enviar campos con solo espacios o intentar resolver incidencia sin comentario | Muestra alerta de validación por campo y bloquea el envío a Firestore | Cumple | `docs/capturas/revision-1/formulario-validacion.png` | Pasa |
| **CP-09** | **Negativa** | Ediciones concurrentes | `admin` | Dos sesiones editan la misma incidencia al mismo tiempo | El segundo guardado detecta cambio en `fechaActualizacion` y rechaza sobrescribir datos | Cumple | `docs/capturas/revision-2/edicion-conflicto.png` | Pasa |

## 6. Defectos detectados y corregidos

1. **Imports de Firestore duplicados (`estados.js` vs `firebase.js`):** Se unificaron todos los imports de Firebase v10.8.0 en `public/js/firebase.js`.
2. **Pérdida del parámetro `?id=` al usar servidores con rutas limpias (`detalle.js`, `incidencias.js`, `formulario-incidencia.js`):** Se restauraron rutas `.html` compatibles con Live Server, se añadió respaldo `#id=` en los enlaces y se cambió el comando recomendado del `README.md` a `npx http-server public -c-1 -p 3000`.
3. **Alerta de depuración y enlace duplicado en encabezado (`detalle.js`, `encabezado.html`):** Se eliminó un `window.alert` técnico olvidado en el `catch` de seguimiento y se retiró el botón duplicado de Dashboard con `id="nav-link-dashboard"`.
4. **Concurrencia en generación de folios (`folio.js`):** Se validó el valor de `ultimoFolio` y se aumentó `maxAttempts: 20` dentro de `runTransaction` para soportar envíos casi simultáneos.
5. **Seguridad en documentación (`README.md`):** Se retiraron contraseñas de ejemplo del repositorio y se ajustó la documentación técnica para reflejar `runTransaction` y la semilla repetible controlada por `configuracion/entorno`.

## 7. Problemas conocidos y notas operativas

- `public/seed.html` solo funciona cuando un administrador habilita temporalmente `configuracion/entorno.permitirSemilla = true` desde Firebase Console; se mantiene desactivado en `false` tras cargar la demostración.
- Los 31 índices compuestos de `firestore.indexes.json` deben permanecer desplegados y en estado `Enabled` en Firebase Console para que funcionen todas las combinaciones de filtros.
- Tailwind se carga por CDN para esta entrega académica; para un entorno productivo público se recomienda compilarlo.

## 8. Participación y commits por integrante

| Integrante | Usuario GitHub | Responsabilidad principal | Módulos trabajados | Commits en `develop` |
| :--- | :--- | :--- | :--- | :---: |
| **Néstor Isaac Hernández Durán** | `N3crates` | Integrador / Product Owner, interfaz de detalle, seguimiento, responsividad, despliegue Firebase y cierre `release/1.0.0` | `pages/detalle.js`, `pages/incidencias.js`, `ui.js`, `styles.css`, `vistas/*`, `docs/entrega_final.md` | 30 |
| **David Zapien Sabedra** | `Zapien` | Autenticación, guardas de rol, reglas de Firestore, panel de administración y pruebas de permisos | `auth.js`, `firebase.js`, `pages/admin.js`, `firestore.rules`, `docs/pruebas/revision-2.md` | 14 |
| **Juan Manuel Razo Gayosso** | `Juan117RG` | Interfaz UG, formularios, dashboard HU-05, métricas, semilla repetible y evidencias de pruebas | `dashboard.html`, `pages/dashboard.js`, `metricas.js`, `datos-semilla.js`, `seed.js`, `docs/capturas/*` | 12 |
| **Juan Carlos Zúñiga Alfaro** | `juan7679` | Validaciones de formulario, cálculo de antigüedad, folios atómicos, flujo de estados/historial y `README.md` final | `validaciones.js`, `antiguedad.js`, `folio.js`, `estados.js`, `formulario-incidencia.js`, `README.md` | 10 |
| **Javier Guillermo Cú Rangel** | `Javier20252103` | Modelo de datos, servicios base de catálogos e incidencias y pruebas de reglas de negocio | `catalogos.js`, `incidencias.js`, `docs/modelo-datos.md` | 1 |

## 9. Guion de demostración en vivo (8–10 minutos)

1. **Introducción y arquitectura (1.5 min — Néstor):**
   * Explicar el problema que resuelve ReportaCampus y cómo se levanta desde un clon limpio siguiendo `README.md` (`npx http-server public -c-1 -p 3000` o Live Server).
2. **Validaciones, reporte y folio único (2 min — Juan Carlos):**
   * Iniciar sesión como `reportante` (mostrar que no ve Dashboard ni Administración).
   * Probar un envío inválido (campos vacíos / cortos) y luego enviar una incidencia real: mostrar el bloqueo del botón, el folio `RC-2026-XXXX` generado por transacción, la etiqueta de antigüedad (`Reciente · 0 días`) y el primer movimiento en el historial.
3. **Listado, filtros y flujo de seguimiento (2 min — Néstor / Javier):**
   * Iniciar sesión como `responsable`, aplicar filtros combinados en `incidencias.html` y abrir `detalle.html`.
   * Probar el rechazo al intentar resolver sin comentario; después avanzar `reportado` → `en_proceso` → `resuelto` con comentario y comprobar que el historial registra fecha/responsable y que la antigüedad se oculta al resolver.
4. **Dashboard HU-05 y semilla repetible (2 min — Juan Manuel):**
   * Abrir `dashboard.html` y comprobar que los conteos por estado y antigüedad de abiertas (`<3`, `3–7`, `>7` días) coinciden exactamente con el listado general.
5. **Seguridad, roles y cierre Git (1.5 min — David y Néstor):**
   * Entrar como `admin` a `admin.html`, mostrar la gestión de roles (y que no permite cambiar el propio rol), explicar la protección en `firestore.rules` y mostrar el flujo en GitHub (`develop`, PRs revisados, `release/1.0.0`, `master` y etiqueta `v1.0.0`).
