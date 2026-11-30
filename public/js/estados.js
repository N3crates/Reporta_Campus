import {
    doc,
    collection,
    getDocFromServer,
    writeBatch,
    serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';
import { db } from './firebase.js';

// Reglas de negocio de los estados (docs/estados_prioridades.md, secciones 1, 3 y 4).
export const ESTADOS = Object.freeze({
    REPORTADO: 'reportado',
    EN_PROCESO: 'en_proceso',
    RESUELTO: 'resuelto'
});

// Flujo lineal: de cada estado solo existe una salida. No hay retrocesos
// y 'resuelto' es final.
const SIGUIENTE_ESTADO = Object.freeze({
    [ESTADOS.REPORTADO]: ESTADOS.EN_PROCESO,
    [ESTADOS.EN_PROCESO]: ESTADOS.RESUELTO,
    [ESTADOS.RESUELTO]: null
});

// Error con un codigo estable para que la interfaz decida que mensaje mostrar.
export class ErrorReglaNegocio extends Error {
    constructor(codigo, mensaje) {
        super(mensaje);
        this.name = 'ErrorReglaNegocio';
        this.codigo = codigo;
    }
}

export function transicionPermitida(estadoActual, estadoNuevo) {
    return Object.hasOwn(SIGUIENTE_ESTADO, estadoActual)
        && SIGUIENTE_ESTADO[estadoActual] === estadoNuevo;
}

// Cambia el estado de una incidencia respetando las reglas de negocio.
// El estado actual se lee de Firestore dentro de la operacion: nunca se
// confia en el estado que muestra la pantalla.
export async function cambiarEstado(
    { incidenciaId, estadoNuevo, comentario, responsableId },
    { coleccionIncidencias = 'incidencias' } = {}
) {
    const texto = String(comentario ?? '').trim();

    if (!incidenciaId) {
        throw new ErrorReglaNegocio('INCIDENCIA_REQUERIDA', 'Falta el identificador de la incidencia.');
    }
    if (!responsableId) {
        throw new ErrorReglaNegocio('RESPONSABLE_REQUERIDO', 'Falta el responsable que realiza el cambio.');
    }
    if (!Object.values(ESTADOS).includes(estadoNuevo)) {
        throw new ErrorReglaNegocio('ESTADO_INVALIDO', 'El estado solicitado no existe.');
    }
    // Resolver exige un comentario real: vacio o solo espacios se rechaza.
    if (estadoNuevo === ESTADOS.RESUELTO && texto === '') {
        throw new ErrorReglaNegocio('COMENTARIO_REQUERIDO', 'Para resolver la incidencia escribe un comentario de resolución.');
    }

    const incidenciaRef = doc(db, coleccionIncidencias, incidenciaId);
    // Lectura directa del servidor; si no hay red falla en lugar de usar un estado viejo en cache.
    const snapshot = await getDocFromServer(incidenciaRef);

    if (!snapshot.exists()) {
        throw new ErrorReglaNegocio('INCIDENCIA_NO_ENCONTRADA', 'La incidencia no existe.');
    }

    const estadoAnterior = snapshot.data().estado;

    if (!transicionPermitida(estadoAnterior, estadoNuevo)) {
        const mensaje = estadoAnterior === ESTADOS.RESUELTO
            ? 'La incidencia ya está resuelta y no admite más cambios.'
            : `No se permite pasar de "${estadoAnterior}" a "${estadoNuevo}".`;
        throw new ErrorReglaNegocio('TRANSICION_INVALIDA', mensaje);
    }

    const cambios = {
        estado: estadoNuevo,
        fechaActualizacion: serverTimestamp()
    };
    if (estadoNuevo === ESTADOS.EN_PROCESO) {
        cambios.responsableId = responsableId;
    }
    if (estadoNuevo === ESTADOS.RESUELTO) {
        cambios.fechaResolucion = serverTimestamp();
    }

    const movimiento = {
        estadoAnterior,
        estadoNuevo,
        responsableId,
        fecha: serverTimestamp()
    };
    if (texto !== '') {
        movimiento.comentario = texto;
    }

    // El historial vive solo en la subcoleccion (un documento por movimiento).
    const movimientoRef = doc(collection(incidenciaRef, 'historial_estados'));

    // Estado e historial se confirman juntos o no se confirma ninguno.
    const lote = writeBatch(db);
    lote.update(incidenciaRef, cambios);
    lote.set(movimientoRef, movimiento);
    await lote.commit();

    return { id: incidenciaId, estadoAnterior, estadoNuevo };
}
