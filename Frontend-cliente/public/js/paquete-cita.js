document.addEventListener('DOMContentLoaded', function() {
    
    // --- Variables globales ---
    const modal = document.getElementById('reservaModal');
    const form = document.getElementById('reservaForm');
    const fechaInput = document.getElementById('fechaReserva');
    const horaInput = document.getElementById('horaReserva');
    const formContainer = document.getElementById('formContainer');
    const successMessage = document.getElementById('successMessage');
    const selectedTimeDisplay = document.getElementById('selectedTime');
    const submitBtn = document.getElementById('submitBtn');
    
    // Variables para el time picker y paquete seleccionado
    let selectedHour = null;
    let selectedMinute = null;
    let paqueteSeleccionado = null;
    
    // URL base de la API
    const API_BASE_URL = 'http://localhost:2288';

    // --- Inicializar Time Picker ---
    function initTimePicker() {
        const horaOptions = document.getElementById('horaOptions');
        const minutoOptions = document.getElementById('minutoOptions');
        
        if (horaOptions) horaOptions.innerHTML = '';
        
        // Generar opciones de hora (09-21)
        for (let i = 9; i <= 21; i++) {
            const hourDiv = document.createElement('div');
            hourDiv.className = 'time-option';
            hourDiv.dataset.value = i.toString().padStart(2, '0');
            hourDiv.textContent = i.toString().padStart(2, '0');
            if (horaOptions) horaOptions.appendChild(hourDiv);
        }
        
        if (horaOptions) {
            horaOptions.addEventListener('click', function(e) {
                if (e.target.classList.contains('time-option')) {
                    horaOptions.querySelectorAll('.time-option').forEach(opt => opt.classList.remove('selected'));
                    e.target.classList.add('selected');
                    selectedHour = e.target.dataset.value;
                    if (selectedMinute !== null && fechaInput && fechaInput.value && paqueteSeleccionado) {
                        verificarDisponibilidadPaquete();
                    }
                    updateTimeDisplay();
                    ocultarError(horaInput, 'horaError');
                }
            });
        }
        
        if (minutoOptions) {
            minutoOptions.addEventListener('click', function(e) {
                if (e.target.classList.contains('time-option')) {
                    minutoOptions.querySelectorAll('.time-option').forEach(opt => opt.classList.remove('selected'));
                    e.target.classList.add('selected');
                    selectedMinute = e.target.dataset.value;
                    if (selectedHour && fechaInput && fechaInput.value && paqueteSeleccionado) {
                        verificarDisponibilidadPaquete();
                    }
                    updateTimeDisplay();
                    ocultarError(horaInput, 'horaError');
                }
            });
        }
    }
    
    function updateTimeDisplay() {
        if (selectedHour && selectedMinute !== null) {
            const timeValue = `${selectedHour}:${selectedMinute}`; // Formato HH:MM sin segundos
            if (horaInput) horaInput.value = timeValue;
            if (selectedTimeDisplay) {
                selectedTimeDisplay.textContent = formatearHora(timeValue);
                selectedTimeDisplay.classList.add('has-value');
            }
        } else if (selectedHour) {
            if (selectedTimeDisplay) {
                selectedTimeDisplay.textContent = `${selectedHour}:-- (Selecciona minutos)`;
                selectedTimeDisplay.classList.remove('has-value');
            }
        } else {
            if (selectedTimeDisplay) {
                selectedTimeDisplay.textContent = 'Selecciona una hora';
                selectedTimeDisplay.classList.remove('has-value');
            }
            if (horaInput) horaInput.value = '';
        }
    }
    
    function resetTimePicker() {
        selectedHour = null;
        selectedMinute = null;
        document.querySelectorAll('.time-option.selected').forEach(opt => opt.classList.remove('selected'));
        updateTimeDisplay();
    }

    // --- Verificar disponibilidad para paquetes ---
    function verificarDisponibilidadPaquete() {
        if (!fechaInput || !fechaInput.value || !selectedHour || selectedMinute === null || !paqueteSeleccionado) return;
        
        const fecha = fechaInput.value;
        const hora = `${selectedHour}:${selectedMinute.toString().padStart(2, '0')}`; // Solo HH:MM, sin segundos
        const paqueteId = paqueteSeleccionado.id;
        
        console.log('=== DEBUG DISPONIBILIDAD PAQUETE ===');
        console.log('Fecha:', fecha);
        console.log('Hora:', hora);
        console.log('Paquete ID:', paqueteId);
        console.log('Paquete seleccionado completo:', paqueteSeleccionado);
        console.log('Tipo de paqueteId:', typeof paqueteId);
        
        const url = `${API_BASE_URL}/cita-paquete/disponibilidad/${fecha}/${hora}/${paqueteId}`;
        console.log('URL completa:', url);
        
        fetch(url, { 
            method: 'GET', 
            headers: { 'Content-Type': 'application/json' } 
        })
        .then(response => {
            console.log('Response status:', response.status);
            return response.json();
        })
        .then(data => {
            console.log('Respuesta disponibilidad paquete:', data);
            if (data.Success && !data.Data.disponible) {
                const duracion = data.Data.duracion_estimada ? ` (Duración: ${data.Data.duracion_estimada} min)` : '';
                mostrarError(horaInput, 'horaError', `Este horario no está disponible para el paquete${duracion}`);
            } else {
                ocultarError(horaInput, 'horaError');
                if (data.Data && data.Data.duracion_estimada) {
                    // Mostrar información de duración estimada
                    const duracionInfo = document.getElementById('duracionInfo');
                    if (duracionInfo) {
                        duracionInfo.textContent = `Duración total estimada: ${data.Data.duracion_estimada} minutos`;
                    }
                }
            }
        })
        .catch(error => {
            console.error('Error en petición de disponibilidad paquete:', error);
            mostrarError(horaInput, 'horaError', 'Error al verificar disponibilidad');
        });
    }

    // --- Obtener servicios incluidos en el paquete ---
    function obtenerServiciosPaquete(paqueteId) {
        return fetch(`${API_BASE_URL}/cita-paquete/paquete/${paqueteId}/servicios`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        })
        .then(response => response.json())
        .then(data => {
            if (data.Success) {
                return data.Data;
            } else {
                throw new Error(data.Mensaje || 'Error al obtener servicios del paquete');
            }
        });
    }

    // --- Función para mostrar servicios en el modal ---
    function mostrarServiciosEnModal(servicios) {
        const serviciosContainer = document.getElementById('serviciosIncluidos');
        if (!serviciosContainer) return;

        if (servicios && servicios.length > 0) {
            const serviciosHTML = servicios.map(servicio => `
                <li>
                    <strong>${servicio.servicio_nombre}</strong>
                    ${servicio.duracion_estimada ? ` - ${servicio.duracion_estimada} min` : ''}
                </li>
            `).join('');
            
            serviciosContainer.innerHTML = `
                <h4>Servicios incluidos:</h4>
                <ul style="text-align: left; margin: 10px 0;">${serviciosHTML}</ul>
            `;
        } else {
            serviciosContainer.innerHTML = '<p>No se pudieron cargar los servicios incluidos</p>';
        }
    }

    // --- Funciones del Modal ---
    window.abrirModalReserva = function(paqueteId, nombrePaquete, precio) {
        if (!modal) return;
        
        const usuarioId = localStorage.getItem('usuario_id');
        if (!usuarioId) {
            alert('Debe iniciar sesión para agendar una cita');
            window.location.href = 'login.html';
            return;
        }
        
        // Limpiar y validar el paqueteId
        let paqueteIdFinal;
        if (typeof paqueteId === 'string') {
            paqueteIdFinal = paqueteId.trim();
        } else if (typeof paqueteId === 'number') {
            paqueteIdFinal = paqueteId.toString();
        } else {
            console.error('PaqueteId inválido:', paqueteId);
            alert('Error: ID de paquete inválido');
            return;
        }
        
        console.log('=== DEBUG MODAL APERTURA ===');
        console.log('PaqueteId original:', paqueteId, 'Tipo:', typeof paqueteId);
        console.log('PaqueteId final:', paqueteIdFinal, 'Tipo:', typeof paqueteIdFinal);
        console.log('Nombre paquete:', nombrePaquete);
        console.log('Precio:', precio);
        
        // Configurar el paquete seleccionado
        paqueteSeleccionado = { 
            id: paqueteIdFinal, 
            nombre: nombrePaquete, 
            precio: parseFloat(precio) || 0
        };
        
        console.log('Paquete seleccionado final:', paqueteSeleccionado);
        
        if (formContainer) formContainer.style.display = 'block';
        if (successMessage) successMessage.style.display = 'none';
        
        // Llenar información básica del paquete
        const nombreInput = document.getElementById('nombreServicio');
        const precioInput = document.getElementById('precioServicio');
        
        if (nombreInput) nombreInput.value = nombrePaquete;
        if (precioInput) precioInput.value = `Bs. ${precio}`;
        
        // Obtener y mostrar servicios incluidos
        obtenerServiciosPaquete(paqueteIdFinal)
            .then(servicios => {
                console.log('Servicios obtenidos:', servicios);
                mostrarServiciosEnModal(servicios);
                
                // Calcular duración total
                const duracionTotal = servicios.reduce((total, servicio) => {
                    return total + (parseInt(servicio.duracion_estimada) || 0);
                }, 0);
                
                console.log('Duración total calculada:', duracionTotal);
                const duracionInput = document.getElementById('duracionServicio');
                if (duracionInput) {
                    duracionInput.value = `${duracionTotal} minutos`;
                }
            })
            .catch(error => {
                console.error('Error al cargar servicios:', error);
                const duracionInput = document.getElementById('duracionServicio');
                if (duracionInput) {
                    duracionInput.value = 'No disponible';
                }
                mostrarServiciosEnModal([]);
            });

        // Configurar fecha mínima
        if (fechaInput) {
            const today = new Date();
            fechaInput.min = today.toISOString().split('T')[0];
        }

        initTimePicker();
        resetTimePicker();
        modal.classList.add('active');
        document.body.classList.add('modal-open');
    }

    window.closeModal = function() {
        if (!modal) return;
        modal.classList.remove('active');
        document.body.classList.remove('modal-open');
        if (form) form.reset();
        resetTimePicker();
        limpiarErrores();
        paqueteSeleccionado = null;
        
        // Limpiar servicios incluidos
        const serviciosContainer = document.getElementById('serviciosIncluidos');
        if (serviciosContainer) serviciosContainer.innerHTML = '';
    }

    // --- Funciones de validación ---
    function validarHora() {
        if (!horaInput || !horaInput.value || selectedHour === null || selectedMinute === null) {
            mostrarError(horaInput, 'horaError', 'Por favor selecciona una hora completa');
            return false;
        }
        
        // Verificar que la hora tenga el formato correcto (HH:MM)
        const horaPattern = /^\d{2}:\d{2}$/;
        if (!horaPattern.test(horaInput.value)) {
            console.log('Hora inválida, corrigiendo formato:', horaInput.value);
            horaInput.value = `${selectedHour}:${selectedMinute.toString().padStart(2, '0')}`;
        }
        
        ocultarError(horaInput, 'horaError');
        return true;
    }

    function validarFecha() {
        if (!fechaInput) return false;
        const fechaSeleccionada = fechaInput.value;
        if (!fechaSeleccionada) {
            mostrarError(fechaInput, 'fechaError', 'Debe seleccionar una fecha');
            return false;
        }
        const selectedDate = new Date(fechaSeleccionada + "T00:00:00");
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (selectedDate < today) {
            mostrarError(fechaInput, 'fechaError', 'No se puede seleccionar una fecha pasada');
            return false;
        }
        if (selectedDate.getUTCDay() === 0) {
            mostrarError(fechaInput, 'fechaError', 'Los domingos no hay atención');
            return false;
        }
        ocultarError(fechaInput, 'fechaError');
        return true;
    }

    function mostrarError(input, errorId, mensaje) {
        if (input) input.classList.add('error');
        const errorElement = document.getElementById(errorId);
        if (errorElement) {
            errorElement.textContent = mensaje;
            errorElement.classList.add('show');
        }
    }

    function ocultarError(input, errorId) {
        if (input) input.classList.remove('error');
        const errorElement = document.getElementById(errorId);
        if (errorElement) errorElement.classList.remove('show');
    }

    function limpiarErrores() {
        document.querySelectorAll('.form-input.error').forEach(input => input.classList.remove('error'));
        document.querySelectorAll('.error-message.show').forEach(error => error.classList.remove('show'));
    }

    function mostrarMensajeExito() {
        if (formContainer) formContainer.style.display = 'none';
        if (successMessage) successMessage.style.display = 'block';
    }

    function formatearHora(hora) {
        const [horas, minutos] = hora.split(':');
        const fecha = new Date();
        fecha.setHours(parseInt(horas), parseInt(minutos));
        return fecha.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: true });
    }

    // --- Función para registrar cita de paquete ---
    function registrarCitaPaquete() {
        if (!paqueteSeleccionado || !localStorage.getItem('usuario_id')) {
            mostrarError(null, 'submitError', 'Error de sesión o paquete. Refresca la página.');
            return;
        }

        const datosCita = {
            cliente_id: parseInt(localStorage.getItem('usuario_id')),
            paquete_id: parseInt(paqueteSeleccionado.id),
            date:  fechaInput.value,            // ✅  usa “date”
            hora:  horaInput.value,
            total: parseFloat(paqueteSeleccionado.precio)
        };


        console.log('Datos a enviar:', datosCita);

        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Registrando...';
        }

        fetch(`${API_BASE_URL}/cita/registrar`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datosCita)
        })
        .then(response => response.json())
        .then(data => {
            console.log('Respuesta del servidor:', data);
            if (data.Success) {
                mostrarMensajeExito();
            } else {
                mostrarError(null, 'submitError', 'Error: ' + data.Mensaje);
            }
        })
        .catch(error => {
            console.error('Error al registrar cita:', error);
            mostrarError(null, 'submitError', 'Error de conexión con el servidor');
        })
        .finally(() => {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Confirmar Reserva';
            }
        });
    }

    // --- Event Listeners ---
    if (fechaInput) {
        fechaInput.addEventListener('change', function() {
            validarFecha();
            resetTimePicker();
        });
    }

    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal && modal.classList.contains('active')) {
            closeModal();
        }
    });

    // Event listener para el botón de submit
    if (submitBtn) {
        submitBtn.addEventListener('click', function() {
            limpiarErrores();
            
            // Validar fecha y hora
            const esFechaValida = validarFecha();
            const esHoraValida = validarHora();

            // Si todo es válido, registrar la cita de paquete
            if (esFechaValida && esHoraValida) {
                registrarCitaPaquete();
            }
        });
    }
});