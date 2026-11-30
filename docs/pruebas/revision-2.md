# Matriz de autenticación y permisos

Base de integración: `develop` (`d49e768`). Usar cuentas ficticias de reportante, responsable y administrador, además de dos reportes con propietarios distintos. Ejecutar las operaciones con la identidad de cada cuenta en Firebase Emulator o en un proyecto de pruebas autorizado. Para comprobar las reglas, usar el SDK con la sesión de prueba. La consola administrativa de Firebase opera con privilegios distintos a los de la aplicación.

| Caso | Rol | Resultado esperado | Resultado de esta revisión |
|---|---|---|---|
| Iniciar sesión con credenciales válidas | Reportante | Se restaura la sesión y se obtiene el perfil asociado a su UID. | Correcto. El inicio de sesión recuperó el UID y el perfil asociado (caso 01). |
| Crear y consultar un reporte propio | Reportante | Se guardan el reporte, el folio y el historial inicial. El reporte aparece al recargar. | Correcto. Se guardaron de forma atómica reporte, folio e historial, y se consultaron desde Firestore (caso 03). Falta verificar la recarga en navegador. |
| Registrar otro movimiento después del alta | Reportante | Firestore deniega el movimiento. El reportante solo registra el historial inicial al crear su propio reporte. | Correcto. Firestore rechazó la transición del reportante con `permission-denied` (caso 04). |
| Cambiar de estado con comentario | Responsable | Se actualizan el estado y el historial en una sola operación. El cambio aparece en detalle y filtros. | Correcto. Se guardaron el estado y el historial en una sola operación (caso 05). Falta verificar detalle y filtros en navegador. |
| Administrar el perfil de otra cuenta | Admin | Puede actualizar el nombre y el rol de otro usuario. | Correcto. El administrador cambió el rol de otra cuenta (caso 07). La prueba cubrió el cambio de rol. |
| Iniciar sesión con contraseña incorrecta | Reportante | Authentication rechaza la sesión y el formulario muestra un mensaje de error. | Correcto. Authentication rechazó las credenciales (caso 02). El mensaje visual quedó fuera de esta ejecución. |
| Consultar o editar un reporte ajeno | Reportante | Firestore deniega ambas operaciones. | Correcto. Firestore rechazó la lectura y la edición (caso 06). |
| Cambiar el propio rol | Reportante y admin | Firestore deniega el cambio en ambos casos. | Correcto. Firestore rechazó ambos intentos (caso 07). |
| Consultar catálogos sin sesión | Visitante | Firestore deniega la consulta. Con una sesión válida, permite leer los catálogos. | Correcto. Permitió la lectura con sesión y la rechazó sin sesión (caso 08). |
| Acceder a administración | Visitante, reportante, responsable y admin | El visitante va a la pantalla de inicio de sesión. El acceso se concede exclusivamente a admin. | Guarda verificada con Authentication simulado. Pendiente en navegador con Firebase. |
| Mostrar una etiqueta HTML como dato de prueba | Reportante | La etiqueta se muestra como texto literal en la interfaz. | Pendiente en navegador. |

El 30 de noviembre de 2026 pasaron los ocho casos de consola en Firebase Authentication y Firestore Emulator, con SDK 10.8.0 y credenciales de prueba generadas para la ejecución. Se usaron las reglas de esta rama en `3ce30d4`. [Registro de GitHub Actions](https://github.com/N3crates/Reporta_Campus/actions/runs/46472919346/job/142039307999). Las comprobaciones de la guarda con Authentication simulado y los [resultados del 24 de noviembre](resultados-frontend-r2.json) son evidencia aparte.

El alta de la incidencia crea su primer movimiento con estado anterior nulo, dentro de la misma transacción. Es el contrato que usa `folio.js` en `develop` y en `feature/reglas-negocio`. Las transiciones posteriores requieren rol de responsable o administrador. Cuando se incorpore el dashboard, su controlador debe llamar a `requiereRol(['responsable', 'admin'])` antes de cargar datos.
