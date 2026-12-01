# Evidencia del dashboard y semilla — 30 de noviembre

Entorno: Edge con los SDK reales de Firebase 10.8.0 conectados a Authentication y
Firestore Emulator. Los datos y cuentas pertenecen al entorno local de prueba.

- `dashboard-escritorio.png`: 6 incidencias, estados 3/2/1, abiertas por edad 2/2/1.
- `dashboard-movil.png`: misma vista a 390 px.
- `dashboard-tableta.png`: misma vista a 768 px.
- `dashboard-vacio.png`: conjunto vacío con cifras en cero.
- `dashboard-sin-permiso.png`: acceso por URL bloqueado para reportante.
- `semilla-cargada.png`: carga persistida de catálogos, incidencias e historial.

También se comprobó el ancho de 320 px y el de 1440 px, sin desbordes horizontales.
Las cifras de las capturas se contrastaron con el listado general y sus filtros.
Resultados: `../../pruebas/resultados-dashboard-r3.json` y
`../../pruebas/resultados-metricas-r3.tap`.
