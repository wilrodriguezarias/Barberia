// servicios-cliente.js - Frontend del cliente para servicios con sistema de citas
var _serviciosCliente = [];

/**
 * Función principal para cargar servicios desde la API
 */
function cargarServicios() {
    const url = 'http://localhost:2288/servicio/obtenerServicios';
    
    mostrarCargandoServicios(true);
    
    $.ajax({
        url: url,
        type: 'GET',
        dataType: 'json',
        success: function(response) {
            mostrarCargandoServicios(false);
            if (response.Success) {
                _serviciosCliente = response.Data.filter(s => s.estado == 1); // Solo activos
                renderizarServicios(_serviciosCliente);
                console.log('Servicios activos cargados:', _serviciosCliente.length);
            } else {
                console.error('Error del servidor:', response.Mensaje);
                mostrarErrorServicios('Error al cargar servicios: ' + response.Mensaje);
            }
        },
        error: function(xhr, status, error) {
            mostrarCargandoServicios(false);
            console.error('Error AJAX:', error);
            mostrarErrorServicios('Error de conexión al cargar servicios');
        }
    });
}


/**
 * Renderizar servicios en la página usando las clases existentes
 */
function renderizarServicios(servicios) {
    const contenedor = $('#servicios-container'); // Usar el contenedor específico
    
    if (!contenedor.length) {
        console.error('Contenedor #servicios-container no encontrado');
        return;
    }
    
    // Limpiar contenedor
    contenedor.empty();
    
    if (servicios.length === 0) {
        mostrarMensajeVacioServicios();
        return;
    }
    
    // Crear HTML para cada servicio usando las clases existentes
    servicios.forEach(function(servicio) {
        const servicioHTML = crearTarjetaServicio(servicio);
        contenedor.append(servicioHTML);
    });
}

/**
 * Función para formatear la duración desde formato interval de PostgreSQL
 */
function formatearDuracion(duracion) {
    if (!duracion) return 'No especificada';
    
    console.log('Duración recibida:', duracion, 'Tipo:', typeof duracion);
    
    let duracionStr = '';
    
    // Si es un objeto (interval de PostgreSQL)
    if (typeof duracion === 'object') {
        // Intentar extraer las propiedades del interval
        if (duracion.hours !== undefined || duracion.minutes !== undefined) {
            const horas = duracion.hours || 0;
            const minutos = duracion.minutes || 0;
            duracionStr = `${horas.toString().padStart(2, '0')}:${minutos.toString().padStart(2, '0')}:00`;
        } else {
            // Si no tiene esas propiedades, convertir a string
            duracionStr = duracion.toString();
        }
    } else {
        duracionStr = duracion.toString();
    }
    
    // Si viene como string en formato HH:MM:SS, cortamos los segundos
    if (typeof duracionStr === 'string' && duracionStr.includes(':')) {
        const partes = duracionStr.split(':');
        if (partes.length >= 2) {
            const horas = partes[0];
            const minutos = partes[1];
            
            // Retornar solo HH:MM (sin segundos)
            return `${horas}:${minutos}`;
        }
    }
    
    // Si no es un formato reconocido, devolver tal como viene
    return duracionStr || 'No especificada';
}

/**
 * Crear HTML para una tarjeta de servicio usando las clases existentes
 */
function crearTarjetaServicio(servicio) {
    const imagenUrl = servicio.imagen_url || 'assets/img/gallery/service-default.jpg';
    const precio = parseFloat(servicio.precio || 0).toFixed(2);
    const duracion = formatearDuracion(servicio.duracion_estimada);
    const descripcion = servicio.descripcion || 'Servicio profesional de barbería';
    
    return `
        <div class="col-xl-4 col-lg-4 col-md-6 servicio-item">
            <div class="services-caption text-center mb-30">
                <div class="service-icon">
                    <img style="width: 150px; height: 150px; object-fit: cover; margin-bottom: 10px; border-radius: 10px;" 
                         src="${imagenUrl}" 
                         alt="${servicio.nombre}"
                         onerror="this.src='assets/img/gallery/service-default.jpg'">
                </div> 
                <div class="service-cap">
                    <h4><a href="#">${servicio.nombre}</a></h4>
                    <p>${descripcion}</p>
                    <p style="font-size: 14px; color: #666; margin: 5px 0;">
                        <strong>Duración:</strong> ${duracion}
                    </p>
                    <p style="font-size: 16px; color: #d19f68; font-weight: bold;">
                        Bs. ${precio}
                    </p>
                    <button class="btn-reservar" 
                            onclick="abrirModalCita(${servicio.service_id})">
                        Reservar Cita
                    </button>
                </div>
            </div>
        </div>
    `;
}

/**
 * Abrir modal de citas con datos reales del servicio
 * CONECTA CON EL SISTEMA DE CITAS MANTENIENDO TU MODAL ORIGINAL
 */
function abrirModalCita(serviceId) {
    const servicio = _serviciosCliente.find(s => s.service_id === serviceId);
    
    if (!servicio) {
        console.error('Servicio no encontrado:', serviceId);
        mostrarNotificacionServicio('Servicio no encontrado', 'error');
        return;
    }
    
    // Verificar que el usuario esté logueado
    const usuarioId = localStorage.getItem('usuario_id');
    if (!usuarioId) {
        alert('Debe iniciar sesión para agendar una cita');
        window.location.href = 'login.html';
        return;
    }
    
    // Formatear datos para el sistema de citas
    const precio = parseFloat(servicio.precio || 0).toFixed(2);
    const duracion = formatearDuracion(servicio.duracion_estimada);
    
    // Llamar a la función openModal con el ID del servicio
    if (typeof openModal === 'function') {
        openModal(
            servicio.nombre,     // nombre del servicio
            duracion,            // duración estimada  
            `Bs. ${precio}`,     // precio formateado
            servicio.service_id  // ID del servicio - ESTE ES EL PARÁMETRO IMPORTANTE
        );
    } else {
        console.error('Función openModal no encontrada. Verifique que cita-servicio.js esté cargado.');
        mostrarNotificacionServicio('Error al abrir formulario de reserva', 'error');
    }
    
    console.log('Modal de cita abierto para servicio:', servicio.nombre, 'ID:', servicio.service_id);
}

/**
 * Función de compatibilidad con el modal anterior
 * MANTIENE COMPATIBILIDAD CON CÓDIGO EXISTENTE
 */
function abrirModalServicio(serviceId) {
    // Redirigir a la nueva función de citas
    abrirModalCita(serviceId);
}

/**
 * Función para obtener un servicio específico por ID (si necesitas más detalles)
 */
function obtenerServicioPorId(serviceId) {
    const url = `http://localhost:2288/servicio/obtenerServicio/${serviceId}`;
    
    return new Promise((resolve, reject) => {
        $.ajax({
            url: url,
            type: 'GET',
            dataType: 'json',
            success: function(response) {
                if (response.Success) {
                    resolve(response.Data);
                } else {
                    reject(response.Mensaje);
                }
            },
            error: function(xhr, status, error) {
                reject('Error de conexión: ' + error);
            }
        });
    });
}

/**
 * Filtrar servicios por nombre
 */
function filtrarServicios(busqueda) {
    const serviciosFiltrados = _serviciosCliente.filter(servicio => 
        servicio.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
        servicio.descripcion.toLowerCase().includes(busqueda.toLowerCase())
    );
    renderizarServicios(serviciosFiltrados);
}

/**
 * Filtrar servicios por rango de precio
 */
function filtrarServiciosPorPrecio(precioMin, precioMax) {
    const serviciosFiltrados = _serviciosCliente.filter(servicio => {
        const precio = parseFloat(servicio.precio);
        return precio >= precioMin && precio <= precioMax;
    });
    renderizarServicios(serviciosFiltrados);
}

/**
 * Mostrar mensaje de carga
 */
function mostrarCargandoServicios(mostrar) {
    const contenedor = $('#servicios-container');
    if (mostrar) {
        contenedor.html(`
            <div class="col-12 text-center">
                <div class="services-caption text-center mb-30">
                    <div class="service-icon">
                        <i class="fas fa-spinner fa-spin fa-3x" style="color: #d19f68;"></i>
                    </div>
                    <div class="service-cap">
                        <h4>Cargando servicios...</h4>
                        <p>Por favor espera un momento</p>
                    </div>
                </div>
            </div>
        `);
    }
}

/**
 * Mostrar mensaje cuando no hay servicios
 */
function mostrarMensajeVacioServicios() {
    const contenedor = $('#servicios-container');
    contenedor.html(`
        <div class="col-12 text-center">
            <div class="services-caption text-center mb-30">
                <div class="service-icon">
                    <i class="fas fa-cut fa-3x" style="color: #ccc;"></i>
                </div>
                <div class="service-cap">
                    <h4>No hay servicios disponibles</h4>
                    <p>Vuelve pronto para ver nuestros servicios</p>
                </div>
            </div>
        </div>
    `);
}

/**
 * Mostrar mensajes de error
 */
function mostrarErrorServicios(mensaje) {
    const contenedor = $('#servicios-container');
    contenedor.html(`
        <div class="col-12 text-center">
            <div class="services-caption text-center mb-30">
                <div class="service-icon">
                    <i class="fas fa-exclamation-triangle fa-3x" style="color: #dc3545;"></i>
                </div>
                <div class="service-cap">
                    <h4>Error al cargar servicios</h4>
                    <p>${mensaje}</p>
                    <button class="btn-reservar" onclick="cargarServicios()">Reintentar</button>
                </div>
            </div>
        </div>
    `);
}

/**
 * Mostrar notificaciones
 */
function mostrarNotificacionServicio(mensaje, tipo = 'info') {
    // Si tienes toastr
    if (typeof toastr !== 'undefined') {
        toastr[tipo](mensaje);
        return;
    }
    
    // Crear notificación personalizada
    const alertClass = tipo === 'error' ? 'alert-danger' : 
                      tipo === 'success' ? 'alert-success' : 'alert-info';
    
    const notificacion = $(`
        <div class="alert ${alertClass} alert-dismissible fade show position-fixed" 
             style="top: 20px; right: 20px; z-index: 99999; max-width: 400px;">
            ${mensaje}
            <button type="button" class="btn-close" onclick="$(this).parent().remove();" 
                    style="background: none; border: none; color: white; font-size: 20px; float: right;">&times;</button>
        </div>
    `);
    
    $('body').append(notificacion);
    
    // Auto-remover después de 5 segundos
    setTimeout(() => {
        notificacion.fadeOut(() => notificacion.remove());
    }, 5000);
}

/**
 * Obtener servicios más populares (puedes implementar lógica específica)
 */
function obtenerServiciosPopulares() {
    // Por ahora retorna los primeros 3 servicios
    return _serviciosCliente.slice(0, 3);
}

/**
 * Obtener servicios por rango de precio
 */
function obtenerServiciosPorRango(min, max) {
    return _serviciosCliente.filter(servicio => {
        const precio = parseFloat(servicio.precio);
        return precio >= min && precio <= max;
    });
}

/**
 * Validar disponibilidad de servicio usando el sistema de citas
 */
function validarDisponibilidadServicio(serviceId, fecha, hora) {
    // Esta función conecta con el sistema de verificación de disponibilidad
    return new Promise((resolve, reject) => {
        if (typeof solicitudAjax === 'function') {
            solicitudAjax(`cita/disponibilidad/${fecha}/${hora}`, 
                function(response) {
                    if (response.Success) {
                        resolve(response.Data.disponible);
                    } else {
                        reject(response.Mensaje);
                    }
                }, 
                null, 'JSON', 'GET'
            );
        } else {
            // Fallback: asumir disponible si no hay sistema de verificación
            resolve(true);
        }
    });
}

/**
 * Función de utilidad para obtener servicio por ID desde la cache local
 */
function obtenerServicioCacheado(serviceId) {
    return _serviciosCliente.find(s => s.service_id === serviceId);
}

/**
 * Inicializar cuando el documento esté listo
 */
$(document).ready(function() {
    // Cargar servicios al inicio
    cargarServicios();
    
    // Event listener para buscador de servicios si existe
    $('#buscar-servicios').on('input', function() {
        const busqueda = $(this).val();
        if (busqueda.length >= 2 || busqueda.length === 0) {
            filtrarServicios(busqueda);
        }
    });
    
    // Event listener para filtro de precio si existe
    $('#filtro-precio').on('change', function() {
        const rango = $(this).val().split('-');
        if (rango.length === 2) {
            const min = parseFloat(rango[0]);
            const max = parseFloat(rango[1]);
            filtrarServiciosPorPrecio(min, max);
        } else {
            renderizarServicios(_serviciosCliente); // Mostrar todos
        }
    });
    
    console.log('Sistema de servicios del cliente con citas inicializado');
});