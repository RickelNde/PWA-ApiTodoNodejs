import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { verifierAdmin } from '../middleware/admin';

export function createAuthRoutes() {
  const router = Router();
  const controller = new AuthController();

  router.post('/register', controller.register);
  router.post('/login', controller.login);
  router.post('/logout', controller.logout);
  router.get('/users', verifierAdmin, controller.getUsers);
  return router;
}
