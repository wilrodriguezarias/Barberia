// auth.js - Verificación y manejo de autenticación para clientes

// Función para verificar si el usuario está logueado
function isLoggedIn() {
    const userId = localStorage.getItem('usuario_id');
    const rolId = parseInt(localStorage.getItem('rol_id'));
    return userId && rolId === 3; // Solo clientes (rol 3)
}

// Función para obtener datos del usuario logueado
function getLoggedUser() {
    if (!isLoggedIn()) {
        return null;
    }
    
    return {
        nombreCompleto: localStorage.getItem('nombreCompleto'),
        usuario_id: localStorage.getItem('usuario_id'),
        email: localStorage.getItem('email'),
        rol_id: localStorage.getItem('rol_id'),
        nombre_rol: localStorage.getItem('nombre_rol')
    };
}

// Función para cerrar sesión
function logout() {
    // Limpiar localStorage
    localStorage.removeItem('nombreCompleto');
    localStorage.removeItem('usuario_id');
    localStorage.removeItem('email');
    localStorage.removeItem('rol_id');
    localStorage.removeItem('nombre_rol');
    
    window.location.href = 'index.html';
}

// Función para actualizar la navegación según el estado de autenticación
function updateNavigation() {
    // Buscar los elementos de navegación
    const navList = document.querySelector('#navigation');
    const headerRightBtn = document.querySelector('.header-btn');
    
    if (!navList) return;
    
    if (isLoggedIn()) {
        const userData = getLoggedUser();
        
        // Buscar y remover los enlaces de "Ingresar"
        const ingresarItem = Array.from(navList.querySelectorAll('li')).find(li => {
            const link = li.querySelector('a');
            return link && link.textContent.trim() === 'Ingresar';
        });
        
        if (ingresarItem) {
            // Crear el elemento del usuario logueado
            ingresarItem.innerHTML = `
                <div class="user-dropdown" style="position: relative;">
                    <a href="#" class="user-link" onclick="toggleUserMenu(event)" style="
                        color: #fff;
                        text-decoration: none;
                        padding: 8px 16px;
                        border-radius: 20px;
                        background: linear-gradient(45deg, #d4af37, #ffd700);
                        color: #000;
                        font-weight: 500;
                        display: flex;
                        align-items: center;
                        gap: 8px;
                        transition: all 0.3s ease;
                    ">
                        <i class="fas fa-user-circle"></i>
                        ${userData.nombreCompleto}
                        <i class="fas fa-chevron-down" style="font-size: 10px;"></i>
                    </a>
                    <div class="user-menu" id="userMenu" style="
                        position: absolute;
                        top: 100%;
                        right: 0;
                        background: #fff;
                        border-radius: 8px;
                        box-shadow: 0 4px 20px rgba(0,0,0,0.15);
                        min-width: 200px;
                        z-index: 1000;
                        display: none;
                        margin-top: 8px;
                        border: 1px solid #e0e0e0;
                    ">
                        <div style="padding: 15px; border-bottom: 1px solid #f0f0f0;">
                            <div style="font-weight: 600; color: #333; font-size: 14px;">
                                ${userData.nombreCompleto}
                            </div>
                            <div style="font-size: 12px; color: #666; margin-top: 2px;">
                                ${userData.email}
                            </div>
                        </div>
                        
                        <a href="miscitas.html" style="
                            display: flex;
                            align-items: center;
                            gap: 10px;
                            padding: 12px 15px;
                            color: #333;
                            text-decoration: none;
                            transition: background-color 0.2s;
                            border-bottom: 1px solid #f0f0f0;
                        " onmouseover="this.style.backgroundColor='#f8f9fa'" 
                           onmouseout="this.style.backgroundColor='transparent'">
                            <i class="fas fa-calendar-alt" style="color: #666; width: 16px;"></i>
                            Mis Reservas
                        </a>
                        <a href="misCompras.html" style="
                            display: flex;
                            align-items: center;
                            gap: 10px;
                            padding: 12px 15px;
                            color: #333;
                            text-decoration: none;
                            transition: background-color 0.2s;
                            border-bottom: 1px solid #f0f0f0;
                        " onmouseover="this.style.backgroundColor='#f8f9fa'" 
                           onmouseout="this.style.backgroundColor='transparent'">
                            <i class="fas fa-shopping-bag" style="color: #666; width: 16px;"></i>
                            Mis Compras
                        </a>
                        <a href="#" onclick="logout(); return false;" style="
                            display: flex;
                            align-items: center;
                            gap: 10px;
                            padding: 12px 15px;
                            color: #e74c3c;
                            text-decoration: none;
                            transition: background-color 0.2s;
                        " onmouseover="this.style.backgroundColor='#fdf2f2'" 
                           onmouseout="this.style.backgroundColor='transparent'">
                            <i class="fas fa-sign-out-alt" style="color: #e74c3c; width: 16px;"></i>
                            Cerrar Sesión
                        </a>
                    </div>
                </div>
            `;
        }
        
        // Ocultar el botón de "Registrarse"
        if (headerRightBtn) {
            headerRightBtn.style.display = 'none';
        }
        
    } else {
        // Usuario no logueado, mostrar enlaces normales
        // Esto se maneja automáticamente por el HTML original
    }
}

// Función para toggle del menú de usuario
function toggleUserMenu(event) {
    event.preventDefault();
    event.stopPropagation();
    
    const menu = document.getElementById('userMenu');
    if (menu) {
        menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
    }
}

// Función para cerrar el menú cuando se hace clic fuera
function closeUserMenuOnClickOutside(event) {
    const userDropdown = document.querySelector('.user-dropdown');
    const userMenu = document.getElementById('userMenu');
    
    if (userMenu && userDropdown && !userDropdown.contains(event.target)) {
        userMenu.style.display = 'none';
    }
}

// Función para proteger páginas que requieren autenticación
function requireAuth() {
    if (!isLoggedIn()) {
        alert('Debes iniciar sesión para acceder a esta página');
        window.location.href = 'login.html';
        return false;
    }
    return true;
}

// Función para redirigir usuarios ya logueados desde páginas de auth
function redirectIfLoggedIn() {
    if (isLoggedIn()) {
        window.location.href = 'services.html';
        return true;
    }
    return false;
}

// Función para inicializar la autenticación en cualquier página
function initAuth() {
    // Actualizar navegación
    updateNavigation();
    
    // Agregar event listener para cerrar menú
    document.addEventListener('click', closeUserMenuOnClickOutside);
    
    // Si estamos en login.html y ya está logueado, redirigir
    if (window.location.pathname.includes('login.html')) {
        redirectIfLoggedIn();
    }
}

// Función para mostrar información de depuración
function debugAuth() {
    console.log('=== ESTADO DE AUTENTICACIÓN ===');
    console.log('¿Está logueado?:', isLoggedIn());
    console.log('Datos del usuario:', getLoggedUser());
    console.log('Items en localStorage:');
    console.log('- nombreCompleto:', localStorage.getItem('nombreCompleto'));
    console.log('- usuario_id:', localStorage.getItem('usuario_id'));
    console.log('- email:', localStorage.getItem('email'));
    console.log('- rol_id:', localStorage.getItem('rol_id'));
    console.log('- nombre_rol:', localStorage.getItem('nombre_rol'));
}

// Auto-inicializar cuando se carga el DOM
document.addEventListener('DOMContentLoaded', function() {
    initAuth();
    
    // Debugging (comentar en producción)
    // debugAuth();
});

// Exponer funciones globalmente para uso en otros scripts
window.isLoggedIn = isLoggedIn;
window.getLoggedUser = getLoggedUser;
window.logout = logout;
window.requireAuth = requireAuth;
window.redirectIfLoggedIn = redirectIfLoggedIn;
window.toggleUserMenu = toggleUserMenu;