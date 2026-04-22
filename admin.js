// =============================================
// admin.js — Lógica del Panel Administrador
// =============================================

// ─── Configuración ───────────────────────────
const API_BASE = "https://liberteindumentaria.onrender.com/productos"; // URL del backend
const ADMIN_PASSWORD = "solene2025"; // ← Cambiar contraseña aquí

// ─── Estado ──────────────────────────────────
let productos = [];
let modoEdicion = false;
let idEditando = null;

// =============================================
// LOGIN
// =============================================
document.addEventListener("DOMContentLoaded", () => {
  const loginScreen = document.getElementById("login-screen");
  const adminApp = document.getElementById("admin-app");

  // Verificar si ya está logueado en esta sesión
  if (sessionStorage.getItem("admin_auth") === "true") {
    loginScreen.style.display = "none";
    adminApp.style.display = "flex";
    inicializarAdmin();
    return;
  }

  // Botón de login
  document.getElementById("login-btn").addEventListener("click", intentarLogin);

  // Enter en el campo de contraseña
  document.getElementById("password-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") intentarLogin();
  });
});

function intentarLogin() {
  const pass = document.getElementById("password-input").value;
  const errorEl = document.getElementById("login-error");

  if (pass === ADMIN_PASSWORD) {
    sessionStorage.setItem("admin_auth", "true");
    document.getElementById("login-screen").style.display = "none";
    document.getElementById("admin-app").style.display = "flex";
    inicializarAdmin();
  } else {
    errorEl.textContent = "Contraseña incorrecta. Intentá de nuevo.";
    document.getElementById("password-input").value = "";
    document.getElementById("password-input").focus();

    // Limpiar error después de 3 segundos
    setTimeout(() => (errorEl.textContent = ""), 3000);
  }
}

function cerrarSesion() {
  sessionStorage.removeItem("admin_auth");
  window.location.reload();
}

document.getElementById("logout-btn")?.addEventListener("click", cerrarSesion);

// =============================================
// INICIALIZACIÓN DEL ADMIN
// =============================================
async function inicializarAdmin() {
  configurarNavegacion();
  configurarFormulario();
  configurarBusqueda();
  await cargarProductos();
  mostrarSeccion("dashboard");
}

// =============================================
// NAVEGACIÓN POR SECCIONES
// =============================================
const secciones = {
  dashboard: "section-dashboard",
  nuevo: "section-nuevo",
  productos: "section-productos",
};

const titulos = {
  dashboard: "Resumen",
  nuevo: "Nuevo Producto",
  productos: "Mis Productos",
};

function configurarNavegacion() {
  document.querySelectorAll(".sidebar-link[data-section]").forEach((btn) => {
    btn.addEventListener("click", () => cambiarSeccion(btn.dataset.section));
  });
}

function cambiarSeccion(seccion) {
  // Ocultar todas las secciones
  Object.values(secciones).forEach((id) => {
    document.getElementById(id).style.display = "none";
  });

  // Mostrar la sección seleccionada
  document.getElementById(secciones[seccion]).style.display = "block";
  document.getElementById("page-title").textContent = titulos[seccion];

  // Actualizar sidebar activo
  document.querySelectorAll(".sidebar-link[data-section]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.section === seccion);
  });

  // Si vamos a "productos", renderizar tabla completa
  if (seccion === "productos") renderizarTablaCompleta(productos);

  // Si vamos a "nuevo" y no estamos editando, limpiar formulario
  if (seccion === "nuevo" && !modoEdicion) limpiarFormulario();
}

function mostrarSeccion(seccion) {
  cambiarSeccion(seccion);
}

// =============================================
// API — CRUD DE PRODUCTOS
// =============================================

// Cargar todos los productos
async function cargarProductos() {
  try {
    const res = await fetch(`${API_BASE}/productos`);
    if (!res.ok) throw new Error(`Error ${res.status}`);
    productos = await res.json();
    actualizarEstadisticas();
    renderizarMiniTabla();
  } catch (error) {
    console.error("Error al cargar productos:", error);
    mostrarToast("No se pudo conectar con el servidor", "error");
  }
}

// Crear producto
async function crearProducto(datos) {
  const res = await fetch(`${API_BASE}/productos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Error al crear producto");
  }
  return await res.json();
}

// Editar producto
async function editarProducto(id, datos) {
  const res = await fetch(`${API_BASE}/productos/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Error al editar producto");
  }
  return await res.json();
}

// Eliminar producto
async function eliminarProducto(id) {
  const res = await fetch(`${API_BASE}/productos/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Error al eliminar producto");
  return await res.json();
}

// =============================================
// FORMULARIO
// =============================================
function configurarFormulario() {
  const form = document.getElementById("product-form");
  const imgInput = document.getElementById("field-imagen");
  const imgPreview = document.getElementById("img-preview");
  const imgPreviewWrap = document.getElementById("img-preview-wrap");

  // Preview de imagen al pegar URL
  imgInput.addEventListener("input", () => {
    const url = imgInput.value.trim();
    if (url) {
      imgPreview.src = url;
      imgPreviewWrap.classList.add("visible");
      imgPreview.onerror = () => {
        imgPreviewWrap.classList.remove("visible");
      };
    } else {
      imgPreviewWrap.classList.remove("visible");
    }
  });

  // Submit del formulario
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!validarFormulario()) return;

    const fileInput = document.getElementById("file-image");

let imageUrl = document.getElementById("field-imagen").value.trim();

// 👉 Si hay archivo, lo subimos al backend
if (fileInput.files.length > 0) {
  const formData = new FormData();
  formData.append("imagen", fileInput.files[0]);

  const res = await fetch("http://localhost:3000/upload", {
    method: "POST",
    body: formData
  });

  const data = await res.json();
  imageUrl = data.url;

  console.log(fileInput.files);
  
}

const datos = {
  nombre: document.getElementById("field-nombre").value.trim(),
  precio: parseFloat(document.getElementById("field-precio").value),
  categoria: document.getElementById("field-categoria").value,
  stock: parseInt(document.getElementById("field-stock").value) || 0,
  imagen: imageUrl || "img/default.jpg",
};

    const btnSubmit = document.getElementById("btn-submit");
    btnSubmit.disabled = true;
    btnSubmit.textContent = "Guardando...";

    try {
      if (modoEdicion) {
        await editarProducto(idEditando, datos);
        mostrarToast(`"${datos.nombre}" actualizado con éxito ✓`, "success");
        cancelarEdicion();
      } else {
        await crearProducto(datos);
        mostrarToast(`"${datos.nombre}" creado con éxito ✓`, "success");
        limpiarFormulario();
      }

      await cargarProductos();
      cambiarSeccion("productos"); // Ir a la lista
    } catch (error) {
      mostrarToast(error.message || "Ocurrió un error", "error");
    } finally {
      btnSubmit.disabled = false;
      btnSubmit.textContent = modoEdicion ? "Guardar cambios" : "Crear Producto";
    }
  });
}

// Validar campos del formulario
function validarFormulario() {
  let valido = true;

  const campos = [
    { id: "field-nombre", errId: "err-nombre", msg: "El nombre es requerido" },
    { id: "field-precio", errId: "err-precio", msg: "El precio es requerido" },
    { id: "field-categoria", errId: "err-categoria", msg: "Seleccioná una categoría" },
  ];

  campos.forEach(({ id, errId, msg }) => {
    const input = document.getElementById(id);
    const errEl = document.getElementById(errId);
    const vacio = !input.value.trim();
    input.classList.toggle("error", vacio);
    errEl.textContent = vacio ? msg : "";
    if (vacio) valido = false;
  });

  return valido;
}

// Limpiar formulario
function limpiarFormulario() {
  document.getElementById("product-form").reset();
  document.getElementById("field-id").value = "";
  document.querySelectorAll(".form-error").forEach((el) => (el.textContent = ""));
  document.querySelectorAll(".form-input.error").forEach((el) =>
    el.classList.remove("error")
  );
  document.getElementById("img-preview-wrap").classList.remove("visible");
  modoEdicion = false;
  idEditando = null;
  document.getElementById("form-titulo").textContent = "Nuevo Producto";
  document.getElementById("btn-submit").textContent = "Crear Producto";
  document.getElementById("btn-cancelar-edicion").style.display = "none";
}

// Cargar datos en formulario para editar
function cargarEdicion(producto) {
  modoEdicion = true;
  idEditando = producto.id;

  document.getElementById("field-id").value = producto.id;
  document.getElementById("field-nombre").value = producto.nombre;
  document.getElementById("field-precio").value = producto.precio;
  document.getElementById("field-categoria").value = producto.categoria;
  document.getElementById("field-stock").value = producto.stock;
  document.getElementById("field-imagen").value = producto.imagen || "";

  // Mostrar preview
  if (producto.imagen) {
    document.getElementById("img-preview").src = producto.imagen;
    document.getElementById("img-preview-wrap").classList.add("visible");
  }

  document.getElementById("form-titulo").textContent = "Editar Producto";
  document.getElementById("btn-submit").textContent = "Guardar cambios";
  document.getElementById("btn-cancelar-edicion").style.display = "inline-block";

  cambiarSeccion("nuevo");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function cancelarEdicion() {
  limpiarFormulario();
  cambiarSeccion("productos");
}

// =============================================
// ESTADÍSTICAS
// =============================================
function actualizarEstadisticas() {
  const total = productos.length;
  const conStock = productos.filter((p) => p.stock > 0).length;
  const sinStock = total - conStock;
  const cats = new Set(productos.map((p) => p.categoria)).size;

  document.getElementById("stat-total").textContent = total;
  document.getElementById("stat-stock").textContent = conStock;
  document.getElementById("stat-agotado").textContent = sinStock;
  document.getElementById("stat-cats").textContent = cats;
}

// =============================================
// TABLA — Mini (Dashboard)
// =============================================
function renderizarMiniTabla() {
  const container = document.getElementById("mini-table-container");
  const ultimos = [...productos].slice(-5).reverse();
  container.innerHTML = crearTablaHTML(ultimos, false);
  agregarEventosTabla(container);
}

// =============================================
// TABLA — Completa (con buscador)
// =============================================
function renderizarTablaCompleta(lista) {
  const container = document.getElementById("full-table-container");
  container.innerHTML = crearTablaHTML(lista, true);
  agregarEventosTabla(container);
}

function configurarBusqueda() {
  const input = document.getElementById("table-search");
  input.addEventListener("input", () => {
    const q = input.value.toLowerCase().trim();
    const filtrados = q
      ? productos.filter(
          (p) =>
            p.nombre.toLowerCase().includes(q) ||
            p.categoria.toLowerCase().includes(q)
        )
      : productos;
    renderizarTablaCompleta(filtrados);
  });
}

// Crear HTML de tabla
function crearTablaHTML(lista, mostrarBusqueda) {
  if (lista.length === 0) {
    return `<div class="table-empty"><h3>Sin productos</h3><p>Aún no hay productos cargados.</p></div>`;
  }

  const filas = lista
    .map(
      (p) => `
    <tr>
      <td>
        <img
          class="td-img"
          src="${p.imagen}"
          alt="${p.nombre}"
          onerror="this.src='https://via.placeholder.com/44x56?text=?'"
        />
      </td>
      <td>
        <span class="td-name">${p.nombre}</span>
      </td>
      <td>
        <span class="badge-cat">${etiquetaCategoria(p.categoria)}</span>
      </td>
      <td>${formatearPrecio(p.precio)}</td>
      <td>
        <span class="badge-stock ${badgeStock(p.stock)}">
          ${p.stock} uds
        </span>
      </td>
      <td>
        <div class="table-actions">
          <button class="btn-edit" data-id="${p.id}">Editar</button>
          <button class="btn-delete" data-id="${p.id}">Eliminar</button>
        </div>
      </td>
    </tr>
  `
    )
    .join("");

  return `
    <table class="products-table">
      <thead>
        <tr>
          <th>Imagen</th>
          <th>Nombre</th>
          <th>Categoría</th>
          <th>Precio</th>
          <th>Stock</th>
          <th>Acciones</th>
        </tr>
      </thead>
      <tbody>${filas}</tbody>
    </table>
  `;
}

// Agregar eventos a botones de la tabla
function agregarEventosTabla(container) {
  // Editar
  container.querySelectorAll(".btn-edit").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = parseInt(btn.dataset.id);
      const producto = productos.find((p) => p.id === id);
      if (producto) cargarEdicion(producto);
    });
  });

  // Eliminar
  container.querySelectorAll(".btn-delete").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = parseInt(btn.dataset.id);
      const producto = productos.find((p) => p.id === id);
      if (!producto) return;

      if (!confirm(`¿Eliminar "${producto.nombre}"? Esta acción no se puede deshacer.`)) return;

      try {
        await eliminarProducto(id);
        mostrarToast(`"${producto.nombre}" eliminado`, "success");
        await cargarProductos();
        renderizarTablaCompleta(productos);
      } catch (error) {
        mostrarToast("Error al eliminar el producto", "error");
      }
    });
  });
}

// =============================================
// UTILIDADES
// =============================================

function formatearPrecio(precio) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(precio);
}

function etiquetaCategoria(cat) {
  const mapa = { arriba: "Arriba", abajo: "Abajo", otros: "Otros" };
  return mapa[cat] || cat;
}

function badgeStock(stock) {
  if (stock === 0) return "out";
  if (stock <= 3) return "low";
  return "ok";
}

// Mostrar toast de notificación
function mostrarToast(mensaje, tipo = "default") {
  const container = document.getElementById("admin-toast");
  const toast = document.createElement("div");
  toast.classList.add("toast", tipo);
  toast.textContent = mensaje;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

console.log("Imagen guardada:", imageUrl);
