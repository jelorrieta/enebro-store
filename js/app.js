/**
 * Script principal de la Tienda
 */

/**
 * Inicializa la tienda
 */
async function inicializarTienda() {
    try {
        // Cargar productos
        const productos = await productManager.cargarProductos();

        // Cargar categorías
        console.log('[Categorías][App] Cargando categorías (productos ya cargados:', productos.length, ')');
        const categorias = await productManager.cargarCategorias();
        console.log('[Categorías][App] Categorías cargadas:', categorias.length);

        // Menú jerárquico de categorías
        console.log('[Categorías][App] Configurando y renderizando menú de categorías...');
        configurarMenuCategorias();
        renderizarMenuCategorias();

        // Mostrar productos
        mostrarProductos();

        // Mostrar advertencia si no hay productos
        if (productos.length === 0) {
            mostrarAdvertencia('No hay productos disponibles en este momento.');
        }

        console.log('Tienda inicializada correctamente');

    } catch (error) {
        console.error('Error al inicializar tienda:', error);
        mostrarAdvertencia('Error al cargar los productos. Verifica tu conexión a internet.');
    }
}

/**
 * Muestra los productos en la tienda
 */
function mostrarProductos() {
    const contenedor = document.getElementById('productos');
    const productos = productManager.obtenerProductosFiltrados();

    // Título y contador según la categoría seleccionada
    const titulo = document.getElementById('titulo-productos');
    const contador = document.getElementById('contador-productos');
    if (titulo) {
        titulo.textContent = categoriaSeleccionada !== null
            ? (productManager.obtenerRutaCategoria(categoriaSeleccionada) || 'Productos')
            : 'Productos';
    }
    if (contador) {
        contador.textContent = `${productos.length} ${productos.length === 1 ? 'producto' : 'productos'}`;
    }

    if (productos.length === 0) {
        contenedor.innerHTML = '<p class="sin-productos">No hay productos disponibles</p>';
        return;
    }

    productosMostrados = productos;

    contenedor.innerHTML = productos.map((producto, indice) => {
        const nombreCategoria = productManager.obtenerRutaCategoria(producto.category_id) || 'Sin categoría';
        return `
            <article class="producto">
                <img src="${producto.imgsrc || 'https://via.placeholder.com/250'}" alt="${producto.name}" class="producto-imagen">

                <h2>${producto.name}</h2>

                <span class="producto-categoria">${nombreCategoria}</span>

                <div class="producto-descripcion-wrap">
                    <p class="producto-descripcion">${escaparHtml(producto.description ?? '')}</p>
                    <button type="button" class="btn-ver-mas" data-indice="${indice}" hidden>Ver más</button>
                </div>

                <div class="producto-info">
                    <span class="producto-precio">$${Math.round(Number(producto.price)).toLocaleString('es-CL')}</span>
                    ${producto.sku ? `<span class="producto-sku">SKU: ${producto.sku}</span>` : ''}
                </div>

                ${producto.aroma && producto.aroma.length > 0 ? `
                    <div class="producto-aromas">
                        <strong>Aromas:</strong> ${producto.aroma.join(', ')}
                    </div>
                ` : ''}

                ${producto.color && producto.color.length > 0 ? `
                    <div class="producto-colores">
                        <strong>Colores:</strong> ${producto.color.join(', ')}
                    </div>
                ` : ''}
            </article>
        `;
    }).join('');

    actualizarBotonesVerMas();
}

// Productos actualmente renderizados (para el modal de descripción)
let productosMostrados = [];

/**
 * Escapa caracteres HTML para evitar inyección en la descripción
 */
function escaparHtml(texto) {
    return String(texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Muestra el botón "Ver más" solo en los productos cuya descripción excede dos líneas
 */
function actualizarBotonesVerMas() {
    document.querySelectorAll('.producto-descripcion-wrap').forEach(wrap => {
        const descripcion = wrap.querySelector('.producto-descripcion');
        const boton = wrap.querySelector('.btn-ver-mas');
        if (!descripcion || !boton) return;
        boton.hidden = !(descripcion.scrollHeight > descripcion.clientHeight + 1);
    });
}

/**
 * Abre un modal con la descripción completa del producto
 */
function abrirDescripcionCompleta(producto) {
    cerrarDescripcionCompleta();

    const overlay = document.createElement('div');
    overlay.className = 'descripcion-modal-overlay';
    overlay.innerHTML = `
        <div class="descripcion-modal" role="dialog" aria-modal="true">
            <button type="button" class="descripcion-modal-cerrar" aria-label="Cerrar">&times;</button>
            <h3>${escaparHtml(producto.name)}</h3>
            <p class="descripcion-modal-texto">${escaparHtml(producto.description ?? '')}</p>
        </div>
    `;

    overlay.addEventListener('click', (e) => {
        if (e.target === overlay || e.target.classList.contains('descripcion-modal-cerrar')) {
            cerrarDescripcionCompleta();
        }
    });

    document.body.appendChild(overlay);
}

function cerrarDescripcionCompleta() {
    const overlay = document.querySelector('.descripcion-modal-overlay');
    if (overlay) overlay.remove();
}

document.addEventListener('click', (e) => {
    const boton = e.target.closest('.btn-ver-mas');
    if (!boton) return;
    const producto = productosMostrados[Number(boton.dataset.indice)];
    if (producto) abrirDescripcionCompleta(producto);
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') cerrarDescripcionCompleta();
});

window.addEventListener('resize', actualizarBotonesVerMas);
window.addEventListener('load', actualizarBotonesVerMas);

/**
 * Muestra un mensaje de error
 */
function mostrarError(mensaje) {
    const alerta = document.createElement('div');
    alerta.className = 'alerta alerta-error';
    alerta.textContent = mensaje;
    document.body.insertBefore(alerta, document.body.firstChild);

    setTimeout(() => {
        alerta.remove();
    }, 5000);
}

/**
 * Muestra un mensaje de advertencia
 */
function mostrarAdvertencia(mensaje) {
    const alerta = document.createElement('div');
    alerta.className = 'alerta alerta-warning';
    alerta.textContent = mensaje;
    document.body.insertBefore(alerta, document.body.firstChild);

    setTimeout(() => {
        alerta.remove();
    }, 7000);
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', inicializarTienda);
