// servicioController.js:
const path = require('path');
const fs = require('fs');
const ServicioModel = require('../models/servicioModel'); // Verifica que esta ruta sea correcta
const objServicioModel = new ServicioModel();

const PORT = process.env.PORT || 2288; 

module.exports = {
    obtenerServicios: async (req, res) => {
        try {
            const servicios = await objServicioModel.obtenerServicios();
            const serviciosConURL = servicios.map(servicio => {
                if (servicio.imagen) {
                    servicio.imagen_url = `http://localhost:${PORT}/images/${servicio.imagen}`;
                } else {
                    servicio.imagen_url = null;
                }
                return servicio;
            });
            res.type('json');
            res.send({ "Success": true, "Data": serviciosConURL });
        } catch (error) {
            console.error('Error al obtener servicios:', error);
            res.type('json');
            res.status(500).send({ "Success": false, "Mensaje": error.message });
        }
    },

    // ------ FUNCIÓN AÑADIDA ------
    obtenerServicioPorId: async (req, res) => {
        try {
            const service_id = parseInt(req.params.id);
            if (isNaN(service_id)) {
                return res.status(400).send({ "Success": false, "Mensaje": "ID de servicio inválido." });
            }

            const servicio = await objServicioModel.obtenerServicioPorId(service_id);
            if (servicio) {
                if (servicio.imagen) {
                    servicio.imagen_url = `http://localhost:${PORT}/images/${servicio.imagen}`;
                } else {
                    servicio.imagen_url = null;
                }
                res.type('json');
                res.send({ "Success": true, "Data": servicio });
            } else {
                res.type('json');
                res.status(404).send({ "Success": false, "Mensaje": "Servicio no encontrado." });
            }
        } catch (error) {
            console.error('Error al obtener servicio por ID:', error);
            res.type('json');
            res.status(500).send({ "Success": false, "Mensaje": error.message });
        }
    },
    // ------ FIN DE FUNCIÓN AÑADIDA ------

    guardarServicio: async (req, res) => {
        const data = {
            service_id: parseInt(req.body.service_id) || 0,
            nombre: req.body.nombre,
            descripcion: req.body.descripcion,
            duracion_estimada: req.body.duracion_estimada,
            precio: req.body.precio,
            imagen: req.body.imagen
        };

        if (!data.nombre || !data.precio || !data.duracion_estimada) {
            return res.status(400).send({ "Success": false, "Mensaje": "Nombre, duración estimada y precio son requeridos." });
        }

        try {
            if (data.service_id === 0) {
                const nuevoServicioResult = await objServicioModel.guardarServicio(data);
                // Asumiendo que guardarServicio RETURNING service_id devuelve un array con el objeto { service_id: X }
                if (nuevoServicioResult && nuevoServicioResult.service_id) {
                    res.type('json');
                    res.send({ "Success": true, "Data": { service_id: nuevoServicioResult.service_id } });
                }
                else {
                    // Esto puede pasar si RETURNING no funcionó como se esperaba o la BD no devolvió el ID.
                    console.error('Error: No se pudo obtener el ID del nuevo servicio guardado.');
                    res.status(500).send({ "Success": false, "Mensaje": "Error al guardar el servicio, no se obtuvo ID." });
                }
            } else { 
                await objServicioModel.modificarServicio(data);
                res.type('json');
                res.send({ "Success": true, "Mensaje": "Servicio modificado exitosamente." });
            }
        } catch (error) {
            console.error('Error al guardar servicio:', error);
            res.type('json');
            res.status(500).send({ "Success": false, "Mensaje": error.message });
        }
    },

    eliminarServicio: async (req, res) => {
        const service_id = parseInt(req.body.service_id);

        if (!service_id || isNaN(service_id)) {
            return res.status(400).type('json').send({
                "Success": false,
                "Mensaje": "ID de servicio requerido o inválido."
            });
        }

        try {
            await objServicioModel.eliminarServicio({ service_id: service_id });
            console.log('Servicio eliminado exitosamente ID:', service_id);
            res.type('json');
            res.send({ "Success": true, "Mensaje": "Servicio eliminado exitosamente." });
        } catch (error) {
            console.error('Error al eliminar servicio:', error);
            res.type('json');
            res.status(500).send({ "Success": false, "Mensaje": "Error al eliminar: " + error.message });
        }
    },


    alternarEstadoServicio: async (req, res) => {
        const service_id = parseInt(req.body.service_id);
        if (!service_id || isNaN(service_id)) {
            return res.status(400).type('json').send({
                "Success": false,
                "Mensaje": "ID de servicio inválido."
            });
        }

        try {
            await objServicioModel.alternarEstadoServicio(service_id);
            res.type('json');
            res.send({ "Success": true, "Mensaje": "Estado del servicio actualizado correctamente." });
        } catch (error) {
            console.error('Error al alternar estado del servicio:', error);
            res.status(500).type('json').send({
                "Success": false,
                "Mensaje": "Error al cambiar el estado: " + error.message
            });
        }
    }


};

