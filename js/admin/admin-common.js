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
        usuarioElement.textContent = `👤 ${usuario.nombre}`;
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
function manejarLogout() {
    if (confirm('¿Estás seguro de que deseas cerrar sesión?')) {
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
 * Muestra una alerta temporal
 */
function mostrarAlerta(mensaje, clase, duracion) {
    const alerta = document.createElement('div');
    alerta.className = `alerta ${clase}`;
    alerta.textContent = mensaje;
    document.body.insertBefore(alerta, document.body.firstChild);

    setTimeout(() => {
        alerta.remove();
    }, duracion);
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
