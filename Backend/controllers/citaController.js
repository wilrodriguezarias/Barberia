const CitaModel = require('../models/citaModel');

class CitaController {
    static async crearCita(req, res) {
        try {
            const { cliente_id, date, hora, servicio_id, paquete_id, total } = req.body;
            if (!cliente_id || !date || !hora) return res.status(400).json({ Success: false, Mensaje: 'Faltan campos obligatorios: cliente_id, date, hora' });
            if (!total || total <= 0) return res.status(400).json({ Success: false, Mensaje: 'El total debe ser mayor a 0' });
            let tipo, datoDetalle;
            if (paquete_id && !servicio_id) tipo = 'paquete', datoDetalle = { tipo, paquete_id, servicio_id: null, total, estado: 1 };
            else if (servicio_id && !paquete_id) tipo = 'servicio', datoDetalle = { tipo, servicio_id, paquete_id: null, total, estado: 1 };
            else return res.status(400).json({ Success: false, Mensaje: 'Debe especificar SOLO servicio_id O paquete_id, no ambos' });
            const disponibilidad = await CitaModel.verificarDisponibilidad(date, hora);
            if (!disponibilidad.Success || !disponibilidad.Data.disponible) return res.status(409).json({ Success: false, Mensaje: 'El horario seleccionado no está disponible' });
            const datoCita = { cliente_id, date, hora, estado: 1 };
            const resultado = await CitaModel.crearCita(datoCita, datoDetalle);
            res.status(resultado.Success ? 201 : 500).json(resultado);
        } catch (error) {
            console.error('Error en crearCita controller:', error);
            res.status(500).json({ Success: false, Data: null, Mensaje: 'Error interno del servidor: ' + error.message });
        }
    }

    static async obtenerTodasLasCitas(req, res) {
        try {
            const resultado = await CitaModel.obtenerTodasLasCitas();
            res.status(resultado.Success ? 200 : 500).json(resultado);
        } catch (error) {
            console.error('Error en obtenerTodasLasCitas controller:', error);
            res.status(500).json({ Success: false, Data: null, Mensaje: 'Error interno del servidor: ' + error.message });
        }
    }

    static async obtenerCitaPorId(req, res) {
        try {
            const { id } = req.params;
            if (!id || isNaN(id)) return res.status(400).json({ Success: false, Mensaje: 'ID de cita inválido' });
            const resultado = await CitaModel.obtenerCitaPorId(parseInt(id));
            res.status(resultado.Success ? 200 : 404).json(resultado);
        } catch (error) {
            console.error('Error en obtenerCitaPorId controller:', error);
            res.status(500).json({ Success: false, Data: null, Mensaje: 'Error interno del servidor: ' + error.message });
        }
    }

    static async obtenerCitasCliente(req, res) {
        try {
            const { clienteId } = req.params;
            if (!clienteId || isNaN(clienteId)) return res.status(400).json({ Success: false, Mensaje: 'ID de cliente inválido' });
            const resultado = await CitaModel.obtenerCitasCliente(parseInt(clienteId));
            res.status(resultado.Success ? 200 : 500).json(resultado);
        } catch (error) {
            console.error('Error en obtenerCitasCliente controller:', error);
            res.status(500).json({ Success: false, Data: null, Mensaje: 'Error interno del servidor: ' + error.message });
        }
    }

    static async actualizarEstadoCita(req, res) {
        try {
            const { id } = req.params;
            const { estado } = req.body;
            if (!id || isNaN(id)) return res.status(400).json({ Success: false, Mensaje: 'ID de cita inválido' });
            if (![1, 0, -1].includes(parseInt(estado))) return res.status(400).json({ Success: false, Mensaje: 'Estado inválido. Debe ser: 1 (Pendiente), 0 (Completada) o -1 (Cancelada)' });
            const resultado = await CitaModel.actualizarEstadoCita(parseInt(id), parseInt(estado));
            res.status(resultado.Success ? 200 : 404).json(resultado);
        } catch (error) {
            console.error('Error en actualizarEstadoCita controller:', error);
            res.status(500).json({ Success: false, Data: null, Mensaje: 'Error interno del servidor: ' + error.message });
        }
    }

    static async cancelarCita(req, res) {
        try {
            const { id } = req.params;
            if (!id || isNaN(id)) return res.status(400).json({ Success: false, Mensaje: 'ID de cita inválido' });
            const resultado = await CitaModel.cancelarCita(parseInt(id));
            res.status(resultado.Success ? 200 : 404).json(resultado);
        } catch (error) {
            console.error('Error en cancelarCita controller:', error);
            res.status(500).json({ Success: false, Data: null, Mensaje: 'Error interno del servidor: ' + error.message });
        }
    }

    static async verificarDisponibilidad(req, res) {
        try {
            const { fecha, hora, servicio_id } = req.params;

            if (!fecha || !hora || !servicio_id) {
                return res.status(400).json({
                    Success: false,
                    Mensaje: 'Faltan parámetros: fecha, hora y servicio_id son requeridos'
                });
            }

            const resultado = await CitaModel.verificarDisponibilidad(fecha, hora, parseInt(servicio_id));

            res.status(resultado.Success ? 200 : 500).json(resultado);
        } catch (error) {
            console.error('Error en verificarDisponibilidad controller:', error);
            res.status(500).json({
                Success: false,
                Data: null,
                Mensaje: 'Error interno del servidor: ' + error.message
            });
        }
    }

}

module.exports = CitaController;
