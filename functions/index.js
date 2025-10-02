const functions = require('firebase-functions');
const admin = require('firebase-admin');
const axios = require('axios');
const dotenv = require('dotenv');
const translate = require("@vitalets/google-translate-api"); // Librería correcta
const cors = require('cors');
const serviceAccount = require('./SuperUsuario.json'); // Ruta a la clave JSON
dotenv.config(); // Cargar variables del archivo .env
const crypto = require("crypto");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: 'https://projectx1-8e70f-default-rtdb.firebaseio.com/', // Reemplaza con tu URL de Firebase Realtime Database
});




exports.desactivarNegocios = functions.pubsub.schedule('30 22 * * *').timeZone('America/Mexico_City').onRun(async (context) => {
    const db = admin.database();
    const currentTime = new Date().getTime();

    // Lógica para desactivar negocios en tiempo real
    const negociosRef = db.ref('restaurantData');
    const snapshot = await negociosRef.once('value');
    const negocios = snapshot.val();

    for (const negocioId in negocios) {
        const negocio = negocios[negocioId];

        if (negocio.fechaDesactivacion && negocio.activo) {
            const fechaDesactivacion = negocio.fechaDesactivacion;

            if (currentTime >= fechaDesactivacion) {
                await negociosRef.child(negocioId).update({
                    activo: false,
                    fechaDesactivacion: null,
                });
            }
        }
    }

    return null;
});
const corsHandler = cors({
  origin: function (origin, callback) {
    const allowedOrigins = [
      "http://localhost:3000",
      "https://www.sitespinkyx1.xyz",
      "https://sitespinkyx1.xyz",
      "https://api.lvbycristiansoto.shop"

    ];
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.warn("❌ Origen no permitido:", origin);
      callback(new Error("CORS no permitido"));
    }
  },
  methods: ["GET", "POST", "OPTIONS"], // 👈 incluye OPTIONS
  allowedHeaders: ["Content-Type", "x-access-key", "x-firebase-appcheck"],
  credentials: true,
});

// Obtener variables de entorno de Firebase Config
const PEXELS_API_URL = functions.config().pexels.url || "https://api.pexels.com/v1/search";
const PEXELS_API_KEY = functions.config().pexels.key;

exports.searchImages = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    try {
      const themes = req.query.query;
      const page = req.query.page || Math.floor(Math.random() * 10) + 1; // Página aleatoria entre 1 y 10

      if (!themes) {
        return res.status(400).json({ error: "Query parameter is required" });
      }

      console.log("Temas recibidos:", themes);
      console.log("Usando página:", page);
      console.log("API Key usada:", PEXELS_API_KEY);

      // Separar los temas por comas
      const themeArray = themes.split(",").map((t) => t.trim());

      // Traducir cada tema al inglés
      const translatedThemes = await Promise.all(
        themeArray.map(async (theme) => {
          try {
            const translation = await translate(theme, { from: "es", to: "en" });
            return translation.text;
          } catch (error) {
            console.error("Error traduciendo:", error);
            return theme;
          }
        })
      );

      let allImages = new Set(); // Usamos un Set para evitar imágenes repetidas

      for (const query of translatedThemes) {
        console.log("Buscando imágenes para:", query);

        const response = await axios.get(PEXELS_API_URL, {
          params: { query, per_page: 3, page, orientation: "landscape", size: "medium" },
          headers: { Authorization: PEXELS_API_KEY },
        });

        response.data.photos.forEach((photo) => {
          allImages.add(JSON.stringify({
            src: photo.src?.medium || "",
            alt: photo.alt || "Imagen sin descripción",
            photographer: photo.photographer || "Desconocido",
          }));
        });
      }

      // Convertir Set a array y parsear los objetos
      res.status(200).json([...allImages].map((item) => JSON.parse(item)));
    } catch (error) {
      console.error("Error al obtener imágenes:", error);
      res.status(500).json({ error: "Error al obtener imágenes." });
    }
  });
});
const accessKey = functions.config().app.access_key;
const webkeys = functions.config().app.web_uid;
const appkeys = functions.config().app.app_uid;
const APP_ID_APP = functions.config().app.app_appid;
const APP_ID_WEB = functions.config().app.app_webid;

// Clave de acceso y UIDs predefinidos
const ACCESS_KEY = accessKey;
const PREDEFINED_UIDS = {
  web: webkeys, // UID predefinido para la web
  app: appkeys, // UID predefinido para la app
};
const blockedFingerprints = new Set();
const rateLimitMap = new Map();
const invalidAppCheckMap = new Map();
const RATE_LIMIT = 300;
const WINDOW_MS = 60000;
const INVALID_TOKEN_LIMIT = 5;

exports.issueAppCheckToken = functions.https.onRequest((req, res) => {
  corsHandler(req, res, async () => {
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;

    const now = Date.now();
    const entry = rateLimitMap.get(ip) || { count: 0, last: now };
    if (now - entry.last > WINDOW_MS) {
      rateLimitMap.set(ip, { count: 1, last: now });
    } else {
      entry.count++;
      rateLimitMap.set(ip, entry);
    }

    const key = req.headers['x-access-key'];
    const { clientType, fingerprint } = req.body;

    if (key !== ACCESS_KEY) {
      return res.status(403).send("Clave inválida");
    }

    if (!clientType || !fingerprint) {
      return res.status(400).send("Faltan datos requeridos");
    }

    const appId = clientType === 'app' ? APP_ID_APP : clientType === 'web' ? APP_ID_WEB : null;
    if (!appId) {
      return res.status(400).send("Tipo de cliente inválido");
    }

    try {
      const token = await admin.appCheck().createToken(appId);
      return res.status(200).json({ token: token.token, expireTimeMillis: token.expireTimeMillis });
    } catch (err) {
      console.error("Error generando token App Check:", err);
      return res.status(500).send("Error generando App Check token");
    }
  });
});

exports.grantAccess = functions
  .runWith({ timeoutSeconds: 30 })
  .https.onRequest((req, res) => {
    corsHandler(req, res, async () => {
      const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;

      const now = Date.now();
      const entry = rateLimitMap.get(ip) || { count: 0, last: now };
      if (now - entry.last > WINDOW_MS) {
        rateLimitMap.set(ip, { count: 1, last: now });
      } else {
        entry.count++;
        rateLimitMap.set(ip, entry);
      }

      const { accessKey, userType, fingerprint } = req.body;
      const clientType = userType;

      if (accessKey !== ACCESS_KEY) return res.status(403).send("Clave inválida");
      if (!PREDEFINED_UIDS[clientType]) return res.status(400).send("Tipo inválido");
      if (!fingerprint || !fingerprint.brand || !fingerprint.os || !fingerprint.expoVersion) {
        return res.status(400).send("Fingerprint inválido");
      }

      const fingerprintHash = crypto.createHash("sha256").update(JSON.stringify(fingerprint)).digest("hex");
      if (blockedFingerprints.has(fingerprintHash)) {
        return res.status(403).send("Dispositivo bloqueado");
      }

      const appCheckToken = req.headers['x-firebase-appcheck'];
      if (!appCheckToken) {
        console.warn("Solicitud sin App Check");
        return res.status(403).send("App Check no proporcionado");
      }

      try {
        const decodedToken = await admin.appCheck().verifyToken(appCheckToken);

        // 🔐 Validación por appId según el tipo de cliente
        if (clientType === "web" && decodedToken.appId !== APP_ID_WEB) {
          console.warn("App Check token no pertenece a la App Web esperada");
          return res.status(403).send("Origen no autorizado (web)");
        }

        if (clientType === "app" && decodedToken.appId !== APP_ID_APP) {
          console.warn("App Check token no pertenece a la App Móvil esperada");
          return res.status(403).send("Origen no autorizado (app)");
        }

      } catch (err) {
        console.error("App Check inválido:", err);
        const invalid = invalidAppCheckMap.get(ip) || 0;
        if (invalid + 1 >= INVALID_TOKEN_LIMIT) {
          invalidAppCheckMap.delete(ip);
        } else {
          invalidAppCheckMap.set(ip, invalid + 1);
        }
        return res.status(403).send("Token App Check inválido");
      }

      try {
        const customToken = await admin.auth().createCustomToken(PREDEFINED_UIDS[clientType], {
          role: clientType,
        });
        return res.status(200).json({ token: customToken });
      } catch (error) {
        console.error("Error generando token:", error);
        return res.status(500).send("Error generando token");
      }
    });
  });




// Función para enviar notificaciones manualmente a través del servidor de Expo
exports.sendManualNotification = functions.runWith({ timeoutSeconds: 300 }).https.onRequest(async (req, res) => {
  corsHandler(req, res, async () => {
    res.set('Access-Control-Allow-Origin', '*'); // Permitir solicitudes de cualquier origen
    res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
      return res.status(204).send(''); // Responde a las solicitudes OPTIONS
    }

    try {
      const db = admin.database();
      
      // Obtén el título y el cuerpo de la notificación
      const styleRef = db.ref('notificacionstyle');
      const styleSnapshot = await styleRef.once('value');
      const { title, body } = styleSnapshot.val() || {};

      if (!title || !body) {
        return res.status(400).send('Título o cuerpo de la notificación no encontrados.');
      }

      // Obtén los tokens de la base de datos
      const tokensRef = db.ref('tokens');
      const tokensSnapshot = await tokensRef.once('value');
      const tokensData = tokensSnapshot.val();

      if (!tokensData) {
        return res.status(400).send('No hay tokens registrados en la base de datos.');
      }

      const messages = [];

      // Genera los mensajes para cada token válido
      for (const userId in tokensData) {
        const token = tokensData[userId]?.pushToken;

        if (token && token.startsWith('ExponentPushToken')) {
          messages.push({
            to: token,
            sound: 'default',
            title: title,
            body: body,
            data: { anyData: 'you want to send' }, // Datos adicionales opcionales
          });
        }
      }

      if (messages.length === 0) {
        return res.status(400).send('No se encontraron tokens válidos para enviar notificaciones.');
      }

      // Dividir los mensajes en lotes de 100
      const chunkedMessages = [];
      while (messages.length > 0) {
        chunkedMessages.push(messages.splice(0, 100));
      }

      // Enviar notificaciones por lotes
      for (const batch of chunkedMessages) {
        const response = await fetch('https://exp.host/--/api/v2/push/send', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(batch),
        });

        const responseData = await response.json();
        console.log('Notificaciones enviadas correctamente:', responseData);
      }

      res.status(200).send('Notificaciones enviadas correctamente.');
    } catch (error) {
      console.error('Error al enviar notificaciones:', error);
      res.status(500).send('Error al enviar notificaciones.');
    }
  });
});

exports.sendScheduledNotification = functions.pubsub
  .schedule('0 16 */3 * *') // Ejecuta cada 3 días a las 4:00 PM
  .timeZone('America/Mexico_City')
  .onRun(async (context) => {
    try {
      const db = admin.database();
      
      // Obtén el título y el cuerpo de la notificación
      const styleRef = db.ref('notificacionstyle');
      const styleSnapshot = await styleRef.once('value');
      const { title, body } = styleSnapshot.val() || {};

      if (!title || !body) {
        console.error('Título o cuerpo de la notificación no encontrados.');
        return null;
      }

      // Obtén los tokens de la base de datos
      const tokensRef = db.ref('tokens');
      const tokensSnapshot = await tokensRef.once('value');
      const tokensData = tokensSnapshot.val();

      if (!tokensData) {
        console.error('No hay tokens registrados en la base de datos.');
        return null;
      }

      const messages = [];

      // Genera los mensajes para cada token válido
      for (const userId in tokensData) {
        const token = tokensData[userId]?.pushToken;
        if (token && token.startsWith('ExponentPushToken')) {
          messages.push({
            to: token,
            sound: 'default',
            title: title,
            body: body,
            data: { anyData: 'you want to send' },
          });
        }
      }

      if (messages.length === 0) {
        console.error('No se encontraron tokens válidos para enviar notificaciones.');
        return null;
      }

      // Dividir los mensajes en lotes de 100
      const chunkedMessages = [];
      while (messages.length > 0) {
        chunkedMessages.push(messages.splice(0, 100));
      }

      // Enviar notificaciones por lotes
      for (const batch of chunkedMessages) {
        const response = await fetch('https://exp.host/--/api/v2/push/send', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(batch),
        });

        const responseData = await response.json();
        console.log('Notificaciones enviadas correctamente:', responseData);
      }

      return null;
    } catch (error) {
      console.error('Error al enviar notificaciones:', error);
      return null;
    }
  });
