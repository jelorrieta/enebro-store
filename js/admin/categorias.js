/**
 * Script de la página de administración de categorías
 */

/**
 * Inicializa la página de categorías
 */
async function inicializarAdminCategorias() {
    try {
        if (!verificarAutenticacionAdmin()) return;

        mostrarUsuarioConectado();
        configurarLogout();

        const formCategoria = document.getElementById('formCrearCategoria');
        if (formCategoria) {
            formCategoria.addEventListener('submit', manejarCrearCategoria);
        }

        // Cargar categorías y productos (para contar productos por categoría)
        const categorias = await productManager.cargarCategorias();
        await productManager.cargarProductos();

        llenarSelectConCategorias('categoriaPadre');
        mostrarCategorias();

        if (categorias.length === 0) {
            mostrarAdvertencia('Nota: Trabajando sin conexión a la API. Algunos datos pueden no estar disponibles.');
        }
    } catch (error) {
        console.error('Error al inicializar administrador de categorías:', error);
        mostrarAdvertencia('Advertencia: Algunos datos pueden no estar disponibles. Verifica tu conexión a internet.');
    }
}

/**
 * Maneja el envío del formulario de crear categoría
 */
async function manejarCrearCategoria(e) {
    e.preventDefault();

    const inputNombre = document.getElementById('categoriaNombre');
    const selectPadre = document.getElementById('categoriaPadre');
    const btnSubmit = e.target.querySelector('button[type="submit"]');

    const nombre = inputNombre.value.trim();
    const parentId = selectPadre.value || null;

    if (!nombre) {
        mostrarError('El nombre de la categoría es requerido');
        return;
    }

    try {
        btnSubmit.disabled = true;

        await productManager.crearCategoria(nombre, parentId);

        // Limpiar formulario y refrescar select y listado con las categorías actualizadas
        e.target.reset();
        llenarSelectConCategorias('categoriaPadre');
        mostrarCategorias();

        mostrarExito('Categoría creada correctamente');
    } catch (error) {
        console.error('Error al crear categoría:', error);
        mostrarError(`Error al crear la categoría: ${error.message}`);
    } finally {
        btnSubmit.disabled = false;
    }
}

/**
 * Muestra el listado de categorías (Administrar categorías)
 */
function mostrarCategorias() {
    const contenedor = document.getElementById('listaCategorias');
    if (!contenedor) return;

    const categorias = productManager.obtenerCategoriasParaSelect();

    if (categorias.length === 0) {
        contenedor.innerHTML = '<p class="sin-productos">No hay categorías para mostrar</p>';
        return;
    }

    contenedor.innerHTML = `
        <table class="tabla-productos-table">
            <thead>
                <tr>
                    <th>Categoría</th>
                    <th>Productos</th>
                    <th>Acciones</th>
                </tr>
            </thead>
            <tbody>
                ${categorias.map(categoria => {
                    const cantidad = productManager
                        .obtenerTodosProductos()
                        .filter(p => p.category_id !== null && p.category_id !== undefined &&
                            String(p.category_id) === String(categoria.id)).length;

                    return `
                        <tr class="categoria-fila" data-id="${escaparHtmlAdmin(categoria.id)}">
                            <td class="categoria-nombre">${escaparHtmlAdmin(categoria.label)}</td>
                            <td class="categoria-cantidad">${cantidad}</td>
                            <td class="categoria-acciones">
                                <button type="button" class="btn btn-small btn-delete" data-categoria-id="${escaparHtmlAdmin(categoria.id)}">Eliminar</button>
                            </td>
                        </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;

    contenedor.querySelectorAll('button[data-categoria-id]').forEach(boton => {
        boton.addEventListener('click', () => eliminarCategoria(boton.dataset.categoriaId));
    });
}

/**
 * Elimina una categoría
 */
async function eliminarCategoria(categoriaId) {
    const nombre = productManager.obtenerRutaCategoria(categoriaId) || 'esta categoría';

    if (!confirm(`¿Estás seguro de que deseas eliminar la categoría "${nombre}"?`)) {
        return;
    }

    try {
        await productManager.eliminarCategoria(categoriaId);

        llenarSelectConCategorias('categoriaPadre');
        mostrarCategorias();

        mostrarExito('Categoría eliminada correctamente');
    } catch (error) {
        console.error('Error al eliminar categoría:', error);
        mostrarError(`Error al eliminar la categoría: ${error.message}`);
    }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', inicializarAdminCategorias);
