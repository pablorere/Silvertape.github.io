document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const requestMethod = document.getElementById('request-method');
  const requestUrl = document.getElementById('request-url');
  const presetButtons = document.querySelectorAll('.preset-btn');
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');
  const bodyTabBtn = document.getElementById('body-tab-btn');
  const headersList = document.getElementById('headers-list');
  const btnAddHeader = document.getElementById('btn-add-header');
  const headersCount = document.getElementById('headers-count');
  const requestBody = document.getElementById('request-body');
  const bodyValidation = document.getElementById('body-validation');
  const btnSendRequest = document.getElementById('btn-send-request');
  
  // Visualizer elements
  const nodeClient = document.querySelector('.node-client');
  const nodeServer = document.querySelector('.node-server');
  const flowLine = document.getElementById('flow-line');
  const rawRequestText = document.getElementById('raw-request-text');
  const rawResponseText = document.getElementById('raw-response-text');
  const requestRawExpl = document.getElementById('request-raw-explanation');
  const responseRawExpl = document.getElementById('response-raw-explanation');
  
  // Response elements
  const statusContainer = document.getElementById('status-container');
  const responseStatus = document.getElementById('response-status');
  const responseStatusText = document.getElementById('response-status-text');
  const responseStatusDesc = document.getElementById('response-status-desc');
  const responseBodyContent = document.getElementById('response-body-content');
  const responseHeadersList = document.getElementById('response-headers-list');
  
  // Code Snippet elements
  const snippetButtons = document.querySelectorAll('.snippet-btn');
  const codeSnippetContent = document.getElementById('code-snippet-content');
  
  // State
  let activeSnippetLang = 'js-fetch';
  let isSending = false;
  
  // Dictionary of status code explanations
  const statusExplanations = {
    200: 'OK. El servidor procesó la petición con éxito y devuelve los datos solicitados.',
    201: 'Created. El recurso se ha creado correctamente en el servidor.',
    202: 'Accepted. La petición ha sido aceptada para procesamiento, pero no ha terminado.',
    204: 'No Content. Éxito. El servidor procesó la petición pero no necesita devolver cuerpo.',
    301: 'Moved Permanently. La dirección de este recurso cambió permanentemente.',
    302: 'Found. El recurso está temporalmente en otra dirección URL.',
    304: 'Not Modified. El recurso no ha cambiado desde la última petición (caché útil).',
    400: 'Bad Request. El servidor no entiende tu petición (datos incorrectos o JSON mal formado).',
    401: 'Unauthorized. No estás autenticado. Necesitas identificarte para acceder.',
    403: 'Forbidden. Entendido por el servidor, pero tienes prohibido el acceso (permisos insuficientes).',
    404: 'Not Found. El recurso no existe en el servidor. Revisa la URL.',
    405: 'Method Not Allowed. El método HTTP usado (ej. POST) no es soportado por este recurso.',
    409: 'Conflict. Conflicto con el estado actual del recurso (ej. usuario ya registrado).',
    422: 'Unprocessable Entity. Los datos son válidos en formato pero tienen errores lógicos.',
    429: 'Too Many Requests. Has superado la cuota de peticiones permitidas en poco tiempo.',
    500: 'Internal Server Error. El servidor falló internamente al procesar tu solicitud.',
    502: 'Bad Gateway. El servidor recibió una respuesta inválida del servidor upstream.',
    503: 'Service Unavailable. El servidor está temporalmente fuera de servicio (mantenimiento o sobrecarga).',
    504: 'Gateway Timeout. El servidor tardó demasiado tiempo en responder.'
  };

  // -------------------------------------------------------------
  // TAB NAVIGATION
  // -------------------------------------------------------------
  function setupTabs(headerSelector, paneSelector) {
    const containers = document.querySelectorAll(headerSelector);
    containers.forEach(container => {
      const buttons = container.querySelectorAll('.tab-btn');
      buttons.forEach(btn => {
        btn.addEventListener('click', () => {
          if (btn.disabled) return;
          // Deactivate all in this container
          buttons.forEach(b => b.classList.remove('active'));
          const parent = container.parentElement;
          const panes = parent.querySelectorAll(paneSelector);
          panes.forEach(pane => pane.classList.remove('active'));
          
          // Activate current
          btn.classList.add('active');
          const tabId = btn.getAttribute('data-tab');
          const targetPane = parent.querySelector(`#tab-${tabId}`);
          if (targetPane) targetPane.classList.add('active');
        });
      });
    });
  }
  setupTabs('.tabs-container:not(.response-tabs) .tabs-header', '.tab-pane');
  setupTabs('.response-tabs .tabs-header', '.tab-pane');

  // Code Snippet selector
  snippetButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      snippetButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeSnippetLang = btn.getAttribute('data-lang');
      updateCodeSnippet();
    });
  });

  // -------------------------------------------------------------
  // HEADERS BUILDER
  // -------------------------------------------------------------
  function updateHeadersCount() {
    const rows = headersList.querySelectorAll('.header-row').length;
    headersCount.textContent = rows;
  }

  function addHeaderRow(key = '', val = '', isLocked = false) {
    const row = document.createElement('div');
    row.className = `header-row ${isLocked ? 'header-default' : ''}`;
    
    row.innerHTML = `
      <input type="text" class="header-key" value="${key}" placeholder="Clave (Key)" ${isLocked ? 'readonly' : ''}>
      <input type="text" class="header-value" value="${val}" placeholder="Valor (Value)" ${isLocked ? 'readonly' : ''}>
      <button class="btn-remove-header" ${isLocked ? 'disabled' : ''}>
        <i class="fa-solid ${isLocked ? 'fa-lock' : 'fa-trash'}"></i>
      </button>
    `;
    
    if (!isLocked) {
      row.querySelector('.btn-remove-header').addEventListener('click', () => {
        row.remove();
        updateHeadersCount();
        updateRawRequestText();
        updateCodeSnippet();
      });
      
      row.querySelectorAll('input').forEach(input => {
        input.addEventListener('input', () => {
          updateRawRequestText();
          updateCodeSnippet();
        });
      });
    }
    
    headersList.appendChild(row);
    updateHeadersCount();
  }

  btnAddHeader.addEventListener('click', () => {
    addHeaderRow('', '');
  });

  // Get current headers as object
  function getHeadersObject() {
    const headers = {};
    const rows = headersList.querySelectorAll('.header-row');
    rows.forEach(row => {
      const key = row.querySelector('.header-key').value.trim();
      const val = row.querySelector('.header-value').value.trim();
      if (key) {
        headers[key] = val;
      }
    });
    return headers;
  }

  // -------------------------------------------------------------
  // METHOD CHANGE & INPUT EVENT LISTENERS
  // -------------------------------------------------------------
  function handleMethodChange() {
    const method = requestMethod.value;
    
    // Change select dropdown glow style
    requestMethod.className = `method-${method}`;
    
    // Enable/disable body tab based on method
    if (method === 'GET' || method === 'DELETE') {
      bodyTabBtn.disabled = true;
      bodyTabBtn.classList.remove('active');
      // If we were on body tab, switch to headers tab
      if (document.getElementById('tab-body').classList.contains('active')) {
        document.querySelector('[data-tab="headers"]').click();
      }
      // Remove content-type headers if present
      removeContentTypeHeader();
    } else {
      bodyTabBtn.disabled = false;
      // Proactively add Content-Type: application/json header
      ensureContentTypeHeader();
    }
    
    updateRawRequestText();
    updateCodeSnippet();
  }

  function ensureContentTypeHeader() {
    const headers = getHeadersObject();
    const hasContentType = Object.keys(headers).some(k => k.toLowerCase() === 'content-type');
    if (!hasContentType) {
      addHeaderRow('Content-Type', 'application/json');
    }
  }

  function removeContentTypeHeader() {
    const rows = headersList.querySelectorAll('.header-row');
    rows.forEach(row => {
      const keyInput = row.querySelector('.header-key');
      if (keyInput && keyInput.value.toLowerCase() === 'content-type' && !keyInput.hasAttribute('readonly')) {
        row.remove();
      }
    });
    updateHeadersCount();
  }

  requestMethod.addEventListener('change', handleMethodChange);
  requestUrl.addEventListener('input', () => {
    updateRawRequestText();
    updateCodeSnippet();
  });
  requestBody.addEventListener('input', () => {
    validateJson();
    updateRawRequestText();
    updateCodeSnippet();
  });

  function validateJson() {
    const text = requestBody.value.trim();
    if (!text) {
      bodyValidation.textContent = 'Vacío';
      bodyValidation.className = 'editor-status';
      return true;
    }
    try {
      JSON.parse(text);
      bodyValidation.textContent = 'JSON Válido';
      bodyValidation.className = 'editor-status';
      return true;
    } catch (e) {
      bodyValidation.textContent = 'JSON Inválido';
      bodyValidation.className = 'editor-status invalid';
      return false;
    }
  }

  // -------------------------------------------------------------
  // PRESET CLICKS
  // -------------------------------------------------------------
  presetButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      presetButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      const method = btn.getAttribute('data-method');
      const url = btn.getAttribute('data-url');
      const bodyType = btn.getAttribute('data-body-type');
      
      // Update values
      requestMethod.value = method;
      requestUrl.value = url;
      
      // Reset headers list to only default
      headersList.innerHTML = '';
      addHeaderRow('Accept', 'application/json', true);
      
      if (bodyType === 'json') {
        ensureContentTypeHeader();
        requestBody.value = JSON.stringify({
          title: "Mi primera petición",
          body: "Esto es el contenido del body",
          userId: 1
        }, null, 2);
      } else {
        requestBody.value = '';
      }
      
      validateJson();
      handleMethodChange();
    });
  });

  // -------------------------------------------------------------
  // TEXT & CODE GENERATION
  // -------------------------------------------------------------
  
  // Format the raw HTTP request text as it is sent over the wire
  function updateRawRequestText() {
    const method = requestMethod.value;
    const urlStr = requestUrl.value.trim();
    let path = '/';
    let host = 'localhost';
    
    try {
      const parsedUrl = new URL(urlStr || 'https://example.com');
      path = parsedUrl.pathname + parsedUrl.search;
      host = parsedUrl.host;
    } catch(e) {
      // Allow partial typing
      if (urlStr) {
        const parts = urlStr.replace(/^(https?:\/\/)?/, '').split('/');
        host = parts[0] || 'example.com';
        path = '/' + parts.slice(1).join('/');
      }
    }
    
    let raw = `${method} ${path} HTTP/1.1\n`;
    raw += `Host: ${host}\n`;
    
    const headers = getHeadersObject();
    Object.entries(headers).forEach(([k, v]) => {
      raw += `${k}: ${v}\n`;
    });
    
    if (method !== 'GET' && method !== 'DELETE' && requestBody.value.trim()) {
      const body = requestBody.value.trim();
      const length = new TextEncoder().encode(body).length;
      // Only show content-length if it's not already overridden
      if (!Object.keys(headers).some(k => k.toLowerCase() === 'content-length')) {
        raw += `Content-Length: ${length}\n`;
      }
      raw += `\n${body}`;
    } else {
      raw += `\n`;
    }
    
    rawRequestText.textContent = raw.trim();
    
    // Provide a simple explanation
    requestRawExpl.innerHTML = `
      Petición de tipo <strong>${method}</strong> al host <code>${host}</code>.
      ${Object.keys(headers).length > 0 ? `Incluye ${Object.keys(headers).length} cabeceras.` : ''} 
      ${(method !== 'GET' && method !== 'DELETE' && requestBody.value.trim()) ? 'Envía un cuerpo de datos (payload) en formato plano.' : 'No envía cuerpo de datos.'}
    `;
  }

  // Generate code snippets
  function updateCodeSnippet() {
    const method = requestMethod.value;
    const url = requestUrl.value.trim() || 'https://jsonplaceholder.typicode.com/posts/1';
    const headers = getHeadersObject();
    const bodyStr = requestBody.value.trim();
    const hasBody = (method !== 'GET' && method !== 'DELETE' && bodyStr);
    
    let code = '';
    
    if (activeSnippetLang === 'js-fetch') {
      code += `// Haciendo una llamada con la API nativa de JavaScript Fetch\n`;
      
      const options = {
        method: method
      };
      
      if (Object.keys(headers).length > 0) {
        options.headers = headers;
      }
      
      if (hasBody) {
        try {
          // Parse JSON so it can be reformatted or used directly
          const parsed = JSON.parse(bodyStr);
          options.body = `JSON.stringify(${JSON.stringify(parsed, null, 2).replace(/\n/g, '\n  ')})`;
        } catch(e) {
          options.body = `\`${bodyStr}\``;
        }
      }
      
      code += `fetch('${url}', {\n`;
      code += `  method: '${options.method}',\n`;
      
      if (options.headers) {
        code += `  headers: {\n`;
        Object.entries(options.headers).forEach(([k, v]) => {
          code += `    '${k}': '${v}',\n`;
        });
        code += `  },\n`;
      }
      
      if (options.body) {
        if (options.body.startsWith('JSON.stringify')) {
          code += `  body: ${options.body}\n`;
        } else {
          code += `  body: ${options.body}\n`;
        }
      } else {
        // remove trailing comma if no body
        code = code.replace(/,\n$/, '\n');
      }
      
      code += `})\n`;
      code += `  .then(response => {\n`;
      code += `    console.log('Status Code:', response.status); // Ej: 200, 404\n`;
      code += `    return response.json();\n`;
      code += `  })\n`;
      code += `  .then(data => {\n`;
      code += `    console.log('Respuesta Recibida:', data);\n`;
      code += `  })\n`;
      code += `  .catch(error => {\n`;
      code += `    console.error('Error en la llamada:', error);\n`;
      code += `  });`;
      
    } else if (activeSnippetLang === 'curl') {
      code += `# Comando cURL para ejecutar en la terminal\n`;
      code += `curl -X ${method} "${url}" \\\n`;
      
      Object.entries(headers).forEach(([k, v]) => {
        code += `  -H "${k}: ${v}" \\\n`;
      });
      
      if (hasBody) {
        // Escape quotes for bash/cmd
        const escapedBody = bodyStr.replace(/"/g, '\\"').replace(/\n/g, '');
        code += `  -d "${escapedBody}" \\\n`;
      }
      
      // Remove trailing slash and newline
      code = code.trim().replace(/\\$/, '');
      
    } else if (activeSnippetLang === 'express') {
      let path = '/';
      try {
        const parsedUrl = new URL(url);
        path = parsedUrl.pathname;
      } catch(e) {
        if (url) {
          const match = url.match(/https?:\/\/[^\/]+(\/.*)/);
          path = match ? match[1] : '/';
        }
      }
      
      // Clean up path variables for Express demonstration
      // If it ends with a number (e.g. /posts/1), convert it to Express params route (/posts/:id)
      let expressPath = path;
      const endsWithNumber = /\/\d+$/.test(path);
      if (endsWithNumber) {
        expressPath = path.replace(/\/\d+$/, '/:id');
      }
      
      code += `// Servidor en Express.js (Node.js) recibiendo y respondiendo esta llamada\n`;
      code += `const express = require('express');\n`;
      code += `const app = express();\n\n`;
      code += `// Middleware necesario para entender JSON en el body\n`;
      code += `app.use(express.json());\n\n`;
      
      code += `// Manejador para el método ${method} en la ruta ${expressPath}\n`;
      code += `app.${method.toLowerCase()}('${expressPath}', (req, res) => {\n`;
      
      if (endsWithNumber) {
        code += `  const { id } = req.params; // Captura el parámetro de la URL (id)\n`;
      }
      
      if (Object.keys(headers).length > 0) {
        code += `  console.log('Cabeceras del cliente:', req.headers);\n`;
      }
      
      if (hasBody) {
        code += `  const { `;
        try {
          const parsed = JSON.parse(bodyStr);
          code += Object.keys(parsed).join(', ');
        } catch(e) {
          code += 'payload';
        }
        code += ` } = req.body; // Captura el body enviado\n`;
      }
      
      code += `\n`;
      code += `  // Lógica del servidor (ej: consultar base de datos, guardar registro...)\n`;
      
      code += `\n  // Responder al cliente con un código de estado y datos JSON\n`;
      if (method === 'POST') {
        code += `  res.status(201).json({\n`;
        code += `    success: true,\n`;
        code += `    message: 'Recurso creado con éxito',\n`;
        code += `    data: req.body\n`;
        code += `  });\n`;
      } else if (method === 'DELETE') {
        code += `  res.status(200).json({\n`;
        code += `    success: true,\n`;
        code += `    message: \`Recurso con ID \${id} eliminado correctamente\`\n`;
        code += `  });\n`;
      } else {
        code += `  res.status(200).json({\n`;
        code += `    success: true,\n`;
        code += `    data: { id: ${endsWithNumber ? 'id' : '1'}, title: 'Ejemplo del Servidor' }\n`;
        code += `  });\n`;
      }
      
      code += `});\n\n`;
      code += `app.listen(3000, () => {\n`;
      code += `  console.log('Servidor corriendo en el puerto 3000');\n`;
      code += `});`;
    }
    
    codeSnippetContent.textContent = code;
  }

  // -------------------------------------------------------------
  // SEND REQUEST & ANIMATIONS
  // -------------------------------------------------------------
  async function makeRequest() {
    if (isSending) return;
    
    const method = requestMethod.value;
    const url = requestUrl.value.trim();
    
    if (!url) {
      alert('Por favor introduce una URL válida.');
      return;
    }
    
    if (!validateJson()) {
      alert('El cuerpo de la petición (Body) tiene un JSON inválido. Por favor corrígelo antes de enviar.');
      return;
    }
    
    isSending = true;
    btnSendRequest.disabled = true;
    btnSendRequest.querySelector('span').textContent = 'Enviando...';
    btnSendRequest.querySelector('i').className = 'fa-solid fa-circle-notch fa-spin';
    
    // Reset status container style
    statusContainer.className = 'status-container empty';
    responseStatus.textContent = '...';
    responseStatusText.textContent = 'Conectando';
    responseStatusDesc.textContent = 'Abriendo canal TCP y resolviendo DNS...';
    
    rawResponseText.textContent = 'Enviando petición a través de la red...';
    responseRawExpl.textContent = 'Esperando cabeceras de respuesta del servidor...';
    
    // --- ANIMATION STEP 1: CLIENT SENDS REQUEST ---
    nodeClient.classList.add('active');
    nodeServer.classList.remove('active');
    flowLine.className = 'flow-line flow-sending';
    
    const startTime = performance.now();
    
    try {
      const headers = getHeadersObject();
      const options = {
        method: method,
        headers: headers
      };
      
      if (method !== 'GET' && method !== 'DELETE') {
        const bodyStr = requestBody.value.trim();
        if (bodyStr) {
          options.body = bodyStr;
        }
      }
      
      // Trigger the fetch call
      const response = await fetch(url, options);
      const endTime = performance.now();
      const duration = Math.round(endTime - startTime);
      
      // --- ANIMATION STEP 2: SERVER RESPONDS ---
      nodeServer.classList.add('active');
      flowLine.className = 'flow-line flow-receiving';
      
      // Delay slightly for visual effect
      await new Promise(r => setTimeout(r, 600));
      
      flowLine.className = 'flow-line'; // reset flow pulse
      nodeClient.classList.add('active');
      nodeServer.classList.add('active');
      
      // Display raw HTTP response head
      let rawRes = `HTTP/1.1 ${response.status} ${response.statusText}\n`;
      response.headers.forEach((value, key) => {
        // capitalise headers appropriately for output display
        const capitalKey = key.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('-');
        rawRes += `${capitalKey}: ${value}\n`;
      });
      rawResponseText.textContent = rawRes;
      
      // Update response status badge
      responseStatus.textContent = response.status;
      responseStatusText.textContent = response.statusText;
      responseStatusDesc.textContent = `${statusExplanations[response.status] || 'Respuesta recibida.'} Tiempo de respuesta: ${duration}ms.`;
      
      // Set status class style
      if (response.status >= 200 && response.status < 300) {
        statusContainer.className = 'status-container success';
      } else if (response.status >= 400 && response.status < 500) {
        statusContainer.className = 'status-container client-error';
      } else if (response.status >= 500) {
        statusContainer.className = 'status-container server-error';
      }
      
      // Parse Response Body
      const contentType = response.headers.get('content-type') || '';
      let bodyText = '';
      
      if (contentType.includes('application/json')) {
        try {
          const json = await response.json();
          bodyText = JSON.stringify(json, null, 2);
        } catch(e) {
          bodyText = '// No se pudo parsear como JSON, mostrando texto plano:\n' + await response.text();
        }
      } else {
        bodyText = await response.text();
      }
      
      responseBodyContent.textContent = bodyText || '// Cuerpo de respuesta vacío';
      
      // Build Response Headers Table
      responseHeadersList.innerHTML = '';
      let headersCount = 0;
      response.headers.forEach((value, key) => {
        headersCount++;
        const row = document.createElement('tr');
        row.innerHTML = `
          <td>${key}</td>
          <td>${value}</td>
        `;
        responseHeadersList.appendChild(row);
      });
      
      if (headersCount === 0) {
        responseHeadersList.innerHTML = `<tr><td colspan="2" class="empty-table">No se recibieron headers de respuesta.</td></tr>`;
      }
      
      responseRawExpl.innerHTML = `
        El servidor devolvió una respuesta con código <strong>${response.status}</strong>. 
        El canal de red transmitió <strong>${headersCount} cabeceras</strong> y un cuerpo de datos en formato <code>${contentType.split(';')[0]}</code>.
      `;
      
    } catch (error) {
      // Handle Network or CORS errors
      console.error(error);
      
      // Delay slightly for visual effect
      await new Promise(r => setTimeout(r, 600));
      
      flowLine.className = 'flow-line';
      nodeClient.classList.add('active');
      nodeServer.classList.remove('active');
      
      statusContainer.className = 'status-container server-error';
      responseStatus.textContent = 'ERR';
      responseStatusText.textContent = 'Network / CORS Error';
      responseStatusDesc.textContent = 'La petición falló. Causas comunes: El host no existe, no tienes internet, o el servidor bloqueó la petición por CORS.';
      
      rawResponseText.textContent = `HTTP/1.1 0 Connection Failed\nError: ${error.message}`;
      responseBodyContent.textContent = `// Error de conexión o CORS:\n// ${error.message}\n\n// Nota conceptual de CORS:\n// Si estás llamando a una API externa, es posible que el servidor\n// no tenga habilitada la cabecera 'Access-Control-Allow-Origin' para permitir\n// llamadas directas desde navegadores de desarrollo locales (orígenes locales).`;
      
      responseHeadersList.innerHTML = `<tr><td colspan="2" class="empty-table">No hay cabeceras. La conexión falló.</td></tr>`;
      responseRawExpl.innerHTML = `La conexión de red falló en la capa TCP o fue rechazada por políticas CORS en el cliente.`;
    } finally {
      isSending = false;
      btnSendRequest.disabled = false;
      btnSendRequest.querySelector('span').textContent = 'Enviar Petición';
      btnSendRequest.querySelector('i').className = 'fa-solid fa-paper-plane';
    }
  }

  btnSendRequest.addEventListener('click', makeRequest);

  // -------------------------------------------------------------
  // COPY TO CLIPBOARD
  // -------------------------------------------------------------
  const copyButtons = document.querySelectorAll('.btn-copy-raw');
  copyButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        navigator.clipboard.writeText(targetEl.textContent).then(() => {
          const originalIcon = btn.innerHTML;
          btn.innerHTML = '<i class="fa-solid fa-check" style="color: var(--color-get)"></i>';
          setTimeout(() => {
            btn.innerHTML = originalIcon;
          }, 1500);
        });
      }
    });
  });

  // -------------------------------------------------------------
  // INITIAL RUN
  // -------------------------------------------------------------
  // Set default initial state (Accept header & default GET values)
  addHeaderRow('Accept', 'application/json', true);
  handleMethodChange();
});
