
import { GoogleGenAI, Type } from "@google/genai";
import { SensorData, AIMaintenanceReport } from "../types";

// Always use process.env.API_KEY directly in the initialization to comply with security guidelines.

export const analyzeMaintenance = async (
  deviceName: string,
  sensorData: SensorData[]
): Promise<AIMaintenanceReport> => {
  // Use named parameter and process.env.API_KEY directly.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const latestData = sensorData[sensorData.length - 1];
  const historyString = sensorData.slice(-5).map(d => 
    `Time: ${d.timestamp}, Temp: ${d.temperature}°C, Vib: ${d.vibration}Hz, Pwr: ${d.power}W`
  ).join("\n");

  const prompt = `
    As a Government-grade IoT Diagnostic AI, analyze the following sensor data for ${deviceName}.
    Historical Trends:
    ${historyString}
    
    Current Reading:
    Temp: ${latestData.temperature}°C, Vibration: ${latestData.vibration}Hz, Power: ${latestData.power}W.
    
    Assess the mechanical health and predict maintenance requirements.
  `;

  const response = await ai.models.generateContent({
    // Using gemini-3-pro-preview for advanced reasoning and diagnostic tasks.
    model: "gemini-3-pro-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          riskLevel: { type: Type.STRING, enum: ['Low', 'Medium', 'High', 'Critical'] },
          potentialFailurePoint: { type: Type.STRING },
          recommendedAction: { type: Type.STRING },
          estimatedTimeToFailure: { type: Type.STRING },
          confidenceScore: { type: Type.NUMBER }
        },
        required: ["riskLevel", "potentialFailurePoint", "recommendedAction", "estimatedTimeToFailure", "confidenceScore"]
      }
    }
  });

  // response.text is a getter that returns the extracted string.
  const jsonStr = response.text?.trim() || "{}";
  return JSON.parse(jsonStr);
};
