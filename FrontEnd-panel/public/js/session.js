// Función para cerrar sesión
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