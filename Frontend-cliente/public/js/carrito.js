function toggleCarrito() {
    const sidebar = document.getElementById('carritoSidebar');
    sidebar.classList.toggle('open');
}

async function actualizarSidebarCarrito() {
    const usuario_id = localStorage.getItem('usuario_id');
    const contenedor = document.getElementById('carritoContenido');
    const totalSpan = document.getElementById('carritoTotal');
    const badge = document.getElementById('carritoBadge');

    if (!usuario_id) {
        contenedor.innerHTML = '<p class="carrito-vacio">Debes iniciar sesión</p>';
        totalSpan.textContent = '0.00';
        badge.textContent = '0';
        return;
    }

    try {
        const res = await fetch(`http://localhost:2288/carrito/obtenerPorUsuario/${usuario_id}`);
        const data = await res.json();

        if (!data.Success) {
            contenedor.innerHTML = '<p class="carrito-vacio">Error al cargar carrito</p>';
            console.error('Error del servidor:', data.Mensaje);
            return;
        }

        const carrito = data.Data;
        const btnFinalizarCompra = document.getElementById('btnFinalizarCompra');

        contenedor.innerHTML = '';
        
        if (!carrito || carrito.length === 0) {
            contenedor.innerHTML = '<p class="carrito-vacio">Tu carrito está vacío</p>';
            badge.textContent = '0';
            totalSpan.textContent = '0.00';
            if (btnFinalizarCompra) btnFinalizarCompra.style.display = 'none';
            return;
        }


        let total = 0;
        carrito.forEach(producto => {
            total += producto.precio * producto.cantidad;

            const item = document.createElement('div');
            item.className = 'carrito-item';
            item.dataset.productoId = producto.producto_id;
            item.dataset.stock = producto.stock;
            item.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; padding-bottom: 15px; border-bottom:1px solid #eee">
                    <div style="flex: 1;">
                        <img src="http://localhost:2288/${producto.imagen}" 
                             alt="${producto.nombre}"
                             onerror="this.src='assets/img/gallery/producto-default.jpg'"
                             style="width: 50px; height: 50px; object-fit: cover; border-radius: 5px; float: left; margin-right: 10px;">
                        <div>
                            <strong>${producto.nombre}</strong><br>
                            <small style="color: #666;">Bs. ${parseFloat(producto.precio).toFixed(2)} c/u</small><br>
                            <small style="color: ${producto.stock <= 5 ? '#dc3545' : '#28a745'}; font-weight: bold;">
                                Stock: ${producto.stock} ${producto.stock === 1 ? 'unidad' : 'unidades'}
                            </small>
                        </div>
                    </div>
                    <div style="display: flex; flex-direction: column; align-items: flex-end;">
                        <div style="display:flex;align-items:center;margin-bottom:5px;">
                            <button class="btn-cantidad" 
                                    onclick="cambiarCantidadCarrito(${usuario_id}, ${producto.producto_id}, ${producto.cantidad - 1}, ${producto.stock})" 
                                    ${producto.cantidad <= 1 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}>-</button>
                            <span style="margin: 0 10px; min-width: 20px; text-align: center;">${producto.cantidad}</span>
                            <button class="btn-cantidad" 
                                    onclick="cambiarCantidadCarrito(${usuario_id}, ${producto.producto_id}, ${producto.cantidad + 1}, ${producto.stock})"
                                    ${producto.cantidad >= producto.stock ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}>+</button>
                        </div>
                        <strong style="font-size: 16px; color: #333;">Bs. ${(producto.precio * producto.cantidad).toFixed(2)}</strong>
                        <button class="bnt-eliminar-pd-carrito" onclick="eliminarDelCarrito(${usuario_id}, ${producto.producto_id})">
                            <i class="fas fa-trash"></i> Eliminar
                        </button>
                    </div>
                </div>
            `;
            contenedor.appendChild(item);
        });

        if (btnFinalizarCompra) btnFinalizarCompra.style.display = 'block';


        // Agregar botón para vaciar carrito si hay productos
        if (carrito.length > 0) {
            const vaciarBtn = document.createElement('div');
            vaciarBtn.style.cssText = 'text-align: center; margin-top: 10px; padding-top: 10px; margin-bottom:20px';
            vaciarBtn.innerHTML = `
                <button onclick="vaciarCarrito()" style="background: #dc3545; color: white; border: none; padding: 5px 15px; border-radius: 3px; cursor: pointer; font-size: 12px;">
                    <i class="fas fa-trash-alt"></i> Vaciar Carrito
                </button>
            `;
            contenedor.appendChild(vaciarBtn);
        }

        // Actualizar totales
        const cantidadTotal = carrito.reduce((sum, item) => sum + item.cantidad, 0);
        badge.textContent = cantidadTotal;
        totalSpan.textContent = total.toFixed(2);
        
        console.log('Carrito actualizado:', carrito.length, 'productos');
    } catch (e) {
        contenedor.innerHTML = '<p class="carrito-vacio">Error al conectar con el servidor</p>';
        console.error('Error al actualizar carrito:', e);
    }
}

// Función optimizada para actualizar solo la cantidad sin recargar todo
async function actualizarCantidadLocal(producto_id, nuevaCantidad, stock) {
    // Actualizar solo el elemento específico en el DOM
    const contenedor = document.getElementById('carritoContenido');
    const items = contenedor.querySelectorAll('.carrito-item');
    
    let totalGeneral = 0;
    let cantidadTotal = 0;
    
    items.forEach(item => {
        const botones = item.querySelectorAll('.btn-cantidad');
        const spanCantidad = item.querySelector('span[style*="min-width: 20px"]');
        const precioUnitario = item.querySelector('small');
        const precioTotal = item.querySelector('strong[style*="font-size: 16px"]');
        const itemProductoId = parseInt(item.dataset.productoId);
        const itemStock = parseInt(item.dataset.stock || stock);
        
        if (botones.length === 2 && itemProductoId === producto_id) {
            // Actualizar este producto
            spanCantidad.textContent = nuevaCantidad;
            
            // Extraer precio unitario
            const precioMatch = precioUnitario.textContent.match(/Bs\.\s*([\d.]+)/);
            if (precioMatch) {
                const precio = parseFloat(precioMatch[1]);
                const nuevoTotal = precio * nuevaCantidad;
                precioTotal.textContent = `Bs. ${nuevoTotal.toFixed(2)}`;
                
                // Actualizar botones
                botones[0].disabled = nuevaCantidad <= 1;
                botones[0].style.opacity = nuevaCantidad <= 1 ? '0.5' : '1';
                botones[0].style.cursor = nuevaCantidad <= 1 ? 'not-allowed' : 'pointer';
                
                // Actualizar botón de incremento basado en stock
                botones[1].disabled = nuevaCantidad >= itemStock;
                botones[1].style.opacity = nuevaCantidad >= itemStock ? '0.5' : '1';
                botones[1].style.cursor = nuevaCantidad >= itemStock ? 'not-allowed' : 'pointer';
                
                // Actualizar onclick de los botones
                botones[0].setAttribute('onclick', `cambiarCantidadCarrito(${localStorage.getItem('usuario_id')}, ${producto_id}, ${nuevaCantidad - 1}, ${itemStock})`);
                botones[1].setAttribute('onclick', `cambiarCantidadCarrito(${localStorage.getItem('usuario_id')}, ${producto_id}, ${nuevaCantidad + 1}, ${itemStock})`);
            }
        }
        
        // Calcular totales
        const totalMatch = precioTotal.textContent.match(/Bs\.\s*([\d.]+)/);
        if (totalMatch) {
            totalGeneral += parseFloat(totalMatch[1]);
        }
        
        const cantMatch = spanCantidad.textContent.match(/\d+/);
        if (cantMatch) {
            cantidadTotal += parseInt(cantMatch[0]);
        }
    });
    
    // Actualizar totales generales
    document.getElementById('carritoTotal').textContent = totalGeneral.toFixed(2);
    document.getElementById('carritoBadge').textContent = cantidadTotal;
}

async function cambiarCantidadCarrito(usuario_id, producto_id, nuevaCantidad, stock) {
    if (nuevaCantidad < 1) return;
    
    // Validar que no exceda el stock
    if (nuevaCantidad > stock) {
        mostrarNotificacion(`Solo hay ${stock} unidades disponibles`, 'warning');
        return;
    }

    try {
        const res = await fetch('http://localhost:2288/carrito/cambiar-cantidad', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                usuario_id: parseInt(usuario_id), 
                producto_id: parseInt(producto_id), 
                cantidad: parseInt(nuevaCantidad) 
            })
        });

        const data = await res.json();
        if (data.Success) {
            // Solo actualizar la cantidad localmente sin recargar todo
            await actualizarCantidadLocal(producto_id, nuevaCantidad, stock);
        } else {
            mostrarNotificacion(data.Mensaje || 'Error al actualizar cantidad', 'warning');
            // Si hay error, recargar todo para sincronizar
            await actualizarSidebarCarrito();
        }
    } catch (e) {
        mostrarNotificacion('Error al actualizar cantidad', 'error');
        console.error('Error:', e);
    }
}

async function eliminarDelCarrito(usuario_id, producto_id) {
    if (!confirm('¿Estás seguro de eliminar este producto del carrito?')) return;

    try {
        const res = await fetch('http://localhost:2288/carrito/eliminar', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                usuario_id: parseInt(usuario_id), 
                producto_id: parseInt(producto_id) 
            })
        });

        const data = await res.json();
        if (data.Success) {
            await actualizarSidebarCarrito();
            mostrarNotificacion('Producto eliminado del carrito', 'success');
        } else {
            mostrarNotificacion(data.Mensaje || 'Error al eliminar', 'warning');
        }
    } catch (e) {
        mostrarNotificacion('Error al eliminar producto', 'error');
        console.error('Error:', e);
    }
}

async function vaciarCarrito() {
    const usuario_id = localStorage.getItem('usuario_id');
    
    // Verificar que existe el usuario_id
    if (!usuario_id || usuario_id === 'null' || usuario_id === 'undefined') {
        mostrarNotificacion('Debes iniciar sesión', 'warning');
        return;
    }

    if (!confirm('¿Estás seguro de vaciar todo el carrito?')) return;

    try {
        // Asegurarse de que el usuario_id sea un número
        const userIdNum = parseInt(usuario_id);
        
        const res = await fetch(`http://localhost:2288/carrito/vaciar/${userIdNum}`, {
            method: 'DELETE',
            headers: { 
                'Content-Type': 'application/json'
            }
        });

        const data = await res.json();
        if (data.Success) {
            await actualizarSidebarCarrito();
            mostrarNotificacion('Carrito vaciado correctamente', 'success');
        } else {
            mostrarNotificacion(data.Mensaje || 'Error al vaciar carrito', 'warning');
        }
    } catch (e) {
        mostrarNotificacion('Error al vaciar carrito', 'error');
        console.error('Error completo:', e);
    }
}

function checkoutCarrito() {
    const usuario_id = localStorage.getItem('usuario_id');
    if (!usuario_id) {
        mostrarNotificacion('Debes iniciar sesión para finalizar la compra', 'warning');
        return;
    }

    window.location.href = '/pasarelaPago.html';
}

// Función auxiliar para mostrar notificaciones
function mostrarNotificacion(mensaje, tipo = 'info') {
    // Si tienes toastr instalado
    if (typeof toastr !== 'undefined') {
        toastr[tipo](mensaje);
    } else {
        // Notificación simple
        const notif = document.createElement('div');
        notif.className = `notificacion notificacion-${tipo}`;
        notif.textContent = mensaje;
        notif.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            background: ${tipo === 'success' ? '#28a745' : tipo === 'error' ? '#dc3545' : tipo === 'warning' ? '#ffc107' : '#17a2b8'};
            color: ${tipo === 'warning' ? '#333' : 'white'};
            border-radius: 5px;
            box-shadow: 0 3px 10px rgba(0,0,0,0.2);
            z-index: 10000;
            animation: slideIn 0.3s ease;
            max-width: 300px;
        `;
        document.body.appendChild(notif);
        
        setTimeout(() => {
            notif.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notif.remove(), 300);
        }, 3000);
    }
}

// Agregar estilos para las animaciones
if (!document.getElementById('carrito-styles')) {
    const style = document.createElement('style');
    style.id = 'carrito-styles';
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }
        .btn-cantidad {
            background: #d19f68;
            color: white;
            border: none;
            width: 25px;
            height: 25px;
            border-radius: 3px;
            cursor: pointer;
            font-weight: bold;
            transition: all 0.3s ease;
        }
        .btn-cantidad:hover:not(:disabled) {
            background: #b88956;
            transform: scale(1.1);
        }
        .btn-cantidad:disabled {
            background: #ccc !important;
        }
        .bnt-eliminar-pd-carrito {
            background: transparent;
            color: #dc3545;
            border: none;
            font-size: 12px;
            cursor: pointer;
            margin-top: 5px;
            transition: all 0.3s ease;
        }
        .bnt-eliminar-pd-carrito:hover {
            color: #a02433;
            text-decoration: underline;
        }
        .carrito-item {
            animation: fadeIn 0.3s ease;
        }
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }
    `;
    document.head.appendChild(style);
}

// Al cargar la página
window.addEventListener('DOMContentLoaded', () => {
    console.log('Inicializando sistema de carrito...');
    actualizarSidebarCarrito();
    
    // Actualizar el carrito cada 30 segundos si está abierto
    setInterval(() => {
        const sidebar = document.getElementById('carritoSidebar');
        if (sidebar && sidebar.classList.contains('open')) {
            actualizarSidebarCarrito();
        }
    }, 30000);
});