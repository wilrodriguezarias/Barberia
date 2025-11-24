document.addEventListener('DOMContentLoaded', function() {
    
    // --- Variables globales ---
    const modal = document.getElementById('reservaModal');
    const form = document.getElementById('reservaForm');
    const fechaInput = document.getElementById('fechaReserva');
    const horaInput = document.getElementById('horaReserva');
    const formContainer = document.getElementById('formContainer');
    const successMessage = document.getElementById('successMessage');
    const selectedTimeDisplay = document.getElementById('selectedTime');
    const submitBtn = document.getElementById('submitBtn'); // Añadimos el botón aquí
    
    // Variables para el time picker y servicio seleccionado
    let selectedHour = null;
    let selectedMinute = null;
    let servicioSeleccionado = null;
    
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
                    if (selectedMinute !== null && fechaInput && fechaInput.value) {
                        verificarDisponibilidad();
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
                    if (selectedHour && fechaInput && fechaInput.value) {
                        verificarDisponibilidad();
                    }
                    updateTimeDisplay();
                    ocultarError(horaInput, 'horaError');
                }
            });
        }
    }
    
    function updateTimeDisplay() {
        if (selectedHour && selectedMinute !== null) {
            const timeValue = `${selectedHour}:${selectedMinute}`;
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

    // --- Verificar disponibilidad ---
    function verificarDisponibilidad() {
        if (!fechaInput || !fechaInput.value || !selectedHour || selectedMinute === null) return;
        const fecha = fechaInput.value;
        const hora = `${selectedHour}:${selectedMinute.toString().padStart(2, '0')}`;
        const url = `${API_BASE_URL}/cita/disponibilidad/${fecha}/${hora}/${servicioSeleccionado.id}`;

        
        fetch(url, { method: 'GET', headers: { 'Content-Type': 'application/json' } })
        .then(response => response.json())
        .then(data => {
            if (data.Success && !data.Data.disponible) {
                mostrarError(horaInput, 'horaError', 'Este horario no está disponible');
            } else {
                ocultarError(horaInput, 'horaError');
            }
        })
        .catch(error => console.error('Error en petición de disponibilidad:', error));
    }

    // --- Funciones del Modal ---
    window.openModal = function(nombreServicio, duracion, precio, servicioId) {
        if (!modal) return;
        const usuarioId = localStorage.getItem('usuario_id');
        if (!usuarioId) {
            alert('Debe iniciar sesión para agendar una cita');
            window.location.href = 'login.html';
            return;
        }
        
        servicioSeleccionado = { id: servicioId, nombre: nombreServicio, duracion: duracion, precio: parseFloat(precio.replace('Bs. ', '')) };
        
        if (formContainer) formContainer.style.display = 'block';
        if (successMessage) successMessage.style.display = 'none';
        
        document.getElementById('nombreServicio').value = nombreServicio;
        document.getElementById('duracionServicio').value = duracion;
        document.getElementById('precioServicio').value = precio;
        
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
        servicioSeleccionado = null;
    }

    // --- Funciones de validación ---
    function validarHora() {
        if (!horaInput || !horaInput.value || selectedHour === null || selectedMinute === null) {
            mostrarError(horaInput, 'horaError', 'Por favor selecciona una hora completa');
            return false;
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

    // --- Función para registrar cita ---
    function registrarCita() {
        if (!servicioSeleccionado || !localStorage.getItem('usuario_id')) {
            mostrarError(null, 'submitError', 'Error de sesión o servicio. Refresca la página.');
            return;
        }

        const datosCita = {
            cliente_id: parseInt(localStorage.getItem('usuario_id')),
            servicio_id: parseInt(servicioSeleccionado.id),
            date: fechaInput.value,
            hora: horaInput.value,
            nota: null,
            total: parseFloat(servicioSeleccionado.precio)
        };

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
            if (data.Success) {
                mostrarMensajeExito();
            } else {
                mostrarError(null, 'submitError', 'Error: ' + data.Mensaje);
            }
        })
        .catch(error => {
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

    // ==============================================================================
    // --- CAMBIO PRINCIPAL: Se elimina el listener del form y se añade al botón ---
    // ==============================================================================
    if (submitBtn) {
        submitBtn.addEventListener('click', function() {
            limpiarErrores();
            
            // Validar fecha y hora
            const esFechaValida = validarFecha();
            const esHoraValida = validarHora();

            // Si todo es válido, registrar la cita
            if (esFechaValida && esHoraValida) {
                registrarCita();
            }
        });
    }
});