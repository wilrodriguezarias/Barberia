// ==========================================
// SCRIPT PARA PÁGINA DE MIS COMPRAS
// Compatible con auth.js localStorage format
// ==========================================

console.log('🚀 Cargando script mis_compras.js...');

// Variables globales para esta página
let comprasData = [];
let filteredCompras = [];
let currentEntregaFilter = 'all';

// Función para obtener datos del usuario desde localStorage (formato auth.js)
function obtenerDatosUsuario() {
    const userId = localStorage.getItem('usuario_id');
    const rolId = localStorage.getItem('rol_id');
    const nombreCompleto = localStorage.getItem('nombreCompleto');
    const email = localStorage.getItem('email');
    
    return {
        usuario_id: userId,
        rol_id: rolId,
        nombreCompleto: nombreCompleto,
        email: email,
        esValido: userId && parseInt(rolId) === 3 // Solo clientes
    };
}

// Función principal que se ejecuta cuando el DOM está listo
function inicializarPaginaCompras() {
    console.log('📄 DOM cargado, iniciando aplicación de compras...');
    
    // Verificar que estamos en la página correcta
    const comprasContainer = document.getElementById('comprasContainer');
    if (!comprasContainer) {
        console.log('⚠️ No estamos en la página de compras, saliendo...');
        return;
    }
    
    // DEBUG: Mostrar todo el localStorage
    console.log('🔍 Contenido completo del localStorage:');
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        const value = localStorage.getItem(key);
        console.log(`   ${key}: ${value}`);
    }
    
    // LEER DATOS COMO LOS GUARDA AUTH.JS
    const userData = obtenerDatosUsuario();
    
    console.log('🔑 Datos del usuario:');
    console.log('   - usuario_id:', userData.usuario_id);
    console.log('   - rol_id:', userData.rol_id);
    console.log('   - nombreCompleto:', userData.nombreCompleto);
    console.log('   - email:', userData.email);
    console.log('   - esValido:', userData.esValido);
    
    // Verificar autenticación usando el formato de auth.js
    if (!userData.esValido) {
        console.log('❌ No hay sesión válida de cliente');
        console.log('🔧 Datos encontrados:');
        console.log('   - usuario_id:', userData.usuario_id);
        console.log('   - rol_id:', userData.rol_id, '(debe ser 3 para clientes)');
        
        alert('Debes iniciar sesión como cliente para ver tus compras');
        window.location.href = 'login.html';
        return;
    }
    
    console.log('✅ Usuario cliente autenticado, ID:', userData.usuario_id);
    
    // Configurar event listeners
    setupEventListeners();
    
    // Cargar compras
    cargarCompras(userData.usuario_id);
}

// Configurar event listeners
function setupEventListeners() {
    console.log('🔧 Configurando event listeners...');
    
    // Filtros de tipo de entrega
    document.querySelectorAll('.status-filter').forEach(filter => {
        filter.addEventListener('click', function(e) {
            e.preventDefault();
            console.log('📊 Filtro clickeado:', this.dataset.entrega);
            
            // Remover active de todos
            document.querySelectorAll('.status-filter').forEach(f => f.classList.remove('active'));
            // Agregar active al clickeado
            this.classList.add('active');
            
            currentEntregaFilter = this.dataset.entrega;
            aplicarFiltros();
        });
    });
    
    // Filtros de fecha
    const fechaDesde = document.getElementById('fechaDesde');
    const fechaHasta = document.getElementById('fechaHasta');
    
    if (fechaDesde) {
        fechaDesde.addEventListener('change', aplicarFiltros);
    }
    if (fechaHasta) {
        fechaHasta.addEventListener('change', aplicarFiltros);
    }
    
    console.log('✅ Event listeners configurados');
}

// Cargar compras desde la API
async function cargarCompras(userId) {
    console.log('🔄 Cargando compras para usuario:', userId);
    
    const container = document.getElementById('comprasContainer');
    
    // Mostrar loading
    container.innerHTML = `
        <div class="loading">
            <div class="loading-spinner"></div>
            <p>Cargando tus compras...</p>
        </div>
    `;
    
    try {
        const url = `http://localhost:2288/detalleProductoCarrito/historial/${userId}`;
        console.log('🌐 Haciendo petición a:', url);
        
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        console.log('📡 Response status:', response.status);
        console.log('📡 Response ok:', response.ok);
        
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status} - ${response.statusText}`);
        }
        
        const result = await response.json();
        console.log('📋 Respuesta completa de la API:', result);
        
        if (result.Success) {
            comprasData = result.Data || [];
            filteredCompras = [...comprasData];
            console.log('✅ Compras cargadas exitosamente:', comprasData.length, 'compras');
            renderizarCompras();
        } else {
            console.log('❌ Error en la respuesta:', result.Mensaje);
            mostrarError('Error: ' + (result.Mensaje || 'No se pudieron cargar las compras'));
        }
        
    } catch (error) {
        console.error('💥 Error al cargar compras:', error);
        mostrarError('Error de conexión: ' + error.message + '. Verifica que el servidor esté funcionando en localhost:2288');
    }
}

// Aplicar filtros
function aplicarFiltros() {
    console.log('🔍 Aplicando filtros...');
    console.log('📊 Filtro de entrega actual:', currentEntregaFilter);
    
    filteredCompras = [...comprasData];
    console.log('📋 Compras antes del filtro:', filteredCompras.length);
    
    // Filtro por tipo de entrega
    if (currentEntregaFilter !== 'all') {
        const entregaValue = parseInt(currentEntregaFilter);
        console.log('🔢 Filtrando por tipo de entrega:', entregaValue);
        filteredCompras = filteredCompras.filter(compra => compra.tipo_entrega === entregaValue);
        console.log('📋 Compras después del filtro de entrega:', filteredCompras.length);
    }
    
    // Filtro por fecha
    const fechaDesde = document.getElementById('fechaDesde')?.value;
    const fechaHasta = document.getElementById('fechaHasta')?.value;
    
    console.log('📅 Filtros de fecha:', { fechaDesde, fechaHasta });
    
    if (fechaDesde || fechaHasta) {
        filteredCompras = filteredCompras.filter(compra => {
            const fechaCompra = new Date(compra.fecha_compra).toISOString().split('T')[0];
            
            if (fechaDesde && fechaHasta) {
                return fechaCompra >= fechaDesde && fechaCompra <= fechaHasta;
            } else if (fechaDesde) {
                return fechaCompra >= fechaDesde;
            } else if (fechaHasta) {
                return fechaCompra <= fechaHasta;
            }
            return true;
        });
        console.log('📋 Compras después del filtro de fecha:', filteredCompras.length);
    }
    
    renderizarCompras();
}

// Renderizar compras
function renderizarCompras() {
    console.log('🎨 Renderizando compras:', filteredCompras.length);
    
    const container = document.getElementById('comprasContainer');
    
    if (filteredCompras.length === 0) {
        console.log('📭 No hay compras para mostrar');
        container.innerHTML = `
            <div class="no-citas">
                <div class="no-citas-icon">
                    <i class="fas fa-shopping-bag"></i>
                </div>
                <div class="no-citas-text">No se encontraron compras</div>
                <div class="no-citas-subtext">Intenta ajustar los filtros o realiza una nueva compra</div>
            </div>
        `;
        return;
    }
    
    const comprasHTML = filteredCompras.map(compra => crearCardCompra(compra)).join('');
    container.innerHTML = `<div class="compras-grid">${comprasHTML}</div>`;
    
    console.log('✅ Compras renderizadas exitosamente');
    
    // Configurar manejo de errores de imagen después del render
    configurarImagenes();
}

// Crear card de compra
function crearCardCompra(compra) {
    const fecha = formatearFecha(compra.fecha_compra);
    const estadoTexto = obtenerEstadoTexto(compra.estado);
    const estadoClase = obtenerEstadoClase(compra.estado);
    const imagenUrl = compra.producto.imagen ? `http://localhost:2288/${compra.producto.imagen}` : null;
    const tipoEntregaClase = compra.tipo_entrega === 1 ? 'delivery' : 'sucursal';
    
    // Botón de recibo - siempre disponible para compras completadas
    const botonRecibo = compra.estado === 1 ? 
        `<button class="btn-recibo" onclick="generarReciboCompra(${compra.venta_id})" title="Ver Recibo">
            <i class="fas fa-file-alt"></i> Recibo
         </button>` : '';
    
    return `
        <div class="compra-card ${tipoEntregaClase}">
            <div class="compra-imagen-container">
                ${imagenUrl ? 
                    `<img src="${imagenUrl}" 
                         alt="${compra.producto.nombre}" 
                         class="compra-imagen"
                         onerror="this.style.display='none'; this.nextElementSibling.style.display='flex'">
                     <div class="compra-imagen-placeholder" style="display: none;">
                        <i class="fas fa-image"></i>
                     </div>` :
                    `<div class="compra-imagen-placeholder">
                        <i class="fas fa-image"></i>
                     </div>`
                }
                <div class="compra-cantidad-badge">
                    Cantidad: ${compra.producto.cantidad}
                </div>
            </div>
            
            <div class="compra-content">
                <div class="compra-header">
                    <div class="compra-venta-id">Venta #${compra.venta_id}</div>
                    <div class="compra-fecha">${fecha}</div>
                </div>
                
                <div class="compra-producto-nombre">${compra.producto.nombre}</div>
                
                <div class="compra-details">
                    <div class="compra-detail-item">
                        <i class="compra-detail-icon fas fa-tag"></i>
                        <span class="compra-detail-value">Bs. ${compra.producto.precio} c/u</span>
                    </div>
                    <div class="compra-detail-item">
                        <i class="compra-detail-icon fas fa-credit-card"></i>
                        <span class="compra-detail-value">${compra.tipo_pago_texto}</span>
                    </div>
                </div>
                
                <div class="compra-entrega-info">
                    <div class="compra-entrega-tipo">
                        <i class="compra-detail-icon fas ${compra.tipo_entrega === 1 ? 'fa-truck' : 'fa-store'}"></i>
                        <span class="compra-detail-value">${compra.tipo_entrega_texto}</span>
                    </div>
                    ${(compra.ciudad || compra.direccion) ? 
                        `<div class="compra-direccion">
                            ${compra.ciudad ? compra.ciudad : ''}${compra.ciudad && compra.direccion ? ' - ' : ''}${compra.direccion ? compra.direccion : ''}
                         </div>` : ''
                    }
                </div>
                
                <div class="compra-footer">
                    <div class="compra-total">Bs. ${compra.total}</div>
                    <div class="compra-acciones">
                        <div class="compra-estado ${estadoClase}">${estadoTexto}</div>
                        ${botonRecibo}
                    </div>
                </div>
            </div>
        </div>
    `;
}

// ==========================================
// FUNCIONES PARA RECIBOS DE COMPRAS
// ==========================================

/**
 * Genera y muestra el recibo de una compra específica usando los datos locales
 */
function generarReciboCompra(ventaId) {
    console.log('🧾 Generando recibo para venta ID:', ventaId);
    
    if (!ventaId) {
        alert('ID de venta no válido.');
        return;
    }

    // Buscar la compra en los datos locales usando venta_id
    const compra = comprasData.find(c => c.venta_id === ventaId);
    
    if (!compra) {
        alert('No se encontró la información de la compra.');
        return;
    }

    // Obtener datos del usuario actual
    const userData = obtenerDatosUsuario();
    
    mostrarModalReciboCompra(compra, userData);
}

/**
 * Muestra el modal con el recibo de la compra
 */
function mostrarModalReciboCompra(compra, userData) {
    const htmlRecibo = generarHTMLReciboCompra(compra, userData);
    
    // Verificar si el modal ya existe, si no, crearlo
    if (document.getElementById('reciboModalCompra')) {
        document.getElementById('reciboModalCompra').remove();
    }
    
    const modalHTML = `
        <div class="modal fade" id="reciboModalCompra" tabindex="-1" role="dialog" aria-labelledby="reciboModalCompraLabel" aria-hidden="true">
            <div class="modal-dialog modal-lg" role="document">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title" id="reciboModalCompraLabel">
                            <i class="fas fa-shopping-cart"></i> Recibo de Compra
                        </h5>
                        <button type="button" class="close" data-dismiss="modal" aria-label="Close">
                            <span aria-hidden="true">&times;</span>
                        </button>
                    </div>
                    <div class="modal-body" id="reciboContentCompra">
                        ${htmlRecibo}
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-dismiss="modal">
                            <i class="fas fa-times"></i> Cerrar
                        </button>
                        <button type="button" class="btn btn-primary" onclick="imprimirReciboCompra()">
                            <i class="fas fa-print"></i> Imprimir
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    
    // Mostrar el modal usando jQuery (ya que Bootstrap está disponible)
    $('#reciboModalCompra').modal('show');
}

/**
 * Genera el HTML del recibo de compra
 */
function generarHTMLReciboCompra(compra, userData) {
    const fecha = formatearFechaCompleta(compra.fecha_compra);
    
    return `
        <div class="recibo-container">
            <!-- Header del recibo -->
            <div class="text-center mb-4 pb-3 recibo-header">
                <h3 class="titulo-barberia">BRBER</h3>
                <p class="mb-1 info-contacto">Avda. Principal #123 - Santa Cruz, Bolivia</p>
                <p class="mb-1 info-contacto">Teléfono: +591 74619000 | Email: barberia2025@gmail.com</p>
                <h5 class="mt-3 numero-recibo">RECIBO DE COMPRA #${compra.venta_id}</h5>
            </div>
            
            <!-- Información del cliente y compra -->
            <div class="row mb-4">
                <div class="col-md-6">
                    <h6 class="seccion-titulo"><i class="fas fa-user"></i> Información del Cliente</h6>
                    <p><strong>Nombre:</strong> ${userData.nombreCompleto || 'Cliente'}</p>
                    <p><strong>Fecha de Compra:</strong> ${fecha}</p>
                </div>
                <div class="col-md-6 text-right">
                    <h6 class="seccion-titulo"><i class="fas fa-shopping-bag"></i> Detalles de la Compra</h6>
                    <p><strong>Tipo:</strong> Producto</p>
                    <p><strong>Estado:</strong> <span class="estado-activo">Completado</span></p>
                </div>
            </div>
            
            <!-- Tabla de productos -->
            <div class="table-responsive mb-4">
                <table class="table table-bordered tabla-recibo">
                    <thead class="tabla-header">
                        <tr>
                            <th>Producto</th>
                            <th class="text-center">Cantidad</th>
                            <th class="text-right">Precio Unit.</th>
                            <th class="text-right">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr class="fila-producto">
                            <td class="texto-tabla">${compra.producto.nombre}</td>
                            <td class="text-center texto-tabla">${compra.producto.cantidad}</td>
                            <td class="text-right texto-tabla">Bs. ${parseFloat(compra.producto.precio).toFixed(2)}</td>
                            <td class="text-right texto-tabla">Bs. ${parseFloat(compra.total).toFixed(2)}</td>
                        </tr>
                    </tbody>
                    <tfoot>
                        <tr class="tabla-footer">
                            <th colspan="3" class="text-right">TOTAL GENERAL:</th>
                            <th class="text-right">Bs. ${parseFloat(compra.total).toFixed(2)}</th>
                        </tr>
                    </tfoot>
                </table>
            </div>
            
            <!-- Información de entrega -->
            <div class="row mt-3">
                <div class="col-md-12">
                    <h6 class="seccion-titulo"><i class="fas fa-truck"></i> Información de Entrega</h6>
                    <p><strong>Tipo de Entrega:</strong> ${compra.tipo_entrega_texto}</p>
                    ${compra.ciudad ? `<p><strong>Ciudad:</strong> ${compra.ciudad}</p>` : ''}
                    ${compra.direccion ? `<p><strong>Dirección:</strong> ${compra.direccion}</p>` : ''}
                </div>
            </div>
            
            <!-- Footer del recibo -->
            <div class="text-center mt-4 pt-3 recibo-footer">
                <p class="mb-1 mensaje-gracias">¡Gracias por tu compra en BRBER!</p>
                <p class="nota-comprobante"><small>Este recibo es válido como comprobante de compra</small></p>
            </div>
        </div>
        
        <style>
            .recibo-container {
                font-family: 'Arial', sans-serif;
                padding: 20px;
                background: white;
                color: #000;
            }
            
            .titulo-barberia {
                font-weight: bold;
                margin-bottom: 10px;
                color: #cea272;
                font-size: 2.5rem;
                letter-spacing: 2px;
                margin-top: 0;
            }
            
            .recibo-header {
                border-bottom: 3px solid #cea272;
            }
            
            .info-contacto {
                color: #333;
                font-size: 0.9rem;
            }
            
            .numero-recibo {
                color: #000;
                font-weight: bold;
                background: #cea272;
                color: white;
                padding: 8px 15px;
                border-radius: 5px;
                display: inline-block;
            }
            
            .seccion-titulo {
                color: #cea272;
                border-bottom: 2px solid #cea272;
                padding-bottom: 5px;
                margin-bottom: 15px;
            }
            
            .seccion-titulo i {
                margin-right: 5px;
            }
            
            .estado-activo {
                background-color: #cea272;
                color: white;
                padding: 4px 8px;
                border-radius: 3px;
                font-size: 0.85rem;
            }
            
            .tabla-recibo {
                border: 2px solid #cea272;
                margin-bottom: 0;
            }
            
            .tabla-header {
                background-color: #cea272;
                color: white;
            }
            
            .tabla-header th {
                border-color: #cea272;
                font-weight: bold;
                padding: 12px 8px;
            }
            
            .tabla-recibo td {
                padding: 10px 8px;
                vertical-align: middle;
                border-color: #cea272;
                background-color: white;
            }
            
            .fila-producto {
                background-color: white !important;
            }
            
            .texto-tabla {
                color: #000 !important;
                background-color: white !important;
            }
            
            .tabla-footer {
                background-color: #000;
                color: white;
            }
            
            .tabla-footer th {
                border-color: #cea272;
                font-weight: bold;
                padding: 12px 8px;
            }
            
            .recibo-footer {
                border-top: 2px solid #cea272;
            }
            
            .mensaje-gracias {
                color: #cea272;
                font-weight: bold;
                font-size: 1.1rem;
            }
            
            .nota-comprobante {
                color: #666;
            }
            
            @media print {
                .modal-header, .modal-footer {
                    display: none !important;
                }
                .recibo-container {
                    padding: 0;
                }
                .titulo-barberia {
                    font-size: 2rem;
                }
            }
        </style>
    `;
}

/**
 * Función para imprimir el recibo de compra
 */
function imprimirReciboCompra() {
    const contenidoRecibo = document.getElementById('reciboContentCompra').innerHTML;
    const ventanaImpresion = window.open('', '_blank');
    
    ventanaImpresion.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Recibo de Compra</title>
            <link rel="stylesheet" href="https://stackpath.bootstrapcdn.com/bootstrap/4.5.2/css/bootstrap.min.css">
            <style>
                body { font-family: Arial, sans-serif; margin: 20px; }
                .recibo-container { max-width: 800px; margin: 0 auto; }
                @media print {
                    body { margin: 0; }
                    .recibo-container { margin: 0; padding: 20px; }
                }
            </style>
        </head>
        <body>
            ${contenidoRecibo}
        </body>
        </html>
    `);
    
    ventanaImpresion.document.close();
    ventanaImpresion.focus();
    
    setTimeout(() => {
        ventanaImpresion.print();
        ventanaImpresion.close();
    }, 250);
}

// Configurar manejo de imágenes
function configurarImagenes() {
    const imagenes = document.querySelectorAll('.compra-imagen');
    
    imagenes.forEach(img => {
        // Agregar clase de loading mientras carga
        img.classList.add('loading');
        
        img.onload = function() {
            this.classList.remove('loading');
        };
        
        img.onerror = function() {
            this.classList.remove('loading');
            this.style.display = 'none';
            const placeholder = this.nextElementSibling;
            if (placeholder && placeholder.classList.contains('compra-imagen-placeholder')) {
                placeholder.style.display = 'flex';
            }
        };
    });
}

// Obtener texto del estado
function obtenerEstadoTexto(estado) {
    switch (estado) {
        case 0:
            return 'Cancelado';
        case 1:
            return 'Completado';
        case 2:
            return 'Pendiente';
        default:
            return 'Desconocido';
    }
}

// Obtener clase CSS del estado
function obtenerEstadoClase(estado) {
    switch (estado) {
        case 0:
            return 'estado-cancelado';
        case 1:
            return 'estado-completado';
        case 2:
            return 'estado-pendiente';
        default:
            return 'estado-pendiente';
    }
}

// Formatear fecha
function formatearFecha(fechaISO) {
    try {
        const fecha = new Date(fechaISO);
        return fecha.toLocaleDateString('es-ES', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            timeZone: 'UTC'
        });
    } catch (error) {
        console.error('Error al formatear fecha:', error);
        return 'Fecha no disponible';
    }
}

// Formatear fecha completa
function formatearFechaCompleta(fechaISO) {
    try {
        const fecha = new Date(fechaISO);
        return fecha.toLocaleDateString('es-ES', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            timeZone: 'UTC'
        });
    } catch (error) {
        return 'Fecha no disponible';
    }
}

// Mostrar error
function mostrarError(mensaje) {
    console.log('❌ Mostrando error:', mensaje);
    const container = document.getElementById('comprasContainer');
    if (container) {
        container.innerHTML = `
            <div class="no-citas">
                <div class="no-citas-icon">
                    <i class="fas fa-exclamation-triangle" style="color: #dc3545;"></i>
                </div>
                <div class="no-citas-text" style="color: #dc3545;">${mensaje}</div>
                <div class="no-citas-subtext">Por favor, intenta nuevamente más tarde</div>
            </div>
        `;
    }
}

// Función para limpiar filtros (para el botón onclick)
function clearFilters() {
    console.log('🧹 Limpiando filtros...');
    
    // Resetear inputs de fecha
    const fechaDesde = document.getElementById('fechaDesde');
    const fechaHasta = document.getElementById('fechaHasta');
    if (fechaDesde) fechaDesde.value = '';
    if (fechaHasta) fechaHasta.value = '';
    
    // Resetear filtros de tipo de entrega
    document.querySelectorAll('.status-filter').forEach(f => f.classList.remove('active'));
    const allFilter = document.querySelector('.status-filter[data-entrega="all"]');
    if (allFilter) allFilter.classList.add('active');
    
    currentEntregaFilter = 'all';
    filteredCompras = [...comprasData];
    renderizarCompras();
}

// Funciones para debugging y gestión manual
function debugCompras() {
    console.log('=== DEBUG COMPRAS ===');
    console.log('Datos originales:', comprasData);
    console.log('Datos filtrados:', filteredCompras);
    console.log('Filtro actual:', currentEntregaFilter);
    console.log('Datos de usuario:', obtenerDatosUsuario());
    console.log('localStorage completo:');
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        console.log(`  ${key}: ${localStorage.getItem(key)}`);
    }
}

function recargarCompras() {
    const userData = obtenerDatosUsuario();
    if (userData.esValido) {
        cargarCompras(userData.usuario_id);
    } else {
        console.log('No hay usuario válido para recargar compras');
    }
}

// Función para cargar compras manualmente con ID específico
function cargarComprasManual(id) {
    console.log('Cargando compras manualmente para ID:', id);
    cargarCompras(id);
}

// Hacer funciones disponibles globalmente
window.clearFilters = clearFilters;
window.debugCompras = debugCompras;
window.recargarCompras = recargarCompras;
window.cargarComprasManual = cargarComprasManual;
window.generarReciboCompra = generarReciboCompra;
window.imprimirReciboCompra = imprimirReciboCompra;

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
    // Pequeño delay para asegurar que auth.js se ejecute primero
    setTimeout(inicializarPaginaCompras, 100);
});

console.log('✅ Script mis_compras.js cargado correctamente');
console.log('🔧 Funciones disponibles:');
console.log('   - debugCompras(): Ver estado actual');
console.log('   - recargarCompras(): Recargar con usuario actual');
console.log('   - cargarComprasManual(id): Cargar compras para ID específico');
console.log('   - clearFilters(): Limpiar filtros (también disponible como botón)');
    