// =============================================
// server.js — Backend de la tienda
// =============================================
// Ejecutar con: node server.js
// Puerto: 3000

const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("cloudinary").v2;

const app = express();
const PORT = process.env.PORT || 3000;

// Ruta al archivo de base de datos
const DB_PATH = path.join(__dirname, "db.json");

// ─── Middleware ───────────────────────────────
app.use(cors()); // Permite peticiones desde el frontend
app.use(express.json()); // Parsea JSON en el body
app.use(express.static(__dirname)); // Sirve archivos estáticos (HTML, CSS, JS)

// ─── Helpers ─────────────────────────────────

// Configuración de Cloudinary

cloudinary.config({
  cloud_name: "Root",
  api_key: "122482285779317",
  api_secret: "LdbZU04hzn5fIiSfyUH0zfhMan4"
});

// Leer todos los datos del archivo db.json
function leerDB() {
  try {
    const contenido = fs.readFileSync(DB_PATH, "utf-8");
    return JSON.parse(contenido);
  } catch (error) {
    console.error("Error al leer db.json:", error.message);
    return { productos: [] };
  }
}

// Guardar datos en db.json
function guardarDB(datos) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(datos, null, 2), "utf-8");
    return true;
  } catch (error) {
    console.error("Error al guardar db.json:", error.message);
    return false;
  }
}

// Generar ID único incremental
function generarId(productos) {
  if (productos.length === 0) return 1;
  const ids = productos.map((p) => p.id);
  return Math.max(...ids) + 1;
}

// ─── Rutas API ───────────────────────────────

// Configuración de almacenamiento para multer y Cloudinary
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "tienda",
    allowed_formats: ["jpg", "png", "webp"]
  }
});
const upload = multer({ storage });
// GET /productos — Traer todos los productos
app.get("/productos", (req, res) => {
  const db = leerDB();
  res.json(db.productos);
});

// GET /productos/:id — Traer un producto por ID
app.get("/productos/:id", (req, res) => {
  const db = leerDB();
  const id = parseInt(req.params.id);
  const producto = db.productos.find((p) => p.id === id);

  if (!producto) {
    return res.status(404).json({ error: "Producto no encontrado" });
  }

  res.json(producto);
});

// POST /productos — Crear un producto nuevo
app.post("/productos", (req, res) => {
  const { nombre, precio, categoria, imagen, stock } = req.body;

  // Validación básica
  if (!nombre || !precio || !categoria) {
    return res
      .status(400)
      .json({ error: "Nombre, precio y categoría son requeridos" });
  }

  const db = leerDB();

  const nuevoProducto = {
    id: generarId(db.productos),
    nombre: nombre.trim(),
    precio: parseFloat(precio),
    categoria: categoria.trim(),
    imagen: imagen || "https://via.placeholder.com/400x500?text=Sin+imagen",
    stock: parseInt(stock) || 0,
  };

  db.productos.push(nuevoProducto);

  if (!guardarDB(db)) {
    return res.status(500).json({ error: "Error al guardar el producto" });
  }

  res.status(201).json(nuevoProducto);
});

// PUT /productos/:id — Editar un producto
app.put("/productos/:id", (req, res) => {
  const db = leerDB();
  const id = parseInt(req.params.id);
  const index = db.productos.findIndex((p) => p.id === id);

  if (index === -1) {
    return res.status(404).json({ error: "Producto no encontrado" });
  }

  // Mezclar datos existentes con los nuevos (partial update)
  const productoActualizado = {
    ...db.productos[index],
    ...req.body,
    id, // Preservar el ID original
  };

  db.productos[index] = productoActualizado;

  if (!guardarDB(db)) {
    return res.status(500).json({ error: "Error al actualizar el producto" });
  }

  res.json(productoActualizado);
});

// DELETE /productos/:id — Eliminar un producto
app.delete("/productos/:id", (req, res) => {
  const db = leerDB();
  const id = parseInt(req.params.id);
  const index = db.productos.findIndex((p) => p.id === id);

  if (index === -1) {
    return res.status(404).json({ error: "Producto no encontrado" });
  }

  const productoEliminado = db.productos[index];
  db.productos.splice(index, 1);

  if (!guardarDB(db)) {
    return res.status(500).json({ error: "Error al eliminar el producto" });
  }

  res.json({ mensaje: "Producto eliminado", producto: productoEliminado });
});


// Configuración de almacenamiento


// Ruta para subir imagen
app.post("/upload", upload.single("imagen"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No se subió imagen" });
  }

  res.json({
    url: req.file.path
  });
});

// ─── Manejo de rutas no encontradas ──────────
app.use((req, res) => {
  res.status(404).json({ error: "Ruta no encontrada" });
});

// ─── Iniciar servidor ─────────────────────────
app.listen(PORT, () => {
  console.log(`✅ Servidor corriendo en http://localhost:${PORT}`);
  console.log(`📦 Base de datos: ${DB_PATH}`);
  console.log(`🛍️  Tienda: http://localhost:${PORT}/index.html`);
  console.log(`⚙️  Admin:  http://localhost:${PORT}/admin.html`);
});

