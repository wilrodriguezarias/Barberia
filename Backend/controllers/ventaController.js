// controllers/ventaController.js
const VentaModel = require('../models/ventaModel');

class VentaController {

    static async obtenerTodas(req, res) {
        try {
            const resultado = await VentaModel.obtenerTodas();
            res.status(resultado.Success ? 200 : 500).json(resultado);
        } catch (error) {
            console.error('Error al obtener todas las ventas:', error);
            res.status(500).json({ Success: false, Data: null, Mensaje: error.message });
        }
    }

    
    static async obtenerVentasAnuladas(req, res) {
        try {
            const resultado = await VentaModel.obtenerVentasAnuladas();
            res.status(resultado.Success ? 200 : 500).json(resultado);
        } catch (error) {
            console.error('Error al obtener ventas anuladas:', error);
            res.status(500).json({ Success: false, Data: null, Mensaje: error.message });
        }
    }

    static async anularVenta(req, res) {
        try {
            const { id } = req.params;
            const idNumerico = parseInt(id, 10);

            if (isNaN(idNumerico) || idNumerico <= 0) {
                return res.status(400).json({ 
                    Success: false, 
                    Data: null,
                    Mensaje: 'El ID de la venta debe ser un número válido mayor a 0.' 
                });
            }

            const resultado = await VentaModel.anular(idNumerico);
            
            // Determinar el código de estado apropiado
            let statusCode = 200;
            if (!resultado.Success) {
                statusCode = resultado.Mensaje.includes('no existe') ? 404 : 400;
            }

            res.status(statusCode).json(resultado);

        } catch (error) {
            console.error('Error en el controlador al anular venta:', error);
            res.status(500).json({ 
                Success: false, 
                Data: null, 
                Mensaje: `Error interno del servidor: ${error.message}` 
            });
        }
    }


    static async obtenerPorId(req, res) {
        try {
            const { id } = req.params;
            const idNumerico = parseInt(id, 10);

            if (isNaN(idNumerico) || idNumerico <= 0) {
                return res.status(400).json({ 
                    Success: false, 
                    Data: null,
                    Mensaje: 'El ID de la venta debe ser un número válido mayor a 0.' 
                });
            }

            const resultado = await VentaModel.obtenerPorId(idNumerico);
            
            // Determinar el código de estado apropiado
            const statusCode = resultado.Success ? 200 : 404;
            res.status(statusCode).json(resultado);

        } catch (error) {
            console.error('Error en el controlador al obtener venta por ID:', error);
            res.status(500).json({ 
                Success: false, 
                Data: null, 
                Mensaje: `Error interno del servidor: ${error.message}` 
            });
        }
    }


}

module.exports = VentaController;