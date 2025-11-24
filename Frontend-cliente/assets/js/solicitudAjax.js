// solicitudAjax.js - Funciones para manejo de peticiones AJAX

// Configuración de la URL del backend
// Cambia esta URL por la de tu servidor backend
const BACKEND_URL = 'http://localhost:2288/'; // Ajusta según tu configuración

// Función para obtener la URL del backend
function getUrlBackend() {
    return BACKEND_URL;
}

// Función principal para realizar peticiones AJAX
function solicitudAjax(solicitudUrl, onSuccess, data, tipoDato, tipo) {
    $.ajax({
        type: tipo,
        datatype: tipoDato,
        traditional: false,
        url: getUrlBackend() + solicitudUrl,
        data: data,
        success: function (responseText) {
            if (onSuccess)
                onSuccess(responseText);
        },
        error: function (xhr, status, error) {
            console.error('Error en petición AJAX:');
            console.error('URL:', getUrlBackend() + solicitudUrl);
            console.error('Status:', status);
            console.error('Error:', error);
            console.error('Response:', xhr.responseText);
            
            // Opcional: Mostrar error al usuario
            if (typeof showError === 'function') {
                showError('Error de conexión. Por favor intente más tarde.');
            } else {
                alert('Error de conexión. Por favor intente más tarde.');
            }
        }
    });
}

// Función alternativa usando fetch (más moderna)
async function solicitudFetch(solicitudUrl, onSuccess, data, tipoDato, tipo) {
    try {
        const config = {
            method: tipo,
            headers: {
                'Content-Type': 'application/json',
            }
        };
        
        // Si no es GET, agregar body
        if (tipo !== 'GET' && data) {
            config.body = JSON.stringify(data);
        }
        
        const response = await fetch(getUrlBackend() + solicitudUrl, config);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const responseText = await response.json();
        
        if (onSuccess) {
            onSuccess(responseText);
        }
        
    } catch (error) {
        console.error('Error en petición Fetch:');
        console.error('URL:', getUrlBackend() + solicitudUrl);
        console.error('Error:', error);
        
        // Opcional: Mostrar error al usuario
        if (typeof showError === 'function') {
            showError('Error de conexión. Por favor intente más tarde.');
        } else {
            alert('Error de conexión. Por favor intente más tarde.');
        }
    }
}

// Función para cambiar la URL del backend dinámicamente
function setUrlBackend(nuevaUrl) {
    BACKEND_URL = nuevaUrl;
    console.log('Nueva URL del backend:', BACKEND_URL);
}

// Función de utilidad para logging de peticiones
function logRequest(url, data, tipo) {
    console.log('=== PETICIÓN AJAX ===');
    console.log('URL:', getUrlBackend() + url);
    console.log('Tipo:', tipo);
    console.log('Datos:', data);
}

// Función mejorada con logging opcional
function solicitudAjaxConLog(solicitudUrl, onSuccess, data, tipoDato, tipo, debug = false) {
    if (debug) {
        logRequest(solicitudUrl, data, tipo);
    }
    
    $.ajax({
        type: tipo,
        datatype: tipoDato,
        traditional: false,
        url: getUrlBackend() + solicitudUrl,
        data: data,
        success: function (responseText) {
            if (debug) {
                console.log('=== RESPUESTA EXITOSA ===');
                console.log('Response:', responseText);
            }
            if (onSuccess)
                onSuccess(responseText);
        },
        error: function (xhr, status, error) {
            console.error('=== ERROR EN PETICIÓN ===');
            console.error('URL:', getUrlBackend() + solicitudUrl);
            console.error('Status:', status);
            console.error('Error:', error);
            console.error('Response Text:', xhr.responseText);
            console.error('XHR Object:', xhr);
            
            // Opcional: Mostrar error al usuario
            if (typeof showError === 'function') {
                showError('Error de conexión. Por favor intente más tarde.');
            } else {
                alert('Error de conexión. Por favor intente más tarde.');
            }
        }
    });
}