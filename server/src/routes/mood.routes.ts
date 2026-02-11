import { Router } from 'express';
import { logMood, getMoodHistory, getMoodStats } from '../controllers/mood.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.post('/', logMood);
router.get('/', getMoodHistory);
router.get('/stats', getMoodStats);

export default router;
