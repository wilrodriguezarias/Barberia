const carritoModel = require('../models/carritoModel');
const productoModel = require('../models/productoModel'); // Agregar esta línea
const objCarrito = new carritoModel();
const objProducto = new productoModel(); // Agregar esta línea

module.exports = {
    // Obtener carrito de un usuario
    obtenerCarrito: (req, res) => {
        const usuario_id = parseInt(req.params.usuario_id);
        if (!usuario_id) return res.status(400).json({ Success: false, Mensaje: "ID de usuario requerido" });

        objCarrito.obtenerCarritoPorUsuario(usuario_id)
            .then(data => res.json({ Success: true, Data: data }))
            .catch(err => res.json({ Success: false, Mensaje: err.message }));
    },

    // Agregar producto al carrito
    agregarProducto: async (req, res) => {
        try {
            const { usuario_id, producto_id, cantidad } = req.body;
            
            console.log('Datos recibidos:', { usuario_id, producto_id, cantidad });
            
            if (!usuario_id || !producto_id || !cantidad) {
                return res.status(400).json({ 
                    Success: false, 
                    Mensaje: "Datos incompletos" 
                });
            }

            // Verificar stock disponible
            const producto = await objProducto.obtenerProductoPorId(producto_id);
            console.log('Producto encontrado:', producto);
            
            if (!producto) {
                return res.json({ 
                    Success: false, 
                    Mensaje: "Producto no encontrado" 
                });
            }

            console.log('Stock del producto:', producto.stock, 'Cantidad solicitada:', cantidad);
            
            // Verificar si hay stock suficiente
            if (parseInt(producto.stock) < parseInt(cantidad)) {
                return res.json({ 
                    Success: false, 
                    Mensaje: `Solo hay ${producto.stock} unidades disponibles` 
                });
            }

            // Agregar al carrito
            await objCarrito.agregarProductoAlCarrito({
                usuario_id: parseInt(usuario_id),
                producto_id: parseInt(producto_id),
                cantidad: parseInt(cantidad)
            });

            res.json({ 
                Success: true, 
                Mensaje: "Producto agregado al carrito" 
            });
        } catch (error) {
            console.error('Error al agregar producto:', error);
            res.json({ 
                Success: false, 
                Mensaje: error.message 
            });
        }
    }, // <-- FALTABA ESTA COMA

    // Cambiar cantidad
    cambiarCantidad: async (req, res) => {
        try {
            const { usuario_id, producto_id, cantidad } = req.body;
            if (!usuario_id || !producto_id || cantidad == null) {
                return res.status(400).json({ Success: false, Mensaje: "Datos incompletos" });
            }

            // Verificar stock antes de actualizar
            const producto = await objProducto.obtenerProductoPorId(producto_id);
            if (producto && parseInt(producto.stock) < parseInt(cantidad)) {
                return res.json({ 
                    Success: false, 
                    Mensaje: `Solo hay ${producto.stock} unidades disponibles` 
                });
            }

            await objCarrito.actualizarCantidad({ usuario_id, producto_id, cantidad });
            res.json({ Success: true, Mensaje: "Cantidad actualizada" });
        } catch (error) {
            res.json({ Success: false, Mensaje: error.message });
        }
    },

    // Eliminar producto
    eliminarProducto: async (req, res) => {
        try {
            const { usuario_id, producto_id } = req.body;
            if (!usuario_id || !producto_id) {
                return res.status(400).json({ Success: false, Mensaje: "Datos incompletos" });
            }

            await objCarrito.eliminarProducto({ usuario_id, producto_id });
            res.json({ Success: true, Mensaje: "Producto eliminado del carrito" });
        } catch (error) {
            res.json({ Success: false, Mensaje: error.message });
        }
    },

    // Vaciar carrito completo
    vaciarCarrito: async (req, res) => {
        try {
            const { usuario_id } = req.params;
            
            if (!usuario_id) {
                return res.status(400).json({ Success: false, Mensaje: "ID de usuario requerido" });
            }

            await objCarrito.vaciarCarrito(usuario_id);
            res.json({ Success: true, Mensaje: "Carrito vaciado correctamente" }); // <-- FALTABA ESTA RESPUESTA
        } catch (error) {
            res.json({ Success: false, Mensaje: error.message });
        }
    }
};