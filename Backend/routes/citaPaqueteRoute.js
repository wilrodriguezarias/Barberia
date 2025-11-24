const express = require('express');
const router = express.Router();
const CitaPaqueteController = require('../controllers/citaPaqueteController');

router.post('/registrar', CitaPaqueteController.registrarCitaPaquete);
router.get('/cliente/:clienteId', CitaPaqueteController.obtenerCitasPaqueteCliente);
router.get('/disponibilidad/:fecha/:hora/:paqueteId', CitaPaqueteController.verificarDisponibilidadPaquete);
router.put('/:citaId/cancelar', CitaPaqueteController.cancelarCitaPaquete);
router.get('/paquete/:paqueteId/servicios', CitaPaqueteController.obtenerServiciosPaquete);
router.get('/todas', CitaPaqueteController.obtenerTodasLasCitasPaquete);
router.get('/fecha/:fecha', CitaPaqueteController.obtenerCitasPaquetePorFecha);
router.put('/:citaId/estado', CitaPaqueteController.actualizarEstadoCitaPaquete);
router.get('/estadisticas', CitaPaqueteController.obtenerEstadisticasCitasPaquete);
router.get('/:citaId', CitaPaqueteController.obtenerCitaPaquetePorId);

module.exports = router;