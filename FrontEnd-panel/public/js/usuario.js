var _datosUsuarios;
var _datosRoles;
var _datosUsuariosFiltrados; 

// Variables de paginación
let currentPage = 1;
let recordsPerPage = 5;
let totalRecords = 0;

// Función para filtrar usuarios (solo administradores y empleados)
function filtrarUsuarios() {
    _datosUsuariosFiltrados = _datosUsuarios.filter(function(usuario) {
        return usuario.rol_id === 1 || usuario.rol_id === 2; // Solo administradores y empleados
    });
    totalRecords = _datosUsuariosFiltrados.length;
}

function eliminarExitoso(resultado, e, elemento) {
    $("#eliminarUsuario").modal("hide");
    if (resultado.Success) {
        _datosUsuarios.remove(elemento);
        filtrarUsuarios(); // Aplicar filtro después de eliminar
        // Si la página actual queda vacía, ir a la anterior
        const totalPages = Math.ceil(totalRecords / recordsPerPage);
        if (currentPage > totalPages && currentPage > 1) {
            currentPage = totalPages;
        }
        mostrarDatosUsuarios();
        renderPagination();
        toastr.success("El Usuario '" + elemento.nombre + " " + elemento.apellido +
            " ' se ha eliminado satisfactoriamente");
    } else {
        toastr.error(resultado.Mensaje);
    }
}

function confirmarEliminar(e, elemento) {
    var url = "usuario/EliminarUsuario";
    var tipo = 'POST';
    var datos = { usuario_id: elemento.usuario_id };
    var tipoDatos = 'JSON';
    solicitudAjax(url, function (response) { eliminarExitoso(response, e, elemento); }
    , datos, tipoDatos, tipo);
}

function mostrarEliminarUsuario(e, elemento) {
    var modal = '#eliminarUsuario';
    $(modal).find(".modal-title").html('Eliminar Usuario');
    $(modal).find(".text-mensaje-modal").html('¿Está seguro que desea eliminar el Usuario '
        + "'" + elemento.nombre + " " + elemento.apellido + "'?");
    $(modal).find(".modal-body").css({ 'min-height': 100 + "px" });    
    $(modal).modal({ backdrop: 'static', keyboard: false });
    $(modal).modal("show");
    $("#btnConfirmarEliminar").unbind('click').click(function () {
        confirmarEliminar(e, elemento);
    });    
}

function guardarUsuarioExitoso(respuesta, elemento) {
    if (respuesta.Success) {
        $("#agregarUsuario").modal("hide");
        if (!elemento) {
            var usuario = {
                usuario_id: parseInt(respuesta.Data),
                nombre: $("#txtNombre").val(),
                apellido: $("#txtApellido").val(),
                email: $("#txtEmail").val(),
                contrasena: $("#txtContrasena").val(),
                rol_id: parseInt($("#cmbRol").val()),
                nombre_rol: $("#cmbRol option:selected").text(),
                // ✅ Si es administrador, siempre activo
                activo: parseInt($("#cmbRol").val()) === 1 ? true : $("#chkActivo").is(':checked')
            };
            _datosUsuarios.push(usuario);
            filtrarUsuarios(); // Aplicar filtro después de agregar
            // Ir a la última página si es necesario
            const totalPages = Math.ceil(totalRecords / recordsPerPage);
            currentPage = totalPages;
        } else {
            elemento.nombre = $("#txtNombre").val();
            elemento.apellido = $("#txtApellido").val();
            elemento.email = $("#txtEmail").val();
            elemento.contrasena = $("#txtContrasena").val();
            elemento.rol_id = parseInt($("#cmbRol").val());
            elemento.nombre_rol = $("#cmbRol option:selected").text();
            // ✅ Si es administrador, siempre activo
            elemento.activo = parseInt($("#cmbRol").val()) === 1 ? true : $("#chkActivo").is(':checked');
            filtrarUsuarios(); // Aplicar filtro después de editar
        }            
        mostrarDatosUsuarios();
        renderPagination();
        toastr.success("Se actualizaron registros exitosamente");
    } else {
        toastr.error(respuesta.Mensaje);
    }    
}

function guardarUsuario(usuario_id, elemento) {
    var url = "usuario/GuardarUsuario";
    var tipo = 'POST';
    
    // ✅ Obtener el rol seleccionado
    const rolSeleccionado = parseInt($("#cmbRol").val());
    
    // ✅ Si es administrador (rol_id = 1), siempre activo (1)
    // Si es empleado (rol_id = 2), usar el checkbox
    let activoInteger;
    if (rolSeleccionado === 1) {
        activoInteger = 1; // Administrador siempre activo
        console.log("=== ADMINISTRADOR: Forzando activo = 1 ===");
    } else {
        const activoBoolean = $("#chkActivo").is(':checked');
        activoInteger = activoBoolean ? 1 : 0;
        console.log("=== EMPLEADO: Usando checkbox ===", activoBoolean);
    }
    
    console.log("=== FRONTEND GUARDAR ===");
    console.log("Rol seleccionado:", rolSeleccionado);
    console.log("Enviando activo como:", activoInteger);
    
    var datos = {
        usuario_id: usuario_id,
        nombre: $("#txtNombre").val(),
        apellido: $("#txtApellido").val(),
        email: $("#txtEmail").val(),
        contrasena: $("#txtContrasena").val(),
        rol_id: rolSeleccionado,
        activo: activoInteger 
    };
    
    var tipoDatos = 'JSON';
    solicitudAjax(url, function (response) { guardarUsuarioExitoso(response, elemento); }
        , datos, tipoDatos, tipo);
}

function limpiarDatos() {
    $("#txtNombre").val("");
    $("#txtApellido").val("");
    $("#txtEmail").val("");
    $("#txtContrasena").val("");
    $("#cmbRol").val("");
    $("#chkActivo").prop('checked', true);
    
    // ✅ Limpiar elementos dinámicos
    $('#textoAdminActivo').remove();
    $('#textoRolFijo').remove();
    $("#cmbRol").show(); // Mostrar select por defecto
    
    // ✅ Mostrar el checkbox por defecto
    mostrarOcultarCheckboxActivo();
    
    $("#btnEditar").hide();
    $("#btnGuardar").show();
}

// ✅ NUEVA FUNCIÓN: Mostrar/ocultar checkbox según el rol
function mostrarOcultarCheckboxActivo() {
    const rolSeleccionado = parseInt($("#cmbRol").val());
    const checkboxContainer = $("#chkActivo").closest('.form-check');
    
    if (rolSeleccionado === 1) {
        // ✅ Si es administrador, ocultar checkbox y marcarlo como activo
        checkboxContainer.hide();
        $("#chkActivo").prop('checked', true);
        
        // ✅ Mostrar texto explicativo
        if (!$('#textoAdminActivo').length) {
            checkboxContainer.after('<small id="textoAdminActivo" class="text-info"><i class="mdi mdi-information"></i> Los administradores siempre están activos</small>');
        }
    } else {
        // ✅ Si es empleado, mostrar checkbox normal
        checkboxContainer.show();
        $('#textoAdminActivo').remove();
    }
}

// ✅ NUEVA FUNCIÓN: Manejar select de roles según el usuario
function manejarSelectRol(usuarioId = null) {
    const selectRol = $("#cmbRol");
    const rolContainer = selectRol.closest('.form-group');
    
    // ✅ Si es el usuario con ID = 1 (Super Admin)
    if (usuarioId === 1) {
        // Ocultar el select y mostrar texto fijo
        selectRol.hide();
        
        // Remover texto previo si existe
        $('#textoRolFijo').remove();
        
        // Agregar texto informativo
        selectRol.after('<div id="textoRolFijo" class="form-control-plaintext"><br><small class="text-warning"><i class="mdi mdi-lock"></i> Este rol no puede ser modificado</small></div>');
        
        // Forzar valor de administrador
        selectRol.val(1);
        
    } else {
        // Para otros usuarios, mostrar select normal
        selectRol.show();
        $('#textoRolFijo').remove();
    }
    
    // Actualizar checkbox de activo
    mostrarOcultarCheckboxActivo();
}

function cargarRoles() {
    var url = "usuario/obtenerRoles";
    var tipo = 'GET';
    var datos = {};
    var tipoDatos = 'JSON';
    solicitudAjax(url, function(resultado) {
        if (resultado.Success) {
            _datosRoles = resultado.Data;
            $("#cmbRol").empty();
            $("#cmbRol").append('<option value="">Seleccionar Rol</option>');
            // Filtrar roles para solo mostrar administrador (1) y empleado (2)
            var rolesFiltrados = _datosRoles.filter(function(rol) {
                return rol.rol_id === 1 || rol.rol_id === 2;
            });
            adicionarOpcionesCombo("#cmbRol", rolesFiltrados, null, { id: 'rol_id', value: 'nombre_rol' });
            
            // ✅ Agregar evento para cambio de rol
            $("#cmbRol").off('change').on('change', function() {
                mostrarOcultarCheckboxActivo();
            });
            
        } else {
            toastr.error("Error al cargar roles: " + resultado.Mensaje);
        }
    }, datos, tipoDatos, tipo);
}

function mostrarModalUsuario() {    
    limpiarDatos();
    cargarRoles();
    var modal = '#agregarUsuario';    
    $(modal).find(".modal-title").html("Adicionar Usuario");
    $(modal).find(".modal-dialog").css({ "width": 700 + "px" });
    $(modal).find(".modal-body").css({ 'min-height': 150 + "px" });
    $(modal).modal({ backdrop: 'static', keyboard: false });
    $(modal).modal("show");
}

function editarDatos(elemento) {
    $("#txtNombre").val(elemento.nombre);
    $("#txtApellido").val(elemento.apellido);
    $("#txtEmail").val(elemento.email);
    $("#txtContrasena").val(elemento.contrasena);
    $("#cmbRol").val(elemento.rol_id);
    
    // ✅ Configurar checkbox según el rol
    if (elemento.rol_id === 1) {
        // Administrador: siempre activo y ocultar checkbox
        $("#chkActivo").prop('checked', true);
    } else {
        // Empleado: usar valor real
        $("#chkActivo").prop('checked', elemento.activo);
    }
    
    // ✅ Manejar select de rol según el usuario (ID = 1 es inmodificable)
    manejarSelectRol(elemento.usuario_id);
    
    $("#btnEditar").show();
    $("#btnGuardar").hide();
}

function eventoActualizarUsuario(input, elemento) {
    $(input).unbind('click').click(function () {
        var modal = '#agregarUsuario';
        cargarRoles();
        setTimeout(function() {
            editarDatos(elemento);
            $(modal).find(".modal-title").html('Editar Usuario: ' + "'" + 
                elemento.nombre + " " + elemento.apellido + "'");
            $(modal).find(".modal-dialog").css({ 'width': 700 + "px" });
            $(modal).modal({ backdrop: 'static', keyboard: false });
            $(modal).modal("show");
            $("#btnEditar").unbind('click').click(function (event) {
                event.preventDefault();
                guardarUsuario(elemento.usuario_id, elemento);
            });
        }, 200);
    });
}

// Función para renderizar la tabla con paginación
function mostrarDatosUsuarios() {
    limpiarTabla('tblUsuario');
    
    const startIndex = (currentPage - 1) * recordsPerPage;
    const endIndex = startIndex + recordsPerPage;
    const currentData = _datosUsuariosFiltrados.slice(startIndex, endIndex);
    
    $.each(currentData, function (index, elemento) {
        var fila = $('<tr>').attr('id', elemento.usuario_id);
        fila.append(col(startIndex + index + 1).addClass("alinearCentro"));
        
        var input = crearSpan("lblEdit" + index, "spanHyperLink", elemento.nombre);
        eventoActualizarUsuario(input, elemento);
        fila.append(col(input));
        
        fila.append(col(elemento.apellido));
        fila.append(col(elemento.email));
        fila.append(col(elemento.nombre_rol || 'Sin rol'));
        
        // ✅ Mostrar estado activo con mejor presentación
        var estadoActivo;
        if (elemento.rol_id === 1) {
            // Administrador: siempre mostrar como activo con badge
            estadoActivo = $('<span class="badge badge-success">Siempre Activo</span>');
        } else {
            // Empleado: mostrar checkbox según su estado
            if (elemento.activo) {
                estadoActivo = $('<span class="badge badge-success">Activo</span>');
            } else {
                estadoActivo = $('<span class="badge badge-secondary">Inactivo</span>');
            }
        }
        fila.append(col(estadoActivo).addClass("alinearCentro"));
        
        // Crear contenedor para botones de acción
        var botonesAccion = $('<div>');
        
        // Siempre agregar botón de editar
        var btnEditar = $('<button type="button" class="btn btn-warning btn-sm me-1">')
            .append('<span class="mdi mdi-pencil"></span>')
            .click(function() { 
                var modal = '#agregarUsuario';
                cargarRoles();
                setTimeout(function() {
                    editarDatos(elemento);
                    $(modal).find(".modal-title").html('Editar Usuario: ' + "'" + 
                        elemento.nombre + " " + elemento.apellido + "'");
                    $(modal).modal("show");
                    $("#btnEditar").unbind('click').click(function (event) {
                        event.preventDefault();
                        guardarUsuario(elemento.usuario_id, elemento);
                    });
                }, 200);
            });
        
        botonesAccion.append(btnEditar);
        
        // Solo agregar botón eliminar si NO es administrador (rol_id !== 1)
        if (elemento.rol_id !== 1) {
            var btnEliminar = $('<button type="button" class="btn btn-danger btn-sm">')
                .append('<span class="mdi mdi-delete"></span>')
                .click(function(e) { mostrarEliminarUsuario(e, elemento) });
            botonesAccion.append(btnEliminar);
        }
            
        fila.append(col(botonesAccion).addClass("alinearCentro"));
        $('#tblUsuario tbody').append(fila);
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
    
    if (!paginacion) return; // Verificar que existe el elemento
    
    let paginationHTML = '';

    // Botón Anterior
    paginationHTML += `
        <li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="goToPage(${currentPage - 1})" tabindex="-1">Anterior</a>
        </li>
    `;

    // Números de página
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

    // Botón Siguiente
    paginationHTML += `
        <li class="page-item ${currentPage === totalPages || totalPages === 0 ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="goToPage(${currentPage + 1})">Siguiente</a>
        </li>
    `;

    paginacion.innerHTML = paginationHTML;
}

// Función para ir a una página específica
function goToPage(page) {
    const totalPages = Math.ceil(totalRecords / recordsPerPage);
    if (page < 1 || page > totalPages) return;
    
    currentPage = page;
    mostrarDatosUsuarios();
    renderPagination();
}

function getUsuariosExitoso(resultado) {
    if (resultado.Success) {
        toastr.success("Usuarios cargados exitosamente");
        _datosUsuarios = resultado.Data;
        filtrarUsuarios(); // Aplicar filtro después de cargar
        currentPage = 1; // Reset a la primera página
        mostrarDatosUsuarios();
        renderPagination();
    } else {
        toastr.error(resultado.Mensaje);
    }
}

function init() {
    var url = "usuario/obtenerUsuarios";
    var tipo = 'GET';
    var datos = {};
    var tipoDatos = 'JSON';
    solicitudAjax(url, getUsuariosExitoso, datos, tipoDatos, tipo);
}

$(document).ready(function () {    
    init();  
    $('#btnAdicionar').click(function () { mostrarModalUsuario(); });  
    $('#btnCancelar').click(function () { 
        // ✅ Limpiar texto informativo al cancelar
        $('#textoAdminActivo').remove();
        $('#agregarUsuario').modal("hide"); 
    });  
    $("#btnGuardar").click(function () { guardarUsuario(0); });
    $('#btnCancelarEliminar').click(function () { $("#eliminarUsuario").modal("hide"); });
    
    // Event listener para cambiar registros por página
    $('#registrosPorPagina').change(function() {
        recordsPerPage = parseInt(this.value);
        currentPage = 1; // Reset a la primera página
        mostrarDatosUsuarios();
        renderPagination();
    });
});