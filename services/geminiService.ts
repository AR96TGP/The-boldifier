import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const makeImageBald = async (base64Data: string, mimeType: string): Promise<string> => {
  try {
    // "nano banana" maps to gemini-2.5-flash-image
    const modelId = 'gemini-2.5-flash-image';
    
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data
            }
          },
          {
            text: `Edit this image. Make the person in the image completely bald. 
            Maintain the original lighting, style, and background. 
            The result should look photorealistic.`
          }
        ]
      }
    });

    // Extract the image from the response
    if (response.candidates && response.candidates[0].content.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return part.inlineData.data;
        }
      }
    }

    throw new Error("No image generated.");

  } catch (error) {
    console.error("Gemini Image Generation Error:", error);
    throw error;
  }
};