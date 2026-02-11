import { Response } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../config/prisma';
import { AuthRequest } from '../middleware/auth';

export const getSystemStats = async (req: AuthRequest, res: Response) => {
    try {
        const [totalUsers, openCrisis, totalInterventions] = await Promise.all([
            prisma.user.count(),
            prisma.crisisReport.count({ where: { status: 'OPEN' } }),
            prisma.intervention.count()
        ]);

        // Mocking some growth trends for visual depth
        res.json({
            stats: {
                totalUsers,
                openCrisis,
                totalInterventions,
                activeSessions: Math.floor(Math.random() * 20) + 5, // Mocked for now
                apiHealth: '99.9%'
            },
            activityLogs: await prisma.intervention.findMany({
                take: 5,
                orderBy: { createdAt: 'desc' },
                include: {
                    admin: { select: { email: true } },
                    report: { select: { description: true } }
                }
            })
        });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching system stats' });
    }
};

export const getUsers = async (req: AuthRequest, res: Response) => {
    try {
        const users = await prisma.user.findMany({
            include: {
                profile: true
            },
            orderBy: { createdAt: 'desc' }
        });
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching users' });
    }
};

export const deleteUser = async (req: AuthRequest, res: Response) => {
    try {
        const id = req.params.id as string;
        await prisma.user.delete({ where: { id } });
        res.json({ message: 'User deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting user' });
    }
};

export const createDoctor = async (req: AuthRequest, res: Response) => {
    try {
        const { email, password, firstName, lastName, specialization } = req.body;

        const hashedPassword = await bcrypt.hash(password, 10);

        const doctor = await prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                role: 'DOCTOR',
                profile: {
                    create: {
                        firstName,
                        lastName,
                        specialization
                    }
                },
                settings: {
                    create: {
                        notificationsEnabled: true,
                        theme: 'light'
                    }
                }
            },
            include: { profile: true }
        });

        res.status(201).json(doctor);
    } catch (error: any) {
        if (error.code === 'P2002') {
            return res.status(400).json({ message: 'Email already exists' });
        }
        res.status(500).json({ message: 'Error creating doctor' });
    }
};

export const updateUser = async (req: AuthRequest, res: Response) => {
    try {
        const id = req.params.id as string;
        const { email, role, firstName, lastName, specialization } = req.body;

        const updatedUser = await prisma.user.update({
            where: { id },
            data: {
                email,
                role,
                profile: {
                    update: {
                        firstName,
                        lastName,
                        specialization
                    }
                }
            },
            include: { profile: true }
        });

        res.json(updatedUser);
    } catch (error) {
        res.status(500).json({ message: 'Error updating user' });
    }
};
