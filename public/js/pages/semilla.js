import { requiereRol } from '../auth.js';
import { cargarSemilla } from '../seed.js';
import { mensajeError, mostrarMensaje } from '../mensajes.js';

const boton = document.getElementById('cargar');
const alerta = document.getElementById('error-semilla');
const resultado = document.getElementById('log');
const confirmacion = document.getElementById('confirmar-semilla');

async function prepararSemilla() {
    try {
        const usuario = await requiereRol(['admin']);
        if (usuario) {
            document.getElementById('controles-semilla').hidden = false;
        }
    } catch (error) {
        mostrarMensaje(alerta, mensajeError(error));
    }
}

boton.addEventListener('click', async function () {
    if (boton.disabled) {
        return;
    }
    alerta.classList.add('hidden');
    if (!confirmacion.checked) {
        mostrarMensaje(alerta, 'Confirma que estás utilizando el entorno de pruebas.');
        confirmacion.focus();
        return;
    }
    boton.disabled = true;
    boton.textContent = 'Cargando semilla…';
    resultado.textContent = 'Escribiendo documentos con IDs fijos…';
    try {
        const resumen = await cargarSemilla();
        resultado.textContent =
            'Semilla disponible: ' +
            resumen.incidencias +
            ' incidencias (' +
            resumen.nuevas +
            ' nuevas), ' +
            resumen.movimientos +
            ' movimientos base, ' +
            resumen.categorias +
            ' categorías y ' +
            resumen.edificios +
            ' edificios.';
    } catch (error) {
        resultado.textContent =
            'La carga no se completó. Puedes volver a intentarlo sin duplicar documentos.';
        mostrarMensaje(alerta, mensajeError(error));
    } finally {
        boton.disabled = false;
        boton.textContent = 'Cargar o completar semilla';
    }
});

prepararSemilla();
