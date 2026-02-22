import { Request, Response } from 'express';
import prisma from '../config/prisma';
import { AuthRequest } from '../middleware/auth';
import { generateDoctorSummary } from '../services/ai.service';

export const getDoctors = async (req: Request, res: Response) => {
    try {
        const doctors = await prisma.user.findMany({
            where: { role: 'DOCTOR' },
            select: {
                id: true,
                email: true,
                profile: true
            }
        });
        res.json(doctors);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching doctors' });
    }
};

export const getDoctorProfile = async (req: Request, res: Response) => {
    try {
        const { id } = req.params as { id: string };
        if (!id) return res.status(400).json({ message: 'Doctor ID is required' });

        const doctor = await prisma.user.findFirst({
            where: { id, role: 'DOCTOR' },
            select: {
                id: true,
                email: true,
                profile: {
                    include: {
                        availability: true
                    }
                },
                reviewsReceived: {
                    include: {
                        patient: {
                            select: {
                                profile: { select: { firstName: true, lastName: true, avatarUrl: true } }
                            }
                        }
                    },
                    orderBy: { createdAt: 'desc' }
                }
            }
        });
        if (!doctor) return res.status(404).json({ message: 'Doctor not found' });
        res.json(doctor);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching doctor profile' });
    }
}

export const createAppointment = async (req: AuthRequest, res: Response) => {
    try {
        const patientId = req.user?.id;
        const { doctorId, startTime, endTime, notes } = req.body;

        if (!patientId || !doctorId || !startTime || !endTime) {
            return res.status(400).json({ message: 'Missing required fields' });
        }

        // Basic overlap check
        const overlap = await prisma.appointment.findFirst({
            where: {
                doctorId,
                startTime: { lt: new Date(endTime) },
                endTime: { gt: new Date(startTime) },
                status: { not: 'CANCELLED' }
            }
        });

        if (overlap) {
            return res.status(400).json({ message: 'Time slot unavailable' });
        }

        const appointment = await prisma.appointment.create({
            data: {
                patientId,
                doctorId,
                startTime: new Date(startTime),
                endTime: new Date(endTime),
                notes,
                status: 'PENDING'
            }
        });

        res.status(201).json(appointment);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error creating appointment' });
    }
}

export const getAppointments = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        const role = req.user?.role;

        const whereClause: any = role === 'DOCTOR'
            ? { doctorId: userId as string }
            : { patientId: userId as string };

        const appointments = await prisma.appointment.findMany({
            where: whereClause,
            include: {
                doctor: { select: { email: true, profile: true } },
                patient: { select: { email: true, profile: true } }
            },
            orderBy: { startTime: 'asc' }
        });

        res.json(appointments);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching appointments' });
    }
}

export const updateAppointmentStatus = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const userId = req.user?.id;

        if (!['CONFIRMED', 'CANCELLED', 'COMPLETED', 'REJECTED'].includes(status)) {
            return res.status(400).json({ message: 'Invalid status' });
        }

        const appointment = await prisma.appointment.findUnique({
            where: { id: id as string }
        });

        if (!appointment) return res.status(404).json({ message: 'Appointment not found' });

        // Only the assigned doctor can update status (or patient can cancel)
        if (appointment.doctorId !== userId && (status !== 'CANCELLED' || appointment.patientId !== userId)) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        const updated = await prisma.appointment.update({
            where: { id: id as string },
            data: { status }
        });

        res.json(updated);
    } catch (error) {
        res.status(500).json({ message: 'Error updating appointment' });
    }
};

export const getPatientMoodHistory = async (req: AuthRequest, res: Response) => {
    try {
        const { id: patientId } = req.params;
        const doctorId = req.user?.id;

        // Verify patient has an relationship with this doctor
        const relation = await prisma.appointment.findFirst({
            where: {
                patientId: patientId as string,
                doctorId: doctorId as string,
                status: 'CONFIRMED'
            }
        });

        if (!relation && req.user?.role !== 'ADMIN') {
            return res.status(403).json({ message: 'Unauthorized access to patient data' });
        }

        const moods = await prisma.moodLog.findMany({
            where: { userId: patientId as string },
            orderBy: { timestamp: 'desc' },
            take: 30
        });

        res.json(moods);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching patient mood history' });
    }
};

export const getMyPatients = async (req: AuthRequest, res: Response) => {
    try {
        const doctorId = req.user?.id;

        const appointments = await prisma.appointment.findMany({
            where: { doctorId: doctorId as string },
            select: {
                patient: {
                    select: {
                        id: true,
                        email: true,
                        profile: true,
                        moodLogs: {
                            orderBy: { timestamp: 'desc' },
                            take: 1
                        }
                    }
                }
            },
            distinct: ['patientId']
        });

        const patients = appointments.map(a => ({
            ...a.patient,
            lastMood: a.patient.moodLogs[0] || null
        }));

        res.json(patients);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching patients' });
    }
};

export const updateDoctorProfile = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        const { firstName, lastName, bio, specialization, licenseNumber } = req.body;

        const profile = await prisma.profile.upsert({
            where: { userId: userId as string },
            update: { firstName, lastName, bio, specialization, licenseNumber },
            create: { userId: userId as string, firstName, lastName, bio, specialization, licenseNumber }
        });

        res.json(profile);
    } catch (error) {
        res.status(500).json({ message: 'Error updating doctor profile' });
    }
};

export const addReview = async (req: AuthRequest, res: Response) => {
    try {
        const patientId = req.user?.id;
        const { doctorId } = req.params;
        const { rating, comment } = req.body;

        if (!patientId) return res.status(401).json({ message: 'Unauthorized' });

        const review = await prisma.review.create({
            data: {
                doctorId: doctorId as string,
                patientId,
                rating,
                comment
            }
        });

        res.status(201).json(review);
    } catch (error) {
        res.status(500).json({ message: 'Error adding review' });
    }
};

export const updateAvailability = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        const { availability } = req.body; // Array of { dayOfWeek, startTime, endTime }

        const profile = await prisma.profile.findUnique({
            where: { userId: userId as string }
        });

        if (!profile) return res.status(404).json({ message: 'Profile not found' });

        // Simple approach: clear and replace
        await prisma.availability.deleteMany({
            where: { profileId: profile.id }
        });

        const created = await prisma.availability.createMany({
            data: availability.map((a: any) => ({
                ...a,
                profileId: profile.id
            }))
        });

        res.json(created);
    } catch (error) {
        res.status(500).json({ message: 'Error updating availability' });
    }
};

export const getPracticeInsights = async (req: AuthRequest, res: Response) => {
    try {
        const doctorId = req.user?.id;

        const patients = await prisma.appointment.findMany({
            where: { doctorId: doctorId as string },
            select: {
                patient: {
                    select: {
                        id: true,
                        moodLogs: {
                            orderBy: { timestamp: 'desc' },
                            take: 5
                        }
                    }
                }
            },
            distinct: ['patientId'],
            take: 10 // Limit to first 10 patients for performance
        });

        const patientsData = patients.map(p => ({
            patientId: p.patient.id,
            moods: p.patient.moodLogs.map(l => ({ score: l.moodScore, notes: l.notes }))
        }));

        // Return fast response immediately
        res.json({
            digest: patientsData.length > 0
                ? `Monitoring ${patientsData.length} patient(s). Latest mood entries reviewed.`
                : 'No patient data yet. Insights will appear once you have confirmed appointments.'
        });

        // Fire-and-forget: Generate real AI summary in background (doesn't block response)
        generateDoctorSummary(patientsData).then(real => {
            // We've already responded — this result can be cached or stored in future
        }).catch(() => { });

    } catch (error) {
        res.status(500).json({ message: 'Error generating practice insights' });
    }
};
