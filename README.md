# ReportaCampus

Sistema web para reportar y dar seguimiento a incidencias de mantenimiento, cómputo, iluminación, limpieza y mobiliario en el campus.

Proyecto 09 · Aplicaciones de Internet 2026 · Universidad de Guanajuato

## Instalación y ejecución

La aplicación está hecha con HTML, Tailwind por CDN, JavaScript modular y Firebase v10.8.0. No requiere `npm install`, frameworks ni un servidor backend en Node.

### Ejecución en un solo comando (desde un clon limpio)

1. Clonar el repositorio y entrar a la carpeta del proyecto:

   ```bash
   git clone https://github.com/N3crates/Reporta_Campus.git
   cd Reporta_Campus
   ```

2. Levantar el servidor local:

   ```bash
   npx http-server public -c-1 -p 3000
   ```

3. Abrir en el navegador la dirección local que indique la terminal (por lo general `http://localhost:3000`).

Alternativa con Live Server en Visual Studio Code: abrir la carpeta del repositorio, hacer clic derecho en `public/index.html` y elegir **Open with Live Server** (o entrar a `http://localhost:5500/public/`).

La aplicación debe abrirse por HTTP y con conexión a Internet para cargar Tailwind CDN, Google Fonts y los SDK de Firebase.

## Configuración de Firebase

La configuración web está en `public/js/firebase-config.js`. Solo contiene los datos públicos del cliente; el control de acceso depende de Firebase Authentication y `firestore.rules`.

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

### Pasos en Firebase Console

1. **Authentication:**
   - Activar el proveedor de **Correo electrónico/contraseña** (Email/Password).
   - Autorizar los dominios locales (`localhost`, `127.0.0.1`).

2. **Cloud Firestore:**
   - Crear la base de datos en modo producción.
   - Publicar las reglas de `firestore.rules`.
   - Publicar los índices compuestos definidos en `firestore.indexes.json` para las consultas filtradas por estado, prioridad, categoría y edificio ordenadas por `fechaCreacion DESC`.

## Dashboard HU-05 y semilla repetible

El dashboard está en `public/dashboard.html`. Solo responsable y admin pueden abrirlo. Consulta los mismos servicios que el listado y excluye las incidencias retiradas. Muestra conteos por estado y antigüedad de abiertas: menos de 3 días, de 3 a 7 y más de 7. El botón **Actualizar métricas** consulta el servidor; ante un error se ocultan las cifras anteriores y se permite reintentar.

La semilla se carga desde `public/seed.html` mediante Live Server con una cuenta admin. Requiere habilitar `permitirSemilla: true` en `configuracion/entorno` desde Firebase Console, en el proyecto de desarrollo y con las reglas del repositorio. La app no puede cambiar esa habilitación. Después de la demostración se desactiva.

- IDs fijos y escrituras `setDoc`: 5 categorías, 4 edificios, 6 incidencias `rc-semilla-001` a `rc-semilla-006` y 10 movimientos base de historial.
- Cifras iniciales: 3 reportadas, 2 en proceso y 1 resuelta; las 5 abiertas se agrupan en 2 recientes, 2 de 3 a 7 días y 1 de más de 7.
- Folios `SEM-2026-0001` a `SEM-2026-0006`, con contador `semilla-v1` separado del contador anual de reportes reales.
- La repetición conserva fecha base, reportes modificados e historiales y completa documentos faltantes sin duplicarlos.
- `demo-data.js` y `getDemoReports` no forman parte de las pantallas actuales.

Guías: [dashboard y validación](docs/dashboard-hu05.md) y [configuración y carga de semilla](docs/datos-semilla.md).
Evidencia: `docs/capturas/revision-3/` y `docs/pruebas/resultados-dashboard-r3.json`.
Las 22 comprobaciones de integración y 6 pruebas de métricas/índices se ejecutaron contra Firebase Emulator, sin escribir en el proyecto remoto.

Los 31 índices compuestos existentes cubren las combinaciones de los filtros. El equipo debe publicarlos en Firebase y comprobar que estén listos antes de la demostración remota; el emulador no exige esos índices.

## Usuarios demo y roles

El sistema maneja tres roles. Crea las cuentas de prueba en Authentication con contraseñas únicas y compártelas solo por un canal privado.

| Correo de ejemplo | Rol | Permisos |
|---|---|---|
| `admin@demo.test` | `admin` | Acceso completo: dashboard, listado general de incidencias, cambio de estado, retiro lógico y panel de administración (`admin.html`) para gestionar usuarios y roles. |
| `responsable@demo.test` | `responsable` | Acceso al dashboard, listado general, detalle, cambio de estado (`reportado` → `en_proceso` → `resuelto`) con comentario obligatorio y cambio de prioridad. |
| `reportante@demo.test` | `reportante` | Alta de incidencias (`reportar.html`), consulta de sus propios reportes y seguimiento en el detalle. Sin acceso a dashboard ni administración. |

### Alta y asignación de roles

- Cada registro desde `registro.html` crea el documento `usuarios/{uid}` con rol `reportante`.
- Un usuario `admin` puede cambiar el rol de otras cuentas desde `admin.html` o directamente en Firestore Console en el campo `rol` de `usuarios/{uid}`.
- Las reglas de Firestore impiden que cualquier usuario cambie su propio rol.

## Reglas de negocio y funcionalidades

### 1. Formulario de reporte y validaciones (`public/js/validaciones.js`)

- **Título:** entre 3 y 100 caracteres.
- **Descripción:** entre 10 y 500 caracteres, con contador de caracteres visible.
- **Aula o espacio:** obligatorio, entre 1 y 100 caracteres.
- **Catálogos:** verifica que la categoría y el edificio existan en Firestore antes de guardar.
- **Espacios en blanco:** se aplica `.trim()` para rechazar campos vacíos o solo con espacios.
- **Bloqueo al guardar:** el botón de envío se desactiva (`Validando…`, `Guardando…`) mientras termina la operación para evitar envíos dobles.
- **Aviso de duplicado:** advierte si el mismo usuario envía un reporte igual en el mismo edificio y aula dentro de los últimos 5 minutos.

### 2. Cálculo de antigüedad (`public/js/antiguedad.js`)

- `calcularAntiguedad(fechaCreacion, fechaResolucion)` calcula los días completos transcurridos y asigna el rango:
  - **Reciente:** menos de 3 días (0 a 2 días).
  - **Atención:** de 3 a 7 días.
  - **Rezagada:** más de 7 días (8 o más días).
- En tarjetas y en el detalle se muestra únicamente para incidencias abiertas (`reportado`, `en_proceso`).
- Para incidencias en estado `resuelto`, el cálculo usa `fechaResolucion` y queda congelado al cierre.

### 3. Estados, historial y folios (`public/js/estados.js`, `public/js/folio.js`)

- Flujo lineal: `reportado` → `en_proceso` → `resuelto`, validando el estado actual en Firestore dentro de la operación.
- El comentario de seguimiento es obligatorio al cambiar de estado y al resolver.
- Estado e historial se guardan juntos en una sola transacción (`runTransaction`), registrando los movimientos únicamente en la subcolección `historial_estados`.
- Los folios (`RC-2026-XXXX`) se generan con `runTransaction` sobre el contador anual en Firestore.

## Estructura del repositorio

```text
Reporta_Campus/
├── public/
│   ├── index.html                   # Inicio
│   ├── login.html                   # Inicio de sesión
│   ├── registro.html                # Registro de usuarios
│   ├── incidencias.html             # Listado y filtros
│   ├── detalle.html                 # Detalle y seguimiento
│   ├── reportar.html                # Alta de incidencia
│   ├── editar.html                  # Edición de incidencia
│   ├── dashboard.html               # Dashboard de métricas (HU-05)
│   ├── admin.html                   # Administración de usuarios y roles
│   ├── seed.html                    # Cargador de datos semilla
│   ├── css/
│   │   └── styles.css               # Estilos e identidad visual UG
│   ├── assets/                      # Escudos, abejas, panal e iconos SVG
│   ├── data/
│   │   └── seed.json                # Datos iniciales históricos de R1
│   ├── vistas/                      # Plantillas HTML reutilizables
│   │   ├── encabezado.html
│   │   ├── pie.html
│   │   ├── formulario-incidencia.html
│   │   ├── tarjeta-incidencia.html
│   │   ├── detalle-incidencia.html
│   │   ├── gestion-incidencia.html
│   │   ├── movimiento-historial.html
│   │   ├── fila-usuario.html
│   │   ├── sesion.html
│   │   └── no-encontrado.html
│   └── js/
│       ├── firebase-config.js       # Configuración web de Firebase
│       ├── firebase.js              # Punto único de imports de Firebase 10.8.0
│       ├── auth.js                  # Sesión y guarda requiereRol
│       ├── validaciones.js          # Validaciones del formulario y catálogos
│       ├── antiguedad.js            # Cálculo de días y rangos de antigüedad
│       ├── formulario-incidencia.js # Control de alta y edición de reportes
│       ├── folio.js                 # Registro con folio único transaccional
│       ├── estados.js               # Cambio de estado e historial con transacción
│       ├── incidencias.js           # Consultas y filtros en Firestore
│       ├── incidencias-ui.js        # Adaptación de incidencias para pantallas
│       ├── catalogos.js             # Consulta de categorías y edificios
│       ├── catalogos-ui.js          # Llenado de selectores de catálogo
│       ├── metricas.js              # Cálculo de conteos para el dashboard
│       ├── datos-semilla.js         # Conjunto de documentos fijos de la semilla
│       ├── seed.js                  # Escritura repetible de la semilla
│       ├── mensajes.js              # Mensajes de error y avisos
│       ├── permisos.js              # Permisos de interfaz según rol
│       ├── funciones.js             # Helpers de formato y carga de vistas
│       ├── ui.js                    # Encabezado, menú y pie compartidos
│       └── pages/                   # Scripts de entrada por pantalla
├── docs/                            # Modelo de datos, guías y evidencias
├── firestore.rules                  # Reglas de seguridad de Firestore
├── firestore.indexes.json           # Índices compuestos para los filtros
├── firebase.json                    # Configuración de servicios Firebase
└── README.md                        # Documentación principal
```

## Equipo de trabajo (Equipo 09)

| Integrante | Rol en la entrega | Módulo principal |
|---|---|---|
| **Néstor Isaac Hernández Durán** | Integrador / Product Owner | Integración y documentación de entrega |
| **Juan Manuel Razo Gayosso** | Desarrollador Frontend | Interfaz, dashboard HU-05, métricas y datos semilla |
| **Javier Guillermo Cú Rangel** | Desarrollador Backend | Reglas de negocio, transiciones y folios |
| **Juan Carlos Zúñiga Alfaro** | Desarrollador Fullstack | Validaciones de formulario, cálculo de antigüedad y README final |
| **David Zapien Sabedra** | Seguridad e Infraestructura | Autenticación, reglas de Firestore y panel de administración |

## Identidad y diseño

Proyecto académico con identidad inspirada en la Universidad de Guanajuato (colores azul y amarillo, tipografía Raleway, panal y abejas). Referencias en `docs/referencias-diseno-ug.md` y `public/assets/README.md`.
