import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export const seedDatabase = async (req: Request, res: Response) => {
    try {
        const password = await bcrypt.hash('password123', 10);

        // Create Admin
        await prisma.user.upsert({
            where: { email: 'admin@mindbridge.com' },
            update: {},
            create: {
                email: 'admin@mindbridge.com',
                password,
                role: 'ADMIN',
                profile: {
                    create: {
                        firstName: 'Admin',
                        lastName: 'User',
                        bio: 'System Administrator'
                    }
                }
            },
        });

        // Create Doctor
        await prisma.user.upsert({
            where: { email: 'dr.smith@mindbridge.com' },
            update: {},
            create: {
                email: 'dr.smith@mindbridge.com',
                password,
                role: 'DOCTOR',
                profile: {
                    create: {
                        firstName: 'John',
                        lastName: 'Smith',
                        specialization: 'Clinical Psychologist',
                        bio: 'Expert in CBT and anxiety disorders.',
                        avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=John'
                    }
                }
            },
        });

        // Create AI Bot User
        await prisma.user.upsert({
            where: { email: 'ai@mindbridge.com' },
            update: {},
            create: {
                email: 'ai@mindbridge.com',
                password,
                role: 'ADMIN',
                profile: {
                    create: {
                        firstName: 'MindBridge',
                        lastName: 'AI',
                        avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=MindBridge'
                    }
                }
            }
        });

        // Create Standard User
        await prisma.user.upsert({
            where: { email: 'user1@mindbridge.com' },
            update: {},
            create: {
                email: 'user1@mindbridge.com',
                password,
                role: 'USER',
                profile: {
                    create: {
                        firstName: 'John',
                        lastName: 'Doe',
                    }
                }
            }
        });

        // Create Groups
        await prisma.supportGroup.createMany({
            data: [
                { name: 'Anxiety Support', description: 'A safe space to share feelings of anxiety.', category: 'Anxiety' },
                { name: 'Depression Talk', description: 'Support for those dealing with depression.', category: 'Depression' },
                { name: 'Stress Relief', description: 'Tips and venting about daily stress.', category: 'Stress' },
                { name: 'Mindfulness', description: 'Discussing meditation and mindfulness practices.', category: 'Wellness' }
            ],
            skipDuplicates: true
        });

        res.json({ message: 'Database seeded successfully (Users + Groups)' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Seeding failed', error });
    }
};
