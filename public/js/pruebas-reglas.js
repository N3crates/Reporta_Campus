import {
    collection, doc, getDoc, getDocs, deleteDoc
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';
import { db } from './firebase.js';
import { registrarIncidencia, formatearFolio } from './folio.js';
import { cambiarEstado, ErrorReglaNegocio } from './estados.js';

// Colecciones aparte para no mezclar las pruebas con los datos reales.
const PRUEBA = { coleccionIncidencias: 'incidencias_prueba', coleccionContadores: 'contadores_prueba' };
const lista = document.getElementById('resultados');
const botones = document.querySelectorAll('button');

function mostrar(texto, tipo = 'info') {
    const fila = document.createElement('li');
    fila.className = tipo;
    fila.textContent = (tipo === 'ok' ? 'PASA · ' : tipo === 'fallo' ? 'FALLA · ' : '') + texto;
    lista.append(fila);
}

async function comprobar(nombre, funcion) {
    try {
        await funcion();
        mostrar(nombre, 'ok');
    } catch (error) {
        mostrar(`${nombre}: ${error.message}`, 'fallo');
    }
}

function exigir(condicion, mensaje) {
    if (!condicion) throw new Error(mensaje);
}

async function rechazaCon(promesa, codigo) {
    try {
        await promesa;
    } catch (error) {
        exigir(error instanceof ErrorReglaNegocio, `error inesperado: ${error.message}`);
        exigir(error.codigo === codigo, `se esperaba ${codigo} y llegó ${error.codigo}`);
        return;
    }
    throw new Error(`debió rechazar con ${codigo}`);
}

async function movimientos(id) {
    const snap = await getDocs(collection(db, PRUEBA.coleccionIncidencias, id, 'historial_estados'));
    return snap.docs.map(d => d.data());
}

async function incidencia(id) {
    return (await getDoc(doc(db, PRUEBA.coleccionIncidencias, id))).data();
}

const datosPrueba = i => ({
    titulo: `Prueba ${i}`, descripcion: 'Incidencia de prueba', categoriaId: 'prueba', edificioId: 'prueba', aula: 'P1'
});

async function limpiar() {
    const incidencias = await getDocs(collection(db, PRUEBA.coleccionIncidencias));
    for (const inc of incidencias.docs) {
        const historial = await getDocs(collection(inc.ref, 'historial_estados'));
        for (const mov of historial.docs) await deleteDoc(mov.ref);
        await deleteDoc(inc.ref);
    }
    const contadores = await getDocs(collection(db, PRUEBA.coleccionContadores));
    for (const c of contadores.docs) await deleteDoc(c.ref);
    return incidencias.size;
}

async function probarFolios() {
    const n = Number(document.getElementById('cantidad').value) || 10;
    const anio = new Date().getFullYear();
    await limpiar();
    mostrar(`Enviando ${n} reportes casi al mismo tiempo…`);

    const inicio = performance.now();
    const resultados = await Promise.allSettled(Array.from({ length: n }, (_, i) =>
        new Promise(r => setTimeout(r, Math.random() * 30)).then(() => registrarIncidencia(datosPrueba(i), PRUEBA))));
    mostrar(`Terminaron en ${Math.round(performance.now() - inicio)} ms`);

    const exitos = resultados.filter(r => r.status === 'fulfilled').map(r => r.value);
    const fallos = resultados.filter(r => r.status === 'rejected');

    await comprobar('Ningún envío falló', () => exigir(fallos.length === 0,
        `${fallos.length} de ${n} fallaron (${fallos[0]?.reason?.message})`));
    await comprobar('Todos los folios son distintos', () => exigir(
        new Set(exitos.map(e => e.folio)).size === exitos.length, 'hay folios repetidos'));
    await comprobar(`Los folios son consecutivos (0001 a ${String(n).padStart(4, '0')})`, () => {
        const esperados = Array.from({ length: n }, (_, i) => formatearFolio(anio, i + 1));
        exigir(JSON.stringify(exitos.map(e => e.folio).sort()) === JSON.stringify(esperados),
            'faltan o sobran números');
    });
    await comprobar('El contador quedó en el último folio asignado', async () => {
        const contador = (await getDoc(doc(db, PRUEBA.coleccionContadores, `folios-${anio}`))).data();
        exigir(contador?.ultimoFolio === exitos.length, `ultimoFolio = ${contador?.ultimoFolio}`);
    });
    await comprobar('Cada incidencia tiene su movimiento inicial en historial_estados', async () => {
        for (const e of exitos) {
            const h = await movimientos(e.id);
            exigir(h.length === 1 && h[0].estadoAnterior === null && h[0].estadoNuevo === 'reportado', `revisar ${e.folio}`);
        }
    });
}

async function probarEstados() {
    await limpiar();
    const { id, folio } = await registrarIncidencia(datosPrueba(0), PRUEBA);
    mostrar(`Incidencia de prueba ${folio}`);
    const cambiar = (estadoNuevo, comentario, responsableId = 'responsable-prueba') =>
        cambiarEstado({ incidenciaId: id, estadoNuevo, comentario, responsableId }, { coleccionIncidencias: PRUEBA.coleccionIncidencias });

    await comprobar('E-04 reportado → resuelto se rechaza y no cambia nada', async () => {
        await rechazaCon(cambiar('resuelto', 'listo'), 'TRANSICION_INVALIDA');
        exigir((await incidencia(id)).estado === 'reportado' && (await movimientos(id)).length === 1, 'se modificó');
    });
    await comprobar('E-02 reportado → en_proceso guarda responsable e historial', async () => {
        await cambiar('en_proceso');
        const inc = await incidencia(id);
        exigir(inc.estado === 'en_proceso' && inc.responsableId === 'responsable-prueba', 'estado o responsable incorrectos');
        exigir((await movimientos(id)).length === 2, 'historial incompleto');
        exigir(!('historial' in inc), 'se guardó un arreglo historial en la incidencia');
    });
    await comprobar('E-07 resolver sin comentario o con espacios se rechaza', async () => {
        await rechazaCon(cambiar('resuelto', ''), 'COMENTARIO_REQUERIDO');
        await rechazaCon(cambiar('resuelto', '   '), 'COMENTARIO_REQUERIDO');
        exigir((await incidencia(id)).estado === 'en_proceso' && (await movimientos(id)).length === 2, 'se modificó');
    });
    await comprobar('E-03 en_proceso → resuelto con comentario', async () => {
        await cambiar('resuelto', 'Se reemplazó la luminaria');
        const inc = await incidencia(id);
        exigir(inc.estado === 'resuelto' && inc.fechaResolucion, 'falta estado o fechaResolucion');
        const h = await movimientos(id);
        exigir(h.length === 3 && h.some(m => m.comentario === 'Se reemplazó la luminaria'), 'historial incompleto');
    });
    await comprobar('E-05 retroceder o cambiar una incidencia resuelta se rechaza', async () => {
        for (const e of ['en_proceso', 'reportado', 'resuelto']) await rechazaCon(cambiar(e, 'x'), 'TRANSICION_INVALIDA');
        exigir((await incidencia(id)).estado === 'resuelto' && (await movimientos(id)).length === 3, 'se modificó');
    });
}

for (const [idBoton, accion] of [['btn-folios', probarFolios], ['btn-estados', probarEstados]]) {
    document.getElementById(idBoton).addEventListener('click', async () => {
        lista.replaceChildren();
        botones.forEach(b => { b.disabled = true; });
        try { await accion(); } catch (error) { mostrar(`Error: ${error.message}`, 'fallo'); }
        botones.forEach(b => { b.disabled = false; });
    });
}
document.getElementById('btn-limpiar').addEventListener('click', async () => {
    botones.forEach(b => { b.disabled = true; });
    try { mostrar(`Se borraron ${await limpiar()} incidencias de prueba`); } catch (error) { mostrar(`Error: ${error.message}`, 'fallo'); }
    botones.forEach(b => { b.disabled = false; });
});
