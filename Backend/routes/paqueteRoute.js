const express = require('express');
const router = express.Router();
const paqueteController = require('../controllers/paqueteController');

router.get('/obtenerPaquetes', paqueteController.obtenerPaquetes);
router.post('/guardarPaquete', paqueteController.guardarPaquete);
router.get('/obtenerPaqueteCompleto/:id', paqueteController.obtenerPaqueteCompleto);
router.put('/guardarPaquete/:id', paqueteController.guardarPaquete);
router.delete('/eliminarPaquete/:id', paqueteController.eliminarPaquete);
router.patch('/cambiarEstadoPaquete/:id', paqueteController.cambiarEstadoPaquete);
router.get('/obtenerServiciosDelPaquete/:id', paqueteController.obtenerServiciosDelPaquete);
router.get('/obtenerServiciosDisponibles', paqueteController.obtenerServiciosDisponibles);

module.exports = router;