// =============================================
// script.js — Lógica principal de la tienda
// =============================================

// ─── Configuración ───────────────────────────
const API_BASE = "https://liberteindumentaria.onrender.com/productos"; // URL del backend
const WHATSAPP_NUMBER = "549XXXXXXXXXX"; // ← Cambiar por número real (código de país + número sin +)
const ADMIN_PASSWORD = "solene2025"; // ← Cambiar la contraseña del admin

// ─── Estado global ───────────────────────────
let todosLosProductos = []; // Cache de todos los productos
let categoriaActiva = "todos"; // Filtro activo
let productoEnModal = null; // Producto abierto en modal

// ─── Carrito ─────────────────────────────────
// Estructura: [{ id, nombre, precio, imagen, cantidad }]
let carrito = JSON.parse(localStorage.getItem("carrito")) || [];

// =============================================
// INICIALIZACIÓN
// =============================================
document.addEventListener("DOMContentLoaded", () => {
  inicializar();
});

async function inicializar() {
  configurarHeader();
  configurarCarrito();
  configurarModal();
  configurarFiltros();
  actualizarContadorCarrito();
  await cargarProductos();
  ocultarLoader();
}

// Ocultar el loader al terminar de cargar
function ocultarLoader() {
  const loader = document.getElementById("loader");
  setTimeout(() => loader.classList.add("hidden"), 500);
}

// =============================================
// HEADER — Efecto scroll
// =============================================
function configurarHeader() {
  const header = document.getElementById("header");
  window.addEventListener("scroll", () => {
    header.classList.toggle("scrolled", window.scrollY > 20);
  });
}

// =============================================
// API — Cargar productos
// =============================================
async function cargarProductos() {
  const grid = document.getElementById("products-grid");
  const featuredGrid = document.getElementById("featured-grid");

  // Mostrar skeletons de carga
  grid.innerHTML = crearSkeletons(8);

  try {
    const respuesta = await fetch(`${API_BASE}/productos`);

    if (!respuesta.ok) throw new Error(`Error ${respuesta.status}`);

    todosLosProductos = await respuesta.json();

    renderizarProductos(todosLosProductos);
    renderizarDestacados(todosLosProductos.slice(0, 4));
  } catch (error) {
    console.error("Error al cargar productos:", error);
    grid.innerHTML = `
      <div class="error-banner">
        <p>⚠️ No se pudo conectar con el servidor. Asegurate de que el backend esté corriendo.</p>
        <button class="btn-retry" onclick="cargarProductos()">Reintentar</button>
      </div>
    `;
    featuredGrid.innerHTML = "";
  }
}

// Crear skeleton cards mientras cargan los datos
function crearSkeletons(cantidad) {
  return Array.from({ length: cantidad }, () => `
    <div style="border-radius:6px;overflow:hidden;background:#fff;">
      <div style="padding-top:130%;background:linear-gradient(90deg,#f0ede8 25%,#e8e4de 50%,#f0ede8 75%);background-size:200%;animation:shimmer 1.5s infinite;"></div>
      <div style="padding:14px 16px;">
        <div style="height:16px;background:#f0ede8;border-radius:4px;margin-bottom:8px;"></div>
        <div style="height:12px;background:#f0ede8;border-radius:4px;width:60%;"></div>
      </div>
    </div>
    <style>@keyframes shimmer{0%{background-position:200%}100%{background-position:-200%}}</style>
  `).join("");
}

// =============================================
// RENDERIZAR — Grid de productos
// =============================================
function renderizarProductos(productos) {
  const grid = document.getElementById("products-grid");

  if (productos.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M20 7H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z"/>
          <path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"/>
        </svg>
        <h3>Sin productos en esta categoría</h3>
        <p>Probá seleccionando otra categoría</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = productos.map((p, i) => crearCardProducto(p, i)).join("");

  // Agregar eventos a las cards
  document.querySelectorAll(".product-card").forEach((card) => {
    const id = parseInt(card.dataset.id);

    // Click en la card abre el modal
    card.addEventListener("click", (e) => {
      if (!e.target.classList.contains("btn-add-overlay")) {
        abrirModal(id);
      }
    });

    // Botón "Agregar al carrito" en el overlay
    const btnOverlay = card.querySelector(".btn-add-overlay");
    if (btnOverlay) {
      btnOverlay.addEventListener("click", (e) => {
        e.stopPropagation();
        const producto = todosLosProductos.find((p) => p.id === id);
        if (producto) agregarAlCarrito(producto);
      });
    }
  });
}

// Crear HTML de una card de producto
function crearCardProducto(producto, index) {
  const sinStock = producto.stock === 0;
  const delay = (index % 8) * 60; // Animación escalonada

  return `
    <div
      class="product-card"
      data-id="${producto.id}"
      style="animation-delay: ${delay}ms;"
      role="button"
      tabindex="0"
      aria-label="${producto.nombre}"
    >
      ${sinStock ? '<span class="card-stock-badge">Agotado</span>' : ""}
      <div class="card-image-wrap">
        <img
          src="${producto.imagen}"
          alt="${producto.nombre}"
          loading="lazy"
          onerror="this.src='https://via.placeholder.com/400x500?text=Sin+imagen'"
        />
        <div class="card-overlay">
          <span class="overlay-name">${producto.nombre}</span>
          <span class="overlay-price">${formatearPrecio(producto.precio)}</span>
          ${
            !sinStock
              ? `<button class="btn-add-overlay">+ Agregar</button>`
              : `<span style="color:rgba(255,255,255,0.6);font-size:12px;letter-spacing:1px;">Sin stock</span>`
          }
        </div>
      </div>
      <div class="card-info">
        <p class="card-name">${producto.nombre}</p>
        <p class="card-price">${formatearPrecio(producto.precio)}</p>
      </div>
    </div>
  `;
}

// Renderizar sección de destacados
function renderizarDestacados(productos) {
  const grid = document.getElementById("featured-grid");
  grid.innerHTML = productos.map((p, i) => crearCardProducto(p, i)).join("");

  grid.querySelectorAll(".product-card").forEach((card) => {
    const id = parseInt(card.dataset.id);
    card.addEventListener("click", (e) => {
      if (!e.target.classList.contains("btn-add-overlay")) {
        abrirModal(id);
      }
    });
    const btnOverlay = card.querySelector(".btn-add-overlay");
    if (btnOverlay) {
      btnOverlay.addEventListener("click", (e) => {
        e.stopPropagation();
        const producto = todosLosProductos.find((p) => p.id === id);
        if (producto) agregarAlCarrito(producto);
      });
    }
  });
}

// =============================================
// FILTROS DE CATEGORÍA
// =============================================
function configurarFiltros() {
  const filtros = document.querySelectorAll(".filter-btn");

  filtros.forEach((btn) => {
    btn.addEventListener("click", () => {
      // Actualizar botón activo
      filtros.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      categoriaActiva = btn.dataset.cat;

      // Filtrar productos
      const filtrados =
        categoriaActiva === "todos"
          ? todosLosProductos
          : todosLosProductos.filter((p) => p.categoria === categoriaActiva);

      renderizarProductos(filtrados);
    });
  });
}

// =============================================
// MODAL DETALLE DE PRODUCTO
// =============================================
function configurarModal() {
  const overlay = document.getElementById("modal-overlay");
  const btnCerrar = document.getElementById("modal-close");
  const btnAgregar = document.getElementById("modal-add-btn");

  // Cerrar modal al hacer click en overlay
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) cerrarModal();
  });

  btnCerrar.addEventListener("click", cerrarModal);

  // Cerrar con Escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") cerrarModal();
  });

  // Agregar al carrito desde el modal
  btnAgregar.addEventListener("click", () => {
    if (productoEnModal) {
      agregarAlCarrito(productoEnModal);
      cerrarModal();
    }
  });
}

function abrirModal(id) {
  const producto = todosLosProductos.find((p) => p.id === id);
  if (!producto) return;

  productoEnModal = producto;

  // Rellenar datos del modal
  document.getElementById("modal-img").src = producto.imagen;
  document.getElementById("modal-img").alt = producto.nombre;
  document.getElementById("modal-cat").textContent = etiquetaCategoria(producto.categoria);
  document.getElementById("modal-name").textContent = producto.nombre;
  document.getElementById("modal-price").textContent = formatearPrecio(producto.precio);
  document.getElementById("modal-stock").textContent =
    producto.stock > 0 ? `${producto.stock} disponibles` : "Sin stock";

  const btnAgregar = document.getElementById("modal-add-btn");
  btnAgregar.disabled = producto.stock === 0;
  btnAgregar.textContent = producto.stock > 0 ? "Agregar al carrito" : "Sin stock";

  document.getElementById("modal-overlay").classList.add("open");
  document.body.style.overflow = "hidden";
}

function cerrarModal() {
  document.getElementById("modal-overlay").classList.remove("open");
  document.body.style.overflow = "";
  productoEnModal = null;
}

// =============================================
// CARRITO
// =============================================
function configurarCarrito() {
  // Abrir carrito
  document.getElementById("cart-btn").addEventListener("click", abrirCarrito);

  // Cerrar carrito
  document.getElementById("cart-close").addEventListener("click", cerrarCarrito);
  document.getElementById("cart-overlay").addEventListener("click", cerrarCarrito);

  // Botón WhatsApp
  document.getElementById("whatsapp-btn").addEventListener("click", finalizarPorWhatsApp);

  // Renderizar carrito inicial
  renderizarCarrito();
}

function abrirCarrito() {
  document.getElementById("cart-drawer").classList.add("open");
  document.getElementById("cart-overlay").classList.add("open");
  document.body.style.overflow = "hidden";
}

function cerrarCarrito() {
  document.getElementById("cart-drawer").classList.remove("open");
  document.getElementById("cart-overlay").classList.remove("open");
  document.body.style.overflow = "";
}

// Guardar carrito en localStorage
function guardarCarrito() {
  localStorage.setItem("carrito", JSON.stringify(carrito));
}

// Agregar producto al carrito
function agregarAlCarrito(producto) {
  const existente = carrito.find((item) => item.id === producto.id);

  if (existente) {
    // Si ya existe, aumentar cantidad
    existente.cantidad += 1;
  } else {
    // Si no existe, agregar nuevo item
    carrito.push({
      id: producto.id,
      nombre: producto.nombre,
      precio: producto.precio,
      imagen: producto.imagen,
      cantidad: 1,
    });
  }

  guardarCarrito();
  renderizarCarrito();
  actualizarContadorCarrito();
  mostrarToast(`"${producto.nombre}" agregado al carrito ✓`, "success");
}

// Cambiar cantidad de un item
function cambiarCantidad(id, delta) {
  const item = carrito.find((i) => i.id === id);
  if (!item) return;

  item.cantidad += delta;

  if (item.cantidad <= 0) {
    // Eliminar item si cantidad llega a 0
    carrito = carrito.filter((i) => i.id !== id);
  }

  guardarCarrito();
  renderizarCarrito();
  actualizarContadorCarrito();
}

// Eliminar item del carrito
function eliminarDelCarrito(id) {
  carrito = carrito.filter((i) => i.id !== id);
  guardarCarrito();
  renderizarCarrito();
  actualizarContadorCarrito();
}

// Actualizar el contador de items en el botón del header
function actualizarContadorCarrito() {
  const total = carrito.reduce((sum, item) => sum + item.cantidad, 0);
  const contador = document.getElementById("cart-count");
  contador.textContent = total;

  // Animación al cambiar
  if (total > 0) {
    contador.classList.remove("bump");
    void contador.offsetWidth; // Forzar reflow
    contador.classList.add("bump");
  }
}

// Renderizar lista de items en el drawer
function renderizarCarrito() {
  const container = document.getElementById("cart-items");
  const totalEl = document.getElementById("cart-total");

  if (carrito.length === 0) {
    container.innerHTML = `
      <div class="cart-empty">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
          <line x1="3" y1="6" x2="21" y2="6"/>
          <path d="M16 10a4 4 0 01-8 0"/>
        </svg>
        <p>Tu carrito está vacío</p>
        <span>Explorá nuestra colección y agregá lo que más te guste</span>
      </div>
    `;
    totalEl.textContent = "$0";
    return;
  }

  // Calcular total
  const total = carrito.reduce((sum, item) => sum + item.precio * item.cantidad, 0);
  totalEl.textContent = formatearPrecio(total);

  // Renderizar items
  container.innerHTML = carrito
    .map(
      (item) => `
    <div class="cart-item" data-id="${item.id}">
      <img
        class="cart-item-img"
        src="${item.imagen}"
        alt="${item.nombre}"
        onerror="this.src='https://via.placeholder.com/70x88?text=?'"
      />
      <div class="cart-item-info">
        <p class="cart-item-name">${item.nombre}</p>
        <p class="cart-item-price">${formatearPrecio(item.precio)}</p>
        <div class="cart-item-qty">
          <button class="qty-btn" onclick="cambiarCantidad(${item.id}, -1)" aria-label="Restar">−</button>
          <span class="qty-display">${item.cantidad}</span>
          <button class="qty-btn" onclick="cambiarCantidad(${item.id}, 1)" aria-label="Sumar">+</button>
        </div>
      </div>
      <button class="cart-item-remove" onclick="eliminarDelCarrito(${item.id})" aria-label="Eliminar">✕</button>
    </div>
  `
    )
    .join("");
}

// =============================================
// FINALIZAR POR WHATSAPP
// =============================================
function finalizarPorWhatsApp() {
  if (carrito.length === 0) {
    mostrarToast("El carrito está vacío", "error");
    return;
  }

  // Construir mensaje
  let mensaje = "¡Hola! 👋 Me gustaría hacer el siguiente pedido:\n\n";

  carrito.forEach((item) => {
    mensaje += `• ${item.nombre} x${item.cantidad} — ${formatearPrecio(item.precio * item.cantidad)}\n`;
  });

  const total = carrito.reduce((sum, item) => sum + item.precio * item.cantidad, 0);
  mensaje += `\n*Total: ${formatearPrecio(total)}*`;
  mensaje += "\n\n¿Me confirmás disponibilidad? ¡Gracias! 🌟";

  // Codificar el mensaje para URL
  const mensajeCodificado = encodeURIComponent(mensaje);

  // Redirigir a WhatsApp
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${mensajeCodificado}`, "_blank");
}

// =============================================
// UTILIDADES
// =============================================

// Formatear precio en pesos argentinos
function formatearPrecio(precio) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(precio);
}

// Etiqueta legible para categoría
function etiquetaCategoria(cat) {
  const mapa = {
    arriba: "Partes de arriba",
    abajo: "Partes de abajo",
    otros: "Otros",
  };
  return mapa[cat] || cat;
}

// Mostrar notificación toast
function mostrarToast(mensaje, tipo = "default") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.classList.add("toast", tipo);
  toast.textContent = mensaje;
  container.appendChild(toast);

  // Auto-remover después de 3 segundos
  setTimeout(() => {
    toast.style.animation = "toastOut 0.3s ease forwards";
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}