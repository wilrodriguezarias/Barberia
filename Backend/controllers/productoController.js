const path = require('path');
const fs = require('fs');
const productoModel = require('../models/productoModel');
const objProductoModel = new productoModel();

module.exports = {
    obtenerProductos: (req, res) => {
        objProductoModel.obtenerProductos().then(function (productos) {
            // Agregar URL completa para cada imagen
            const productosConURL = productos.map(producto => {
                if (producto.imagen) {
                    producto.imagen_url = `http://localhost:2288/${producto.imagen}`;
                } else {
                    producto.imagen_url = null;
                }
                return producto;
            });
            
            res.type('json');
            res.send({ "Success": true, "Data": productosConURL });
        }).catch(function (error) {
            console.error('Error al obtener productos:', error);
            res.type('json');
            res.send({ "Success": false, "Mensaje": error.message });
        });
    },
    
    GuardarProducto: (req, res) => {
        var data = {
            producto_id: req.body.producto_id,
            nombre: req.body.nombre,
            precio: req.body.precio,
            stock: req.body.stock,
            imagen: req.body.imagen
        };
        
        if (data.producto_id == 0) {
            objProductoModel.guardarProducto(data).then(data => {
                res.type('json');
                res.send({ "Success": true, "Data": data.producto_id });
            }).catch(function (error) {
                console.error('Error al guardar producto:', error);
                res.type('json');
                res.send({ "Success": false, "Mensaje": error.message });
            });
        } else {
            objProductoModel.modificarProducto(data).then(function () {
                res.type('json');
                res.send({ "Success": true });
            }).catch(function (error) {
                console.error('Error al modificar producto:', error);
                res.type('json');
                res.send({ "Success": false, "Mensaje": error.message });
            });
        }
    },
    
    EliminarProducto: (req, res) => {
        const producto_id = parseInt(req.body.producto_id);

        console.log('Body recibido:', req.body);
        console.log('Eliminando producto ID:', producto_id);

        if (!producto_id || isNaN(producto_id)) {
            return res.type('json').send({ 
                "Success": false, 
                "Mensaje": "ID de producto requerido o inválido" 
            });
        }

        var data = { producto_id: producto_id };
        objProductoModel.eliminarProducto(data).then(function () {
            console.log('Producto eliminado exitosamente');
            res.type('json');
            res.send({ "Success": true });
        }).catch(function (error) {
            console.error('Error al eliminar producto:', error);
            res.type('json');
            res.send({ "Success": false, "Mensaje": "Error al eliminar: " + error.message });
        });
    }



}