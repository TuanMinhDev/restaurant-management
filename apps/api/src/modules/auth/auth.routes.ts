import { Router } from 'express';
import { requireAuth } from '../../middlewares/authenticate';
import { authRateLimit } from '../../middlewares/rate-limit';
import * as controller from './auth.controller';

export const authRouter = Router();

authRouter.post('/login', ...authRateLimit, controller.login);
authRouter.post('/register', ...authRateLimit, controller.register);
authRouter.post('/refresh', controller.refresh);
authRouter.post('/logout', controller.logout);
authRouter.get('/me', controller.getMe);
authRouter.put('/me', requireAuth, controller.updateProfile);
authRouter.put('/me/password', requireAuth, controller.changePassword);
