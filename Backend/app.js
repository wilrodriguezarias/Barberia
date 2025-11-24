
const express = require('express');
const multer = require('multer');
const path = require('path');
const app = express();
const tipoRoute = require('./routes/tipoRoute');
const productoRoute = require('./routes/productoRoute');
const clienteRoute = require('./routes/clienteRoute');
const notaRoute = require('./routes/notaRoute');
const usuarioRoute = require('./routes/usuarioRoute'); 
const servicioRoute = require('./routes/servicioRoute');
const paqueteRoute = require('./routes/paqueteRoute');
const citaRoute = require('./routes/citaRoute');
const citaPaqueteRoute = require('./routes/citaPaqueteRoute');
const carritoRoute = require('./routes/carritoRoute');
const ventaRoute = require('./routes/ventaRoute');
const detalleProductoCarritoRoute = require('./routes/detalleProductoCarritoRoute');

const cors = require('cors');
const port = 2288;
var bodyParser = require("body-parser");

app.use(cors());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

// Servir archivos estáticos desde la carpeta images
app.use('/images', express.static(path.join(__dirname, 'images')));
app.use('/public', express.static(__dirname + '/public'));

// Configuración de multer para subida de archivos
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'images/'); // Carpeta donde se guardarán las imágenes
    },
    filename: function (req, file, cb) {
        // Generar nombre único: timestamp + nombre original
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const extension = path.extname(file.originalname);
        const nameWithoutExt = path.parse(file.originalname).name;
        cb(null, nameWithoutExt + '-' + uniqueSuffix + extension);
    }
});

const fileFilter = (req, file, cb) => {
    // Solo permitir imágenes
    if (file.mimetype.startsWith('image/')) {
        cb(null, true);
    } else {
        cb(new Error('Solo se permiten archivos de imagen'), false);
    }
};

const upload = multer({ 
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024 // Límite de 5MB
    }
});

// Ruta para subir imágenes
app.post('/upload-imagen', upload.single('imagen'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ 
                Success: false, 
                Mensaje: 'No se ha seleccionado ningún archivo' 
            });
        }

        // Devolver el nombre del archivo para guardarlo en la BD
        const nombreArchivo = req.file.filename;
        res.json({ 
            Success: true, 
            Data: {
                filename: nombreArchivo,
                path: `images/${nombreArchivo}`,
                url: `http://localhost:${port}/images/${nombreArchivo}`
            }
        });
    } catch (error) {
        res.status(500).json({ 
            Success: false, 
            Mensaje: 'Error al subir la imagen: ' + error.message 
        });
    }
});

// Rutas de la API
app.use('/tipo', tipoRoute);
app.use('/producto', productoRoute);
app.use('/cliente', clienteRoute);
app.use('/nota', notaRoute);
app.use('/usuario', usuarioRoute); 
app.use('/servicio', servicioRoute);
app.use('/paquete', paqueteRoute);
app.use('/cita', citaRoute);
app.use('/cita-paquete', citaPaqueteRoute);
app.use('/carrito', carritoRoute);
app.use('/venta', ventaRoute);
app.use('/detalleProductoCarrito', detalleProductoCarritoRoute);

app.listen(port, () => {
    console.log(`Escuchando en: http://localhost:${port}`);  
});