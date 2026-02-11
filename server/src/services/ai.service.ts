import { GoogleGenerativeAI } from '@google/generative-ai';

const API_KEY = process.env.GEMINI_API_KEY || '';
const genAI = new GoogleGenerativeAI(API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

export const analyzeSentiment = async (text: string) => {
    if (!API_KEY) return { mood: 'Neutral', score: 5, risk: false };

    const prompt = `
    Analyze the sentiment of the following text: "${text}".
    Return a JSON object with:
    - mood: (Happy, Sad, Anxious, Angry, Neutral, Stressed)
    - score: (1-10, where 1 is very negative/depressed and 10 is very positive)
    - risk: (true/false) - if the text indicates self-harm, suicide, or extreme distress.
    Output ONLY JSON.
  `;

    try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const textResponse = response.text();
        // Simple cleanup to ensure JSON
        const jsonStr = textResponse.replace(/```json|```/g, '').trim();
        return JSON.parse(jsonStr);
    } catch (error) {
        console.error('AI Sentiment Error:', error);
        return { mood: 'Neutral', score: 5, risk: false }; // Fallback
    }
};

export const generateAIResponse = async (userMessage: string, history: string[]) => {
    if (!API_KEY) return "I am an AI assistant (Mock). Please configure GEMINI_API_KEY to get real responses.";

    const chat = model.startChat({
        history: history.map((h, i) => ({
            role: i % 2 === 0 ? 'user' : 'model',
            parts: [{ text: h }],
        })),
    });

    try {
        const result = await chat.sendMessage(userMessage);
        const response = await result.response;
        return response.text();
    } catch (error) {
        console.error('AI Chat Error:', error);
        return "I'm having trouble connecting right now. Please try again later.";
    }
};

export const generateInsightSummary = async (moodLogs: any[], chatTrends: string) => {
    if (!API_KEY) return "AI Insights (Mock): You are showing a steady trend in your well-being.";

    const prompt = `
    Based on the following data, generate a supportive and insightful summary of the user's mental health progress.
    Mood Data: ${JSON.stringify(moodLogs)}
    Recent Chat Trends: ${chatTrends}
    
    The summary should be empathetic, highlight patterns, and offer gentle encouragement.
    Max 3-4 sentences.
  `;

    try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        return response.text();
    } catch (error) {
        console.error('AI Insight Error:', error);
        return "You're making consistent progress. Keep checking in!";
    }
};

export const generateDoctorSummary = async (patientsData: any[]) => {
    if (!API_KEY) return "Clinical Summary (Mock): Your practice shows moderate engagement with a focus on anxiety management.";

    const prompt = `
    Analyze the following patient data for a mental health practitioner.
    Data: ${JSON.stringify(patientsData)}
    
    Return a professional summary of the high-level trends across the practice.
    Highlight:
    - Overall emotional stability of the patient group.
    - Common themes or concerns (e.g., anxiety peaks, sleep issues).
    - Any areas requiring immediate clinical attention.
    Max 5 sentences.
  `;

    try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        return response.text();
    } catch (error) {
        console.error('Doctor Summary Error:', error);
        return "Overall stability is maintained. Monitor recent appointment cancellations.";
    }
};
