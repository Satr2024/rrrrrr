
import React, { useState, useEffect } from 'react';
import Card from './Card';
import { supabase, isSupabaseConfigured } from '../supabaseClient';

interface Suggestion {
  id: number;
  name: string;
  message: string;
  date: string;
}

const Suggestions: React.FC = () => {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [mySuggestionIds, setMySuggestionIds] = useState<number[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    loadSuggestions();
    const ownedIds = localStorage.getItem('my_suggestion_ids');
    if (ownedIds) {
      setMySuggestionIds(JSON.parse(ownedIds));
    }
  }, []);

  const loadSuggestions = async () => {
    // 1. Supabase
    if (isSupabaseConfigured) {
        const { data, error } = await supabase
            .from('suggestions')
            .select('*')
            .order('id', { ascending: false });
        
        if (!error && data) {
            setSuggestions(data);
            return;
        }
    } 
    
    // 2. Fallback LocalStorage
    const savedSuggestions = localStorage.getItem('site_suggestions_db');
    if (savedSuggestions) {
        setSuggestions(JSON.parse(savedSuggestions));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    const form = e.currentTarget;
    const formData = new FormData(form);
    
    const name = formData.get('nom') as string;
    const message = formData.get('message') as string;
    const date = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });

    try {
        let newSuggestion: Suggestion | null = null;

        // ÉTAPE 1 : Appel API Netlify (ajouterIdee.js)
        try {
            const response = await fetch('/.netlify/functions/ajouterIdee', {
                method: 'POST',
                body: JSON.stringify({ name, message }),
                headers: { 'Content-Type': 'application/json' }
            });
            
            if (response.ok) {
                const result = await response.json();
                console.log("Réponse API:", result.message);
                if (result.receivedData) {
                    newSuggestion = result.receivedData;
                }
            }
        } catch (err) {
            console.warn("Erreur API Netlify (peut-être en local ?)", err);
        }

        if (!newSuggestion) {
             newSuggestion = { id: Date.now(), name, message, date };
        }

        // ÉTAPE 2 : Persistance (Supabase ou Local)
        if (isSupabaseConfigured && newSuggestion) {
            const { data, error } = await supabase
                .from('suggestions')
                .insert([{ name: newSuggestion.name, message: newSuggestion.message, date: newSuggestion.date }])
                .select();

            if (error) throw error;

            if (data && data[0]) {
                newSuggestion = data[0];
            }
        } else {
            // Fallback local
            const updatedList = [newSuggestion, ...suggestions];
            localStorage.setItem('site_suggestions_db', JSON.stringify(updatedList));
        }

        if (newSuggestion) {
             setSuggestions([newSuggestion!, ...suggestions]);
             const updatedMyIds = [...mySuggestionIds, newSuggestion!.id];
             setMySuggestionIds(updatedMyIds);
             localStorage.setItem('my_suggestion_ids', JSON.stringify(updatedMyIds));
        }

        setShowSuccess(true);
        form.reset();
        setTimeout(() => setShowSuccess(false), 3000);

    } catch (error) {
        console.error("Erreur d'envoi", error);
        alert("Une erreur est survenue.");
    } finally {
        setIsSubmitting(false);
    }
  };

  const handleDelete = async (idToDelete: number) => {
      if (window.confirm("Voulez-vous vraiment supprimer votre suggestion ?")) {
          const originalList = [...suggestions];
          setSuggestions(suggestions.filter(s => s.id !== idToDelete));

          if (isSupabaseConfigured) {
              const { error } = await supabase
                .from('suggestions')
                .delete()
                .eq('id', idToDelete);
              
              if (error) setSuggestions(originalList);
          } else {
              const updatedList = originalList.filter(s => s.id !== idToDelete);
              localStorage.setItem('site_suggestions_db', JSON.stringify(updatedList));
          }
      }
  };

  return (
    <section className="py-16 px-6">
      <div className="max-w-4xl mx-auto">
        <Card className="candy-cane-border">
          <h2 className="text-4xl font-bold text-orange-700 mb-2 flex items-center justify-center gap-3 text-center">
            <span className="text-3xl">📬</span>
            Boîte à idées
            <span className="text-3xl">💡</span>
          </h2>
          <p className="text-center text-gray-600 mb-8">
            Une idée pour le café ?
          </p>
          
          <form 
            name="suggestions" 
            onSubmit={handleSubmit}
            className="mb-12 max-w-xl mx-auto relative"
          >
            <div className="mb-4">
               <label htmlFor="nom" className="block text-gray-700 font-medium mb-2">Votre nom :</label>
               <input
                  id="nom"
                  type="text"
                  name="nom"
                  required
                  placeholder="Votre nom"
                  className="w-full px-4 py-3 rounded-xl border-2 border-orange-200 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200 transition-all"
                />
            </div>
            
            <div className="mb-6">
              <label htmlFor="message" className="block text-gray-700 font-medium mb-2">Votre suggestion :</label>
              <textarea
                id="message"
                name="message"
                required
                placeholder="Votre suggestion ici..."
                className="w-full px-4 py-3 rounded-xl border-2 border-orange-200 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200 transition-all min-h-[120px]"
              ></textarea>
            </div>

            <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full font-bold py-3 px-6 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 ${
                    isSubmitting 
                    ? 'bg-gray-400 cursor-not-allowed text-white' 
                    : 'bg-green-600 hover:bg-green-700 hover:scale-105 text-white'
                }`}
              >
                {isSubmitting ? 'Envoi au serveur...' : (
                    <>Envoyer <span className="text-xl">📨</span></>
                )}
            </button>

            {showSuccess && (
                <div className="absolute top-0 left-0 w-full h-full bg-white/90 backdrop-blur-sm flex items-center justify-center rounded-xl border-2 border-green-500 animate-fade-in z-10">
                    <p className="text-green-700 text-xl font-bold flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                        Merci pour votre idée !
                    </p>
                </div>
            )}
          </form>

          {/* List of Suggestions */}
          {suggestions.length > 0 ? (
              <div className="border-t-2 border-orange-100 pt-8">
                <h3 className="text-2xl font-bold text-orange-800 mb-6 text-center">Les idées de la communauté</h3>
                <div className="grid gap-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                    {suggestions.map((item) => (
                        <div key={item.id} className="bg-orange-50 p-4 rounded-xl border border-orange-100 shadow-sm hover:shadow-md transition-shadow relative group">
                            <div className="flex justify-between items-start mb-2">
                                <span className="font-bold text-orange-900 flex items-center gap-2">
                                    <div className="w-8 h-8 bg-orange-200 rounded-full flex items-center justify-center text-orange-700 text-sm">
                                        {item.name.charAt(0).toUpperCase()}
                                    </div>
                                    {item.name}
                                </span>
                                <span className="text-xs text-orange-400 font-medium">{item.date}</span>
                            </div>
                            <p className="text-gray-700 ml-10">{item.message}</p>
                            
                            {mySuggestionIds.includes(item.id) && (
                                <button 
                                    onClick={() => handleDelete(item.id)}
                                    className="absolute top-2 right-2 text-red-400 hover:text-red-600 hover:bg-red-50 p-1 rounded transition-colors opacity-0 group-hover:opacity-100"
                                    title="Supprimer"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
                                </button>
                            )}
                        </div>
                    ))}
                </div>
              </div>
          ) : (
              <div className="text-center py-6 text-gray-400">La boîte est vide... pour l'instant !</div>
          )}
        </Card>
      </div>
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #fff7ed; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background-color: #fdba74; border-radius: 20px; }
      `}</style>
    </section>
  );
};

export default Suggestions;
