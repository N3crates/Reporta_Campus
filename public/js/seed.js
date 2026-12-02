import { db, doc, getDoc, setDoc, runTransaction, serverTimestamp } from './firebase.js';
import { requiereRol } from './auth.js';
import { construirSemilla } from './datos-semilla.js';
import { crearError } from './mensajes.js';

const CATEGORIAS_INICIALES = [
    { id: 'iluminacion', nombre: 'Iluminación' },
    { id: 'computo', nombre: 'Cómputo' },
    { id: 'limpieza', nombre: 'Limpieza' },
    { id: 'mantenimiento', nombre: 'Mantenimiento general' },
    { id: 'mobiliario', nombre: 'Mobiliario' }
];

const EDIFICIOS_INICIALES = [
    {
        id: 'edificio-a',
        nombre: 'Edificio A',
        aulas: ['Aula A-101', 'Aula A-102', 'Aula A-201', 'Pasillo Planta Alta']
    },
    {
        id: 'edificio-b',
        nombre: 'Edificio B',
        aulas: ['Aula B-101', 'Aula B-102', 'Sala de Juntas', 'Sanitarios Planta Baja']
    },
    {
        id: 'biblioteca',
        nombre: 'Biblioteca',
        aulas: ['Sala General', 'Cubículos de Estudio', 'Módulo de Préstamo']
    },
    {
        id: 'lab-computo',
        nombre: 'Laboratorio de Cómputo',
        aulas: ['Lab Redes', 'Lab Desarrollo de Software', 'Centro de Servidores']
    }
];

export async function ejecutarSemillaCatalogos() {
    for (const cat of CATEGORIAS_INICIALES) {
        await setDoc(
            doc(db, 'categorias', cat.id),
            {
                nombre: cat.nombre
            },
            { merge: true }
        );
    }

    for (const edif of EDIFICIOS_INICIALES) {
        await setDoc(
            doc(db, 'edificios', edif.id),
            {
                nombre: edif.nombre,
                aulas: edif.aulas
            },
            { merge: true }
        );
    }

    return { categorias: CATEGORIAS_INICIALES.length, edificios: EDIFICIOS_INICIALES.length };
}

export async function cargarSemilla() {
    const usuario = await requiereRol(['admin']);
    if (!usuario) {
        throw crearError('unauthenticated');
    }
    const configuracion = await getDoc(doc(db, 'configuracion', 'entorno'));
    if (!configuracion.exists() || configuracion.data().permitirSemilla !== true) {
        throw crearError(
            'validacion',
            'La semilla está deshabilitada. El administrador del proyecto debe habilitarla en el entorno de pruebas.'
        );
    }
    const metadataRef = doc(db, 'semillas', 'reportacampus-v1');
    await runTransaction(db, async function (transaccion) {
        const metadata = await transaccion.get(metadataRef);
        if (!metadata.exists()) {
            transaccion.set(metadataRef, { fechaBase: serverTimestamp() });
        }
    });
    const metadata = await getDoc(metadataRef);
    const registros = construirSemilla(metadata.data().fechaBase, usuario);
    const existentes = await Promise.all(
        registros.map(function (registro) {
            return getDoc(doc(db, 'incidencias', registro.id));
        })
    );
    for (const existente of existentes) {
        if (existente.exists() && existente.data().origen !== 'semilla-v1') {
            throw crearError(
                'validacion',
                'Un ID reservado de semilla ya pertenece a otro registro. No se modificó ese registro.'
            );
        }
    }
    const catalogos = await ejecutarSemillaCatalogos();
    let nuevas = 0;
    let movimientos = 0;
    for (let indice = 0; indice < registros.length; indice++) {
        const registro = registros[indice];
        const referencia = doc(db, 'incidencias', registro.id);
        if (!existentes[indice].exists()) {
            await setDoc(referencia, {
                ...registro.datos,
                fechaActualizacion: serverTimestamp()
            });
            nuevas++;
        }
        for (const movimiento of registro.movimientos) {
            const movimientoRef = doc(
                db,
                'incidencias',
                registro.id,
                'historial_estados',
                movimiento.id
            );
            const existente = await getDoc(movimientoRef);
            if (!existente.exists()) {
                const { id, ...datos } = movimiento;
                await setDoc(movimientoRef, datos);
            }
            movimientos++;
        }
    }
    await setDoc(doc(db, 'contadores', 'semilla-v1'), {
        ultimoFolio: 6,
        prefijo: 'SEM',
        fechaActualizacion: serverTimestamp()
    });
    return { ...catalogos, incidencias: registros.length, nuevas, movimientos };
}
