/**
 * Script de la página de administración de productos
 * (las utilidades comunes están en admin-common.js)
 */

// Variables globales
let productoEnEdicion = null;   // ID del producto en edición (null = creación)
let imagenOriginal = '';        // URL que tenía el producto al abrir el panel
let sesionFormulario = 0;       // Invalida subidas de un formulario ya cerrado
let panelProducto = null;

/**
 * Inicializa la aplicación del administrador de productos
 */
async function inicializarAdmin() {
    try {
        // Verificar autenticación
        if (!verificarAutenticacionAdmin()) return;

        // Mostrar información del usuario conectado
        mostrarUsuarioConectado();

        // Cargar categorías y productos
        console.log('[Categorías][Admin] Cargando categorías...');
        const categorias = await productManager.cargarCategorias();
        console.log('[Categorías][Admin] Categorías cargadas:', categorias.length);
        const productos = await productManager.cargarProductos();

        // Configurar event listeners
        configurarEventListeners();

        // Llenar select de categorías
        llenarSelectCategorias();

        // Mostrar productos
        mostrarProductos();
        document.getElementById('btnNuevoProducto').disabled = false;

        // Mostrar advertencia si no hay conexión a API
        if (categorias.length === 0 || productos.length === 0) {
            mostrarAdvertencia('Nota: Trabajando sin conexión a la API. Algunos datos pueden no estar disponibles.');
        }

        console.log('Administrador inicializado correctamente');
    } catch (error) {
        console.error('Error al inicializar administrador:', error);
        mostrarAdvertencia('Advertencia: Algunos datos pueden no estar disponibles. Verifica tu conexión a internet.');
    }
}

/**
 * Configura los event listeners
 */
function configurarEventListeners() {
    panelProducto = crearPanelLateral(document.getElementById('panelProducto'), limpiarFormulario);

    document.getElementById('btnNuevoProducto').addEventListener('click', abrirNuevoProducto);
    document.getElementById('formCrearProducto').addEventListener('submit', manejarGuardarProducto);

    // Búsqueda y filtro de categoría
    document.getElementById('buscar').addEventListener('input', mostrarProductos);
    document.getElementById('filtroCategoria').addEventListener('change', mostrarProductos);

    // Acciones de las filas y de la lista vacía
    document.getElementById('listaProductos').addEventListener('click', (e) => {
        const boton = e.target.closest('button[data-accion]');
        if (!boton) return;

        if (boton.dataset.accion === 'editar') editarProducto(boton.dataset.id);
        if (boton.dataset.accion === 'eliminar') eliminarProducto(boton.dataset.id);
        if (boton.dataset.accion === 'nuevo') abrirNuevoProducto();
    });

    // Upload de imagen
    document.getElementById('btnSubirImagen').addEventListener('click', manejarSubirImagen);
    document.getElementById('imagenArchivo').addEventListener('change', mostrarPreviewLocal);
    configurarArrastreImagen();

    // Validación en tiempo real de URL de imagen
    const inputUrlImagen = document.getElementById('imagen');
    inputUrlImagen.addEventListener('change', validarUrlImagenEnTiempoReal);
    inputUrlImagen.addEventListener('blur', validarUrlImagenEnTiempoReal);

    mostrarPreviewImagen('');

    // Botón de logout
    configurarLogout();
}

/**
 * Permite soltar un archivo sobre la zona de imagen
 */
function configurarArrastreImagen() {
    const zona = document.getElementById('zonaImagen');
    const input = document.getElementById('imagenArchivo');

    ['dragenter', 'dragover'].forEach(tipo => zona.addEventListener(tipo, (e) => {
        e.preventDefault();
        zona.classList.add('arrastrando');
    }));
    ['dragleave', 'drop'].forEach(tipo => zona.addEventListener(tipo, (e) => {
        e.preventDefault();
        zona.classList.remove('arrastrando');
    }));
    zona.addEventListener('drop', (e) => {
        if (!e.dataTransfer.files.length) return;
        input.files = e.dataTransfer.files;
        panelProducto.marcarCambios();
        input.dispatchEvent(new Event('change'));
    });
}

/**
 * Deja el formulario vacío y en modo creación
 */
function limpiarFormulario() {
    sesionFormulario++;
    productoEnEdicion = null;
    imagenOriginal = '';

    document.getElementById('formCrearProducto').reset();
    document.getElementById('imagenValidacion').textContent = '';
    document.getElementById('imagenValidacion').className = 'validacion-imagen';
    document.getElementById('estadoUpload').textContent = '';
    document.getElementById('estadoUpload').className = 'estado-upload';
    document.getElementById('btnSubirImagen').disabled = false;
    document.getElementById('btnGuardarProducto').disabled = false;
    mostrarPreviewImagen('');

    document.getElementById('tituloFormProducto').textContent = 'Nuevo producto';
    document.getElementById('btnGuardarProducto').textContent = 'Crear producto';
}

/**
 * Abre el panel en modo creación
 */
function abrirNuevoProducto() {
    limpiarFormulario();
    panelProducto.abrir();
}

/**
 * Valida la URL de imagen en tiempo real
 */
function validarUrlImagenEnTiempoReal(e) {
    const url = e.target.value;
    const validacionElement = document.getElementById('imagenValidacion');

    if (!url) {
        validacionElement.textContent = '';
        validacionElement.className = 'validacion-imagen';
        mostrarPreviewImagen('');
        return;
    }

    const validacion = imageKitUploader.validarUrlImagen(url);

    if (!validacion.valida) {
        validacionElement.textContent = `❌ ${validacion.mensaje}`;
        validacionElement.className = 'validacion-imagen error';
    } else {
        validacionElement.textContent = '✓ URL válida';
        validacionElement.className = 'validacion-imagen exito';
        mostrarPreviewImagen(url);
    }
}

/**
 * Llena los selects de categorías (formulario de producto y filtro)
 */
function llenarSelectCategorias() {
    const categorias = productManager.obtenerCategoriasParaSelect();
    console.log(`[Categorías][Admin] Llenando selects. Planas: ${productManager.obtenerCategorias().length} | Árbol: ${productManager.obtenerCategoriasTree().length} | Opciones: ${categorias.length}`, categorias);
    if (categorias.length === 0) console.warn('[Categorías][Admin] No hay categorías para mostrar en los selects.');

    llenarSelectConCategorias('categoria');
    llenarSelectConCategorias('filtroCategoria');
}

/**
 * Maneja el envío del formulario (crear o actualizar según el modo)
 */
async function manejarGuardarProducto(e) {
    e.preventDefault();

    const datos = {
        nombre: document.getElementById('nombre').value.trim(),
        descripcion: document.getElementById('descripcion').value,
        precio: document.getElementById('precio').value,
        sku: document.getElementById('sku').value,
        categoria: document.getElementById('categoria').value,
        imagen: document.getElementById('imagen').value,
        aromas: document.getElementById('aromas').value,
        colores: document.getElementById('colores').value
    };

    // Validar datos requeridos
    if (!datos.nombre || !datos.precio) {
        mostrarError('El nombre y precio son requeridos');
        return;
    }

    // Validar la URL de imagen solo si cambió
    if (datos.imagen && datos.imagen !== imagenOriginal) {
        const validacion = imageKitUploader.validarUrlImagen(datos.imagen);
        if (!validacion.valida) {
            mostrarError(`URL de imagen inválida: ${validacion.mensaje}`);
            return;
        }
    }

    const idEnEdicion = productoEnEdicion;
    const btnGuardar = document.getElementById('btnGuardarProducto');
    const textoBoton = btnGuardar.textContent;
    btnGuardar.disabled = true;
    btnGuardar.textContent = 'Guardando...';

    try {
        if (idEnEdicion) {
            await productManager.actualizarProducto(idEnEdicion, datos);
        } else {
            await productManager.crearProducto(datos);
        }

        panelProducto.cerrar();
        await refrescarProductos();
        mostrarExito(idEnEdicion ? 'Producto actualizado correctamente' : 'Producto creado correctamente');
    } catch (error) {
        console.error('Error al guardar producto:', error);
        btnGuardar.disabled = false;
        btnGuardar.textContent = textoBoton;
        mostrarError(`Error al ${idEnEdicion ? 'actualizar' : 'crear'} el producto`);
    }
}

/**
 * Devuelve los productos que cumplen a la vez la búsqueda y la categoría
 * (una categoría incluye sus subcategorías)
 */
function obtenerProductosVisibles() {
    const termino = document.getElementById('buscar').value;
    const categoriaId = document.getElementById('filtroCategoria').value;

    const porBusqueda = productManager.filtrarPorBusqueda(termino);
    const porCategoria = new Set(productManager.filtrarPorCategoriaJerarquica(categoriaId));

    return porBusqueda.filter(producto => porCategoria.has(producto));
}

/**
 * Muestra la lista de productos
 */
function mostrarProductos() {
    const contenedor = document.getElementById('listaProductos');
    const productos = obtenerProductosVisibles();
    const total = productManager.obtenerTodosProductos().length;

    document.getElementById('contadorProductos').textContent = productos.length === total
        ? `${total} ${total === 1 ? 'producto' : 'productos'}`
        : `${productos.length} de ${total} productos`;

    if (productos.length === 0) {
        contenedor.innerHTML = total === 0
            ? `<div class="sin-productos">Todavía no hay productos.<br>
                   <button type="button" class="btn btn-primary" data-accion="nuevo">Crear el primero</button></div>`
            : '<p class="sin-productos">Ningún producto coincide con la búsqueda.</p>';
        return;
    }

    contenedor.innerHTML = `
        <table class="admin-tabla">
            <thead>
                <tr>
                    <th>Producto</th>
                    <th>Categoría</th>
                    <th class="columna-numero">Precio</th>
                    <th>SKU</th>
                    <th class="columna-acciones">Acciones</th>
                </tr>
            </thead>
            <tbody>
                ${productos.map(producto => {
                    const nombre = producto.name || 'Sin nombre';
                    const precio = parseFloat(producto.price) || 0;
                    const tieneCategoria = Boolean(productManager.obtenerCategoria(producto.category_id));
                    const imagen = producto.imgsrc
                        ? `<img src="${escaparHtmlAdmin(imageKitUploader.generarUrlPreview(producto.imgsrc, 96, 96))}" alt="" loading="lazy">`
                        : ICONOS_ADMIN.imagen;

                    return `
                        <tr>
                            <td class="columna-principal">
                                <div class="celda-producto">
                                    <span class="miniatura">${imagen}</span>
                                    <div class="celda-texto">
                                        <span class="celda-titulo">${escaparHtmlAdmin(nombre)}</span>
                                        <span class="celda-detalle">${escaparHtmlAdmin(producto.description || '')}</span>
                                    </div>
                                </div>
                            </td>
                            <td><span class="etiqueta${tieneCategoria ? '' : ' vacia'}">${escaparHtmlAdmin(productManager.obtenerNombreCategoria(producto.category_id))}</span></td>
                            <td class="columna-numero celda-precio">$${precio.toFixed(2)}</td>
                            <td class="columna-sku celda-sku">${escaparHtmlAdmin(producto.sku || '-')}</td>
                            <td class="columna-acciones">${botonesDeFila(producto.id, nombre)}</td>
                        </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;

    // Si una imagen no carga, mostrar el icono
    contenedor.querySelectorAll('.miniatura img').forEach(img => {
        img.addEventListener('error', () => { img.parentElement.innerHTML = ICONOS_ADMIN.imagen; });
    });
}

/**
 * Abre el panel con los datos de un producto
 */
function editarProducto(productId) {
    const producto = productManager.obtenerProducto(productId);

    if (!producto) {
        mostrarError('Producto no encontrado');
        return;
    }

    limpiarFormulario();
    productoEnEdicion = productId;
    imagenOriginal = producto.imgsrc || '';

    document.getElementById('nombre').value = producto.name || '';
    document.getElementById('descripcion').value = producto.description || '';
    document.getElementById('precio').value = producto.price;
    document.getElementById('sku').value = producto.sku || '';
    document.getElementById('categoria').value = producto.category_id || '';
    document.getElementById('imagen').value = imagenOriginal;
    document.getElementById('aromas').value = producto.aroma ? producto.aroma.join(', ') : '';
    document.getElementById('colores').value = producto.color ? producto.color.join(', ') : '';
    mostrarPreviewImagen(imagenOriginal);

    document.getElementById('tituloFormProducto').textContent = 'Editar producto';
    document.getElementById('btnGuardarProducto').textContent = 'Guardar cambios';
    panelProducto.abrir();
}

/**
 * Elimina un producto
 */
async function eliminarProducto(productId) {
    const producto = productManager.obtenerProducto(productId);
    const confirmado = await confirmarAccion({
        titulo: 'Eliminar producto',
        mensaje: `¿Seguro que deseas eliminar "${producto?.name || 'este producto'}"? Esta acción no se puede deshacer.`,
        textoConfirmar: 'Eliminar',
        peligro: true
    });
    if (!confirmado) return;

    try {
        await productManager.eliminarProducto(productId);
        mostrarProductos();
        mostrarExito('Producto eliminado correctamente');
    } catch (error) {
        console.error('Error al eliminar producto:', error);
        mostrarError('Error al eliminar el producto');
    }
}

/**
 * Refresca el listado desde la API, conservando la búsqueda y el filtro
 */
async function refrescarProductos() {
    try {
        await productManager.cargarProductos();
        mostrarProductos();
    } catch (error) {
        console.error('Error al refrescar productos:', error);
        mostrarError('Error al refrescar el listado de productos');
    }
}

/**
 * Maneja el upload de imagen a ImageKit
 */
async function manejarSubirImagen() {
    const inputImagen = document.getElementById('imagenArchivo');
    const estadoUpload = document.getElementById('estadoUpload');
    const btnSubir = document.getElementById('btnSubirImagen');

    if (!inputImagen.files || inputImagen.files.length === 0) {
        mostrarError('Por favor selecciona una imagen');
        return;
    }

    const archivo = inputImagen.files[0];
    const sesion = sesionFormulario;

    try {
        // Mostrar estado de carga
        estadoUpload.textContent = 'Subiendo...';
        estadoUpload.className = 'estado-upload cargando';
        btnSubir.disabled = true;

        // Subir imagen a ImageKit
        const resultado = await imageKitUploader.subirImagen(archivo);

        // El panel se cerró mientras se subía: descartar el resultado
        if (sesion !== sesionFormulario) return;

        // Llenar el campo de URL de imagen con la URL de ImageKit
        document.getElementById('imagen').value = resultado.url;
        document.getElementById('imagenValidacion').textContent = '';
        panelProducto.marcarCambios();

        estadoUpload.textContent = '✓ Imagen subida';
        estadoUpload.className = 'estado-upload exito';
        inputImagen.value = '';
        btnSubir.disabled = false;

        mostrarPreviewImagen(resultado.url);
    } catch (error) {
        console.error('Error al subir imagen:', error);
        if (sesion !== sesionFormulario) return;

        estadoUpload.textContent = '✗ Error al subir imagen';
        estadoUpload.className = 'estado-upload error';
        btnSubir.disabled = false;
        mostrarError(`Error: ${error.message}`);
    }
}

/**
 * Muestra un preview local de la imagen seleccionada
 */
function mostrarPreviewLocal(e) {
    const archivo = e.target.files[0];
    
    if (!archivo) {
        return;
    }

    // Validar que sea una imagen
    if (!archivo.type.startsWith('image/')) {
        mostrarError('El archivo debe ser una imagen');
        e.target.value = '';
        return;
    }

    // Crear URL local para preview
    const reader = new FileReader();
    reader.onload = (event) => {
        mostrarPreviewImagen(event.target.result);
    };
    reader.readAsDataURL(archivo);
}

/**
 * Muestra el preview de la imagen (o un icono si no hay)
 */
function mostrarPreviewImagen(urlImagen) {
    const previewContainer = document.getElementById('previewImagen');
    const marco = document.createElement('span');
    marco.className = 'miniatura';
    marco.innerHTML = ICONOS_ADMIN.imagen;

    if (urlImagen) {
        const img = document.createElement('img');
        img.alt = 'Vista previa de la imagen';
        img.addEventListener('error', () => { marco.innerHTML = ICONOS_ADMIN.imagen; });
        img.src = urlImagen;
        marco.replaceChildren(img);
    }

    previewContainer.replaceChildren(marco);
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', inicializarAdmin);
