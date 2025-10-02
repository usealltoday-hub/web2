import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PanelControl from './components/PanelControl';
import DetailScreen from './components/ProductDetail'
import {  authh, appFire } from './firebase'; // ✅ correcto
import axios from 'axios';
import {  signInWithCustomToken } from 'firebase/auth';
import { getToken } from "firebase/app-check";

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);


  
  // Verificar si el usuario ya está autenticado en el localStorage
  useEffect(() => {
    const loggedIn = localStorage.getItem('isLoggedIn');
    if (loggedIn === 'true') {
      setIsAuthenticated(true); // Si está autenticado, permite acceder a las rutas
    }
  }, []);
const url = process.env.REACT_APP_SERVER_URL

    useEffect(() => {
      const requestAccess = async () => {
        const lastRequestTime = localStorage.getItem("lastRequestTime");
        const currentTime = Date.now();
  
        // Verifica si han pasado menos de 24 horas
        if (lastRequestTime && currentTime - lastRequestTime < 24 * 60 * 60 * 1000) {
          return;
        }
  
        const auth = authh;// ✅ correcto

  
        try {
          // 🔐 Obtener token App Check del navegador
          const appCheck = window.appCheck || null;
          const { token: appCheckToken } = await getToken(appCheck, true);
  
          // ✉️ Datos para fingerprint web
          const fingerprint = {
            brand: "web",
            os: navigator.platform,
            expoVersion: navigator.userAgent,
          };
  
          // 🚀 Solicitud al servidor
          const response = await axios.post(
           url,
            {
              fingerprint,
            },
            {
              headers: {
                "Content-Type": "application/json",
                "x-firebase-appcheck": appCheckToken,
              },
            }
          );
  
          const { token } = response.data;
  
          // ✅ Autentica al usuario con token personalizado
          const userCredential = await signInWithCustomToken(auth, token);
         
  
          // 🕒 Guarda hora de solicitud
          localStorage.setItem("lastRequestTime", currentTime);
        } catch (error) {
          console.error("❌ Error solicitando acceso:", error.response?.data || error.message);
        }
      };
  
      requestAccess();
    }, []);
  
  

  
  return (
    <Router>
      <div>
        <Routes>
          {/* Ruta al Panel de Control */}
          <Route 
            path="/" 
            element={<PanelControl setIsAuthenticated={setIsAuthenticated} />} 
          />
          {/* Ruta protegida: New Screen */}
          <Route 
            path="/new-screen" 
            element={isAuthenticated ? <DetailScreen/> : <Navigate to="/" />} 
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
