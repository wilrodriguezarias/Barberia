// routes/detalleProductoCarritoRoute.js
const express = require('express');
const router = express.Router();
const controller = require('../controllers/detalleProductoCarritoController');

// Procesar compra desde pasarela de pago
router.post('/procesar-compra', controller.procesarCompra);

// Obtener historial de compras por usuario
router.get('/historial/:usuario_id', controller.obtenerHistorial);

// Obtener detalle específico de compra
router.get('/detalle/:detalle_id', controller.obtenerDetalleCompra);

// Obtener estadísticas de ventas
router.get('/estadisticas', controller.obtenerEstadisticas);

// Obtener todas las compras (para admin)
router.get('/todas', controller.obtenerTodasLasCompras);

module.exports = router;