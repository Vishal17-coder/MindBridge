import { Router } from 'express';
import { getMe, updateProfile, updateSettings, getUserInsights } from '../controllers/user.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/me', getMe);
router.put('/profile', updateProfile);
router.put('/settings', updateSettings);
router.get('/insights', getUserInsights);

export default router;
