/**
 * Módulo de Gestión de Productos
 * Maneja la lógica de negocio para productos
 */

class ProductManager {
    constructor() {
        this.productos = [];
        this.categorias = [];
        this.categoriasTree = [];
        this.productosFiltrados = [];
    }

    /**
     * Carga todos los productos desde la API
     */
    async cargarProductos() {
        try {
            this.productos = await get_products();
            this.productosFiltrados = [...this.productos];
            return this.productos;
        } catch (error) {
            console.error('Error al cargar productos:', error);
            // Retornar array vacío en lugar de lanzar error
            this.productos = [];
            this.productosFiltrados = [];
            return [];
        }
    }

    /**
     * Carga todas las categorías desde la API
     */
    async cargarCategorias() {
        console.log('[Categorías][Manager] Iniciando carga de categorías...');
        try {
            const response = await get_categories();

            // Mantener compatibilidad con la estructura anterior
            const respuesta = Array.isArray(response) ? { categorias: response } : (response || {});
            console.log('[Categorías][Manager] Respuesta de categorías:', respuesta);

            this.categorias = respuesta.categorias || [];
            console.log(`[Categorías][Manager] Categorías planas: ${this.categorias.length}`);

            // Nueva estructura jerárquica
            const arbolCrudo = normalizarListaCategorias(respuesta.categoriasTree);
            console.log(`[Categorías][Manager] Categorías en categoriasTree (normalizadas): ${arbolCrudo.length}`);

            if (arbolCrudo.length > 0) {
                this.categoriasTree = arbolCrudo;
            } else {
                console.warn('[Categorías][Manager] categoriasTree vacío o ausente, se construye desde la lista plana.');
                this.categoriasTree = normalizarListaCategorias(this.categorias);
            }

            const raices = this.categoriasTree.filter(c => c.parent_id === null).length;
            console.log(`[Categorías][Manager] Carga completada. Total: ${this.categoriasTree.length} | Raíces: ${raices}`, this.categoriasTree);

            if (this.categoriasTree.length === 0) {
                console.warn('[Categorías][Manager] No se obtuvo ninguna categoría.');
            }

            return this.categoriasTree;

        } catch (error) {
            console.error('[Categorías][Manager] Error al cargar categorías:', error);

            this.categorias = [];
            this.categoriasTree = [];

            return [];
        }
    }

    /**
     * Crea una nueva categoría y recarga las categorías
     * @param {string} nombre - Nombre de la categoría
     * @param {string|null} parentId - ID de la categoría padre (opcional)
     */
    async crearCategoria(nombre, parentId = null) {
        try {
            const resultado = await create_category(nombre, parentId);
            await this.cargarCategorias();
            return resultado;
        } catch (error) {
            console.error('Error al crear categoría:', error);
            throw error;
        }
    }

    /**
     * Actualiza una categoría y recarga las categorías
     * @param {string} categoriaId - ID de la categoría
     * @param {string} nombre - Nuevo nombre
     * @param {string|null} parentId - ID de la categoría padre (opcional)
     */
    async actualizarCategoria(categoriaId, nombre, parentId = null) {
        try {
            const resultado = await update_category(categoriaId, nombre, parentId);
            await this.cargarCategorias();
            return resultado;
        } catch (error) {
            console.error('Error al actualizar categoría:', error);
            throw error;
        }
    }

    /**
     * Elimina una categoría y recarga las categorías
     * @param {string} categoriaId - ID de la categoría
     */
    async eliminarCategoria(categoriaId) {
        try {
            const resultado = await delete_category(categoriaId);
            await this.cargarCategorias();
            return resultado;
        } catch (error) {
            console.error('Error al eliminar categoría:', error);
            throw error;
        }
    }

    /**
     * Crea un nuevo producto
     * @param {Object} datos - Datos del producto
     */
    async crearProducto(datos) {
        try {
            // Preparar datos para la API
            const productData = {
                p_name: datos.nombre,
                p_description: datos.descripcion || null,
                p_imgsrc: datos.imagen || null,
                p_category_id: datos.categoria || null,
                p_sku: datos.sku || null,
                p_price: datos.precio ? parseFloat(datos.precio) : null,
                p_aroma: datos.aromas ? datos.aromas.split(',').map(a => a.trim()) : null,
                p_color: datos.colores ? datos.colores.split(',').map(c => c.trim()) : null
            };

            const nuevoProducto = await create_product(productData);
            this.productos.push(nuevoProducto);
            this.productosFiltrados = [...this.productos];
            return nuevoProducto;
        } catch (error) {
            console.error('Error al crear producto:', error);
            throw error;
        }
    }

    /**
     * Actualiza un producto existente
     * @param {string} productId - ID del producto
     * @param {Object} datos - Datos a actualizar
     */
    async actualizarProducto(productId, datos) {
        try {
            const productData = {
                p_id: productId,
                p_name: datos.nombre,
                p_description: datos.descripcion || null,
                p_imgsrc: datos.imagen || null,
                p_category_id: datos.categoria || null,
                p_sku: datos.sku || null,
                p_price: datos.precio ? parseFloat(datos.precio) : null,
                p_aroma: datos.aromas ? datos.aromas.split(',').map(a => a.trim()) : null,
                p_color: datos.colores ? datos.colores.split(',').map(c => c.trim()) : null
            };

            const productoActualizado = await update_product(productData);
            
            // Actualizar en el array local
            const index = this.productos.findIndex(p => p.id === productId);
            if (index !== -1) {
                this.productos[index] = productoActualizado;
                this.productosFiltrados = [...this.productos];
            }
            
            return productoActualizado;
        } catch (error) {
            console.error('Error al actualizar producto:', error);
            throw error;
        }
    }

    /**
     * Elimina un producto
     * @param {string} productId - ID del producto
     */
    async eliminarProducto(productId) {
        try {
            await delete_product(productId);
            
            // Eliminar del array local
            this.productos = this.productos.filter(p => p.id !== productId);
            this.productosFiltrados = [...this.productos];
            
            return true;
        } catch (error) {
            console.error('Error al eliminar producto:', error);
            throw error;
        }
    }

    /**
     * Filtra productos por búsqueda de texto
     * @param {string} termino - Término de búsqueda
     */
    filtrarPorBusqueda(termino) {
        if (!termino.trim()) {
            this.productosFiltrados = [...this.productos];
            return this.productosFiltrados;
        }

        const terminoLower = termino.toLowerCase();
        this.productosFiltrados = this.productos.filter(producto => 
            producto.name.toLowerCase().includes(terminoLower) ||
            (producto.description && producto.description.toLowerCase().includes(terminoLower)) ||
            (producto.sku && producto.sku.toLowerCase().includes(terminoLower))
        );

        return this.productosFiltrados;
    }

    /**
     * Filtra productos por categoría
     * @param {string} categoriaId - ID de la categoría
     */
    filtrarPorCategoria(categoriaId) {
        if (!categoriaId) {
            this.productosFiltrados = [...this.productos];
            return this.productosFiltrados;
        }

        this.productosFiltrados = this.productos.filter(producto => 
            producto.category_id !== null &&
            producto.category_id !== undefined &&
            String(producto.category_id) === String(categoriaId)
        );

        return this.productosFiltrados;
    }

    /**
     * Obtiene los IDs de una categoría y de todos sus descendientes
     * @param {string|number} categoriaId - ID de la categoría
     * @returns {Set<string>} Conjunto de IDs (como string)
     */
    obtenerIdsDescendientes(categoriaId) {
        const ids = new Set([String(categoriaId)]);
        const pendientes = [String(categoriaId)];

        while (pendientes.length > 0) {
            const actual = pendientes.pop();
            this.categoriasTree.forEach(c => {
                if (c.parent_id !== null && c.parent_id !== undefined &&
                    String(c.parent_id) === actual && !ids.has(String(c.id))) {
                    ids.add(String(c.id));
                    pendientes.push(String(c.id));
                }
            });
        }

        return ids;
    }

    /**
     * Filtra productos por categoría incluyendo sus subcategorías
     * @param {string|number|null} categoriaId - ID de la categoría (null = todas)
     */
    filtrarPorCategoriaJerarquica(categoriaId) {
        if (categoriaId === null || categoriaId === undefined || categoriaId === '') {
            this.productosFiltrados = [...this.productos];
            return this.productosFiltrados;
        }

        const ids = this.obtenerIdsDescendientes(categoriaId);
        this.productosFiltrados = this.productos.filter(producto =>
            producto.category_id !== null &&
            producto.category_id !== undefined &&
            ids.has(String(producto.category_id))
        );

        return this.productosFiltrados;
    }

    /**
     * Obtiene un producto por ID
     * @param {string} productId - ID del producto
     */
    obtenerProducto(productId) {
        return this.productos.find(p => p.id === productId);
    }

    /**
     * Obtiene una categoría por ID
     * @param {string} categoriaId - ID de la categoría
     */
    obtenerCategoria(categoriaId) {
        if (categoriaId === null || categoriaId === undefined) return undefined;
        const id = String(categoriaId);
        return this.categorias.find(c => String(c.id) === id)
            || this.categoriasTree.find(c => String(c.id) === id);
    }

    /**
     * Obtiene el nombre de una categoría por ID
     * @param {string} categoriaId - ID de la categoría
     */
    obtenerNombreCategoria(categoriaId) {
        const ruta = this.obtenerRutaCategoria(categoriaId);
        if (ruta) return ruta;
        const categoria = this.obtenerCategoria(categoriaId);
        return categoria ? categoria.name : 'Sin categoría';
    }

    /**
     * Obtiene las categorías listas para llenar un <select>, ordenadas jerárquicamente.
     * Devuelve [{ id, label }]. Si no hay árbol, usa la lista plana.
     */
    obtenerCategoriasParaSelect() {
        if (this.categoriasTree.length === 0) {
            return this.categorias.map(c => ({ id: c.id, label: c.name }));
        }

        const resultado = [];
        const recorrer = (nodos, prefijo) => {
            nodos.forEach(nodo => {
                const label = prefijo ? `${prefijo} > ${nodo.name}` : nodo.name;
                resultado.push({ id: nodo.id, label });
                if (nodo.children && nodo.children.length > 0) {
                    recorrer(nodo.children, label);
                }
            });
        };
        recorrer(this.obtenerArbolCategorias(), '');
        return resultado;
    }

    /**
     * Obtiene los productos filtrados actuales
     */
    obtenerProductosFiltrados() {
        return this.productosFiltrados;
    }

    /**
     * Obtiene todos los productos
     */
    obtenerTodosProductos() {
        return this.productos;
    }

    /**
     * Obtiene todas las categorías
     */
    obtenerCategorias() {
        return this.categorias;
    }
    /**
     * Obtiene las categorías raíz
     */
    obtenerCategoriasRaiz() {
        return this.categoriasTree.filter(c => c.parent_id === null);
    }

    /**
     * Obtiene las categorías hijas de una categoría
     */
    obtenerCategoriasHijas(parentId) {
        return this.categoriasTree.filter(c => c.parent_id === parentId);
    }

    /**
     * Obtiene una categoría del árbol por ID
     */
    obtenerCategoriaTree(categoriaId) {
        return this.categoriasTree.find(c => c.id === categoriaId);
    }

    /**
     * Construye el árbol jerárquico anidado
     */
    obtenerArbolCategorias() {
        const categorias = this.categoriasTree.map(c => ({
            ...c,
            children: []
        }));

        const mapa = new Map(
            categorias.map(c => [String(c.id), c])
        );

        const raices = [];

        categorias.forEach(categoria => {
            if (categoria.parent_id === null || categoria.parent_id === undefined) {
                raices.push(categoria);
            } else {
                const padre = mapa.get(String(categoria.parent_id));

                if (padre) {
                    padre.children.push(categoria);
                } else {
                    // Padre inexistente: se trata como raíz para no perder la categoría
                    raices.push(categoria);
                }
            }
        });

        return raices;
    }

    /**
     * Obtiene todas las categorías jerárquicas
     */
    obtenerCategoriasTree() {
        return this.categoriasTree;
    }
    obtenerRutaCategoria(categoriaId) {
        const ruta = [];
        if (categoriaId === null || categoriaId === undefined) return '';
        let categoria = this.categoriasTree.find(c => String(c.id) === String(categoriaId));
        const visitados = new Set();

        while (categoria && !visitados.has(String(categoria.id))) {
            visitados.add(String(categoria.id));
            ruta.unshift(categoria.name);

            const parentId = categoria.parent_id;
            categoria = (parentId !== null && parentId !== undefined)
                ? this.categoriasTree.find(c => String(c.id) === String(parentId))
                : null;
        }

        return ruta.join(' > ');
    }
}

/**
 * Normaliza una lista de categorías a una lista plana con parent_id (null en raíces).
 * Acepta un JSON en string, una lista plana o una lista anidada con "children".
 */
function normalizarListaCategorias(datos) {
    if (typeof datos === 'string') {
        try { datos = JSON.parse(datos); } catch (e) { return []; }
    }
    if (!Array.isArray(datos)) return [];

    const plana = [];
    const recorrer = (lista, parentId) => {
        lista.forEach(c => {
            const { children, ...resto } = c;
            const padre = resto.parent_id ?? parentId ?? null;
            plana.push({ ...resto, parent_id: padre });
            if (Array.isArray(children) && children.length > 0) {
                recorrer(children, resto.id);
            }
        });
    };
    recorrer(datos, null);

    return plana;
}

// Crear instancia global del gestor de productos
const productManager = new ProductManager();
