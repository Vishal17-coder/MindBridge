"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
async function main() {
    const password = await bcryptjs_1.default.hash('password123', 10);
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
