const dao = require('./dao');
const daoInstance = new dao();

class CitaModel {
     static async obtenerTodasLasCitas() {
        try {
            const q = `
                SELECT
                    c.cita_id, c.cliente_id, c.date, c.hora, c.estado,
                    u.nombre AS cliente_nombre, u.apellido AS cliente_apellido, u.email AS cliente_email,
                    CASE
                        WHEN dc.paquete_id IS NOT NULL AND dc.servicio_id IS NULL THEN 'paquete'
                        WHEN dc.servicio_id IS NOT NULL AND dc.paquete_id IS NULL THEN 'servicio'
                        ELSE 'desconocido'
                    END AS tipo_cita,
                    sv.nombre AS servicio_nombre, sv.descripcion AS servicio_descripcion,
                    p.nombre_paquete AS paquete_nombre, p.precio_total AS paquete_descripcion,
                    dc.total,
                    -- CAMBIO AQUÍ: Formateo de la duración total a HH:MI
                    TO_CHAR((CASE
                        WHEN dc.paquete_id IS NOT NULL THEN (SELECT EXTRACT(EPOCH FROM SUM(s2.duracion_estimada::interval)) / 60 FROM detalle_paquete dp2 JOIN servicio s2 ON dp2.servicio_id=s2.service_id WHERE dp2.paquete_id=dc.paquete_id)
                        ELSE EXTRACT(EPOCH FROM sv.duracion_estimada::interval) / 60
                    END) * '1 minute'::interval, 'HH24:MI') AS duracion_total,
                    CASE
                        WHEN dc.paquete_id IS NOT NULL THEN (SELECT STRING_AGG(s2.nombre, ', ') FROM detalle_paquete dp2 JOIN servicio s2 ON dp2.servicio_id=s2.service_id WHERE dp2.paquete_id=dc.paquete_id)
                        ELSE sv.nombre
                    END AS servicios_nombres,
                    CASE
                        WHEN dc.paquete_id IS NOT NULL THEN (SELECT COUNT(*) FROM detalle_paquete dp2 WHERE dp2.paquete_id=dc.paquete_id)
                        ELSE 1
                    END AS total_servicios
                FROM
                    citas c
                JOIN detalle_cita dc ON c.cita_id = dc.cita_id
                JOIN usuario u ON c.cliente_id = u.usuario_id
                LEFT JOIN servicio sv ON dc.servicio_id = sv.service_id
                LEFT JOIN paquete p ON dc.paquete_id = p.paquete_id
                WHERE c.estado <> -1
                ORDER BY c.date DESC, c.hora DESC`;
            const rows = await daoInstance.consultar(q);
            return { Success: true, Data: rows, Mensaje: `${rows.length} citas obtenidas correctamente` };
        } catch (e) { return { Success: false, Data: null, Mensaje: e.message }; }
    }
    
    static async obtenerCitaPorId(id) {
        try {
            // CAMBIO AQUÍ: Se eliminó "AND dc.estado=1" del JOIN y se formateó la duración
            const q = `
                SELECT
                    c.cita_id, c.cliente_id, c.date, c.hora, c.estado,
                    u.nombre AS cliente_nombre, u.apellido AS cliente_apellido, u.email AS cliente_email,
                    CASE
                        WHEN dc.paquete_id IS NOT NULL AND dc.servicio_id IS NULL THEN 'paquete'
                        WHEN dc.servicio_id IS NOT NULL AND dc.paquete_id IS NULL THEN 'servicio'
                        ELSE 'desconocido'
                    END AS tipo_cita,
                    sv.nombre AS servicio_nombre, sv.descripcion AS servicio_descripcion,
                    p.nombre_paquete AS paquete_nombre, p.precio_total AS paquete_descripcion,
                    dc.total,
                    TO_CHAR((CASE
                        WHEN dc.paquete_id IS NOT NULL THEN (SELECT EXTRACT(EPOCH FROM SUM(s2.duracion_estimada::interval)) / 60 FROM detalle_paquete dp2 JOIN servicio s2 ON dp2.servicio_id=s2.service_id WHERE dp2.paquete_id=dc.paquete_id)
                        ELSE EXTRACT(EPOCH FROM sv.duracion_estimada::interval) / 60
                    END) * '1 minute'::interval, 'HH24:MI') AS duracion_total,
                    CASE
                        WHEN dc.paquete_id IS NOT NULL THEN (SELECT STRING_AGG(s2.nombre, ', ') FROM detalle_paquete dp2 JOIN servicio s2 ON dp2.servicio_id=s2.service_id WHERE dp2.paquete_id=dc.paquete_id)
                        ELSE sv.nombre
                    END AS servicios_nombres,
                    CASE
                        WHEN dc.paquete_id IS NOT NULL THEN (SELECT COUNT(*) FROM detalle_paquete dp2 WHERE dp2.paquete_id=dc.paquete_id)
                        ELSE 1
                    END AS total_servicios
                FROM
                    citas c
                JOIN detalle_cita dc ON c.cita_id = dc.cita_id -- <-- CONDICIÓN "AND dc.estado=1" ELIMINADA
                JOIN usuario u ON c.cliente_id = u.usuario_id
                LEFT JOIN servicio sv ON dc.servicio_id = sv.service_id
                LEFT JOIN paquete p ON dc.paquete_id = p.paquete_id
                WHERE c.cita_id = $1`;
            const rows = await daoInstance.consultar(q, [id]);
            return rows.length ? { Success: true, Data: rows[0], Mensaje: 'Cita obtenida correctamente' } : { Success: false, Data: null, Mensaje: 'Cita no encontrada' };
        } catch (e) { return { Success: false, Data: null, Mensaje: e.message }; }
    }

    static async obtenerCitasCliente(clienteId) {
        try {
            const q = `
                SELECT
                    c.cita_id,
                    c.cliente_id,
                    c.date,
                    c.hora,
                    c.estado,
                    u.nombre AS cliente_nombre,
                    u.apellido AS cliente_apellido,
                    u.email AS cliente_email,
                    CASE
                        WHEN dc.paquete_id IS NOT NULL AND dc.servicio_id IS NULL THEN 'paquete'
                        WHEN dc.servicio_id IS NOT NULL AND dc.paquete_id IS NULL THEN 'servicio'
                        ELSE 'desconocido'
                    END AS tipo_cita,
                    sv.nombre AS servicio_nombre,
                    p.nombre_paquete AS paquete_nombre,
                    dc.total,
                    -- Formateo de la duración total usando la misma lógica de los otros métodos
                    TO_CHAR((CASE
                        WHEN dc.paquete_id IS NOT NULL THEN (SELECT EXTRACT(EPOCH FROM SUM(s2.duracion_estimada::interval)) / 60 FROM detalle_paquete dp2 JOIN servicio s2 ON dp2.servicio_id=s2.service_id WHERE dp2.paquete_id=dc.paquete_id)
                        ELSE EXTRACT(EPOCH FROM sv.duracion_estimada::interval) / 60
                    END) * '1 minute'::interval, 'HH24:MI') AS duracion_total,
                    CASE
                        WHEN dc.paquete_id IS NOT NULL THEN (SELECT STRING_AGG(s2.nombre, ', ') FROM detalle_paquete dp2 JOIN servicio s2 ON dp2.servicio_id=s2.service_id WHERE dp2.paquete_id=dc.paquete_id)
                        ELSE sv.nombre
                    END AS servicios_nombres,
                    CASE
                        WHEN dc.paquete_id IS NOT NULL THEN (SELECT COUNT(*) FROM detalle_paquete dp2 WHERE dp2.paquete_id=dc.paquete_id)
                        ELSE 1
                    END AS total_servicios
                FROM
                    citas c
                JOIN detalle_cita dc ON c.cita_id = dc.cita_id
                JOIN usuario u ON c.cliente_id = u.usuario_id
                LEFT JOIN servicio sv ON dc.servicio_id = sv.service_id
                LEFT JOIN paquete p ON dc.paquete_id = p.paquete_id
                WHERE c.cliente_id = $1
                ORDER BY c.date DESC, c.hora DESC`;
            
            const rows = await daoInstance.consultar(q, [clienteId]);
            return { Success: true, Data: rows, Mensaje: `${rows.length} citas encontradas para el cliente` };
        } catch (e) {
            return { Success: false, Data: null, Mensaje: e.message };
        }
    }

    static async crearCita(infoCita,infoDet){
        try{
            const sqlM="INSERT INTO citas (cliente_id,date,hora,estado) VALUES ($1,$2,$3,$4) RETURNING cita_id";
            const sqlD="INSERT INTO detalle_cita (cita_id,servicio_id,paquete_id,total,estado) VALUES ($1,$2,$3,$4,$5)";
            const master=[infoCita.cliente_id,infoCita.date,infoCita.hora,infoCita.estado];
            const det=[[null,infoDet.servicio_id,infoDet.paquete_id,infoDet.total,infoDet.estado]];
            const id=await daoInstance.maestro_detalle(sqlM,sqlD,master,det,'cita_id',0);
            return{Success:true,Data:{cita_id:id,tipo:infoDet.tipo},Mensaje:`Cita de ${infoDet.tipo} creada exitosamente`};
        }catch(e){return{Success:false,Data:null,Mensaje:e.message};}
    }

    static async verificarDisponibilidad(fecha, hora, servicioId) {
        try {
            // Obtener duración estimada del servicio
            const duracionQuery = `
                SELECT duracion_estimada
                FROM servicio
                WHERE service_id = $1
            `;
            const duracionRes = await daoInstance.consultar(duracionQuery, [servicioId]);
            let duracion = duracionRes[0]?.duracion_estimada;

            if (!duracion) {
                duracion = '00:30:00'; // default 30 minutos si no encuentra duración
            }

            // Convertir duración a minutos
            const duracionMinQuery = `SELECT EXTRACT(EPOCH FROM $1::interval)/60 AS minutos`;
            const duracionMin = await daoInstance.consultar(duracionMinQuery, [duracion]);
            const minutos = parseInt(duracionMin[0].minutos || 30);

            const disponibilidadQuery = `
                SELECT COUNT(*)::int AS total
                FROM citas
                WHERE date = $1
                AND (
                    (hora <= $2::time AND (hora + INTERVAL '1 minute' * $3) > $2::time) OR
                    (hora < ($2::time + INTERVAL '1 minute' * $3) AND hora >= $2::time)
                )
                AND estado != -1
            `;
            const rows = await daoInstance.consultar(disponibilidadQuery, [fecha, hora, minutos]);
            const disponible = rows[0].total === 0;

            return {
                Success: true,
                Data: {
                    disponible,
                    fecha,
                    hora,
                    duracion_estimada: minutos,
                    mensaje: disponible ? 'Horario disponible' : 'Horario no disponible'
                },
                Mensaje: disponible ? 'Disponible' : 'No disponible'
            };
        } catch (e) {
            return { Success: false, Data: null, Mensaje: e.message };
        }
    }

    static async actualizarEstadoCita(id, estado) {
        try {
            console.log(`=== ACTUALIZANDO ESTADO DE CITA ${id} A ${estado} ===`);
            
            // Primero actualizar el estado de la cita
            await daoInstance.ejecutar("UPDATE citas SET estado=$1 WHERE cita_id=$2", [estado, id]);
            console.log(`Estado de cita ${id} actualizado a ${estado}`);
            
            // Luego actualizar el estado en detalle_cita
            await daoInstance.ejecutar("UPDATE detalle_cita SET estado=$1 WHERE cita_id=$2", [estado, id]);
            console.log(`Estado de detalle_cita actualizado para cita ${id}`);
            
            // Si el estado es completado (0), generar venta
            if (estado === 0) {
                console.log('=== GENERANDO VENTAS PARA CITA COMPLETADA ===');
                
                // Obtener información del detalle de la cita
                const detalleQuery = `
                    SELECT dc.detalle_cita_id, dc.total
                    FROM detalle_cita dc
                    WHERE dc.cita_id = $1
                `;
                const detalles = await daoInstance.consultar(detalleQuery, [id]);
                console.log(`Detalles encontrados para cita ${id}:`, detalles);
                
                // Importar el modelo de venta como clase estática
                const VentaModel = require('./ventaModel');
                
                // Generar venta para cada detalle
                for (const detalle of detalles) {
                    console.log(`Procesando detalle ${detalle.detalle_cita_id} con total ${detalle.total}`);
                    
                    // ✅ CORREGIDO: Usar el método estático correcto que ya existe
                    const ventaExiste = await VentaModel.verificarVentaPorDetalleCita(detalle.detalle_cita_id);
                    console.log(`¿Venta existe para detalle ${detalle.detalle_cita_id}?:`, ventaExiste);
                    
                    if (!ventaExiste) {
                        console.log(`Creando venta para detalle ${detalle.detalle_cita_id}`);
                        // ✅ CORREGIDO: Usar método estático directamente
                        const resultadoVenta = await VentaModel.crearVentaDesdeCita(
                            detalle.detalle_cita_id,
                            detalle.total
                        );
                        console.log('Resultado crear venta:', resultadoVenta);
                        
                        if (!resultadoVenta.Success) {
                            console.error('Error al crear venta:', resultadoVenta.Mensaje);
                        }
                    } else {
                        console.log(`Ya existe venta para detalle ${detalle.detalle_cita_id}, omitiendo...`);
                    }
                }
                
                return {
                    Success: true,
                    Data: { cita_id: id, nuevo_estado: estado },
                    Mensaje: 'Cita completada y venta generada exitosamente'
                };
            }
            
            return {
                Success: true,
                Data: { cita_id: id, nuevo_estado: estado },
                Mensaje: estado === 1 ? 'Estado actualizado a Pendiente' : estado === -1 ? 'Cita cancelada' : 'Estado actualizado'
            };
            
        } catch (e) {
            console.error('Error en actualizarEstadoCita:', e);
            return { Success: false, Data: null, Mensaje: e.message };
        }
    }
}

module.exports = CitaModel;