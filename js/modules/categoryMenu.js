/**
 * Módulo del menú jerárquico de categorías
 * Permite filtrar los productos según el árbol de categorías.
 * Al seleccionar una categoría se incluyen los productos de todas sus subcategorías.
 */

// Categoría actualmente seleccionada (null = todas)
let categoriaSeleccionada = null;

// Categorías expandidas manualmente en el menú
const categoriasExpandidas = new Set();

/**
 * Escapa texto para insertarlo en HTML
 */
function escaparHtml(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

/**
 * Cuenta los productos de una categoría y todos sus descendientes
 */
function contarProductosCategoria(categoriaId) {
    const ids = productManager.obtenerIdsDescendientes(categoriaId);
    return productManager.obtenerTodosProductos()
        .filter(p => p.category_id != null && ids.has(String(p.category_id))).length;
}

/**
 * Indica si la categoría es la seleccionada o un ancestro de ella
 */
function contieneSeleccion(categoria) {
    if (categoriaSeleccionada === null) return false;
    return productManager.obtenerIdsDescendientes(categoria.id).has(String(categoriaSeleccionada));
}

/**
 * Construye el HTML de un nivel del árbol de categorías (recursivo)
 */
function construirNivelMenu(categorias) {
    if (!categorias || categorias.length === 0) return '';

    return `<ul class="menu-lista">${categorias.map(cat => {
        const tieneHijos = cat.children && cat.children.length > 0;
        const activa = categoriaSeleccionada !== null && String(cat.id) === String(categoriaSeleccionada);
        const expandida = categoriasExpandidas.has(String(cat.id)) || contieneSeleccion(cat);

        return `
            <li class="menu-item ${expandida ? 'expandido' : ''}">
                <div class="menu-item-fila ${activa ? 'activa' : ''}">
                    ${tieneHijos
                        ? `<button type="button" class="menu-expandir" data-expandir="${escaparHtml(cat.id)}" aria-label="Expandir ${escaparHtml(cat.name)}" aria-expanded="${expandida}">▸</button>`
                        : '<span class="menu-expandir-vacio"></span>'}
                    <button type="button" class="menu-categoria" data-categoria="${escaparHtml(cat.id)}">
                        <span>${escaparHtml(cat.name)}</span>
                        <span class="menu-cantidad">${contarProductosCategoria(cat.id)}</span>
                    </button>
                </div>
                ${tieneHijos ? `<div class="menu-hijos">${construirNivelMenu(cat.children)}</div>` : ''}
            </li>
        `;
    }).join('')}</ul>`;
}

/**
 * Renderiza el menú jerárquico de categorías
 */
function renderizarMenuCategorias() {
    const contenedor = document.getElementById('menu-categorias');
    if (!contenedor) {
        console.warn('[Categorías][Menú] No se encontró el elemento #menu-categorias en el DOM.');
        return;
    }

    const arbol = productManager.obtenerArbolCategorias();
    const total = productManager.obtenerTodosProductos().length;
    console.log(`[Categorías][Menú] Renderizando menú. Categorías raíz: ${arbol.length} | Total productos: ${total} | Seleccionada: ${categoriaSeleccionada}`, arbol);

    contenedor.innerHTML = `
        <ul class="menu-lista">
            <li class="menu-item">
                <div class="menu-item-fila ${categoriaSeleccionada === null ? 'activa' : ''}">
                    <span class="menu-expandir-vacio"></span>
                    <button type="button" class="menu-categoria" data-categoria="">
                        <span>Todas</span>
                        <span class="menu-cantidad">${total}</span>
                    </button>
                </div>
            </li>
        </ul>
        ${construirNivelMenu(arbol)}
    `;
}

/**
 * Selecciona una categoría y actualiza menú y productos
 */
function seleccionarCategoria(categoriaId, mantenerMenuAbierto = false) {
    categoriaSeleccionada = (categoriaId === '' || categoriaId == null) ? null : categoriaId;

    if (categoriaSeleccionada !== null) {
        categoriasExpandidas.add(String(categoriaSeleccionada));
    }

    productManager.filtrarPorCategoriaJerarquica(categoriaSeleccionada);
    renderizarMenuCategorias();
    mostrarProductos();

    // Cerrar menú desplegable en móvil (salvo que se haya expandido una categoría con subcategorías)
    if (mantenerMenuAbierto) return;
    document.getElementById('menu-categorias-contenido')?.classList.remove('abierto');
    document.getElementById('menu-toggle')?.setAttribute('aria-expanded', 'false');
}

/**
 * Configura los eventos del menú de categorías
 */
function configurarMenuCategorias() {
    const menu = document.getElementById('menu-categorias');
    const toggle = document.getElementById('menu-toggle');

    menu?.addEventListener('click', (e) => {
        const btnExpandir = e.target.closest('[data-expandir]');
        if (btnExpandir) {
            const id = btnExpandir.dataset.expandir;
            if (categoriasExpandidas.has(id)) {
                categoriasExpandidas.delete(id);
            } else {
                categoriasExpandidas.add(id);
            }
            renderizarMenuCategorias();
            return;
        }

        const btnCategoria = e.target.closest('[data-categoria]');
        if (btnCategoria) {
            // En móvil, al tocar una categoría con subcategorías se expande
            // (y el menú permanece abierto) para no depender de la flecha pequeña.
            const esMovil = window.matchMedia('(max-width: 768px)').matches;
            const tieneHijos = !!btnCategoria.closest('.menu-item')?.querySelector(':scope > .menu-hijos');
            seleccionarCategoria(btnCategoria.dataset.categoria, esMovil && tieneHijos);
        }
    });

    toggle?.addEventListener('click', () => {
        const contenido = document.getElementById('menu-categorias-contenido');
        const abierto = contenido.classList.toggle('abierto');
        toggle.setAttribute('aria-expanded', String(abierto));
    });
}
