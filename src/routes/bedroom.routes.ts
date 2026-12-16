import { Router } from 'express';
import { BedRoomController } from '../controllers/bedroom.controller';
import { verifierUser } from '../middleware/user';
import { verifierAdmin } from '../middleware/admin';
import { verifierIdentifiants } from '../middleware/verfierAppId';

export function createBedRoomRoutes() {
  const router = Router();
  const controller = new BedRoomController();

  // Users et admins : lecture
  router.get('/bedrooms', controller.getAll);
  router.get('/bedroom/:id', verifierUser, controller.getById);
  router.get('/hotel_infos', verifierIdentifiants,controller.getHotelRooms);

  router.post('/bedroom', verifierAdmin, controller.create);
  router.patch('/bedroom/:id', verifierAdmin, controller.update);
  router.delete('/bedroom/:id', verifierAdmin, controller.delete);
  router.get('/bedrooms/disponibles',verifierUser, controller.getHotelRooms);
  router.get('/bedrooms/libres', verifierUser,controller.getAvailableRooms);
  

  return router;
}