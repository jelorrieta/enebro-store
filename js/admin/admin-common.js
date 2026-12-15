/**
 * Utilidades comunes de las páginas del administrador
 * (autenticación, usuario conectado, logout y mensajes)
 */

/**
 * Verifica que el usuario esté autenticado. Si no lo está, redirige al login.
 * @returns {boolean} true si hay sesión activa
 */
function verificarAutenticacionAdmin() {
    if (!authManager.estaAutenticado()) {
        window.location.href = 'login.html';
        return false;
    }
    return true;
}

/**
 * Muestra la información del usuario conectado
 */
function mostrarUsuarioConectado() {
    const usuario = authManager.obtenerUsuario();
    const usuarioElement = document.getElementById('usuarioConectado');

    if (usuario && usuarioElement) {
        usuarioElement.textContent = usuario.nombre;
    }
}

/**
 * Configura el botón de logout
 */
function configurarLogout() {
    const btnLogout = document.getElementById('btnLogout');
    if (btnLogout) {
        btnLogout.addEventListener('click', manejarLogout);
    }
}

/**
 * Maneja el logout del usuario
 */
async function manejarLogout() {
    const confirmado = await confirmarAccion({
        titulo: 'Cerrar sesión',
        mensaje: '¿Estás seguro de que deseas cerrar sesión?',
        textoConfirmar: 'Cerrar sesión'
    });

    if (confirmado) {
        authManager.logout();
        window.location.href = 'login.html';
    }
}

/**
 * Escapa texto para insertarlo de forma segura en HTML
 */
function escaparHtmlAdmin(texto) {
    return String(texto ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Llena un <select> con las categorías (jerárquicas), conservando la primera opción.
 * @param {string} selectId - ID del elemento <select>
 */
function llenarSelectConCategorias(selectId) {
    const select = document.getElementById(selectId);
    if (!select) return;

    while (select.options.length > 1) {
        select.remove(1);
    }

    productManager.obtenerCategoriasParaSelect().forEach(categoria => {
        const option = document.createElement('option');
        option.value = categoria.id;
        option.textContent = categoria.label;
        select.appendChild(option);
    });
}

/**
 * Muestra una alerta temporal. Las alertas se apilan en un contenedor común
 * que se vuelve a abrir como popover para quedar por encima de los diálogos.
 */
function mostrarAlerta(mensaje, clase, duracion) {
    let contenedor = document.getElementById('alertas');
    if (!contenedor) {
        contenedor = document.createElement('div');
        contenedor.id = 'alertas';
        contenedor.className = 'alertas';
        contenedor.setAttribute('aria-live', 'polite');
        contenedor.popover = 'manual';
        document.body.appendChild(contenedor);
    }

    const alerta = document.createElement('div');
    alerta.className = `alerta ${clase}`;
    alerta.textContent = mensaje;
    contenedor.appendChild(alerta);

    if (contenedor.showPopover) {
        if (contenedor.matches(':popover-open')) contenedor.hidePopover();
        contenedor.showPopover();
    }

    setTimeout(() => {
        alerta.remove();
    }, duracion);
}

/**
 * Pide confirmación con un diálogo propio
 * @returns {Promise<boolean>} true si el usuario confirma
 */
function confirmarAccion({ titulo, mensaje, textoConfirmar = 'Confirmar', peligro = false }) {
    return new Promise(resolve => {
        const dialogo = document.createElement('dialog');
        dialogo.className = 'dialogo-confirmar';
        dialogo.innerHTML = `
            <h2>${escaparHtmlAdmin(titulo)}</h2>
            <p>${escaparHtmlAdmin(mensaje)}</p>
            <form method="dialog" class="dialogo-acciones">
                <button class="btn btn-secondary" value="cancelar" autofocus>Cancelar</button>
                <button class="btn ${peligro ? 'btn-danger' : 'btn-primary'}" value="confirmar">${escaparHtmlAdmin(textoConfirmar)}</button>
            </form>
        `;

        dialogo.addEventListener('close', () => {
            dialogo.remove();
            resolve(dialogo.returnValue === 'confirmar');
        });

        document.body.appendChild(dialogo);
        dialogo.showModal();
    });
}

/**
 * Controla un panel lateral con formulario. Al cerrarlo con cambios sin
 * guardar pide confirmación.
 * @param {HTMLDialogElement} dialogo - Panel que contiene el formulario
 * @param {Function} alCerrar - Limpia el estado del formulario
 */
function crearPanelLateral(dialogo, alCerrar) {
    let conCambios = false;
    let preguntando = false;

    async function solicitarCierre() {
        if (preguntando) return;

        if (conCambios) {
            preguntando = true;
            const descartar = await confirmarAccion({
                titulo: 'Descartar cambios',
                mensaje: 'Hay cambios sin guardar. ¿Quieres descartarlos?',
                textoConfirmar: 'Descartar',
                peligro: true
            });
            preguntando = false;
            if (!descartar) return;
        }

        dialogo.close();
    }

    dialogo.addEventListener('input', () => { conCambios = true; });
    dialogo.addEventListener('cancel', (e) => {
        e.preventDefault();
        solicitarCierre();
    });
    dialogo.addEventListener('close', () => {
        // El evento llega de forma diferida: ignorarlo si el panel ya se reabrió
        if (!dialogo.open) alCerrar();
    });
    dialogo.querySelectorAll('[data-cerrar-panel]').forEach(boton => {
        boton.addEventListener('click', solicitarCierre);
    });

    return {
        abrir() {
            conCambios = false;
            dialogo.showModal();
            dialogo.querySelector('.panel-cuerpo').scrollTop = 0;
        },
        cerrar() {
            conCambios = false;
            dialogo.close();
        },
        marcarCambios() {
            conCambios = true;
        }
    };
}

/**
 * Iconos SVG usados en las tablas
 */
const ICONOS_ADMIN = {
    editar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
    eliminar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg>',
    imagen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/></svg>'
};

/**
 * Genera los botones de editar y eliminar de una fila
 */
function botonesDeFila(id, nombre) {
    const idSeguro = escaparHtmlAdmin(id);
    const nombreSeguro = escaparHtmlAdmin(nombre);
    return `
        <button type="button" class="btn btn-icono" data-accion="editar" data-id="${idSeguro}" title="Editar" aria-label="Editar ${nombreSeguro}">${ICONOS_ADMIN.editar}</button>
        <button type="button" class="btn btn-icono peligro" data-accion="eliminar" data-id="${idSeguro}" title="Eliminar" aria-label="Eliminar ${nombreSeguro}">${ICONOS_ADMIN.eliminar}</button>
    `;
}

/**
 * Muestra un mensaje de error
 */
function mostrarError(mensaje) {
    mostrarAlerta(mensaje, 'alerta-error', 5000);
}

/**
 * Muestra un mensaje de éxito
 */
function mostrarExito(mensaje) {
    mostrarAlerta(mensaje, 'alerta-exito', 5000);
}

/**
 * Muestra un mensaje de advertencia
 */
function mostrarAdvertencia(mensaje) {
    mostrarAlerta(mensaje, 'alerta-warning', 7000);
}
