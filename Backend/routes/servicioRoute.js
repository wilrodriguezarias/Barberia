const express = require('express');
const router = express.Router();
const servicioController = require('../controllers/servicioController');

router.get('/obtenerServicios', servicioController.obtenerServicios);
router.get('/obtenerServicio/:id', servicioController.obtenerServicioPorId);
router.post('/guardarServicio', servicioController.guardarServicio);
router.post('/eliminarServicio', servicioController.eliminarServicio);
router.post('/alternarEstado', servicioController.alternarEstadoServicio);


module.exports = router;
