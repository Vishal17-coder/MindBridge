import { Router } from 'express';
import { getSystemStats, getUsers, deleteUser, createDoctor, updateUser } from '../controllers/admin.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.get('/stats', authenticate, authorize(['ADMIN']), getSystemStats);
router.get('/users', authenticate, authorize(['ADMIN']), getUsers);
router.post('/users/doctor', authenticate, authorize(['ADMIN']), createDoctor);
router.put('/users/:id', authenticate, authorize(['ADMIN']), updateUser);
router.delete('/users/:id', authenticate, authorize(['ADMIN']), deleteUser);

export default router;
