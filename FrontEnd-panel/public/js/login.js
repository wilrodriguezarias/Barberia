// Función para realizar el login
function realizarLogin() {
    const email = $("#txtEmail").val().trim();
    const contrasena = $("#txtContrasena").val().trim();
    
    // Validaciones básicas
    if (!email) {
        toastr.error("Por favor ingrese su email");
        $("#txtEmail").focus();
        return;
    }
    
    if (!contrasena) {
        toastr.error("Por favor ingrese su contraseña");
        $("#txtContrasena").focus();
        return;
    }
    
    // Deshabilitar botón durante la petición
    $("#btnLogin").prop('disabled', true).text('Ingresando...');
    
    const datos = {
        email: email,
        contrasena: contrasena
    };
    
    solicitudAjax('usuario/Login', loginExitoso, datos, 'JSON', 'POST');
}

// Función que se ejecuta cuando el login es exitoso
function loginExitoso(respuesta) {
    $("#btnLogin").prop('disabled', false).text('Ingresar');
    
    console.log("=== RESPUESTA DEL SERVIDOR ===");
    console.log("Success:", respuesta.Success);
    console.log("Mensaje:", respuesta.Mensaje);
    
    // Debugging seguro sin JSON.stringify
    if (respuesta.Data) {
        console.log("=== DATOS DEL USUARIO ===");
        console.log("usuario_id:", respuesta.Data.usuario_id);
        console.log("nombre:", respuesta.Data.nombre);
        console.log("apellido:", respuesta.Data.apellido);
        console.log("email:", respuesta.Data.email);
        console.log("rol_id:", respuesta.Data.rol_id);
        console.log("nombre_rol:", respuesta.Data.nombre_rol);
        console.log("activo:", respuesta.Data.activo);
    }
    
    if (respuesta.Success) {
        const usuario = respuesta.Data;
        console.log("Login exitoso para:", usuario.nombre, usuario.apellido);
        
        // Crear nombre completo
        const nombreCompleto = usuario.nombre + " " + usuario.apellido;
        
        // Guardar datos en localStorage
        localStorage.setItem('nombreCompleto', nombreCompleto);
        localStorage.setItem('usuario_id', usuario.usuario_id);
        localStorage.setItem('email', usuario.email);
        localStorage.setItem('rol_id', usuario.rol_id);
        localStorage.setItem('nombre_rol', usuario.nombre_rol);
        
        // toastr.success("¡Bienvenido " + nombreCompleto + "!");
        
        // Redireccionar según el rol
        setTimeout(function() {
            if (usuario.rol_id === 1 || usuario.rol_id === 2) {
                window.location.href = "index.html";
            } else if (usuario.rol_id === 3) {
                // window.location.href = "../Fronted-cliente/index.html";
                toastr.error("Credenciales incorrectas o Usuario inactivo");
                cerrarSesion()
                return;
            } else {
                toastr.error("Usuario no encontrado.");
            }
        }, 1500);
        
    } else {
        console.log("=== ERROR EN LOGIN ===");
        console.log("Mensaje:", respuesta.Mensaje);
        
        if (respuesta.Debug) {
            console.log("Debug - message:", respuesta.Debug.message);
            console.log("Debug - name:", respuesta.Debug.name);
            console.log("Debug - code:", respuesta.Debug.code);
        }
        
        toastr.error(respuesta.Mensaje || "Error al iniciar sesión");
    }
}

function cerrarSesion() {
    localStorage.removeItem('nombreCompleto');
    localStorage.removeItem('usuario_id');
    localStorage.removeItem('email');
    localStorage.removeItem('rol_id');
    localStorage.removeItem('nombre_rol');
    
    toastr.info("Sesión cerrada correctamente");
    
    setTimeout(function() {
        window.location.href = "login.html";
    }, 1500);
}

// Función para verificar si el usuario ya está logueado
function verificarSesion() {
    const nombreCompleto = localStorage.getItem('nombreCompleto');
    const rol_id = parseInt(localStorage.getItem('rol_id'));
    
    if (nombreCompleto && rol_id) {
        // Usuario ya logueado, redirigir según su rol
        if (rol_id === 1 || rol_id === 2) {
            window.location.href = "index.html";
        } else if (rol_id === 3) {
            window.location.href = "views/index.html";
        }
    }
}



// Event listeners
$(document).ready(function() {
    // Verificar si ya está logueado al cargar la página
    verificarSesion();
    
    // Manejar envío del formulario
    $("#loginForm").submit(function(e) {
        e.preventDefault();
        realizarLogin();
    });
    
    // Permitir login con Enter
    $("#txtContrasena").keypress(function(e) {
        if (e.which === 13) {
            realizarLogin();
        }
    });
});