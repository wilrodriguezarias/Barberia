const dao = require('./dao');
const objDao = new dao();

class productoModel {
    constructor() {}
    
    obtenerProductos() {
        var sql = "SELECT producto_id, nombre, precio, stock, imagen FROM producto ORDER BY nombre";
        return objDao.consultar(sql);
    }
    
    obtenerProductoPorId(producto_id) {
        var sql = "SELECT producto_id, nombre, precio, stock, imagen FROM producto WHERE producto_id = $1";
        var params = [producto_id];
        return objDao.consultar(sql, params).then(data => data[0] || null);
    }
    
    guardarProducto(data) {
        var sql = "INSERT INTO producto(nombre, precio, stock, imagen) " +
            " VALUES($1,$2,$3,$4) RETURNING producto_id";
        var params = [data.nombre, data.precio, data.stock, data.imagen];
        return objDao.insertar(sql, params);
    }
    
    modificarProducto(data) {
        var sql = "UPDATE producto SET nombre=$1, precio=$2, stock=$3, imagen=$4 WHERE producto_id=$5";
        var params = [data.nombre, data.precio, data.stock, data.imagen, data.producto_id];
        return objDao.ejecutar(sql, params);
    }
    
    eliminarProducto(data) {
        var sql = "DELETE FROM producto WHERE producto_id=$1";
        var params = [data.producto_id];
        return objDao.ejecutar(sql, params);
    }
}

module.exports = productoModel;