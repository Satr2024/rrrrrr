exports.handler = async (event, context) => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json"
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  if (event.httpMethod === "POST") {
    try {
      const data = JSON.parse(event.body);
      
      if (!data.name || !data.message) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ error: "Nom et message requis" })
        };
      }

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          message: "Suggestion reçue par le serveur !",
          receivedData: {
            id: Date.now(),
            name: data.name,
            message: data.message,
            date: new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
          }
        })
      };
    } catch (error) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "Données invalides" })
      };
    }
  }

  return {
    statusCode: 405,
    headers,
    body: JSON.stringify({ error: "Méthode non autorisée" })
  };
};