import { Request, Response } from 'express';
import prisma from '../config/prisma';
import { generateAIResponse, analyzeSentiment } from '../services/ai.service';
import { analyzeCrisisRisk } from '../services/crisis.service';
import { AuthRequest } from '../middleware/auth';

export const sendMessage = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        const { message } = req.body;

        if (!userId || !message) {
            return res.status(400).json({ message: 'Message is required' });
        }

        // 1. Find or create AI Chat Session for this user
        // We assume every user has one active AI session or we create a new one for today?
        // Let's Find the latest AI session for simplicity
        let session = await prisma.chatSession.findFirst({
            where: {
                type: 'AI',
                participants: {
                    some: { id: userId as string }
                }
            },
            orderBy: { updatedAt: 'desc' }
        });

        if (!session) {
            session = await prisma.chatSession.create({
                data: {
                    type: 'AI',
                    participants: {
                        connect: { id: userId }
                    }
                }
            });
        }

        // 2. Save User Message
        await prisma.message.create({
            data: {
                sessionId: session.id,
                senderId: userId,
                content: message
            }
        });

        // 3. Get History (last 10 messages)
        const historyMessages = await prisma.message.findMany({
            where: { sessionId: session.id },
            orderBy: { createdAt: 'asc' },
            take: 10
        });

        const history = historyMessages.map((msg: { content: string }) => msg.content);

        // 4. Get AI Response
        const aiResponse = await generateAIResponse(message, history);

        // 5. Analyze Sentiment & Crisis Risk
        const sentiment = await analyzeSentiment(message);

        // Crisis Analysis
        const { isCrisis, severity } = await analyzeCrisisRisk(message, userId);

        if (isCrisis) {
            // AI intervention?
            // We could override the AI response or append a helper message.
            // For now, the client handles the "CRISIS ALERT" toast based on `sentiment.risk` or similar.
            // Let's ensure the response includes crisis data.
        }

        // 6. Save AI Message
        // AI needs a user ID? Or we create a system user/bot user?
        // For now, let's assume we have a BOT_ID or we handle senderId carefully.
        // Hack: Use the user's ID but differentiate via content/metadata or use a dedicated "AI_BOT" user.
        // Better: Create a System/Bot User in Seed or check if it exists.
        // For MVP, we'll create a 'System' user if not exists or use a fixed UUID if possible.
        // Let's find a user with role ADMIN or specific email 'ai@mindbridge.com'

        let aiUser = await prisma.user.findUnique({ where: { email: 'ai@mindbridge.com' } });
        if (!aiUser) {
            // Create a dummy AI user if not exists (should be done in seed)
            aiUser = await prisma.user.create({
                data: {
                    email: 'ai@mindbridge.com',
                    password: 'generated_secure_password',
                    role: 'ADMIN',
                    profile: { create: { firstName: 'MindBridge', lastName: 'AI' } }
                }
            });
        }

        const savedAiMsg = await prisma.message.create({
            data: {
                sessionId: session.id,
                senderId: aiUser.id,
                content: aiResponse
            }
        });

        res.json({ response: aiResponse, sentiment: { ...sentiment, risk: isCrisis, severity } });

    } catch (error) {
        console.error('Chat Error:', error);
        res.status(500).json({ message: 'Server error processing chat' });
    }
};

export const getHistory = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;

        const session = await prisma.chatSession.findFirst({
            where: {
                type: 'AI',
                participants: {
                    some: { id: userId as string }
                }
            },
            orderBy: { updatedAt: 'desc' }
        });

        if (!session) return res.json([]);

        const messages = await prisma.message.findMany({
            where: { sessionId: session.id },
            orderBy: { createdAt: 'asc' },
            include: { sender: { select: { id: true, email: true, profile: true } } }
        });

        res.json(messages);
    } catch (error) {
        console.error('History Error:', error);
        res.status(500).json({ message: 'Server error fetching history' });
    }
}
