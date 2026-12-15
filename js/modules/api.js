/**
 * Módulo de API para comunicación con el backend
 */

const API_URL = 'https://enebro-api.vercel.app';

// Categorías por defecto en caso de error de CORS
const DEFAULT_CATEGORIES = [
    { id: '1', name: 'Velas' },
    { id: '2', name: 'Difusores' },
    { id: '3', name: 'Aromatizantes' },
    { id: '4', name: 'Accesorios' }
];

/**
 * Obtiene la lista de productos
 * @returns {Promise<Array>} Lista de productos
 */
async function get_products() {
    try {
        const response = await fetch(`${API_URL}/api/productos`);
        console.log('Respuesta de la API de productos:', response.status, response.statusText);
        
        if (!response.ok) {
            throw new Error(`Respuesta no OK al obtener productos: ${response.status} ${response.statusText}`);
        }
        
        const data = await response.json();
        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error('Error en get_products:', error.message);
        throw error;
    }
}

/**
 * Obtiene la lista de categorías
 * @returns {Promise<Array>} Lista de categorías
 */
async function get_categories() {
    const url = `${API_URL}/api/categorias`;
    console.log('[Categorías][API] Solicitando categorías a:', url);
    try {
        const response = await fetch(url, {
            method: 'GET',
            mode: 'cors',
            credentials: 'omit'
        });
        console.log('[Categorías][API] Respuesta recibida:', response.status, response.statusText, '| ok:', response.ok);
        
        if (!response.ok) {
            console.warn(`[Categorías][API] Respuesta no OK al obtener categorías: ${response.status} ${response.statusText}. Se usan categorías por defecto.`);
            return DEFAULT_CATEGORIES;
        }
        
        const data = await response.json();
        console.log('[Categorías][API] JSON recibido (tipo:', Array.isArray(data) ? 'array' : typeof data, '):', data);
        // La API devuelve { categorias: [...], categoriasTree: [...] }
        if (data && typeof data === 'object' && !Array.isArray(data) &&
            (Array.isArray(data.categorias) || data.categoriasTree)) {
            console.log('[Categorías][API] Respuesta con estructura { categorias, categoriasTree } aceptada.');
            return data;
        }
        if (Array.isArray(data)) {
            return data;
        }
        console.warn('[Categorías][API] Formato de respuesta no reconocido. Se usan categorías por defecto.');
        return DEFAULT_CATEGORIES;
    } catch (error) {
        console.error('[Categorías][API] Error en get_categories (usando categorías por defecto):', error.message, error);
        // Retornar categorías por defecto en caso de error CORS
        return DEFAULT_CATEGORIES;
    }
}

/**
 * Crea una nueva categoría
 * @param {string} name - Nombre de la categoría
 * @param {string|null} [parentId] - ID (UUID) de la categoría padre
 * @returns {Promise<Object>} Categoría creada
 */
async function create_category(name, parentId = null) {
    try {
        const response = await fetch(`${API_URL}/api/categorias`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ name, parent_id: parentId || null })
        });

        if (!response.ok) {
            let detalle = response.statusText;
            try {
                const body = await response.json();
                if (body && body.error) detalle = body.error;
            } catch (e) { /* respuesta sin JSON */ }
            throw new Error(`Error al crear categoría en API: ${detalle}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error en create_category:', error.message);
        throw error;
    }
}

/**
 * Actualiza una categoría existente
 * @param {string} categoryId - ID (UUID) de la categoría
 * @param {string} name - Nuevo nombre de la categoría
 * @param {string|null} [parentId] - ID (UUID) de la categoría padre
 * @returns {Promise<Object>} Categoría actualizada
 */
async function update_category(categoryId, name, parentId = null) {
    try {
        const response = await fetch(`${API_URL}/api/categorias`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                p_id: categoryId,
                p_name: name,
                p_parent_id: parentId || null
            })
        });

        if (!response.ok) {
            let detalle = response.statusText;
            try {
                const body = await response.json();
                if (body && body.error) detalle = body.error;
            } catch (e) { /* respuesta sin JSON */ }
            throw new Error(`Error al actualizar categoría en API: ${detalle}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error en update_category:', error.message);
        throw error;
    }
}

/**
 * Elimina una categoría
 * @param {string} categoryId - ID (UUID) de la categoría
 * @returns {Promise<Object>} Respuesta del servidor
 */
async function delete_category(categoryId) {
    try {
        const response = await fetch(`${API_URL}/api/categorias`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ p_id: categoryId })
        });

        if (!response.ok) {
            let detalle = response.statusText;
            try {
                const body = await response.json();
                if (body && body.error) detalle = body.error;
            } catch (e) { /* respuesta sin JSON */ }
            throw new Error(`Error al eliminar categoría en API: ${detalle}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Error en delete_category:', error.message);
        throw error;
    }
}

/**
 * Crea un nuevo producto
 * @param {Object} productData - Datos del producto
 * @param {string} productData.p_name - Nombre del producto
 * @param {string} [productData.p_description] - Descripción del producto
 * @param {string} [productData.p_imgsrc] - URL de la imagen
 * @param {string} [productData.p_category_id] - ID de la categoría
 * @param {string} [productData.p_sku] - SKU del producto
 * @param {number} [productData.p_price] - Precio del producto
 * @param {Array<string>} [productData.p_aroma] - Array de aromas
 * @param {Array<string>} [productData.p_color] - Array de colores
 * @returns {Promise<Object>} Producto creado
 */
async function create_product(productData) {
    try {
        const response = await fetch(`${API_URL}/api/productos`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(productData)
        });
        
        if (!response.ok) {
            throw new Error(`Error al crear producto en API: ${response.statusText}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error('Error en create_product:', error.message);
        throw error;
    }
}

/**
 * Actualiza un producto existente
 * @param {string} productId - ID del producto
 * @param {Object} productData - Datos a actualizar
 * @returns {Promise<Object>} Producto actualizado
 */
async function update_product(productData) {
    try {
        const response = await fetch(`${API_URL}/api/productos`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(productData)
        });
        
        if (!response.ok) {
            throw new Error(`Error al actualizar producto en API: ${response.statusText}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error('Error en update_product:', error.message);
        throw error;
    }
}

/**
 * Elimina un producto
 * @param {string} productId - ID del producto
 * @returns {Promise<Object>} Respuesta del servidor
 */
async function delete_product(productId) {
    try {
        const response = await fetch(`${API_URL}/api/productos`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ p_id: productId })
        });
        
        if (!response.ok) {
            throw new Error(`Error al eliminar producto en API: ${response.statusText}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error('Error en delete_product:', error.message);
        throw error;
    }
}
