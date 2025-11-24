// models/citaPaqueteModel.js
const dao = require('./dao');
const daoInstance = new dao();

class CitaPaqueteModel {
    
    /**
     * Crear una nueva cita de paquete con sus detalles
     * @param {Object} datoCita - Datos de la cita
     * @param {Object} datoPaquete - Datos del paquete seleccionado
     * @returns {Object} Resultado de la operación
     */
    static async crearCitaPaquete(datoCita, datoPaquete) {
        try {
            // SQL para insertar la cita principal
            const sqlMaestro = `
                INSERT INTO citas (cliente_id, date, estado, hora)
                VALUES ($1, $2, $3, $4, $5)
                RETURNING cita_id
            `;
            
            const paramsMaestro = [
                datoCita.cliente_id,
                datoCita.date,
                datoCita.estado || 1, // 1 = Pendiente por defecto
                datoCita.hora
            ];
            
            // SQL para insertar en detalle_cita (ahora con paquete_id)
            const sqlDetalle = `
                INSERT INTO detalle_cita (cita_id, servicio_id, paquete_id, total, estado)
                VALUES ($1, $2, $3, $4, $5)
            `;

            // Transacción manual
            await daoInstance.ejecutar('BEGIN');
            
            try {
                // 1. Crear la cita principal
                const resultMaestro = await daoInstance.consultar(sqlMaestro, paramsMaestro);
                const citaId = resultMaestro[0].cita_id;
                
                // 2. Obtener todos los servicios del paquete
                const serviciosPaquete = await this.obtenerServiciosPaquete(datoPaquete.paquete_id);
                
                if (!serviciosPaquete.Success || serviciosPaquete.Data.length === 0) {
                    throw new Error('No se encontraron servicios para este paquete');
                }
                
                // 3. Insertar un detalle por cada servicio del paquete
                for (const servicio of serviciosPaquete.Data) {
                    const paramsDetalle = [
                        citaId,
                        servicio.servicio_id,
                        datoPaquete.paquete_id,
                        datoPaquete.total, // El precio total del paquete
                        1 // Estado activo
                    ];
                    
                    await daoInstance.ejecutar(sqlDetalle, paramsDetalle);
                }
                
                await daoInstance.ejecutar('COMMIT');
                
                // 4. Obtener la cita completa creada
                const citaCompleta = await this.obtenerCitaPaquetePorId(citaId);
                
                return {
                    Success: true,
                    Data: {
                        cita_id: citaId,
                        detalles: citaCompleta.Success ? citaCompleta.Data : null
                    },
                    Mensaje: 'Cita de paquete registrada exitosamente'
                };
                
            } catch (error) {
                await daoInstance.ejecutar('ROLLBACK');
                throw error;
            }
            
        } catch (error) {
            console.error('Error al crear cita de paquete:', error);
            return {
                Success: false,
                Data: null,
                Mensaje: 'Error al registrar la cita de paquete: ' + error.message
            };
        }
    }
    
    /**
     * Obtener servicios de un paquete específico
     * @param {number} paqueteId - ID del paquete
     * @returns {Object} Lista de servicios del paquete
     */
    static async obtenerServiciosPaquete(paqueteId) {
        try {
            const sql = `
                SELECT 
                    dp.servicio_id,
                    s.nombre as servicio_nombre,
                    s.precio as servicio_precio,
                    s.duracion_estimada
                FROM detalle_paquete dp
                INNER JOIN servicio s ON dp.servicio_id = s.service_id
                WHERE dp.paquete_id = $1
            `;
            
            const result = await daoInstance.consultar(sql, [paqueteId]);
            
            return {
                Success: true,
                Data: result,
                Mensaje: `${result.length} servicios encontrados en el paquete`
            };
            
        } catch (error) {
            console.error('Error al obtener servicios del paquete:', error);
            return {
                Success: false,
                Data: [],
                Mensaje: 'Error al obtener servicios del paquete: ' + error.message
            };
        }
    }
    
    /**
     * Obtener todas las citas de paquetes de un cliente
     * @param {number} clienteId - ID del cliente
     * @returns {Object} Lista de citas de paquetes del cliente
     */
    static async obtenerCitasPaqueteCliente(clienteId) {
        try {
            const sql = `
                SELECT DISTINCT
                    c.cita_id,
                    c.cliente_id,
                    c.date,
                    c.estado,
                    c.hora,
                    u.nombre as cliente_nombre,
                    u.apellido as cliente_apellido,
                    u.email as cliente_email,
                    p.paquete_id,
                    p.nombre_paquete,
                    p.precio_total as paquete_precio,
                    dc.total as total_pagado,
                    COUNT(dc.servicio_id) as total_servicios
                FROM citas c
                INNER JOIN usuario u ON c.cliente_id = u.usuario_id
                INNER JOIN detalle_cita dc ON c.cita_id = dc.cita_id
                INNER JOIN paquete p ON dc.paquete_id = p.paquete_id
                WHERE c.cliente_id = $1 
                AND dc.paquete_id IS NOT NULL
                GROUP BY c.cita_id, c.cliente_id, c.date, c.estado, c.hora,
                         u.nombre, u.apellido, u.email, p.paquete_id, p.nombre_paquete, 
                         p.precio_total, dc.total
                ORDER BY c.date DESC, c.hora DESC
            `;
            
            const result = await daoInstance.consultar(sql, [clienteId]);
            
            // Para cada cita, obtener los servicios incluidos
            for (let cita of result) {
                const servicios = await this.obtenerServiciosCitaPaquete(cita.cita_id);
                cita.servicios_incluidos = servicios.Success ? servicios.Data : [];
            }
            
            return {
                Success: true,
                Data: result,
                Mensaje: `${result.length} citas de paquetes encontradas`
            };
            
        } catch (error) {
            console.error('Error al obtener citas de paquetes del cliente:', error);
            return {
                Success: false,
                Data: [],
                Mensaje: 'Error al obtener las citas de paquetes: ' + error.message
            };
        }
    }
    
    /**
     * Obtener servicios incluidos en una cita de paquete
     * @param {number} citaId - ID de la cita
     * @returns {Object} Lista de servicios de la cita
     */
    static async obtenerServiciosCitaPaquete(citaId) {
        try {
            const sql = `
                SELECT 
                    dc.detalle_cita_id,
                    dc.servicio_id,
                    s.nombre as servicio_nombre,
                    s.descripcion as servicio_descripcion,
                    s.precio as servicio_precio,
                    s.duracion_estimada,
                    dc.estado as detalle_estado
                FROM detalle_cita dc
                INNER JOIN servicio s ON dc.servicio_id = s.service_id
                WHERE dc.cita_id = $1 
                AND dc.paquete_id IS NOT NULL
            `;
            
            const result = await daoInstance.consultar(sql, [citaId]);
            
            return {
                Success: true,
                Data: result,
                Mensaje: `${result.length} servicios encontrados en la cita`
            };
            
        } catch (error) {
            console.error('Error al obtener servicios de la cita:', error);
            return {
                Success: false,
                Data: [],
                Mensaje: 'Error al obtener servicios de la cita: ' + error.message
            };
        }
    }
    
    /**
     * Obtener una cita de paquete específica por ID
     * @param {number} citaId - ID de la cita
     * @returns {Object} Datos de la cita de paquete
     */
    static async obtenerCitaPaquetePorId(citaId) {
        try {
            const sql = `
                SELECT DISTINCT
                    c.cita_id,
                    c.cliente_id,
                    c.date,
                    c.estado,
                    c.hora,
                    u.nombre as cliente_nombre,
                    u.apellido as cliente_apellido,
                    u.email as cliente_email,
                    p.paquete_id,
                    p.nombre_paquete,
                    p.precio_total as paquete_precio,
                    dc.total as total_pagado
                FROM citas c
                INNER JOIN usuario u ON c.cliente_id = u.usuario_id
                INNER JOIN detalle_cita dc ON c.cita_id = dc.cita_id
                INNER JOIN paquete p ON dc.paquete_id = p.paquete_id
                WHERE c.cita_id = $1 
                AND dc.paquete_id IS NOT NULL
                LIMIT 1
            `;
            
            const result = await daoInstance.consultar(sql, [citaId]);
            
            if (result.length === 0) {
                return {
                    Success: false,
                    Data: null,
                    Mensaje: 'Cita de paquete no encontrada'
                };
            }
            
            // Obtener servicios incluidos
            const servicios = await this.obtenerServiciosCitaPaquete(citaId);
            result[0].servicios_incluidos = servicios.Success ? servicios.Data : [];
            
            return {
                Success: true,
                Data: result[0],
                Mensaje: 'Cita de paquete encontrada'
            };
            
        } catch (error) {
            console.error('Error al obtener cita de paquete por ID:', error);
            return {
                Success: false,
                Data: null,
                Mensaje: 'Error al obtener la cita de paquete: ' + error.message
            };
        }
    }
    
    /**
     * Obtener todas las citas de paquetes (para administradores)
     * @returns {Object} Lista de todas las citas de paquetes
     */
    static async obtenerTodasLasCitasPaquete() {
        try {
            const sql = `
                SELECT DISTINCT
                    c.cita_id,
                    c.cliente_id,
                    c.date,
                    c.estado,
                    c.hora,
                    u.nombre as cliente_nombre,
                    u.apellido as cliente_apellido,
                    u.email as cliente_email,
                    p.paquete_id,
                    p.nombre_paquete,
                    p.precio_total as paquete_precio,
                    dc.total as total_pagado,
                    COUNT(dc.servicio_id) as total_servicios
                FROM citas c
                INNER JOIN usuario u ON c.cliente_id = u.usuario_id
                INNER JOIN detalle_cita dc ON c.cita_id = dc.cita_id
                INNER JOIN paquete p ON dc.paquete_id = p.paquete_id
                WHERE dc.paquete_id IS NOT NULL
                GROUP BY c.cita_id, c.cliente_id, c.date, c.estado, c.hora,
                         u.nombre, u.apellido, u.email, p.paquete_id, p.nombre_paquete, 
                         p.precio_total, dc.total
                ORDER BY c.date DESC, c.hora DESC
            `;
            
            const result = await daoInstance.consultar(sql);
            
            return {
                Success: true,
                Data: result,
                Mensaje: `${result.length} citas de paquetes encontradas`
            };
            
        } catch (error) {
            console.error('Error al obtener todas las citas de paquetes:', error);
            return {
                Success: false,
                Data: [],
                Mensaje: 'Error al obtener las citas de paquetes: ' + error.message
            };
        }
    }
    
    /**
     * Actualizar estado de una cita de paquete
     * @param {number} citaId - ID de la cita
     * @param {number} nuevoEstado - Nuevo estado
     * @returns {Object} Resultado de la actualización
     */
    static async actualizarEstadoCitaPaquete(citaId, nuevoEstado) {
        try {
            const sql = `
                UPDATE citas 
                SET estado = $1
                WHERE cita_id = $2
                AND EXISTS (
                    SELECT 1 FROM detalle_cita 
                    WHERE cita_id = $2 AND paquete_id IS NOT NULL
                )
            `;
            
            await daoInstance.ejecutar(sql, [nuevoEstado, citaId]);
            
            const citaActualizada = await this.obtenerCitaPaquetePorId(citaId);
            
            if (!citaActualizada.Success) {
                return {
                    Success: false,
                    Data: null,
                    Mensaje: 'Cita de paquete no encontrada después de actualizar'
                };
            }
            
            const estadoTexto = { 1: 'Pendiente', 0: 'Completada', '-1': 'Cancelada' };
            return {
                Success: true,
                Data: citaActualizada.Data,
                Mensaje: `Estado de cita de paquete actualizado a: ${estadoTexto[nuevoEstado] || 'Desconocido'}`
            };
            
        } catch (error) {
            console.error('Error al actualizar estado de cita de paquete:', error);
            return {
                Success: false,
                Data: null,
                Mensaje: 'Error al actualizar el estado: ' + error.message
            };
        }
    }
    
    /**
     * Cancelar una cita de paquete
     * @param {number} citaId - ID de la cita
     * @param {string} motivo - Motivo de cancelación
     * @returns {Object} Resultado de la cancelación
     */
    static async cancelarCitaPaquete(citaId, motivo = null) {
        try {
            const sqlCita = `
                UPDATE citas 
                SET estado = -1 = COALESCE($2)
                WHERE cita_id = $1
                AND EXISTS (
                    SELECT 1 FROM detalle_cita 
                    WHERE cita_id = $1 AND paquete_id IS NOT NULL
                )
            `;
            
            await daoInstance.ejecutar(sqlCita, [citaId, motivo]);
            
            const sqlDetalle = `
                UPDATE detalle_cita 
                SET estado = 0
                WHERE cita_id = $1 AND paquete_id IS NOT NULL
            `;
            
            await daoInstance.ejecutar(sqlDetalle, [citaId]);
            
            const citaActualizada = await this.obtenerCitaPaquetePorId(citaId);
            
            return {
                Success: true,
                Data: citaActualizada.Data,
                Mensaje: 'Cita de paquete cancelada exitosamente'
            };
            
        } catch (error) {
            console.error('Error al cancelar cita de paquete:', error);
            return {
                Success: false,
                Data: null,
                Mensaje: 'Error al cancelar la cita de paquete: ' + error.message
            };
        }
    }
    
    /**
 * Verificar disponibilidad considerando duración total del paquete
 * @param {string} fecha - Fecha en formato YYYY-MM-DD
 * @param {string} hora - Hora en formato HH:MM
 * @param {number} paqueteId - ID del paquete para calcular duración
 * @returns {Object} Resultado de disponibilidad
 */
static async verificarDisponibilidadPaquete(fecha, hora, paqueteId) {
    try {
        console.log('=== DEBUG DISPONIBILIDAD PAQUETE BACKEND ===');
        console.log('Fecha:', fecha);
        console.log('Hora:', hora);
        console.log('PaqueteId:', paqueteId, 'Tipo:', typeof paqueteId);
        
        // Validar que paqueteId sea un número válido
        const paqueteIdNumber = parseInt(paqueteId);
        if (isNaN(paqueteIdNumber)) {
            console.error('PaqueteId no es un número válido:', paqueteId);
            return {
                Success: false,
                Data: { disponible: false },
                Mensaje: 'ID de paquete inválido'
            };
        }
        
        // Primero obtener la duración total del paquete
        const sqlDuracion = `
            SELECT SUM(s.duracion_estimada) as duracion_total
            FROM detalle_paquete dp
            INNER JOIN servicio s ON dp.servicio_id = s.service_id
            WHERE dp.paquete_id = $1
        `;
        
        const resultDuracion = await daoInstance.consultar(sqlDuracion, [paqueteIdNumber]);
        console.log('Resultado duracion query:', resultDuracion);
        
        // Asegurar que duracionTotal sea un número válido
        let duracionTotal = resultDuracion[0]?.duracion_total;
        
        // Convertir a número y validar
        if (duracionTotal === null || duracionTotal === undefined || isNaN(duracionTotal)) {
            console.log('Duracion es null/undefined/NaN, usando default 60');
            duracionTotal = 60; // Default 60 minutos
        } else {
            // Asegurar que sea un número entero
            duracionTotal = parseInt(duracionTotal);
            if (isNaN(duracionTotal) || duracionTotal <= 0) {
                console.log('Duracion inválida después de parseInt, usando default 60');
                duracionTotal = 60;
            }
        }
        
        console.log('Duracion total final:', duracionTotal, 'Tipo:', typeof duracionTotal);
        
        // Usar el mismo patrón que CitaModel para verificar disponibilidad
        // Pero considerando la duración del paquete
        const sql = `
            SELECT COUNT(*) as citas_existentes
            FROM citas 
            WHERE date = $1 
            AND (
                (hora <= $2::time AND (hora + INTERVAL '1 minute' * $3) > $2::time) OR
                (hora < ($2::time + INTERVAL '1 minute' * $3) AND hora >= $2::time)
            )
            AND estado != -1
        `;
        
        console.log('SQL Query:', sql);
        console.log('Parámetros:', [fecha, hora, duracionTotal]);
        
        const result = await daoInstance.consultar(sql, [fecha, hora, duracionTotal]);
        console.log('Resultado consulta disponibilidad:', result);
        
        const citasExistentes = parseInt(result[0].citas_existentes);
        
        return {
            Success: true,
            Data: {
                disponible: citasExistentes === 0,
                citas_existentes: citasExistentes,
                duracion_estimada: duracionTotal
            },
            Mensaje: citasExistentes === 0 ? 'Horario disponible para el paquete' : 'Horario ocupado'
        };
        
    } catch (error) {
        console.error('Error al verificar disponibilidad de paquete:', error);
        return {
            Success: false,
            Data: { disponible: false },
            Mensaje: 'Error al verificar disponibilidad: ' + error.message
        };
    }
}
}

module.exports = CitaPaqueteModel;