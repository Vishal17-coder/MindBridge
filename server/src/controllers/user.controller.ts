import { Request, Response } from 'express';
import prisma from '../config/prisma';
import { AuthRequest } from '../middleware/auth';
import { generateInsightSummary } from '../services/ai.service';

export const getMe = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        const user = await prisma.user.findUnique({
            where: { id: userId as string },
            select: {
                id: true,
                email: true,
                role: true,
                profile: true,
                settings: true
            }
        });
        res.json(user);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching user data' });
    }
};

export const updateProfile = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        const { firstName, lastName, bio, avatarUrl } = req.body;

        const profile = await prisma.profile.upsert({
            where: { userId: userId as string },
            update: { firstName, lastName, bio, avatarUrl },
            create: { userId: userId as string, firstName, lastName, bio, avatarUrl }
        });

        res.json(profile);
    } catch (error) {
        res.status(500).json({ message: 'Error updating profile' });
    }
};

export const updateSettings = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        const { notificationsEnabled, emailUpdates, privateProfile, theme } = req.body;

        const settings = await prisma.userSettings.upsert({
            where: { userId: userId as string },
            update: { notificationsEnabled, emailUpdates, privateProfile, theme },
            create: { userId: userId as string, notificationsEnabled, emailUpdates, privateProfile, theme }
        });

        res.json(settings);
    } catch (error) {
        res.status(500).json({ message: 'Error updating settings' });
    }
};

export const getUserInsights = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;

        const moodLogs = await prisma.moodLog.findMany({
            where: { userId: userId as string },
            orderBy: { timestamp: 'desc' },
            take: 10
        });

        // Simple aggregation for trends
        const trends = moodLogs.map((l: any) => l.notes).filter(Boolean).join(' | ');
        const insight = await generateInsightSummary(moodLogs, trends);

        res.json({ insight });
    } catch (error) {
        res.status(500).json({ message: 'Error generating insights' });
    }
};
