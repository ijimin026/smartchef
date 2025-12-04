import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Recipe, MealPlan } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const recipeSchema: Schema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      name: { type: Type.STRING, description: "요리 이름" },
      description: { type: Type.STRING, description: "짧고 먹음직스러운 요리 설명" },
      ingredients: { 
        type: Type.ARRAY, 
        items: { type: Type.STRING },
        description: "재료 목록과 수량"
      },
      steps: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: "단계별 조리법"
      },
      difficulty: { type: Type.STRING, enum: ["Easy", "Medium", "Hard"] },
      calories: { type: Type.INTEGER, description: "1인분 대략적인 칼로리" },
      cookingTime: { type: Type.STRING, description: "총 조리 시간 (예: '30분')" }
    },
    required: ["name", "description", "ingredients", "steps", "difficulty", "calories", "cookingTime"]
  }
};

const mealPlanSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    breakfast: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING },
        description: { type: Type.STRING },
        ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
        steps: { type: Type.ARRAY, items: { type: Type.STRING } },
        difficulty: { type: Type.STRING, enum: ["Easy", "Medium", "Hard"] },
        calories: { type: Type.INTEGER },
        cookingTime: { type: Type.STRING }
      }
    },
    lunch: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING },
        description: { type: Type.STRING },
        ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
        steps: { type: Type.ARRAY, items: { type: Type.STRING } },
        difficulty: { type: Type.STRING, enum: ["Easy", "Medium", "Hard"] },
        calories: { type: Type.INTEGER },
        cookingTime: { type: Type.STRING }
      }
    },
    dinner: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING },
        description: { type: Type.STRING },
        ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
        steps: { type: Type.ARRAY, items: { type: Type.STRING } },
        difficulty: { type: Type.STRING, enum: ["Easy", "Medium", "Hard"] },
        calories: { type: Type.INTEGER },
        cookingTime: { type: Type.STRING }
      }
    }
  }
};

export const generateRecipes = async (ingredients: string[]): Promise<Recipe[]> => {
  try {
    const prompt = `다음 재료들을 사용하여 3가지 독특하고 맛있는 레시피를 제안해주세요: ${ingredients.join(", ")}. 
    소금, 기름, 후추, 물과 같은 기본 양념은 있다고 가정하세요. 
    조리법은 상세하고 따라하기 쉽게 설명해주세요. 
    응답은 한국어로 해주세요. 단, 난이도(difficulty)는 'Easy', 'Medium', 'Hard' 중 하나로 선택해주세요.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: recipeSchema,
        temperature: 0.7,
      },
    });

    const data = JSON.parse(response.text || "[]");
    
    // Add IDs locally
    return data.map((r: any) => ({
      ...r,
      id: crypto.randomUUID(),
      imageUrl: undefined // We will fetch this separately
    }));
  } catch (error) {
    console.error("Error generating recipes:", error);
    throw error;
  }
};

export const generateRecipeImage = async (recipeName: string): Promise<string | undefined> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: `A high quality, delicious, appetizing food photography shot of ${recipeName}, bright lighting, professional culinary presentation, 4k resolution.`
          }
        ]
      },
      config: {
        imageConfig: {
          aspectRatio: "4:3"
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return undefined;
  } catch (error) {
    console.error(`Error generating image for ${recipeName}:`, error);
    // Return a placeholder if generation fails to avoid breaking UI
    return `https://picsum.photos/400/300?blur=2`; 
  }
};

export const generateMealPlan = async (ingredients: string[]): Promise<MealPlan> => {
  try {
     const prompt = `이 재료들을 가능한 활용하여 균형 잡힌 하루 식단(아침, 점심, 저녁)을 계획해주세요: ${ingredients.join(", ")}. 
     기본 식료품은 있다고 가정하세요. 각 식사의 전체 레시피 정보를 제공해주세요.
     응답은 한국어로 해주세요. 단, 난이도(difficulty)는 'Easy', 'Medium', 'Hard' 중 하나로 선택해주세요.`;

     const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: mealPlanSchema,
        temperature: 0.7,
      },
    });

    const data = JSON.parse(response.text || "{}");
    
    // Assign IDs
    const processMeal = (meal: any) => meal ? ({ ...meal, id: crypto.randomUUID() }) : null;

    return {
      breakfast: processMeal(data.breakfast),
      lunch: processMeal(data.lunch),
      dinner: processMeal(data.dinner),
    };

  } catch (error) {
    console.error("Error generating meal plan:", error);
    throw error;
  }
};