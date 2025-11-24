$(document).ready(function () {
    const showToast = (type, msg) => {
        if (window.toastr && typeof window.toastr[type] === 'function') {
            window.toastr[type](msg);
        } else {
            alert(msg); // Fallback
        }
    };

    $('#register form').on('submit', function (e) {
        e.preventDefault();

        const $inputs = $('#register input');
        const nombre = $inputs.eq(0).val().trim();
        const apellido = $inputs.eq(1).val().trim();
        const email = $inputs.eq(2).val().trim();
        const contrasena = $inputs.eq(3).val().trim();
        const repetirContrasena = $inputs.eq(4).val().trim();

        if (!nombre || !apellido || !email || !contrasena || !repetirContrasena) {
            showToast('error', 'Todos los campos son obligatorios.');
            return;
        }

        if (contrasena.length < 6 || !/\d/.test(contrasena)) {
            showToast('error', 'La contraseña debe tener al menos 6 caracteres y contener al menos un número.');
            return;
        }

        if (contrasena !== repetirContrasena) {
            showToast('error', 'Las contraseñas no coinciden.');
            return;
        }

        const data = {
            usuario_id: 0,        
            nombre,
            apellido,
            email,
            contrasena,
            rol_id: 3,            
            activo: 1
        };

        $.ajax({
            url: 'http://localhost:2288/usuario/GuardarUsuario',
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify(data),
            success: function (response) {
                if (response.Success) {
                    showToast('success', 'Registro exitoso. Ya puedes iniciar sesión.');
                    switchTab('#login');
                    $('#register form')[0].reset(); // limpiar campos
                } else {
                    showToast('error', response.Mensaje || 'No se pudo registrar el usuario.');
                }
            },
            error: function (xhr, status, error) {
                showToast('error', 'Error del servidor: ' + error);
            }
        });
    });
});
