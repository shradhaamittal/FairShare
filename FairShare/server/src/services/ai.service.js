import { GoogleGenAI } from "@google/genai";

let ai;
if (process.env.GEMINI_API_KEY) {
    ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

const parseExpenseText = async (text) => {
    if (!ai) {
        console.warn("GEMINI_API_KEY is not set. Cannot use AI parsing.");
        return null;
    }

    try {
        const prompt = `
You are an AI assistant that extracts expense details from a user's natural language message.
Extract the following information and return ONLY a valid JSON object. DO NOT include markdown backticks.
- amount: The total amount spent (number).
- description: What the expense was for (string).
- currency: The currency of the expense, default to INR if not specified (string, e.g., "INR", "USD").
- participants: An array of names or phone numbers mentioned in the text (array of strings). Do NOT include the sender ("I" or "me").

Message: "${text}"

Expected JSON Format:
{
    "amount": 2500,
    "description": "dinner",
    "currency": "INR",
    "participants": ["x", "y", "z"]
}
`;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
            }
        });

        const jsonString = response.text;
        return JSON.parse(jsonString);
    } catch (error) {
        console.error("Error parsing expense JSON from AI:", error);
        return null;
    }
};

export { parseExpenseText };
