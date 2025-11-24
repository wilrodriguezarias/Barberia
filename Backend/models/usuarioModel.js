const dao = require('./dao');
const objDao = new dao();

class usuarioModel {
    constructor () {}
    
    obtenerUsuarios() {
        var sql = "SELECT u.usuario_id, u.nombre, u.apellido, u.email, u.contrasena, u.rol_id, r.nombre_rol, u.activo, u.fecha_creacion FROM usuario u INNER JOIN roles r ON u.rol_id = r.rol_id ORDER BY u.usuario_id";
        return objDao.consultar(sql);
    }
    
    obtenerUsuarioPorId(usuarioId) {
        var sql = "SELECT * FROM usuario WHERE usuario_id = $1";
        var params = [usuarioId];
        return objDao.consultar(sql, params);
    }
    
    obtenerRoles() {
        var sql = "SELECT * FROM roles ORDER BY rol_id";
        return objDao.consultar(sql);
    }

    existeEmail(email) {
        var sql = "SELECT COUNT(*) FROM usuario WHERE email = $1";
        var params = [email];
        return objDao.consultar(sql, params);
    }

    
    guardarUsuario(data) {
        var sql = "INSERT INTO usuario(nombre, apellido, email, contrasena, rol_id, activo, fecha_creacion) VALUES($1, $2, $3, $4, $5, $6, NOW()) RETURNING usuario_id";
        var params = [data.nombre, data.apellido, data.email, data.contrasena, data.rol_id, data.activo];
        return objDao.insertar(sql, params);
    }
    
    modificarUsuario(data) {
        var sql = "UPDATE usuario SET nombre=$1, apellido=$2, email=$3, contrasena=$4, rol_id=$5, activo=$6 WHERE usuario_id=$7";
        var params = [data.nombre, data.apellido, data.email, data.contrasena, data.rol_id, data.activo, data.usuario_id];
        return objDao.ejecutar(sql, params);
    }
    
    eliminarUsuario(data) {
        var sql = "DELETE FROM usuario WHERE usuario_id=$1";
        var params = [data.usuario_id];
        return objDao.ejecutar(sql, params);
    }
    
    // Método para login (opcional)
    validarLogin(email, contrasena) {
        var sql = "SELECT u.usuario_id, u.nombre, u.apellido, u.email, u.rol_id, r.nombre_rol, u.activo FROM usuario u INNER JOIN roles r ON u.rol_id = r.rol_id WHERE u.email = $1 AND u.contrasena = $2 AND u.activo = 1";
        var params = [email, contrasena];
        return objDao.consultar(sql, params);
    }
}

module.exports = usuarioModel;