
import { GoogleGenAI, Type } from "@google/genai";
import { MenuItem, AISuggestion } from "../types";

export const getMealSuggestion = async (userInput: string, currentMenu: MenuItem[]): Promise<AISuggestion> => {
  // Use process.env.API_KEY directly when initializing GoogleGenAI as per guidelines
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const menuSummary = currentMenu.map(item => 
    `ID: ${item.id}, 名稱: ${item.name}, 描述: ${item.description}, 價格: ${item.price}, 標籤: ${item.tags.join(', ')}`
  ).join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `根據使用者的需求和我們的「縣府點餐系統」菜單，提供一個合適的點餐建議。
    
    現有菜單內容：
    ${menuSummary}
    
    使用者需求：
    "${userInput}"`,
    config: {
      systemInstruction: `你是一個「縣府點餐系統」的專業點餐助理。請根據菜單內容和使用者提供的需求（如口味、預算、心情、天氣等）給出建議。
      請返回 JSON 格式，包含：
      1. recommendation: 簡短的文字推薦（中文）。
      2. suggestedItemIds: 推薦的菜單 ID 列表。
      3. reason: 為什麼推薦這些菜（中文，請以專業且親切的服務態度回答）。`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          recommendation: { type: Type.STRING },
          suggestedItemIds: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING } 
          },
          reason: { type: Type.STRING }
        },
        required: ["recommendation", "suggestedItemIds", "reason"]
      }
    },
  });

  // response.text is a property, not a method.
  return JSON.parse(response.text || '{}');
};
