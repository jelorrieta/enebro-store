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

                ${botonWhatsapp(producto)}
            </article>
        `;
    }).join('');

    actualizarBotonesVerMas();
}

// Productos actualmente renderizados (para el modal de descripción)
let productosMostrados = [];

// Número de WhatsApp de la tienda
const WHATSAPP_NUMERO = '56931970629';

/**
 * Construye el enlace de WhatsApp con el nombre del producto que está viendo el cliente
 */
function urlWhatsappProducto(producto) {
    const mensaje = `Hola, estoy visitando tu página Enebro Store y quisiera tener más información acerca de tu producto ${producto.name}`;
    return `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(mensaje)}`;
}

/**
 * Botón con ícono de WhatsApp para consultar por un producto
 */
function botonWhatsapp(producto) {
    return `
        <a href="${urlWhatsappProducto(producto)}" target="_blank" rel="noopener noreferrer"
           class="btn-whatsapp" title="Consultar por WhatsApp" aria-label="Consultar por ${escaparHtml(producto.name)} por WhatsApp">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                <g transform="translate(7.2 7.2) scale(0.4)" stroke-width="4.5">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                </g>
            </svg>
            <span>Consultar</span>
        </a>
    `;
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
            ${botonWhatsapp(producto)}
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
