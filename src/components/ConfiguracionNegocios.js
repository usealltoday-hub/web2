import React, { useState, useEffect } from 'react';
import appFire from '../firebase';
import { ref, onValue } from 'firebase/database';

const ConfiguracionNegocios = ({ negocioId }) => {
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({});
  const [negocio, setNegocio] = useState(null);

  useEffect(() => {
    const db = appFire.Data_Base;
    const negocioRef = ref(db, `restaurantData/${negocioId}`);

    const getNegocioDetails = () => {
      onValue(negocioRef, (snapshot) => {
        if (snapshot.exists()) {
          setNegocio(snapshot.val());
          setFormData(snapshot.val());
        } else {
          console.log('No se encontraron datos para el negocio con ID:', negocioId);
        }
      }, (error) => {
        console.error('Error al obtener los detalles del negocio:', error);
      });
    };

    getNegocioDetails();

    // Cleanup
    return () => {
      // Detener cualquier suscripción a cambios si es necesario
    };
  }, [negocioId]);

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleEditToggle = () => {
    setEditMode(!editMode);
  };

  const handleSaveChanges = () => {
    // Aquí puedes agregar la lógica para guardar los cambios en la base de datos
    console.log('Guardando cambios:', formData);
    handleEditToggle(); // Desactivar el modo de edición después de guardar los cambios
  };

  if (!negocio) {
    return <div>Cargando...</div>;
  }

  return (
    <div className="configuracion-negocios">
      <h2>Configuración de Negocio</h2>
      {editMode ? (
        <form className="formulario-editar">
          <label htmlFor="nombre">Nombre:</label>
          <input
            type="text"
            name="name"
            value={formData.name || ''}
            onChange={handleInputChange}
          />
          <label htmlFor="telefono">Teléfono:</label>
          <input
            type="text"
            name="telefono"
            value={formData.telefono || ''}
            onChange={handleInputChange}
          />
          <label htmlFor="direccion">Dirección:</label>
          <input
            type="text"
            name="direccion"
            value={formData.direccion || ''}
            onChange={handleInputChange}
          />
          {/* Agregar más campos de formulario según sea necesario */}
          <div className="botones">
            <button onClick={handleSaveChanges} className="boton-guardar">Guardar Cambios</button>
            <button onClick={handleEditToggle} className="boton-cancelar">Cancelar</button>
          </div>
        </form>
      ) : (
        <div className="informacion-negocio">
          <p><strong>Nombre:</strong> {negocio.name}</p>
          <p><strong>Teléfono:</strong> {negocio.telefono}</p>
          <p><strong>Dirección:</strong> {negocio.direccion}</p>
          {/* Mostrar más información según sea necesario */}
          <button onClick={handleEditToggle} className="boton-editar">Editar</button>
        </div>
      )}
    </div>
  );
};

export default ConfiguracionNegocios;
