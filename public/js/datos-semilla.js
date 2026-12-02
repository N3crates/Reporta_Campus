import { Timestamp } from './firebase.js';

const DIA = 86400000;

export function construirSemilla(fechaBase, usuario) {
    const ejemplos = [
        [
            '001',
            0,
            'reportado',
            'Lámpara del pasillo sin encender',
            'iluminacion',
            'edificio-a',
            'alta'
        ],
        [
            '002',
            2,
            'en_proceso',
            'Equipo de cómputo sin conexión',
            'computo',
            'lab-computo',
            'media'
        ],
        [
            '003',
            3,
            'reportado',
            'Limpieza pendiente en sala de lectura',
            'limpieza',
            'biblioteca',
            'baja'
        ],
        [
            '004',
            7,
            'en_proceso',
            'Silla dañada en el aula B-102',
            'mobiliario',
            'edificio-b',
            'media'
        ],
        [
            '005',
            8,
            'reportado',
            'Puerta del aula requiere mantenimiento',
            'mantenimiento',
            'edificio-a',
            'alta'
        ],
        [
            '006',
            12,
            'resuelto',
            'Proyector revisado en laboratorio',
            'computo',
            'lab-computo',
            'media'
        ]
    ];

    return ejemplos.map(function (ejemplo) {
        const [numero, dias, estado, titulo, categoriaId, edificioId, prioridad] = ejemplo;
        const inicio = fechaBase.toMillis() - dias * DIA;
        const movimientos = [
            {
                id: '00-reportado',
                estadoAnterior: null,
                estadoNuevo: 'reportado',
                responsableId: usuario.uid,
                responsable: usuario.nombre,
                comentario: 'Reporte de prueba cargado mediante la semilla.',
                fecha: Timestamp.fromMillis(inicio)
            }
        ];
        if (estado !== 'reportado') {
            movimientos.push({
                id: '01-en-proceso',
                estadoAnterior: 'reportado',
                estadoNuevo: 'en_proceso',
                responsableId: usuario.uid,
                responsable: usuario.nombre,
                comentario: 'El equipo revisa la incidencia de prueba.',
                fecha: Timestamp.fromMillis(inicio + DIA)
            });
        }
        if (estado === 'resuelto') {
            movimientos.push({
                id: '02-resuelto',
                estadoAnterior: 'en_proceso',
                estadoNuevo: 'resuelto',
                responsableId: usuario.uid,
                responsable: usuario.nombre,
                comentario: 'Se reparó el equipo de prueba y se verificó su funcionamiento.',
                fecha: Timestamp.fromMillis(inicio + 10 * DIA)
            });
        }
        const datos = {
            origen: 'semilla-v1',
            folio: 'SEM-2026-' + numero.padStart(4, '0'),
            titulo,
            descripcion:
                'Registro ficticio para verificar el dashboard, los filtros y el historial del campus.',
            categoriaId,
            edificioId,
            aula: 'Espacio de prueba ' + numero,
            prioridad,
            estado,
            reportanteId: usuario.uid,
            reportanteNombre: usuario.nombre,
            fechaCreacion: Timestamp.fromMillis(inicio),
            ultimoMovimientoId: movimientos[movimientos.length - 1].id
        };
        if (estado !== 'reportado') {
            datos.responsableId = usuario.uid;
        }
        if (estado === 'resuelto') {
            datos.fechaResolucion = movimientos[2].fecha;
        }
        return { id: 'rc-semilla-' + numero, datos, movimientos };
    });
}
