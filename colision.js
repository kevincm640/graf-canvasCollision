const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

// Dimensiones del canvas (ocupar toda la ventana sin scroll)
const window_height = window.innerHeight;
const window_width = window.innerWidth;

canvas.height = window_height;
canvas.width = window_width;

// Evitar scroll en la página
document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
canvas.style.background = "#87CEEB"; // Fondo celeste (cielo)

// Contador de objetos eliminados
let objectsDestroyed = 0;
const TOTAL_OBJECTS = 15; // Número constante de objetos

// ======== CLASE APPLE (MANZANA) ========
class Apple {
  constructor(x, y, radius, color, text, fallSpeed) {
    this.posX = x;
    this.posY = y;
    this.radius = radius;
    this.originalColor = color;
    this.color = color;
    this.text = text;
    
    // SOLO velocidad vertical (caída en línea recta)
    this.fallSpeed = fallSpeed; // Velocidad única para cada manzana
    
    // Sin flash (simplificado)
    this.isFlashing = false;
    this.flashTimer = 0;
  }

  draw(ctx) {
    // Dibujar manzana (círculo con colores)
    ctx.beginPath();
    ctx.fillStyle = this.color;
    ctx.arc(this.posX, this.posY, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.closePath();

    // Brillo/highlight
    ctx.beginPath();
    ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
    ctx.arc(this.posX - this.radius * 0.3, this.posY - this.radius * 0.3, 
            this.radius * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.closePath();

    // Tallo de la manzana (café)
    ctx.strokeStyle = "#8B4513";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(this.posX, this.posY - this.radius);
    ctx.lineTo(this.posX, this.posY - this.radius - 8);
    ctx.stroke();

    // Hoja verde
    ctx.fillStyle = "#228B22";
    ctx.beginPath();
    ctx.ellipse(this.posX + 5, this.posY - this.radius - 8, 
                8, 4, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();

    // Etiqueta (texto)
    ctx.fillStyle = "#000000";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 12px Arial";
    ctx.fillText(this.text, this.posX, this.posY);
  }

  update(ctx) {
    // SOLO movimiento hacia abajo (caída en línea recta)
    this.posY += this.fallSpeed;

    // Control del flash
    if (this.isFlashing) {
      this.flashTimer--;
      if (this.flashTimer <= 0) {
        this.isFlashing = false;
        this.color = this.originalColor;
      }
    }

    this.draw(ctx);
  }

  flash() {
    this.color = "#FFFF00"; // Amarillo al clickear
    this.isFlashing = true;
    this.flashTimer = 5;
  }
  
  // Detectar si el mouse está sobre esta manzana
  containsPoint(x, y) {
    const dist = Math.hypot(x - this.posX, y - this.posY);
    return dist <= this.radius;
  }
  
  // Verificar si la manzana salió del canvas por abajo
  isOutOfBounds() {
    return this.posY - this.radius > window_height;
  }
}

// ======== CREACIÓN DE MANZANAS ========
let apples = [];
let nextId = 1;

function createApple() {
  let radius = Math.random() * 20 + 20; // 20..40
  
  // Posición X aleatoria
  let x = Math.random() * (window_width - radius * 2) + radius;
  
  // Posición Y: JUSTO debajo del borde superior
  let y = 10 + radius; // Comienza justo después del margen superior
  
  // Colores de manzana variados
  let colors = ['#DC143C', '#FF0000', '#8B0000', '#FF4500', '#32CD32', 
                '#FFD700', '#FF6347', '#FF1493', '#9370DB', '#FF8C00'];
  let color = colors[Math.floor(Math.random() * colors.length)];
  
  // VELOCIDAD DE CAÍDA ALEATORIA (diferente para cada manzana) - MÁS RÁPIDA
  let fallSpeed = Math.random() * 4 + 2; // Entre 2 y 6 píxeles por frame
  
  let text = `${nextId}`;
  nextId++;
  
  return new Apple(x, y, radius, color, text, fallSpeed);
}

function generateApples(n) {
  apples = [];
  for (let i = 0; i < n; i++) {
    // Distribuir las manzanas en diferentes alturas iniciales
    let apple = createApple();
    apple.posY = 10 + apple.radius + Math.random() * 200; // Esparcidas en la parte superior
    apples.push(apple);
  }
}

// ======== MANEJO DE CLIC DEL MOUSE ========
canvas.addEventListener('click', function(event) {
  const rect = canvas.getBoundingClientRect();
  const mouseX = event.clientX - rect.left;
  const mouseY = event.clientY - rect.top;
  
  // Buscar si se clickeó alguna manzana
  for (let i = apples.length - 1; i >= 0; i--) {
    if (apples[i].containsPoint(mouseX, mouseY)) {
      // Efecto visual antes de eliminar
      apples[i].flash();
      
      // Eliminar después de un pequeño delay
      setTimeout(() => {
        let index = apples.indexOf(apples[i]);
        if (index !== -1) {
          apples.splice(index, 1);
          // Crear una nueva manzana arriba
          apples.push(createApple());
          objectsDestroyed++;
        }
      }, 100);
      
      break;
    }
  }
});

// ======== DIBUJAR CONTADOR ========
function drawCounter() {
  // Fondo blanco sólido para el contador
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(window_width - 270, 20, 250, 60);
  
  // Borde negro
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 4;
  ctx.strokeRect(window_width - 270, 20, 250, 60);
  
  // Texto del contador
  ctx.fillStyle = "#FF0000";
  ctx.font = "bold 24px Arial";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`🎯 Eliminadas: ${objectsDestroyed}`, window_width - 255, 50);
}

// ======== ANIMACIÓN ========
function animate() {
  ctx.clearRect(0, 0, window_width, window_height);

  // NO hay detección de colisiones - caen libremente sin interactuar

  // Actualizar y dibujar cada manzana
  for (let i = apples.length - 1; i >= 0; i--) {
    const apple = apples[i];
    apple.update(ctx);
    
    // Si la manzana salió por abajo, crear una nueva arriba
    if (apple.isOutOfBounds()) {
      apples.splice(i, 1);
      apples.push(createApple());
    }
  }
  
  // Dibujar contador
  drawCounter();

  requestAnimationFrame(animate);
}

// ======== INICIO ========
generateApples(TOTAL_OBJECTS);
animate();