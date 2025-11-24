// public/js/anuladas.js

let ventasAnuladas = [];
let ventasAnuladasFiltradas = [];

document.addEventListener('DOMContentLoaded', function() {
    cargarVentasAnuladas();
    
    // Event listeners para los filtros
    document.getElementById('btnFiltrar').addEventListener('click', filtrarPorFechas);
    document.getElementById('btnLimpiar').addEventListener('click', limpiarFiltros);
    
    // Event listeners para cambios en las fechas
    document.getElementById('fechaInicio').addEventListener('change', validarFechas);
    document.getElementById('fechaFin').addEventListener('change', validarFechas);
});

/**
 * Carga las ventas anuladas desde el servidor
 */
async function cargarVentasAnuladas() {
    try {
        showLoading();
        
        const response = await fetch('http://localhost:2288/venta/anuladas', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();
        
        if (data.Success) {
            ventasAnuladas = data.Data;
            ventasAnuladasFiltradas = [...ventasAnuladas];
            mostrarVentasAnuladas(ventasAnuladasFiltradas);
            
            toastr.success(data.Mensaje);
        } else {
            toastr.error(data.Mensaje || 'Error al cargar las ventas anuladas');
            mostrarMensajeVacio();
        }
        
    } catch (error) {
        console.error('Error al cargar ventas anuladas:', error);
        toastr.error('Error de conexión con el servidor');
        mostrarMensajeVacio();
    } finally {
        hideLoading();
    }
}

/**
 * Muestra las ventas anuladas en la tabla
 */
function mostrarVentasAnuladas(ventas) {
    const tbody = document.querySelector('#tblVentasAnuladas tbody');
    const mensajeVacio = document.getElementById('mensajeVacio');
    
    // Limpiar contenido anterior
    tbody.innerHTML = '';
    
    if (!ventas || ventas.length === 0) {
        mostrarMensajeVacio();
        return;
    }
    
    // Ocultar mensaje vacío
    mensajeVacio.style.display = 'none';
    
    ventas.forEach((venta, index) => {
        const fila = document.createElement('tr');
        fila.className = 'venta-anulada';
        
        const fechaFormateada = formatearFecha(venta.fecha_venta);
        const nombreCompleto = `${venta.cliente_nombre || 'Sin nombre'} ${venta.cliente_apellido || ''}`.trim();
        const totalFormateado = formatearMoneda(venta.total);
        
        fila.innerHTML = `
            <td>${index + 1}</td>
            <td>${fechaFormateada}</td>
            <td>${nombreCompleto}</td>
            <td>
                <span class="badge badge-dark">${venta.tipo_venta}</span>
            </td>
            <td>${venta.descripcion_venta || 'Sin descripción'}</td>
            <td style="text-align: right;">${totalFormateado}</td>
            <td style="text-align: center;">
                <span class="badge-anulado">
                    <i class="mdi mdi-cancel"></i> ANULADA
                </span>
            </td>
        `;
        
        tbody.appendChild(fila);
    });
}

/**
 * Muestra mensaje cuando no hay ventas anuladas
 */
function mostrarMensajeVacio() {
    const tbody = document.querySelector('#tblVentasAnuladas tbody');
    const mensajeVacio = document.getElementById('mensajeVacio');
    
    tbody.innerHTML = '';
    mensajeVacio.style.display = 'block';
}

/**
 * Filtra las ventas anuladas por rango de fechas
 */
function filtrarPorFechas() {
    const fechaInicio = document.getElementById('fechaInicio').value;
    const fechaFin = document.getElementById('fechaFin').value;
    
    if (!fechaInicio && !fechaFin) {
        toastr.warning('Selecciona al menos una fecha para filtrar');
        return;
    }
    
    if (fechaInicio && fechaFin && fechaInicio > fechaFin) {
        toastr.error('La fecha de inicio no puede ser mayor a la fecha fin');
        return;
    }
    
    let ventasFiltradas = [...ventasAnuladas];
    
    if (fechaInicio) {
        ventasFiltradas = ventasFiltradas.filter(venta => {
            const fechaVenta = new Date(venta.fecha_venta).toISOString().split('T')[0];
            return fechaVenta >= fechaInicio;
        });
    }
    
    if (fechaFin) {
        ventasFiltradas = ventasFiltradas.filter(venta => {
            const fechaVenta = new Date(venta.fecha_venta).toISOString().split('T')[0];
            return fechaVenta <= fechaFin;
        });
    }
    
    ventasAnuladasFiltradas = ventasFiltradas;
    mostrarVentasAnuladas(ventasAnuladasFiltradas);
    
    const mensaje = ventasFiltradas.length > 0 
        ? `Se encontraron ${ventasFiltradas.length} ventas anuladas en el período seleccionado`
        : 'No se encontraron ventas anuladas en el período seleccionado';
    
    toastr.info(mensaje);
}

/**
 * Limpia los filtros y muestra todas las ventas anuladas
 */
function limpiarFiltros() {
    document.getElementById('fechaInicio').value = '';
    document.getElementById('fechaFin').value = '';
    
    ventasAnuladasFiltradas = [...ventasAnuladas];
    mostrarVentasAnuladas(ventasAnuladasFiltradas);
    
    toastr.info('Filtros limpiados. Mostrando todas las ventas anuladas');
}

/**
 * Valida que las fechas sean coherentes
 */
function validarFechas() {
    const fechaInicio = document.getElementById('fechaInicio').value;
    const fechaFin = document.getElementById('fechaFin').value;
    
    if (fechaInicio && fechaFin && fechaInicio > fechaFin) {
        toastr.warning('La fecha de inicio no puede ser mayor a la fecha fin');
        document.getElementById('fechaFin').value = '';
    }
}

/**
 * Formatea una fecha para mostrar en la tabla (formato DD/MM/AAAA)
 */
function formatearFecha(fecha) {
    try {
        const fechaObj = new Date(fecha);
        const dia = fechaObj.getDate().toString().padStart(2, '0');
        const mes = (fechaObj.getMonth() + 1).toString().padStart(2, '0');
        const año = fechaObj.getFullYear();
        const horas = fechaObj.getHours().toString().padStart(2, '0');
        const minutos = fechaObj.getMinutes().toString().padStart(2, '0');
        
        return `${dia}/${mes}/${año}, ${horas}:${minutos}`;
    } catch (error) {
        return 'Fecha inválida';
    }
}

/**
 * Formatea un número como moneda
 */
function formatearMoneda(cantidad) {
    try {
        return parseFloat(cantidad).toFixed(2);
    } catch (error) {
        return '0.00';
    }
}

/**
 * Muestra un indicador de carga
 */
function showLoading() {
    // Si no tienes un spinner global, puedes usar toastr
    toastr.info('Cargando ventas anuladas...', '', { 
        timeOut: 0, 
        extendedTimeOut: 0,
        closeButton: false 
    });
}

/**
 * Oculta el indicador de carga
 */
function hideLoading() {
    // Limpiar toastr
    toastr.clear();
}