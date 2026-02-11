import { Router } from 'express';
import { sendMessage, getHistory } from '../controllers/chat.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.post('/message', sendMessage);
router.get('/history', getHistory);

export default router;
