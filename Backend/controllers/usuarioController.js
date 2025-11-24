

const path = require('path');
const usuarioModel = require('../models/usuarioModel');
const objUsuarioModel = new usuarioModel();

module.exports = {
    obtenerUsuarios : (req, res) => {
        objUsuarioModel.obtenerUsuarios().then(function (data) {
            res.type('json');
            res.send({ "Success" : true, "Data" : data } );
        }).catch(function (error) {
            res.type('json');
            res.send({ "Success" : false, "Mensaje" : error.message } );
        });    
    },
    
    obtenerUsuarioPorId : (req, res) => {
        const usuarioId = req.params.id;
        objUsuarioModel.obtenerUsuarioPorId(usuarioId).then(function (data) {
            res.type('json');
            res.send({ "Success" : true, "Data" : data } );
        }).catch(function (error) {
            res.type('json');
            res.send({ "Success" : false, "Mensaje" : error.message } );
        });    
    },
    
    obtenerRoles : (req, res) => {
        objUsuarioModel.obtenerRoles().then(function (data) {
            res.type('json');
            res.send({ "Success" : true, "Data" : data } );
        }).catch(function (error) {
            res.type('json');
            res.send({ "Success" : false, "Mensaje" : error.message } );
        });    
    },
    
    GuardarUsuario: async (req, res) => {
        var data = { 
            usuario_id: req.body.usuario_id, 
            nombre: req.body.nombre, 
            apellido: req.body.apellido, 
            email: req.body.email, 
            contrasena: req.body.contrasena,
            rol_id: req.body.rol_id,
            activo: req.body.activo || true
        };

        try {
            if (data.usuario_id == 0 || !data.usuario_id) {
                // Validar que el email no exista ya
                const existe = await objUsuarioModel.existeEmail(data.email);
                if (parseInt(existe[0].count) > 0) {
                    res.type('json');
                    return res.send({ "Success": false, "Mensaje": "Ya existe un usuario con este correo electrónico." });
                }

                const result = await objUsuarioModel.guardarUsuario(data);
                res.type('json');
                res.send({ "Success": true, "Data": result.usuario_id });
            } else {
                await objUsuarioModel.modificarUsuario(data);
                res.type('json');
                res.send({ "Success": true });
            }
        } catch (error) {
            res.type('json');
            res.send({ "Success": false, "Mensaje": error.message });
        }
    },
    
    
    EliminarUsuario : (req, res) => {
        var data = { usuario_id: req.body.usuario_id }
        objUsuarioModel.eliminarUsuario(data).then(function() {
            res.type('json');
            res.send({ "Success" : true } );
        }).catch(function (error) {
            res.type('json');
            res.send({ "Success" : false, "Mensaje" : error.message } );
        });                
    },
    
    // Método para login 
   Login : (req, res) => {
    const { email, contrasena } = req.body;
    
    // Validar que los campos no estén vacíos
    if (!email || !contrasena) {
        res.type('json');
        res.send({ "Success" : false, "Mensaje" : "Email y contraseña son requeridos" } );
        return;
    }
    
    objUsuarioModel.validarLogin(email, contrasena).then(function (data) {
        if (data.length > 0) {
            const usuario = data[0];
            
            // Como ya filtramos en SQL solo usuarios activos (activo = 1), 
            // no necesitamos validar aquí, pero podemos agregar log para debug
            console.log("Usuario logueado:", usuario.nombre, usuario.apellido);
            
            res.type('json');
            res.send({ "Success" : true, "Data" : usuario } );
        } else {
            res.type('json');
            res.send({ "Success" : false, "Mensaje" : "Credenciales incorrectas o usuario inactivo" } );
        }
    }).catch(function (error) {
        console.error("Error en login:", error);
        res.type('json');
        res.send({ "Success" : false, "Mensaje" : "Error interno del servidor" } );
    });    
}
}