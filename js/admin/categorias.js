/**
 * Script de la página de administración de categorías
 */

// ID de la categoría que se está editando (null = modo creación)
let categoriaEnEdicion = null;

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
            formCategoria.addEventListener('submit', manejarGuardarCategoria);
        }

        const btnCancelar = document.getElementById('btnCancelarEdicion');
        if (btnCancelar) {
            btnCancelar.addEventListener('click', cancelarEdicionCategoria);
        }

        // Cargar categorías y productos (para contar productos por categoría)
        const categorias = await productManager.cargarCategorias();
        await productManager.cargarProductos();

        llenarSelectPadre();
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
 * Llena el select de categoría padre.
 * En modo edición excluye la propia categoría y sus descendientes (evita ciclos).
 */
function llenarSelectPadre() {
    const select = document.getElementById('categoriaPadre');
    if (!select) return;

    while (select.options.length > 1) {
        select.remove(1);
    }

    const excluidos = categoriaEnEdicion
        ? productManager.obtenerIdsDescendientes(categoriaEnEdicion)
        : new Set();

    productManager.obtenerCategoriasParaSelect()
        .filter(categoria => !excluidos.has(String(categoria.id)))
        .forEach(categoria => {
            const option = document.createElement('option');
            option.value = categoria.id;
            option.textContent = categoria.label;
            select.appendChild(option);
        });
}

/**
 * Cambia el formulario entre modo creación y modo edición
 */
function actualizarModoFormulario() {
    const enEdicion = categoriaEnEdicion !== null;
    const titulo = document.getElementById('tituloFormCategoria');
    const btnGuardar = document.getElementById('btnGuardarCategoria');
    const btnCancelar = document.getElementById('btnCancelarEdicion');

    if (titulo) titulo.textContent = enEdicion ? 'Editar Categoría' : 'Crear Nueva Categoría';
    if (btnGuardar) btnGuardar.textContent = enEdicion ? 'Actualizar Categoría' : 'Crear Categoría';
    if (btnCancelar) btnCancelar.hidden = !enEdicion;
}

/**
 * Carga una categoría en el formulario para editarla
 */
function editarCategoria(categoriaId) {
    const categoria = productManager.obtenerCategoria(categoriaId);

    if (!categoria) {
        mostrarError('Categoría no encontrada');
        return;
    }

    categoriaEnEdicion = String(categoria.id);
    llenarSelectPadre();

    document.getElementById('categoriaNombre').value = categoria.name || '';
    document.getElementById('categoriaPadre').value =
        (categoria.parent_id !== null && categoria.parent_id !== undefined) ? categoria.parent_id : '';

    actualizarModoFormulario();
    document.getElementById('formCrearCategoria').scrollIntoView({ behavior: 'smooth' });
    document.getElementById('categoriaNombre').focus();
}

/**
 * Cancela la edición y devuelve el formulario al modo creación
 */
function cancelarEdicionCategoria() {
    categoriaEnEdicion = null;
    document.getElementById('formCrearCategoria').reset();
    llenarSelectPadre();
    actualizarModoFormulario();
}

/**
 * Maneja el envío del formulario (crear o actualizar según el modo)
 */
async function manejarGuardarCategoria(e) {
    e.preventDefault();

    const inputNombre = document.getElementById('categoriaNombre');
    const selectPadre = document.getElementById('categoriaPadre');
    const btnSubmit = document.getElementById('btnGuardarCategoria');

    const nombre = inputNombre.value.trim();
    const parentId = selectPadre.value || null;
    const enEdicion = categoriaEnEdicion !== null;

    if (!nombre) {
        mostrarError('El nombre de la categoría es requerido');
        return;
    }

    try {
        btnSubmit.disabled = true;

        if (enEdicion) {
            await productManager.actualizarCategoria(categoriaEnEdicion, nombre, parentId);
        } else {
            await productManager.crearCategoria(nombre, parentId);
        }

        // Volver al modo creación y refrescar select y listado
        categoriaEnEdicion = null;
        e.target.reset();
        llenarSelectPadre();
        actualizarModoFormulario();
        mostrarCategorias();

        mostrarExito(enEdicion ? 'Categoría actualizada correctamente' : 'Categoría creada correctamente');
    } catch (error) {
        console.error('Error al guardar categoría:', error);
        mostrarError(`Error al ${enEdicion ? 'actualizar' : 'crear'} la categoría: ${error.message}`);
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
                                <button type="button" class="btn btn-small btn-edit" data-accion="editar" data-categoria-id="${escaparHtmlAdmin(categoria.id)}">Editar</button>
                                <button type="button" class="btn btn-small btn-delete" data-accion="eliminar" data-categoria-id="${escaparHtmlAdmin(categoria.id)}">Eliminar</button>
                            </td>
                        </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;

    contenedor.querySelectorAll('button[data-categoria-id]').forEach(boton => {
        boton.addEventListener('click', () => {
            if (boton.dataset.accion === 'editar') {
                editarCategoria(boton.dataset.categoriaId);
            } else {
                eliminarCategoria(boton.dataset.categoriaId);
            }
        });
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

        // Si se eliminó la categoría que se estaba editando, salir del modo edición
        if (categoriaEnEdicion !== null && String(categoriaEnEdicion) === String(categoriaId)) {
            categoriaEnEdicion = null;
            document.getElementById('formCrearCategoria').reset();
            actualizarModoFormulario();
        }

        llenarSelectPadre();
        mostrarCategorias();

        mostrarExito('Categoría eliminada correctamente');
    } catch (error) {
        console.error('Error al eliminar categoría:', error);
        mostrarError(`Error al eliminar la categoría: ${error.message}`);
    }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', inicializarAdminCategorias);
