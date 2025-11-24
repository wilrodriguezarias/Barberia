// public/js/ventas.js

// --- VARIABLES GLOBALES ---
const API_URL = 'http://localhost:2288';
let ventasOriginales = []; // Almacena todas las ventas, sin filtros
let ventasMostradas = []; // Almacena las ventas que se están mostrando (filtradas o no)

// --- EVENTOS ---
$(document).ready(function() {
    // Asigna eventos a los botones de filtro
    $('#btnFiltrar').on('click', filtrarVentas);
    $('#btnLimpiar').on('click', limpiarFiltros);
});


// --- FUNCIONES PRINCIPALES ---

/**
 * Carga los datos de ventas desde la API.
 */
function cargarVentas() {
    $.ajax({
        url: `${API_URL}/venta/todas`,
        type: 'GET',
        dataType: 'json',
        success: function(response) {
            if (response.Success) {
                ventasOriginales = response.Data;
                ventasMostradas = [...ventasOriginales]; // Copia los datos originales para mostrarlos
                actualizarTablaVentas();
                toastr.success(response.Mensaje);
            } else {
                toastr.error('Error al cargar las ventas: ' + response.Mensaje);
            }
        },
        error: function() {
            toastr.error('No se pudo conectar al servidor para obtener las ventas.');
        }
    });
}

/**
 * Renderiza los datos de las ventas en la tabla HTML y calcula el total.
 */
function actualizarTablaVentas() {
    const tbody = $('#tblVentas tbody');
    tbody.empty();

    if (ventasMostradas.length === 0) {
        tbody.html('<tr><td colspan="9" class="text-center">No hay ventas para mostrar.</td></tr>');
    } else {
        let contador = 1;
        ventasMostradas.forEach(venta => {
            const botonAnular = venta.estado === 1
                ? `<button class="btn btn-danger btn-sm mr-1" onclick="prepararAnulacion(${venta.venta_id})" title="Anular Venta">
                     <i class="mdi mdi-delete-forever"></i> Anular
                   </button>`
                : '';

            const botonRecibo = `<button class="btn btn-info btn-sm" onclick="generarRecibo(${venta.venta_id})" title="Ver Recibo">
                                   <i class="mdi mdi-receipt"></i> Recibo
                                 </button>`;

            const fila = `
                <tr>
                    <td>${contador}</td>
                    <td>${formatearFecha(venta.fecha_venta)}</td>
                    <td>${venta.cliente_nombre || ''} ${venta.cliente_apellido || ''}</td>
                    <td>${venta.tipo_venta}</td>
                    <td>${venta.descripcion_venta}</td>
                    <td style="text-align: right;">Bs. ${formatearTotal(venta.total)}</td>
                    <td>${formatearEstado(venta.estado)}</td>
                    <td>${botonAnular}${botonRecibo}</td>
                </tr>
            `;
            tbody.append(fila);
            contador++;
        });
    }
    
    // Calcula y muestra el total de ventas activas
    calcularYMostrarTotal();
}

// --- LÓGICA DE FILTROS ---

/**
 * Filtra las ventas por el rango de fechas seleccionado.
 */
function filtrarVentas() {
    const fechaInicioStr = $('#fechaInicio').val();
    const fechaFinStr = $('#fechaFin').val();

    if (!fechaInicioStr || !fechaFinStr) {
        toastr.warning('Por favor, selecciona una fecha de inicio y una de fin.');
        return;
    }

    // Se añade un día a la fecha fin para que la comparación incluya todo el día final.
    const fechaInicio = new Date(fechaInicioStr);
    const fechaFin = new Date(fechaFinStr);
    fechaFin.setDate(fechaFin.getDate() + 1); 

    ventasMostradas = ventasOriginales.filter(venta => {
        const fechaVenta = new Date(venta.fecha_venta);
        return fechaVenta >= fechaInicio && fechaVenta < fechaFin;
    });

    actualizarTablaVentas();
    toastr.info(`${ventasMostradas.length} ventas encontradas en el rango seleccionado.`);
}

/**
 * Limpia los filtros y muestra todas las ventas nuevamente.
 */
function limpiarFiltros() {
    $('#fechaInicio').val('');
    $('#fechaFin').val('');
    ventasMostradas = [...ventasOriginales];
    actualizarTablaVentas();
    toastr.info('Filtros limpiados.');
}

// --- LÓGICA DE RECIBOS ---

/**
 * Genera y muestra el recibo de una venta específica
 */
function generarRecibo(ventaId) {
    if (!ventaId) {
        toastr.error('ID de venta no válido.');
        return;
    }

    // Mostrar loading
    toastr.info('Generando recibo...');

    $.ajax({
        url: `${API_URL}/venta/ventaid/${ventaId}`,
        type: 'GET',
        dataType: 'json',
        success: function(response) {
            if (response.Success) {
                mostrarModalRecibo(response.Data);
            } else {
                toastr.error('Error al obtener datos de la venta: ' + response.Mensaje);
            }
        },
        error: function(xhr, status, error) {
            console.error('Error al obtener venta:', error);
            toastr.error('No se pudo conectar al servidor para obtener los datos de la venta.');
        }
    });
}

/**
 * Muestra el modal con el recibo generado
 */
function mostrarModalRecibo(venta) {
    const htmlRecibo = generarHTMLRecibo(venta);
    
    // Verificar si el modal ya existe, si no, crearlo
    if ($('#reciboModal').length === 0) {
        const modalHTML = `
            <div class="modal fade" id="reciboModal" tabindex="-1" role="dialog" aria-labelledby="reciboModalLabel" aria-hidden="true">
                <div class="modal-dialog modal-lg" role="document">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title" id="reciboModalLabel">
                                <i class="mdi mdi-receipt"></i> Recibo de Venta
                            </h5>
                            <button type="button" class="close" data-dismiss="modal" aria-label="Close">
                                <span aria-hidden="true">&times;</span>
                            </button>
                        </div>
                        <div class="modal-body" id="reciboContent">
                            <!-- Contenido del recibo se insertará aquí -->
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-dismiss="modal">
                                <i class="mdi mdi-close"></i> Cerrar
                            </button>
                            <button type="button" class="btn btn-primary" onclick="imprimirRecibo()">
                                <i class="mdi mdi-printer"></i> Imprimir
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        $('body').append(modalHTML);
    }
    
    // Insertar el contenido del recibo
    $('#reciboContent').html(htmlRecibo);
    
    // Mostrar el modal
    $('#reciboModal').modal('show');
}

/**
 * Genera el HTML del recibo
 */
function generarHTMLRecibo(venta) {
    const fecha = formatearFechaCompleta(venta.fecha_venta);
    const tipoEntregaTexto = obtenerTipoEntregaTexto(venta.tipo_entrega);
    const tipoPagoTexto = obtenerTipoPagoTexto(venta.tipo_pago);
    
    let detalleVenta = '';
    let informacionAdicional = '';
    
    // Generar detalle según el tipo de venta
    if (venta.tipo_venta === 'Producto') {
        const precioUnitario = parseFloat(venta.total) / parseInt(venta.cantidad);
        detalleVenta = `
            <tr class="fila-producto">
                <td class="texto-tabla">${venta.descripcion_venta}</td>
                <td class="text-center texto-tabla">${venta.cantidad}</td>
                <td class="text-right texto-tabla">Bs. ${precioUnitario.toFixed(2)}</td>
                <td class="text-right texto-tabla">Bs. ${formatearTotal(venta.total)}</td>
            </tr>
        `;
        
        informacionAdicional = `
            <div class="row mt-3">
                <div class="col-md-12">
                    <h6 class="seccion-titulo"><i class="mdi mdi-truck"></i> Información de Entrega</h6>
                    <p><strong>Tipo de Entrega:</strong> ${tipoEntregaTexto}</p>
                    ${venta.ciudad ? `<p><strong>Ciudad:</strong> ${venta.ciudad}</p>` : ''}
                    ${venta.direccion ? `<p><strong>Dirección:</strong> ${venta.direccion}</p>` : ''}
                </div>
            </div>
        `;
    } else {
        // Para servicios y paquetes
        detalleVenta = `
            <tr class="fila-producto">
                <td class="texto-tabla">${venta.descripcion_venta}</td>
                <td class="text-center texto-tabla">1</td>
                <td class="text-right texto-tabla">Bs. ${formatearTotal(venta.total)}</td>
                <td class="text-right texto-tabla">Bs. ${formatearTotal(venta.total)}</td>
            </tr>
        `;
        
        informacionAdicional = `
            <div class="row mt-3">
                <div class="col-md-12">
                    <h6 class="seccion-titulo"><i class="mdi mdi-information"></i> Información del Servicio</h6>
                    <p><strong>Tipo:</strong> ${venta.tipo_venta}</p>
                </div>
            </div>
        `;
    }
    
    return `
        <div class="recibo-container">
            <!-- Header del recibo -->
            <div class="text-center mb-4 pb-3 recibo-header">
                <h3 class="titulo-barberia">BRBER</h3>
                <p class="mb-1 info-contacto">Avda. Principal #123 - Santa Cruz, Bolivia</p>
                <p class="mb-1 info-contacto">Teléfono: +591 74619000 | Email: barberia2025@gmail.com</p>
                <h5 class="mt-3 numero-recibo">RECIBO DE VENTA #${venta.venta_id}</h5>
            </div>
            
            <!-- Información del cliente y venta -->
            <div class="row mb-4">
                <div class="col-md-6">
                    <h6 class="seccion-titulo"><i class="mdi mdi-account"></i> Información del Cliente</h6>
                    <p><strong>Nombre:</strong> ${venta.cliente_nombre} ${venta.cliente_apellido}</p>
                    <p><strong>Fecha de Venta:</strong> ${fecha}</p>
                </div>
                <div class="col-md-6 text-right">
                    <h6 class="seccion-titulo"><i class="mdi mdi-tag"></i> Detalles de la Venta</h6>
                    <p><strong>Tipo de Venta:</strong> ${venta.tipo_venta}</p>
                    <p><strong>Estado:</strong> <span class="badge estado-activo">Activo</span></p>
                </div>
            </div>
            
            <!-- Tabla de productos/servicios -->
            <div class="table-responsive mb-4">
                <table class="table table-bordered tabla-recibo">
                    <thead class="tabla-header">
                        <tr>
                            <th>Descripción</th>
                            <th class="text-center">Cantidad</th>
                            <th class="text-right">Precio Unit.</th>
                            <th class="text-right">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${detalleVenta}
                    </tbody>
                    <tfoot>
                        <tr class="tabla-footer">
                            <th colspan="3" class="text-right">TOTAL GENERAL:</th>
                            <th class="text-right">Bs. ${formatearTotal(venta.total)}</th>
                        </tr>
                    </tfoot>
                </table>
            </div>
            
            ${informacionAdicional}
            
            <!-- Footer del recibo -->
            <div class="text-center mt-4 pt-3 recibo-footer">
                <p class="mb-1 mensaje-gracias">¡Gracias por su preferencia!</p>
                <p class="nota-comprobante"><small>Este recibo es válido como comprobante de compra</small></p>
            </div>
        </div>
        
        <style>
            .recibo-container {
                font-family: 'Arial', sans-serif;
                padding: 20px;
                background: white;
                color: #000;
            }
            
            .titulo-barberia {
                font-weight: bold;
                margin-bottom: 10px;
                color: #cea272;
                font-size: 2.5rem;
                letter-spacing: 2px;
                margin-top: 0;
            }
            
            .recibo-header {
                border-bottom: 3px solid #cea272;
            }
            
            .info-contacto {
                color: #333;
                font-size: 0.9rem;
            }
            
            .numero-recibo {
                color: #000;
                font-weight: bold;
                background: #cea272;
                color: white;
                padding: 8px 15px;
                border-radius: 5px;
                display: inline-block;
            }
            
            .seccion-titulo {
                color: #cea272;
                border-bottom: 2px solid #cea272;
                padding-bottom: 5px;
                margin-bottom: 15px;
            }
            
            .seccion-titulo i {
                margin-right: 5px;
            }
            
            .estado-activo {
                background-color: #cea272;
                color: white;
                padding: 4px 8px;
                border-radius: 3px;
                font-size: 0.85rem;
            }
            
            .tabla-recibo {
                border: 2px solid #cea272;
                margin-bottom: 0;
            }
            
            .tabla-header {
                background-color: #cea272;
                color: white;
            }
            
            .tabla-header th {
                border-color: #cea272;
                font-weight: bold;
                padding: 12px 8px;
            }
            
            .tabla-recibo td {
                padding: 10px 8px;
                vertical-align: middle;
                border-color: #cea272;
                background-color: white;
            }
            
            .fila-producto {
                background-color: white !important;
            }
            
            .texto-tabla {
                color: #000 !important;
                background-color: white !important;
            }
            
            .tabla-footer {
                background-color: #000;
                color: white;
            }
            
            .tabla-footer th {
                border-color: #cea272;
                font-weight: bold;
                padding: 12px 8px;
            }
            
            .recibo-footer {
                border-top: 2px solid #cea272;
            }
            
            .mensaje-gracias {
                color: #cea272;
                font-weight: bold;
                font-size: 1.1rem;
            }
            
            .nota-comprobante {
                color: #666;
            }
            
            @media print {
                .modal-header, .modal-footer {
                    display: none !important;
                }
                .recibo-container {
                    padding: 0;
                }
                .titulo-barberia {
                    font-size: 2rem;
                }
            }
        </style>
    `;
}

/**
 * Función para imprimir el recibo
 */
function imprimirRecibo() {
    const contenidoRecibo = document.getElementById('reciboContent').innerHTML;
    const ventanaImpresion = window.open('', '_blank');
    
    ventanaImpresion.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Recibo de Venta</title>
            <link rel="stylesheet" href="https://stackpath.bootstrapcdn.com/bootstrap/4.5.2/css/bootstrap.min.css">
            <style>
                body { font-family: Arial, sans-serif; margin: 20px; }
                .recibo-container { max-width: 800px; margin: 0 auto; }
                @media print {
                    body { margin: 0; }
                    .recibo-container { margin: 0; padding: 20px; }
                }
            </style>
        </head>
        <body>
            ${contenidoRecibo}
        </body>
        </html>
    `);
    
    ventanaImpresion.document.close();
    ventanaImpresion.focus();
    
    setTimeout(() => {
        ventanaImpresion.print();
        ventanaImpresion.close();
    }, 250);
}

// --- FUNCIONES AUXILIARES PARA RECIBOS ---

function obtenerTipoPagoTexto(tipoPago) {
    switch (tipoPago) {
        case 1: return 'Efectivo';
        case 2: return 'Tarjeta de Crédito';
        case 3: return 'Tarjeta de Débito';
        case 4: return 'Transferencia Bancaria';
        default: return 'No especificado';
    }
}

function obtenerTipoEntregaTexto(tipoEntrega) {
    switch (tipoEntrega) {
        case 1: return 'Delivery';
        case 2: return 'Recoger en Sucursal';
        default: return 'No especificado';
    }
}

function formatearFechaCompleta(fechaISO) {
    if (!fechaISO) return 'N/A';
    const fecha = new Date(fechaISO);
    return fecha.toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// --- LÓGICA DE ANULACIÓN (sin cambios) ---

function prepararAnulacion(ventaId) {
    $('#anularVentaModal').data('venta-id', ventaId);
    $('#anularVentaModal').modal('show');
}

$(document).on('click', '#btnConfirmarAnular', function() {
    const ventaId = $('#anularVentaModal').data('venta-id');
    if (ventaId) {
        anularVenta(ventaId);
    }
});

function anularVenta(ventaId) {
    $.ajax({
        url: `${API_URL}/venta/anular/${ventaId}`,
        type: 'PUT',
        dataType: 'json',
        success: function(response) {
            $('#anularVentaModal').modal('hide');
            if (response.Success) {
                toastr.success(response.Mensaje);
                cargarVentas(); // Recarga todos los datos para mantener la consistencia
            } else {
                toastr.error('Error al anular: ' + response.Mensaje);
            }
        },
        error: function() {
            $('#anularVentaModal').modal('hide');
            toastr.error('No se pudo conectar con el servidor para anular la venta.');
        }
    });
}

// --- FUNCIONES AUXILIARES ---

/**
 * Calcula la suma total de las ventas activas mostradas y actualiza el pie de tabla.
 */
function calcularYMostrarTotal() {
    const total = ventasMostradas.reduce((sum, venta) => {
        // Solo suma si la venta está en estado "Activo" (1)
        if (venta.estado === 1) {
            return sum + parseFloat(venta.total);
        }
        return sum;
    }, 0);

    $('#totalVentas').text('Bs. ' + total.toFixed(2));
}

function formatearFecha(fechaISO) {
    if (!fechaISO) return 'N/A';
    const fecha = new Date(fechaISO);
    const dia = String(fecha.getUTCDate()).padStart(2, '0');
    const mes = String(fecha.getUTCMonth() + 1).padStart(2, '0');
    const anio = fecha.getUTCFullYear();
    return `${dia}/${mes}/${anio}`;
}

function formatearEstado(estado) {
    return estado === 1 ? '<span class="badge badge-success">Activo</span>' : '<span class="badge badge-danger">Anulado</span>';
}

function formatearTotal(total) {
    const numero = parseFloat(total);
    return isNaN(numero) ? '0.00' : numero.toFixed(2);
}