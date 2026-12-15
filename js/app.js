/**
 * Script principal de la Tienda
 */

// Número de WhatsApp de la tienda
const WHATSAPP_NUMERO = '56931970629';

// Indica si los productos ya se cargaron (antes se muestra el esqueleto)
let tiendaCargada = false;

const ICONO_IMAGEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/></svg>';

const ICONO_WHATSAPP = `
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
    </svg>
`;

/**
 * Inicializa la tienda
 */
async function inicializarTienda() {
    configurarEventosTienda();

    try {
        await Promise.all([
            productManager.cargarProductos(),
            productManager.cargarCategorias()
        ]);

        // Menú jerárquico de categorías
        configurarMenuCategorias();
        renderizarMenuCategorias();
    } catch (error) {
        console.error('Error al inicializar tienda:', error);
    }

    tiendaCargada = true;
    mostrarProductos();
}

/**
 * Configura búsqueda, orden y detalle de producto
 */
function configurarEventosTienda() {
    document.getElementById('buscar-tienda').addEventListener('input', mostrarProductos);
    document.getElementById('orden-productos').addEventListener('change', mostrarProductos);

    document.getElementById('productos').addEventListener('click', (e) => {
        const abrir = e.target.closest('[data-producto]');
        if (abrir) {
            abrirDetalle(abrir.dataset.producto);
        } else if (e.target.closest('[data-limpiar]')) {
            document.getElementById('buscar-tienda').value = '';
            seleccionarCategoria(null);
        } else if (e.target.closest('[data-reintentar]')) {
            window.location.reload();
        }
    });

    // Cerrar el detalle con el botón o haciendo clic fuera (Escape lo hace el propio <dialog>)
    const detalle = document.getElementById('detalle-producto');
    detalle.addEventListener('click', (e) => {
        if (e.target === detalle || e.target.closest('.detalle-cerrar')) detalle.close();
    });

    // Si una imagen no carga, mostrar el icono
    document.addEventListener('error', (e) => {
        const marco = e.target.closest?.('.foto');
        if (marco) marco.innerHTML = ICONO_IMAGEN;
    }, true);
}

/**
 * Normaliza un texto para buscar sin distinguir mayúsculas ni acentos
 */
function normalizarTexto(texto) {
    return String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * Productos de la categoría seleccionada que además cumplen la búsqueda, ya ordenados
 */
function obtenerProductosVisibles() {
    const termino = normalizarTexto(document.getElementById('buscar-tienda').value.trim());
    const orden = document.getElementById('orden-productos').value;

    const productos = productManager.obtenerProductosFiltrados().filter(producto =>
        !termino || [producto.name, producto.description, producto.sku, ...(producto.aroma || [])]
            .some(campo => normalizarTexto(campo).includes(termino)));

    const comparadores = {
        'precio-asc': (a, b) => Number(a.price) - Number(b.price),
        'precio-desc': (a, b) => Number(b.price) - Number(a.price),
        'nombre': (a, b) => String(a.name).localeCompare(String(b.name), 'es')
    };

    return comparadores[orden] ? productos.sort(comparadores[orden]) : productos;
}

/**
 * Formatea un precio en pesos chilenos
 */
function formatearPrecio(precio) {
    return `$${Math.round(Number(precio) || 0).toLocaleString('es-CL')}`;
}

/**
 * HTML de la foto de un producto, pidiendo a ImageKit el tamaño necesario
 */
function fotoProducto(producto, ancho) {
    let url = producto.imgsrc;
    if (!url) return `<div class="foto">${ICONO_IMAGEN}</div>`;

    if (url.startsWith('https://ik.imagekit.io/') && !url.includes('?')) {
        url += `?tr=w-${ancho}`;
    }

    return `<div class="foto"><img src="${escaparHtml(url)}" alt="${escaparHtml(producto.name)}" loading="lazy"></div>`;
}

/**
 * Muestra los productos en la tienda
 */
function mostrarProductos() {
    if (!tiendaCargada) return;

    const contenedor = document.getElementById('productos');
    const productos = obtenerProductosVisibles();
    contenedor.removeAttribute('aria-busy');

    // Título y contador según la categoría seleccionada
    document.getElementById('titulo-productos').textContent = categoriaSeleccionada !== null
        ? (productManager.obtenerRutaCategoria(categoriaSeleccionada) || 'Productos')
        : 'Productos';
    document.getElementById('contador-productos').textContent =
        `${productos.length} ${productos.length === 1 ? 'producto' : 'productos'}`;

    if (productos.length === 0) {
        contenedor.innerHTML = productManager.obtenerTodosProductos().length === 0
            ? `<div class="sin-productos">No pudimos mostrar productos en este momento.<br>
                   <button type="button" class="btn-contorno" data-reintentar>Reintentar</button></div>`
            : `<div class="sin-productos">No encontramos productos con esa búsqueda.<br>
                   <button type="button" class="btn-contorno" data-limpiar>Ver todos</button></div>`;
        return;
    }

    contenedor.innerHTML = productos.map(producto => {
        const categoria = productManager.obtenerCategoria(producto.category_id);
        return `
            <article class="producto">
                ${fotoProducto(producto, 600)}
                <div class="producto-cuerpo">
                    ${categoria ? `<span class="producto-categoria">${escaparHtml(categoria.name)}</span>` : ''}
                    <h2><button type="button" class="producto-abrir" data-producto="${escaparHtml(producto.id)}">${escaparHtml(producto.name)}</button></h2>
                    <p class="producto-descripcion">${escaparHtml(producto.description ?? '')}</p>
                    <span class="producto-precio">${formatearPrecio(producto.price)}</span>
                    ${botonWhatsapp(producto)}
                </div>
            </article>
        `;
    }).join('');
}

/**
 * Construye el enlace de WhatsApp con el nombre del producto que está viendo el cliente
 */
function urlWhatsappProducto(producto) {
    const mensaje = `Hola, estoy visitando tu página Enebro Store y quisiera tener más información acerca del producto ${producto.name}`;
    return `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(mensaje)}`;
}

/**
 * Botón con ícono de WhatsApp para consultar por un producto
 */
function botonWhatsapp(producto) {
    return `
        <a href="${urlWhatsappProducto(producto)}" target="_blank" rel="noopener noreferrer"
           class="btn-whatsapp" aria-label="Consultar por ${escaparHtml(producto.name)} por WhatsApp">
            ${ICONO_WHATSAPP}
            <span>Consultar</span>
        </a>
    `;
}

/**
 * Lista de opciones (aromas o colores) como etiquetas
 */
function listaOpciones(titulo, valores) {
    const opciones = (valores || []).filter(Boolean);
    if (opciones.length === 0) return '';

    return `
        <div class="opciones">
            <h3>${titulo}</h3>
            <ul>${opciones.map(valor => `<li>${escaparHtml(valor)}</li>`).join('')}</ul>
        </div>
    `;
}

/**
 * Abre el detalle completo de un producto
 */
function abrirDetalle(productoId) {
    const producto = productManager.obtenerTodosProductos().find(p => String(p.id) === productoId);
    if (!producto) return;

    const ruta = productManager.obtenerRutaCategoria(producto.category_id);
    const detalle = document.getElementById('detalle-producto');

    document.getElementById('detalle-contenido').innerHTML = `
        ${fotoProducto(producto, 1000)}
        <div class="detalle-info">
            ${ruta ? `<span class="producto-categoria">${escaparHtml(ruta)}</span>` : ''}
            <h2 id="detalle-nombre">${escaparHtml(producto.name)}</h2>
            <span class="producto-precio">${formatearPrecio(producto.price)}</span>
            <p class="detalle-descripcion">${escaparHtml(producto.description ?? '')}</p>
            ${listaOpciones('Aromas', producto.aroma)}
            ${listaOpciones('Colores', producto.color)}
            ${producto.sku ? `<span class="detalle-sku">SKU: ${escaparHtml(producto.sku)}</span>` : ''}
            ${botonWhatsapp(producto)}
        </div>
    `;

    detalle.showModal();
    document.getElementById('detalle-contenido').scrollTop = 0;
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', inicializarTienda);
