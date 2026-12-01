import { calcularAntiguedad } from './antiguedad.js';

export function calcularMetricas(incidencias, ahora = new Date()) {
    const metricas = {
        total: 0,
        estados: { reportado: 0, en_proceso: 0, resuelto: 0 },
        abiertas: 0,
        antiguedad: { reciente: 0, atencion: 0, rezagada: 0 },
        sinFecha: 0,
        sinEstado: 0
    };

    for (const incidencia of incidencias) {
        if (incidencia.eliminado) {
            continue;
        }
        metricas.total++;
        if (!Object.hasOwn(metricas.estados, incidencia.estado)) {
            metricas.sinEstado++;
            continue;
        }
        metricas.estados[incidencia.estado]++;
        if (incidencia.estado === 'resuelto') {
            continue;
        }
        metricas.abiertas++;
        const edad = calcularAntiguedad(incidencia.fechaCreacion, null, ahora);
        if (!edad) {
            metricas.sinFecha++;
        } else if (edad.dias < 3) {
            metricas.antiguedad.reciente++;
        } else if (edad.dias <= 7) {
            metricas.antiguedad.atencion++;
        } else {
            metricas.antiguedad.rezagada++;
        }
    }
    return metricas;
}
