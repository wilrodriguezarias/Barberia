// routes/carritoRoute.js
const express = require('express');
const router = express.Router();
const carritoController = require('../controllers/carritoController');
router.get('/obtenerPorUsuario/:usuario_id', carritoController.obtenerCarrito);
router.post('/agregar', carritoController.agregarProducto);
router.put('/cambiar-cantidad', carritoController.cambiarCantidad);
router.delete('/eliminar', carritoController.eliminarProducto);
router.delete('/vaciar/:usuario_id', carritoController.vaciarCarrito);

module.exports = router;
