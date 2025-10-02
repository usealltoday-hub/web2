import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { appFire, Data_Base, auth, Storage } from '../firebase'; // ✅ correcto

import { ref, onValue, update, get } from 'firebase/database';
import '../App.css';
import {  ref as storageReff, uploadBytes, getDownloadURL } from 'firebase/storage';
import { v4 as uuidv4 } from 'uuid';
import { BrowserRouter as Router,  Link } from 'react-router-dom';
import axios from 'axios';


// Lista de variables que deseas actualizar
const variables = [
  'name',
  'id',
  'idCliente',
  'telefono',
  'ubicacion',
  'rating',
  'correo',
  'descripcionprincipal',
  'facebook',
  'facebookurl',
  'instagram',
  'web',
  'tituloubicacion',
  'descripcione1',
  'descripcione2',
  'descripcione3',
  'descripcione4',
  'descripcione5',
  'tituloe1',
  'tituloe2',
  'tituloe3',
  'tituloe4',
  'tituloe5',
  'latitude',
  'longitude',


  // Agrega aquí las otras variables que deseas actualizar
];
const numericKeys = ['id', 'rating', 'latitude', 'longitude'];

function PanelControl({ setIsAuthenticated }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [secretWord, setSecretWord] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [loginError, setLoginError] = useState('');

  const [negocios, setNegocios] = useState({});
  const [negocioIdSeleccionado, setNegocioIdSeleccionado] = useState(null);
  const [nuevaFechaDesactivacion, setNuevaFechaDesactivacion] = useState('');
  const [municipios, setMunicipios] = useState({});
  const [municipiosSeleccionados, setMunicipiosSeleccionados] = useState(() => {
    const storedMunicipiosSeleccionados = localStorage.getItem('municipiosSeleccionados');
    return storedMunicipiosSeleccionados ? JSON.parse(storedMunicipiosSeleccionados) : {};
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredNegocios, setFilteredNegocios] = useState({});
  const [expandedNegocioId, setExpandedNegocioId] = useState(null);
  const [inputs, setInputs] = useState({});
  const [nip, setNip] = useState(''); // Estado para el NIP ingresado por el usuario
  const [isNipCorrect, setIsNipCorrect] = useState(false); // Estado para verificar si el NIP es correcto
  const [categoriesInputs, setCategoriesInputs] = useState({});
 
  
  const urln = process.env.REACT_APP_NOTIFICATION;
  const correctNip = '028567';


  useEffect(() => {
    localStorage.setItem('municipiosSeleccionados', JSON.stringify(municipiosSeleccionados));
  }, [municipiosSeleccionados]);

  useEffect(() => {
    const db = Data_Base;
    const negocioRef = ref(db, 'restaurantData');

    const onValueChange = (snapshot) => {
      const negociosData = {};
      snapshot.forEach((childSnapshot) => {
        const negocioData = {
          id: childSnapshot.key,
          ...childSnapshot.val(),
        };
        negociosData[childSnapshot.key] = negocioData;
      });
      setNegocios(negociosData);
    };

    const unsubscribe = onValue(negocioRef, onValueChange);

    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const filtered = Object.values(negocios).filter((negocio) => {
      const nameLower = negocio.name ? negocio.name.toLowerCase() : '';
      const searchTermLower = searchTerm.toLowerCase();
      return (
        nameLower.includes(searchTermLower) ||
        (negocio.id && negocio.id.toString().includes(searchTerm)) ||
        (negocio.idCliente && negocio.idCliente.includes(searchTerm))
      );
    });
    setFilteredNegocios(filtered);
  }, [searchTerm, negocios]);

  useEffect(() => {
    cargarMunicipiosDesdeDB();
  }, []);

  const cargarMunicipiosDesdeDB = () => {
    const db = Data_Base;
    const municipiosRef = ref(db, 'municipios');

    onValue(
      municipiosRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setMunicipios(snapshot.val());
        } else {
          console.log('No se encontraron municipios en la base de datos.');
        }
      },
      (error) => {
        console.error('Error al cargar municipios: ', error);
      }
    );
  };

  const handleSeleccionarNegocio = (negocioId) => {
    setNegocioIdSeleccionado(negocioId);
  };

  const handleConfigurarFechaDesactivacion = () => {
    if (negocioIdSeleccionado !== null && nuevaFechaDesactivacion) {
      const db = Data_Base;
      const negocioRef = ref(db, `restaurantData/${negocioIdSeleccionado}`);
      const tiempoDesactivacion = new Date(nuevaFechaDesactivacion).getTime();

      update(negocioRef, {
        fechaDesactivacion: tiempoDesactivacion,
        activo: true,
      });

      setNegocioIdSeleccionado(null);
      setNuevaFechaDesactivacion('');
    }
  };
  const handleDesactivarNegocio = (negocioId) => {
    const db = Data_Base;
    const negocioRef = ref(db, `restaurantData/${negocioId}`);

    update(negocioRef, {
      activo: false,
      fechaDesactivacion: null,
    });
  };

  const handleActivarNegocio = (negocioId) => {
    const db = Data_Base;
    const negocioRef = ref(db, `restaurantData/${negocioId}`);

    update(negocioRef, {
      activo: true,
      fechaDesactivacion: null,
    });
  };

  const handleSeleccionarMunicipio = (negocioId, municipio) => {
    const db = Data_Base;
    const negocioRef = ref(db, `restaurantData/${negocioId}`);
    setMunicipiosSeleccionados((prev) => ({
      ...prev,
      [negocioId]: municipio,
    }));

    if (municipios[municipio]) {
      const municipioNombre = municipios[municipio].name;

      update(negocioRef, {
        municipio: municipioNombre,
      });
    } else {
      console.log('Municipio no encontrado en el objeto municipios');
    }
  };

  const handleContratacion = (negocioId, tipo) => {
    const db = Data_Base;
    const negocioRef = ref(db, `restaurantData/${negocioId}`);

    update(negocioRef, {
      tipoContratacion: tipo,
    });
  };
    // Lógica para manejar el login con Firebase
    const handleLogin = () => {
      const db = Data_Base;
      const usersRef = ref(db, 'users');
  
      onValue(
        usersRef,
        (snapshot) => {
          if (snapshot.exists()) {
            const usersData = snapshot.val();
  
            // Recorrer todos los usuarios para verificar las credenciales
            for (const userId in usersData) {
              const user = usersData[userId];
  
              if (user.secretWord === secretWord && user.secretKey === secretKey) {
                // Si las credenciales son correctas
                handleLoginSuccess();  // Llamamos a la función para cambiar el estado
                setLoginError('');  // Limpiamos el error
                return;
              }
            }
  
            // Si las credenciales no son correctas
            setLoginError('Palabra secreta o clave secreta incorrecta');
          } else {
            setLoginError('Error al cargar usuarios');
          }
        },
        (error) => {
          console.error('Error al cargar usuarios: ', error);
          setLoginError('Error al cargar usuarios');
        }
      );
    };
  
    const handleLoginSuccess = () => {
      setIsLoggedIn(true);  // Cambia el estado de autenticación
      setIsAuthenticated(true);  // Cambia el estado de autenticación a true
      localStorage.setItem('isLoggedIn', 'true');  // Guarda el estado en localStorage
    };
  





  
  const enviarMensajeWhatsApp = (numeroTelefono, nombreDelNegocio, idCliente, timestampFechaVencimiento) => {
    // Convertir el timestamp a un objeto Date
    const fechaVencimiento = new Date(timestampFechaVencimiento);

    // Formatear la fecha a un formato más legible (ejemplo: "DD/MM/YYYY")
    const fechaVencimientoFormateada = fechaVencimiento.toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const mensaje = `¡Bienvenido a la mejor App de publicidad en Chihuahua TusOficios!

  ¡Hola!
  Tu Negocio "${nombreDelNegocio}" ya esta disponible en nuestra App TusOficios, dudas, aclaraciónes o sugerencias puede realizarlas por este medio. 

  👉Tu número de cliente ${idCliente}
  👉Tu fecha de vencimiento es ${fechaVencimientoFormateada}
  
  ‼️Para reactivar tu negocio en nuestra App 
  ☑️1. Nos envías tu número cliente.
  ☑️2. Realizas el pago de tu mensualidad (te enviamos los datos de la tarjeta a depositar ).
  ☑️3. Envias captura de pantalla del deposito.`;

    const urlWhatsApp = `https://api.whatsapp.com/send?phone=${numeroTelefono}&text=${encodeURIComponent(mensaje)}`;
    window.open(urlWhatsApp, '_blank');
  };

  const enviarMensajeRenovacionConInfo = (numeroTelefono, nombreDelNegocio) => {
    const mensajeRenovacion = `🕒 ¡Hola! Tu membresía de "${nombreDelNegocio}" en TusOficios está por expirar 🌟. ¡Nos encantaría que te quedes con nosotros! Renovar es fácil y te permite seguir disfrutando de nuestros beneficios de publicidad.

    Para renovar:

    1️⃣ Envíanos tu número de cliente.
    2️⃣ Realiza el pago de la mensualidad (te proporcionaremos los datos bancarios).
    3️⃣ Envíanos una captura del comprobante de pago.
    
   🚀 En menos de un minuto estarás listo. Si tienes dudas o necesitas ayuda, contáctanos 🤝`;

    const urlWhatsApp = `https://api.whatsapp.com/send?phone=${numeroTelefono}&text=${encodeURIComponent(
      mensajeRenovacion
    )}`;
    window.open(urlWhatsApp, '_blank');
  };

  const toggleNegocioTools = (negocioId) => {
    setExpandedNegocioId((prevNegocioId) => (prevNegocioId === negocioId ? null : negocioId));
  };

  const handleInputChange = (variable, value) => {
    setInputs((prevInputs) => ({
      ...prevInputs,
      [variable]: value,
    }));
  };

  const actualizarVariableEnFirebase = (negocioId, variable, valor) => {
    const db = Data_Base;
    const negocioRef = ref(db, `restaurantData/${negocioId}`);
  
    let actualizacion = {}; // Objeto para almacenar la actualización
  
    // 🔹 Manejo de claves con subclaves 'uri'
    if (["photo", "e1", "e2", "e3", "e4", "e5"].includes(variable)) {
      actualizacion = { [`${variable}/uri`]: valor };
    }
    // 🔹 Manejo de ListaImagenes con subclaves 0, 1 y 2
    else if (variable.startsWith("ListaImagenes_")) {
      const index = variable.split("_")[1]; // Extraer el índice (0, 1 o 2)
      actualizacion = { [`ListaImagenes/${index}/uri`]: valor };
    }
    // 🔹 Variables numéricas
    else if (numericKeys.includes(variable)) {
      const valorNumerico = parseFloat(valor);
      if (!isNaN(valorNumerico)) {
        actualizacion = { [variable]: valorNumerico };
      } else {
        alert(`❌ Error: El valor para ${variable} no es un número válido.`);
        return;
      }
    }
    // 🔹 Variables normales (texto)
    else {
      actualizacion = { [variable]: valor };
    }
  
    // 🔥 Actualizar Firebase
    update(negocioRef, actualizacion)
      .then(() => {
        alert(`✅ ${variable} actualizado con éxito para el negocio.`);
        
        // Limpiar input después de la actualización
        setInputs((prevInputs) => ({
          ...prevInputs,
          [variable]: "",
        }));
      })
      .catch((error) => {
        alert(`❌ Error al actualizar ${variable}. Inténtelo de nuevo.`);
        console.error(`Error al actualizar ${variable} para el negocio ${negocioId}: ${error.message}`);
      });
  };
  


  const handleAgregarNegocio = () => {
    // Preguntar si está seguro antes de agregar el negocio
    const confirmacion = window.confirm("¿Seguro que quieres agregar un nuevo ID de negocio?");
  
    if (confirmacion) {
      const db = Data_Base;
      const negocioRef = ref(db, 'restaurantData');
  
      // Obtener la última clave numérica
      const clavesNumericas = Object.keys(negocios).map(Number).filter(n => !isNaN(n));
      const ultimaClave = clavesNumericas.length > 0 ? Math.max(...clavesNumericas) : 0;
  
      // Definir la nueva clave como la siguiente en secuencia
      const nuevaClave = ultimaClave + 1;
  
      // Crear el nuevo objeto con subclave "id" dentro
      const nuevoNegocio = {
        [nuevaClave]: {
          id: nuevaClave
        }
      };
  
      // Agregar el nuevo objeto a la base de datos
      update(negocioRef, nuevoNegocio)
        .then(() => {
          alert(`Negocio con ID ${nuevaClave} agregado con éxito`);
        })
        .catch((error) => {
          alert('Hubo un error al agregar el negocio. Por favor, intenta nuevamente.');
          console.error('Error al agregar nueva clave:', error);
        });
    } else {
      alert("La acción de agregar negocio ha sido cancelada.");
    }
  };
  
  
  const handleToggleInsignia = (idNegocio, estadoActual) => {
    const db = Data_Base;
    const negocioRef = ref(db, `restaurantData/${idNegocio}`);
  
    // Alternar entre 'activa' y 'denegada'
    const nuevoEstado = estadoActual === "activa" ? "denegada" : "activa";
  
    // Confirmar la acción
    const confirmacion = window.confirm(
      `¿Seguro que quieres ${nuevoEstado === "activa" ? "activar" : "desactivar"} la insignia para el negocio con ID ${idNegocio}?`
    );
  
    if (confirmacion) {
      update(negocioRef, { insignia: nuevoEstado })
        .then(() => {
          alert(`Insignia actualizada a: ${nuevoEstado}`);
        })
        .catch((error) => {
          alert("Hubo un error al actualizar la insignia. Por favor, intenta nuevamente.");
          console.error("Error al actualizar la insignia:", error);
        });
    }
  };
  



  const handleCategoryChange = (negocioId, categoryKey, value) => {
    setCategoriesInputs((prev) => ({
      ...prev,
      [negocioId]: {
        ...prev[negocioId],
        [categoryKey]: value,
      },
    }));
  };

  const handleAddCategory = (negocioId, categoryKey) => {
    const categoryValue = categoriesInputs[negocioId]?.[categoryKey];

    if (!categoryValue) {
      alert('Por favor selecciona una categoría antes de agregar.');
      return;
    }

    const db = Data_Base;
    const negocioRef = ref(db, `restaurantData/${negocioId}`);

    onValue(negocioRef, (snapshot) => {
      if (snapshot.exists()) {
        // Si ya existe la clave "categories", actualizamos la categoría específica
        update(ref(db, `restaurantData/${negocioId}/categories`), {
          [categoryKey]: categoryValue,
        })
          .then(() => {
            console.log(`Categoría ${categoryKey} actualizada con éxito para el negocio ${negocioId}.`);
          })
          .catch((error) => {
            console.error(`Error al actualizar la categoría ${categoryKey} para el negocio ${negocioId}:`, error);
          });
      } else {
        // Si no existe la clave "categories", la creamos junto con la categoría
        update(negocioRef, {
          categories: {
            [categoryKey]: categoryValue,
          },
        })
          .then(() => {
            console.log(`Clave categories creada y categoría ${categoryKey} agregada con éxito para el negocio ${negocioId}.`);
          })
          .catch((error) => {
            console.error(`Error al crear la clave categories para el negocio ${negocioId}:`, error);
          });
      }
    }, {
      onlyOnce: true,
    });
  };

  const [orden, setOrden] = useState(""); // Neutro al inicio


 
  const negociosOrdenados = Array.isArray(filteredNegocios)
    ? [...filteredNegocios].sort((a, b) => {
        if (orden === "fecha") {
          const fechaA = new Date(a.fechaDesactivacion);
          const fechaB = new Date(b.fechaDesactivacion);
          return fechaA - fechaB;
        } else if (orden === "id") {
          return a.id - b.id;
        }
        return 0; // No ordena si no se ha seleccionado nada
      })
    : [];


const resetSearch = () => {
  setThemes('');       // Limpiar el campo de los temas
  setImagess([]);      // Limpiar las imágenes obtenidas
  setError('');        // Limpiar el estado de error (si hay)
};


  const [isBoxVisible, setIsBoxVisible] = useState(true); // Estado para mostrar/ocultar la caja



  const toggleBoxVisibility = () => {
    setIsBoxVisible(!isBoxVisible); // Cambiar el estado de visibilidad
  };




  const handleCopyURLs = () => {
    // Filtramos las URLs que no estén vacías
    const validURLs = imageURLs.filter((url) => url);
    
    if (validURLs.length > 0) {
      // Unimos las URLs en un solo string separado por saltos de línea
      const textToCopy = validURLs.join('\n');
      
      // Copiamos las URLs al portapapeles
      navigator.clipboard.writeText(textToCopy)
        .then(() => {
          alert('URLs copiadas al portapapeles');
        })
        .catch((error) => {
          alert('Error al copiar las URLs: ' + error);
        });
    } else {
      alert('No hay URLs para copiar');
    }
  };


const handleAgregarMesHistorial = async (negocioId) => {
  try {
    const confirmacion = window.confirm("¿Seguro que quieres agregar un mes al historial?");
    if (!confirmacion) {
      return;
    }
    const db = Data_Base;
    const negocioRef = ref(db, `restaurantData/${negocioId}/historial`);
    const snapshot = await get(negocioRef);

    let historial = snapshot.exists() ? snapshot.val() : {};
    const meses = Object.keys(historial).length;
    const nuevoMes = `mes_${meses + 1}`;
    const fechaActual = new Date().toISOString();

    await update(negocioRef, {
      [nuevoMes]: fechaActual,
    });

    alert("Mes agregado exitosamente al historial.");
    console.log(`Historial actualizado con ${nuevoMes}: ${fechaActual}`);
  } catch (error) {
    console.error("Error al actualizar el historial:", error);
  }
};

const subirImagenes = async (negocioId) => {
  const imageVariables = ["photo", "ListaImagenes_0", "ListaImagenes_1", "ListaImagenes_2", "e1", "e2", "e3", "e4", "e5"];
  let errores = [];

  for (const variable of imageVariables) {
    const valor = inputs[variable];

    if (valor) {
      try {
        await actualizarVariableEnFirebase(negocioId, variable, valor);
      } catch (error) {
        errores.push(`❌ Error al subir ${variable}: ${error.message}`);
      }

      await new Promise(resolve => setTimeout(resolve, 500)); // ⏳ Esperar 500ms entre cada subida
    }
  }

  // Mostrar un solo alert al final
  if (errores.length > 0) {
    alert(errores.join("\n"));
  } else {
    alert("✅ Todas las imágenes se subieron con éxito.");
  }
};


const handlePasteUrls = (e, firstVariable) => {
  e.preventDefault();
  const pastedData = e.clipboardData.getData("text");
  const urls = pastedData.split(/\s+|\n/).filter(url => url.startsWith("http"));

  const imageVariables = ["photo", "ListaImagenes_0", "ListaImagenes_1", "ListaImagenes_2", "e1", "e2", "e3", "e4", "e5"];

  let newInputs = { ...inputs };

  if (urls.length === 1) {
    // Si sólo hay una URL, pegarla en el input que disparó el evento
    newInputs[firstVariable] = urls[0];
  } else if (urls.length > 1) {
    // Si hay varias URLs, pegarlas en orden
    urls.forEach((url, index) => {
      if (index < imageVariables.length) {
        newInputs[imageVariables[index]] = url;
      }
    });
  }

  setInputs(newInputs);
};



const [themes, setThemes] = useState('');  // Estado para almacenar los 7 temas
const [imagess, setImagess] = useState([]);  // Estado para almacenar las imágenes obtenidas
const [loading, setLoading] = useState(false); // Estado de carga
const [error, setError] = useState('');     // Estado de error

const fetchImages = async () => {
  if (!themes) return;

  setLoading(true);
  setError('');

  try {
    // Llamamos a la función de Firebase
    const response = await axios.get(
      `${process.env.REACT_APP_FIREBASE_FUNCTIONS_URL}?query=${themes}`
    );

    // Filtramos solo las imágenes que tienen la URL válida
    const validImages = response.data.filter((photo) => photo.src && photo.src.small);
    setImagess(validImages);  // Almacenar solo las imágenes válidas


  } catch (error) {
    setError('Error al obtener imágenes.');
  } finally {
    setLoading(false);
  }
};

const handleThemesChange = (e) => {
  setThemes(e.target.value);
};

  const [images, setImages] = useState(Array(9).fill(null));
  const [imageURLs, setImageURLs] = useState(Array(9).fill(null));
  const [uploadComplete, setUploadComplete] = useState(false);

  const handleNipChange = (e) => {
    setNip(e.target.value);
  };

  const handleNipSubmit = () => {
    if (nip === "1234") {
      setIsNipCorrect(true);
    } else {
      alert("NIP incorrecto");
    }
  };
  const handleDrop = (e) => {
    e.preventDefault();
  
    const files = Array.from(e.dataTransfer.files).slice(0, 9);
    const imageUrl = e.dataTransfer.getData("text/uri-list") || e.dataTransfer.getData("text/plain");
  
    const newImages = [...images]; // Copia del estado actual de imágenes
  
    let added = false; // Bandera para evitar que se agreguen dos imágenes en una sola acción
  
    // Agregar archivos locales en espacios vacíos
    files.forEach((file) => {
      if (file instanceof Blob && !added) { // Solo agregar una imagen por vez
        const emptyIndex = newImages.findIndex((img) => img === null);
        if (emptyIndex !== -1) {
          newImages[emptyIndex] = file;
          added = true; // Marcar que ya se agregó una imagen
        }
      }
    });
  
    // Si no se agregó una imagen local, intentar agregar una URL
    if (!added && imageUrl && typeof imageUrl === "string" && imageUrl.startsWith("http")) {
      const emptyIndex = newImages.findIndex((img) => img === null);
      if (emptyIndex !== -1) {
        newImages[emptyIndex] = imageUrl;
      }
    }
  
    setImages(newImages);
  };
  
  
  
  const handleDragOver = (e) => {
    e.preventDefault();
  };
  
  const uploadImagesToStorage = () => {
    const storage = Storage;
    const uploads = images.map(async (image, index) => {
      if (image) {
        const folder = Math.random() < 0.5 ? "folderA" : "folderB";
    
        let fileToUpload;
    
        if (typeof image === "string") {
          try {
            const response = await fetch(image);
            const blob = await response.blob();
            const extension = image.split('.').pop().split('?')[0];
            fileToUpload = new File([blob], `image_${Date.now()}.${extension}`, { type: blob.type });
          } catch (err) {
            console.error("Error al convertir imagen de URL a Blob:", err);
            return;
          }
        } else {
          fileToUpload = image;
        }
    
        const uniqueFileName = `${uuidv4()}_${fileToUpload.name}`;
        const storageRef = storageReff(storage, `${folder}/${uniqueFileName}`);
    
        return uploadBytes(storageRef, fileToUpload)
          .then((snapshot) => getDownloadURL(snapshot.ref))
          .then((downloadURL) => {
            setImageURLs((prevURLs) => {
              const updatedURLs = [...prevURLs];
              updatedURLs[index] = downloadURL;
              return updatedURLs;
            });
          });
      }
      return null;
    });
    
    
    Promise.all(uploads)
      .then(() => {
        console.log("Todas las imágenes han sido subidas en el orden correcto.");
        setUploadComplete(true);
      })
      .catch((error) => console.error("Error en la subida de imágenes:", error));
  };

  const resetUploader = () => {
    setImages(Array(9).fill(null));
    setImageURLs(Array(9).fill(null));
    setUploadComplete(false);
  };






  

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const sendNotification = async () => {
    try {
    

      // Llama a la función de Firebase Functions
      const response = await axios.post(
        urln,
     
      );

      alert('Notificaciones enviadas correctamente a los usuarios.');
    } catch (error) {
      console.error('Error al enviar notificaciones:', error);
      alert('No se pudieron enviar las notificaciones.');
    } finally {
   
    }
  };








  return (
    <div className="App">
      <div className="App-header">
        {isLoggedIn ? (
          <React.Fragment>
            <h1>Panel de Control</h1>
            <div>
                  {/* Enlace para ir a la nueva pantalla */}
                  <Link to="/new-screen">Ir a Seccion Informativa</Link>
                 
       
                </div>
               
    
                <select onChange={(e) => setOrden(e.target.value)} value={orden}
               style={{
                marginTop: '10px', // Separar un poquito de arriba
                padding: '8px 12px', // Mejorar el espaciado
                fontSize: '14px', // Tamaño de fuente más grande
                borderRadius: '4px', // Bordes redondeados
                border: '1px solid #ccc', // Borde claro
                backgroundColor: '#f9f9f9', // Fondo más suave
                color: '#333', // Color de texto más oscuro
                boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)', // Sombra sutil
                width: '180px', // Establecer un ancho específico
                cursor: 'pointer', // Cambiar el cursor al pasar por encima
              }}
                >
                   <option value="">Ordenar por...</option> {/* Opción neutra */}
                <option value="fecha">Ordenar por Fecha de Vencimiento</option>
                <option value="id">Ordenar por ID</option>
              </select>
              <button  className="btn-nip"
              onClick={sendNotification} >
        { 'Enviar Notificaciones'}
      </button>
               
            <div className="search-container">
              <input
                type="text"
                placeholder="Buscador"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

  {/* Select para ordenar */}
             
  {!isNipCorrect ? (
  <div className="nip-container">
    <input
      type="password"
      placeholder="Ingrese NIP"
      value={nip}
      onChange={handleNipChange}
      className="input-nip"
    />
    <button onClick={handleNipSubmit} className="btn-nip">
      Verificar NIP
    </button>
  </div>
) : (
  <div className="upload-container">
    <div
      className="drag-and-drop-area"
      onDrop={handleDrop}
      onDragOver={handleDragOver}
    >
      <p className="drag-text">Arrastra y suelta imágenes aquí (máx. 9)</p>
    </div>
    <div className="image-preview-grid">
      {images.map((img, index) => (
        <div key={index} className="image-preview-item">
          {img ? (
            <>
             <img
  src={typeof img === "object" && img instanceof Blob ? URL.createObjectURL(img) : img}
  alt={`Preview ${index + 1}`}
  className="image-preview"
/>

              {imageURLs[index] && (
                <a
                  href={imageURLs[index]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="image-url-text"
                >
                  URL {index + 1}
                </a>
              )}
            </>
          ) : (
            <div className="empty-slot"> {index + 1} </div>
          )}
        </div>
      ))}
    </div>
    {!uploadComplete ? (
      <button onClick={uploadImagesToStorage} className="upload-btn">
        Subir imágenes
      </button>
    ) : (
      <button onClick={resetUploader} className="ok-btn">
        OK
      </button>
    )}
      {/* Botón para copiar las URLs al portapapeles */}
      <button
            onClick={handleCopyURLs}
            className="copy-urls-btn"
            style={{
              marginTop: '10px',
              padding: '8px 12px',
              backgroundColor: '#007bff',
              color: '#fff',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
              fontSize: '12px',
             marginLeft: '10px'
            }}
          >
            Copiar las URLs
          </button>
  </div>
)}
    <div>
      
              <input 
                style={{
                  marginTop: '10px',
     marginLeft: "8px"
                }}
                type="text"
                placeholder="Ingresa 7 temas separados por coma"
                value={themes}
                onChange={handleThemesChange}
              />
              <button
              
                className="btn-nip"
              onClick={fetchImages}>Buscar Imágenes</button>

              {loading && <p>Cargando...</p>}
              {error && <p>{error}</p>}

              <div>
              {imagess.length > 0 && (
  <div style={{ display: 'flex', flexWrap: 'wrap' }}>
    {imagess.map((image, index) => {
      // Verificamos que la imagen tenga un src válido
      if (image && image.src) {
        return (
          <div key={image.id || index} style={{ margin: '10px' }}>
            <img
              src={image.src}  // Usamos directamente image.src
              alt={image.alt || 'Imagen de Pexels'}
              style={{ width: '150px', height: 'auto' }}
            />
          </div>
        );
      } else {
        return (
          <div key={index} style={{ margin: '10px' }}>
            <p>No se encontró imagen disponible</p>
          </div>
        );
      }
    })}
  </div>
)}

<button
  className="btn-nip"
onClick={resetSearch} style={{ marginTop: '20px' }}>
        OK
      </button>
     
              </div>
    </div>

            </div>
            
  
            <button
  onClick={handleAgregarNegocio}
  style={{
    marginTop: '0.5rem', // Aumenta la separación de la parte superior
    padding: '0.6rem 1.2rem', // Espaciado interno (vertical y horizontal)
    backgroundColor: '#28a745', // Color de fondo verde
    color: '#fff', // Color de texto blanco
    border: 'none',
    borderRadius: '4px', // Bordes redondeados
    cursor: 'pointer',
    fontSize: '1rem', // Tamaño de la fuente
    fontWeight: 'bold', // Negrita en el texto
    transition: 'background-color 0.3s ease, transform 0.3s ease', // Efectos de transición
    marginBottom : '0.5rem'
  }}
  onMouseEnter={(e) => e.target.style.backgroundColor = '#218838'} // Cambio de color al pasar el mouse
  onMouseLeave={(e) => e.target.style.backgroundColor = '#28a745'} // Restaurar color al quitar el mouse
  onMouseDown={(e) => e.target.style.transform = 'scale(0.98)'} // Efecto de presión del botón
  onMouseUp={(e) => e.target.style.transform = 'scale(1)'} // Restaurar tamaño del botón
>
  Agregar Negocio
</button>
            <table>
              
              <thead>
                <tr>
                  <th>ID</th>
                  <th>ID de Cliente</th>
                  <th>Nombre</th>
                  <th>Status</th>
                  <th>Municipio</th>
                  <th>Categorias</th>
                  <th>Tipo de Contratación</th>
                  <th>Insignia Destacada</th>
                  <th>Fecha de Vencimiento</th>
                  <th>Acciones</th>
                
                </tr>
              </thead>
              <tbody>
              {Array.isArray(negociosOrdenados) && negociosOrdenados.map((negocio) => (
                  <React.Fragment key={negocio.id}>
                    <tr
                      className={`negocio-fila ${
                        negocio.activo ? 'activo' : 'inactivo'
                      } ${negocio.tipoContratacion}`}
                    >
                      <td>{negocio.id}</td>
                      <td>{negocio.idCliente}</td>
                      <td>{negocio.name}</td>
                      <td>{negocio.activo ? 'Activo' : 'Inactivo'}</td>
                      <td>
                        <select
                          value={municipiosSeleccionados[negocio.id] || ''}
                          onChange={(e) =>
                            handleSeleccionarMunicipio(
                              negocio.id,
                              e.target.value
                            )
                          }
                        >
                        
                          <option value="">Seleccionar Municipio</option>
                          {municipios && Object.keys(municipios).map((municipioKey) => (
                            <option key={municipioKey} value={municipioKey}>
                              {municipios[municipioKey].name}
                            </option>
                          ))}
                        </select>
                        
                        <div
    style={{
      padding: '12px 18px',
      marginTop: '15px',
      fontSize: '13px',
      fontWeight: 'bold',
      textAlign: 'center',
      color: '#ffffff', // Blanco puro para máximo contraste
      background: 'linear-gradient(90deg,rgb(127, 95, 255),rgb(89, 95, 96))', // Degradado atractivo
      borderRadius: '12px', // Bordes más redondeados
      boxShadow: '0px 8px 15px rgba(0, 0, 0, 0.3)', // Sombra más pronunciada
      textShadow: '0px 2px 4px rgba(0, 0, 0, 0.5)', // Sombra al texto para hacerlo legible
      display: 'inline-block', // Ajusta el tamaño al contenido
      cursor: 'default', // Opcional: evita que parezca interactivo
    }}
  >
    {negocio.municipio}
  </div>
                      </td>
                      
                      <td colSpan="1">
                      <div
    style={{
      textAlign: 'center',
      padding: '10px', // Espacio alrededor del contenido
    }}
  >
    {/* Título */}
    <div
      style={{
        fontSize: '12px', // Tamaño pequeño
        fontWeight: 'bold',
        color: '#555', // Color gris para menos protagonismo
        marginBottom: '8px', // Espacio entre el título y las categorías
        textTransform: 'uppercase', // Texto en mayúsculas para estilo
        letterSpacing: '0.5px', // Espaciado entre letras para mejor legibilidad
        textShadow: '2px 2px 5px rgba(0, 0, 0, 0.2)', // Sombra del texto más pronunciada
      }}
    >
      Actuales
    </div>
    {/* Categorías */}
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '10px', // Espacio entre categorías
      }}
    >
   {Array.isArray(negocio.categories) && negocio.categories.map((category, index) => (
        <div
          key={index}
          style={{
            padding: '6px 12px', // Tamaño más compacto
            fontSize: '14px',
            fontWeight: 'bold',
            textAlign: 'center',
            color: '#ffffff',
            background: 'linear-gradient(90deg,rgb(108, 95, 255),rgb(161, 161, 161))', // Fondo degradado
            borderRadius: '8px',
            boxShadow: '0px 4px 6px rgba(0, 0, 0, 0.2)', // Sombra ligera
            textShadow: '0px 1px 2px rgba(0, 0, 0, 0.3)',
            display: 'inline-block',
          }}
        >
          {category}
        </div>
      ))}
    </div>
  </div>
  


  <div className="category-tools" style={{
    marginTop: '0.5rem',
    padding: '0.5rem',
    border: '1px solid #ddd',
    borderRadius: '8px',
    background: '#f9f9f9',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
    maxWidth: '220px',  // Reduje aún más el tamaño
    margin: '0 auto',
    textAlign: 'center',
  }}>
    <h4 style={{
      marginBottom: '0.5rem',
      fontSize: '1rem',
      fontWeight: 'bold',
      color: '#333'
    }}>Categorías</h4>
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '0.4rem',
      alignItems: 'center'
    }}>
      {['0', '1', '2'].map((categoryKey, index) => (
        <div key={categoryKey} style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.3rem',
          alignItems: 'center',
        }}>
          <label style={{
            fontSize: '0.9rem',
            color: '#555'
          }}>
            C.{index + 1}
          </label>
          <select
            value={categoriesInputs[negocio.id]?.[categoryKey] || ''}
            onChange={(e) => handleCategoryChange(negocio.id, categoryKey, parseInt(e.target.value, 10))}
            style={{
              padding: '0.3rem',
              borderRadius: '4px',
              border: '1px solid #ccc',
              fontSize: '0.8rem',
              backgroundColor: '#fff',
              width: '120px',  // Reducido el ancho
            }}
          >
            <option value="">Selec.</option>
            {Array.from({ length: 14 }, (_, i) => i + 1).map((num) => (
              <option key={num} value={num}>
                {num}
              </option>
            ))}
          </select>
          <button
            onClick={() => handleAddCategory(negocio.id, categoryKey)}
            style={{
              padding: '0.3rem',
              background: '#007bff',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '0.8rem',
              marginTop: '0.3rem',
              transition: 'background-color 0.3s ease',
              width: '120px',  // Asegurando que el botón tenga el mismo ancho
            }}
            onMouseEnter={(e) => e.target.style.backgroundColor = '#0056b3'}
            onMouseLeave={(e) => e.target.style.backgroundColor = '#007bff'}
          >
            Agregar
          </button>
     
        </div>
      ))}
    </div>
   
  </div>
 
</td>



                  
                      <td>{negocio.tipoContratacion || 'No especificado'}</td>
                      <td>{negocio.insignia || 'No especificado'}</td>
                      <td>
                        {negocio.fechaDesactivacion
                          ? new Date(
                              negocio.fechaDesactivacion
                            ).toLocaleString()
                          : 'N/A'}
                      </td>
                      <td className="acciones">
                        {negocio.activo ? (
                          <button
                            onClick={() => handleDesactivarNegocio(negocio.id)}
                            className="boton-desactivar"
                          >
                            Desactivar
                          </button>
                        ) : (
                          <button
                            onClick={() => handleActivarNegocio(negocio.id)}
                            className="boton-activar"
                          >
                            Activar
                          </button>
                        )}
                        <button
                          onClick={() => handleSeleccionarNegocio(negocio.id)}
                          className="boton-configurar"
                        >
                          Configurar Fecha
                        </button>
                        <button
                          onClick={() => handleContratacion(negocio.id, 'basica')}
                          className="boton-contratacion-normal"
                        >
                          Contratación Básica
                        </button>

                        <button
                          onClick={() => handleContratacion(negocio.id, 'vip')}
                          className="boton-contratacion-vip"
                        >
                          Contratación VIP
                        </button>
                        <button
                          className="boton-mensaje-bienvenida"
                          onClick={() =>
                            enviarMensajeWhatsApp(
                              negocio.telefono,
                              negocio.name,
                              negocio.idCliente,
                              negocio.fechaDesactivacion
                            )
                          }
                        >
                          ¡Enviar Mensaje Bienvenida!
                        </button>
                        <button
 className="boton-mensaje-bienvenida"
  onClick={() => handleAgregarMesHistorial(negocio.id)}
>
  Agregar Mes Historial
</button>
  {/* Botón para activar/desactivar insignia */}
  <button
      className="boton-contratacion-vip"
    onClick={() => handleToggleInsignia(negocio.id, negocio.insignia)}
  >
    {negocio.insignia === "activa" ? "Desactivar Insignia" : "Activar Insignia"}
  </button>
        
                    <button
                          className="boton-contratacion-normal"
                          onClick={() => toggleNegocioTools(negocio.id)}
                        >
                          {expandedNegocioId === negocio.id
                            ? 'Contraer Herramientas'
                            : 'Desplegar Herramientas'}
                        </button>
                      </td>
                    </tr>
                    {expandedNegocioId === negocio.id && (
  <tr>
    <td colSpan="8">
      <div className="herramientas-negocio">
        
        {/* 🔹 Sección 1: 'photo' y 'ListaImagenes' (VERTICAL) */}
        <div 
          style={{ 
            display: "flex", 
            flexDirection: "column", 
            gap: "10px", 
            alignItems: "flex-start",
            paddingBottom: "10px",
            borderBottom: "2px solid #ddd",
            marginBottom: "10px"
          }}
        >
          {/* 📸 Input para 'photo' */}
          <div className="input-container">
            <input
              type="text"
              placeholder="Agregar photo"
              value={inputs["photo"] || ""}
              onChange={(e) => handleInputChange("photo", e.target.value)}
              onPaste={(e) => handlePasteUrls(e, "photo")}
              className="input-actualizar"
              style={{ width: "300px", padding: "5px" }}
            />
            <button
              onClick={() => actualizarVariableEnFirebase(negocio.id, "photo", inputs["photo"])}
              className="boton-actualizar"
              style={{ width: "150px", padding: "5px" }}
            >
              Agregar photo
            </button>
          </div>

          {/* 🖼️ Inputs para 'ListaImagenes' (0, 1, 2) */}
          {[0, 1, 2].map((index) => (
            <div key={`ListaImagenes_${index}`} className="input-container">
              <input
                type="text"
                placeholder={`Agregar ListaImagenes_${index}`}
                value={inputs[`ListaImagenes_${index}`] || ""}
                onChange={(e) => handleInputChange(`ListaImagenes_${index}`, e.target.value)}
                onPaste={(e) => handlePasteUrls(e, `ListaImagenes_${index}`)}
                className="input-actualizar"
                style={{ width: "300px", padding: "5px" }}
              />
              <button
                onClick={() =>
                  actualizarVariableEnFirebase(negocio.id, `ListaImagenes_${index}`, inputs[`ListaImagenes_${index}`])
                }
                className="boton-actualizar"
                style={{ width: "150px", padding: "5px" }}
              >
                Agregar ListaImagenes {index}
              </button>
            </div>
          ))}
        </div>

        {/* 🔹 Sección 2: 'e1, e2, e3, e4, e5' (VERTICAL) */}
        <div 
          style={{ 
            display: "flex", 
            flexDirection: "column", 
            gap: "10px", 
            alignItems: "flex-start",
            paddingBottom: "10px",
            borderBottom: "2px solid #ddd",
            marginBottom: "10px"
          }}
        >
          {["e1", "e2", "e3", "e4", "e5"].map((variable) => (
            <div key={variable} className="input-container">
              <input
                type="text"
                placeholder={`Agregar ${variable}`}
                value={inputs[variable] || ""}
                onChange={(e) => handleInputChange(variable, e.target.value)}
                onPaste={(e) => handlePasteUrls(e, variable)}
                className="input-actualizar"
                style={{ width: "300px", padding: "5px" }}
              />
              <button
                onClick={() => actualizarVariableEnFirebase(negocio.id, variable, inputs[variable])}
                className="boton-actualizar"
                style={{ width: "150px", padding: "5px" }}
              >
                Agregar {variable}
              </button>
            </div>
            
          ))}
        </div>
         
 {/* 🆕 Botón "Subir Imágenes" */}
 <button
          onClick={() => subirImagenes(negocio.id)}
          className="boton-subir-todas"
          style={{ marginTop: "15px", padding: "20px", backgroundColor: "#007BFF", color: "white", borderRadius: "5px", cursor: "pointer" }}
        >
          📤 Subir Imágenes
        </button>
        {/* 🔹 Sección 3: Otras variables (HORIZONTAL) */}
        <div 
          style={{ 
            display: "flex", 
            flexWrap: "wrap", 
            gap: "10px", 
            justifyContent: "flex-start"
          }}
        >
          {variables
            .filter((variable) => !["photo", "ListaImagenes_0", "ListaImagenes_1", "ListaImagenes_2", "e1", "e2", "e3", "e4", "e5"].includes(variable))
            .map((variable) => (
              <div key={variable} className="input-container">
                <input
                  type={numericKeys.includes(variable) ? "number" : "text"}
                  placeholder={`Agregar ${variable}`}
                  value={inputs[variable] || ""}
                  onChange={(e) => handleInputChange(variable, e.target.value)}
                  className="input-actualizar"
                />
                <button
                  onClick={() => actualizarVariableEnFirebase(negocio.id, variable, inputs[variable])}
                  className="boton-actualizar"
                >
                  Agregar {variable}
                </button>
              </div>
            ))}
        </div>

      {/* 🔘 Botón para subir todas a la vez */}
<div style={{ marginTop: "20px", padding: "10px", width: "500px" }}>
  <button
    className="boton-actualizar"
    onClick={async () => {
      const variablesAEnviar = variables.filter(
        (v) => !["photo", "ListaImagenes_0", "ListaImagenes_1", "ListaImagenes_2", "e1", "e2", "e3", "e4", "e5"].includes(v)
      );

      for (const variable of variablesAEnviar) {
        if (inputs[variable]) {
          await actualizarVariableEnFirebase(negocio.id, variable, inputs[variable]);
          await new Promise((res) => setTimeout(res, 300)); // Espaciado opcional
        }
      }

      alert("✅ Todas las variables fueron enviadas.");
    }}
  >
    Subir todas las variables (excepto fotos)
  </button>
</div>

      </div>
    </td>
  </tr>
)}


                  </React.Fragment>
                ))}
              </tbody>
            </table>
            
  
            {negocioIdSeleccionado !== null && (
              <div className="configuracion-fecha">
                <input
                  type="datetime-local"
                  value={nuevaFechaDesactivacion}
                  onChange={(e) =>
                    setNuevaFechaDesactivacion(e.target.value)
                  }
                />
                <button
                  onClick={handleConfigurarFechaDesactivacion}
                  className="boton-guardar-fecha"
                >
                  Guardar Fecha
                </button>
              </div>
            )}
  

          </React.Fragment>
        ) : (
          <div>
          <h2>Bienvenido al Panel de Control</h2>
          <input 
            type="password" 
            placeholder="Palabra secreta" 
            value={secretWord} 
            onChange={(e) => setSecretWord(e.target.value)} 
          />
          <input 
            type="password" 
            placeholder="Clave secreta" 
            value={secretKey} 
            onChange={(e) => setSecretKey(e.target.value)} 
          />
          <button onClick={handleLogin}>Iniciar Sesión</button>
          {loginError && <p>{loginError}</p>}
        </div>
        )}
      </div>
    </div>
  );
}  

export default PanelControl;



