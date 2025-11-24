const dao = require('./dao');
const objDao = new dao();

class PaqueteModel {
    constructor() {}

    obtenerPaquetes() {
        var sql = `
            SELECT 
                p.paquete_id,
                p.nombre_paquete,
                p.precio_total AS precio_paquete,
                p.fec_ini AS fecha_creacion,
                COUNT(dp.servicio_id) AS total_servicios,
                STRING_AGG(s.nombre, ', ') AS servicios_nombres,
                STRING_AGG('http://localhost:2288/images/' || s.imagen, ',') AS servicios_imagenes
            FROM paquete p
            LEFT JOIN detalle_paquete dp ON p.paquete_id = dp.paquete_id
            LEFT JOIN servicio s ON s.service_id = dp.servicio_id
            GROUP BY p.paquete_id, p.nombre_paquete, p.precio_total, p.fec_ini
            ORDER BY p.paquete_id;


        `;

        return objDao.consultar(sql);
    }

    obtenerPaquetePorId(paqueteId) {
        var sql = `SELECT 
                       p.paquete_id, 
                       p.nombre_paquete, 
                       p.precio_total AS precio_paquete,
                       p.fec_ini, 
                       p.fec_fin
                   FROM paquete p
                   WHERE p.paquete_id = $1`;
        var params = [paqueteId];
        return objDao.consultar(sql, params);
    }

    obtenerServiciosDelPaquete(paqueteId) {
        var sql = `SELECT 
                       dp.detalle_id,
                       dp.paquete_id,
                       dp.servicio_id,
                       s.nombre AS nombre_servicio,
                       s.descripcion as descripcion_servicio,
                       s.precio as precio_base_servicio, 
                       dp.cantidad,
                       (dp.subtotal / dp.cantidad) AS precio_unitario,
                       dp.subtotal
                   FROM detalle_paquete dp
                   INNER JOIN servicio s ON dp.servicio_id = s.service_id
                   WHERE dp.paquete_id = $1
                   ORDER BY dp.detalle_id`;
        var params = [paqueteId];
        return objDao.consultar(sql, params);
    }

    obtenerPaqueteCompleto(paqueteId) {
        return Promise.all([
            this.obtenerPaquetePorId(paqueteId),
            this.obtenerServiciosDelPaquete(paqueteId)
        ]).then(([paqueteInfoResult, servicios]) => {
            if (paqueteInfoResult && paqueteInfoResult.length > 0) {
                return {
                    paquete: paqueteInfoResult[0],
                    servicios: servicios
                };
            }
            return null;
        });
    }

    guardarPaquete(data) {
        return new Promise((resolve, reject) => {
            var sqlPaquete = `INSERT INTO paquete(nombre_paquete, precio_total, fec_ini, fec_fin) 
                              VALUES($1, $2, $3, $4) RETURNING paquete_id`;
            var paramsPaquete = [
                data.nombre_paquete,
                data.precio_paquete,
                data.fec_ini || new Date(),
                data.fec_fin || null
            ];

            objDao.insertar(sqlPaquete, paramsPaquete).then(paqueteResult => {
                // CORRECCIÓN AQUÍ: Se espera un objeto, no un array.
                if (!paqueteResult || paqueteResult.paquete_id === undefined) {
                    console.error("Error: objDao.insertar no devolvió el paquete_id esperado como un objeto.", paqueteResult);
                    return reject(new Error("No se pudo crear el paquete, la inserción principal falló o no retornó ID."));
                }
                const paqueteId = paqueteResult.paquete_id; // Acceso directo a la propiedad

                if (data.servicios && data.servicios.length > 0) {
                    const promises = data.servicios.map(servicio => {
                        const subtotalServicio = parseFloat(servicio.cantidad) * parseFloat(servicio.precio_unitario);
                        var sqlDetalle = `INSERT INTO detalle_paquete(paquete_id, servicio_id, cantidad, subtotal) 
                                          VALUES($1, $2, $3, $4)`;
                        var paramsDetalle = [paqueteId, servicio.servicio_id, servicio.cantidad, subtotalServicio];
                        return objDao.ejecutar(sqlDetalle, paramsDetalle);
                    });

                    Promise.all(promises).then(() => {
                        resolve({ paquete_id: paqueteId });
                    }).catch(error => {
                        console.error("Error al insertar detalles del paquete:", error);
                        reject(error);
                    });
                } else {
                    resolve({ paquete_id: paqueteId });
                }
            }).catch(error => {
                console.error("Error al insertar paquete maestro (desde objDao.insertar):", error);
                reject(error);
            });
        });
    }

    modificarPaquete(data) {
        return new Promise((resolve, reject) => {
            var sqlPaquete = `UPDATE paquete SET 
                                  nombre_paquete=$1, 
                                  precio_total=$2, 
                                  fec_ini=$3, 
                                  fec_fin=$4
                              WHERE paquete_id=$5`;
            var paramsPaquete = [
                data.nombre_paquete,
                data.precio_paquete,
                data.fec_ini || new Date(),
                data.fec_fin || null,
                data.paquete_id
            ];

            objDao.ejecutar(sqlPaquete, paramsPaquete).then(() => {
                var sqlDeleteDetalle = `DELETE FROM detalle_paquete WHERE paquete_id=$1`;
                var paramsDelete = [data.paquete_id];

                objDao.ejecutar(sqlDeleteDetalle, paramsDelete).then(() => {
                    if (data.servicios && data.servicios.length > 0) {
                        const promises = data.servicios.map(servicio => {
                            const subtotalServicio = parseFloat(servicio.cantidad) * parseFloat(servicio.precio_unitario);
                            var sqlDetalle = `INSERT INTO detalle_paquete(paquete_id, servicio_id, cantidad, subtotal) 
                                              VALUES($1, $2, $3, $4)`;
                            var paramsDetalle = [data.paquete_id, servicio.servicio_id, servicio.cantidad, subtotalServicio];
                            return objDao.ejecutar(sqlDetalle, paramsDetalle);
                        });

                        Promise.all(promises).then(() => {
                            resolve();
                        }).catch(error => {
                            console.error("Error al re-insertar detalles del paquete:", error);
                            reject(error);
                        });
                    } else {
                        resolve();
                    }
                }).catch(error => {
                    console.error("Error al eliminar detalles antiguos del paquete:", error);
                    reject(error);
                });
            }).catch(error => {
                console.error("Error al actualizar paquete maestro:", error);
                reject(error);
            });
        });
    }

    eliminarPaquete(data) {
        return new Promise((resolve, reject) => {
            var sqlDeleteDetalle = `DELETE FROM detalle_paquete WHERE paquete_id=$1`;
            var paramsDelete = [data.paquete_id];

            objDao.ejecutar(sqlDeleteDetalle, paramsDelete).then(() => {
                var sqlDeletePaquete = `DELETE FROM paquete WHERE paquete_id=$1`;
                var paramsDeletePaquete = [data.paquete_id];

                objDao.ejecutar(sqlDeletePaquete, paramsDeletePaquete).then(() => {
                    resolve();
                }).catch(error => {
                    console.error("Error al eliminar paquete maestro:", error);
                    reject(error);
                });
            }).catch(error => {
                console.error("Error al eliminar detalles del paquete:", error);
                reject(error);
            });
        });
    }

    obtenerServiciosDisponibles() {
        var sql = `SELECT 
                       service_id AS servicio_id, 
                       nombre AS nombre_servicio,
                       description AS descripcion,
                       precio
                   FROM servicio
                   ORDER BY nombre`;
        return objDao.consultar(sql); // Asumiendo que objDao.consultar devuelve un array (db.any)
    }

    cambiarEstadoPaquete(paqueteId, activo) {
        var sql = `UPDATE paquete SET activo=$1 WHERE paquete_id=$2`; // Fallará si 'activo' no existe
        var params = [activo, paqueteId];
        return objDao.ejecutar(sql, params);
    }
}

module.exports = PaqueteModel;