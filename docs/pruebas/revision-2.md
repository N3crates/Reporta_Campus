# Matriz de autenticación y permisos

Base de integración: `develop` (`d49e768`). Usar cuentas ficticias de reportante, responsable y administrador, además de dos reportes con propietarios distintos. Ejecutar las operaciones con la identidad de cada cuenta en Firebase Emulator o en un proyecto de pruebas autorizado. Para comprobar las reglas, usar el SDK con la sesión de prueba. La consola administrativa de Firebase opera con privilegios distintos a los de la aplicación.

| Caso | Rol | Resultado esperado | Resultado de esta revisión |
|---|---|---|---|
| Iniciar sesión con credenciales válidas | Reportante | Se restaura la sesión y se obtiene el perfil asociado a su UID. | Pendiente en Firebase. |
| Crear y consultar un reporte propio | Reportante | Se guardan el reporte, el folio y el historial inicial. El reporte aparece al recargar. | Pendiente en Firebase. |
| Registrar otro movimiento después del alta | Reportante | Firestore deniega el movimiento. El reportante solo registra el historial inicial al crear su propio reporte. | Pendiente en Firebase. |
| Cambiar de estado con comentario | Responsable | Se actualizan el estado y el historial en una sola operación. El cambio aparece en detalle y filtros. | Pendiente en Firebase. |
| Administrar el perfil de otra cuenta | Admin | Puede actualizar el nombre y el rol de otro usuario. | Pendiente en Firebase. |
| Iniciar sesión con contraseña incorrecta | Reportante | Authentication rechaza la sesión y el formulario muestra un mensaje de error. | Pendiente en Firebase. |
| Consultar o editar un reporte ajeno | Reportante | Firestore deniega ambas operaciones. | Pendiente en Firebase. |
| Cambiar el propio rol | Reportante y admin | Firestore deniega el cambio en ambos casos. | Pendiente en Firebase. |
| Consultar catálogos sin sesión | Visitante | Firestore deniega la consulta. Con una sesión válida, permite leer los catálogos. | Pendiente en Firebase. |
| Acceder a administración | Visitante, reportante, responsable y admin | El visitante va a la pantalla de inicio de sesión. El acceso se concede exclusivamente a admin. | Guarda verificada con Authentication simulado. Pendiente en navegador con Firebase. |
| Mostrar una etiqueta HTML como dato de prueba | Reportante | La etiqueta se muestra como texto literal en la interfaz. | Pendiente en navegador. |

Las pruebas aisladas de la guarda compartida pasaron con Authentication simulado. El intento de iniciar Firebase Emulator en el entorno de revisión devolvió `EPERM` al abrir los puertos locales. Los [resultados del 24 de noviembre](resultados-frontend-r2.json) documentan una versión anterior. Registrar en esta tabla el entorno, resultado observado y evidencia al repetir los casos.

El alta de la incidencia crea su primer movimiento con estado anterior nulo, dentro de la misma transacción. Es el contrato que usa `folio.js` en `develop` y en `feature/reglas-negocio`. Las transiciones posteriores requieren rol de responsable o administrador. Cuando se incorpore el dashboard, su controlador debe llamar a `requiereRol(['responsable', 'admin'])` antes de cargar datos.
