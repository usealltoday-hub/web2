// api.js
const API_URL_GET = "https://us-central1-projectx1-8e70f.cloudfunctions.net/getAllData";
const API_URL_WRITE = "https://us-central1-projectx1-8e70f.cloudfunctions.net/writeData";
const PASSWORD = "91nk1";

export const fetchAllData = async () => {
  try {
    const response = await fetch(API_URL_GET, {
      headers: {
        'X-Password': PASSWORD
      }
    });

    if (!response.ok) {
      const errorText = await response.text();  // Obtener el mensaje de error del cuerpo de la respuesta
      console.error(`Error ${response.status}: ${response.statusText} - ${errorText}`);
      throw new Error(`Error ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching data:', error);
    throw error;
  }
};

export const sendData = async (data) => {
  try {
    const response = await fetch(API_URL_WRITE, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Password': PASSWORD
      },
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      const errorText = await response.text();  // Obtener el mensaje de error del cuerpo de la respuesta
      console.error(`Error ${response.status}: ${response.statusText} - ${errorText}`);
      throw new Error(`Error ${response.status}: ${response.statusText}`);
    }

    return await response.text();
  } catch (error) {
    console.error('Error sending data:', error);
    throw error;
  }
};
