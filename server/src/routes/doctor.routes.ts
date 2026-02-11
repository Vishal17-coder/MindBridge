import { Router } from 'express';
import { getDoctors, getDoctorProfile, createAppointment, getAppointments, updateAppointmentStatus, getPatientMoodHistory, getMyPatients, updateDoctorProfile, addReview, updateAvailability, getPracticeInsights } from '../controllers/doctor.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', getDoctors);
router.get('/:id', getDoctorProfile);

router.use(authenticate);
router.post('/appointments', createAppointment);
router.get('/appointments/my', getAppointments);
router.patch('/appointments/:id/status', updateAppointmentStatus);
router.get('/patients/my', getMyPatients);
router.get('/patients/:id/mood', getPatientMoodHistory);

// Portfolio & Discovery
router.put('/profile', updateDoctorProfile);
router.post('/:doctorId/reviews', addReview);
router.put('/availability', updateAvailability);
router.get('/practice/insights', getPracticeInsights);

export default router;
