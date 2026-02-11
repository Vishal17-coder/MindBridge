import prisma from '../config/prisma';
import { generateAIResponse } from './ai.service'; // Start re-using AI service or separate logic

interface CrisisAnalysisResult {
    riskScore: number; // 0-10
    keywordsFound: string[];
    isCrisis: boolean;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

const CRISIS_KEYWORDS = [
    'kill', 'suicide', 'die', 'hurt myself', 'end it', 'overdose', 'cut myself', 'hanging', 'jump', 'gun'
];

export const analyzeCrisisRisk = async (text: string, userId: string): Promise<CrisisAnalysisResult> => {
    const lowerText = text.toLowerCase();
    const keywordsFound = CRISIS_KEYWORDS.filter(k => lowerText.includes(k));

    // Basic heuristic
    let riskScore = keywordsFound.length * 3;
    if (riskScore > 10) riskScore = 10;

    // Use AI for deeper analysis if available (mocked here or real call)
    // const aiAnalysis = await generateAIResponse(`Analyze risk in this text: "${text}"`, []);

    let severity: CrisisAnalysisResult['severity'] = 'LOW';
    if (riskScore >= 8) severity = 'CRITICAL';
    else if (riskScore >= 5) severity = 'HIGH';
    else if (riskScore >= 3) severity = 'MEDIUM';

    const isCrisis = riskScore >= 5;

    if (isCrisis) {
        // Create Report
        const severityMap = {
            'LOW': 1,
            'MEDIUM': 2,
            'HIGH': 3,
            'CRITICAL': 4
        };
        const severityInt = severityMap[severity] || 1;

        await prisma.crisisReport.create({
            data: {
                userId,
                severity: severityInt,
                actionsTaken: 'Detected and Logged.',
                description: `Keywords: ${keywordsFound.join(', ')}. Text: "${text.substring(0, 100)}..."`
            }
        });
        console.log(`CRISIS DETECTED for user ${userId}. Severity: ${severity}`);
    }

    return { riskScore, keywordsFound, isCrisis, severity };
};

export const createAlert = async (userId: string, severity: string) => {
    // In a real app, send email/SMS/Push Notification to admins/volunteers
    console.log(`[ALERT] High Risk User ${userId} detected! Severity: ${severity}`);
    // Simulate finding active volunteers and notifying them
    const volunteers = await prisma.user.findMany({ where: { role: 'VOLUNTEER' } });
    if (volunteers.length > 0) {
        console.log(`Notifying ${volunteers.length} volunteers...`);
    }
}
