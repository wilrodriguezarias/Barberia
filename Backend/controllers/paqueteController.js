// const path = require('path'); // No se usa en el fragmento actual
const PaqueteModel = require('../models/paqueteModel'); // Corregido a CamelCase si el archivo exporta una clase
const objPaqueteModel = new PaqueteModel();

module.exports = {
    // Obtener todos los paquetes
    obtenerPaquetes: (req, res) => {
        objPaqueteModel.obtenerPaquetes().then(data => {
            res.status(200).json({ "Success": true, "Data": data });
        }).catch(error => {
            console.error("Error en controller obtenerPaquetes:", error);
            res.status(500).json({ "Success": false, "Mensaje": "Error al obtener los paquetes." });
        });
    },

    // Obtener paquete por ID (solo información básica)
    obtenerPaquetePorId: (req, res) => {
        const paqueteId = req.params.id;
        objPaqueteModel.obtenerPaquetePorId(paqueteId).then(data => {
            if (data && data.length > 0) {
                res.status(200).json({ "Success": true, "Data": data[0] });
            } else {
                res.status(404).json({ "Success": false, "Mensaje": "Paquete no encontrado." });
            }
        }).catch(error => {
            console.error(`Error en controller obtenerPaquetePorId (${paqueteId}):`, error);
            res.status(500).json({ "Success": false, "Mensaje": "Error al obtener el paquete." });
        });
    },

    // Obtener paquete completo (maestro + detalle)
    obtenerPaqueteCompleto: (req, res) => {
        const paqueteId = req.params.id;
        objPaqueteModel.obtenerPaqueteCompleto(paqueteId).then(data => {
            if (data && data.paquete) { // data.paquete existe si se encontró el paquete
                res.status(200).json({ "Success": true, "Data": data });
            } else {
                res.status(404).json({ "Success": false, "Mensaje": "Paquete no encontrado." });
            }
        }).catch(error => {
            console.error(`Error en controller obtenerPaqueteCompleto (${paqueteId}):`, error);
            res.status(500).json({ "Success": false, "Mensaje": "Error al obtener el paquete completo." });
        });
    },

    // Obtener servicios de un paquete específico
    obtenerServiciosDelPaquete: (req, res) => {
        const paqueteId = req.params.id;
        // Primero, verificar si el paquete existe podría ser una buena práctica
        objPaqueteModel.obtenerServiciosDelPaquete(paqueteId).then(data => {
            res.status(200).json({ "Success": true, "Data": data });
        }).catch(error => {
            console.error(`Error en controller obtenerServiciosDelPaquete (${paqueteId}):`, error);
            res.status(500).json({ "Success": false, "Mensaje": "Error al obtener los servicios del paquete." });
        });
    },

    // Obtener servicios disponibles para agregar a paquetes
    obtenerServiciosDisponibles: (req, res) => {
        objPaqueteModel.obtenerServiciosDisponibles().then(data => {
            res.status(200).json({ "Success": true, "Data": data });
        }).catch(error => {
            console.error("Error en controller obtenerServiciosDisponibles:", error);
            res.status(500).json({ "Success": false, "Mensaje": "Error al obtener los servicios disponibles." });
        });
    },

    // Guardar paquete (crear o modificar)
    guardarPaquete: (req, res) => {
        // Validaciones básicas
        if (!req.body.nombre_paquete || req.body.precio_total === undefined) { // precio_total puede ser 0
            return res.status(400).json({ "Success": false, "Mensaje": "Nombre y precio total del paquete son requeridos." });
        }
        if (parseFloat(req.body.precio_total) < 0) {
             return res.status(400).json({ "Success": false, "Mensaje": "El precio total del paquete no puede ser negativo." });
        }

        if (!req.body.servicios || !Array.isArray(req.body.servicios)) {
             return res.status(400).json({ "Success": false, "Mensaje": "La lista de servicios es inválida." });
        }
        
        // Si se permiten paquetes sin servicios, esta validación debe ajustarse o eliminarse.
        // Por el momento, el modelo los permite, así que comentaré la validación estricta.
        /*
        if (req.body.servicios.length === 0) {
            return res.status(400).json({ "Success": false, "Mensaje": "El paquete debe tener al menos un servicio." });
        }
        */

        for (let servicio of req.body.servicios) {
            if (servicio.servicio_id === undefined || servicio.cantidad === undefined || servicio.precio_unitario === undefined) {
                return res.status(400).json({ "Success": false, "Mensaje": "Todos los servicios deben tener ID de servicio, cantidad y precio unitario." });
            }
            if (parseFloat(servicio.cantidad) <= 0 || parseFloat(servicio.precio_unitario) < 0) { // precio_unitario podría ser 0 si el servicio es gratis en el paquete
                return res.status(400).json({ "Success": false, "Mensaje": "Cantidad debe ser mayor a 0 y precio unitario no puede ser negativo para los servicios." });
            }
        }

        // Mapeo de datos del request al formato que espera el modelo
        var data = {
            paquete_id: req.body.paquete_id, // Para identificar si es creación o modificación
            nombre_paquete: req.body.nombre_paquete,
            precio_paquete: parseFloat(req.body.precio_total), // Convertir a número y usar 'precio_paquete' como espera el modelo
            fec_ini: req.body.fec_ini,
            fec_fin: req.body.fec_fin,
            activo: req.body.activo, // El modelo lo manejará si es undefined
            servicios: req.body.servicios.map(s => ({ // Asegurar que los números sean flotantes
                ...s,
                cantidad: parseFloat(s.cantidad),
                precio_unitario: parseFloat(s.precio_unitario)
            }))
        };

        if (data.paquete_id == 0 || !data.paquete_id) { // 0, null, o undefined indican nuevo paquete
            // Crear nuevo paquete
            objPaqueteModel.guardarPaquete(data).then(result => {
                res.status(201).json({ "Success": true, "Mensaje": "Paquete creado exitosamente.", "Data": { paquete_id: result.paquete_id } });
            }).catch(error => {
                console.error("Error en controller guardarPaquete (crear):", error);
                res.status(500).json({ "Success": false, "Mensaje": `Error al crear el paquete: ${error.message}` });
            });
        } else {
            // Modificar paquete existente
            objPaqueteModel.modificarPaquete(data).then(() => {
                res.status(200).json({ "Success": true, "Mensaje": "Paquete modificado exitosamente." });
            }).catch(error => {
                console.error(`Error en controller guardarPaquete (modificar ${data.paquete_id}):`, error);
                res.status(500).json({ "Success": false, "Mensaje": `Error al modificar el paquete: ${error.message}` });
            });
        }
    },


    // Eliminar paquete
    eliminarPaquete: (req, res) => {
        // DEBUG: Vamos a ver qué está llegando exactamente
        console.log('=== DEBUG ELIMINAR PAQUETE ===');
        console.log('req.params:', req.params);
        console.log('req.params.id:', req.params.id);
        console.log('req.body:', req.body);
        console.log('req.url:', req.url);
        console.log('req.method:', req.method);
        console.log('================================');

        const paqueteId = req.params.id;

        if (!paqueteId || paqueteId === 'undefined' || paqueteId === 'null') {
            console.error('❌ ID de paquete no válido:', paqueteId);
            return res.status(400).json({ 
                "Success": false, 
                "Mensaje": `ID de paquete es requerido. Recibido: ${paqueteId}` 
            });
        }

        console.log('✅ ID de paquete válido:', paqueteId);

        const data = { paquete_id: paqueteId };
        
        objPaqueteModel.eliminarPaquete(data)
            .then(() => {
                console.log('✅ Paquete eliminado exitosamente:', paqueteId);
                res.status(200).json({ 
                    "Success": true, 
                    "Mensaje": "Paquete eliminado exitosamente." 
                });
            })
            .catch(error => {
                console.error(`❌ Error en controller eliminarPaquete (${paqueteId}):`, error);
                res.status(500).json({ 
                    "Success": false, 
                    "Mensaje": "Error al eliminar el paquete." 
                });
            });
    },

    // Activar/Desactivar un paquete
    cambiarEstadoPaquete: (req, res) => {
        const paqueteId = req.params.id; // Comúnmente el ID viene por URL para este tipo de acción
        const { activo } = req.body;

        if (activo === undefined) {
            return res.status(400).json({ "Success": false, "Mensaje": "El estado 'activo' (true/false) es requerido." });
        }
        if (typeof activo !== 'boolean') {
             return res.status(400).json({ "Success": false, "Mensaje": "El estado 'activo' debe ser un valor booleano." });
        }

        objPaqueteModel.cambiarEstadoPaquete(paqueteId, activo).then((result) => {
            // objDao.ejecutar usualmente devuelve un objeto con rowCount o similar.
            // Aquí asumimos que si no hay error, la operación fue exitosa.
            // Podrías verificar result.rowCount si tu DAO lo proporciona.
            res.status(200).json({ "Success": true, "Mensaje": `Paquete ${activo ? 'activado' : 'desactivado'} correctamente.` });
        }).catch(error => {
            console.error(`Error en controller cambiarEstadoPaquete (${paqueteId}):`, error);
            res.status(500).json({ "Success": false, "Mensaje": "Error al cambiar el estado del paquete." });
        });
    }
};