// controllers/detalleProductoCarritoController.js
const detalleProductoCarritoModel = require('../models/detalleProductoCarritoModel');
const carritoModel = require('../models/carritoModel');

const objDetalleProductoCarrito = new detalleProductoCarritoModel();
const objCarrito = new carritoModel();

module.exports = {
    /**
     * Procesar compra desde la pasarela de pago
     * POST /detalle-producto-carrito/procesar-compra
     */
    procesarCompra: async (req, res) => {
        try {
            const datosCompra = req.body;
            
            console.log('Datos recibidos para compra:', datosCompra);

            // Validar datos requeridos
            const errores = validarDatosCompra(datosCompra);
            if (errores.length > 0) {
                return res.status(400).json({
                    Success: false,
                    Mensaje: 'Datos incompletos o inválidos',
                    Errores: errores
                });
            }

            // Obtener productos del carrito del usuario
            const productosCarrito = await objCarrito.obtenerCarritoPorUsuario(datosCompra.usuario_id);
            
            if (!productosCarrito || productosCarrito.length === 0) {
                return res.status(400).json({
                    Success: false,
                    Mensaje: 'El carrito está vacío'
                });
            }

            // Convertir strings a enteros para tipo_pago y tipo_entrega
            const tipoPago = convertirTipoPago(datosCompra.formaPago);
            const tipoEntrega = convertirTipoEntrega(datosCompra.tipoEntrega);

            // Preparar datos para la compra
            const datosParaProcesar = {
                usuario_id: parseInt(datosCompra.usuario_id),
                tipo_pago: tipoPago,
                tipo_entrega: tipoEntrega,
                ciudad: datosCompra.ciudad || null,
                direccion: datosCompra.direccion || null,
                total_final: parseFloat(datosCompra.total)
            };

            console.log('Datos procesados:', datosParaProcesar);
            console.log('Productos del carrito:', productosCarrito);

            // Procesar compra múltiple
            const resultado = await objDetalleProductoCarrito.procesarCompraMultiple(datosParaProcesar, productosCarrito);

            if (resultado.success) {
                res.status(201).json({
                    Success: true,
                    Mensaje: resultado.mensaje,
                    Data: {
                        venta_id: resultado.venta_id,
                        total: resultado.total,
                        detalles_procesados: resultado.detalles_ids.length,
                        detalles_ids: resultado.detalles_ids
                    }
                });
            } else {
                res.status(500).json({
                    Success: false,
                    Mensaje: 'Error al procesar la compra: ' + resultado.error
                });
            }

        } catch (error) {
            console.error('Error en procesarCompra:', error);
            res.status(500).json({
                Success: false,
                Mensaje: 'Error interno del servidor: ' + error.message
            });
        }
    },

    /**
     * Obtener historial de compras de un usuario
     * GET /detalle-producto-carrito/historial/:usuario_id
     */
    obtenerHistorial: async (req, res) => {
        try {
            const usuarioId = parseInt(req.params.usuario_id);
            
            if (!usuarioId || isNaN(usuarioId)) {
                return res.status(400).json({
                    Success: false,
                    Mensaje: 'ID de usuario inválido'
                });
            }

            const historial = await objDetalleProductoCarrito.obtenerHistorialCompras(usuarioId);

            // Formatear datos para mejor presentación
            const historialFormateado = formatearHistorial(historial);

            res.json({
                Success: true,
                Data: historialFormateado,
                Total: historialFormateado.length
            });

        } catch (error) {
            console.error('Error en obtenerHistorial:', error);
            res.status(500).json({
                Success: false,
                Mensaje: 'Error al obtener historial: ' + error.message
            });
        }
    },

    /**
     * Obtener detalle específico de una compra
     * GET /detalle-producto-carrito/detalle/:detalle_id
     */
    obtenerDetalleCompra: async (req, res) => {
        try {
            const detalleId = parseInt(req.params.detalle_id);
            
            if (!detalleId || isNaN(detalleId)) {
                return res.status(400).json({
                    Success: false,
                    Mensaje: 'ID de detalle inválido'
                });
            }

            const detalle = await objDetalleProductoCarrito.obtenerDetalleCompra(detalleId);

            if (!detalle) {
                return res.status(404).json({
                    Success: false,
                    Mensaje: 'Detalle de compra no encontrado'
                });
            }

            // Formatear datos
            const detalleFormateado = formatearDetalleCompra(detalle);

            res.json({
                Success: true,
                Data: detalleFormateado
            });

        } catch (error) {
            console.error('Error en obtenerDetalleCompra:', error);
            res.status(500).json({
                Success: false,
                Mensaje: 'Error al obtener detalle: ' + error.message
            });
        }
    },

    /**
     * Obtener estadísticas de ventas
     * GET /detalle-producto-carrito/estadisticas
     */
    obtenerEstadisticas: async (req, res) => {
        try {
            const estadisticasPago = await objDetalleProductoCarrito.obtenerEstadisticasTipoPago();
            const estadisticasEntrega = await objDetalleProductoCarrito.obtenerEstadisticasTipoEntrega();

            // Formatear estadísticas
            const estadisticasPagoFormateadas = formatearEstadisticasPago(estadisticasPago);
            const estadisticasEntregaFormateadas = formatearEstadisticasEntrega(estadisticasEntrega);

            res.json({
                Success: true,
                Data: {
                    tipos_pago: estadisticasPagoFormateadas,
                    tipos_entrega: estadisticasEntregaFormateadas
                }
            });

        } catch (error) {
            console.error('Error en obtenerEstadisticas:', error);
            res.status(500).json({
                Success: false,
                Mensaje: 'Error al obtener estadísticas: ' + error.message
            });
        }
    },

    /**
     * Obtener todas las compras (para admin)
     * GET /detalle-producto-carrito/todas
     */
    obtenerTodasLasCompras: async (req, res) => {
        try {
            const compras = await objDetalleProductoCarrito.obtenerTodasLasCompras();
            const comprasFormateadas = formatearHistorial(compras);

            res.json({
                Success: true,
                Data: comprasFormateadas,
                Total: comprasFormateadas.length
            });

        } catch (error) {
            console.error('Error en obtenerTodasLasCompras:', error);
            res.status(500).json({
                Success: false,
                Mensaje: 'Error al obtener compras: ' + error.message
            });
        }
    }
};

/**
 * Funciones auxiliares
 */

function validarDatosCompra(datos) {
    const errores = [];

    if (!datos.usuario_id) {
        errores.push('ID de usuario es requerido');
    }

    if (!datos.tipoEntrega) {
        errores.push('Tipo de entrega es requerido');
    }

    if (!datos.formaPago) {
        errores.push('Forma de pago es requerida');
    }

    if (!datos.total || isNaN(parseFloat(datos.total))) {
        errores.push('Total inválido');
    }

    // Validaciones específicas para entrega a domicilio
    if (datos.tipoEntrega === 'domicilio') {
        if (!datos.ciudad) {
            errores.push('Ciudad es requerida para entrega a domicilio');
        }
        if (!datos.direccion) {
            errores.push('Dirección es requerida para entrega a domicilio');
        }
    }

    return errores;
}

function convertirTipoPago(formaPago) {
    switch (formaPago) {
        case 'efectivo':
            return 1;
        case 'qr':
            return 2;
        default:
            throw new Error('Forma de pago inválida');
    }
}

function convertirTipoEntrega(tipoEntrega) {
    switch (tipoEntrega) {
        case 'domicilio':
            return 1;
        case 'sucursal':
            return 2;
        default:
            throw new Error('Tipo de entrega inválido');
    }
}

function formatearHistorial(historial) {
    return historial.map(item => ({
        detalle_id: item.detalle_producto_carrito_id,
        venta_id: item.venta_id,
        fecha_compra: item.fecha_venta,
        producto: {
            id: item.producto_id,
            nombre: item.producto_nombre,
            precio: item.producto_precio,
            imagen: item.producto_imagen,
            cantidad: item.cantidad
        },
        total: parseFloat(item.total),
        tipo_pago: item.tipo_pago,
        tipo_pago_texto: obtenerTextoPago(item.tipo_pago),
        tipo_entrega: item.tipo_entrega,
        tipo_entrega_texto: obtenerTextoEntrega(item.tipo_entrega),
        ciudad: item.ciudad,
        direccion: item.direccion,
        estado: item.estado,
        usuario: {
            id: item.usuario_id,
            nombre: item.usuario_nombre,
            email: item.usuario_email
        }
    }));
}

function formatearDetalleCompra(detalle) {
    return {
        detalle_id: detalle.detalle_producto_carrito_id,
        venta_id: detalle.venta_id,
        fecha_compra: detalle.fecha_venta,
        usuario: {
            id: detalle.usuario_id,
            nombre: detalle.usuario_nombre,
            email: detalle.usuario_email
        },
        producto: {
            id: detalle.producto_id,
            nombre: detalle.producto_nombre,
            precio: detalle.producto_precio,
            imagen: detalle.producto_imagen,
            cantidad: detalle.cantidad
        },
        total: parseFloat(detalle.total),
        tipo_pago: detalle.tipo_pago,
        tipo_pago_texto: obtenerTextoPago(detalle.tipo_pago),
        tipo_entrega: detalle.tipo_entrega,
        tipo_entrega_texto: obtenerTextoEntrega(detalle.tipo_entrega),
        ciudad: detalle.ciudad,
        direccion: detalle.direccion,
        estado: detalle.estado
    };
}

function formatearEstadisticasPago(estadisticas) {
    return estadisticas.map(stat => ({
        tipo: stat.tipo_pago,
        tipo_texto: obtenerTextoPago(stat.tipo_pago),
        cantidad_compras: parseInt(stat.cantidad_compras),
        total_ventas: parseFloat(stat.total_ventas),
        promedio_venta: parseFloat(stat.promedio_venta)
    }));
}

function formatearEstadisticasEntrega(estadisticas) {
    return estadisticas.map(stat => ({
        tipo: stat.tipo_entrega,
        tipo_texto: obtenerTextoEntrega(stat.tipo_entrega),
        cantidad_entregas: parseInt(stat.cantidad_entregas),
        total_ventas: parseFloat(stat.total_ventas),
        promedio_venta: parseFloat(stat.promedio_venta)
    }));
}

function obtenerTextoPago(tipo) {
    switch (parseInt(tipo)) {
        case 1:
            return 'Efectivo';
        case 2:
            return 'Código QR';
        default:
            return 'Desconocido';
    }
}

function obtenerTextoEntrega(tipo) {
    switch (parseInt(tipo)) {
        case 1:
            return 'Entrega a Domicilio';
        case 2:
            return 'Recoger en Sucursal';
        default:
            return 'Desconocido';
    }
}