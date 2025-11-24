// models/detalleProductoCarritoModel.js
const dao = require('./dao');
const objDao = new dao();

class detalleProductoCarritoModel {
    constructor() {}

    /**
     * Procesar compra - CORREGIDO: Una venta por cada producto
     */
    async procesarCompraMultiple(datosCompra, productosCarrito) {
        try {
            console.log('=== INICIANDO PROCESAMIENTO DE COMPRA ===');
            console.log('Datos de compra:', datosCompra);
            console.log('Productos del carrito:', productosCarrito);

            const detallesCreados = [];
            const ventasCreadas = [];

            // Procesar cada producto del carrito uno por uno
            for (let i = 0; i < productosCarrito.length; i++) {
                const producto = productosCarrito[i];
                
                console.log(`Procesando producto ${i + 1}:`, producto);

                // 1. Insertar en detalle_producto_carrito
                const detalleId = await this.insertarDetalleProducto({
                    usuario_id: datosCompra.usuario_id,
                    producto_id: producto.producto_id,
                    cantidad: producto.cantidad,
                    total: producto.total, // Total individual del producto (precio * cantidad)
                    tipo_pago: datosCompra.tipo_pago,
                    ciudad: datosCompra.ciudad,
                    direccion: datosCompra.direccion,
                    tipo_entrega: datosCompra.tipo_entrega,
                    estado: 1
                });

                console.log(`Detalle creado con ID: ${detalleId}`);
                detallesCreados.push(detalleId);

                // 2. Crear UNA VENTA por cada producto (usando el total individual)
                console.log(`Creando venta individual para producto ${i + 1} con total:`, producto.total);
                console.log('Usando detalle_producto_carrito_id:', detalleId);
                
                const ventaId = await this.insertarVenta({
                    total: producto.total, // ✅ Total individual del producto, no el total final
                    estado: 1,
                    detalle_producto_carrito_id: detalleId, // ✅ Cada venta apunta a su propio detalle
                    detalle_cita_id: null
                });

                console.log(`Venta creada con ID: ${ventaId} para producto ${i + 1}`);
                ventasCreadas.push(ventaId);
            }

            // Limpiar carrito
            await this.limpiarCarritoUsuario(datosCompra.usuario_id);
            console.log('Carrito limpiado');

            return {
                success: true,
                detalles_ids: detallesCreados,
                ventas_ids: ventasCreadas, // ✅ Ahora devuelve TODAS las ventas creadas
                total_general: datosCompra.total_final, // Total general de la compra
                productos_procesados: productosCarrito.length,
                ventas_creadas: ventasCreadas.length, // ✅ Cantidad de ventas individuales
                mensaje: `Compra procesada exitosamente: ${ventasCreadas.length} productos, ${ventasCreadas.length} ventas creadas`
            };

        } catch (error) {
            console.error('Error en procesarCompraMultiple:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Insertar un detalle de producto en detalle_producto_carrito
     */
    async insertarDetalleProducto(datos) {
        try {
            const sql = `
                INSERT INTO detalle_producto_carrito (
                    usuario_id, 
                    producto_id, 
                    cantidad, 
                    total, 
                    tipo_pago, 
                    ciudad, 
                    direccion, 
                    tipo_entrega, 
                    estado
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                RETURNING detalle_producto_carrito_id
            `;

            console.log('SQL detalle_producto_carrito:', sql);
            console.log('Parámetros:', [
                datos.usuario_id,
                datos.producto_id,
                datos.cantidad,
                datos.total,
                datos.tipo_pago,
                datos.ciudad,
                datos.direccion,
                datos.tipo_entrega,
                datos.estado
            ]);

            const resultado = await objDao.insertar(sql, [
                datos.usuario_id,
                datos.producto_id,
                datos.cantidad,
                datos.total,
                datos.tipo_pago,
                datos.ciudad,
                datos.direccion,
                datos.tipo_entrega,
                datos.estado
            ]);

            console.log('Resultado insertar detalle:', resultado);
            return resultado.detalle_producto_carrito_id;

        } catch (error) {
            console.error('Error al insertar detalle producto:', error);
            throw error;
        }
    }

    /**
     * Insertar venta
     */
    async insertarVenta(datos) {
        try {
            const sql = `
                INSERT INTO venta (
                    fecha_venta, 
                    total, 
                    estado, 
                    detalle_producto_carrito_id, 
                    detalle_cita_id
                ) VALUES (CURRENT_TIMESTAMP, $1, $2, $3, $4)
                RETURNING venta_id
            `;

            console.log('SQL venta:', sql);
            console.log('Parámetros venta:', [
                datos.total,
                datos.estado,
                datos.detalle_producto_carrito_id,
                datos.detalle_cita_id
            ]);

            const resultado = await objDao.insertar(sql, [
                datos.total,
                datos.estado,
                datos.detalle_producto_carrito_id,
                datos.detalle_cita_id
            ]);

            console.log('Resultado insertar venta:', resultado);
            return resultado.venta_id;

        } catch (error) {
            console.error('Error al insertar venta:', error);
            console.error('Datos que causaron error:', datos);
            throw error;
        }
    }

    /**
     * Limpiar carrito del usuario después de la compra
     */
    async limpiarCarritoUsuario(usuarioId) {
        try {
            const sql = `DELETE FROM carrito WHERE usuario_id = $1`;
            console.log('Limpiando carrito para usuario:', usuarioId);
            return objDao.ejecutar(sql, [usuarioId]);
        } catch (error) {
            console.error('Error al limpiar carrito:', error);
            throw error;
        }
    }

    /**
     * Obtener historial de compras por usuario
     */
    async obtenerHistorialCompras(usuarioId) {
        const sql = `
            SELECT 
                dpc.detalle_producto_carrito_id,
                dpc.usuario_id,
                dpc.producto_id,
                dpc.cantidad,
                dpc.total,
                dpc.tipo_pago,
                dpc.ciudad,
                dpc.direccion,
                dpc.tipo_entrega,
                dpc.estado,
                p.nombre as producto_nombre,
                p.precio as producto_precio,
                p.imagen as producto_imagen,
                v.venta_id,
                v.fecha_venta,
                v.total as venta_total
            FROM detalle_producto_carrito dpc
            LEFT JOIN producto p ON dpc.producto_id = p.producto_id
            LEFT JOIN venta v ON dpc.detalle_producto_carrito_id = v.detalle_producto_carrito_id
            WHERE dpc.usuario_id = $1
            ORDER BY v.fecha_venta DESC
        `;

        return objDao.consultar(sql, [usuarioId]);
    }

    /**
     * Obtener detalle de compra por ID
     */
    async obtenerDetalleCompra(detalleId) {
        const sql = `
            SELECT 
                dpc.*,
                p.nombre as producto_nombre,
                p.precio as producto_precio,
                p.imagen as producto_imagen,
                u.nombre as usuario_nombre,
                u.email as usuario_email,
                v.venta_id,
                v.fecha_venta
            FROM detalle_producto_carrito dpc
            LEFT JOIN producto p ON dpc.producto_id = p.producto_id
            LEFT JOIN usuario u ON dpc.usuario_id = u.usuario_id
            LEFT JOIN venta v ON dpc.detalle_producto_carrito_id = v.detalle_producto_carrito_id
            WHERE dpc.detalle_producto_carrito_id = $1
        `;

        const result = await objDao.consultar(sql, [detalleId]);
        return result[0] || null;
    }

    /**
     * Obtener estadísticas de ventas por tipo de pago
     */
    async obtenerEstadisticasTipoPago() {
        const sql = `
            SELECT 
                tipo_pago,
                COUNT(*) as cantidad_compras,
                SUM(total) as total_ventas,
                AVG(total) as promedio_venta
            FROM detalle_producto_carrito 
            WHERE estado = 1
            GROUP BY tipo_pago
        `;

        return objDao.consultar(sql, []);
    }

    /**
     * Obtener estadísticas de ventas por tipo de entrega
     */
    async obtenerEstadisticasTipoEntrega() {
        const sql = `
            SELECT 
                tipo_entrega,
                COUNT(*) as cantidad_entregas,
                SUM(total) as total_ventas,
                AVG(total) as promedio_venta
            FROM detalle_producto_carrito 
            WHERE estado = 1
            GROUP BY tipo_entrega
        `;

        return objDao.consultar(sql, []);
    }

    /**
     * Obtener todas las compras con detalles (para admin)
     */
    async obtenerTodasLasCompras() {
        const sql = `
            SELECT 
                dpc.detalle_producto_carrito_id,
                dpc.usuario_id,
                dpc.producto_id,
                dpc.cantidad,
                dpc.total,
                dpc.tipo_pago,
                dpc.ciudad,
                dpc.direccion,
                dpc.tipo_entrega,
                dpc.estado,
                p.nombre as producto_nombre,
                p.precio as producto_precio,
                p.imagen as producto_imagen,
                u.nombre as usuario_nombre,
                u.email as usuario_email,
                v.venta_id,
                v.fecha_venta,
                v.total as venta_total
            FROM detalle_producto_carrito dpc
            LEFT JOIN producto p ON dpc.producto_id = p.producto_id
            LEFT JOIN usuario u ON dpc.usuario_id = u.usuario_id
            LEFT JOIN venta v ON dpc.detalle_producto_carrito_id = v.detalle_producto_carrito_id
            ORDER BY v.fecha_venta DESC
        `;

        return objDao.consultar(sql, []);
    }

    /**
     * NUEVO: Obtener ventas agrupadas por sesión de compra (mismo usuario, misma fecha)
     */
    async obtenerVentasAgrupadasPorCompra(usuarioId = null) {
        let sql = `
            SELECT 
                DATE(v.fecha_venta) as fecha_compra,
                dpc.usuario_id,
                u.nombre as usuario_nombre,
                u.email as usuario_email,
                COUNT(v.venta_id) as cantidad_productos,
                SUM(v.total) as total_compra,
                ARRAY_AGG(
                    JSON_BUILD_OBJECT(
                        'venta_id', v.venta_id,
                        'producto_nombre', p.nombre,
                        'cantidad', dpc.cantidad,
                        'total_producto', v.total
                    )
                ) as productos_detalle
            FROM venta v
            INNER JOIN detalle_producto_carrito dpc ON v.detalle_producto_carrito_id = dpc.detalle_producto_carrito_id
            INNER JOIN producto p ON dpc.producto_id = p.producto_id
            INNER JOIN usuario u ON dpc.usuario_id = u.usuario_id
            WHERE v.estado = 1
        `;
        
        let params = [];
        if (usuarioId) {
            sql += ` AND dpc.usuario_id = $1`;
            params.push(usuarioId);
        }
        
        sql += `
            GROUP BY DATE(v.fecha_venta), dpc.usuario_id, u.nombre, u.email
            ORDER BY fecha_compra DESC
        `;

        return objDao.consultar(sql, params);
    }
}

module.exports = detalleProductoCarritoModel;