$(document).ready(function () {
    let paginaActual = 1;
    const registrosPorPagina = 5;
    let paqueteEditarId = null;
    let paquetesGlobales = [];
    let serviciosDisponibles = [];

    const PAQUETE_BASE_URL = 'http://localhost:2288/paquete';
    const SERVICIO_BASE_URL = 'http://localhost:2288/servicio';

    function cargarServiciosDisponibles() {
        $.get(`${SERVICIO_BASE_URL}/obtenerServicios`, function (respuesta) {
            if (respuesta.Success && respuesta.Data) {
                serviciosDisponibles = respuesta.Data;
                const cmbServicio = $('#cmbServicio');
                cmbServicio.empty().append('<option value="">Seleccionar Servicio</option>');
                serviciosDisponibles.forEach(serv => {
                    const idDelServicio = serv.service_id || serv.id;
                    const nombreDelServicio = serv.nombre || serv.nombre_servicio;
                    const precioDelServicio = serv.precio;

                    if (idDelServicio !== undefined) {
                        cmbServicio.append(`<option value="${idDelServicio}" data-precio-base="${precioDelServicio || 0}">${nombreDelServicio || 'Servicio sin nombre'}</option>`);
                    }
                });
            } else {
                toastr.error('Error al cargar servicios disponibles desde el servidor.');
            }
        }).fail(function() {
            toastr.error('Error de conexión al cargar servicios disponibles.');
        });
    }

    function cargarPaquetes() {
        $.get(`${PAQUETE_BASE_URL}/obtenerPaquetes`, function (respuesta) {
            if (respuesta.Success && respuesta.Data) {
                paquetesGlobales = respuesta.Data;
                mostrarPaquetesEnTabla();
            } else {
                toastr.error(respuesta.Mensaje || 'Error al cargar paquetes.');
            }
        }).fail(function() {
            toastr.error('Error de conexión al cargar paquetes.');
        });
    }

    function mostrarPaquetesEnTabla() {
        const inicio = (paginaActual - 1) * registrosPorPagina;
        const fin = inicio + registrosPorPagina;
        const paquetesPagina = paquetesGlobales.slice(inicio, fin);

        $('#tblCombo tbody').empty();

        paquetesPagina.forEach((paquete, index) => {
            const numeroFila = inicio + index + 1;
            const precioFormateado = (parseFloat(paquete.precio_paquete || 0)).toFixed(2);

            const nombres = (paquete.servicios_nombres || '').split(', ');
            const imagenes = (paquete.servicios_imagenes || '').split(',');

            // Mostrar solo hasta 2 miniaturas con tooltip (si quieres más, ajusta el límite)
            let imagenesHTML = '';
            for (let i = 0; i < Math.min(imagenes.length, 2); i++) {
                imagenesHTML += `
                    <img src="${imagenes[i]}" alt="${nombres[i] || 'Servicio'}" 
                        title="${nombres[i] || 'Servicio'}"
                        style="width: 30px; height: 30px; object-fit: cover; border-radius: 3px; margin-right: 3px;"
                        onerror="this.onerror=null;this.src='assets/images/no-image.png';">
                `;
            }

            const resumenServicios = paquete.servicios_nombres
                ? (paquete.servicios_nombres.length > 30
                    ? paquete.servicios_nombres.substring(0, 30) + '...'
                    : paquete.servicios_nombres)
                : 'Sin servicios';

            $('#tblCombo tbody').append(`
                <tr>
                    <td>${numeroFila}</td>
                    <td>${paquete.nombre_paquete || 'N/A'}</td>
                    <td>Bs${precioFormateado}</td>
                    <td>
                        <div class="d-flex align-items-center">
                            ${imagenesHTML}
                            <span title="${paquete.servicios_nombres || 'Sin servicios'}" style="margin-left: 5px;">
                                ${resumenServicios}
                            </span>
                        </div>
                        <button class="btn btn-info btn-sm ver-detalles mt-1" data-id="${paquete.paquete_id}">Ver</button>
                    </td>
                    <td>
                        <button class="btn btn-primary btn-sm editar-paquete" data-id="${paquete.paquete_id}">
                            <i class="mdi mdi-pencil"></i>
                        </button>
                        <button class="btn btn-danger btn-sm eliminar-paquete" data-id="${paquete.paquete_id}">
                            <i class="mdi mdi-delete"></i>
                        </button>
                    </td>
                </tr>
            `);
        });

        $('#inicio').text(paquetesPagina.length ? inicio + 1 : 0);
        $('#fin').text(inicio + paquetesPagina.length);
        $('#total').text(paquetesGlobales.length);
        generarPaginacion();
    }



    function generarPaginacion() {
        const totalPaginas = Math.ceil(paquetesGlobales.length / registrosPorPagina);
        $('#paginacion').empty();
        if (totalPaginas <= 1) return;

        for (let i = 1; i <= totalPaginas; i++) {
            $('#paginacion').append(
                `<li class="page-item ${i === paginaActual ? 'active' : ''}">
                    <a class="page-link" href="#">${i}</a>
                </li>`
            );
        }
    }

    $('#paginacion').on('click', 'a', function (e) {
        e.preventDefault();
        paginaActual = parseInt($(this).text());
        mostrarPaquetesEnTabla();
    });

    $('#btnAdicionar').click(function () {
        paqueteEditarId = null;
        limpiarFormularioPaquete();
        $('#agregarPaqueteLabel').text('Agregar Nuevo Paquete');
        $('#btnGuardar').show();
        $('#btnEditar').hide();
        $('#agregarPaquete').modal('show');
    });

    $('#cmbServicio').change(function() {
        const selectedOption = $(this).find('option:selected');
        const precioBase = selectedOption.data('precio-base');
        if (precioBase !== undefined && $(this).val() !== "") {
            $('#txtPrecioUnitario').val(parseFloat(precioBase).toFixed(2));
            // Cantidad siempre es 1 para servicios en paquete
            $('#txtCantidad').val(1).prop('readonly', true); // Fijar y hacer readonly
        } else {
            $('#txtPrecioUnitario').val('');
            $('#txtCantidad').val(1).prop('readonly', false); // Habilitar si se deselecciona
        }
    });
    
    // Ocultar el campo de cantidad si la lógica es siempre 1
    //$('#txtCantidad').closest('.form-group').hide(); // Descomentar si se quiere ocultar permanentemente

    function actualizarCalculosPaquete() {
        let precioTotalPaquete = 0;
        $('#tblServiciosPaquete tbody tr').each(function() {
            const valorTexto = $(this).find('.subtotal-servicio').text().replace('Bs', '').trim();
            precioTotalPaquete += parseFloat(valorTexto) || 0;
        });

        $('#precioTotalPaquete').text('Bs' + precioTotalPaquete.toFixed(2));
        $('#totalServicios').text('Bs' + precioTotalPaquete.toFixed(2)); // también actualiza el footer de la tabla

        const cantidadServicios = $('#tblServiciosPaquete tbody tr').length;
        $('#contadorServicios').text(`${cantidadServicios} servicio${cantidadServicios !== 1 ? 's' : ''}`);
        $('#contadorServicios').removeClass('badge-warning badge-success badge-danger');
        if (cantidadServicios === 0) {
            $('#contadorServicios').addClass('badge-danger');
        } else if (cantidadServicios < 2) {
            $('#contadorServicios').addClass('badge-warning');
        } else {
            $('#contadorServicios').addClass('badge-success');
        }
    }



    $('#btnAgregarServicio').click(function() {
        const servicioIdStr = $('#cmbServicio').val();
        const servicioNombre = $('#cmbServicio option:selected').text();
        const cantidad = 1; // Cantidad siempre es 1 para servicios en paquete
        let precioUnitario = parseFloat($('#txtPrecioUnitario').val());

        if (!servicioIdStr || servicioIdStr === "") {
            toastr.warning('Seleccione un servicio válido.');
            return;
        }
        const servicioId = parseInt(servicioIdStr, 10);
         if (isNaN(servicioId)) {
            toastr.warning('El ID del servicio seleccionado no es válido.');
            return;
        }

        let servicioYaExiste = false;
        $('#tblServiciosPaquete tbody tr').each(function() {
            if (parseInt($(this).data('servicio-id')) === servicioId) {
                servicioYaExiste = true;
                return false; 
            }
        });

        if (servicioYaExiste) {
            toastr.warning('Este servicio ya está agregado al paquete.');
            return;
        }

        if (isNaN(precioUnitario) || precioUnitario < 0) {
            toastr.warning('El precio unitario del servicio es inválido. Se establecerá en 0.');
            precioUnitario = 0;
        }
        
        const subtotal = cantidad * precioUnitario; // cantidad es 1

        const filaServicio = `
            <tr data-servicio-id="${servicioId}">
                <td>${servicioNombre}</td>
                <td class="cantidad-display">${cantidad}</td> {/* Mostramos 1, no editable */}
                <td class="precio-unitario-display">Bs${precioUnitario.toFixed(2)}</td> {/* Mostramos precio, no editable */}
                <td class="subtotal-servicio">${subtotal.toFixed(2)}</td>
                <td><button type="button" class="btn btn-danger btn-sm eliminar-servicio-tabla"><i class="mdi mdi-delete"></i></button></td>
            </tr>
        `;
        // Input ocultos para mantener los valores si es necesario para la recolección de datos
        // o ajustar recolectarServiciosDelFormulario para tomar de los textos.
        // Por simplicidad, asumimos que recolectarServiciosDelFormulario puede tomar estos valores.
        
        $('#tblServiciosPaquete tbody').append(filaServicio);
        actualizarCalculosPaquete();
        
        $('#cmbServicio').val('');
        $('#txtCantidad').val(1); // Resetear, aunque esté readonly o hidden
        $('#txtPrecioUnitario').val('');
    });

    $('#tblServiciosPaquete').on('click', '.eliminar-servicio-tabla', function() {
        $(this).closest('tr').remove();
        actualizarCalculosPaquete();
    });

    // No se necesita el listener para cambios en cantidad y precio unitario en la tabla si son fijos

    function recolectarServiciosDelFormulario() {
        const servicios = [];
        $('#tblServiciosPaquete tbody tr').each(function() {
            const fila = $(this);
            const servicioId = parseInt(fila.data('servicio-id'), 10);
            // El precio unitario lo tomamos del texto ya que no es input, o del servicio original
            const servicioOriginal = serviciosDisponibles.find(s => (s.service_id || s.id) == servicioId);
            const precioUnitarioOriginal = servicioOriginal ? (servicioOriginal.precio || 0) : 0;

            if (!isNaN(servicioId)) {
                servicios.push({
                    servicio_id: servicioId,
                    cantidad: 1, // Siempre 1
                    precio_unitario: parseFloat(precioUnitarioOriginal) // Usar el precio original del servicio
                });
            }
        });
        return servicios;
    }

    function obtenerDatosDelFormularioPaquete() {
        const servicios = recolectarServiciosDelFormulario();
        let precioTotalCalculado = 0;
        servicios.forEach(s => {
            precioTotalCalculado += (s.cantidad * s.precio_unitario);
        });

        return {
            nombre_paquete: $('#txtNombrePaquete').val().trim(),
            precio_total: precioTotalCalculado, // Precio total es la suma de los servicios
            // descripcion_paquete: $('#txtDescripcionPaquete').val().trim(), // Descomentar si se usa
            // activo: $('#chkActivoPaquete').is(':checked'), // Descomentar si se usa
            servicios: servicios
        };
    }

    $('#btnGuardar, #btnEditar').click(function() {
        const datosPaquete = obtenerDatosDelFormularioPaquete();
        let url, method;

        if (!datosPaquete.nombre_paquete) {
            toastr.warning('El nombre del paquete es obligatorio.');
            return;
        }
        // precio_total ahora se calcula, no se valida como input directo
        if (datosPaquete.servicios.length === 0) { // Cambiado de < 2 a === 0 si un paquete puede tener 1 servicio
            toastr.warning('Debe agregar al menos un servicio al paquete.');
            return;
        }
        for(let serv of datosPaquete.servicios){
            if(!serv.servicio_id || isNaN(serv.servicio_id)){
                 toastr.error('Hay un servicio en la lista con ID inválido. Por favor, revise.');
                 return;
            }
        }

        if (paqueteEditarId) {
            url = `${PAQUETE_BASE_URL}/guardarPaquete/${paqueteEditarId}`;
            method = 'PUT';
            datosPaquete.paquete_id = paqueteEditarId;
        } else {
            url = `${PAQUETE_BASE_URL}/guardarPaquete`;
            method = 'POST';
        }

        $.ajax({
            url: url,
            type: method,
            contentType: 'application/json',
            data: JSON.stringify(datosPaquete),
            success: function (respuesta) {
                if (respuesta.Success) {
                    toastr.success(respuesta.Mensaje || 'Operación exitosa.');
                    cargarPaquetes();
                    $('#agregarPaquete').modal('hide');
                } else {
                    toastr.error(respuesta.Mensaje || 'Error al guardar el paquete.');
                }
            },
            error: function (xhr) {
                const errorMsg = xhr.responseJSON && xhr.responseJSON.Mensaje ? xhr.responseJSON.Mensaje : 'Error de conexión o del servidor.';
                toastr.error(errorMsg);
            }
        });
    });

    $('#tblCombo tbody').on('click', '.editar-paquete', function () {
        paqueteEditarId = $(this).data('id');
        if (!paqueteEditarId) return;
        $('#agregarPaqueteLabel').text('Editar Paquete');

        $.get(`${PAQUETE_BASE_URL}/obtenerPaqueteCompleto/${paqueteEditarId}`, function(respuesta) {
            if (respuesta.Success && respuesta.Data && respuesta.Data.paquete) {
                const paquete = respuesta.Data.paquete;
                const serviciosDelPaquete = respuesta.Data.servicios || [];

                $('#txtNombrePaquete').val(paquete.nombre_paquete);
                // $('#txtDescripcionPaquete').val(paquete.descripcion_paquete || ''); // Si se usa descripción
                // $('#chkActivoPaquete').prop('checked', paquete.activo === true); // Si se usa activo

                $('#tblServiciosPaquete tbody').empty();
                serviciosDelPaquete.forEach(s => {
                    const servicioBase = serviciosDisponibles.find(sd => sd.service_id == s.servicio_id || sd.id == s.servicio_id);
                    const nombreServicio = servicioBase ? (servicioBase.nombre || servicioBase.nombre_servicio) : `ID: ${s.servicio_id}`;
                    const cantidadServicio = 1; // Siempre 1
                    const precioUnitarioServicio = parseFloat(s.precio_unitario || 0);
                    const subtotal = cantidadServicio * precioUnitarioServicio;

                     $('#tblServiciosPaquete tbody').append(`
                        <tr data-servicio-id="${s.servicio_id}">
                            <td>${nombreServicio}</td>
                            <td class="cantidad-display">${cantidadServicio}</td>
                            <td class="precio-unitario-display">Bs${precioUnitarioServicio.toFixed(2)}</td>
                            <td class="subtotal-servicio">${subtotal.toFixed(2)}</td>
                            <td><button type="button" class="btn btn-danger btn-sm eliminar-servicio-tabla"><i class="mdi mdi-delete"></i></button></td>
                        </tr>
                    `);
                });
                actualizarCalculosPaquete();

                $('#btnGuardar').hide();
                $('#btnEditar').show();
                $('#agregarPaquete').modal('show');
            } else {
                toastr.error('No se pudieron cargar los datos del paquete para editar.');
            }
        }).fail(function() {
            toastr.error('Error al obtener detalles del paquete para editar.');
        });
    });

    $('#tblCombo tbody').on('click', '.eliminar-paquete', function () {
        const id = $(this).data('id');
        if (!id) return;
        $('#eliminarPaquete').modal('show');

        $('#btnConfirmarEliminar').off('click').on('click', function () {
        const url = `${PAQUETE_BASE_URL}/eliminarPaquete/${id}`;
        
        console.log('=== DEBUG PETICIÓN DELETE ===');
        console.log('URL completa:', url);
        console.log('ID a eliminar:', id);
        console.log('PAQUETE_BASE_URL:', PAQUETE_BASE_URL);
        console.log('==============================');
        
        $.ajax({
            url: url,
            type: 'DELETE',
            success: function (respuesta) {
                console.log('✅ Respuesta del servidor:', respuesta);
                if (respuesta.Success) {
                    toastr.success('Paquete eliminado exitosamente.');
                    cargarPaquetes();
                    $('#eliminarPaquete').modal('hide');
                } else {
                    toastr.error(respuesta.Mensaje || 'Error al eliminar el paquete.');
                }
            },
            error: function (xhr, status, error) {
                console.error('❌ Error en la petición AJAX:');
                console.error('Status:', status);
                console.error('Error:', error);
                console.error('Response Text:', xhr.responseText);
                console.error('Response JSON:', xhr.responseJSON);
                
                const errorMsg = xhr.responseJSON && xhr.responseJSON.Mensaje ? 
                    xhr.responseJSON.Mensaje : 'Error de conexión al eliminar el paquete.';
                toastr.error(errorMsg);
            }
        });
        });
    });

    $('#tblCombo tbody').on('click', '.ver-detalles', function () {
        const id = $(this).data('id');
        if (!id) return;
        $.get(`${PAQUETE_BASE_URL}/obtenerPaqueteCompleto/${id}`, function (respuesta) {
            if (respuesta.Success && respuesta.Data && respuesta.Data.paquete) {
                const paquete = respuesta.Data.paquete;
                const servicios = respuesta.Data.servicios || [];
                const precioTotalFormateado = (parseFloat(paquete.precio_paquete || 0)).toFixed(2);
                // const esActivoPaquete = paquete.activo === true; // Si se usa activo

                let htmlDetalles = `
                    <h5>${paquete.nombre_paquete || 'N/A'}</h5>
                    <p><strong>Precio Total Calculado:</strong> Bs${precioTotalFormateado}</p>
                    <hr>
                    <h6>Servicios Incluidos:</h6>`;
                if (servicios.length > 0) {
                    htmlDetalles += '<ul class="list-group list-group-flush">';
                    servicios.forEach(s => {
                        const precioUnitFormateado = (parseFloat(s.precio_unitario || 0)).toFixed(2);
                        // const subtotalFormateado = (parseFloat(s.subtotal || 0)).toFixed(2); // Subtotal es igual a precio_unitario
                        htmlDetalles += `<li class="list-group-item">${s.nombre_servicio || 'Servicio'}</li>`;
                    });
                    htmlDetalles += '</ul>';
                } else {
                    htmlDetalles += '<p>Este paquete no tiene servicios detallados.</p>';
                }

                $('#detallesPaqueteContenido').html(htmlDetalles);
                $('#verDetallesPaquete').modal('show');
            } else {
                 toastr.error(respuesta.Mensaje || 'No se pudo cargar los detalles del paquete.');
            }
        }).fail(function() {
            toastr.error('Error al obtener detalles del paquete.');
        });
    });

    // Funcionalidad de Activo (si la columna existe en BD y el modelo la maneja)
    // $('#tblCombo tbody').on('change', '.estado-paquete-switch', function() { ... }); // Mantener si se usa 'activo'

    function limpiarFormularioPaquete() {
        $('#txtNombrePaquete').val('');
        // Ya no hay un campo de precio total del paquete editable directamente en el form
        // $('#txtDescripcionPaquete').val(''); // Si se usa descripción
        // $('#chkActivoPaquete').prop('checked', true); // Si se usa activo
        
        $('#cmbServicio').val('');
        $('#txtCantidad').val(1).prop('readonly', false); // Permitir edición si se deselecciona servicio
        $('#txtPrecioUnitario').val('');
        $('#tblServiciosPaquete tbody').empty();
        actualizarCalculosPaquete(); 
        paqueteEditarId = null;
    }

    $('#btnCancelar, #agregarPaquete .close, #eliminarPaquete .close, #verDetallesPaquete .close').click(function() {
        if ($(this).closest('.modal').attr('id') === 'agregarPaquete') {
            limpiarFormularioPaquete();
        }
    });

    // Ocultar campos de cantidad y precio unitario si la cantidad es siempre 1
    // y el precio se toma del servicio seleccionado.
    $('#txtCantidad').closest('.form-group').hide(); 
    // $('#txtPrecioUnitario').closest('.form-group').hide(); // Opcional, si el precio no es editable

    cargarServiciosDisponibles();
    cargarPaquetes();
});