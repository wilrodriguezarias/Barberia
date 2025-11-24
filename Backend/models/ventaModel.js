// models/ventaModel.js
const dao = require('./dao');
const objDao = new dao();

class ventaModel {
    constructor() {}

    static async obtenerTodas() {
        // Consulta corregida para usar la nueva estructura con detalle_producto_carrito
        const sql = `
            SELECT
                v.venta_id,
                v.fecha_venta,
                v.total,
                v.estado,
                -- Determina el tipo de venta basado en las claves foráneas
                CASE
                    WHEN dc.servicio_id IS NOT NULL THEN 'Servicio'
                    WHEN dc.paquete_id IS NOT NULL THEN 'Paquete'
                    WHEN v.detalle_producto_carrito_id IS NOT NULL THEN 'Producto'
                    ELSE 'Desconocido'
                END as tipo_venta,
                -- Unifica la descripción de la venta (nombre del servicio, paquete o producto)
                COALESCE(s.nombre, pa.nombre_paquete, pr.nombre) as descripcion_venta,
                -- Unifica el nombre y apellido del cliente desde la cita o el producto
                COALESCE(u_cita.nombre, u_prod.nombre) as cliente_nombre,
                COALESCE(u_cita.apellido, u_prod.apellido) as cliente_apellido,
                -- Información adicional para productos
                dpc.cantidad,
                dpc.tipo_pago,
                dpc.tipo_entrega,
                dpc.ciudad,
                dpc.direccion
            FROM
                venta v
            -- Ramal para ventas de CITAS (servicios o paquetes)
            LEFT JOIN detalle_cita dc ON v.detalle_cita_id = dc.detalle_cita_id
            LEFT JOIN citas c ON dc.cita_id = c.cita_id
            LEFT JOIN usuario u_cita ON c.cliente_id = u_cita.usuario_id
            LEFT JOIN servicio s ON dc.servicio_id = s.service_id
            LEFT JOIN paquete pa ON dc.paquete_id = pa.paquete_id
            
            -- Ramal para ventas de PRODUCTOS (a través de detalle_producto_carrito)
            LEFT JOIN detalle_producto_carrito dpc ON v.detalle_producto_carrito_id = dpc.detalle_producto_carrito_id
            LEFT JOIN producto pr ON dpc.producto_id = pr.producto_id
            LEFT JOIN usuario u_prod ON dpc.usuario_id = u_prod.usuario_id
            
            WHERE v.estado != 0  -- Filtrar ventas anuladas (estado = 0)
            
            ORDER BY
                v.fecha_venta DESC, v.venta_id DESC
        `;
        const resultado = await objDao.consultar(sql);
        return { Success: true, Data: resultado, Mensaje: `${resultado.length} ventas activas obtenidas.` };
    }
        
    /**
     * Anula una venta cambiando su estado a 0.
     */
    static async anular(venta_id) {
        try {
            // Verificar si la venta existe y obtener información sobre ella
            const checkSql = `
                SELECT 
                    v.estado, 
                    v.detalle_producto_carrito_id,
                    v.detalle_cita_id,
                    dpc.estado as detalle_carrito_estado,
                    dc.detalle_cita_id as detalle_cita_existe,
                    c.cita_id,
                    c.estado as cita_estado
                FROM venta v
                LEFT JOIN detalle_producto_carrito dpc ON v.detalle_producto_carrito_id = dpc.detalle_producto_carrito_id
                LEFT JOIN detalle_cita dc ON v.detalle_cita_id = dc.detalle_cita_id
                LEFT JOIN citas c ON dc.cita_id = c.cita_id
                WHERE v.venta_id = $1
            `;
            const venta = await objDao.consultar(checkSql, [venta_id]);

            if (venta.length === 0) {
                return { Success: false, Mensaje: 'La venta no existe.' };
            }
            
            if (venta[0].estado === 0) {
                return { Success: false, Mensaje: 'Esta venta ya ha sido anulada.' };
            }
            
            // Usar transacción para asegurar consistencia
            const resultado = await objDao.transaccion(async t => {
                // 1. Actualizar el estado de la venta a 0
                const updateVentaSql = `UPDATE venta SET estado = 0 WHERE venta_id = $1`;
                await t.none(updateVentaSql, [venta_id]);
                
                console.log(`✅ Anulada venta ID: ${venta_id}`);
                
                let operacionesRealizadas = ['venta'];
                
                // 2. Si la venta tiene un detalle_producto_carrito asociado, anularlo
                if (venta[0].detalle_producto_carrito_id) {
                    const updateDetalleSql = `
                        UPDATE detalle_producto_carrito 
                        SET estado = 0 
                        WHERE detalle_producto_carrito_id = $1
                    `;
                    await t.none(updateDetalleSql, [venta[0].detalle_producto_carrito_id]);
                    
                    console.log(`✅ Anulado detalle_producto_carrito ID: ${venta[0].detalle_producto_carrito_id}`);
                    operacionesRealizadas.push('detalle_carrito');
                }
                
                // 3. Si la venta tiene un detalle_cita asociado, anular la cita
                if (venta[0].detalle_cita_id && venta[0].cita_id) {
                    const updateCitaSql = `
                        UPDATE citas 
                        SET estado = 0 
                        WHERE cita_id = $1
                    `;
                    await t.none(updateCitaSql, [venta[0].cita_id]);
                    
                    console.log(`✅ Anulada cita ID: ${venta[0].cita_id}`);
                    operacionesRealizadas.push('cita');
                }
                
                // Retornar información de la operación
                return {
                    venta_id: venta_id,
                    detalle_producto_carrito_id: venta[0].detalle_producto_carrito_id,
                    detalle_cita_id: venta[0].detalle_cita_id,
                    cita_id: venta[0].cita_id,
                    operaciones: operacionesRealizadas
                };
            });
            
            // Verificar que la actualización fue exitosa consultando después de la transacción
            const verificarSql = `
                SELECT 
                    v.venta_id, 
                    v.estado as venta_estado,
                    dpc.estado as detalle_carrito_estado,
                    c.estado as cita_estado,
                    v.detalle_producto_carrito_id,
                    v.detalle_cita_id,
                    c.cita_id
                FROM venta v
                LEFT JOIN detalle_producto_carrito dpc ON v.detalle_producto_carrito_id = dpc.detalle_producto_carrito_id
                LEFT JOIN detalle_cita dc ON v.detalle_cita_id = dc.detalle_cita_id
                LEFT JOIN citas c ON dc.cita_id = c.cita_id
                WHERE v.venta_id = $1
            `;
            const ventaActualizada = await objDao.consultar(verificarSql, [venta_id]);

            if (ventaActualizada.length === 0 || ventaActualizada[0].venta_estado !== 0) {
                return { Success: false, Mensaje: 'No se pudo anular la venta.' };
            }

            // Construir mensaje de respuesta dinámico
            let mensaje = 'Venta anulada correctamente.';
            const operaciones = resultado.operaciones;
            
            if (operaciones.includes('detalle_carrito')) {
                mensaje += ' El detalle del producto también fue anulado.';
            }
            
            if (operaciones.includes('cita')) {
                mensaje += ' La cita asociada también fue anulada.';
            }

            return { 
                Success: true, 
                Data: {
                    venta_id: ventaActualizada[0].venta_id,
                    venta_estado: ventaActualizada[0].venta_estado,
                    detalle_producto_carrito_id: ventaActualizada[0].detalle_producto_carrito_id,
                    detalle_carrito_estado: ventaActualizada[0].detalle_carrito_estado,
                    detalle_cita_id: ventaActualizada[0].detalle_cita_id,
                    cita_id: ventaActualizada[0].cita_id,
                    cita_estado: ventaActualizada[0].cita_estado,
                    operaciones_realizadas: operaciones
                }, 
                Mensaje: mensaje
            };
            
        } catch (error) {
            console.error('Error al anular venta:', error);
            return { 
                Success: false, 
                Data: null, 
                Mensaje: `Error al anular la venta: ${error.message}` 
            };
        }
    }

    static async obtenerVentasAnuladas() {
        // Consulta para obtener solo las ventas anuladas (estado = 0)
        const sql = `
            SELECT
                v.venta_id,
                v.fecha_venta,
                v.total,
                v.estado,
                -- Determina el tipo de venta basado en las claves foráneas
                CASE
                    WHEN dc.servicio_id IS NOT NULL THEN 'Servicio'
                    WHEN dc.paquete_id IS NOT NULL THEN 'Paquete'
                    WHEN v.detalle_producto_carrito_id IS NOT NULL THEN 'Producto'
                    ELSE 'Desconocido'
                END as tipo_venta,
                -- Unifica la descripción de la venta (nombre del servicio, paquete o producto)
                COALESCE(s.nombre, pa.nombre_paquete, pr.nombre) as descripcion_venta,
                -- Unifica el nombre y apellido del cliente desde la cita o el producto
                COALESCE(u_cita.nombre, u_prod.nombre) as cliente_nombre,
                COALESCE(u_cita.apellido, u_prod.apellido) as cliente_apellido,
                -- Información adicional para productos
                dpc.cantidad,
                dpc.tipo_pago,
                dpc.tipo_entrega,
                dpc.ciudad,
                dpc.direccion
            FROM
                venta v
            -- Ramal para ventas de CITAS (servicios o paquetes)
            LEFT JOIN detalle_cita dc ON v.detalle_cita_id = dc.detalle_cita_id
            LEFT JOIN citas c ON dc.cita_id = c.cita_id
            LEFT JOIN usuario u_cita ON c.cliente_id = u_cita.usuario_id
            LEFT JOIN servicio s ON dc.servicio_id = s.service_id
            LEFT JOIN paquete pa ON dc.paquete_id = pa.paquete_id
            
            -- Ramal para ventas de PRODUCTOS (a través de detalle_producto_carrito)
            LEFT JOIN detalle_producto_carrito dpc ON v.detalle_producto_carrito_id = dpc.detalle_producto_carrito_id
            LEFT JOIN producto pr ON dpc.producto_id = pr.producto_id
            LEFT JOIN usuario u_prod ON dpc.usuario_id = u_prod.usuario_id
            
            WHERE v.estado = 0  -- Solo ventas anuladas (estado = 0)
            
            ORDER BY
                v.fecha_venta DESC, v.venta_id DESC
        `;
        const resultado = await objDao.consultar(sql);
        return { Success: true, Data: resultado, Mensaje: `${resultado.length} ventas anuladas obtenidas.` };
    }

    /**
     * Crea un registro de venta a partir de una cita completada.
     */
    static async crearVentaDesdeCita(detalle_cita_id, total) {
        try {
            const sql = `
                INSERT INTO venta (fecha_venta, total, estado, detalle_cita_id, detalle_producto_carrito_id)
                VALUES (NOW(), $1, 1, $2, NULL)
                RETURNING venta_id;
            `;
            
            console.log('SQL crear venta desde cita:', sql);
            console.log('Parámetros:', [total, detalle_cita_id]);
            
            const resultado = await objDao.insertar(sql, [total, detalle_cita_id]);
            
            console.log('Resultado insertar venta desde cita:', resultado);
            
            return { 
                Success: true, 
                Data: { venta_id: resultado.venta_id }, 
                Mensaje: 'Venta creada desde cita exitosamente.' 
            };
            
        } catch (error) {
            console.error('Error en crearVentaDesdeCita:', error);
            return { 
                Success: false, 
                Data: null, 
                Mensaje: `Error al crear venta desde cita: ${error.message}` 
            };
        }
    }
    
    /**
     * Verifica si ya existe una venta para un detalle_cita_id específico para evitar duplicados.
     */
    static async verificarVentaPorDetalleCita(detalle_cita_id) {
        const sql = `SELECT COUNT(*) AS count FROM venta WHERE detalle_cita_id = $1`;
        const resultado = await objDao.consultar(sql, [detalle_cita_id]);
        return resultado[0].count > 0;
    }

    /**
     * Obtener ventas de productos específicamente
     */
    static async obtenerVentasProductos() {
        const sql = `
            SELECT
                v.venta_id,
                v.fecha_venta,
                v.total,
                v.estado,
                'Producto' as tipo_venta,
                pr.nombre as descripcion_venta,
                u_prod.nombre as cliente_nombre,
                u_prod.apellido as cliente_apellido,
                dpc.cantidad,
                dpc.tipo_pago,
                dpc.tipo_entrega,
                dpc.ciudad,
                dpc.direccion,
                pr.imagen as producto_imagen,
                pr.precio as producto_precio
            FROM
                venta v
            INNER JOIN detalle_producto_carrito dpc ON v.detalle_producto_carrito_id = dpc.detalle_producto_carrito_id
            INNER JOIN producto pr ON dpc.producto_id = pr.producto_id
            INNER JOIN usuario u_prod ON dpc.usuario_id = u_prod.usuario_id
            
            WHERE v.estado != 0  -- Solo ventas activas
            
            ORDER BY
                v.fecha_venta DESC, v.venta_id DESC
        `;
        const resultado = await objDao.consultar(sql);
        return { Success: true, Data: resultado, Mensaje: `${resultado.length} ventas de productos obtenidas.` };
    }


    /**
     * Obtener una venta específica por su ID con toda la información detallada
     */
    static async obtenerPorId(venta_id) {
        try {
            const sql = `
                SELECT
                    v.venta_id,
                    v.fecha_venta,
                    v.total,
                    v.estado,
                    -- Determina el tipo de venta basado en las claves foráneas
                    CASE
                        WHEN dc.servicio_id IS NOT NULL THEN 'Servicio'
                        WHEN dc.paquete_id IS NOT NULL THEN 'Paquete'
                        WHEN v.detalle_producto_carrito_id IS NOT NULL THEN 'Producto'
                        ELSE 'Desconocido'
                    END as tipo_venta,
                    -- Unifica la descripción de la venta (nombre del servicio, paquete o producto)
                    COALESCE(s.nombre, pa.nombre_paquete, pr.nombre) as descripcion_venta,
                    -- Unifica el nombre y apellido del cliente desde la cita o el producto
                    COALESCE(u_cita.nombre, u_prod.nombre) as cliente_nombre,
                    COALESCE(u_cita.apellido, u_prod.apellido) as cliente_apellido,
                    -- Información adicional para productos
                    dpc.cantidad,
                    dpc.tipo_pago,
                    dpc.tipo_entrega,
                    dpc.ciudad,
                    dpc.direccion
                FROM
                    venta v
                -- Ramal para ventas de CITAS (servicios o paquetes)
                LEFT JOIN detalle_cita dc ON v.detalle_cita_id = dc.detalle_cita_id
                LEFT JOIN citas c ON dc.cita_id = c.cita_id
                LEFT JOIN usuario u_cita ON c.cliente_id = u_cita.usuario_id
                LEFT JOIN servicio s ON dc.servicio_id = s.service_id
                LEFT JOIN paquete pa ON dc.paquete_id = pa.paquete_id
                
                -- Ramal para ventas de PRODUCTOS (a través de detalle_producto_carrito)
                LEFT JOIN detalle_producto_carrito dpc ON v.detalle_producto_carrito_id = dpc.detalle_producto_carrito_id
                LEFT JOIN producto pr ON dpc.producto_id = pr.producto_id
                LEFT JOIN usuario u_prod ON dpc.usuario_id = u_prod.usuario_id
                
                WHERE v.venta_id = $1
            `;
            
            const resultado = await objDao.consultar(sql, [venta_id]);

            if (resultado.length === 0) {
                return {
                    Success: false,
                    Data: null,
                    Mensaje: `No se encontró la venta con ID ${venta_id}.`
                };
            }

            return {
                Success: true,
                Data: resultado[0],
                Mensaje: 'Venta obtenida exitosamente.'
            };

        } catch (error) {
            console.error('Error en obtenerPorId:', error);
            return {
                Success: false,
                Data: null,
                Mensaje: `Error al obtener la venta: ${error.message}`
            };
        }
    }



}

module.exports = ventaModel;