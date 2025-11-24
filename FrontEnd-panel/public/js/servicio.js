// servicio.js (CON SUBIDA DE IMAGEN DIRECTA USANDO $.ajax)

var _datosServicios = [];
var _archivoSubidoServicio = null;
var _serviceIdParaEliminar = null;

let currentPageServicios = 1;
let recordsPerPageServicios = 5;
let totalRecordsServicios = 0;

// --- ENDPOINTS ---
// Asumimos que URL_BASE_GLOBAL (ej. 'http://localhost:2288') está en utiles.js
// y es usada por solicitudAjax. Para la subida directa, usaremos la URL completa.
const URL_BASE_PARA_SUBIDA_DIRECTA = 'http://localhost:2288'; // O obtén esto de una config global
const ENDPOINT_SERVICIO_BASE_RELATIVO = 'servicio'; // Para solicitudAjax
const ENDPOINT_UPLOAD_RELATIVO = '/upload-imagen';   // Para solicitudAjax (y para la subida directa)

// Configuración de Toastr
if (typeof toastr !== 'undefined') {
    toastr.options = {
      "closeButton": true,
      "progressBar": true,
      "positionClass": "toast-top-right",
      "timeOut": "5000"
    };
}

// --- FUNCIONES DE MANEJO DE IMAGEN ---
function subirImagenServicio(archivo) { // MODIFICADA para usar $.ajax directo
    return new Promise((resolve, reject) => {
        const formData = new FormData();
        formData.append('imagen', archivo); // El backend espera el campo 'imagen'
        
        $("#progresoSubidaServicio .progress-bar").css('width', '0%').attr('aria-valuenow', 0).text('0%');
        $("#progresoSubidaServicio").show();
        
        $.ajax({
            url: URL_BASE_PARA_SUBIDA_DIRECTA + ENDPOINT_UPLOAD_RELATIVO, // ej: http://localhost:2288/upload-imagen
            type: 'POST',
            data: formData,
            processData: false,   // <<< ESENCIAL para FormData
            contentType: false,   // <<< ESENCIAL para FormData
            xhr: function() {
                var xhr = new window.XMLHttpRequest();
                xhr.upload.addEventListener("progress", function(evt) {
                    if (evt.lengthComputable) {
                        var percentComplete = Math.round((evt.loaded / evt.total) * 100);
                        $("#progresoSubidaServicio .progress-bar")
                            .css('width', percentComplete + '%')
                            .attr('aria-valuenow', percentComplete)
                            .text(percentComplete + '%');
                    }
                }, false);
                return xhr;
            },
            success: function(response) {
                $("#progresoSubidaServicio").hide();
                if (response.Success) {
                    resolve(response.Data); // Esperamos { filename, path, url }
                } else {
                    reject(response.Mensaje || 'Error al subir imagen desde el servidor.');
                }
            },
            error: function(xhr, status, error) {
                $("#progresoSubidaServicio").hide();
                const errorMsg = xhr.responseJSON && xhr.responseJSON.Mensaje 
                                 ? xhr.responseJSON.Mensaje 
                                 : (xhr.statusText || xhr.responseText || error);
                reject('Error de conexión al subir la imagen: ' + errorMsg);
            }
        });
    });
}

function manejarSeleccionArchivoServicio() {
    const archivo = document.getElementById('fileImagenServicio').files[0];
    const errorDiv = $('#errorImagenServicio');
    errorDiv.hide().text('');

    if (archivo) {
        if (!archivo.type.startsWith('image/')) {
            errorDiv.text('Por favor seleccione un archivo de imagen válido.').show();
            toastr.error('Por favor seleccione un archivo de imagen válido.');
            _archivoSubidoServicio = null;
            $("#vistaPreviaServicio").hide();
            $('#fileImagenServicio').val('');
            return;
        }
        if (archivo.size > 5 * 1024 * 1024) { // 5MB
            errorDiv.text('El archivo es demasiado grande. Máximo 5MB.').show();
            toastr.error('El archivo es demasiado grande. Máximo 5MB.');
            _archivoSubidoServicio = null;
            $("#vistaPreviaServicio").hide();
            $('#fileImagenServicio').val('');
            return;
        }
        
        const reader = new FileReader();
        reader.onload = function(e) {
            $("#imgPreviaServicio").attr('src', e.target.result);
            $("#vistaPreviaServicio").show();
        };
        reader.readAsDataURL(archivo);
        _archivoSubidoServicio = archivo;
    } else {
        $("#vistaPreviaServicio").hide();
        _archivoSubidoServicio = null;
    }
}

// --- FUNCIONES CRUD PARA SERVICIOS ---
function limpiarFormularioServicio() {
    $('#formServicio')[0].reset();
    $('#hdnServiceId').val('0');
    $("#txtImagenServicio").val('');
    _archivoSubidoServicio = null;
    $('#fileImagenServicio').val('');
    $("#vistaPreviaServicio").hide();
    $("#imgPreviaServicio").attr('src', '#');
    $("#progresoSubidaServicio .progress-bar").css('width', '0%').attr('aria-valuenow', 0).text('0%');
    $("#progresoSubidaServicio").hide();
    $('#modalServicioLabel').text('Agregar Nuevo Servicio');
    $('#formServicio').removeClass('was-validated');
    $('#formServicio .is-invalid').removeClass('is-invalid');
}

function mostrarModalServicio(elemento) {
    limpiarFormularioServicio();
    if (elemento) { // Modo Edición
        $('#modalServicioLabel').text('Editar Servicio: ' + elemento.nombre);
        $('#hdnServiceId').val(elemento.service_id);
        $('#txtNombreServicio').val(elemento.nombre);
        $('#txtDescripcionServicio').val(elemento.descripcion);
        $('#txtPrecioServicio').val(parseFloat(elemento.precio));
        $('#txtImagenServicio').val(elemento.imagen);

        // --- INICIO DE CAMBIO PARA DURACION_ESTIMADA EN MODAL ---
        let duracionParaInput = ''; // Valor por defecto para el input
        if (elemento.duracion_estimada) {
            if (typeof elemento.duracion_estimada === 'object' && elemento.duracion_estimada !== null) {
                // Asumimos objeto con hours, minutes, seconds
                const h = elemento.duracion_estimada.hours || 0;
                const m = elemento.duracion_estimada.minutes || 0;
                // El input type="time" espera "HH:mm"
                duracionParaInput = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
            } else if (typeof elemento.duracion_estimada === 'string') {
                // Si ya es un string, intentamos adaptarlo si es necesario para type="time"
                if (elemento.duracion_estimada.match(/^\d{2}:\d{2}:\d{2}$/)) { // "HH:mm:ss"
                    duracionParaInput = elemento.duracion_estimada.substring(0, 5); // a "HH:mm"
                } else if (elemento.duracion_estimada.match(/^\d{2}:\d{2}$/)) { // ya "HH:mm"
                    duracionParaInput = elemento.duracion_estimada;
                } else {
                    console.warn("Formato de string de duración '" + elemento.duracion_estimada + "' no es HH:mm:ss o HH:mm. El input type='time' podría no mostrarlo.");
                    // Si usaras type="text" para el input, podrías asignar elemento.duracion_estimada directamente.
                }
            }
        }
        $('#txtDuracionEstimadaServicio').val(duracionParaInput);
        // --- FIN DE CAMBIO PARA DURACION_ESTIMADA EN MODAL ---

        if (elemento.imagen_url) {
            $("#imgPreviaServicio").attr('src', elemento.imagen_url);
            $("#vistaPreviaServicio").show();
        } else {
            $("#vistaPreviaServicio").hide();
        }
    } else { // Modo Creación
        $('#modalServicioLabel').text('Agregar Nuevo Servicio');
    }
    $('#modalServicio').modal('show');
}

async function guardarServicio() {
    var form = document.getElementById('formServicio');
    if (form.checkValidity() === false) {
        form.classList.add('was-validated');
        toastr.warning('Por favor, complete todos los campos requeridos correctamente.');
        return;
    }

    const service_id = parseInt($('#hdnServiceId').val()) || 0;
    let rutaImagenActual = $("#txtImagenServicio").val();
    let nombreArchivoFinalParaGuardar = rutaImagenActual; // Por defecto, la imagen existente

    if (_archivoSubidoServicio) { // Si se seleccionó un nuevo archivo
        try {
            const resultadoSubida = await subirImagenServicio(_archivoSubidoServicio); // Ahora usa $.ajax directo
            nombreArchivoFinalParaGuardar = resultadoSubida.filename; // Usar el nombre de archivo de la nueva imagen
        } catch (error) {
            toastr.error('Error al subir nueva imagen: ' + error);
            return; 
        }
    }

    const datosServicio = {
        service_id: service_id,
        nombre: $('#txtNombreServicio').val().trim(),
        descripcion: $('#txtDescripcionServicio').val().trim(),
        duracion_estimada: $('#txtDuracionEstimadaServicio').val().trim(),
        precio: parseFloat($('#txtPrecioServicio').val()),
        imagen: nombreArchivoFinalParaGuardar // Nombre de la imagen (nueva o la que ya estaba)
    };

    if (!datosServicio.nombre || !datosServicio.duracion_estimada || isNaN(datosServicio.precio) || datosServicio.precio <= 0) {
        toastr.error('Nombre, duración estimada y precio válido son requeridos.');
        form.classList.add('was-validated');
        return;
    }

    // Las demás llamadas AJAX (guardar, eliminar, obtener) pueden seguir usando solicitudAjax
    // si funcionan bien para JSON.
    solicitudAjax(
        `${ENDPOINT_SERVICIO_BASE_RELATIVO}/guardarServicio`,
        (response) => {
            if (response.Success) {
                $('#modalServicio').modal('hide');
                toastr.success(service_id === 0 ? 'Servicio agregado exitosamente.' : 'Servicio actualizado exitosamente.');
                cargarServicios();
            } else {
                toastr.error('Error al guardar servicio: ' + (response.Mensaje || "Error desconocido del servidor."));
            }
        },
        datosServicio, 'JSON', 'POST',
        (xhr, status, error) => {
             const errorMsg = xhr.responseJSON && xhr.responseJSON.Mensaje ? xhr.responseJSON.Mensaje : (xhr.responseText || error);
             toastr.error('Error de conexión al guardar servicio: ' + errorMsg);
        }
    );
}

function confirmarEliminarServicio(serviceId) {
    _serviceIdParaEliminar = serviceId;
    const servicio = _datosServicios.find(s => s.service_id === serviceId);
    $('#eliminarServicioModal .text-mensaje-modal').text(servicio ? `¿Está seguro que desea eliminar el servicio "${servicio.nombre}"?` : `¿Está seguro que desea eliminar este servicio?`);
    $('#eliminarServicioModal').modal('show');
}

function ejecutarEliminacionServicio() {
    if (!_serviceIdParaEliminar) return;
    solicitudAjax(
        `${ENDPOINT_SERVICIO_BASE_RELATIVO}/eliminarServicio`,
        (response) => {
            if (response.Success) {
                toastr.success('Servicio eliminado exitosamente.');
            } else {
                toastr.error('Error al eliminar servicio: ' + (response.Mensaje || "Error desconocido."));
            }
            $('#eliminarServicioModal').modal('hide');
            _serviceIdParaEliminar = null;
            cargarServicios();
        },
        { service_id: _serviceIdParaEliminar }, 'JSON', 'POST',
        (xhr, status, error) => {
             const errorMsg = xhr.responseJSON && xhr.responseJSON.Mensaje ? xhr.responseJSON.Mensaje : (xhr.responseText || error);
             toastr.error('Error de conexión al eliminar servicio: ' + errorMsg);
             $('#eliminarServicioModal').modal('hide');
             _serviceIdParaEliminar = null;
        }
    );
}

function renderizarTablaServicios() {
    const tbody = $('#tblServicio tbody');
    tbody.empty();

    if (!_datosServicios || _datosServicios.length === 0) {
        tbody.append('<tr><td colspan="7" class="text-center">No hay servicios para mostrar.</td></tr>');
        updatePaginationInfoServicios(0, 0, 0);
        renderPaginationServicios();
        return;
    }

    const startIndex = (currentPageServicios - 1) * recordsPerPageServicios;
    const serviciosPaginados = _datosServicios.slice(startIndex, startIndex + recordsPerPageServicios);

    serviciosPaginados.forEach((servicio, index) => {
        const numeroFila = startIndex + index + 1;
        const imagenSrc = servicio.imagen_url ? servicio.imagen_url : 'assets/images/no-image.png';

        let duracionDisplay = 'N/A';
        if (servicio.duracion_estimada) {
            if (typeof servicio.duracion_estimada === 'object') {
                const h = servicio.duracion_estimada.hours || 0;
                const m = servicio.duracion_estimada.minutes || 0;
                const s = servicio.duracion_estimada.seconds || 0;
                duracionDisplay = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
            } else {
                duracionDisplay = servicio.duracion_estimada;
            }
        }

        const estadoBoton = servicio.estado == 1 ? 'Desactivar' : 'Activar';
        const claseBoton = servicio.estado == 1 ? 'btn-secondary' : 'btn-success';

        const fila = `
            <tr>
                <td class="text-center">${numeroFila}</td>
                <td class="text-center">
                    <img src="${imagenSrc}" alt="${servicio.nombre || 'Servicio'}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 5px;">
                </td>
                <td>${servicio.nombre || 'N/A'}</td>
                <td style="white-space:normal; line-hieght:20px">${servicio.descripcion || 'N/A'}</td>
                <td>${duracionDisplay}</td>
                <td class="text-right">Bs ${parseFloat(servicio.precio).toFixed(2)}</td>
                <td class="text-center">
                    <div class="btn-group" role="group">
                        <button class="btn btn-warning btn-sm btn-editar-servicio" title="Editar" data-id="${servicio.service_id}"><span class="mdi mdi-pencil"></span></button>
                        <button class="btn btn-danger btn-sm btn-eliminar-servicio" title="Eliminar" data-id="${servicio.service_id}"><span class="mdi mdi-delete"></span></button>
                    </div>
                </td>
                <td class="text-center">
                    <input type="checkbox" class="toggle-estado" data-id="${servicio.service_id}" ${servicio.estado == 1 ? 'checked' : ''}>
                </td>
            </tr>
        `;

        tbody.append(fila);
    });

    updatePaginationInfoServicios(
        _datosServicios.length > 0 ? startIndex + 1 : 0,
        Math.min(startIndex + serviciosPaginados.length, totalRecordsServicios),
        totalRecordsServicios
    );
    renderPaginationServicios();

    $('.btn-editar-servicio').off('click').on('click', function() {
        const serviceId = parseInt($(this).data('id'));
        const servicioAEditar = _datosServicios.find(s => s.service_id === serviceId);
        if (servicioAEditar) mostrarModalServicio(servicioAEditar);
    });

    $('.btn-eliminar-servicio').off('click').on('click', function() {
        const serviceId = parseInt($(this).data('id'));
        confirmarEliminarServicio(serviceId);
    });

    $('.btn-toggle-estado').off('click').on('click', function() {
        const serviceId = parseInt($(this).data('id'));
        const nuevoEstado = $(this).data('estado') == 1 ? 0 : 1;

        solicitudAjax(
            `${ENDPOINT_SERVICIO_BASE_RELATIVO}/cambiarEstado`,
            (resp) => {
                if (resp.Success) {
                    toastr.success(resp.Mensaje);
                    cargarServicios();
                } else {
                    toastr.error(resp.Mensaje || 'Error al cambiar estado.');
                }
            },
            { service_id: serviceId, nuevo_estado: nuevoEstado },
            'JSON', 'POST',
            (xhr, status, error) => {
                toastr.error('Error de conexión al cambiar estado.');
            }
        );
    });

    $('.toggle-estado').off('change').on('change', function () {
        const serviceId = $(this).data('id');
        const nuevoEstado = $(this).is(':checked') ? 1 : 0;

        solicitudAjax(
            `${ENDPOINT_SERVICIO_BASE_RELATIVO}/alternarEstado`,
            (resp) => {
                if (resp.Success) {
                    toastr.success(resp.Mensaje || 'Estado actualizado.');
                    cargarServicios();
                } else {
                    toastr.error(resp.Mensaje || 'Error al cambiar estado.');
                }
            },
            { service_id: serviceId, nuevo_estado: nuevoEstado },
            'JSON', 'POST',
            () => {
                toastr.error('Error de conexión al cambiar estado.');
            }
        );
    });

}





function updatePaginationInfoServicios(start, end, total) {
    $('#inicio').text(total === 0 ? 0 : start);
    $('#fin').text(end);
    $('#total').text(total);
}

function renderPaginationServicios() {
    const totalPages = Math.ceil(totalRecordsServicios / recordsPerPageServicios);
    const paginacionUl = $('#paginacion');
    paginacionUl.empty();
    if (totalPages <= 1) return;

    let paginationHTML = `<li class="page-item ${currentPageServicios === 1 ? 'disabled' : ''}"><a class="page-link" href="#" data-page="${currentPageServicios - 1}">Anterior</a></li>`;
    const MAX_PAGES_SHOWN = 5;
    let startPage = Math.max(1, currentPageServicios - Math.floor(MAX_PAGES_SHOWN / 2));
    let endPage = Math.min(totalPages, startPage + MAX_PAGES_SHOWN - 1);
    if (endPage - startPage + 1 < MAX_PAGES_SHOWN && startPage > 1) startPage = Math.max(1, endPage - MAX_PAGES_SHOWN + 1);
    if (startPage > 1) {
        paginationHTML += `<li class="page-item"><a class="page-link" href="#" data-page="1">1</a></li>`;
        if (startPage > 2) paginationHTML += `<li class="page-item disabled"><span class="page-link">...</span></li>`;
    }
    for (let i = startPage; i <= endPage; i++) paginationHTML += `<li class="page-item ${i === currentPageServicios ? 'active' : ''}"><a class="page-link" href="#" data-page="${i}">${i}</a></li>`;
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) paginationHTML += `<li class="page-item disabled"><span class="page-link">...</span></li>`;
        paginationHTML += `<li class="page-item"><a class="page-link" href="#" data-page="${totalPages}">${totalPages}</a></li>`;
    }
    paginationHTML += `<li class="page-item ${currentPageServicios === totalPages ? 'disabled' : ''}"><a class="page-link" href="#" data-page="${currentPageServicios + 1}">Siguiente</a></li>`;
    paginacionUl.html(paginationHTML);
    $('#paginacion a.page-link').off('click').on('click', function(e) {
        e.preventDefault();
        const page = parseInt($(this).data('page'));
        if (page && page !== currentPageServicios && page >= 1 && page <= totalPages) goToPageServicios(page);
    });
}

function goToPageServicios(page) {
    currentPageServicios = page;
    renderizarTablaServicios();
}

function cargarServicios() {
    solicitudAjax(
        `${ENDPOINT_SERVICIO_BASE_RELATIVO}/obtenerServicios`,
        (response) => {
            if (response.Success) {
                _datosServicios = response.Data;
                totalRecordsServicios = _datosServicios.length;
                const totalPages = Math.ceil(totalRecordsServicios / recordsPerPageServicios);
                if (currentPageServicios > totalPages && totalPages > 0) currentPageServicios = totalPages;
                else if (totalRecordsServicios === 0) currentPageServicios = 1;
                renderizarTablaServicios();
            } else {
                toastr.error('Error al cargar servicios: ' + (response.Mensaje || "Error desconocido."));
                _datosServicios = []; totalRecordsServicios = 0; renderizarTablaServicios();
            }
        },
        {}, 'JSON', 'GET',
        (xhr, status, error) => {
             const errorMsg = xhr.responseJSON && xhr.responseJSON.Mensaje ? xhr.responseJSON.Mensaje : (xhr.responseText || error);
             toastr.error('Error de conexión al cargar servicios: ' + errorMsg);
             _datosServicios = []; totalRecordsServicios = 0; renderizarTablaServicios();
        }
    );
}

// --- INICIALIZACIÓN Y EVENTOS ---
$(document).ready(function() {
    cargarServicios();
    $('#btnAdicionarServicio').on('click', function() { mostrarModalServicio(null); });
    $('#btnGuardarServicio').on('click', function() { guardarServicio(); });
    $('#fileImagenServicio').on('change', function() { manejarSeleccionArchivoServicio(); });
    $('#btnConfirmarEliminarServicio').on('click', function() { ejecutarEliminacionServicio(); });
    $('#formServicio').on('submit', function(e) { e.preventDefault(); guardarServicio(); });
});

// Recordatorio: Tu función solicitudAjax en utiles.js debe manejar la URL_BASE_GLOBAL
// y también el caso de isFormData para la subida de archivos (processData: false, contentType: false).
// El ejemplo de solicitudAjax que te di anteriormente incluye esto.