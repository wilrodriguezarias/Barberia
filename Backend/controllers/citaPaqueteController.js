// controllers/citaPaqueteController.js - Controlador para manejo de citas de paquetes
const CitaPaqueteModel = require('../models/citaPaqueteModel');

class CitaPaqueteController {
    
    /**
     * Registrar una nueva cita de paquete
     * POST /cita-paquete/registrar
     */
    static async registrarCitaPaquete(req, res) {
        try {
            console.log('=== DATOS RECIBIDOS PARA CITA PAQUETE ===');
            console.log('Body:', req.body);
            
            const { cliente_id, paquete_id, fecha, hora, total } = req.body;
            
            // Validaciones básicas
            if (!cliente_id || !paquete_id || !fecha || !hora) {
                return res.status(400).json({
                    Success: false,
                    Data: null,
                    Mensaje: 'Faltan campos obligatorios: cliente_id, paquete_id, fecha, hora'
                });
            }
            
            // Validar tipos de datos
            if (isNaN(cliente_id) || isNaN(paquete_id)) {
                return res.status(400).json({
                    Success: false,
                    Data: null,
                    Mensaje: 'cliente_id y paquete_id deben ser números válidos'
                });
            }
            
            // Validar formato de fecha (YYYY-MM-DD)
            const fechaRegex = /^\d{4}-\d{2}-\d{2}$/;
            if (!fechaRegex.test(fecha)) {
                return res.status(400).json({
                    Success: false,
                    Data: null,
                    Mensaje: 'Formato de fecha inválido. Use YYYY-MM-DD'
                });
            }
            
            // Validar formato de hora (HH:MM)
            const horaRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
            if (!horaRegex.test(hora)) {
                return res.status(400).json({
                    Success: false,
                    Data: null,
                    Mensaje: 'Formato de hora inválido. Use HH:MM'
                });
            }
            
            // Validar que la fecha no sea en el pasado
            const fechaCita = new Date(fecha);
            const fechaHoy = new Date();
            fechaHoy.setHours(0, 0, 0, 0);
            
            if (fechaCita < fechaHoy) {
                return res.status(400).json({
                    Success: false,
                    Data: null,
                    Mensaje: 'No se pueden agendar citas en fechas pasadas'
                });
            }
            
            // Verificar disponibilidad específica para paquetes
            const disponibilidad = await CitaPaqueteModel.verificarDisponibilidadPaquete(
                fecha, 
                hora, 
                parseInt(paquete_id)
            );
            
            if (!disponibilidad.Data.disponible) {
                return res.status(409).json({
                    Success: false,
                    Data: disponibilidad.Data,
                    Mensaje: 'El horario seleccionado no está disponible para este paquete'
                });
            }
            
            // Preparar datos para la cita
            const datoCita = {
                cliente_id: parseInt(cliente_id),
                date: fecha,
                estado: 1, // Pendiente
                hora: hora
            };
            
            // Preparar datos para el paquete
            const datoPaquete = {
                paquete_id: parseInt(paquete_id),
                total: parseFloat(total) || 0
            };
            
            console.log('Datos cita:', datoCita);
            console.log('Datos paquete:', datoPaquete);
            
            // Crear la cita de paquete
            const resultado = await CitaPaqueteModel.crearCitaPaquete(datoCita, datoPaquete);
            console.log('Resultado:', resultado);
            
            if (resultado.Success) {
                return res.status(201).json(resultado);
            } else {
                return res.status(500).json(resultado);
            }
            
        } catch (error) {
            console.error('Error en registrarCitaPaquete:', error);
            return res.status(500).json({
                Success: false,
                Data: null,
                Mensaje: 'Error interno del servidor: ' + error.message
            });
        }
    }
    
    /**
     * Obtener citas de paquetes de un cliente específico
     * GET /cita-paquete/cliente/:clienteId
     */
    static async obtenerCitasPaqueteCliente(req, res) {
        try {
            const { clienteId } = req.params;
            
            if (!clienteId || isNaN(clienteId)) {
                return res.status(400).json({
                    Success: false,
                    Data: null,
                    Mensaje: 'ID de cliente inválido'
                });
            }
            
            const resultado = await CitaPaqueteModel.obtenerCitasPaqueteCliente(parseInt(clienteId));
            
            if (resultado.Success) {
                return res.status(200).json(resultado);
            } else {
                return res.status(500).json(resultado);
            }
            
        } catch (error) {
            console.error('Error en obtenerCitasPaqueteCliente:', error);
            return res.status(500).json({
                Success: false,
                Data: null,
                Mensaje: 'Error interno del servidor: ' + error.message
            });
        }
    }
    
    /**
     * Obtener una cita de paquete específica por ID
     * GET /cita-paquete/:citaId
     */
    static async obtenerCitaPaquetePorId(req, res) {
        try {
            const { citaId } = req.params;
            
            if (!citaId || isNaN(citaId)) {
                return res.status(400).json({
                    Success: false,
                    Data: null,
                    Mensaje: 'ID de cita inválido'
                });
            }
            
            const resultado = await CitaPaqueteModel.obtenerCitaPaquetePorId(parseInt(citaId));
            
            if (resultado.Success) {
                return res.status(200).json(resultado);
            } else {
                return res.status(404).json(resultado);
            }
            
        } catch (error) {
            console.error('Error en obtenerCitaPaquetePorId:', error);
            return res.status(500).json({
                Success: false,
                Data: null,
                Mensaje: 'Error interno del servidor: ' + error.message
            });
        }
    }
    
    /**
     * Verificar disponibilidad para paquetes
     * GET /cita-paquete/disponibilidad/:fecha/:hora/:paqueteId
     */
    static async verificarDisponibilidadPaquete(req, res) {
        try {
            const { fecha, hora, paqueteId } = req.params;
            
            console.log('=== DEBUG CONTROLADOR DISPONIBILIDAD PAQUETE ===');
            console.log('Parámetros recibidos:', { fecha, hora, paqueteId });
            console.log('Tipo de paqueteId:', typeof paqueteId);
            
            // Validar formato de fecha
            const fechaRegex = /^\d{4}-\d{2}-\d{2}$/;
            if (!fechaRegex.test(fecha)) {
                return res.status(400).json({
                    Success: false,
                    Data: null,
                    Mensaje: 'Formato de fecha inválido. Use YYYY-MM-DD'
                });
            }
            
            // Validar formato de hora
            const horaRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
            if (!horaRegex.test(hora)) {
                return res.status(400).json({
                    Success: false,
                    Data: null,
                    Mensaje: 'Formato de hora inválido. Use HH:MM'
                });
            }
            
            // Validar paquete ID
            if (!paqueteId || isNaN(paqueteId)) {
                return res.status(400).json({
                    Success: false,
                    Data: null,
                    Mensaje: 'ID de paquete inválido'
                });
            }
            
            console.log('Validaciones pasadas, llamando al modelo...');
            
            const resultado = await CitaPaqueteModel.verificarDisponibilidadPaquete(
                fecha, 
                hora, 
                parseInt(paqueteId)
            );
            
            console.log('Resultado del modelo:', resultado);
            
            if (resultado.Success) {
                return res.status(200).json(resultado);
            } else {
                return res.status(500).json(resultado);
            }
            
        } catch (error) {
            console.error('Error en verificarDisponibilidadPaquete:', error);
            return res.status(500).json({
                Success: false,
                Data: null,
                Mensaje: 'Error interno del servidor: ' + error.message
            });
        }
    }
        
    /**
     * Actualizar estado de una cita de paquete
     * PUT /cita-paquete/:citaId/estado
     */
    static async actualizarEstadoCitaPaquete(req, res) {
        try {
            const { citaId } = req.params;
            const { estado } = req.body;
            
            if (!citaId || isNaN(citaId)) {
                return res.status(400).json({
                    Success: false,
                    Data: null,
                    Mensaje: 'ID de cita inválido'
                });
            }
            
            // Validar estado
            if (estado === undefined || typeof estado !== 'number') {
                return res.status(400).json({
                    Success: false,
                    Data: null,
                    Mensaje: 'El campo "estado" es obligatorio y debe ser un número.'
                });
            }
            
            const estadosValidos = [1, 0, -1]; // Pendiente, Completada, Cancelada
            if (!estadosValidos.includes(estado)) {
                return res.status(400).json({
                    Success: false,
                    Data: null,
                    Mensaje: `Estado inválido. Los valores permitidos son: ${estadosValidos.join(', ')}`
                });
            }
            
            const resultado = await CitaPaqueteModel.actualizarEstadoCitaPaquete(
                parseInt(citaId), 
                estado
            );
            
            if (resultado.Success) {
                return res.status(200).json(resultado);
            } else {
                return res.status(404).json(resultado);
            }
            
        } catch (error) {
            console.error('Error en actualizarEstadoCitaPaquete:', error);
            return res.status(500).json({
                Success: false,
                Data: null,
                Mensaje: 'Error interno del servidor: ' + error.message
            });
        }
    }
    
    /**
     * Cancelar una cita de paquete
     * PUT /cita-paquete/:citaId/cancelar
     */
    static async cancelarCitaPaquete(req, res) {
        try {
            const { citaId } = req.params;
            const { motivo } = req.body;
            
            if (!citaId || isNaN(citaId)) {
                return res.status(400).json({
                    Success: false,
                    Data: null,
                    Mensaje: 'ID de cita inválido'
                });
            }
            
            const resultado = await CitaPaqueteModel.cancelarCitaPaquete(
                parseInt(citaId), 
                motivo
            );
            
            if (resultado.Success) {
                return res.status(200).json(resultado);
            } else {
                return res.status(404).json(resultado);
            }
            
        } catch (error) {
            console.error('Error en cancelarCitaPaquete:', error);
            return res.status(500).json({
                Success: false,
                Data: null,
                Mensaje: 'Error interno del servidor: ' + error.message
            });
        }
    }
    
    /**
     * Obtener todas las citas de paquetes (para administradores)
     * GET /cita-paquete/todas
     */
    static async obtenerTodasLasCitasPaquete(req, res) {
        try {
            const resultado = await CitaPaqueteModel.obtenerTodasLasCitasPaquete();
            
            if (resultado.Success) {
                return res.status(200).json(resultado);
            } else {
                return res.status(500).json(resultado);
            }
            
        } catch (error) {
            console.error('Error en obtenerTodasLasCitasPaquete:', error);
            return res.status(500).json({
                Success: false,
                Data: null,
                Mensaje: 'Error interno del servidor: ' + error.message
            });
        }
    }
    
    /**
     * Obtener citas de paquetes por fecha específica
     * GET /cita-paquete/fecha/:fecha
     */
    static async obtenerCitasPaquetePorFecha(req, res) {
        try {
            const { fecha } = req.params;
            
            // Validar formato de fecha
            const fechaRegex = /^\d{4}-\d{2}-\d{2}$/;
            if (!fechaRegex.test(fecha)) {
                return res.status(400).json({
                    Success: false,
                    Data: null,
                    Mensaje: 'Formato de fecha inválido. Use YYYY-MM-DD'
                });
            }
            
            // Obtener todas las citas y filtrar por fecha
            const resultado = await CitaPaqueteModel.obtenerTodasLasCitasPaquete();
            
            if (resultado.Success) {
                const citasFiltradas = resultado.Data.filter(cita => cita.date === fecha);
                
                return res.status(200).json({
                    Success: true,
                    Data: citasFiltradas,
                    Mensaje: `${citasFiltradas.length} citas de paquetes encontradas para ${fecha}`
                });
            } else {
                return res.status(500).json(resultado);
            }
            
        } catch (error) {
            console.error('Error en obtenerCitasPaquetePorFecha:', error);
            return res.status(500).json({
                Success: false,
                Data: null,
                Mensaje: 'Error interno del servidor: ' + error.message
            });
        }
    }
    
    /**
     * Obtener servicios incluidos en un paquete
     * GET /cita-paquete/paquete/:paqueteId/servicios
     */
    static async obtenerServiciosPaquete(req, res) {
        try {
            const { paqueteId } = req.params;
            
            if (!paqueteId || isNaN(paqueteId)) {
                return res.status(400).json({
                    Success: false,
                    Data: null,
                    Mensaje: 'ID de paquete inválido'
                });
            }
            
            const resultado = await CitaPaqueteModel.obtenerServiciosPaquete(parseInt(paqueteId));
            
            if (resultado.Success) {
                return res.status(200).json(resultado);
            } else {
                return res.status(500).json(resultado);
            }
            
        } catch (error) {
            console.error('Error en obtenerServiciosPaquete:', error);
            return res.status(500).json({
                Success: false,
                Data: null,
                Mensaje: 'Error interno del servidor: ' + error.message
            });
        }
    }
    
    /**
     * Obtener estadísticas de citas de paquetes
     * GET /cita-paquete/estadisticas
     */
    static async obtenerEstadisticasCitasPaquete(req, res) {
        try {
            // Obtener todas las citas de paquetes
            const todasLasCitas = await CitaPaqueteModel.obtenerTodasLasCitasPaquete();
            
            if (!todasLasCitas.Success) {
                return res.status(500).json(todasLasCitas);
            }
            
            const citas = todasLasCitas.Data;
            
            // Calcular estadísticas
            const estadisticas = {
                total_citas: citas.length,
                citas_pendientes: citas.filter(c => c.estado === 1).length,
                citas_completadas: citas.filter(c => c.estado === 0).length,
                citas_canceladas: citas.filter(c => c.estado === -1).length,
                ingresos_totales: citas
                    .filter(c => c.estado === 0)
                    .reduce((sum, c) => sum + parseFloat(c.total_pagado || 0), 0),
                paquetes_mas_solicitados: {}
            };
            
            // Contar paquetes más solicitados
            citas.forEach(cita => {
                const paquete = cita.nombre_paquete;
                if (estadisticas.paquetes_mas_solicitados[paquete]) {
                    estadisticas.paquetes_mas_solicitados[paquete]++;
                } else {
                    estadisticas.paquetes_mas_solicitados[paquete] = 1;
                }
            });
            
            return res.status(200).json({
                Success: true,
                Data: estadisticas,
                Mensaje: 'Estadísticas obtenidas exitosamente'
            });
            
        } catch (error) {
            console.error('Error en obtenerEstadisticasCitasPaquete:', error);
            return res.status(500).json({
                Success: false,
                Data: null,
                Mensaje: 'Error interno del servidor: ' + error.message
            });
        }
    }
}

module.exports = CitaPaqueteController;