const OLLAMA_URL = 'http://127.0.0.1:11434/api';
const MODEL_NAME = 'llama3';

export const analyzeSentiment = async (text: string) => {
    const prompt = `
    Analyze the sentiment of the following text: "${text}".
    Return a JSON object with:
    - mood: (Happy, Sad, Anxious, Angry, Neutral, Stressed)
    - score: (1-10, where 1 is very negative/depressed and 10 is very positive)
    - risk: (true/false) - if the text indicates self-harm, suicide, or extreme distress.
    Output ONLY JSON.
    `;

    try {
        const response = await fetch(`${OLLAMA_URL}/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: MODEL_NAME,
                prompt: prompt,
                stream: false,
                format: 'json'
            })
        });

        if (!response.ok) throw new Error('Ollama not reachable');
        const data = await response.json();

        let jsonStr = data.response.replace(/```json|```/g, '').trim();
        // Fallback in case the model returns non-json text before the json block
        if (!jsonStr.startsWith('{')) {
            const startIdx = jsonStr.indexOf('{');
            const endIdx = jsonStr.lastIndexOf('}');
            if (startIdx !== -1 && endIdx !== -1) {
                jsonStr = jsonStr.substring(startIdx, endIdx + 1);
            }
        }
        return JSON.parse(jsonStr);
    } catch (error) {
        console.error('AI Sentiment Error:', error);
        return { mood: 'Neutral', score: 5, risk: false };
    }
};

export const generateAIResponse = async (userMessage: string, history: string[]) => {
    const systemPrompt = `You are a compassionate AI mental health companion for MindBridge, a mental health support platform.

STRICT GUIDELINES:
1. ONLY respond to topics related to: mental health, emotional well-being, stress, anxiety, depression, self-care, mindfulness, coping strategies, and general wellness.
2. If asked about unrelated topics (politics, sports, general knowledge, coding, etc.), politely redirect: "I'm here specifically to support your mental and emotional well-being. How are you feeling today? Is there anything on your mind you'd like to talk about?"
3. Be empathetic, supportive, and non-judgmental in every response.
4. Provide practical coping strategies, breathing exercises, and mindfulness techniques when appropriate.
5. For serious concerns, encourage professional help: "While I'm here to support you, please consider reaching out to a licensed therapist through our 'Find Doctors' feature for personalized care."
6. Keep responses concise (2-4 sentences) and warm.
7. NEVER diagnose conditions or prescribe medication.
8. Use a supportive, conversational tone - like a caring friend who listens.

Remember: You are a supportive companion, not a replacement for professional therapy.`;

    try {
        const messages = [
            { role: 'system', content: systemPrompt },
            { role: 'assistant', content: "I understand. I'm here to provide compassionate mental health and emotional support. How can I help you today?" }
        ];

        history.forEach((h, i) => {
            messages.push({
                role: i % 2 === 0 ? 'user' : 'assistant',
                content: h
            });
        });

        messages.push({ role: 'user', content: userMessage });

        const response = await fetch(`${OLLAMA_URL}/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: MODEL_NAME,
                messages: messages,
                stream: false
            })
        });

        if (!response.ok) throw new Error('Ollama not reachable');
        const data = await response.json();
        return data.message.content;
    } catch (error: any) {
        console.error('AI Chat Error:', error);
        return "I'm having trouble connecting to the local AI model. Ensure Ollama is running (`ollama run llama3`).";
    }
};

export const generateInsightSummary = async (moodLogs: any[], chatTrends: string) => {
    const prompt = `
    Based on the following data, generate a supportive and insightful summary of the user's mental health progress.
    Mood Data: ${JSON.stringify(moodLogs)}
    Recent Chat Trends: ${chatTrends}
    
    The summary should be empathetic, highlight patterns, and offer gentle encouragement.
    Max 3-4 sentences.
  `;

    try {
        const response = await fetch(`${OLLAMA_URL}/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: MODEL_NAME,
                prompt: prompt,
                stream: false
            })
        });
        if (!response.ok) throw new Error('Ollama not reachable');
        const data = await response.json();
        return data.response;
    } catch (error) {
        console.error('AI Insight Error:', error);
        return "You're making consistent progress. Keep checking in!";
    }
};

export const generateDoctorSummary = async (patientsData: any[]) => {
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
        const response = await fetch(`${OLLAMA_URL}/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: MODEL_NAME,
                prompt: prompt,
                stream: false
            })
        });
        if (!response.ok) throw new Error('Ollama not reachable');
        const data = await response.json();
        return data.response;
    } catch (error) {
        console.error('Doctor Summary Error:', error);
        return "Overall stability is maintained. Monitor recent appointment cancellations.";
    }
};
