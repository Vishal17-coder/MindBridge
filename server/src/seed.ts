import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    const password = await bcrypt.hash('password123', 10);

    // Create Admin
    const admin = await prisma.user.upsert({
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
    const doctor = await prisma.user.upsert({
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

    console.log({ admin, doctor });
}

main()
    .then(async () => {
        await prisma.$disconnect();
    })
    .catch(async (e) => {
        console.error(e);
        await prisma.$disconnect();
        process.exit(1);
    });
