import { Request, Response } from 'express';
import prisma from '../config/prisma';
import { AuthRequest } from '../middleware/auth';

export const getCrisisReports = async (req: AuthRequest, res: Response) => {
    try {
        const { role } = req.user!;
        if (role !== 'ADMIN' && role !== 'VOLUNTEER') {
            return res.status(403).json({ message: 'Access denied' });
        }

        const reports = await prisma.crisisReport.findMany({
            include: {
                user: { select: { email: true, profile: true } },
                interventions: {
                    include: {
                        admin: { select: { email: true, profile: true } }
                    },
                    orderBy: { createdAt: 'desc' }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        res.json(reports);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching crisis reports' });
    }
};

export const updateReportStatus = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        if (!id) return res.status(400).json({ message: 'Report ID is required' });

        const { actionsTaken, status } = req.body;
        const { role } = req.user!;

        if (role !== 'ADMIN' && role !== 'VOLUNTEER') {
            return res.status(403).json({ message: 'Access denied' });
        }

        const report = await prisma.crisisReport.update({
            where: { id: id as string },
            data: {
                actionsTaken: actionsTaken as string,
                status: status as any
            }
        });

        res.json(report);
    } catch (error) {
        res.status(500).json({ message: 'Error updating report' });
    }
}

export const addIntervention = async (req: AuthRequest, res: Response) => {
    try {
        const adminId = req.user?.id;
        const { id: crisisReportId } = req.params;
        const { description } = req.body;

        if (!adminId) return res.status(401).json({ message: 'Unauthorized' });

        const intervention = await prisma.intervention.create({
            data: {
                crisisReportId: crisisReportId as string,
                adminId,
                description
            }
        });

        res.status(201).json(intervention);
    } catch (error) {
        res.status(500).json({ message: 'Error adding intervention' });
    }
};

export const triggerSOS = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        const { description } = req.body;

        if (!userId) return res.status(401).json({ message: 'Unauthorized' });

        const report = await prisma.crisisReport.create({
            data: {
                userId,
                severity: 5, // Manual SOS is always critical
                description: description || 'Manual SOS Triggered',
                status: 'OPEN'
            }
        });

        // In production, this would trigger SMS/Email/Push alerts
        res.status(201).json({
            message: 'SOS received. Help is on the way.',
            report
        });
    } catch (error) {
        res.status(500).json({ message: 'Error triggering SOS' });
    }
};
