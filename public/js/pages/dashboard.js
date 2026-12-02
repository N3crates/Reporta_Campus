import { requiereRol } from '../auth.js';
import { obtenerIncidencias } from '../incidencias-ui.js';
import { calcularMetricas } from '../metricas.js';
import { formatDate } from '../funciones.js';
import { mensajeError, mostrarMensaje } from '../mensajes.js';

const contenido = document.getElementById('metricas');
const alerta = document.getElementById('error-dashboard');
const estado = document.getElementById('estado-dashboard');
const boton = document.getElementById('actualizar-dashboard');

function asignar(selector, valor) {
    document.querySelector(selector).textContent = String(valor);
}

async function cargarDashboard() {
    if (boton.disabled) {
        return;
    }
    boton.disabled = true;
    contenido.hidden = true;
    alerta.classList.add('hidden');
    estado.textContent = 'Consultando las incidencias del campus…';
    try {
        const usuario = await requiereRol(['responsable', 'admin']);
        if (!usuario) {
            return;
        }
        const incidencias = await obtenerIncidencias({}, { desdeServidor: true });
        const ahora = new Date();
        const resumen = calcularMetricas(incidencias, ahora);
        asignar('[data-total]', resumen.total);
        asignar('[data-abiertas]', resumen.abiertas);
        for (const nombre of ['reportado', 'en_proceso', 'resuelto']) {
            asignar('[data-conteo="' + nombre + '"]', resumen.estados[nombre]);
        }
        for (const nombre of ['reciente', 'atencion', 'rezagada']) {
            asignar('[data-edad="' + nombre + '"]', resumen.antiguedad[nombre]);
        }
        const vacio = document.getElementById('dashboard-vacio');
        vacio.hidden = resumen.total !== 0;
        const aviso = document.getElementById('datos-incompletos');
        aviso.hidden = resumen.sinFecha === 0 && resumen.sinEstado === 0;
        aviso.textContent =
            resumen.sinFecha +
            ' abiertas sin fecha válida y ' +
            resumen.sinEstado +
            ' incidencias sin estado reconocido. Revisa esos registros.';
        contenido.hidden = false;
        estado.textContent =
            'Actualizado el ' +
            formatDate(ahora.toISOString(), true) +
            '. Las cifras corresponden al listado general, sin filtros.';
    } catch (error) {
        estado.textContent = 'Las cifras no están disponibles.';
        mostrarMensaje(alerta, mensajeError(error));
    } finally {
        boton.disabled = false;
    }
}

boton.addEventListener('click', cargarDashboard);
cargarDashboard();
