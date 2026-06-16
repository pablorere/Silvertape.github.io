/**
 * http-playground/server.js
 * 
 * En este archivo verás cómo estructurar un servidor backend en Node.js de dos formas:
 * 1. Con el módulo nativo de Node.js 'http' (sin instalar nada, ideal para entender el protocolo).
 * 2. Con Express.js (la biblioteca más utilizada y práctica de la industria).
 */

// =========================================================================
// MÉTODOS NATIVOS DE NODE.JS (Cómo funciona bajo el capó)
// =========================================================================

const http = require('http');

/**
 * Cada vez que un cliente (como tu navegador o Fetch) realiza una petición al puerto 3000, 
 * Node.js ejecuta esta función manejadora.
 * 
 * @param {http.IncomingMessage} req - Representa la PETICIÓN (Request). Contiene headers, URL, método, etc.
 * @param {http.ServerResponse} res - Representa la RESPUESTA (Response). Se usa para escribir de vuelta al cliente.
 */
const requestListener = function (req, res) {
  // 1. Configurar Cabeceras CORS (para permitir que tu frontend en index.html llame a este servidor local)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  // Si es una petición OPTIONS (preflight de CORS), respondemos 204 (No Content) de inmediato.
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // 2. Enrutamiento (Routing): Inspeccionamos el método y la URL
  console.log(`[Servidor Nativo] Recibida petición: ${req.method} ${req.url}`);

  if (req.url === '/api/info' && req.method === 'GET') {
    // Respondemos con un 200 OK y JSON
    res.writeHead(200, { 'Content-Type': 'application/json' });
    
    const responseData = {
      message: "¡Hola! Has hecho un GET al servidor nativo.",
      timestamp: new Date().toISOString()
    };
    
    // Convertimos el objeto de JS a texto string para enviarlo por la red
    res.end(JSON.stringify(responseData));

  } else if (req.url === '/api/data' && req.method === 'POST') {
    // Las peticiones POST envían el Body como un stream de datos.
    // Debemos ir acumulando los trozos (chunks) de texto a medida que llegan.
    let bodyChunks = [];
    
    req.on('data', chunk => {
      bodyChunks.push(chunk);
    }).on('end', () => {
      // Unimos los trozos y los convertimos en string
      const rawBody = Buffer.concat(bodyChunks).toString();
      
      try {
        // Parseamos el string JSON a un objeto JS manipulable
        const parsedData = JSON.parse(rawBody);
        
        // Respondemos con código 201 (Created)
        res.writeHead(201, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          message: "Recurso creado con éxito en el servidor",
          recibido: parsedData
        }));
      } catch (error) {
        // Si el cliente envió un JSON mal formado, respondemos con 400 (Bad Request)
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: "El cuerpo de la petición no es un JSON válido" }));
      }
    });

  } else {
    // Si la ruta o método no coinciden, devolvemos un 404 (Not Found)
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: "Ruta o método no encontrados" }));
  }
};

// Creamos la instancia del servidor
const server = http.createServer(requestListener);

// Le decimos al servidor que escuche en el puerto 3000
const PORT = 3000;
server.listen(PORT, () => {
  console.log(`\n🚀 Servidor Nativo corriendo en http://localhost:${PORT}`);
  console.log(`Prueba en tu navegador: http://localhost:${PORT}/api/info`);
  console.log(`Presiona Ctrl + C para detener este servidor.`);
});


// =========================================================================
// MÉTODOS DE LA INDUSTRIA: EXPRESS.JS (Similitudes y diferencias)
// =========================================================================
/*
Para usar Express, primero tendrías que inicializar un proyecto e instalarlo:
  npm init -y
  npm install express

El código equivalente en Express es mucho más limpio y legible:

const express = require('express');
const cors = require('cors'); // Simplifica las políticas CORS
const app = express();

app.use(cors());             // Habilita CORS para cualquier origen
app.use(express.json());     // Middleware que parsea el Body JSON automáticamente (ya no requieres req.on('data'))

// Manejar un GET
app.get('/api/info', (req, res) => {
  res.status(200).json({
    message: "¡Hola desde Express!",
    timestamp: new Date().toISOString()
  });
});

// Manejar un POST
app.post('/api/data', (req, res) => {
  // req.body ya contiene el JSON parseado gracias al middleware
  const datosRecibidos = req.body;
  
  res.status(201).json({
    success: true,
    message: "Recurso creado con éxito",
    recibido: datosRecibidos
  });
});

// Arrancar servidor
app.listen(3000, () => {
  console.log('Servidor Express en http://localhost:3000');
});
*/
