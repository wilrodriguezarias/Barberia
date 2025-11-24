// productos-cliente.js - Frontend del cliente
var _productosCliente = [];

/**
 * Función principal para cargar productos desde la API
 */
function cargarProductos() {
    const url = 'http://localhost:2288/producto/obtenerProductos';
    
    // Mostrar loading si existe
    mostrarCargando(true);
    
    $.ajax({
        url: url,
        type: 'GET',
        dataType: 'json',
        success: function(response) {
            mostrarCargando(false);
            if (response.Success) {
                _productosCliente = response.Data;
                renderizarProductos(_productosCliente);
                console.log('Productos cargados exitosamente:', _productosCliente.length);
            } else {
                console.error('Error del servidor:', response.Mensaje);
                mostrarError('Error al cargar productos: ' + response.Mensaje);
            }
        },
        error: function(xhr, status, error) {
            mostrarCargando(false);
            console.error('Error AJAX:', error);
            mostrarError('Error de conexión al cargar productos');
        }
    });
}

function estaLogueado() {
    // basta con comprobar que existan los datos que guardas al iniciar sesión
    return !!localStorage.getItem('usuario_id');
}


/**
 * Renderizar productos en la página usando las clases existentes
 */
function renderizarProductos(productos) {
    const contenedor = $('#productos-container'); // Usar la row existente donde están los servicios
    
    if (!contenedor.length) {
        console.error('Contenedor de productos no encontrado');
        return;
    }
    
    // Limpiar productos anteriores (mantener servicios)
    contenedor.find('.producto-item').remove();
    
    if (productos.length === 0) {
        mostrarMensajeVacio();
        return;
    }
    
    // Crear HTML para cada producto usando las clases existentes
    productos.forEach(function(producto) {
        const productoHTML = crearTarjetaProducto(producto);
        contenedor.append(productoHTML);
    });
}

/**
 * Crear HTML para una tarjeta de producto usando las clases existentes
 */
function crearTarjetaProducto(producto) {
    const imagenUrl = producto.imagen_url || 'assets/img/gallery/producto-default.jpg';
    const precio = parseFloat(producto.precio || 0).toFixed(2);
    const stock = parseInt(producto.stock || 0);

    // Determinar mensaje de stock
    let estadoStock = '';
    if (stock === 0) {
        estadoStock = '<p style="font-size: 14px; color: #dc3545;">Agotado</p>';
    } else if (stock <= 5) {
        estadoStock = '<p style="font-size: 14px; color: #ffc107;">Ya se están agotando</p>';
    }

    return `
        <div class="col-xl-4 col-lg-4 col-md-6 producto-item">
            <div class="services-caption text-center mb-30">
                <div class="service-icon">
                    <img style="width: 150px; height: 150px; object-fit: cover; margin-bottom: 10px; border-radius: 10px;" 
                         src="${imagenUrl}" 
                         alt="${producto.nombre}"
                         onerror="this.src='assets/img/gallery/producto-default.jpg'">
                </div> 
                <div class="service-cap">
                    <h4>${producto.nombre}</h4>
                    <p>Precio: <strong>Bs. ${precio}</strong></p>
                    ${estadoStock}
                    <button class="btn-reservar" 
                        onclick='agregarAlCarritoDesdeBoton(${JSON.stringify(producto)})'
                        ${stock === 0 ? 'disabled style="background-color: #ccc; cursor: not-allowed;"' : ''}>
                        ${stock === 0 ? 'Agotado' : 'Añadir al Carrito'}
                    </button>

                </div>
            </div>
        </div>
    `;
}

function agregarAlCarritoDesdeBoton(productoRaw) {
    const producto = typeof productoRaw === 'string' ? JSON.parse(productoRaw) : productoRaw;

    agregarAlCarrito(producto);      // añade al storage y actualiza panel

    const sidebar = document.getElementById('carritoSidebar');
    if (!sidebar.classList.contains('open')) {
        toggleCarrito();
    }
}



/**
 * Abrir modal con datos reales del producto
 */
function abrirModalProducto(productoId) {
    const producto = _productosCliente.find(p => p.producto_id === productoId);
    
    if (!producto) {
        console.error('Producto no encontrado:', productoId);
        return;
    }
    
    // Usar el modal existente pero con datos del producto
    const precio = parseFloat(producto.precio || 0).toFixed(2);
    const descripcion = `Producto de calidad disponible en nuestra barbería. Stock: ${producto.stock} unidades.`;
    
    // Abrir el modal existente con los datos del producto
    openModal(producto.nombre, 'Producto', `Bs. ${precio}`);
    
    // Actualizar el modal con información adicional del producto
    setTimeout(function() {
        // Cambiar el título del modal
        $('.modal-title').text('Información del Producto');
        
        // Actualizar el contenido si es necesario
        if ($('.service-info h3').length) {
            $('.service-info h3').text('Información del Producto');
        }
        
        // Agregar información adicional del stock si hay espacio
        if ($('#duracionServicio').length) {
            $('#duracionServicio').val(`Stock: ${producto.stock} disponibles`);
            $('label[for="duracionServicio"], .form-label').filter(function() {
                return $(this).text().includes('Duración');
            }).text('Stock Disponible');
        }
        
        // Cambiar el botón de confirmar
        if ($('#submitBtn').length) {
            $('#submitBtn').text('Agregar al Carrito');
            
            // Agregar evento al botón para agregar al carrito
            $('#submitBtn').off('click').on('click', function(e) {
                e.preventDefault();
                agregarAlCarrito(producto);
                closeModal();
            });
        }
    }, 100);
}

/**
 * Agregar producto al carrito
 */
async function agregarAlCarrito(producto) {
    if (!estaLogueado()) {
        mostrarNotificacion('Debes iniciar sesión para usar el carrito', 'warning');
        return;
    }

    const usuario_id = parseInt(localStorage.getItem('usuario_id'));
    const payload = {
        usuario_id: usuario_id,
        producto_id: producto.producto_id,
        cantidad: 1
    };

    try {
        const res = await fetch('http://localhost:2288/carrito/agregar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (data.Success) {
            // mostrarNotificacion('Producto añadido al carrito', 'success');
            await actualizarSidebarCarrito(); // ← actualiza desde el backend
        } else {
            mostrarNotificacion(data.Mensaje, 'warning');
        }
    } catch (error) {
        console.error('Error al añadir producto:', error);
        mostrarNotificacion('Error al añadir producto', 'error');
    }
}

/**
 * Actualizar contador del carrito
 */
function actualizarContadorCarrito() {
    const carrito = JSON.parse(localStorage.getItem('carrito_barberia') || '[]');
    const totalItems = carrito.reduce((total, item) => total + item.cantidad, 0);
    
    // Actualizar badge del carrito si existe
    const badge = $('.carrito-badge, #carrito-count, .cart-count');
    if (badge.length) {
        badge.text(totalItems);
        badge.toggle(totalItems > 0);
    }
    
    console.log(`Carrito actualizado: ${totalItems} items`);
}

/**
 * Mostrar mensaje de carga
 */
function mostrarCargando(mostrar) {
    const contenedor = $('#productos-container');
    if (mostrar) {
        contenedor.append(`
            <div class="col-12 text-center producto-loading">
                <div class="services-caption text-center mb-30">
                    <div class="service-icon">
                        <i class="fas fa-spinner fa-spin fa-3x" style="color: #d19f68;"></i>
                    </div>
                    <div class="service-cap">
                        <h4>Cargando productos...</h4>
                        <p>Por favor espera un momento</p>
                    </div>
                </div>
            </div>
        `);
    } else {
        $('.producto-loading').remove();
    }
}

/**
 * Mostrar mensaje cuando no hay productos
 */
function mostrarMensajeVacio() {
    const contenedor = $('#productos-container');
    contenedor.html(`
        <div class="col-12 text-center producto-item">
            <div class="services-caption text-center mb-30">
                <div class="service-icon">
                    <i class="fas fa-box-open fa-3x" style="color: #ccc;"></i>
                </div>
                <div class="service-cap">
                    <h4>No hay productos disponibles</h4>
                    <p>Vuelve pronto para ver nuestros nuevos productos</p>
                </div>
            </div>
        </div>
    `);
}


/**
 * Mostrar mensajes de error
 */
function mostrarError(mensaje) {
    const contenedor = $('#productos-container');
    contenedor.html(`
        <div class="col-12 text-center producto-item">
            <div class="services-caption text-center mb-30">
                <div class="service-icon">
                    <i class="fas fa-exclamation-triangle fa-3x" style="color: #dc3545;"></i>
                </div>
                <div class="service-cap">
                    <h4>Error al cargar productos</h4>
                    <p>${mensaje}</p>
                    <button class="btn-reservar" onclick="cargarProductos()">
                        <i class="fas fa-redo"></i> Reintentar
                    </button>
                </div>
            </div>
        </div>
    `);
}

/**
 * Mostrar notificaciones
 */
function mostrarNotificacion(mensaje, tipo = 'info') {
    // Si tienes toastr instalado
    if (typeof toastr !== 'undefined') {
        toastr[tipo](mensaje);
    } else {
        // Crear notificación personalizada
        const notif = document.createElement('div');
        notif.className = `notificacion-custom notificacion-${tipo}`;
        notif.innerHTML = `
            <i class="fas ${tipo === 'success' ? 'fa-check-circle' : tipo === 'error' ? 'fa-times-circle' : tipo === 'warning' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i>
            <span>${mensaje}</span>
        `;
        
        // Estilos de la notificación
        notif.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            padding: 15px 20px;
            background: ${tipo === 'success' ? '#28a745' : tipo === 'error' ? '#dc3545' : tipo === 'warning' ? '#ffc107' : '#17a2b8'};
            color: ${tipo === 'warning' ? '#333' : 'white'};
            border-radius: 5px;
            box-shadow: 0 3px 10px rgba(0,0,0,0.2);
            z-index: 10000;
            display: flex;
            align-items: center;
            gap: 10px;
            animation: slideIn 0.3s ease;
            max-width: 350px;
        `;
        
        document.body.appendChild(notif);
        
        // Remover después de 4 segundos
        setTimeout(() => {
            notif.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notif.remove(), 300);
        }, 4000);
    }
}

if (!document.getElementById('productos-cliente-styles')) {
    const style = document.createElement('style');
    style.id = 'productos-cliente-styles';
    style.textContent = `
        @keyframes pulse {
            0% { transform: scale(1); }
            50% { transform: scale(1.1); }
            100% { transform: scale(1); }
        }
        
        @keyframes slideIn {
            from { 
                transform: translateX(100%); 
                opacity: 0; 
            }
            to { 
                transform: translateX(0); 
                opacity: 1; 
            }
        }
        
        @keyframes slideOut {
            from { 
                transform: translateX(0); 
                opacity: 1; 
            }
            to { 
                transform: translateX(100%); 
                opacity: 0; 
            }
        }
        
        .producto-item {
            animation: fadeIn 0.5s ease;
        }
        
        @keyframes fadeIn {
            from { 
                opacity: 0; 
                transform: translateY(20px); 
            }
            to { 
                opacity: 1; 
                transform: translateY(0); 
            }
        }
    `;
    document.head.appendChild(style);
}

/**
 * Inicializar cuando el documento esté listo
 */
$(document).ready(function() {
    // Cargar productos al inicio
    cargarProductos();
    
    // Actualizar carrito si el usuario está logueado
    if (estaLogueado() && typeof actualizarSidebarCarrito === 'function') {
        actualizarSidebarCarrito();
    }
    
    console.log('Sistema de productos del cliente inicializado');
});

/**
 * Inicializar cuando el documento esté listo
 */
$(document).ready(function() {
    // Cargar productos al inicio
    cargarProductos();
    
    // Actualizar contador del carrito
    actualizarContadorCarrito();
    
    console.log('Sistema de productos del cliente inicializado');
});