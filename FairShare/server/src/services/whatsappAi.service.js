import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const parseWhatsAppExpense = async (text) => {
    try {
        const prompt = `
            You are a helpful AI assistant for an expense splitting app called FairShare.
            A user will provide a natural language sentence describing an expense they paid for.
            Your job is to extract:
            1. The item or description of the expense. If you cannot determine an item, use "whatsapp shortcut".
            2. The total amount.
            3. A list of participant names (friends they split it with). Do NOT include the user who is speaking ("I", "Me") in this list.
            4. The name of the person who paid. If the user says "I paid", "I spent", or doesn't mention who paid, leave it completely blank. Provide it only if someone else explicitly paid (e.g. "Rahul paid 500").

            Respond ONLY AND EXACTLY with a valid JSON object matching this schema, no markdown blocks or backticks:
            {
                "item": "string",
                "amount": number,
                "participants": ["string", "string"],
                "payerName": "string" // Leave empty if not explicitly mentioned
            }

            If the text is completely unrelated to expenses, return:
            { "error": "unrelated" }

            User Text: "${text}"
        `;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
        });

        const rawResult = response.text;
        const cleanedJsonStr = rawResult.replace(/```json/gi, '').replace(/```/g, '').trim();
        
        const parsed = JSON.parse(cleanedJsonStr);
        if (parsed.error) throw new Error("Unrelated message");

        return parsed;

    } catch (error) {
        console.error("Gemini Parsing Error:", error);
        throw new Error("Failed to parse expense text.");
    }
};
