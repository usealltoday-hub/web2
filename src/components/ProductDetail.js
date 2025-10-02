import React, { useState, useEffect } from 'react';
import { ref, onValue } from 'firebase/database';
import { appFire, Data_Base, Storage } from '../firebase'; // ✅ correcto

import { useNavigate } from 'react-router-dom'; // Importar useNavigate para redirigir

function DetailScreen() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate(); // Hook para navegación

  useEffect(() => {
    // Accedemos al nodo 'categoryData' de la base de datos
    const db = Data_Base;
    const categoryRef = ref(db, 'categoryData'); // Ruta del nodo 'categoryData'

    const onValueChange = (snapshot) => {
      const categoriesData = [];
      snapshot.forEach((childSnapshot) => {
        const categoryData = {
          id: childSnapshot.key,
          ...childSnapshot.val(),
        };
        categoriesData.push(categoryData);
      });
      setCategories(categoriesData);
      setLoading(false);
    };

    // Escuchar cambios en 'categoryData'
    const unsubscribe = onValue(categoryRef, onValueChange);

    // Cleanup al desmontar el componente
    return () => {
      unsubscribe();
    };
  }, []); // Solo se ejecuta una vez cuando se monta el componente

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', backgroundColor: '#f9f9f9', padding: '20px', maxWidth: '900px', margin: '0 auto' }}>
      {/* Botón para volver al Panel */}
      <button 
        onClick={() => navigate('/')} 
        style={{
          position: 'absolute', top: '20px', left: '20px', padding: '10px 20px',
          backgroundColor: '#4CAF50', color: 'white', border: 'none', borderRadius: '5px',
          cursor: 'pointer', fontSize: '16px', boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)', zIndex: '10'
        }}
      >
        Volver al Panel
      </button>

      <h1 style={{ textAlign: 'center', color: '#333', fontSize: '36px', marginBottom: '20px' }}>Seccion informativa</h1>
      <p style={{ textAlign: 'center', color: '#555', fontSize: '18px', marginBottom: '20px' }}>
        Aquí es donde consultaras las categorias
      </p>

      <h2 style={{ color: '#333', fontSize: '28px', marginBottom: '20px' }}>Categorías</h2>
      {loading ? (
        <p style={{ textAlign: 'center', fontSize: '20px', color: '#888' }}>Cargando categorías...</p>
      ) : (
        <ul style={{ listStyleType: 'none', padding: '0' }}>
          {categories.map((category) => (
            <li key={category.id} style={{
              display: 'flex', alignItems: 'center', backgroundColor: '#fff', marginBottom: '20px', padding: '15px',
              borderRadius: '10px', boxShadow: '0 8px 15px rgba(0, 0, 0, 0.1)', transition: 'all 0.3s ease',
              ':hover': { boxShadow: '0 12px 20px rgba(0, 0, 0, 0.2)' }
            }}>
              {/* Icono de la categoría, accediendo a category.icon.uri */}
              <div style={{ width: '50px', height: '50px', marginRight: '20px' }}>
                <img 
                  src={category.icon?.uri} 
                  alt={category.name} 
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} 
                />
              </div>
              <div>
                <h3 style={{ fontSize: '22px', margin: '0', color: '#333' }}>
                  {category.name} <span style={{ fontSize: '16px', color: '#888' }}>({category.id})</span>
                </h3>
                <p style={{ fontSize: '16px', color: '#777', marginTop: '5px' }}>{category.description}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default DetailScreen;
