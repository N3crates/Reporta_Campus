import { obtenerIncidencia, eliminarIncidencia } from '../incidencias-ui.js';
import { actualizarIncidencia as actualizarMetaIncidencia } from '../incidencias.js';
import { obtenerCatalogos, nombreCatalogo } from '../catalogos-ui.js';
import {
    cargarVista,
    asignarTexto,
    mostrarEstado,
    asignarFecha,
    asignarIcono,
    estados
} from '../funciones.js';
import { protegerPagina } from '../auth.js';
import { esPersonal, puedeEditar } from '../permisos.js';
import { cambiarEstado } from '../estados.js';
import { mostrarAntiguedad } from '../antiguedad.js';
import { mensajeError, mostrarMensaje, crearError } from '../mensajes.js';

const contenido = document.getElementById('detalle-contenido');

function mostrarCargandoDetalle(){
    const skeleton = document.createElement('div')
    skeleton.className = 'animate-pulse space-y-6'
    skeleton.setAttribute('aria-busy', 'true')
    skeleton.innerHTML = `
        <div class="flex gap-3 items-center">
            <div class="w-32 h-6 rounded bg-stone-200"></div>
            <div class="w-24 h-4 rounded bg-stone-200"></div>
        </div>
        <div class="w-2/3 h-9 rounded bg-stone-200"></div>
        <div class="grid lg:grid-cols-[1.1fr_1fr] gap-6 lg:gap-8">
            <div class="panel p-6 sm:p-8 space-y-5">
                <div class="w-48 h-5 rounded bg-stone-200"></div>
                <div class="grid sm:grid-cols-2 gap-6">
                    <div class="h-12 rounded bg-stone-200"></div>
                    <div class="h-12 rounded bg-stone-200"></div>
                    <div class="h-12 rounded bg-stone-200"></div>
                    <div class="h-12 rounded bg-stone-200"></div>
                </div>
                <div class="h-24 rounded bg-stone-200"></div>
            </div>
            <div class="panel p-6 sm:p-8 space-y-4">
                <div class="w-40 h-5 rounded bg-stone-200"></div>
                <div class="h-16 rounded bg-stone-200"></div>
                <div class="h-16 rounded bg-stone-200"></div>
            </div>
        </div>
    `
    contenido.replaceChildren(skeleton)
}

function crearMovimiento(movimiento, indice, cantidad, plantilla) {
    const vista = plantilla.content.cloneNode(true);
    if (indice < cantidad - 1) {
        vista.querySelector('li').classList.add('border-l', 'border-stone-200', 'pb-8');
    }
    let color = 'bg-[#8c6e39]';
    if (movimiento.estadoNuevo === 'resuelto') {
        color = 'bg-emerald-600';
    }
    vista.querySelector('[data-indicador]').classList.add(color);
    asignarTexto(
        vista,
        '[data-estado]',
        estados[movimiento.estadoNuevo]?.label || 'Estado desconocido'
    );
    asignarFecha(vista.querySelector('[data-fecha]'), movimiento.fecha, true);
    asignarTexto(vista, '[data-comentario]', movimiento.comentario || '');
    asignarTexto(
        vista,
        '[data-responsable]',
        movimiento.responsable || movimiento.responsableId || 'Sin responsable'
    );
    return vista;
}

async function prepararGestion(incidencia, usuario) {
    if (!esPersonal(usuario) || incidencia.estado === 'resuelto') {
        return;
    }
    const plantilla = await cargarVista('vistas/gestion-incidencia.html');
    contenido.append(plantilla.content.cloneNode(true));

    const selectorEstado = document.getElementById('nuevo-estado')
    const selectorPrioridad = document.getElementById('nueva-prioridad')
    const botonGuardar = document.getElementById('btn-guardar-estado')

    if(selectorPrioridad && incidencia.prioridad){
        selectorPrioridad.value = incidencia.prioridad
    }
    if(incidencia.estado === 'reportado'){
        selectorEstado.add(new Option('En proceso', 'en_proceso'))
        botonGuardar.textContent = 'Iniciar atencion ↗'
    }else if(incidencia.estado === 'en_proceso'){
        selectorEstado.add(new Option('Resuelto', 'resuelto'))
        botonGuardar.textContent = 'Marcar como resuelto ↗'
    }else{
        selectorEstado.disabled = true
        botonGuardar.disabled = true
        return
    }

    const formulario = document.getElementById('form-actualizar-estado');
    formulario.addEventListener('submit', async function (evento) {
        evento.preventDefault();
        const alerta = document.getElementById('error-gestion');
        const comentario = document.getElementById('comentario-seguimiento').value.trim();
        const estadoDestino = selectorEstado.value
        const prioridadElegida = selectorPrioridad ? selectorPrioridad.value : incidencia.prioridad
        const textOriginalBoton = botonGuardar.textContent

        if (botonGuardar.disabled) {
            return;
        }

        alerta.classList.add('hidden');

        if (!comentario || comentario.length > 500) {
            mostrarMensaje(
                alerta,
                'Describe la atención realizada, en un máximo de 500 caracteres.'
            );
            document.getElementById('comentario-seguimiento').focus();
            return;
        }

        botonGuardar.disabled = true;
        botonGuardar.textContent = estadoDestino === 'resuelto' ? 'Resolviendo incidencia' : 'Guardando seguimiento…'

        try {
            if (selectorPrioridad && prioridadElegida !== incidencia.prioridad) {
                await actualizarMetaIncidencia(incidencia.id, { prioridad: prioridadElegida });
            }
            await cambiarEstado(incidencia.id, estadoDestino, comentario, usuario.uid);

            const mensajeExito =
                estadoDestino === 'resuelto'
                    ? 'Incidencia marcada como resuelta correctamente.'
                    : 'Seguimiento actualizado correctamente.';
            await iniciarDetalle(mensajeExito);
        } catch (error) {
            mostrarMensaje(alerta, mensajeError(error));
            botonGuardar.disabled = false;
            botonGuardar.textContent = textOriginalBoton;
        }
    });
}

async function mostrarDetalle(incidencia, usuario, catalogos, aviso) {
    const [plantilla, plantillaMovimiento] = await Promise.all([
        cargarVista('vistas/detalle-incidencia.html'),
        cargarVista('vistas/movimiento-historial.html')
    ]);
    const vista = plantilla.content.cloneNode(true);
    document.title = incidencia.folio + ' · ReportaCampus';
    asignarTexto(vista, '[data-folio]', incidencia.folio);
    asignarTexto(vista, '[data-titulo]', incidencia.titulo);
    asignarFecha(vista.querySelector('[data-fecha]'), incidencia.fechaCreacion, true);
    mostrarEstado(vista.querySelector('[data-estado]'), incidencia.estado);
    asignarIcono(vista.querySelector('[data-icono]'), incidencia.categoriaId);
    asignarTexto(
        vista,
        '[data-categoria]',
        nombreCatalogo(catalogos.categorias, incidencia.categoriaId)
    );
    asignarTexto(vista, '[data-prioridad]', incidencia.prioridad);
    asignarTexto(
        vista,
        '[data-edificio]',
        nombreCatalogo(catalogos.edificios, incidencia.edificioId)
    );
    asignarTexto(vista, '[data-aula]', incidencia.aula);
    asignarTexto(vista, '[data-descripcion]', incidencia.descripcion);
    mostrarAntiguedad(vista.querySelector('[data-antiguedad]'), incidencia);

    const historial = vista.querySelector('[data-historial]');

    if (incidencia.errorHistorial || incidencia.historial.length === 0) {
        const mensaje = document.createElement('li');
        mensaje.className = 'text-sm text-stone-500';
        mensaje.textContent = 'Aún no hay movimientos registrados.';

        if (incidencia.errorHistorial) {
            mensaje.textContent =
                'No se pudo consultar el historial. ' + mensajeError(incidencia.errorHistorial);
        }

        historial.append(mensaje);
    } else {
        incidencia.historial.forEach(function (movimiento, indice) {
            historial.append(
                crearMovimiento(
                    movimiento,
                    indice,
                    incidencia.historial.length,
                    plantillaMovimiento
                )
            );
        });
    }

    const editar = vista.querySelector('#editar-incidencia');
    editar.hidden = !puedeEditar(usuario, incidencia);
    const idCodificado = encodeURIComponent(incidencia.id)
    editar.href = `editar.html?id=${idCodificado}#id=${idCodificado}`
    const eliminar = vista.querySelector('#eliminar-incidencia');
    eliminar.hidden = usuario.rol !== 'admin';
    eliminar.addEventListener('click', async function () {
        if (
            !window.confirm(
                '¿Retirar la incidencia ' +
                    incidencia.folio +
                    ' del listado? Se conservará su historial.'
            )
        ) {
            return;
        }
        eliminar.disabled = true;
        try {
            await eliminarIncidencia(incidencia.id, incidencia.fechaActualizacion);
            window.location.href = 'incidencias.html?retirada=1';
        } catch (error) {
            const alerta = document.getElementById('aviso-detalle');
            alerta.className = 'form-alert form-alert-error mb-6';
            mostrarMensaje(alerta, mensajeError(error));
            eliminar.disabled = false;
        }
    });
    contenido.replaceChildren(vista);
    const alerta = document.createElement('p');
    alerta.id = 'aviso-detalle';
    alerta.tabIndex = -1;
    alerta.setAttribute('role', 'status');
    alerta.className = 'hidden form-alert form-alert-success mb-6';
    contenido.prepend(alerta);
    if (aviso) {
        mostrarMensaje(alerta, aviso);
    }
    await prepararGestion(incidencia, usuario);
}

async function iniciarDetalle(aviso = '') {
    try {
        const usuario = await protegerPagina();
        if (!usuario) {
            return;
        }

        const params = new URLSearchParams(window.location.search)
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''))
        const id = params.get('id') || hashParams.get('id')
        if (!id) {
            throw crearError('not-found');
        }
        const [incidencia, catalogos] = await Promise.all([
            obtenerIncidencia(id),
            obtenerCatalogos()
        ]);
        if (!incidencia || incidencia.eliminado) {
            throw crearError('not-found');
        }
        await mostrarDetalle(incidencia, usuario, catalogos, aviso);
    } catch (error) {
        if (error.code === 'not-found') {
            const vista = await cargarVista('vistas/no-encontrado.html');
            contenido.replaceChildren(vista.content.cloneNode(true));
            return;
        }
        const mensaje = document.createElement('p');
        mensaje.className = 'form-alert form-alert-error';
        mensaje.setAttribute('role', 'alert');
        mensaje.textContent = mensajeError(error);
        const reintentar = document.createElement('button');
        reintentar.type = 'button';
        reintentar.className = 'btn-secondary mt-5';
        reintentar.textContent = 'Reintentar carga';
        reintentar.addEventListener('click', function () {
            iniciarDetalle();
        });
        contenido.replaceChildren(mensaje, reintentar);
    }
}

iniciarDetalle();
