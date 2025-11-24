const dao = require('./dao'); 
const objDao = new dao();

class ServicioModel {
    constructor() {}

    async obtenerServicios() {
        const sql = `
            SELECT 
                service_id, 
                nombre, 
                descripcion, 
                duracion_estimada, 
                CAST(precio AS VARCHAR), 
                imagen,
                estado
            FROM servicio
            WHERE estado IN (0, 1)
            ORDER BY service_id DESC
        `;
        return objDao.consultar(sql);
    }

    async obtenerServicioPorId(service_id) {
        const sql = `
            SELECT 
                service_id, 
                nombre, 
                descripcion, 
                duracion_estimada, 
                CAST(precio AS VARCHAR), 
                imagen,
                estado
            FROM servicio 
            WHERE service_id = $1 AND estado IN (0, 1)
        `;
        const params = [service_id];
        const resultado = await objDao.consultar(sql, params);
        return resultado.length > 0 ? resultado[0] : null;
    }

    async guardarServicio(data) {
        const sql = `
            INSERT INTO servicio(nombre, descripcion, duracion_estimada, precio, imagen, estado) 
            VALUES($1, $2, $3, $4, $5, 1) 
            RETURNING service_id
        `;
        const params = [data.nombre, data.descripcion, data.duracion_estimada, data.precio, data.imagen];
        return objDao.insertar(sql, params);
    }

    async modificarServicio(data) {
        const sql = `
            UPDATE servicio 
            SET nombre = $1, 
                descripcion = $2, 
                duracion_estimada = $3, 
                precio = $4, 
                imagen = $5
            WHERE service_id = $6 AND estado != -1
        `;
        const params = [data.nombre, data.descripcion, data.duracion_estimada, data.precio, data.imagen, data.service_id];
        return objDao.ejecutar(sql, params);
    }

    async eliminarServicio(data) {
        const sql = "UPDATE servicio SET estado = -1 WHERE service_id = $1";
        const params = [data.service_id];
        return objDao.ejecutar(sql, params);
    }

    async alternarEstadoServicio(service_id) {
        const sql = `
            UPDATE servicio 
            SET estado = CASE 
                            WHEN estado = 1 THEN 0 
                            WHEN estado = 0 THEN 1 
                            ELSE estado 
                        END
            WHERE service_id = $1 AND estado IN (0, 1)
        `;
        const params = [service_id];
        return objDao.ejecutar(sql, params);
    }

}

module.exports = ServicioModel;
