var _datosProductos = [];
var _archivoSubido = null; // Variable para almacenar el archivo actual

// Variables de paginación
let currentPage = 1;
let recordsPerPage = 5;
let totalRecords = 0;

// ✅ NUEVA FUNCIÓN: Subir imagen al servidor
function subirImagen(archivo) {
    return new Promise((resolve, reject) => {
        const formData = new FormData();
        formData.append('imagen', archivo);
        
        // Mostrar progreso
        $("#progresoSubida").show();
        $(".progress-bar").css('width', '0%');
        
        $.ajax({
            url: 'http://localhost:2288/upload-imagen',
            type: 'POST',
            data: formData,
            processData: false,
            contentType: false,
            xhr: function() {
                var xhr = new window.XMLHttpRequest();
                // Progreso de subida
                xhr.upload.addEventListener("progress", function(evt) {
                    if (evt.lengthComputable) {
                        var percentComplete = (evt.loaded / evt.total) * 100;
                        $(".progress-bar").css('width', percentComplete + '%');
                    }
                }, false);
                return xhr;
            },
            success: function(response) {
                $("#progresoSubida").hide();
                if (response.Success) {
                    resolve(response.Data);
                } else {
                    reject(response.Mensaje);
                }
            },
            error: function(xhr, status, error) {
                $("#progresoSubida").hide();
                reject('Error al subir la imagen: ' + error);
            }
        });
    });
}

// ✅ NUEVA FUNCIÓN: Manejar selección de archivo
function manejarSeleccionArchivo() {
    const archivo = document.getElementById('fileImagen').files[0];
    if (archivo) {
        // Validar tipo de archivo
        if (!archivo.type.startsWith('image/')) {
            toastr.error('Por favor seleccione un archivo de imagen válido');
            return;
        }
        
        // Validar tamaño (5MB)
        if (archivo.size > 5 * 1024 * 1024) {
            toastr.error('El archivo es demasiado grande. Máximo 5MB');
            return;
        }
        
        // Mostrar vista previa local
        const reader = new FileReader();
        reader.onload = function(e) {
            $("#imgPrevia").attr('src', e.target.result);
            $("#vistaPrevia").show();
        };
        reader.readAsDataURL(archivo);
        
        _archivoSubido = archivo;
    } else {
        $("#vistaPrevia").hide();
        _archivoSubido = null;
    }
}

function eliminarExitoso(resultado, e, elemento) {
    $("#eliminarProducto").modal("hide");
    if (resultado.Success) {
        _datosProductos.remove(elemento);
        totalRecords = _datosProductos.length;
        const totalPages = Math.ceil(totalRecords / recordsPerPage);
        if (currentPage > totalPages && currentPage > 1) {
            currentPage = totalPages;
        }
        mostrarDatosProductos();
        renderPagination();
        toastr.success("El Producto '" + elemento.nombre + "' se ha eliminado satisfactoriamente");
    } else {
        toastr.error(resultado.Mensaje);
    }
}

function confirmarEliminar(e, elemento) {
    var url = "producto/EliminarProducto";
    var tipo = 'POST';
    var datos = { producto_id: elemento.producto_id };
    var tipoDatos = 'JSON';
    solicitudAjax(url, function (response) { eliminarExitoso(response, e, elemento); }, datos, tipoDatos, tipo);
}

function mostrarEliminarProducto(e, elemento) {
    var modal = '#eliminarProducto';
    $(modal).find(".modal-title").html('Eliminar Producto');
    $(modal).find(".text-mensaje-modal").html('¿Está seguro que desea eliminar el Producto ' + "'" + elemento.nombre + "'?");
    $(modal).find(".modal-body").css({ 'min-height': 100 + "px" });    
    $(modal).modal({ backdrop: 'static', keyboard: false });
    $(modal).modal("show");
    $("#btnConfirmarEliminar").unbind('click').click(function () {
        confirmarEliminar(e, elemento);
    });    
}

function validarTablaProductos() {
    let tabla = document.getElementById('tabla_productos');
    if (!tabla) return true; // No hay tabla

    let filas = tabla.querySelectorAll('tbody tr');
    let errores = [];

    filas.forEach((fila, index) => {
        let celdas = fila.querySelectorAll('td');
        celdas.forEach((celda, colIndex) => {
            let input = celda.querySelector('input');
            if (input) {
                let valor = input.value.trim();

                // Validar campo vacío
                if (valor === '') {
                    errores.push(`Fila ${index + 1}: el campo de la columna ${colIndex + 1} está vacío.`);
                }

                // Validar que stock y cantidad no sean menores a 0
                let cabecera = tabla.querySelectorAll('thead th')[colIndex]?.innerText.toLowerCase();
                if ((cabecera.includes('stock') || cabecera.includes('cantidad')) && !isNaN(valor)) {
                    let numero = parseFloat(valor);
                    if (numero < 0) {
                        errores.push(`Fila ${index + 1}: el campo "${cabecera}" no puede ser menor a 0.`);
                    }
                }
            }
        });
    });

    if (errores.length > 0) {
        errores.forEach(msg => toastr.error(msg, 'Error de Validación'));
        return false;
    }

    return true; // Todo válido
}



async function guardarProducto(producto_id, elemento) {
    // Validar campos obligatorios
    const nombre = $("#txtNombre").val().trim();
    const precio = parseFloat($("#txtPrecio").val());
    const stock = parseInt($("#txtStock").val());

    if (nombre === "") {
        toastr.error("El nombre del producto es obligatorio");
        return;
    }

    if (isNaN(precio) || precio < 0) {
        toastr.error("El precio debe ser un número válido mayor o igual a 0");
        return;
    }

    if (isNaN(stock) || stock < 0) {
        toastr.error("El stock debe ser un número válido mayor o igual a 0");
        return;
    }

    try {
        let rutaImagen = $("#txtImagen").val(); 
        
        if (_archivoSubido) {
            const resultadoSubida = await subirImagen(_archivoSubido);
            rutaImagen = resultadoSubida.path;
            $("#txtImagen").val(rutaImagen);
        }
        
        var url = "producto/GuardarProducto";
        var tipo = 'POST';
        
        var datos = {
            producto_id: producto_id,
            nombre: nombre,
            precio: precio,
            stock: stock,
            imagen: rutaImagen
        };
        
        var tipoDatos = 'JSON';
        solicitudAjax(url, function (response) { guardarProductoExitoso(response, elemento); }, datos, tipoDatos, tipo);
        
    } catch (error) {
        toastr.error(error);
    }
}



function guardarProductoExitoso(respuesta, elemento) {
    if (respuesta.Success) {
        $("#agregarProducto").modal("hide");
        if (!elemento) {
            var producto = {
                producto_id: parseInt(respuesta.Data),
                nombre: $("#txtNombre").val(),
                precio: parseFloat($("#txtPrecio").val()),
                stock: parseInt($("#txtStock").val()),
                imagen: $("#txtImagen").val(),
                imagen_url: $("#txtImagen").val() ? `http://localhost:2288/${$("#txtImagen").val()}` : null
            };
            _datosProductos.push(producto);
            totalRecords = _datosProductos.length;
            const totalPages = Math.ceil(totalRecords / recordsPerPage);
            currentPage = totalPages;
        } else {
            elemento.nombre = $("#txtNombre").val();
            elemento.precio = parseFloat($("#txtPrecio").val());
            elemento.stock = parseInt($("#txtStock").val());
            elemento.imagen = $("#txtImagen").val();
            elemento.imagen_url = $("#txtImagen").val() ? `http://localhost:2288/${$("#txtImagen").val()}` : null;
            totalRecords = _datosProductos.length;
        }            
        mostrarDatosProductos();
        renderPagination();
        toastr.success("Se actualizaron registros exitosamente");
    } else {
        toastr.error(respuesta.Mensaje);
    }    
}

function limpiarDatos() {
    $("#txtNombre").val("");
    $("#txtPrecio").val("");
    $("#txtStock").val("");
    $("#txtImagen").val("");
    $("#fileImagen").val("");
    $("#vistaPrevia").hide();
    $("#progresoSubida").hide();
    $("#btnEditar").hide();
    $("#btnGuardar").show();
    _archivoSubido = null;
}

function mostrarModalProducto() {    
    limpiarDatos();
    var modal = '#agregarProducto';    
    $(modal).find(".modal-title").html("Adicionar Producto");
    $(modal).find(".modal-dialog").css({ "width": 700 + "px" });
    $(modal).find(".modal-body").css({ 'min-height': 150 + "px" });
    $(modal).modal({ backdrop: 'static', keyboard: false });
    $(modal).modal("show");
}

function editarDatos(elemento) {
    $("#txtNombre").val(elemento.nombre);
    $("#txtPrecio").val(elemento.precio);
    $("#txtStock").val(elemento.stock);
    $("#txtImagen").val(elemento.imagen);
    
    // Mostrar vista previa si hay imagen
    if (elemento.imagen_url) {
        $("#imgPrevia").attr('src', elemento.imagen_url);
        $("#vistaPrevia").show();
    }
    
    $("#btnEditar").show();
    $("#btnGuardar").hide();
}

function eventoActualizarProducto(input, elemento) {
    $(input).unbind('click').click(function () {
        var modal = '#agregarProducto';
        editarDatos(elemento);
        $(modal).find(".modal-title").html('Editar Producto: ' + "'" + elemento.nombre + "'");
        $(modal).find(".modal-dialog").css({ 'width': 700 + "px" });
        $(modal).modal({ backdrop: 'static', keyboard: false });
        $(modal).modal("show");
        $("#btnEditar").unbind('click').click(function (event) {
            event.preventDefault();
            guardarProducto(elemento.producto_id, elemento);
        });
    });
}

// Función para renderizar la tabla con paginación
function mostrarDatosProductos() {
    limpiarTabla('tblProducto');
    
    const startIndex = (currentPage - 1) * recordsPerPage;
    const endIndex = startIndex + recordsPerPage;
    const currentData = _datosProductos.slice(startIndex, endIndex);
    
    $.each(currentData, function (index, elemento) {
        var fila = $('<tr>').attr('id', elemento.producto_id);
        fila.append(col(startIndex + index + 1).addClass("alinearCentro"));
        
        // Columna de imagen
        var imagenCol = $('<td>').addClass("alinearCentro");
        if (elemento.imagen_url) {
            var imgElement = $('<img>')
                .attr('src', elemento.imagen_url)
                .attr('alt', elemento.nombre)
                .css({
                    'width': '50px',
                    'height': '50px',
                    'object-fit': 'cover',
                    'border-radius': '5px',
                    'border': '1px solid #ddd'
                })
                .on('error', function() {
                    $(this).attr('src', 'assets/images/no-image.png');
                });
            imagenCol.append(imgElement);
        } else {
            imagenCol.append('<span class="text-muted">Sin imagen</span>');
        }
        fila.append(imagenCol);
        
        var input = crearSpan("lblEdit" + index, "spanHyperLink", elemento.nombre);
        eventoActualizarProducto(input, elemento);
        fila.append(col(input));
        
        fila.append(col('Bs ' + parseFloat(elemento.precio).toFixed(2)));
        
        // Mostrar stock con color según cantidad
        var stockCol = $('<td>').addClass("alinearCentro");
        var stockSpan = $('<span>').text(elemento.stock);
        if (elemento.stock <= 5) {
            stockSpan.addClass('badge badge-danger');
        } else if (elemento.stock <= 10) {
            stockSpan.addClass('badge badge-warning');
        } else {
            stockSpan.addClass('badge badge-success');
        }
        stockCol.append(stockSpan);
        fila.append(stockCol);
        
        // Crear contenedor para botones de acción
        var botonesAccion = $('<div>');
        
        var btnEditar = $('<button type="button" class="btn btn-warning btn-sm me-1">')
            .append('<span class="mdi mdi-pencil"></span>')
            .click(function() { 
                var modal = '#agregarProducto';
                editarDatos(elemento);
                $(modal).find(".modal-title").html('Editar Producto: ' + "'" + elemento.nombre + "'");
                $(modal).modal("show");
                $("#btnEditar").unbind('click').click(function (event) {
                    event.preventDefault();
                    guardarProducto(elemento.producto_id, elemento);
                });
            });
        
        botonesAccion.append(btnEditar);
        
        var btnEliminar = $('<button type="button" class="btn btn-danger btn-sm">')
            .append('<span class="mdi mdi-delete"></span>')
            .click(function(e) { mostrarEliminarProducto(e, elemento) });
        botonesAccion.append(btnEliminar);
            
        fila.append(col(botonesAccion).addClass("alinearCentro"));
        $('#tblProducto tbody').append(fila);
    });
    
    updatePaginationInfo();
}

// Función para actualizar la información de paginación
function updatePaginationInfo() {
    const startRecord = totalRecords > 0 ? (currentPage - 1) * recordsPerPage + 1 : 0;
    const endRecord = Math.min(currentPage * recordsPerPage, totalRecords);
    
    document.getElementById('inicio').textContent = startRecord;
    document.getElementById('fin').textContent = endRecord;
    document.getElementById('total').textContent = totalRecords;
}

// Función para renderizar los controles de paginación
function renderPagination() {
    const totalPages = Math.ceil(totalRecords / recordsPerPage);
    const paginacion = document.getElementById('paginacion');
    
    if (!paginacion) return;
    
    let paginationHTML = '';

    paginationHTML += `
        <li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="goToPage(${currentPage - 1})" tabindex="-1">Anterior</a>
        </li>
    `;

    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
            paginationHTML += `
                <li class="page-item ${currentPage === i ? 'active' : ''}">
                    <a class="page-link" href="#" onclick="goToPage(${i})">${i}</a>
                </li>
            `;
        } else if (i === currentPage - 2 || i === currentPage + 2) {
            paginationHTML += `<li class="page-item disabled"><span class="page-link">...</span></li>`;
        }
    }

    paginationHTML += `
        <li class="page-item ${currentPage === totalPages || totalPages === 0 ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="goToPage(${currentPage + 1})">Siguiente</a>
        </li>
    `;

    paginacion.innerHTML = paginationHTML;
}

function goToPage(page) {
    const totalPages = Math.ceil(totalRecords / recordsPerPage);
    if (page < 1 || page > totalPages) return;
    
    currentPage = page;
    mostrarDatosProductos();
    renderPagination();
}

function getProductosExitoso(resultado) {
    if (resultado.Success) {
        toastr.success("Productos cargados exitosamente");
        _datosProductos = resultado.Data;
        totalRecords = _datosProductos.length;
        currentPage = 1;
        mostrarDatosProductos();
        renderPagination();
    } else {
        toastr.error(resultado.Mensaje);
    }
}

function init() {
    var url = "producto/obtenerProductos";
    var tipo = 'GET';
    var datos = {};
    var tipoDatos = 'JSON';
    solicitudAjax(url, getProductosExitoso, datos, tipoDatos, tipo);
}

$(document).ready(function () {    
    init();  
    $('#btnAdicionar').click(function () { mostrarModalProducto(); });  
    $('#btnCancelar').click(function () { $('#agregarProducto').modal("hide"); });  
    $("#btnGuardar").click(function () { guardarProducto(0); });
    $('#btnCancelarEliminar').click(function () { $("#eliminarProducto").modal("hide"); });
    
    // ✅ NUEVO: Event listener para selección de archivo
    $('#fileImagen').on('change', function() {
        manejarSeleccionArchivo();
    });
});