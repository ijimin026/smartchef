import React, { useState, useEffect, useCallback } from 'react';
import { Recipe, Tab, MealPlan, Ingredient } from './types';
import { generateRecipes, generateRecipeImage, generateMealPlan } from './services/geminiService';
import { RecipeCard } from './components/RecipeCard';
import { Button } from './components/Button';

const App: React.FC = () => {
  // --- State ---
  const [activeTab, setActiveTab] = useState<Tab>(Tab.INPUT);
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState('');
  
  const [generatedRecipes, setGeneratedRecipes] = useState<Recipe[]>([]);
  const [favorites, setFavorites] = useState<Recipe[]>([]);
  const [mealPlan, setMealPlan] = useState<MealPlan | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // --- Helpers ---
  const handleAddIngredient = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (inputValue.trim() && !ingredients.includes(inputValue.trim())) {
      setIngredients([...ingredients, inputValue.trim()]);
      setInputValue('');
    }
  };

  const removeIngredient = (ing: string) => {
    setIngredients(ingredients.filter(i => i !== ing));
  };

  const toggleFavorite = (recipe: Recipe) => {
    if (favorites.some(f => f.id === recipe.id)) {
      setFavorites(favorites.filter(f => f.id !== recipe.id));
    } else {
      setFavorites([...favorites, recipe]);
    }
  };

  // --- API Calls ---
  const handleGenerateRecipes = async () => {
    if (ingredients.length === 0) return;
    
    setLoading(true);
    setError(null);
    setActiveTab(Tab.RECIPES); // Switch to recipes tab immediately to show loading state there
    
    try {
      const recipes = await generateRecipes(ingredients);
      setGeneratedRecipes(recipes);
      
      // Trigger image generation in background
      recipes.forEach(async (recipe, index) => {
        const imageUrl = await generateRecipeImage(recipe.name);
        if (imageUrl) {
            setGeneratedRecipes(prev => 
                prev.map(r => r.id === recipe.id ? { ...r, imageUrl } : r)
            );
        }
      });
    } catch (err) {
      setError("레시피 생성에 실패했습니다. 다시 시도해주세요.");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateMealPlan = async () => {
    if (ingredients.length === 0 && favorites.length === 0) {
        setError("먼저 재료를 추가해주세요.");
        return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
        const plan = await generateMealPlan(ingredients);
        setMealPlan(plan);

        // Fetch images for meal plan
        const meals = [plan.breakfast, plan.lunch, plan.dinner];
        meals.forEach(async (meal) => {
            if (meal) {
                const imageUrl = await generateRecipeImage(meal.name);
                if (imageUrl) {
                    setMealPlan(prev => {
                        if (!prev) return null;
                        return {
                            ...prev,
                            breakfast: prev.breakfast?.id === meal.id ? { ...prev.breakfast, imageUrl } : prev.breakfast,
                            lunch: prev.lunch?.id === meal.id ? { ...prev.lunch, imageUrl } : prev.lunch,
                            dinner: prev.dinner?.id === meal.id ? { ...prev.dinner, imageUrl } : prev.dinner,
                        };
                    });
                }
            }
        });

    } catch (err) {
        setError("식단 계획 생성에 실패했습니다.");
    } finally {
        setLoading(false);
    }
  };


  // --- Render Sections ---

  const renderInputSection = () => (
    <div className="max-w-2xl mx-auto w-full flex flex-col items-center justify-center min-h-[60vh] text-center p-6">
       <div className="bg-white p-8 rounded-[2rem] shadow-xl w-full border border-slate-100 relative overflow-hidden">
          {/* Decorative fridge handle */}
          <div className="absolute left-0 top-1/4 bottom-1/4 w-3 bg-slate-200 rounded-r-lg shadow-inner"></div>

          <div className="mb-8">
            <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4 text-4xl">
                🥦
            </div>
            <h2 className="text-3xl font-bold text-slate-800 mb-2">냉장고에 무엇이 있나요?</h2>
            <p className="text-slate-500">가진 재료를 입력하면 마법 같은 요리를 만들어 드려요.</p>
          </div>

          <form onSubmit={handleAddIngredient} className="relative w-full mb-6">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="예: 계란, 토마토, 닭고기..."
              className="w-full px-6 py-4 rounded-2xl bg-slate-50 border-2 border-slate-200 focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-100 transition-all text-lg"
            />
            <button 
              type="submit"
              className="absolute right-3 top-2 bottom-2 bg-blue-500 text-white px-6 rounded-xl font-bold hover:bg-blue-600 transition-colors"
            >
              추가
            </button>
          </form>

          {ingredients.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-8 justify-center">
              {ingredients.map((ing) => (
                <span key={ing} className="bg-blue-50 text-blue-700 px-4 py-2 rounded-full text-sm font-bold flex items-center gap-2 border border-blue-100 animate-fadeIn">
                  {ing}
                  <button onClick={() => removeIngredient(ing)} className="hover:text-blue-900">&times;</button>
                </span>
              ))}
            </div>
          )}

          <Button 
            onClick={handleGenerateRecipes}
            disabled={ingredients.length === 0}
            className="w-full text-lg py-4"
          >
            레시피 찾기
          </Button>
       </div>
    </div>
  );

  const renderRecipeGrid = (list: Recipe[], emptyMsg: string) => {
    if (loading && list.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center h-[60vh] w-full text-center">
            <div className="w-24 h-24 mb-4 relative">
                <div className="absolute inset-0 border-4 border-slate-200 rounded-full"></div>
                <div className="absolute inset-0 border-4 border-blue-500 rounded-full border-t-transparent animate-spin"></div>
            </div>
            <h3 className="text-2xl font-bold text-slate-700">AI 셰프가 생각 중입니다...</h3>
            <p className="text-slate-500 mt-2">맛있는 레시피를 만들고 그림을 그리고 있어요.</p>
        </div>
      );
    }

    if (list.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center h-[60vh] w-full text-center p-6">
            <div className="text-6xl mb-4">🍽️</div>
            <h3 className="text-xl font-bold text-slate-600">{emptyMsg}</h3>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pb-24 w-full px-4">
        {list.map(recipe => (
          <RecipeCard 
            key={recipe.id} 
            recipe={recipe} 
            isFavorite={favorites.some(f => f.id === recipe.id)}
            onToggleFavorite={toggleFavorite}
          />
        ))}
      </div>
    );
  };

  const renderMealPlan = () => {
    if (!mealPlan && !loading) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] text-center p-6 bg-white rounded-3xl shadow-lg border border-slate-100 max-w-2xl mx-auto">
                <div className="text-6xl mb-4">📅</div>
                <h3 className="text-2xl font-bold text-slate-800 mb-2">하루 식단 계획하기</h3>
                <p className="text-slate-500 mb-8">냉장고에 있는 재료로 완벽한 하루 식단을 짜드립니다.</p>
                <Button onClick={handleGenerateMealPlan} disabled={ingredients.length === 0}>
                    식단 생성하기
                </Button>
                {ingredients.length === 0 && <p className="text-red-400 text-sm mt-4">먼저 재료를 추가해주세요!</p>}
            </div>
        );
    }

    if (loading && !mealPlan) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] w-full text-center">
                <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-slate-600 font-medium">건강한 하루를 계획 중입니다...</p>
            </div>
        );
    }

    return (
        <div className="space-y-8 pb-24 max-w-4xl mx-auto px-4">
            {mealPlan?.breakfast && (
                <div className="animate-slideUp" style={{ animationDelay: '0ms' }}>
                    <div className="flex items-center gap-2 mb-4">
                        <span className="text-3xl">🌅</span>
                        <h2 className="text-2xl font-bold text-slate-800">아침</h2>
                    </div>
                    <RecipeCard 
                        recipe={mealPlan.breakfast} 
                        isFavorite={favorites.some(f => f.id === mealPlan.breakfast!.id)}
                        onToggleFavorite={toggleFavorite}
                        expanded={true}
                    />
                </div>
            )}
            {mealPlan?.lunch && (
                 <div className="animate-slideUp" style={{ animationDelay: '100ms' }}>
                    <div className="flex items-center gap-2 mb-4">
                        <span className="text-3xl">☀️</span>
                        <h2 className="text-2xl font-bold text-slate-800">점심</h2>
                    </div>
                    <RecipeCard 
                        recipe={mealPlan.lunch} 
                        isFavorite={favorites.some(f => f.id === mealPlan.lunch!.id)}
                        onToggleFavorite={toggleFavorite}
                        expanded={true}
                    />
                </div>
            )}
            {mealPlan?.dinner && (
                 <div className="animate-slideUp" style={{ animationDelay: '200ms' }}>
                    <div className="flex items-center gap-2 mb-4">
                        <span className="text-3xl">🌙</span>
                        <h2 className="text-2xl font-bold text-slate-800">저녁</h2>
                    </div>
                    <RecipeCard 
                        recipe={mealPlan.dinner} 
                        isFavorite={favorites.some(f => f.id === mealPlan.dinner!.id)}
                        onToggleFavorite={toggleFavorite}
                        expanded={true}
                    />
                </div>
            )}
        </div>
    );
  };

  return (
    <div className="min-h-screen bg-sky-200 flex flex-col font-['Quicksand'] pb-20 md:pb-0">
      
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-sky-100 shadow-sm px-6 py-4 flex items-center justify-between">
         <div className="flex items-center gap-3">
             <div className="bg-sky-500 p-2 rounded-lg text-white">
                 <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
             </div>
             <h1 className="text-xl md:text-2xl font-bold text-slate-800 tracking-tight">스마트 냉장고 셰프</h1>
         </div>
         <div className="hidden md:flex gap-1 bg-slate-100 p-1 rounded-xl">
            {Object.values(Tab).map(tab => (
                <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === tab ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                    {tab === Tab.INPUT && '재료 입력'}
                    {tab === Tab.RECIPES && '레시피 추천'}
                    {tab === Tab.FAVORITES && '즐겨찾기'}
                    {tab === Tab.MEAL_PLAN && '식단 계획'}
                </button>
            ))}
         </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow p-4 md:p-8 max-w-7xl mx-auto w-full">
         {error && (
            <div className="bg-red-100 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-6 flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                {error}
            </div>
         )}

         <div className="animate-fadeIn">
            {activeTab === Tab.INPUT && renderInputSection()}
            {activeTab === Tab.RECIPES && renderRecipeGrid(generatedRecipes, "아직 레시피가 없어요! 재료를 추가하고 찾아보세요.")}
            {activeTab === Tab.FAVORITES && renderRecipeGrid(favorites, "아직 즐겨찾는 레시피가 없습니다.")}
            {activeTab === Tab.MEAL_PLAN && renderMealPlan()}
         </div>
      </main>

      {/* Mobile Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-6 py-3 flex justify-between z-50 safe-area-bottom shadow-[0_-5px_10px_rgba(0,0,0,0.05)]">
        <button 
            onClick={() => setActiveTab(Tab.INPUT)}
            className={`flex flex-col items-center gap-1 ${activeTab === Tab.INPUT ? 'text-blue-500' : 'text-slate-400'}`}
        >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
            <span className="text-[10px] font-bold">냉장고</span>
        </button>
        <button 
            onClick={() => setActiveTab(Tab.RECIPES)}
            className={`flex flex-col items-center gap-1 ${activeTab === Tab.RECIPES ? 'text-blue-500' : 'text-slate-400'}`}
        >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
            <span className="text-[10px] font-bold">레시피</span>
        </button>
        <button 
             onClick={() => setActiveTab(Tab.MEAL_PLAN)}
             className={`flex flex-col items-center gap-1 ${activeTab === Tab.MEAL_PLAN ? 'text-blue-500' : 'text-slate-400'}`}
        >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            <span className="text-[10px] font-bold">식단</span>
        </button>
        <button 
            onClick={() => setActiveTab(Tab.FAVORITES)}
            className={`flex flex-col items-center gap-1 ${activeTab === Tab.FAVORITES ? 'text-blue-500' : 'text-slate-400'}`}
        >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
            <span className="text-[10px] font-bold">보관함</span>
        </button>
      </nav>
      
      {/* Animations style */}
      <style>{`
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
            animation: fadeIn 0.4s ease-out forwards;
        }
        @keyframes slideUp {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .animate-slideUp {
            animation: slideUp 0.5s ease-out forwards;
            opacity: 0; 
        }
        .safe-area-bottom {
            padding-bottom: env(safe-area-inset-bottom);
        }
      `}</style>
    </div>
  );
};

export default App;