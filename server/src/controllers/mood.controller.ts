import { Request, Response } from 'express';
import prisma from '../config/prisma';
import { AuthRequest } from '../middleware/auth';

export const logMood = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        const { score, notes } = req.body;

        if (!userId || score === undefined) {
            return res.status(400).json({ message: 'Score is required' });
        }

        const moodLog = await prisma.moodLog.create({
            data: {
                userId,
                moodScore: Number(score),
                notes
            }
        });

        res.status(201).json(moodLog);
    } catch (error) {
        res.status(500).json({ message: 'Error logging mood' });
    }
};

export const getMoodHistory = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        const logs = await prisma.moodLog.findMany({
            where: { userId: userId as string },
            orderBy: { timestamp: 'desc' },
            take: 30 // Last 30 entries
        });
        res.json(logs);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching mood history' });
    }
};

export const getMoodStats = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;

        // Group by day for the last 7 days? 
        // Prisma groupBy is good but sometimes complex with dates.
        // Let's fetch last 30 days and aggregate in code for simplicity or use raw query.

        const logs = await prisma.moodLog.findMany({
            where: { userId: userId as string },
            orderBy: { timestamp: 'asc' }
        });

        // Basic aggregation: Average score per day
        const dailyMoods: Record<string, { total: number, count: number }> = {};

        logs.forEach((log: any) => {
            const date = new Date(log.timestamp).toLocaleDateString();
            if (!dailyMoods[date]) {
                dailyMoods[date] = { total: 0, count: 0 };
            }

            const entry = dailyMoods[date];
            if (entry) {
                entry.total += log.moodScore;
                entry.count += 1;
            }
        });

        const stats = Object.keys(dailyMoods).map(date => {
            const entry = dailyMoods[date];
            return {
                date,
                averageScore: entry ? entry.total / entry.count : 0
            };
        });

        res.json(stats);

    } catch (error) {
        res.status(500).json({ message: 'Error fetching stats' });
    }
}
