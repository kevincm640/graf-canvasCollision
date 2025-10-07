const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

// Dimensiones del canvas
const window_height = window.innerHeight;
const window_width = window.innerWidth;

canvas.height = window_height;
canvas.width = window_width;
canvas.style.background = "#ff8";

// Helper: color aleatorio con 6 dígitos
function randomColor() {
  let c = Math.floor(Math.random() * 16777215).toString(16);
  return "#" + ("000000" + c).slice(-6);
}

// ======== CLASE CIRCLE ========
class Circle {
  constructor(x, y, radius, color, text, speed) {
    this.posX = x;
    this.posY = y;
    this.radius = radius;
    this.originalColor = color;
    this.color = color;
    this.text = text;
    this.speed = speed;

    // Dirección inicial con ángulo aleatorio (velocidad magnitud = speed)
    const angle = Math.random() * Math.PI * 2;
    this.dx = Math.cos(angle) * speed;
    this.dy = Math.sin(angle) * speed;

    // Flash azul
    this.isFlashing = false;
    this.flashTimer = 0;

    // Masa (simple): proporcional al radio (puedes cambiar a area si quieres)
    this.mass = Math.max(1, this.radius); // evitar masa 0
  }

  draw(ctx) {
    ctx.beginPath();
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 2;
    ctx.arc(this.posX, this.posY, this.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.closePath();

    // Etiqueta (texto)
    ctx.fillStyle = "#000000";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "14px Arial";
    ctx.fillText(this.text, this.posX, this.posY);
  }

  update(ctx) {
    // Mover
    this.posX += this.dx;
    this.posY += this.dy;

    // Rebote con los bordes (asegurando que no salgan)
    if (this.posX - this.radius < 0) {
      this.posX = this.radius;
      this.dx = -this.dx;
    }
    if (this.posX + this.radius > window_width) {
      this.posX = window_width - this.radius;
      this.dx = -this.dx;
    }
    if (this.posY - this.radius < 0) {
      this.posY = this.radius;
      this.dy = -this.dy;
    }
    if (this.posY + this.radius > window_height) {
      this.posY = window_height - this.radius;
      this.dy = -this.dy;
    }

    // Control del flash azul (temporal)
    if (this.isFlashing) {
      this.flashTimer--;
      if (this.flashTimer <= 0) {
        this.isFlashing = false;
        this.color = this.originalColor;
      }
    }

    this.draw(ctx);
  }

  // ¿Colisiona (solamente comprobación)?
  isCollidingWith(other) {
    const dx = other.posX - this.posX;
    const dy = other.posY - this.posY;
    const dist = Math.hypot(dx, dy);
    return dist < this.radius + other.radius;
  }

  // Resuelve colisión física con 'other' (impulso + corrección de posición)
  resolveCollision(other) {
    // vector normal de this -> other
    let nx = other.posX - this.posX;
    let ny = other.posY - this.posY;
    let dist = Math.hypot(nx, ny);

    // si están exactamente en el mismo punto, nudge aleatorio para evitar div/0
    if (dist === 0) {
      nx = Math.random() * 0.01 + 0.01;
      ny = Math.random() * 0.01;
      dist = Math.hypot(nx, ny);
    }

    // si no hay superposición, salir
    const overlap = this.radius + other.radius - dist;
    if (overlap <= 0) return false;

    // normalizar
    nx /= dist;
    ny /= dist;

    // ---------------------------
    // 1) Evitar resolver si ya se separan: comprobar velocidad relativa en la normal
    // rv = v_this - v_other
    const rvx = this.dx - other.dx;
    const rvy = this.dy - other.dy;
    const velAlongNormal = rvx * nx + rvy * ny;
    if (velAlongNormal > 0) {
      // se están separando: no aplicar impulso
      // Pero aún aplicaremos corrección de posición si están superpuestos.
      // (a veces por inicialización)
    }

    // ---------------------------
    // 2) Impulso elástico (restauración = 1)
    const e = 1.0; // restitución (1 = perfectamente elástico)
    const invMass1 = 1 / this.mass;
    const invMass2 = 1 / other.mass;

    // j = -(1+e) * velAlongNormal / (invMass1 + invMass2)
    const j = -(1 + e) * velAlongNormal / (invMass1 + invMass2);

    // aplicar impulso solo si velAlongNormal < 0 (están acercándose) o si j es finito
    if (!isNaN(j) && (velAlongNormal < 0)) {
      const impulseX = j * nx;
      const impulseY = j * ny;

      this.dx += impulseX * invMass1;
      this.dy += impulseY * invMass1;

      other.dx -= impulseX * invMass2;
      other.dy -= impulseY * invMass2;
    }

    // ---------------------------
    // 3) Corrección de posición para evitar que queden pegados
    // distribuir la corrección según las masas
    const totalMass = this.mass + other.mass;
    const correctionRatioThis = other.mass / totalMass;
    const correctionRatioOther = this.mass / totalMass;
    // empujar fuera en la dirección normal
    const percent = 0.9; // cuánto del solapamiento corregir (0.9 = 90%)
    const correctionX = nx * overlap * percent;
    const correctionY = ny * overlap * percent;

    this.posX -= correctionX * correctionRatioThis;
    this.posY -= correctionY * correctionRatioThis;
    other.posX += correctionX * correctionRatioOther;
    other.posY += correctionY * correctionRatioOther;

    // ---------------------------
    // 4) Flash azul temporal
    this.flashBlue();
    other.flashBlue();

    return true;
  }

  flashBlue() {
    this.color = "#0000FF";
    this.isFlashing = true;
    this.flashTimer = 10; // número de frames que dura el flash (ajustable)
  }
}

// ======== CREACIÓN DE CÍRCULOS ========
let circles = [];

function generateCircles(n) {
  circles = [];
  for (let i = 0; i < n; i++) {
    let radius = Math.random() * 30 + 20; // 20..50
    let x = Math.random() * (window_width - radius * 2) + radius;
    let y = Math.random() * (window_height - radius * 2) + radius;
    let color = randomColor();
    let speed = Math.random() * 4 + 1; // velocidad entre 1 y 5
    let text = `C${i + 1}`;
    circles.push(new Circle(x, y, radius, color, text, speed));
  }
}

// ======== ANIMACIÓN ========
function animate() {
  ctx.clearRect(0, 0, window_width, window_height);

  // Detectar y resolver colisiones (cada par una sola vez)
  for (let i = 0; i < circles.length; i++) {
    for (let j = i + 1; j < circles.length; j++) {
      const c1 = circles[i];
      const c2 = circles[j];
      if (c1.isCollidingWith(c2)) {
        c1.resolveCollision(c2);
      }
    }
  }

  // Actualizar y dibujar
  for (const c of circles) {
    c.update(ctx);
  }

  requestAnimationFrame(animate);
}

// ======== INICIO ========
generateCircles(20);
animate();


