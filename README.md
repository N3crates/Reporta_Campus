# ReportaCampus

Sistema web para el reporte, gestión y seguimiento de incidencias de mantenimiento, cómputo, iluminación, limpieza y mobiliario en las instalaciones universitarias.

**Proyecto 09 · Aplicaciones de Internet 2026 · Universidad de Guanajuato**

---

## 🚀 Instalación y ejecución rápida

La aplicación es un desarrollo web estático moderno basado en HTML5, CSS con Tailwind (CDN), JavaScript modular (ES Modules) y Firebase Web SDK v10.8.0. **No requiere** `npm install`, frameworks pesados, compiladores ni un servidor de backend en Node.js.

### Ejecución en un solo comando (desde un clon limpio)

1. Clonar el repositorio y acceder a la carpeta del proyecto:

   ```bash
   git clone https://github.com/N3crates/Reporta_Campus.git
   cd Reporta_Campus
   ```

2. Levantar el servidor local con un solo comando:

   ```bash
   npx serve public
   ```

3. Abrir en el navegador la URL local indicada (habitualmente `http://localhost:3000`).

> **Alternativa con Live Server (VS Code):**
> Abrir la carpeta del proyecto en Visual Studio Code, hacer clic derecho sobre `public/index.html` y seleccionar **Open with Live Server** (o entrar a `http://localhost:5500/public/`).
>
> *Nota: Abrir siempre a través de un servidor HTTP local y con conexión activa a Internet para permitir la carga de Tailwind CSS, Google Fonts y los servicios de Firebase.*

---

## 🔥 Configuración de Firebase

Las credenciales del cliente web se ubican en `public/js/firebase-config.js`. Este archivo contiene únicamente claves públicas para el SDK de cliente; la seguridad e integridad del sistema se garantizan mediante las reglas de seguridad de Firestore y Firebase Authentication.

### Estructura de `public/js/firebase-config.js`

```javascript
export const firebaseConfig = {
    apiKey: 'TU_API_KEY',
    authDomain: 'tu-proyecto.firebaseapp.com',
    projectId: 'tu-proyecto',
    storageBucket: 'tu-proyecto.firebasestorage.app',
    messagingSenderId: '1234567890',
    appId: '1:1234567890:web:abcdef123456'
};
```

### Configuración requerida en Firebase Console

1. **Firebase Authentication:**
   - Activar el proveedor de inicio de sesión **Correo electrónico/contraseña** (Email/Password).
   - Autorizar los dominios locales de prueba (`localhost`, `127.0.0.1`) en la pestaña de configuración de Authentication.

2. **Cloud Firestore:**
   - Crear la base de datos en modo producción.
   - Desplegar las reglas de seguridad definidas en `firestore.rules`.
   - Desplegar los índices compuestos especificados en `firestore.indexes.json` para permitir consultas filtradas por estado, prioridad, categoría y edificio combinadas con `fechaCreacion DESC`.

---

## Dashboard HU-05 y semilla repetible

El dashboard está en `public/dashboard.html`. Solo responsable y admin pueden
abrirlo. Consulta los mismos servicios que el listado y excluye las incidencias
retiradas. Muestra conteos por estado y antigüedad de abiertas: menos de 3 días,
de 3 a 7 y más de 7. El botón **Actualizar métricas** consulta el servidor;
ante un error se ocultan las cifras anteriores y se permite reintentar.

La semilla se carga desde `public/seed.html` mediante Live Server con una cuenta
admin. Requiere habilitar `permitirSemilla: true` en `configuracion/entorno` desde
Firebase Console, en el proyecto de desarrollo y con las reglas del repositorio.
La app no puede cambiar esa habilitación. Después de la demostración se desactiva.

- IDs fijos y escrituras `setDoc`: 5 categorías, 4 edificios, 6 incidencias
  `rc-semilla-001` a `rc-semilla-006` y 10 movimientos base de historial.
- Cifras iniciales: 3 reportadas, 2 en proceso y 1 resuelta; las 5 abiertas
  se agrupan en 2 recientes, 2 de 3 a 7 días y 1 de más de 7.
- Folios `SEM-2026-0001` a `SEM-2026-0006`, con contador `semilla-v1` separado
  del contador anual de reportes reales.
- La repetición conserva fecha base, reportes modificados e historiales y
  completa documentos faltantes sin duplicarlos.
- `demo-data.js` y `getDemoReports` no forman parte de las pantallas actuales.

Guías: [dashboard y validación](docs/dashboard-hu05.md) y
[configuración y carga de semilla](docs/datos-semilla.md).
Evidencia: `docs/capturas/revision-3/` y `docs/pruebas/resultados-dashboard-r3.json`.
Las 22 comprobaciones de integración y 6 pruebas de métricas/índices se ejecutaron
contra Firebase Emulator, sin escribir en el proyecto remoto.

Los 31 índices compuestos existentes cubren las combinaciones de los filtros.
El equipo debe publicarlos en Firebase y comprobar que estén listos antes de
la demostración remota; el emulador no exige esos índices.

---
## 👥 Usuarios demo y roles

El sistema implementa un modelo de control de acceso basado en roles (RBAC) con tres perfiles. Crea las cuentas de prueba con contraseñas únicas y compártelas solo por un canal privado.

| Correo de ejemplo | Rol | Alcance y permisos |
|---|---|---|
| `admin@demo.test` | `admin` | **Control total:** Acceso al Dashboard de métricas, listado general de incidencias, cambio de estado, retiro lógico de incidencias y panel de administración (`admin.html`) para gestionar usuarios y asignar roles. |
| `responsable@demo.test` | `responsable` | **Operación técnica:** Acceso al Dashboard, listado general de incidencias del campus, pantalla de detalle, gestión de avance de estados (`reportado` → `en_proceso` → `resuelto`) con comentario obligatorio y actualización de prioridad. |
| `reportante@demo.test` | `reportante` | **Comunidad universitaria:** Reporte de nuevas incidencias (`reportar.html`) con validación y folio único, consulta de incidencias propias y visualización del detalle y avance. Sin acceso a Dashboard ni Administración. |

### Alta y asignación de roles:
- Todo nuevo registro realizado desde `registro.html` crea automáticamente el documento `usuarios/{uid}` con el rol `reportante`.
- Para asignar o cambiar el rol de un usuario a `responsable` o `admin`, un usuario con rol `admin` puede hacerlo desde la pantalla `admin.html`, o bien asignarlo directamente en Firestore Console en el campo `rol` del documento `usuarios/{uid}`.
- Por seguridad, las reglas de Firestore impiden que cualquier usuario modifique su propio rol.

---

## ⚙️ Reglas de negocio y funcionalidades principales

### 1. Formulario de reporte y validaciones (`public/js/validaciones.js`)
- **Título:** Entre 3 y 100 caracteres.
- **Descripción:** Entre 10 y 500 caracteres, con contador visual de longitud en tiempo real.
- **Aula o espacio:** Obligatorio, entre 1 y 100 caracteres.
- **Catálogos obligatorios:** Categoría y edificio deben existir activamente en Firestore al momento del registro.
- **Sanitización estricta:** Ningún campo permite texto compuesto únicamente por espacios en blanco (`.trim()`).
- **Prevención de envíos dobles:** El botón de envío se desactiva y muestra estados de retroalimentación (`Validando…`, `Guardando…`) durante el procesamiento asíncrono.
- **Detección de duplicados:** Advierte al usuario si intenta reportar una incidencia idéntica en el mismo edificio y aula dentro de una ventana de 5 minutos.

### 2. Cálculo de antigüedad (`public/js/antiguedad.js`)
- La función de dominio `calcularAntiguedad(fechaCreacion, fechaResolucion)` calcula los días transcurridos y categoriza la incidencia:
  - **Reciente:** Menos de 3 días (0 a 2 días transcurridos).
  - **Atención:** De 3 a 7 días transcurridos.
  - **Rezagada:** Más de 7 días transcurridos (8 o más días).
- **Visibilidad:** El indicador de antigüedad se muestra en tarjetas y en la pantalla de detalle **únicamente para incidencias abiertas** (`reportado`, `en_proceso`).
- Para incidencias resueltas (`resuelto`), el cálculo se realiza respecto a su `fechaResolucion` registrada, manteniendo congelada la duración de atención.

### 3. Flujo de estados e historial atómico (`public/js/estados.js`, `public/js/folio.js`)
- Transición lineal y controlada: `reportado` → `en_proceso` → `resuelto`.
- El cambio a estado `resuelto` exige obligatoriamente un comentario descriptivo de la solución.
- Actualización atómica con `writeBatch`: el nuevo estado de la incidencia y el registro en la subcolección `historial_estados` se persisten en una sola operación indivisible.
- Generación de folios correlativos únicos (`RC-2026-XXXX`) mediante `runTransaction` sobre el contador central en Firestore.

---

## 📁 Estructura del repositorio

```text
Reporta_Campus/
├── public/                       # Aplicación web estática lista para servir
│   ├── index.html                # Portada principal y bienvenida
│   ├── login.html                # Inicio de sesión
│   ├── registro.html             # Registro de nuevos usuarios
│   ├── incidencias.html          # Listado y filtros de incidencias
│   ├── detalle.html              # Vista detallada y seguimiento de incidencia
│   ├── reportar.html             # Formulario de alta de nueva incidencia
│   ├── editar.html               # Edición de incidencia (autor / personal autorizado)
│   ├── dashboard.html            # Métricas y estadísticas operativas
│   ├── admin.html                # Panel de administración de usuarios y roles
│   ├── seed.html                 # Herramienta web para carga de semilla
│   ├── css/
│   │   └── styles.css            # Estilos personalizados e identidad visual UG
│   ├── assets/                   # Logotipos, escudos, abejas e iconos SVG
│   ├── data/
│   │   └── seed.json             # Estructura JSON de datos iniciales de prueba
│   ├── vistas/                   # Plantillas HTML modulares cargadas dinámicamente
│   │   ├── encabezado.html       # Navegación responsiva según rol de sesión
│   │   ├── pie.html              # Pie de página institucional
│   │   ├── formulario-incidencia.html # Estructura común del formulario
│   │   ├── tarjeta-incidencia.html    # Tarjeta de resumen para listados
│   │   ├── detalle-incidencia.html    # Plantilla de información completa
│   │   └── movimiento-historial.html  # Fila del historial de transiciones
│   └── js/                       # Lógica modular en ES Modules
│       ├── firebase-config.js    # Credenciales de conexión a Firebase
│       ├── firebase.js           # Exportaciones centralizadas de Firebase SDK
│       ├── auth.js               # Control de sesión y observador de autenticación
│       ├── validaciones.js       # Reglas de validación de formularios y catálogos
│       ├── antiguedad.js         # Cálculo de días y rangos de antigüedad
│       ├── formulario-incidencia.js # Manejador de alta y edición de reportes
│       ├── folio.js              # Generación atómica de folios únicos
│       ├── estados.js            # Transición y registro de historial con batch
│       ├── incidencias.js        # Consultas de Firestore y filtros
│       ├── incidencias-ui.js     # Renderizado y manipulación de incidencias
│       ├── catalogos.js          # Acceso a categorías y edificios
│       ├── mensajes.js           # Gestión accesible de alertas y errores
│       ├── permisos.js           # Reglas de visualización por rol
│       ├── seed.js               # Ejecución de datos semilla
│       ├── ui.js                 # Comportamiento global de interfaz y modales
│       └── pages/                # Controladores específicos por página
├── docs/                         # Documentación técnica, modelo de datos y evidencias
├── firestore.rules               # Reglas de seguridad declarativas de Firestore
├── firestore.indexes.json        # Definición de índices compuestos
├── firebase.json                 # Configuración de servicios Firebase
├── AGENTS.md                     # Convenciones de código y estilo del equipo
└── README.md                     # Documentación principal de la entrega
```

---

## 👥 Equipo de trabajo (Equipo 09)

| Integrante | Rol en la entrega | Módulo principal |
|---|---|---|
| **Néstor Isaac Hernández Durán** | Integrador / Product Owner | Integración y documentación de entrega |
| **Juan Manuel Razo Gayosso** | Desarrollador Frontend | Interfaz, dashboard HU-05, métricas y datos semilla |
| **Javier Guillermo Cú Rangel** | Desarrollador Backend | Reglas de negocio, transiciones atómicas y folios |
| **Juan Carlos Zúñiga Alfaro** | Desarrollador Fullstack | Validaciones de formulario, cálculo de antigüedad y README final |
| **David Zapien Sabedra** | Seguridad e Infraestructura | Autenticación, reglas de Firestore y panel de administración |

---

## 🏛️ Identidad y diseño

Proyecto académico desarrollado con identidad inspirada en la **Universidad de Guanajuato** (combinación institucional de azul y amarillo, tipografía Raleway, iconografía de panal y abejas representativas).
