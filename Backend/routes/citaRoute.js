const express = require('express');
const router = express.Router();

const CitaController = require('../controllers/citaController');

router.post('/registrar', CitaController.crearCita);
router.get('/todas', CitaController.obtenerTodasLasCitas);
router.get('/cita/:id', CitaController.obtenerCitaPorId);
router.get('/cliente/:clienteId', CitaController.obtenerCitasCliente);
router.put('/:id/estado', CitaController.actualizarEstadoCita);
router.delete('/:id', CitaController.cancelarCita);
router.get('/disponibilidad/:fecha/:hora/:servicio_id', CitaController.verificarDisponibilidad);

module.exports = router;
