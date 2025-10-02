import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import { getStorage } from "firebase/storage";
import { getAuth } from "firebase/auth";
import { getFunctions } from "firebase/functions";
import {
  initializeAppCheck,
  ReCaptchaV3Provider,
  getToken
} from "firebase/app-check";

const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.REACT_APP_FIREBASE_DATABASE_URL,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
  measurementId: process.env.REACT_APP_FIREBASE_MEASUREMENT_ID,
};

const appFire = initializeApp(firebaseConfig);
const clave = process.env.REACT_APP_RECAPTCHA_SITE_KEY;

// 🔒 Inicializar App Check con reCAPTCHA v3 — proteger en entorno de navegador
if (typeof window !== "undefined" && !window.__appCheckInitialized) {
  const appCheck = initializeAppCheck(appFire, {
    provider: new ReCaptchaV3Provider(clave),
    isTokenAutoRefreshEnabled: true,
  });
  window.__appCheckInitialized = true;
  window.appCheck = appCheck; // 👈 guardamos el appCheck aquí para usar en frontend

  // 👇 Agrega este log para ver si el token se genera correctamente
  getToken(appCheck, true)
    .then((result) => {

    })
    .catch((err) => {
      console.error("❌ Error generando App Check token:", err.message || err);
    });
}

// ✅ Inicializar servicios
const Data_Base = getDatabase(appFire);
const Storage = getStorage(appFire);
const authh = getAuth(appFire);
const functions = getFunctions(appFire);

export { appFire, Data_Base, Storage, authh, functions };
