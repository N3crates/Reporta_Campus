// Convierte Date o Timestamp de Firestore o string ISO a milisegundos numericos
function normalizarMilisegundos(fecha) {
    if (fecha == null || fecha === '') {
        return NaN;
    }
    if (typeof fecha.toDate === 'function') {
        return fecha.toDate().getTime();
    }
    if (typeof fecha.seconds === 'number') {
        return fecha.seconds * 1000;
    }
    if (fecha instanceof Date) {
        return fecha.getTime();
    }
    return new Date(fecha).getTime();
}

// Calcula los dias transcurridos y clasifica en Reciente (<3 dias) Atencion (3-7 dias) o Rezagada (>7 dias)
export function calcularAntiguedad(fechaCreacion, fechaResolucion = null, ahora = new Date()) {
    const inicio = normalizarMilisegundos(fechaCreacion);
    const fin = normalizarMilisegundos(fechaResolucion ?? ahora);
    if (!Number.isFinite(inicio) || !Number.isFinite(fin)) {
        return null;
    }
    const dias = Math.max(0, Math.floor((fin - inicio) / 86400000));
    let rango = 'Reciente';
    if (dias > 7) {
        rango = 'Rezagada';
    } else if (dias > 2) {
        rango = 'Atención';
    }
    return { dias, rango };
}

// Obtiene la antiguedad segun el estado: las resueltas se congelan con fechaResolucion
export function antiguedadDeIncidencia(incidencia) {
    if (incidencia.estado === 'resuelto') {
        if (!incidencia.fechaResolucion) {
            return null;
        }
        return calcularAntiguedad(incidencia.fechaCreacion, incidencia.fechaResolucion);
    }
    if (['reportado', 'en_proceso'].includes(incidencia.estado)) {
        return calcularAntiguedad(incidencia.fechaCreacion);
    }
    return null;
}

// Renderiza la etiqueta de antiguedad solo en incidencias abiertas
export function mostrarAntiguedad(elemento, incidencia) {
    const antiguedad = antiguedadDeIncidencia(incidencia);
    if (!antiguedad || incidencia.estado === 'resuelto') {
        elemento.hidden = true;
        return;
    }
    const unidad = antiguedad.dias === 1 ? 'día' : 'días';
    elemento.querySelector('[data-antiguedad-texto]').textContent =
        antiguedad.rango + ' · ' + antiguedad.dias + ' ' + unidad;
    elemento.hidden = false;
}
