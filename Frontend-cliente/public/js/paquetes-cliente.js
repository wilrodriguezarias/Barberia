// paquetes-cliente.js
var _paquetesCliente = [];

function cargarPaquetes() {
    const url = 'http://localhost:2288/paquete/obtenerPaquetes';

    mostrarCargandoPaquetes(true);

    $.ajax({
        url: url,
        type: 'GET',
        dataType: 'json',
        success: function(response) {
            mostrarCargandoPaquetes(false);
            if (response.Success) {
                _paquetesCliente = response.Data;
                renderizarPaquetes(_paquetesCliente);
                console.log('Paquetes cargados:', _paquetesCliente.length);
            } else {
                console.error('Error del servidor:', response.Mensaje);
                mostrarErrorPaquetes('Error al cargar paquetes: ' + response.Mensaje);
            }
        },
        error: function(xhr, status, error) {
            mostrarCargandoPaquetes(false);
            console.error('Error AJAX:', error);
            mostrarErrorPaquetes('Error de conexión al cargar paquetes');
        }
    });
}

function renderizarPaquetes(paquetes) {
    const contenedor = $('#paquetes-container');

    if (!contenedor.length) {
        console.error('Contenedor #paquetes-container no encontrado');
        return;
    }

    contenedor.empty();

    if (paquetes.length === 0) {
        mostrarMensajeVacioPaquetes();
        return;
    }

    paquetes.forEach(function(paquete) {
        const paqueteHTML = crearTarjetaPaqueteConCarrusel(paquete);
        contenedor.append(paqueteHTML);
    });

    // Inicializar los carruseles después de crear el HTML
    setTimeout(function() {
        $('.carousel').carousel({
            interval: 3000, // Cambio automático cada 3 segundos
            pause: 'hover'  // Pausar al hacer hover
        });
    }, 100);
}

function crearTarjetaPaqueteConCarrusel(paquete) {
    const imagenes = (paquete.servicios_imagenes || '').split(',').filter(img => img.trim() !== '');
    const carouselId = `carouselPaquete${paquete.paquete_id}`;
    const precio = parseFloat(paquete.precio_paquete || 0).toFixed(2);
    const servicios = paquete.servicios_nombres || 'Sin servicios listados';
    
    // Si no hay imágenes, usar imagen por defecto
    if (imagenes.length === 0) {
        imagenes.push('assets/img/gallery/service-default.jpg');
    }
    
    // Crear indicadores del carrusel
    const indicadores = imagenes.map((_, index) => `
        <li data-target="#${carouselId}" data-slide-to="${index}" ${index === 0 ? 'class="active"' : ''}></li>
    `).join('');

    // Crear items del carrusel
    const items = imagenes.map((url, index) => `
        <div class="carousel-item ${index === 0 ? 'active' : ''}">
            <img class="d-block w-100" src="${url.trim()}" alt="Imagen ${index + 1}" 
                 onerror="this.src='assets/img/gallery/service-default.jpg'"
                 style="width: 100%; height: 200px; object-fit: cover;">
        </div>
    `).join('');

    return `
        <div class="col-xl-4 col-lg-4 col-md-6 col-sm-6 mb-4">
            <div class="paquete-card">
                <div class="carousel-container">
                    <div id="${carouselId}" class="carousel slide" data-ride="carousel" data-interval="3000">
                        ${imagenes.length > 1 ? `<ol class="carousel-indicators">${indicadores}</ol>` : ''}
                        <div class="carousel-inner">
                            ${items}
                        </div>
                        ${imagenes.length > 1 ? `
                            <a class="carousel-control-prev" href="#${carouselId}" role="button" data-slide="prev">
                                <span class="carousel-control-prev-icon" aria-hidden="true"></span>
                                <span class="sr-only">Anterior</span>
                            </a>
                            <a class="carousel-control-next" href="#${carouselId}" role="button" data-slide="next">
                                <span class="carousel-control-next-icon" aria-hidden="true"></span>
                                <span class="sr-only">Siguiente</span>
                            </a>
                        ` : ''}
                    </div>
                </div>
                <div class="text-center">
                    <h4><a href="#" style="color: #333; text-decoration: none;">${paquete.nombre_paquete}</a></h4>
                    <p><strong>Incluye:</strong> ${servicios}</p>
                    <p style="font-size: 18px; color: #d19f68; font-weight: bold; margin: 15px 0;">
                        Bs. ${precio}
                    </p>
                    <button class="btn-reservar" onclick="abrirModalReserva('${paquete.paquete_id}', '${paquete.nombre_paquete}', '${precio}')">
                        Reservar Ahora
                    </button>
                </div>
            </div>
        </div>
    `;
}

function mostrarCargandoPaquetes(mostrar) {
    const contenedor = $('#paquetes-container');
    if (mostrar) {
        contenedor.html(`
            <div class="col-12 text-center">
                <div class="services-caption text-center mb-30">
                    <div class="service-icon">
                        <i class="fas fa-spinner fa-spin fa-3x" style="color: #d19f68;"></i>
                    </div>
                    <div class="service-cap">
                        <h4>Cargando paquetes...</h4>
                        <p>Por favor espera un momento</p>
                    </div>
                </div>
            </div>
        `);
    }
}

function mostrarMensajeVacioPaquetes() {
    const contenedor = $('#paquetes-container');
    contenedor.html(`
        <div class="col-12 text-center">
            <div class="services-caption text-center mb-30">
                <div class="service-icon">
                    <i class="fas fa-box-open fa-3x" style="color: #ccc;"></i>
                </div>
                <div class="service-cap">
                    <h4>No hay paquetes disponibles</h4>
                    <p>Vuelve pronto para ver nuestros paquetes</p>
                </div>
            </div>
        </div>
    `);
}

function mostrarErrorPaquetes(mensaje) {
    const contenedor = $('#paquetes-container');
    contenedor.html(`
        <div class="col-12 text-center">
            <div class="services-caption text-center mb-30">
                <div class="service-icon">
                    <i class="fas fa-exclamation-triangle fa-3x" style="color: #dc3545;"></i>
                </div>
                <div class="service-cap">
                    <h4>Error al cargar paquetes</h4>
                    <p>${mensaje}</p>
                    <button class="btn-reservar" onclick="cargarPaquetes()">Reintentar</button>
                </div>
            </div>
        </div>
    `);
}

function abrirModalReserva(paqueteId, nombre, precio) {
    // Aquí puedes implementar la lógica para abrir el modal de reserva
    console.log('Abrir modal para paquete:', paqueteId, nombre, precio);
    
    // Rellenar los campos del modal con la información del paquete
    $('#nombreServicio').val(nombre);
    $('#precioServicio').val(`Bs. ${precio}`);
    $('#duracionServicio').val('Variable según servicios'); // O puedes calcularlo
    
    // Mostrar el modal (asumiendo que tienes la función)
    if (typeof openModal === 'function') {
        openModal();
    } else {
        $('#reservaModal').show();
    }
}

// Función auxiliar para manejar errores de imágenes
function handleImageError(img) {
    img.src = 'assets/img/gallery/service-default.jpg';
}

// Función para pausar/reanudar carrusel al hacer hover
function setupCarouselHover() {
    $(document).on('mouseenter', '.carousel', function() {
        $(this).carousel('pause');
    });
    
    $(document).on('mouseleave', '.carousel', function() {
        $(this).carousel('cycle');
    });
}

// Inicializar cuando el documento esté listo
$(document).ready(function() {
    cargarPaquetes();
    setupCarouselHover();
    
    // Configurar actualización automática cada 30 segundos (opcional)
    // setInterval(cargarPaquetes, 30000);
});