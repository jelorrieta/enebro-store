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

    contenedor.innerHTML = productos.map(producto => {
        const nombreCategoria = productManager.obtenerRutaCategoria(producto.category_id) || 'Sin categoría';
        return `
            <article class="producto">
                <img src="${producto.imgsrc || 'https://via.placeholder.com/250'}" alt="${producto.name}" class="producto-imagen">

                <h2>${producto.name}</h2>

                <span class="producto-categoria">${nombreCategoria}</span>

                <p class="producto-descripcion">${producto.description ?? ''}</p>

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
}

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
