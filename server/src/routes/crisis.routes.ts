import { Router } from 'express';
import { getCrisisReports, updateReportStatus, addIntervention, triggerSOS } from '../controllers/crisis.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', getCrisisReports);
router.patch('/:id', updateReportStatus);
router.post('/:id/interventions', addIntervention);
router.post('/sos', triggerSOS);

export default router;
