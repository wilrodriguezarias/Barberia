function verificarAutenticacion() {
    const nombreCompleto = localStorage.getItem('nombreCompleto');
    const rol_id = parseInt(localStorage.getItem('rol_id'));
    
    if (!nombreCompleto || !rol_id) {
        // No hay sesión activa, redirigir al login
        toastr.warning("Debe iniciar sesión para acceder");
        setTimeout(function() {
            window.location.href = "login.html";
        }, 1500);
        return false;
    }
    
    return {
        nombreCompleto: nombreCompleto,
        usuario_id: parseInt(localStorage.getItem('usuario_id')),
        email: localStorage.getItem('email'),
        rol_id: rol_id,
        nombre_rol: localStorage.getItem('nombre_rol')
    };
}

function verificarRolAdministrativo() {
    const usuario = verificarAutenticacion();
    if (!usuario) return false;
    
    if (usuario.rol_id !== 1 && usuario.rol_id !== 2) {
        // No es administrador ni empleado
        toastr.error("No tiene permisos para acceder a esta sección");
        setTimeout(function() {
            if (usuario.rol_id === 3) {
                window.location.href = "views/index.html";
            } else {
                window.location.href = "login.html";
            }
        }, 1500);
        return false;
    }
    
    return usuario;
}

function verificarRolCliente() {
    const usuario = verificarAutenticacion();
    if (!usuario) return false;
    
    if (usuario.rol_id !== 3) {
        // No es cliente
        toastr.error("No tiene permisos para acceder a esta sección");
        setTimeout(function() {
            if (usuario.rol_id === 1 || usuario.rol_id === 2) {
                window.location.href = "index.html";
            } else {
                window.location.href = "login.html";
            }
        }, 1500);
        return false;
    }
    
    return usuario;
}

// Función para actualizar el nombre en la interfaz
function actualizarNombreUsuario() {
    const usuario = verificarAutenticacion();
    if (usuario) {
        // Actualizar elementos que muestran el nombre del usuario
        $(".navbar-profile-name").text(usuario.nombreCompleto);
        $(".profile-name h5").text(usuario.nombreCompleto);
        $(".profile-name span").text(usuario.nombre_rol);
    }
}