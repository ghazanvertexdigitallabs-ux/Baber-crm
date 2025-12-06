import { GoogleGenAI } from "@google/genai";
import { Staff, InventoryItem, Appointment } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const TEXT_MODEL = 'gemini-2.5-flash';
const IMAGE_MODEL = 'gemini-2.5-flash-image';

export const getBusinessInsights = async (
  appointments: Appointment[], 
  inventory: InventoryItem[],
  staff: Staff[]
): Promise<string> => {
  try {
    const dataSummary = JSON.stringify({
      totalAppointments: appointments.length,
      lowStockItems: inventory.filter(i => i.stock < i.threshold).map(i => i.name),
      topStaff: staff.sort((a, b) => b.totalEarnings - a.totalEarnings)[0]?.name,
      revenue: staff.reduce((acc, s) => acc + s.totalEarnings, 0)
    });

    const prompt = `
      Act as a senior business consultant for a high-end barbershop.
      Analyze the following data JSON: ${dataSummary}.
      Provide 3 concise, actionable bullet points to improve business, increase revenue, or manage stock better.
      Keep it professional and motivating.
    `;

    const response = await ai.models.generateContent({
      model: TEXT_MODEL,
      contents: prompt,
    });

    return response.text || "No insights available at the moment.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "AI Insight currently unavailable.";
  }
};

export const getStyleConsultation = async (userDescription: string): Promise<string> => {
  try {
    const prompt = `
      You are an expert barber stylist. A customer describes themselves as: "${userDescription}".
      Suggest 2 best haircut styles and 1 beard style (if applicable) that suits their features.
      Explain why briefly. Format as a clean list.
    `;

    const response = await ai.models.generateContent({
      model: TEXT_MODEL,
      contents: prompt,
    });

    return response.text || "Could not generate style advice.";
  } catch (error) {
    console.error("Gemini Style Error:", error);
    return "Style consultation unavailable.";
  }
};

export const generateVirtualHairstyle = async (base64Image: string, stylePrompt: string): Promise<string | null> => {
  try {
    // Remove header if present (e.g., "data:image/jpeg;base64,")
    const base64Data = base64Image.split(',')[1] || base64Image;

    const prompt = `
      Generate a photorealistic image of the person provided in the input image. 
      CRITICAL INSTRUCTION: Change their hairstyle to "${stylePrompt}". 
      Maintain their original facial features, skin tone, and lighting as closely as possible. 
      This is a virtual hair try-on simulation.
    `;

    const response = await ai.models.generateContent({
      model: IMAGE_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Data
            }
          },
          { text: prompt }
        ]
      }
    });

    // Extract image from response
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;

  } catch (error) {
    console.error("Gemini Image Error:", error);
    return null;
  }
};