exports.handler = async (event, context) => {
  // Headers pour autoriser les requêtes (CORS)
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json"
  };

  // Gérer les requêtes OPTIONS (pre-flight pour les navigateurs)
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  if (event.httpMethod === "POST") {
    try {
      const data = JSON.parse(event.body);
      
      // Validation basique
      if (!data.name || !data.comment) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ error: "Nom et commentaire requis" })
        };
      }

      // On renvoie les données confirmées au frontend.
      // NOTE : C'est ici qu'on connecterait une base de données serveur si on n'utilisait pas Supabase côté client.
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          message: "Avis reçu par le serveur !",
          receivedData: {
            id: Date.now(), // ID généré par le serveur
            name: data.name,
            rating: data.rating,
            comment: data.comment,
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