// public/js/citas.js - Gestión de citas con servicios y paquetes unificados

// Variables globales
let citasData = [];
let citasOriginales = []; // Para mantener copia completa
let paginaActual = 1;
let citasPorPagina = 10;
let totalCitas = 0;

// Event listeners
$(document).ready(function() {
    cargarCitas();
    
    // Event listener para refrescar tabla
    $('#btnRefrescar').click(function () {
        $('#fechaInicio').val('');
        $('#fechaFin').val('');
        $('#filtroEstado').val('todos');
        cargarCitas();
    });
});

/**
 * Cargar todas las citas desde el backend
 */
function cargarCitas() {
    console.log('Cargando citas...');
    mostrarCargando();
    
    const API_BASE_URL = 'http://localhost:2288'; 

    $.ajax({
        url: `${API_BASE_URL}/cita/todas`,
        type: 'GET',
        dataType: 'json',
        success: function(response) {
            console.log('Respuesta del servidor:', response);
            if (response.Success) {
                citasData = response.Data.map(cita => {
                    cita.estado = parseInt(cita.estado, 10);
                    return cita;
                }) || [];
                
                citasOriginales = [...citasData];
                totalCitas = citasData.length;
                
                console.log(`${totalCitas} citas cargadas`);
                console.log('Muestra de datos:', citasData.slice(0, 3));
                
                $('#filtroEstado').val('todos');
                
                actualizarTablaCitas();
                actualizarPaginacion();
                actualizarInfoPaginacion();
                
                toastr.success(`${totalCitas} citas cargadas correctamente`);
            } else {
                toastr.error('Error al cargar las citas: ' + response.Mensaje);
                $('#tblCitas tbody').html('<tr><td colspan="10" class="text-center">Error al cargar datos</td></tr>');
            }
        },
        error: function() {
            toastr.error('No se pudo conectar con el servidor para cargar las citas.');
            $('#tblCitas tbody').html('<tr><td colspan="10" class="text-center">Error de conexión</td></tr>');
        },
        complete: function() {
            ocultarCargando();
        }
    });
}

/**
 * Actualizar la tabla de citas con los datos actuales
 */
function actualizarTablaCitas() {
    const tbody = $('#tblCitas tbody');
    tbody.empty();
    
    if (citasData.length === 0) {
        tbody.html('<tr><td colspan="9" class="text-center text-muted">No hay citas para mostrar</td></tr>');
        return;
    }
    
    const inicio = (paginaActual - 1) * citasPorPagina;
    const fin = Math.min(inicio + citasPorPagina, citasData.length);
    const citasPagina = citasData.slice(inicio, fin);
    
    let contador = inicio + 1;
    
    citasPagina.forEach(function(cita) {
        let botonEditarHTML = '';

        if (cita.estado === 1) { // Solo se puede editar si está Pendiente
            botonEditarHTML = `
                <button type="button" class="btn btn-warning btn-sm" onclick="cambiarEstadoCita(${cita.cita_id}, ${cita.estado})" title="Cambiar estado">
                    <i class="mdi mdi-pencil"></i>
                </button>
            `;
        }

        // ACTUALIZADO: Usar función para descripción completa
        const tipoIcono = obtenerIconoTipo(cita);
        const descripcionCompleta = obtenerDescripcionCompleta(cita);

        const fila = `
            <tr>
                <td>${contador}</td>
                <td>${cita.cliente_nombre} ${cita.cliente_apellido}</td>
                <td>${cita.cliente_email}</td>
                <td>${formatearFecha(cita.date)}</td>
                <td>${formatearHora(cita.hora)}</td>
                <td>
                    <div class="d-flex align-items-center">
                        <span class="mr-2">${tipoIcono}</span>
                        ${descripcionCompleta}
                    </div>
                </td>
                <td><span class="badge ${obtenerClaseEstado(cita.estado)}">${formatearEstado(cita.estado)}</span></td>
                <td>Bs. ${parseFloat(cita.total).toFixed(2)}</td>
                <td>
                    <div class="btn-group" role="group">
                        <button type="button" class="btn btn-info btn-sm" onclick="verDetalleCita(${cita.cita_id})" title="Ver detalle">
                            <i class="mdi mdi-eye"></i>
                        </button>
                        ${botonEditarHTML}
                    </div>
                </td>
            </tr>
        `;
        tbody.append(fila);
        contador++;
    });
}
/**
 * NUEVO: Obtener el nombre del servicio o paquete
 */
function obtenerNombreServicioPaquete(cita) {
    if (cita.tipo_cita === 'paquete') {
        return cita.paquete_nombre || 'Paquete sin nombre';
    } else {
        return cita.servicio_nombre || 'Servicio sin nombre';
    }
}

function obtenerDescripcionCompleta(cita) {
    if (cita.tipo_cita === 'paquete') {
        // Para paquetes: mostrar nombre del paquete y servicios incluidos
        const servicios = cita.servicios_nombres || '';
        const serviciosCortos = servicios.length > 50 ? servicios.substring(0, 50) + '...' : servicios;
        
        return `
            <div>
                <strong>${cita.paquete_nombre}</strong>
                <br><small class="text-muted">${cita.total_servicios} servicios: ${serviciosCortos}</small>
               
            </div>
        `;
    } else {
        // Para servicios individuales: mostrar solo el servicio
        return `
            <div>
                <strong>${cita.servicio_nombre}</strong>
                
            </div>
        `;
    }
}

/**
 * NUEVO: Obtener icono según el tipo de cita
 */
function obtenerIconoTipo(cita) {
    if (cita.tipo_cita === 'paquete') {
        return '<i class="mdi mdi-package-variant text-primary" title="Paquete"></i>';
    } else {
        return '<i class="mdi mdi-content-cut text-success" title="Servicio"></i>';
    }
}

/**
 * NUEVO: Ver detalle completo de una cita
 */
function verDetalleCita(citaId) {
    console.log('Viendo detalle de cita:', citaId);
    
    const API_BASE_URL = 'http://localhost:2288';
    
    $.ajax({
        url: `${API_BASE_URL}/cita/${citaId}`,
        type: 'GET',
        dataType: 'json',
        success: function(response) {
            if (response.Success) {
                mostrarDetalleEnModal(response.Data);
            } else {
                toastr.error('Error al cargar el detalle: ' + response.Mensaje);
            }
        },
        error: function() {
            toastr.error('No se pudo cargar el detalle de la cita.');
        }
    });
}

/**
 * NUEVO: Mostrar el detalle de la cita en el modal
 */
function mostrarDetalleEnModal(cita) {
    let contenidoDetalle = '';
    
    if (cita.tipo_cita === 'paquete') {
        // Detalle para paquetes con lista de servicios
        contenidoDetalle = `
            <div class="row">
                <div class="col-md-6">
                    <h6><i class="mdi mdi-account"></i> Información del Cliente</h6>
                    <p><strong>Nombre:</strong> ${cita.cliente_nombre} ${cita.cliente_apellido}</p>
                    <p><strong>Email:</strong> ${cita.cliente_email}</p>
                    ${cita.cliente_telefono ? `<p><strong>Teléfono:</strong> ${cita.cliente_telefono}</p>` : ''}
                </div>
                <div class="col-md-6">
                    <h6><i class="mdi mdi-calendar"></i> Información de la Cita</h6>
                    <p><strong>Fecha:</strong> ${formatearFecha(cita.date)}</p>
                    <p><strong>Hora:</strong> ${formatearHora(cita.hora)}</p>
                    <p><strong>Estado:</strong> <span class="badge ${obtenerClaseEstado(cita.estado)}">${formatearEstado(cita.estado)}</span></p>
                </div>
            </div>
            <hr>
            <div class="row">
                <div class="col-12">
                    <h6><i class="mdi mdi-package-variant text-primary"></i> Información del Paquete</h6>
                    <div class="card bg-light">
                        <div class="card-body">
                            <h5 class="card-title" style="color:#191c24">${cita.paquete_nombre}</h5>
                            ${cita.paquete_descripcion ? `<p style="color:#191c24">${cita.paquete_descripcion}</p>` : ''}
                            
                            <div class="row mt-3">
                                <div class="col-md-4">
                                    <strong style="color:#191c24">Servicios incluidos:</strong>
                                    <span style="color:#191c24" class="badge badge-info">${cita.total_servicios}</span>
                                </div>
                                <div class="col-md-4">
                                    <strong style="color:#191c24">Duración total:</strong>
                                    <span style="color:#191c24" class="badge badge-secondary">${cita.duracion_total} min</span>
                                </div>
                                <div class="col-md-4">
                                    <strong style="color:#191c24">Total a pagar:</strong>
                                    <span style="color:#191c24" class="badge badge-success">Bs. ${parseFloat(cita.total).toFixed(2)}</span>
                                </div>
                            </div>
                            
                            <hr>
                            <h6  style="color:#191c24">📋 Servicios del Paquete:</h6>
                            <div class="bg-white p-2 rounded border" style="color:#191c24">
                                ${formatearListaServicios(cita.servicios_nombres)}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            ${cita.nota ? `<hr><p style="color:#191c24"><strong style="color:#191c24">📝 Nota:</strong> ${cita.nota}</p>` : ''}
        `;
    } else {
        // Detalle para servicios individuales
        contenidoDetalle = `
            <div class="row">
                <div class="col-md-6">
                    <h6><i class="mdi mdi-account"></i> Información del Cliente</h6>
                    <p><strong>Nombre:</strong> ${cita.cliente_nombre} ${cita.cliente_apellido}</p>
                    <p><strong>Email:</strong> ${cita.cliente_email}</p>
                    ${cita.cliente_telefono ? `<p><strong>Teléfono:</strong> ${cita.cliente_telefono}</p>` : ''}
                </div>
                <div class="col-md-6">
                    <h6><i class="mdi mdi-calendar"></i> Información de la Cita</h6>
                    <p><strong>Fecha:</strong> ${formatearFecha(cita.date)}</p>
                    <p><strong>Hora:</strong> ${formatearHora(cita.hora)}</p>
                    <p><strong>Estado:</strong> <span class="badge ${obtenerClaseEstado(cita.estado)}">${formatearEstado(cita.estado)}</span></p>
                </div>
            </div>
            <hr>
            <div class="row">
                <div class="col-12">
                    <h6><i class="mdi mdi-content-cut text-success"></i> Información del Servicio</h6>
                    <div class="card bg-light">
                        <div class="card-body">
                            <h5 style="color:#191c24" class="card-title">${cita.servicio_nombre}</h5>
                            ${cita.servicio_descripcion ? `<p style="color:#191c24">${cita.servicio_descripcion}</p>` : ''}
                            
                            <div class="row mt-3">
                                <div class="col-md-6">
                                    <strong style="color:#191c24">Duración estimada:</strong>
                                    <span style="color:#191c24" class="badge badge-secondary">${cita.duracion_total} min</span>
                                </div>
                                <div class="col-md-6">
                                    <strong style="color:#191c24">Total a pagar:</strong>
                                    <span style="color:#191c24" class="badge badge-success">Bs. ${parseFloat(cita.total).toFixed(2)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            ${cita.nota ? `<hr><p style="color:#191c24"><strong >📝 Nota:</strong> ${cita.nota}</p>` : ''}
        `;
    }
    
    $('#detalleCitaContent').html(contenidoDetalle);
    $('#detalleCitaModal').modal('show');
}

function formatearListaServicios(serviciosTexto) {
    if (!serviciosTexto) return '<em>Sin servicios especificados</em>';
    
    const servicios = serviciosTexto.split(', ');
    let html = '<ul class="mb-0">';
    
    servicios.forEach(servicio => {
        html += `<li>✂️ ${servicio.trim()}</li>`;
    });
    
    html += '</ul>';
    return html;
}

/**
 * Cambiar estado de una cita
 */
function cambiarEstadoCita(citaId, estadoActual) {
    console.log('Cambiando estado de cita:', citaId, estadoActual);
    
    const opciones = [
        { valor: 1, texto: '🟡 Pendiente' },
        { valor: 0, texto: '🟢 Completada' },
        { valor: -1, texto: '🔴 Cancelada' }
    ];
    
    let selectOptions = '';
    opciones.forEach(opcion => {
        const selected = opcion.valor === estadoActual ? 'selected' : '';
        selectOptions += `<option value="${opcion.valor}" ${selected}>${opcion.texto}</option>`;
    });
    
    const contenido = `
        <div class="form-group">
            <label for="nuevoEstado">Nuevo Estado:</label>
            <select class="form-control" id="nuevoEstado">
                ${selectOptions}
            </select>
        </div>
    `;
    
    $('#cambiarEstadoContent').html(contenido);
    $('#cambiarEstadoModal').modal('show');
    
    $('#cambiarEstadoModal').data('cita-id', citaId);
}

/**
 * Confirmar cambio de estado
 */
function confirmarCambioEstado() {
    const citaId = $('#cambiarEstadoModal').data('cita-id');
    const nuevoEstado = parseInt($('#nuevoEstado').val(), 10);
    
    if (isNaN(nuevoEstado)) {
        toastr.warning('Por favor seleccione un estado');
        return;
    }
    
    console.log(`Confirmando cambio de estado para cita ID: ${citaId} al nuevo estado: ${nuevoEstado}`);
    
    const API_BASE_URL = 'http://localhost:2288';

    $.ajax({
        url: `${API_BASE_URL}/cita/${citaId}/estado`,
        type: 'PUT',
        contentType: 'application/json',
        data: JSON.stringify({ estado: nuevoEstado }),
        dataType: 'json',
        
        success: function(response) {
            if (response.Success) {
                toastr.success(response.Mensaje || 'Estado actualizado correctamente');
                $('#cambiarEstadoModal').modal('hide');
                cargarCitas();
            } else {
                toastr.error(response.Mensaje || 'Ocurrió un error al actualizar el estado.');
            }
        },
        error: function(jqXHR, textStatus, errorThrown) {
            console.error('Error en la solicitud AJAX:', textStatus, errorThrown);
            const errorMsg = jqXHR.responseJSON ? jqXHR.responseJSON.Mensaje : 'No se pudo conectar con el servidor.';
            toastr.error('Error: ' + errorMsg);
        }
    });
}

/**
 * Filtrar citas por estado
 */
function filtrarPorEstado(estadoSeleccionado) {
    console.log('Filtrando por estado:', estadoSeleccionado);
    
    if (estadoSeleccionado === 'todos') {
        citasData = [...citasOriginales];
        toastr.info(`Mostrando todas las ${citasData.length} citas`);
    } else {
        const estadoNumerico = parseInt(estadoSeleccionado, 10);
        citasData = citasOriginales.filter(cita => cita.estado === estadoNumerico);
        toastr.info(`${citasData.length} citas encontradas con estado: ${formatearEstado(estadoNumerico)}`);
    }

    totalCitas = citasData.length;
    paginaActual = 1;
    
    actualizarTablaCitas();
    actualizarPaginacion();
    actualizarInfoPaginacion();
}

/**
 * Formatear estado para mostrar
 */
function formatearEstado(estado) {
    const estados = {
        1: 'Pendiente',
        0: 'Completada',
        '-1': 'Cancelada'
    };
    return estados[estado] || 'Desconocido';
}

/**
 * Obtener clase CSS para el estado
 */
function obtenerClaseEstado(estado) {
    const clases = {
        1: 'badge-warning',
        0: 'badge-success',
        '-1': 'badge-danger'
    };
    return clases[estado] || 'badge-secondary';
}

// --- FUNCIONES DE PAGINACIÓN Y UTILIDADES (Sin cambios significativos) ---

function actualizarPaginacion() {
    const totalPaginas = Math.ceil(totalCitas / citasPorPagina);
    const paginacion = $('#paginacion');
    paginacion.empty();

    if (totalPaginas === 0) return;

    const anteriorClass = paginaActual === 1 ? 'disabled' : '';
    paginacion.append(`
        <li class="page-item ${anteriorClass}">
            <a class="page-link" href="#" onclick="cambiarPagina(${paginaActual - 1})" tabindex="-1">Anterior</a>
        </li>
    `);

    const inicio = Math.max(1, paginaActual - 2);
    const fin = Math.min(totalPaginas, paginaActual + 2);

    for (let i = inicio; i <= fin; i++) {
        const activeClass = i === paginaActual ? 'active' : '';
        paginacion.append(`
            <li class="page-item ${activeClass}">
                <a class="page-link" href="#" onclick="cambiarPagina(${i})">${i}</a>
            </li>
        `);
    }

    const siguienteClass = paginaActual === totalPaginas ? 'disabled' : '';
    paginacion.append(`
        <li class="page-item ${siguienteClass}">
            <a class="page-link" href="#" onclick="cambiarPagina(${paginaActual + 1})">Siguiente</a>
        </li>
    `);
}

function actualizarInfoPaginacion() {
    const inicio = Math.min((paginaActual - 1) * citasPorPagina + 1, totalCitas);
    const fin = Math.min(paginaActual * citasPorPagina, totalCitas);
    
    $('#inicio').text(totalCitas > 0 ? inicio : 0);
    $('#fin').text(fin);
    $('#total').text(totalCitas);
}

function cambiarPagina(nuevaPagina) {
    const totalPaginas = Math.ceil(totalCitas / citasPorPagina);
    
    if (nuevaPagina >= 1 && nuevaPagina <= totalPaginas) {
        paginaActual = nuevaPagina;
        actualizarTablaCitas();
        actualizarPaginacion();
        actualizarInfoPaginacion();
    }
}

function formatearFecha(fecha) {
    if (!fecha) return 'N/A';
    const fechaStr = fecha.substring(0, 10);
    const [anio, mes, dia] = fechaStr.split('-');
    return `${dia}/${mes}/${anio}`;
}

function formatearHora(hora) {
    if (!hora) return 'N/A';
    const horaLimpia = hora.substring(0, 5);
    const [horas, minutos] = horaLimpia.split(':');
    const fechaObj = new Date();
    fechaObj.setHours(parseInt(horas), parseInt(minutos));
    return fechaObj.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: true });
}

function mostrarCargando() {
    $('#tblCitas tbody').html('<tr><td colspan="10" class="text-center"><i class="mdi mdi-loading mdi-spin"></i> Cargando...</td></tr>');
}

function ocultarCargando() {
    // La función actualizarTablaCitas se encarga de limpiar el contenido
}

function filtrarPorFecha() {
    const inicio = $('#fechaInicio').val();
    const fin = $('#fechaFin').val();

    if (!inicio || !fin) {
        toastr.warning('Selecciona ambas fechas para aplicar el filtro');
        return;
    }

    const fechaInicio = new Date(inicio);
    const fechaFin = new Date(fin);

    if (fechaFin < fechaInicio) {
        toastr.error('La fecha final no puede ser anterior a la fecha inicial');
        return;
    }

    citasData = citasOriginales.filter(cita => {
        const fechaCita = new Date(cita.date);
        return fechaCita >= fechaInicio && fechaCita <= fechaFin;
    });

    totalCitas = citasData.length;
    paginaActual = 1;

    actualizarTablaCitas();
    actualizarPaginacion();
    actualizarInfoPaginacion();

    toastr.info(`Se encontraron ${citasData.length} citas en el rango de fechas`);
}

function minutosAHoras(minutos) {
    const total = Math.round(minutos); // quitar decimales exagerados
    const horas = Math.floor(total / 60);
    const mins = total % 60;
    return `${horas.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
}
