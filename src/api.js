import appFire from "./firebase";
import { getAuth, signInWithCustomToken } from "firebase/auth";

const API_URL = process.env.REACT_APP_API_URL;
const ACCESS_KEY = process.env.REACT_APP_ACCESS_KEY;

export const authenticateWithToken = async () => {
  try {
    const response = await fetch(`${API_URL}/grantAccess`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ key: ACCESS_KEY }),
    });

    const data = await response.json();

    if (response.ok && data.success) {
      const token = data.token;
      const auth = getAuth(appFire);
      await signInWithCustomToken(auth, token);

      localStorage.setItem('firebaseToken', token);

      console.log('Autenticación exitosa');
    } else {
      console.error('Error:', data.message);
    }
  } catch (error) {
    console.error('Error en la solicitud:', error);
  }
};

export const verifyUser = async (uid) => {
  try {
    const response = await fetch(`${API_URL}/verifyAccess`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ uid: uid }),
    });

    const data = await response.json();

    if (response.ok && data.success) {
      console.log('Usuario verificado');
    } else {
      console.error('Error:', data.message);
    }
  } catch (error) {
    console.error('Error en la verificación:', error);
  }
};
