import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import authRoutes from './routes/auth.routes';
import chatRoutes from './routes/chat.routes';
import doctorRoutes from './routes/doctor.routes';
import crisisRoutes from './routes/crisis.routes';
import moodRoutes from './routes/mood.routes';
import groupRoutes from './routes/group.routes';
import userRoutes from './routes/user.routes';
import adminRoutes from './routes/admin.routes';
import { seedDatabase } from './controllers/seed.controller';
import { errorHandler } from './middleware/error.middleware';
import { setupSwagger } from './config/swagger';

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.use(helmet());
app.use(morgan('dev'));

// Setup Swagger
setupSwagger(app);

app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/crisis', crisisRoutes);
app.use('/api/mood', moodRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.post('/api/seed', seedDatabase);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

// Error handling middleware should be last
app.use(errorHandler);

export default app;
