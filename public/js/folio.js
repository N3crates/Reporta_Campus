import { doc, runTransaction, collection, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';
import { db } from './firebase.js';

const PREFIJO_FOLIO = 'RC';
const DIGITOS_CONSECUTIVO = 4;

// Los envios casi simultaneos compiten por el mismo documento contador.
// Firestore reintenta la transaccion cuando detecta el choque, pero con solo
// 5 intentos (valor por defecto) una rafaga de reportes puede agotarlos.
const MAX_INTENTOS = 20;

function normalizeText(value) {
    return String(value || '').trim();
}

export function formatearFolio(anio, numero) {
    return `${PREFIJO_FOLIO}-${anio}-${String(numero).padStart(DIGITOS_CONSECUTIVO, '0')}`;
}

// Genera un folio unico correlativo mediante transaccion y guarda la incidencia
// junto con su primer movimiento de historial. Todo se confirma junto o no se guarda nada.
export async function registrarIncidencia(
    payload,
    { coleccionIncidencias = 'incidencias', coleccionContadores = 'contadores' } = {}
) {
    const anioActual = new Date().getFullYear();
    const contadorRef = doc(db, coleccionContadores, `folios-${anioActual}`);
    const nuevaIncidenciaRef = doc(collection(db, coleccionIncidencias));
    const movimientoInicialRef = doc(collection(nuevaIncidenciaRef, 'historial_estados'));

    // Aqui ira el UID real de auth.currentUser.uid
    const reportanteId = payload.reportanteId || 'demo-estudiante';

    return runTransaction(db, async (transaction) => {
        // En una transaccion todas las lecturas van antes de las escrituras.
        const contadorDoc = await transaction.get(contadorRef);
        const ultimoFolio = contadorDoc.exists() ? (contadorDoc.data().ultimoFolio ?? 0) : 0;

        if (!Number.isInteger(ultimoFolio) || ultimoFolio < 0) {
            throw new Error('El contador de folios tiene un valor inválido.');
        }

        const nuevoNumero = ultimoFolio + 1;
        const folioGenerado = formatearFolio(anioActual, nuevoNumero);

        // 1. Actualizar el contador de año
        transaction.set(contadorRef, { ultimoFolio: nuevoNumero }, { merge: true });

        // 2. Guardar la incidencia en Firestore
        transaction.set(nuevaIncidenciaRef, {
            folio: folioGenerado,
            titulo: normalizeText(payload.titulo),
            descripcion: normalizeText(payload.descripcion),
            categoriaId: payload.categoriaId,
            edificioId: payload.edificioId,
            aula: normalizeText(payload.aula),
            prioridad: payload.prioridad || 'media',
            estado: 'reportado',
            reportanteId,
            fechaCreacion: serverTimestamp(),
            fechaActualizacion: serverTimestamp()
        });

        // 3. Primer movimiento del historial (subcoleccion, estadoAnterior nulo en la creacion)
        transaction.set(movimientoInicialRef, {
            estadoAnterior: null,
            estadoNuevo: 'reportado',
            responsableId: reportanteId,
            fecha: serverTimestamp()
        });

        return {
            id: nuevaIncidenciaRef.id,
            folio: folioGenerado
        };
    }, { maxAttempts: MAX_INTENTOS });
}
