function sendMessage() {
    const input = document.getElementById("userInput");
    const log = document.getElementById("chatlog");
  
    const userText = input.value.trim();
    if (!userText) return;
  
    log.innerHTML += `<p><strong>Tú:</strong> ${userText}</p>`;
  
    let response = "Lo siento, aún estoy aprendiendo...";
  
    // Respuestas básicas simuladas
    if (userText.toLowerCase().includes("corte")) {
      response = "Ofrecemos cortes clásicos, modernos y personalizados. ¿Qué estilo te interesa?";
    } else if (userText.toLowerCase().includes("horario")) {
      response = "Estamos abiertos de lunes a sábado de 9:00 a 20:00.";
    } else if (userText.toLowerCase().includes("ubicación")) {
      response = "Estamos en Calle Futura 123, Ciudad Estilo.";
    }
    log.innerHTML += `<p><strong>IA:</strong> ${response}</p>`;
    input.value = "";
    log.scrollTop = log.scrollHeight;
    
  }
  