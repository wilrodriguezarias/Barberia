// public/js/pasarela_pago.js

// Variables globales
let carritoData = [];
let subtotalGlobal = 0;
const costoEnvioDomicilio = 25.00;

// Inicialización cuando carga la página
document.addEventListener('DOMContentLoaded', function() {
    // Verificar autenticación
    if (!verificarAutenticacion()) {
        window.location.href = 'login.html';
        return;
    }

    // Cargar datos del carrito
    cargarCarrito();
    
    // Configurar event listeners
    configurarEventListeners();
});

/**
 * Verificar si el usuario está autenticado
 */
function verificarAutenticacion() {
    const usuarioId = localStorage.getItem('usuario_id');
    return usuarioId && usuarioId !== 'null';
}

/**
 * Configurar todos los event listeners
 */
function configurarEventListeners() {
    const deliveryRadios = document.querySelectorAll('input[name="delivery"]');
    const paymentRadios = document.querySelectorAll('input[name="payment"]');

    deliveryRadios.forEach(radio => {
        radio.addEventListener('change', handleDeliveryChange);
    });

    paymentRadios.forEach(radio => {
        radio.addEventListener('change', handlePaymentChange);
    });
}

/**
 * Cargar productos del carrito desde la API
 */
async function cargarCarrito() {
    try {
        const usuarioId = localStorage.getItem('usuario_id');
        
        if (!usuarioId) {
            mostrarCarritoVacio();
            return;
        }

        // Mostrar loading
        mostrarLoading();

        const response = await fetch(`http://localhost:2288/carrito/obtenerPorUsuario/${usuarioId}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (data.Success && data.Data && data.Data.length > 0) {
            carritoData = data.Data;
            mostrarProductosCarrito(carritoData);
            calcularTotales();
        } else {
            mostrarCarritoVacio();
        }

    } catch (error) {
        console.error('Error al cargar el carrito:', error);
        mostrarError('Error al cargar los productos del carrito');
    } finally {
        ocultarLoading();
    }
}

/**
 * Mostrar productos del carrito en la interfaz
 */
function mostrarProductosCarrito(productos) {
    const productsList = document.getElementById('products-list');
    const emptyCart = document.getElementById('empty-cart');
    const cartSummary = document.getElementById('cart-summary');

    // Ocultar mensaje de carrito vacío
    emptyCart.style.display = 'none';
    
    // Limpiar lista anterior
    productsList.innerHTML = '';

    productos.forEach(producto => {
        const productoElement = crearElementoProducto(producto);
        productsList.appendChild(productoElement);
    });

    // Actualizar resumen
    const totalProductos = productos.length;
    const totalUnidades = productos.reduce((sum, p) => sum + parseInt(p.cantidad), 0);
    cartSummary.textContent = `${totalProductos} producto${totalProductos !== 1 ? 's' : ''} (${totalUnidades} unidad${totalUnidades !== 1 ? 'es' : ''})`;
}

/**
 * Crear elemento HTML para un producto
 */
function crearElementoProducto(producto) {
    const productItem = document.createElement('div');
    productItem.className = 'product-item';

    // Construir URL de la imagen
    const imagenUrl = producto.imagen 
        ? `http://localhost:2288/${producto.imagen}` 
        : 'https://via.placeholder.com/60x60/ccc/666?text=Sin+Imagen';

    productItem.innerHTML = `
        <img src="${imagenUrl}" 
             alt="${producto.nombre}" 
             class="product-image"
             onerror="this.src='https://via.placeholder.com/60x60/ccc/666?text=Sin+Imagen'">
        <div class="product-info">
            <div class="product-name">${producto.nombre}</div>
            <div class="product-details">
                <span>Cantidad: ${producto.cantidad}</span>
                <span class="product-price">Bs. ${parseFloat(producto.total).toFixed(2)}</span>
            </div>
        </div>
    `;

    return productItem;
}

/**
 * Calcular y mostrar totales
 */
function calcularTotales() {
    // Calcular subtotal
    subtotalGlobal = carritoData.reduce((sum, producto) => {
        return sum + parseFloat(producto.total);
    }, 0);

    // Actualizar elementos de la interfaz
    document.getElementById('subtotal').textContent = `Bs. ${subtotalGlobal.toFixed(2)}`;
    
    // Calcular total final (inicialmente sin envío)
    actualizarTotalFinal();
}

/**
 * Actualizar el total final considerando el costo de envío
 */
function actualizarTotalFinal() {
    const shippingCostElement = document.getElementById('shipping-cost');
    const finalTotalElement = document.getElementById('final-total');
    
    const shippingCost = parseFloat(shippingCostElement.textContent.replace('Bs. ', ''));
    const finalTotal = subtotalGlobal + shippingCost;
    
    finalTotalElement.textContent = `Bs. ${finalTotal.toFixed(2)}`;
    
    // Actualizar QR si está visible
    updateQRAmount();
}

/**
 * Mostrar carrito vacío
 */
function mostrarCarritoVacio() {
    const productsList = document.getElementById('products-list');
    const emptyCart = document.getElementById('empty-cart');
    const cartSummary = document.getElementById('cart-summary');

    productsList.innerHTML = '';
    emptyCart.style.display = 'block';
    cartSummary.textContent = 'Tu carrito está vacío';

    // Resetear totales
    document.getElementById('subtotal').textContent = 'Bs. 0.00';
    document.getElementById('final-total').textContent = 'Bs. 0.00';
}

/**
 * Manejar cambio de tipo de entrega
 */
function handleDeliveryChange(e) {
    const domicilioDetails = document.getElementById('domicilio-details');
    const sucursalInfo = document.getElementById('sucursal-info');
    const shippingCost = document.getElementById('shipping-cost');

    if (e.target.value === 'domicilio') {
        domicilioDetails.classList.add('active');
        sucursalInfo.classList.remove('active');
        shippingCost.textContent = `Bs. ${costoEnvioDomicilio.toFixed(2)}`;
    } else if (e.target.value === 'sucursal') {
        domicilioDetails.classList.remove('active');
        sucursalInfo.classList.add('active');
        shippingCost.textContent = 'Bs. 0.00';
    }

    actualizarTotalFinal();
}

/**
 * Manejar cambio de forma de pago
 */
function handlePaymentChange(e) {
    const qrContainer = document.getElementById('qr-container');
    
    if (e.target.value === 'qr') {
        qrContainer.classList.add('active');
        updateQRAmount();
    } else {
        qrContainer.classList.remove('active');
    }
}

/**
 * Actualizar monto en QR
 */
function updateQRAmount() {
    const qrAmount = document.getElementById('qr-amount');
    const finalTotal = document.getElementById('final-total').textContent;
    qrAmount.textContent = finalTotal;
}

/**
 * Procesar pedido - Enviar al backend
 */
async function procesarPedido() {
    // Verificar que hay productos en el carrito
    if (!carritoData || carritoData.length === 0) {
        alert('Tu carrito está vacío. Agrega productos antes de continuar.');
        return;
    }

    const delivery = document.querySelector('input[name="delivery"]:checked');
    const payment = document.querySelector('input[name="payment"]:checked');

    if (!delivery) {
        alert('Por favor seleccione un tipo de entrega');
        return;
    }

    if (!payment) {
        alert('Por favor seleccione una forma de pago');
        return;
    }

    // Validaciones adicionales para domicilio
    if (delivery.value === 'domicilio') {
        const ciudad = document.getElementById('ciudad').value;
        const direccion = document.getElementById('direccion').value;

        if (!ciudad) {
            alert('Por favor seleccione una ciudad');
            return;
        }

        if (!direccion.trim()) {
            alert('Por favor ingrese su dirección completa');
            return;
        }
    }

    // Deshabilitar botón para evitar doble envío
    const btnProcesar = document.querySelector('.checkout-btn');
    const textoOriginal = btnProcesar.innerHTML;
    btnProcesar.disabled = true;
    btnProcesar.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Procesando...';

    try {
        // Crear objeto con datos del pedido
        const datosPedido = {
            usuario_id: localStorage.getItem('usuario_id'),
            tipoEntrega: delivery.value,
            formaPago: payment.value,
            ciudad: document.getElementById('ciudad').value || null,
            direccion: document.getElementById('direccion').value || null,
            subtotal: subtotalGlobal,
            costoEnvio: delivery.value === 'domicilio' ? costoEnvioDomicilio : 0,
            total: parseFloat(document.getElementById('final-total').textContent.replace('Bs. ', '')),
            productos: carritoData
        };

        console.log('Enviando datos del pedido:', datosPedido);

        // Enviar al backend
        const response = await fetch('http://localhost:2288/detalleProductoCarrito/procesar-compra', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datosPedido)
        });

        const resultado = await response.json();

        if (resultado.Success) {
            // Mostrar modal de agradecimiento
            mostrarModalGracias();

            // Limpiar datos locales
            carritoData = [];
            subtotalGlobal = 0;
            
            // Actualizar interfaz
            mostrarCarritoVacio();
            
            // Opcional: redirigir a página de confirmación
            // window.location.href = 'pedido-confirmado.html?venta=' + resultado.Data.venta_id;
            
        } else {
            // Mostrar error del servidor
            alert('Error al procesar el pedido:\n' + resultado.Mensaje);
            console.error('Error del servidor:', resultado);
        }

    } catch (error) {
        // Error de conexión o JavaScript
        console.error('Error al procesar pedido:', error);
        alert('Error de conexión. Por favor intente nuevamente.');
    } finally {
        // Rehabilitar botón
        btnProcesar.disabled = false;
        btnProcesar.innerHTML = textoOriginal;
    }
}

/**
 * Mostrar indicador de carga
 */
function mostrarLoading() {
    const cartSummary = document.getElementById('cart-summary');
    cartSummary.textContent = 'Cargando productos...';
}

/**
 * Ocultar indicador de carga
 */
function ocultarLoading() {
    // El loading se oculta automáticamente al mostrar los productos
}

/**
 * Mostrar mensaje de error
 */
function mostrarError(mensaje) {
    console.error(mensaje);
    const cartSummary = document.getElementById('cart-summary');
    cartSummary.textContent = 'Error al cargar el carrito';
    
    // También podrías usar toastr si está disponible
    if (typeof toastr !== 'undefined') {
        toastr.error(mensaje);
    }
}

/**
 * Función para recargar el carrito (útil después de cambios)
 */
function recargarCarrito() {
    cargarCarrito();
}

/**
 * Función para obtener historial de compras (para usar en otra página)
 */
async function obtenerHistorialCompras() {
    try {
        const usuarioId = localStorage.getItem('usuario_id');
        
        if (!usuarioId) {
            throw new Error('Usuario no autenticado');
        }

        const response = await fetch(`http://localhost:2288/detalleProductoCarrito/historial/${usuarioId}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (data.Success) {
            return data.Data;
        } else {
            throw new Error(data.Mensaje);
        }

    } catch (error) {
        console.error('Error al obtener historial:', error);
        throw error;
    }
}

function mostrarModalGracias() {
    document.getElementById('modalGracias').style.display = 'flex';
}

function cerrarModalGracias() {
    document.getElementById('modalGracias').style.display = 'none';
    window.location.href = '/product.html';
}
