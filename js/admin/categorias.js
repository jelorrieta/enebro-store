/**
 * Script de la página de administración de categorías
 */

// ID de la categoría que se está editando (null = modo creación)
let categoriaEnEdicion = null;
let panelCategoria = null;

/**
 * Inicializa la página de categorías
 */
async function inicializarAdminCategorias() {
    try {
        if (!verificarAutenticacionAdmin()) return;

        mostrarUsuarioConectado();
        configurarLogout();

        panelCategoria = crearPanelLateral(
            document.getElementById('panelCategoria'),
            limpiarFormularioCategoria
        );

        document.getElementById('formCrearCategoria').addEventListener('submit', manejarGuardarCategoria);
        document.getElementById('btnNuevaCategoria').addEventListener('click', abrirNuevaCategoria);
        document.getElementById('listaCategorias').addEventListener('click', (e) => {
            const boton = e.target.closest('button[data-accion]');
            if (!boton) return;

            if (boton.dataset.accion === 'editar') editarCategoria(boton.dataset.id);
            if (boton.dataset.accion === 'eliminar') eliminarCategoria(boton.dataset.id);
        });

        // Cargar categorías y productos (para contar productos por categoría)
        const categorias = await productManager.cargarCategorias();
        await productManager.cargarProductos();

        llenarSelectPadre();
        mostrarCategorias();
        document.getElementById('btnNuevaCategoria').disabled = false;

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
    document.getElementById('tituloFormCategoria').textContent = enEdicion ? 'Editar categoría' : 'Nueva categoría';
    document.getElementById('btnGuardarCategoria').textContent = enEdicion ? 'Guardar cambios' : 'Crear categoría';
}

/**
 * Deja el formulario vacío y en modo creación
 */
function limpiarFormularioCategoria() {
    categoriaEnEdicion = null;
    document.getElementById('formCrearCategoria').reset();
    document.getElementById('btnGuardarCategoria').disabled = false;
    llenarSelectPadre();
    actualizarModoFormulario();
}

/**
 * Abre el panel en modo creación
 */
function abrirNuevaCategoria() {
    limpiarFormularioCategoria();
    panelCategoria.abrir();
}

/**
 * Abre el panel con los datos de una categoría
 */
function editarCategoria(categoriaId) {
    const categoria = productManager.obtenerCategoria(categoriaId);

    if (!categoria) {
        mostrarError('Categoría no encontrada');
        return;
    }

    limpiarFormularioCategoria();
    categoriaEnEdicion = String(categoria.id);
    llenarSelectPadre();

    document.getElementById('categoriaNombre').value = categoria.name || '';
    document.getElementById('categoriaPadre').value = categoria.parent_id ?? '';

    actualizarModoFormulario();
    panelCategoria.abrir();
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

        // Cerrar el panel y refrescar el listado
        panelCategoria.cerrar();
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
 * Muestra el listado de categorías como árbol
 */
function mostrarCategorias() {
    const contenedor = document.getElementById('listaCategorias');
    if (!contenedor) return;

    const categorias = [];
    const recorrer = (nodos, nivel) => nodos.forEach(nodo => {
        categorias.push({ id: nodo.id, nombre: nodo.name, nivel });
        recorrer(nodo.children, nivel + 1);
    });
    recorrer(productManager.obtenerArbolCategorias(), 0);

    document.getElementById('contadorCategorias').textContent =
        `${categorias.length} ${categorias.length === 1 ? 'categoría' : 'categorías'}`;

    if (categorias.length === 0) {
        contenedor.innerHTML = '<p class="sin-productos">No hay categorías para mostrar</p>';
        return;
    }

    contenedor.innerHTML = `
        <table class="admin-tabla">
            <thead>
                <tr>
                    <th>Categoría</th>
                    <th class="columna-numero">Productos</th>
                    <th class="columna-acciones">Acciones</th>
                </tr>
            </thead>
            <tbody>
                ${categorias.map(categoria => {
                    const cantidad = productManager
                        .obtenerTodosProductos()
                        .filter(p => p.category_id !== null && p.category_id !== undefined &&
                            String(p.category_id) === String(categoria.id)).length;

                    return `
                        <tr>
                            <td class="columna-principal">
                                <div class="categoria-nivel" style="--nivel: ${categoria.nivel}">
                                    ${categoria.nivel > 0 ? '<span class="categoria-rama" aria-hidden="true">└</span>' : ''}
                                    <span class="${categoria.nivel === 0 ? 'celda-titulo' : ''}">${escaparHtmlAdmin(categoria.nombre)}</span>
                                </div>
                            </td>
                            <td class="columna-numero" data-etiqueta="Productos">${cantidad}</td>
                            <td class="columna-acciones">${botonesDeFila(categoria.id, categoria.nombre)}</td>
                        </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;
}

/**
 * Elimina una categoría
 */
async function eliminarCategoria(categoriaId) {
    const nombre = productManager.obtenerRutaCategoria(categoriaId) || 'esta categoría';

    const confirmado = await confirmarAccion({
        titulo: 'Eliminar categoría',
        mensaje: `¿Seguro que deseas eliminar la categoría "${nombre}"?`,
        textoConfirmar: 'Eliminar',
        peligro: true
    });
    if (!confirmado) return;

    try {
        await productManager.eliminarCategoria(categoriaId);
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
