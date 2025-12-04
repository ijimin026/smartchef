import React, { useState } from 'react';
import { Recipe } from '../types';
import { Button } from './Button';

interface RecipeCardProps {
  recipe: Recipe;
  isFavorite: boolean;
  onToggleFavorite: (recipe: Recipe) => void;
  expanded?: boolean;
}

export const RecipeCard: React.FC<RecipeCardProps> = ({ recipe, isFavorite, onToggleFavorite, expanded = false }) => {
  const [isExpanded, setIsExpanded] = useState(expanded);

  // Difficulty badge color and text
  const difficultyMap = {
    Easy: { color: 'bg-green-100 text-green-700', text: '쉬움' },
    Medium: { color: 'bg-yellow-100 text-yellow-700', text: '보통' },
    Hard: { color: 'bg-red-100 text-red-700', text: '어려움' },
  };

  const difficultyInfo = difficultyMap[recipe.difficulty] || difficultyMap.Medium;

  return (
    <div className="bg-white rounded-3xl shadow-lg overflow-hidden border border-slate-100 transition-all hover:shadow-xl flex flex-col h-full">
      <div className="relative h-56 w-full bg-slate-200 shrink-0">
        {recipe.imageUrl ? (
          <img 
            src={recipe.imageUrl} 
            alt={recipe.name} 
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-400 bg-slate-100 animate-pulse">
            <span className="text-sm font-medium">이미지 생성 중...</span>
          </div>
        )}
        <button 
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(recipe);
          }}
          className="absolute top-4 right-4 p-2 bg-white/90 backdrop-blur-sm rounded-full shadow-sm hover:scale-110 transition-transform"
        >
          <svg 
            className={`w-6 h-6 ${isFavorite ? 'text-red-500 fill-current' : 'text-slate-400'}`} 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
        </button>
      </div>

      <div className="p-6 flex flex-col flex-grow">
        <div className="flex justify-between items-start mb-2">
            <h3 className="text-xl font-bold text-slate-800 leading-tight">{recipe.name}</h3>
        </div>
        
        <p className="text-slate-500 text-sm mb-4 line-clamp-2">{recipe.description}</p>
        
        <div className="flex flex-wrap gap-2 mb-4">
            <span className={`px-2 py-1 rounded-md text-xs font-semibold ${difficultyInfo.color}`}>
                {difficultyInfo.text}
            </span>
            <span className="px-2 py-1 rounded-md text-xs font-semibold bg-blue-50 text-blue-700">
                {recipe.calories} kcal
            </span>
            <span className="px-2 py-1 rounded-md text-xs font-semibold bg-orange-50 text-orange-700">
                {recipe.cookingTime}
            </span>
        </div>

        <div className={`space-y-4 overflow-hidden transition-all duration-300 ${isExpanded ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'}`}>
            <div className="border-t border-slate-100 pt-4">
                <h4 className="font-bold text-slate-700 mb-2 text-sm uppercase tracking-wide">재료</h4>
                <ul className="list-disc list-inside space-y-1 text-sm text-slate-600">
                    {recipe.ingredients.map((ing, idx) => (
                        <li key={idx}>{ing}</li>
                    ))}
                </ul>
            </div>
            
            <div className="border-t border-slate-100 pt-4">
                <h4 className="font-bold text-slate-700 mb-2 text-sm uppercase tracking-wide">조리 순서</h4>
                <ol className="list-decimal list-inside space-y-3 text-sm text-slate-600">
                    {recipe.steps.map((step, idx) => (
                        <li key={idx} className="pl-2">
                            <span className="text-slate-800">{step}</span>
                        </li>
                    ))}
                </ol>
            </div>
        </div>
        
        <div className="mt-auto pt-4">
            <Button 
                variant="secondary" 
                className="w-full text-sm py-2"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                {isExpanded ? '접기' : '레시피 보기'}
            </Button>
        </div>
      </div>
    </div>
  );
};