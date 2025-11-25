
import React, { useState, useEffect } from 'react';
import Card from './Card';
import { supabase, isSupabaseConfigured } from '../supabaseClient';

interface Review {
    id: number;
    name: string;
    rating: number;
    comment: string;
    date: string;
}

const Reviews: React.FC = () => {
  const [rating, setRating] = useState(5);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [myReviewIds, setMyReviewIds] = useState<number[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Chargement des données au démarrage
  useEffect(() => {
    loadReviews();
    const ownedIds = localStorage.getItem('my_review_ids');
    if (ownedIds) {
      setMyReviewIds(JSON.parse(ownedIds));
    }
  }, []);

  const loadReviews = async () => {
    // 1. Essayer de charger depuis Supabase (Base de données partagée)
    if (isSupabaseConfigured) {
        const { data, error } = await supabase
            .from('reviews')
            .select('*')
            .order('id', { ascending: false });
        
        if (!error && data) {
            setReviews(data);
            return;
        }
    } 
    
    // 2. Fallback : Charger depuis le LocalStorage si pas de DB connectée
    const savedReviews = localStorage.getItem('site_reviews_db');
    if (savedReviews) {
        setReviews(JSON.parse(savedReviews));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    const form = e.currentTarget;
    const formData = new FormData(form);

    const name = formData.get('name') as string;
    const ratingVal = parseInt(formData.get('rating') as string);
    const comment = formData.get('comment') as string;
    // Date formatée par défaut, l'API ou Supabase peut la surcharger
    const date = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });

    try {
        let newReview: Review | null = null;

        // ÉTAPE 1 : Appeler votre fonction Netlify (ajouterAvis.js)
        // Cela permet de traiter la requête via votre serveur serverless
        try {
            const response = await fetch('/.netlify/functions/ajouterAvis', {
                method: 'POST',
                body: JSON.stringify({ name, rating: ratingVal, comment }),
                headers: { 'Content-Type': 'application/json' }
            });
            
            if (response.ok) {
                const result = await response.json();
                console.log("Réponse du serveur Netlify:", result.message);
                // On utilise les données renvoyées par le serveur (qui contiennent l'ID et la date générés)
                if (result.receivedData) {
                    newReview = result.receivedData;
                }
            }
        } catch (err) {
            console.warn("L'API Netlify n'est pas accessible en local ou erreur réseau:", err);
        }

        // Si l'API n'a pas renvoyé d'objet complet (ex: erreur), on crée l'objet manuellement
        if (!newReview) {
            newReview = { id: Date.now(), name, rating: ratingVal, comment, date };
        }

        // ÉTAPE 2 : Sauvegarde persistante (Supabase ou LocalStorage)
        if (isSupabaseConfigured && newReview) {
            // Sauvegarder dans la vraie base de données pour que tout le monde le voie
             const { data, error } = await supabase
                .from('reviews')
                .insert([{ 
                    name: newReview.name, 
                    rating: newReview.rating, 
                    comment: newReview.comment, 
                    date: newReview.date 
                }])
                .select();

            if (error) throw error;

             if (data && data[0]) {
                // On met à jour avec les données réelles de la DB (vrai ID)
                newReview = data[0];
             }
        } else {
            // Sauvegarde locale (fallback)
            const updatedReviews = [newReview, ...reviews];
            localStorage.setItem('site_reviews_db', JSON.stringify(updatedReviews));
        }

        // Mise à jour de l'affichage
        if (newReview) {
            setReviews([newReview, ...reviews]);
            
            // Sauvegarder que c'est MON avis (pour pouvoir le supprimer)
            const updatedMyIds = [...myReviewIds, newReview.id];
            setMyReviewIds(updatedMyIds);
            localStorage.setItem('my_review_ids', JSON.stringify(updatedMyIds));
        }

        setShowSuccess(true);
        form.reset();
        setRating(5);
        setTimeout(() => setShowSuccess(false), 3000);

    } catch (error) {
        console.error("Erreur d'envoi", error);
        alert("Erreur lors de la publication. Vérifiez votre connexion.");
    } finally {
        setIsSubmitting(false);
    }
  };

  const handleDelete = async (idToDelete: number) => {
    if (window.confirm("Voulez-vous vraiment supprimer votre avis ?")) {
        const originalReviews = [...reviews];
        // Suppression optimiste (immédiate)
        setReviews(reviews.filter(r => r.id !== idToDelete));

        if (isSupabaseConfigured) {
             const { error } = await supabase
                .from('reviews')
                .delete()
                .eq('id', idToDelete);
            
            if (error) {
                alert("Impossible de supprimer cet avis (Erreur DB)");
                setReviews(originalReviews); // Annuler la suppression si erreur
            }
        } else {
            const updatedReviews = originalReviews.filter(r => r.id !== idToDelete);
            localStorage.setItem('site_reviews_db', JSON.stringify(updatedReviews));
        }
    }
  };

  const renderStars = (count: number) => {
      return "★".repeat(count) + "☆".repeat(5 - count);
  };

  return (
    <section className="py-16 px-6 bg-orange-50/30">
      <div className="max-w-4xl mx-auto">
        <Card className="candy-cane-border">
          <h2 className="text-4xl font-bold text-orange-700 mb-8 flex items-center justify-center gap-3 text-center">
            <span className="text-3xl">⭐</span>
            Avis des étudiants
            <span className="text-3xl">⭐</span>
          </h2>

          {!isSupabaseConfigured && (
            <div className="mb-6 bg-blue-50 border-l-4 border-blue-500 text-blue-700 p-4 text-sm mx-auto max-w-2xl rounded-r" role="alert">
                <p className="font-bold">Mode Démo / Local</p>
                <p>Pour que les avis soient visibles par tout le monde sur internet, vous devez connecter la base de données Supabase dans le fichier <code>supabaseClient.ts</code>.</p>
            </div>
          )}
          
          <form 
            name="reviews" 
            onSubmit={handleSubmit}
            className="mb-12 bg-orange-50 p-6 md:p-8 rounded-2xl border border-orange-100 shadow-inner relative"
          >
            <h3 className="text-2xl font-bold text-orange-800 mb-6 text-center">Laissez votre avis</h3>
            
            <div className="flex flex-col md:flex-row gap-6 mb-6">
                <div className="flex-1">
                    <label htmlFor="name" className="block text-gray-700 font-medium mb-2">Votre nom</label>
                    <input
                        id="name"
                        name="name"
                        type="text"
                        placeholder="Ex: Alex"
                        className="w-full px-4 py-3 rounded-xl border border-orange-200 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200 transition-all bg-white"
                        required
                    />
                </div>
                <div className="flex-1">
                    <label className="block text-gray-700 font-medium mb-2">Votre note</label>
                    <input type="hidden" name="rating" value={rating} />
                    <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl border border-orange-200">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <button
                                key={star}
                                type="button"
                                onClick={() => setRating(star)}
                                className={`text-3xl transition-transform hover:scale-110 focus:outline-none ${rating >= star ? 'text-yellow-400' : 'text-gray-300'}`}
                                title={`${star} étoile${star > 1 ? 's' : ''}`}
                            >
                                ★
                            </button>
                        ))}
                    </div>
                </div>
            </div>
            
            <div className="mb-6">
                <label htmlFor="comment" className="block text-gray-700 font-medium mb-2">Votre commentaire</label>
                <textarea
                    id="comment"
                    name="comment"
                    placeholder="Qu'avez-vous pensé de l'ambiance, de la nourriture... ?"
                    className="w-full px-4 py-3 rounded-xl border border-orange-200 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200 transition-all h-32 resize-none bg-white"
                    required
                />
            </div>

            <div className="text-center">
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`font-bold py-3 px-8 rounded-full transition-all duration-300 transform hover:scale-105 shadow-lg flex items-center justify-center gap-2 mx-auto ${
                        isSubmitting
                        ? 'bg-gray-400 cursor-not-allowed text-white'
                        : 'bg-orange-600 hover:bg-orange-700 text-white'
                    }`}
                >
                     {isSubmitting ? 'Envoi au serveur...' : (
                        <>Publier l'avis <span className="text-xl">📢</span></>
                     )}
                </button>
            </div>

            {showSuccess && (
                <div className="absolute top-0 left-0 w-full h-full bg-white/95 backdrop-blur-sm flex items-center justify-center rounded-2xl border-2 border-orange-500 animate-fade-in z-20">
                    <div className="text-center">
                        <div className="text-5xl mb-2">⭐</div>
                        <p className="text-orange-800 text-xl font-bold">Merci pour votre avis !</p>
                    </div>
                </div>
            )}
          </form>

          {/* List of Reviews */}
          {reviews.length > 0 ? (
              <div className="space-y-6">
                 {reviews.map((review) => (
                     <div key={review.id} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm transition-all hover:shadow-md relative group">
                        <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-gradient-to-br from-orange-400 to-red-400 rounded-full flex items-center justify-center text-white font-bold shadow-md">
                                    {review.name.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <h4 className="font-bold text-gray-800">{review.name}</h4>
                                    <div className="text-yellow-400 text-sm tracking-wide">
                                        {renderStars(review.rating)}
                                    </div>
                                </div>
                            </div>
                            <span className="text-xs text-gray-400 bg-gray-50 px-2 py-1 rounded-full">{review.date}</span>
                        </div>
                        <p className="text-gray-600 leading-relaxed italic">
                            "{review.comment}"
                        </p>

                        {/* Delete Button - Only visible if I own this review */}
                        {myReviewIds.includes(review.id) && (
                            <button 
                                onClick={() => handleDelete(review.id)}
                                className="absolute top-4 right-4 text-gray-300 hover:text-red-500 hover:bg-red-50 p-2 rounded-full transition-all opacity-0 group-hover:opacity-100"
                                title="Supprimer mon avis"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
                            </button>
                        )}
                     </div>
                 ))}
              </div>
          ) : (
            <div className="text-center py-10 text-gray-500">
                <p>Aucun avis pour le moment. Soyez le premier !</p>
            </div>
          )}
        </Card>
      </div>
    </section>
  );
};

export default Reviews;
