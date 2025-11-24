const express = require('express');
const router = express.Router();
const controller = require('../controllers/usuarioController');

router.get('/obtenerUsuarios', controller.obtenerUsuarios);
router.get('/obtenerUsuarioPorId', controller.obtenerUsuarioPorId);
router.get('/obtenerRoles', controller.obtenerRoles);
router.post('/GuardarUsuario', controller.GuardarUsuario);
router.post('/EliminarUsuario', controller.EliminarUsuario);
router.post('/Login', controller.Login);

module.exports = router;