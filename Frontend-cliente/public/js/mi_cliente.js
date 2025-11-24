// ==========================================
// SCRIPT PARA PÁGINA DE MIS CITAS
// Compatible con auth.js localStorage format
// ==========================================

console.log('🚀 Cargando script mi_cliente.js...');

// Variables globales para esta página
let citasData = [];
let filteredCitas = [];
let currentStatusFilter = 'all';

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
function inicializarPaginaCitas() {
    console.log('📄 DOM cargado, iniciando aplicación de citas...');
    
    // Verificar que estamos en la página correcta
    const citasContainer = document.getElementById('citasContainer');
    if (!citasContainer) {
        console.log('⚠️ No estamos en la página de citas, saliendo...');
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
        
        alert('Debes iniciar sesión como cliente para ver tus citas');
        window.location.href = 'login.html';
        return;
    }
    
    console.log('✅ Usuario cliente autenticado, ID:', userData.usuario_id);
    
    // Configurar event listeners
    setupEventListeners();
    
    // Cargar citas
    cargarCitas(userData.usuario_id);
}

// Configurar event listeners
function setupEventListeners() {
    console.log('🔧 Configurando event listeners...');
    
    // Filtros de estado
    document.querySelectorAll('.status-filter').forEach(filter => {
        filter.addEventListener('click', function(e) {
            e.preventDefault();
            console.log('📊 Filtro clickeado:', this.dataset.status);
            
            // Remover active de todos
            document.querySelectorAll('.status-filter').forEach(f => f.classList.remove('active'));
            // Agregar active al clickeado
            this.classList.add('active');
            
            currentStatusFilter = this.dataset.status;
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

// Cargar citas desde la API
async function cargarCitas(userId) {
    console.log('🔄 Cargando citas para usuario:', userId);
    
    const container = document.getElementById('citasContainer');
    
    // Mostrar loading
    container.innerHTML = `
        <div class="loading">
            <div class="loading-spinner"></div>
            <p>Cargando tus citas...</p>
        </div>
    `;
    
    try {
        const url = `http://localhost:2288/cita/cliente/${userId}`;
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
            citasData = result.Data || [];
            filteredCitas = [...citasData];
            console.log('✅ Citas cargadas exitosamente:', citasData.length, 'citas');
            renderizarCitas();
        } else {
            console.log('❌ Error en la respuesta:', result.Mensaje);
            mostrarError('Error: ' + (result.Mensaje || 'No se pudieron cargar las citas'));
        }
        
    } catch (error) {
        console.error('💥 Error al cargar citas:', error);
        mostrarError('Error de conexión: ' + error.message + '. Verifica que el servidor esté funcionando en localhost:2288');
    }
}

// Aplicar filtros
function aplicarFiltros() {
    console.log('🔍 Aplicando filtros...');
    console.log('📊 Filtro de estado actual:', currentStatusFilter);
    
    filteredCitas = [...citasData];
    console.log('📋 Citas antes del filtro:', filteredCitas.length);
    
    // Filtro por estado
    if (currentStatusFilter !== 'all') {
        const statusValue = parseInt(currentStatusFilter);
        console.log('🔢 Filtrando por estado:', statusValue);
        filteredCitas = filteredCitas.filter(cita => cita.estado === statusValue);
        console.log('📋 Citas después del filtro de estado:', filteredCitas.length);
    }
    
    // Filtro por fecha
    const fechaDesde = document.getElementById('fechaDesde')?.value;
    const fechaHasta = document.getElementById('fechaHasta')?.value;
    
    console.log('📅 Filtros de fecha:', { fechaDesde, fechaHasta });
    
    if (fechaDesde || fechaHasta) {
        filteredCitas = filteredCitas.filter(cita => {
            const fechaCita = new Date(cita.date).toISOString().split('T')[0];
            
            if (fechaDesde && fechaHasta) {
                return fechaCita >= fechaDesde && fechaCita <= fechaHasta;
            } else if (fechaDesde) {
                return fechaCita >= fechaDesde;
            } else if (fechaHasta) {
                return fechaCita <= fechaHasta;
            }
            return true;
        });
        console.log('📋 Citas después del filtro de fecha:', filteredCitas.length);
    }
    
    renderizarCitas();
}

// Renderizar citas
function renderizarCitas() {
    console.log('🎨 Renderizando citas:', filteredCitas.length);
    
    const container = document.getElementById('citasContainer');
    
    if (filteredCitas.length === 0) {
        console.log('📭 No hay citas para mostrar');
        container.innerHTML = `
            <div class="no-citas">
                <div class="no-citas-icon">
                    <i class="fas fa-calendar-times"></i>
                </div>
                <div class="no-citas-text">No se encontraron citas</div>
                <div class="no-citas-subtext">Intenta ajustar los filtros o programa una nueva cita</div>
            </div>
        `;
        return;
    }
    
    const citasHTML = filteredCitas.map(cita => crearCardCita(cita)).join('');
    container.innerHTML = `<div class="citas-grid">${citasHTML}</div>`;
    
    console.log('✅ Citas renderizadas exitosamente');
}

// Crear card de cita
function crearCardCita(cita) {
    const fecha = formatearFecha(cita.date);
    const hora = formatearHora(cita.hora);
    
    // Estado de la cita
    let estadoTexto;
    if (cita.estado === 0) {
        estadoTexto = 'Completada';
    } else if (cita.estado === -1) {
        estadoTexto = 'Cancelada';
    } else {
        estadoTexto = 'Pendiente';
    }
    
    const estado = cita.estado === 0 ? 'completada' : (cita.estado === -1 ? 'cancelada' : 'pendiente');
    const tipoTexto = cita.tipo_cita === 'paquete' ? 'Paquete' : 'Servicio';
    const nombreServicio = cita.tipo_cita === 'paquete' ? cita.paquete_nombre : cita.servicio_nombre;
    
    // Solo mostrar botón de recibo para citas completadas
    const botonRecibo = cita.estado === 0 ? 
        `<button class="btn-recibo" onclick="generarReciboCita(${cita.cita_id})" title="Ver Recibo">
            <i class="fas fa-file-alt"></i> Recibo
         </button>` : '';
    
    return `
        <div class="cita-card">
            <div class="cita-header">
                <div class="cita-tipo">${tipoTexto}</div>
                <div class="cita-estado estado-${estado}">${estadoTexto}</div>
            </div>
            
            <div class="cita-servicio">${nombreServicio || 'Servicio no disponible'}</div>
            
            <div class="cita-details">
                <div class="detail-item">
                    <i class="detail-icon fas fa-calendar"></i>
                    <span class="detail-value">${fecha}</span>
                </div>
                <div class="detail-item">
                    <i class="detail-icon fas fa-clock"></i>
                    <span class="detail-value">${hora}</span>
                </div>
                <div class="detail-item">
                    <i class="detail-icon fas fa-hourglass-half"></i>
                    <span class="detail-value">${cita.duracion_total}</span>
                </div>
                <div class="detail-item">
                    <i class="detail-icon fas fa-list"></i>
                    <span class="detail-value">${cita.total_servicios} servicio(s)</span>
                </div>
            </div>
            
            <div class="cita-footer">
                <div class="cita-total">Bs. ${cita.total}</div>
                ${botonRecibo}
            </div>
        </div>
    `;
}


// ==========================================
// FUNCIONES PARA RECIBOS DE CITAS
// ==========================================

/**
 * Genera y muestra el recibo de una cita específica
 */
function generarReciboCita(citaId) {
    console.log('🧾 Generando recibo para cita ID:', citaId);
    
    if (!citaId) {
        alert('ID de cita no válido.');
        return;
    }

    // Buscar la cita en los datos locales
    const cita = citasData.find(c => c.cita_id === citaId);
    
    if (!cita) {
        alert('No se encontró la información de la cita.');
        return;
    }

    // Verificar que la cita esté completada
    if (cita.estado !== 0) {
        alert('Solo se pueden generar recibos para citas completadas.');
        return;
    }

    mostrarModalReciboCita(cita);
}

/**
 * Muestra el modal con el recibo de la cita
 */
function mostrarModalReciboCita(cita) {
    const htmlRecibo = generarHTMLReciboCita(cita);
    
    // Verificar si el modal ya existe, si no, crearlo
    if (document.getElementById('reciboModalCita')) {
        document.getElementById('reciboModalCita').remove();
    }
    
    const modalHTML = `
        <div class="modal fade" id="reciboModalCita" tabindex="-1" role="dialog" aria-labelledby="reciboModalCitaLabel" aria-hidden="true">
            <div class="modal-dialog modal-lg" role="document">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title" id="reciboModalCitaLabel">
                            <i class="fas fa-receipt"></i> Comprobante de Cita
                        </h5>
                        <button type="button" class="close" data-dismiss="modal" aria-label="Close">
                            <span aria-hidden="true">&times;</span>
                        </button>
                    </div>
                    <div class="modal-body" id="reciboContentCita">
                        ${htmlRecibo}
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-dismiss="modal">
                            <i class="fas fa-times"></i> Cerrar
                        </button>
                        <button type="button" class="btn btn-primary" onclick="imprimirReciboCita()">
                            <i class="fas fa-print"></i> Imprimir
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    
    // Mostrar el modal usando jQuery (ya que Bootstrap está disponible)
    $('#reciboModalCita').modal('show');
}

/**
 * Genera el HTML del recibo de cita
 */
function generarHTMLReciboCita(cita) {
    const fecha = formatearFechaCompleta(cita.date);
    const hora = formatearHora(cita.hora);
    const tipoTexto = cita.tipo_cita === 'paquete' ? 'Paquete' : 'Servicio';
    const nombreServicio = cita.tipo_cita === 'paquete' ? cita.paquete_nombre : cita.servicio_nombre;
    
    // Procesar servicios incluidos
    const serviciosIncluidos = cita.servicios_nombres ? cita.servicios_nombres.split(', ') : [nombreServicio];
    
    const serviciosHTML = serviciosIncluidos.map(servicio => `
        <tr class="fila-servicio">
            <td class="texto-tabla">${servicio}</td>
            <td class="text-center texto-tabla">1</td>
            <td class="text-right texto-tabla">Incluido</td>
            <td class="text-right texto-tabla">Incluido</td>
        </tr>
    `).join('');
    
    return `
        <div class="recibo-container">
            <!-- Header del recibo -->
            <div class="text-center mb-4 pb-3 recibo-header">
                <h3 class="titulo-barberia">BRBER</h3>
                <p class="mb-1 info-contacto">Avda. Principal #123 - Santa Cruz, Bolivia</p>
                <p class="mb-1 info-contacto">Teléfono: +591 74619000 | Email: barberia2025@gmail.com</p>
                <h5 class="mt-3 numero-recibo">COMPROBANTE DE CITA #${cita.cita_id}</h5>
            </div>
            
            <!-- Información del cliente y cita -->
            <div class="row mb-4">
                <div class="col-md-6">
                    <h6 class="seccion-titulo"><i class="fas fa-user"></i> Información del Cliente</h6>
                    <p><strong>Nombre:</strong> ${cita.cliente_nombre} ${cita.cliente_apellido}</p>
                    <p><strong>Email:</strong> ${cita.cliente_email}</p>
                </div>
                <div class="col-md-6 text-right">
                    <h6 class="seccion-titulo"><i class="fas fa-calendar-check"></i> Detalles de la Cita</h6>
                    <p><strong>Fecha:</strong> ${fecha}</p>
                    <p><strong>Hora:</strong> ${hora}</p>
                    <p><strong>Duración:</strong> ${cita.duracion_total}</p>
                    <p><strong>Estado:</strong> <span class="estado-activo">Completada</span></p>
                </div>
            </div>
            
            <!-- Información del servicio -->
            <div class="mb-4">
                <h6 class="seccion-titulo"><i class="fas fa-cut"></i> ${tipoTexto} Realizado</h6>
                <div class="servicio-principal">
                    <h5 class="nombre-servicio">${nombreServicio}</h5>
                    ${cita.tipo_cita === 'paquete' ? `
                        <p class="servicios-incluidos">
                            <strong>Servicios incluidos:</strong> ${cita.servicios_nombres}
                        </p>
                    ` : ''}
                </div>
            </div>
            
            <!-- Tabla de servicios detallada -->
            <div class="table-responsive mb-4">
                <table class="table table-bordered tabla-recibo">
                    <thead class="tabla-header">
                        <tr>
                            <th>Servicio</th>
                            <th class="text-center">Cantidad</th>
                            <th class="text-right">Precio Unit.</th>
                            <th class="text-right">Subtotal</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${serviciosHTML}
                    </tbody>
                    <tfoot>
                        <tr class="tabla-footer">
                            <th colspan="3" class="text-right">TOTAL GENERAL:</th>
                            <th class="text-right">Bs. ${parseFloat(cita.total).toFixed(2)}</th>
                        </tr>
                    </tfoot>
                </table>
            </div>
            
            <!-- Información adicional -->
            <div class="row mt-3">
                <div class="col-md-12">
                    <h6 class="seccion-titulo"><i class="fas fa-info-circle"></i> Información del Servicio</h6>
                    <p><strong>Tipo:</strong> ${tipoTexto}</p>
                    <p><strong>Total de servicios:</strong> ${cita.total_servicios}</p>
                    <p><strong>Duración total:</strong> ${cita.duracion_total}</p>
                </div>
            </div>
            
            <!-- Footer del recibo -->
            <div class="text-center mt-4 pt-3 recibo-footer">
                <p class="mb-1 mensaje-gracias">¡Gracias por confiar en BRBER!</p>
                <p class="nota-comprobante"><small>Este comprobante certifica la realización del servicio</small></p>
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
            
            .servicio-principal {
                background-color: #f8f9fa;
                padding: 15px;
                border-left: 4px solid #cea272;
                border-radius: 5px;
            }
            
            .nombre-servicio {
                color: #cea272;
                font-weight: bold;
                margin-bottom: 10px;
            }
            
            .servicios-incluidos {
                color: #666;
                margin-bottom: 0;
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
            
            .fila-servicio {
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
 * Función para imprimir el recibo de cita
 */
function imprimirReciboCita() {
    const contenidoRecibo = document.getElementById('reciboContentCita').innerHTML;
    const ventanaImpresion = window.open('', '_blank');
    
    ventanaImpresion.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Comprobante de Cita</title>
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

// Formatear hora
function formatearHora(hora) {
    try {
        const [horas, minutos] = hora.split(':');
        const horaNum = parseInt(horas);
        const periodo = horaNum >= 12 ? 'PM' : 'AM';
        const hora12 = horaNum === 0 ? 12 : horaNum > 12 ? horaNum - 12 : horaNum;
        return `${hora12}:${minutos} ${periodo}`;
    } catch (error) {
        console.error('Error al formatear hora:', error);
        return 'Hora no disponible';
    }
}

// Mostrar error
function mostrarError(mensaje) {
    console.log('❌ Mostrando error:', mensaje);
    const container = document.getElementById('citasContainer');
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
    
    // Resetear filtros de estado
    document.querySelectorAll('.status-filter').forEach(f => f.classList.remove('active'));
    const allFilter = document.querySelector('.status-filter[data-status="all"]');
    if (allFilter) allFilter.classList.add('active');
    
    currentStatusFilter = 'all';
    filteredCitas = [...citasData];
    renderizarCitas();
}

// Funciones para debugging y gestión manual
function debugCitas() {
    console.log('=== DEBUG CITAS ===');
    console.log('Datos originales:', citasData);
    console.log('Datos filtrados:', filteredCitas);
    console.log('Filtro actual:', currentStatusFilter);
    console.log('Datos de usuario:', obtenerDatosUsuario());
    console.log('localStorage completo:');
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        console.log(`  ${key}: ${localStorage.getItem(key)}`);
    }
}

function recargarCitas() {
    const userData = obtenerDatosUsuario();
    if (userData.esValido) {
        cargarCitas(userData.usuario_id);
    } else {
        console.log('No hay usuario válido para recargar citas');
    }
}

// Función para cargar citas manualmente con ID específico
function cargarCitasManual(id) {
    console.log('Cargando citas manualmente para ID:', id);
    cargarCitas(id);
}

// Hacer funciones disponibles globalmente
window.clearFilters = clearFilters;
window.debugCitas = debugCitas;
window.recargarCitas = recargarCitas;
window.cargarCitasManual = cargarCitasManual;
window.generarReciboCita = generarReciboCita;
window.imprimirReciboCita = imprimirReciboCita;

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
    // Pequeño delay para asegurar que auth.js se ejecute primero
    setTimeout(inicializarPaginaCitas, 100);
});

console.log('✅ Script mi_cliente.js cargado correctamente');
console.log('🔧 Funciones disponibles:');
console.log('   - debugCitas(): Ver estado actual');
console.log('   - recargarCitas(): Recargar con usuario actual');
console.log('   - cargarCitasManual(id): Cargar citas para ID específico');