// Función para cambiar de pestaña
function switchTab(targetTab) {
    document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".form-section").forEach(s => s.classList.remove("active"));
    
    const tab = document.querySelector(`[data-target="${targetTab}"]`);
    const section = document.querySelector(targetTab);
    
    if (tab && section) {
        tab.classList.add("active");
        section.classList.add("active");
    }
}

// Función para mostrar mensajes de error
function showError(message, formType = 'login') {
    const prevError = document.querySelector('.error-message');
    if (prevError) {
        prevError.remove();
    }
    
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.style.cssText = `
        color: #e74c3c;
        background-color: #fadbd8;
        padding: 10px;
        margin: 10px 0;
        border-radius: 5px;
        border-left: 4px solid #e74c3c;
        font-size: 14px;
    `;
    errorDiv.textContent = message;
    
    const targetForm = document.querySelector(`#${formType} form`);
    targetForm.insertBefore(errorDiv, targetForm.firstChild);
    
    setTimeout(() => {
        if (errorDiv.parentNode) {
            errorDiv.remove();
        }
    }, 5000);
}

// Función para mostrar mensajes de éxito
function showSuccess(message, formType = 'login') {
    const prevMsg = document.querySelector('.success-message');
    if (prevMsg) {
        prevMsg.remove();
    }
    
    const successDiv = document.createElement('div');
    successDiv.className = 'success-message';
    successDiv.style.cssText = `
        color: #27ae60;
        background-color: #d5f4e6;
        padding: 10px;
        margin: 10px 0;
        border-radius: 5px;
        border-left: 4px solid #27ae60;
        font-size: 14px;
    `;
    successDiv.textContent = message;
    
    const targetForm = document.querySelector(`#${formType} form`);
    targetForm.insertBefore(successDiv, targetForm.firstChild);
    
    setTimeout(() => {
        if (successDiv.parentNode) {
            successDiv.remove();
        }
    }, 3000);
}

// Función para realizar el login
function realizarLogin() {
    const email = document.querySelector('#login input[type="email"]').value.trim();
    const contrasena = document.querySelector('#login input[type="password"]').value.trim();
    const btnLogin = document.querySelector('#login button[type="submit"]');
    
    // Validaciones básicas
    if (!email) {
        showError("Por favor ingrese su email", 'login');
        document.querySelector('#login input[type="text"]').focus();
        return;
    }
    
    if (!contrasena) {
        showError("Por favor ingrese su contraseña", 'login');
        document.querySelector('#login input[type="password"]').focus();
        return;
    }
    
    // Deshabilitar botón durante la petición
    btnLogin.disabled = true;
    btnLogin.textContent = 'Ingresando...';
    
    const datos = {
        email: email,
        contrasena: contrasena
    };
    
    solicitudAjax('usuario/Login', loginExitoso, datos, 'JSON', 'POST');
}

// Función que se ejecuta cuando el login es exitoso
function loginExitoso(respuesta) {
    const btnLogin = document.querySelector('#login button[type="submit"]');
    btnLogin.disabled = false;
    btnLogin.textContent = 'Ingresar';
    
    console.log("=== RESPUESTA DEL SERVIDOR ===");
    console.log("Success:", respuesta.Success);
    console.log("Mensaje:", respuesta.Mensaje);
    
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
        
        // Verificar que el rol sea 3 (cliente)
        if (usuario.rol_id !== 3) {
            showError("Acceso denegado. Solo los clientes pueden iniciar sesión aquí.", 'login');
            return;
        }
        
        // Crear nombre completo
        const nombreCompleto = usuario.nombre + " " + usuario.apellido;
        
        // Guardar datos en localStorage
        localStorage.setItem('nombreCompleto', nombreCompleto);
        localStorage.setItem('usuario_id', usuario.usuario_id);
        localStorage.setItem('email', usuario.email);
        localStorage.setItem('rol_id', usuario.rol_id);
        localStorage.setItem('nombre_rol', usuario.nombre_rol);
        
        showSuccess("¡Bienvenido " + nombreCompleto + "!", 'login');
        
        // Redireccionar a services.html después de 1.5 segundos
        setTimeout(function() {
            window.location.href = "services.html";
        }, 1500);
        
    } else {
        console.log("=== ERROR EN LOGIN ===");
        console.log("Mensaje:", respuesta.Mensaje);
        
        if (respuesta.Debug) {
            console.log("Debug - message:", respuesta.Debug.message);
            console.log("Debug - name:", respuesta.Debug.name);
            console.log("Debug - code:", respuesta.Debug.code);
        }
        
        showError(respuesta.Mensaje || "Error al iniciar sesión", 'login');
    }
}

// Función para registrar usuario
function realizarRegistro() {
    const inputs = document.querySelectorAll('#register input');
    const btnRegister = document.querySelector('#register button[type="submit"]');
    
    const nombre = inputs[0].value.trim();
    const apellido = inputs[1].value.trim();
    const usuario = inputs[2].value.trim();
    const email = inputs[3].value.trim();
    const password = inputs[4].value.trim();
    const confirmPassword = inputs[5].value.trim();
    
    // Validaciones
    if (!nombre || !apellido || !usuario || !email || !password || !confirmPassword) {
        showError('Por favor complete todos los campos', 'register');
        return;
    }
    
    if (!isValidEmail(email)) {
        showError('Por favor ingrese un email válido', 'register');
        return;
    }
    
    if (password.length < 6) {
        showError('La contraseña debe tener al menos 6 caracteres', 'register');
        return;
    }
    
    if (password !== confirmPassword) {
        showError('Las contraseñas no coinciden', 'register');
        return;
    }
    
    // Deshabilitar botón
    btnRegister.disabled = true;
    btnRegister.textContent = 'Registrando...';
    
    const datos = {
        nombre: nombre,
        apellido: apellido,
        usuario: usuario,
        email: email,
        contrasena: password,
        rol_id: 3 // Siempre rol de cliente
    };
    
    solicitudAjax('usuario/Registrar', registroExitoso, datos, 'JSON', 'POST');
}

// Función que se ejecuta cuando el registro es exitoso
function registroExitoso(respuesta) {
    const btnRegister = document.querySelector('#register button[type="submit"]');
    btnRegister.disabled = false;
    btnRegister.textContent = 'Registrarse';
    
    console.log("=== RESPUESTA REGISTRO ===");
    console.log("Success:", respuesta.Success);
    console.log("Mensaje:", respuesta.Mensaje);
    
    if (respuesta.Success) {
        showSuccess('¡Registro exitoso! Ahora puedes iniciar sesión.', 'register');
        
        // Limpiar formulario
        document.querySelector('#register form').reset();
        
        // Cambiar a pestaña de login después de 2 segundos
        setTimeout(() => {
            switchTab('#login');
        }, 2000);
        
    } else {
        console.log("=== ERROR EN REGISTRO ===");
        console.log("Mensaje:", respuesta.Mensaje);
        
        showError(respuesta.Mensaje || 'Error al registrar usuario', 'register');
    }
}

// Función para validar email
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Función para cerrar sesión
function cerrarSesion() {
    localStorage.removeItem('nombreCompleto');
    localStorage.removeItem('usuario_id');
    localStorage.removeItem('email');
    localStorage.removeItem('rol_id');
    localStorage.removeItem('nombre_rol');
    
    showSuccess("Sesión cerrada correctamente", 'login');
    
    setTimeout(function() {
        window.location.href = "login.html";
    }, 1500);
}

// Función para verificar si el usuario ya está logueado
function verificarSesion() {
    const nombreCompleto = localStorage.getItem('nombreCompleto');
    const rol_id = parseInt(localStorage.getItem('rol_id'));
    
    if (nombreCompleto && rol_id === 3) {
        // Usuario cliente ya logueado, redirigir a services
        window.location.href = "services.html";
    }
}

// Inicialización cuando se carga la página
document.addEventListener('DOMContentLoaded', function() {
    // Verificar si ya está logueado al cargar la página
    verificarSesion();
    
    // Verificar parámetros URL al cargar la página
    const urlParams = new URLSearchParams(window.location.search);
    const action = urlParams.get('action');
    
    if (action === 'register') {
        switchTab('#register');
    } else if (action === 'login') {
        switchTab('#login');
    }
    
    // Event listeners para las pestañas
    document.querySelectorAll(".tab").forEach(tab => {
        tab.addEventListener("click", () => {
            switchTab(tab.getAttribute("data-target"));
        });
    });
    
    // Event listeners para los formularios
    const loginForm = document.querySelector('#login form');
    const registerForm = document.querySelector('#register form');
    
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            realizarLogin();
        });
        
        // Permitir login con Enter
        const passwordInput = document.querySelector('#login input[type="password"]');
        if (passwordInput) {
            passwordInput.addEventListener('keypress', function(e) {
                if (e.which === 13) {
                    realizarLogin();
                }
            });
        }
    }
    
    if (registerForm) {
        registerForm.addEventListener('submit', function(e) {
            e.preventDefault();
            realizarRegistro();
        });
    }
});