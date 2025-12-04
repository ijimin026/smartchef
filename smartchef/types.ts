export interface Ingredient {
  id: string;
  name: string;
}

export interface Recipe {
  id: string;
  name: string;
  description: string;
  ingredients: string[];
  steps: string[];
  difficulty: 'Easy' | 'Medium' | 'Hard';
  calories: number;
  cookingTime: string;
  imageUrl?: string; // Generated AI image
  isFavorite?: boolean;
}

export interface MealPlan {
  breakfast: Recipe | null;
  lunch: Recipe | null;
  dinner: Recipe | null;
}

export enum Tab {
  INPUT = 'INPUT',
  RECIPES = 'RECIPES',
  FAVORITES = 'FAVORITES',
  MEAL_PLAN = 'MEAL_PLAN'
}