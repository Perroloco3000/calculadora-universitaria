import React from 'react';
import ReactDOM from 'react-dom/client';
// ¡ERROR CORREGIDO! La ruta correcta desde main.jsx para App.jsx (que está en la misma carpeta) es './App.jsx'
import App from './App.jsx'; 
import './index.css'; 

// Este código busca el div con id="root" en index.html y renderiza la aplicación.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
