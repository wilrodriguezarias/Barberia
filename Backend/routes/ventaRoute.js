// routes/ventaRoute.js
const express = require('express');
const router = express.Router();
const ventaController = require('../controllers/ventaController');

router.get('/todas', ventaController.obtenerTodas);
router.put('/anular/:id', ventaController.anularVenta);
router.get('/anuladas', ventaController.obtenerVentasAnuladas);
router.get('/ventaid/:id', ventaController.obtenerPorId);

module.exports = router;