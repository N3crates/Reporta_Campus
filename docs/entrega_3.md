# Entrega Revisión 3 — ReportaCampus (v1.0.0)

**Proyecto:** ReportaCampus — Sistema Web de Gestión de Incidencias de Mantenimiento Universitario
**Institución:** Universidad de Guanajuato · División de Ingenierías Campus Irapuato-Salamanca (DICIS)
**Repositorio:** `N3crates/ReportaCampus`
**Proyecto Firebase:** `reportecampus-8ba16`

---

## 1. Tabla de Pull Requests y Funcionalidades Integradas

| PR | Rama origen → destino | Módulo / Funcionalidad | Estado |
| :--- | :--- | :--- | :--- |
| #1 | `feature/auth-roles` → `develop` | Registro, inicio de sesión, perfiles en `/usuarios` y protección de rutas por rol (`reportante`, `responsable`, `admin`) | Mergeado |
| #2 | `feature/reporte-incidencias` → `develop` | Formulario de reporte (`reportar.html`), validaciones, prevención de duplicados recientes y generación atómica de folios `RC-YYYY-XXXX` | Mergeado |
| #3 | `feature/listado-filtros` → `develop` | Listado de incidencias (`incidencias.html`), filtros combinados (estado, prioridad, categoría, edificio) y búsqueda | Mergeado |
| #4 | `feature/interfaz-pantalla` → `develop` | Identidad visual institucional UG, vista de detalle (`detalle.html`), panel de seguimiento/prioridad, estados de carga (*skeletons*) y responsividad móvil | Mergeado |
| #5 | `feature/dashboard-admin` → `develop` | Tablero de métricas (`dashboard.html`) y administración de usuarios/catálogos (`admin.html`) | Mergeado |
| #6 | `fix/folios-concurrencia` → `develop` | Corrección de concurrencia en transacciones de folios y sincronización con `firestore.rules` | Mergeado |
| #7 | `release/1.0.0` → `master` | Liberación oficial versión `1.0.0` | Mergeado |

---

## 2. Matriz de Pruebas Funcionales y Negativas

| ID | Tipo | Caso de Prueba | Rol | Pasos / Entrada | Resultado Esperado | Resultado Obtenido | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **CP-01** | Positiva | Registro e inicio de sesión | `reportante` | Registrar correo institucional válido e iniciar sesión | Crea documento en `/usuarios` con rol `reportante` y redirige a inicio | Cumple | Pasa |
| **CP-02** | Positiva | Creación de incidencia con folio atómico | `reportante` | Llenar título, categoría, edificio, aula, prioridad y descripción (>10 chars) | Guarda en Firestore, crea primer movimiento en `historial_estados` y asigna folio `RC-2026-XXXX` | Cumple | Pasa |
| **CP-03** | Positiva | Filtrado combinado en listado | `responsable` | Filtrar por estado `reportado` + edificio específico | Muestra únicamente las incidencias coincidentes usando índices compuestos | Cumple | Pasa |
| **CP-04** | Positiva | Flujo de atención y resolución | `responsable` | En `detalle.html`, ajustar prioridad, escribir comentario y avanzar `reportado` → `en_proceso` → `resuelto` | Actualiza estado, registra `fechaResolucion` y guarda historial inmutable | Cumple | Pasa |
| **CP-05** | Positiva | Consulta de métricas y administración | `admin` | Entrar a `dashboard.html` y `admin.html` | Visualiza KPIs por estado/edificio y gestiona roles y catálogos | Cumple | Pasa |
| **CP-06** | **Negativa** | Acceso no autorizado a rutas administrativas | `reportante` | Intentar abrir `dashboard.html` o `admin.html` por URL directa | Bloquea acceso (`permission-denied`) y oculta enlaces en barra de navegación | Cumple | Pasa |
| **CP-07** | **Negativa** | Transición de estado inválida / salto de paso | `responsable` | Intentar pasar directamente de `reportado` a `resuelto` o modificar historial existente | `estados.js` y `firestore.rules` rechazan la operación (`conflict` / `permission-denied`) | Cumple | Pasa |
| **CP-08** | **Negativa** | Resolución sin comentario de seguimiento | `responsable` | Intentar guardar seguimiento con comentario vacío o >500 caracteres | Muestra alerta de validación y bloquea envío a Firestore | Cumple | Pasa |
| **CP-09** | **Negativa** | Ediciones concurrentes (optimistic locking) | `admin` | Dos usuarios editan la misma incidencia simultáneamente | El segundo guardado detecta diferencia en `fechaActualizacion` y lanza error de conflicto | Cumple | Pasa |

---

## 3. Bugs Detectados y Corregidos

1. **Desincronización de instancias del SDK de Firestore (`estados.js` vs `firebase.js`):** `estados.js` importaba funciones de Firestore desde una URL directa del CDN en lugar de `./firebase.js`, provocando fallos silenciosos en `runTransaction`. *Solución:* Unificación de todos los imports desde `./firebase.js` y exportación de `updateDoc`.
2. **Pérdida de parámetro `?id=` en redirecciones de rutas limpias (`detalle.js` / `incidencias.js`):** El servidor local eliminaba query strings al redirigir `.html`. *Solución:* Soporte dual `?id=` + respaldo `#id=` y rutas limpias.
3. **Visibilidad de enlaces privilegiados en barra de navegación (`ui.js`):** El enlace a `dashboard.html` aparecía para usuarios `reportante`. *Solución:* Validación explícita de rol (`['responsable', 'admin']`) antes de mostrar enlaces en `prepararSesion()`.
4. **Concurrencia en generación de folios (`folio.js`):** Posible colisión de folios bajo envíos simultáneos. *Solución:* Incremento atómico del contador dentro de `runTransaction` vinculado a `ultimaIncidenciaId`.

---

## 4. Participación y Commits por Integrante

*(Ejecuta `git shortlog -sn --all` en PowerShell para confirmar los totales exactos antes de cerrar)*

| Integrante | Rol / Responsabilidad Principal | Módulos Trabajados | Commits |
| :--- | :--- | :--- | :---: |
| **Nestor (`N3crates`)** | Arquitectura UI, flujo de detalle/seguimiento, permisos en vista, responsividad y liberación | `detalle.js`, `ui.js`, `styles.css`, `vistas/*`, `estados.js` | XX |
| **Integrante 2** | Autenticación, reglas de seguridad Firestore e índices | `auth.js`, `firestore.rules`, `firestore.indexes.json` | XX |
| **Integrante 3** | CRUD de incidencias, folios atómicos y validaciones | `incidencias.js`, `folio.js`, `validaciones.js`, `reportar.js` | XX |
| **Integrante 4** | Dashboard estadístico, panel de administración y datos semilla | `dashboard.js`, `admin.js`, `seed.js`, `catalogos-ui.js` | XX |

---

## 5. Guion de Demostración en Vivo (8–10 minutos)

1. **Introducción y Arquitectura (1.5 min):**
   * Presentar el problema que resuelve **ReportaCampus** en DICIS-UG.
   * Mostrar brevemente la arquitectura sin servidor (HTML5, Tailwind CSS, JS ES Modules, Firebase Auth + Cloud Firestore con transacciones y reglas de seguridad).
2. **Flujo del Reportante (2 min):**
   * Iniciar sesión con la cuenta demo **`reportante`**.
   * Mostrar que en el menú superior **no** aparecen *Dashboard* ni *Administración*.
   * Crear una incidencia real en `reportar.html` (seleccionar edificio, aula, categoría, prioridad y descripción). Mostrar la generación automática del folio `RC-2026-XXXX` y su primer registro en el historial.
3. **Flujo del Responsable de Mantenimiento (2.5 min):**
   * Cerrar sesión e ingresar como **`responsable`**.
   * Filtrar el listado de incidencias para localizar el reporte recién creado y abrir su detalle.
   * Mostrar el panel exclusivo **Actualizar seguimiento**: cambiar prioridad, agregar comentario técnico y avanzar a **`En proceso`**.
   * Volver a actualizar el seguimiento para marcarla como **`Resuelto`**, evidenciando que el historial conserva ambos movimientos con fecha y responsable y que el formulario de gestión se cierra automáticamente.
4. **Flujo del Administrador y Dashboard (2 min):**
   * Ingresar como **`admin`**.
   * Mostrar `dashboard.html` con los indicadores actualizados en tiempo real (totales por estado, prioridad y edificio).
   * Mostrar `admin.html` (gestión de roles de usuario y catálogos de edificios/categorías) y la opción de retiro lógico de incidencias conservando auditoría.
5. **Seguridad y Cierre (1 min):**
   * Mencionar las validaciones de `firestore.rules` (inmutabilidad del historial, transacciones atómicas y control de roles en servidor) y concluir la presentación.
