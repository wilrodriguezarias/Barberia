// models/carritoModel.js
const dao = require('./dao');
const objDao = new dao();

class carritoModel {
    constructor() {}

    obtenerCarritoPorUsuario(usuario_id) {
        const sql = `
            SELECT c.carrito_id, c.producto_id, c.usuario_id, c.cantidad, c.total,
                   p.nombre, p.precio, p.imagen, p.stock
            FROM carrito c
            INNER JOIN producto p ON c.producto_id = p.producto_id
            WHERE c.usuario_id = $1
        `;
        return objDao.consultar(sql, [usuario_id]);
    }

    // Verificar si el producto ya existe en el carrito
    verificarProductoEnCarrito(usuario_id, producto_id) {
        const sql = `
            SELECT carrito_id, cantidad 
            FROM carrito 
            WHERE usuario_id = $1 AND producto_id = $2
        `;
        return objDao.consultar(sql, [usuario_id, producto_id]);
    }

    // Obtener precio del producto
    async obtenerPrecioProducto(producto_id) {
        const sql = `SELECT precio FROM producto WHERE producto_id = $1`;
        const result = await objDao.consultar(sql, [producto_id]);
        return result[0] ? parseFloat(result[0].precio) : 0;
    }

    // Agregar nuevo producto al carrito
    async insertarProductoAlCarrito(data) {
        // Obtener el precio del producto
        const precio = await this.obtenerPrecioProducto(data.producto_id);
        const total = precio * data.cantidad;
        
        // Solución temporal: obtener el siguiente ID manualmente
        const sqlNextId = `SELECT COALESCE(MAX(carrito_id), 0) + 1 as next_id FROM carrito`;
        const resultId = await objDao.consultar(sqlNextId, []);
        const nextId = resultId[0].next_id;
        
        const sql = `
            INSERT INTO carrito (carrito_id, usuario_id, producto_id, cantidad, total)
            VALUES ($1, $2, $3, $4, $5)
        `;
        return objDao.ejecutar(sql, [nextId, data.usuario_id, data.producto_id, data.cantidad, total]);
    }

    // Actualizar cantidad de producto existente
    async actualizarCantidadExistente(carrito_id, nueva_cantidad, producto_id) {
        // Obtener el precio del producto para calcular el nuevo total
        const precio = await this.obtenerPrecioProducto(producto_id);
        const nuevoTotal = precio * nueva_cantidad;
        
        const sql = `
            UPDATE carrito
            SET cantidad = $1, total = $2
            WHERE carrito_id = $3
        `;
        return objDao.ejecutar(sql, [nueva_cantidad, nuevoTotal, carrito_id]);
    }

    // Método principal para agregar producto (verifica si existe primero)
    async agregarProductoAlCarrito(data) {
        try {
            // Verificar si el producto ya existe en el carrito
            const existe = await this.verificarProductoEnCarrito(data.usuario_id, data.producto_id);
            
            if (existe && existe.length > 0) {
                // Si existe, actualizar la cantidad
                const nueva_cantidad = existe[0].cantidad + data.cantidad;
                await this.actualizarCantidadExistente(existe[0].carrito_id, nueva_cantidad, data.producto_id);
            } else {
                // Si no existe, insertar nuevo
                await this.insertarProductoAlCarrito(data);
            }
            
            // No devolver nada, solo completar la operación
            return;
        } catch (error) {
            throw error;
        }
    }

    async actualizarCantidad(data) {
        // Obtener el precio del producto para calcular el nuevo total
        const precio = await this.obtenerPrecioProducto(data.producto_id);
        const nuevoTotal = precio * data.cantidad;
        
        const sql = `
            UPDATE carrito
            SET cantidad = $1, total = $2
            WHERE usuario_id = $3 AND producto_id = $4
        `;
        return objDao.ejecutar(sql, [data.cantidad, nuevoTotal, data.usuario_id, data.producto_id]);
    }

    eliminarProducto(data) {
        const sql = `
            DELETE FROM carrito
            WHERE usuario_id = $1 AND producto_id = $2
        `;
        return objDao.ejecutar(sql, [data.usuario_id, data.producto_id]);
    }

    vaciarCarrito(usuario_id) {
        const sql = `
            DELETE FROM carrito WHERE usuario_id = $1
        `;
        return objDao.ejecutar(sql, [usuario_id]);
    }

    // Método adicional para obtener el total general del carrito de un usuario
    async obtenerTotalCarrito(usuario_id) {
        const sql = `
            SELECT SUM(total) as total_general
            FROM carrito
            WHERE usuario_id = $1
        `;
        const result = await objDao.consultar(sql, [usuario_id]);
        return result[0] ? parseFloat(result[0].total_general || 0) : 0;
    }

    // Método para actualizar todos los totales de un usuario (útil para mantenimiento)
    async actualizarTodosLosTotales(usuario_id) {
        const sql = `
            UPDATE carrito c
            SET total = c.cantidad * p.precio
            FROM producto p
            WHERE c.producto_id = p.producto_id
            AND c.usuario_id = $1
        `;
        return objDao.ejecutar(sql, [usuario_id]);
    }
}

module.exports = carritoModel;