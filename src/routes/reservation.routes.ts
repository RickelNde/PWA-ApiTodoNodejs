import { Router } from 'express';
import { ReservationController } from '../controllers/reservation.controller';
import { verifierUser } from '../middleware/user';
import { verifierAdmin } from '../middleware/admin';
import { verifierIdentifiantBank, verifierIdentifiants } from '../middleware/verfierAppId';

export function createReservationRoutes() {
  const router = Router();
  const controller = new ReservationController();

  // Users et admins (site de l'hôtel)
  router.get('/reservations', verifierAdmin, controller.getAll);
  router.get('/reservation/:id', verifierUser, controller.getById);
  router.post('/reservation', verifierUser, controller.create);
  router.patch('/reservation/:id', verifierUser, controller.update);
  router.get('/reservations/mes-reservations', verifierUser, controller.getByUserId);
  router.post('/reservation/payer', verifierUser, controller.payer);

  // Callback de la banque pour les clients de l'hôtel
  router.post('/bank/callback', verifierIdentifiantBank, controller.ConfirmationBank);

  // Quarivago : demande de réservation (crée en pending, demande le paiement)
router.post('/reservationByQuarivago', verifierIdentifiants, controller.createReservationByQuarivago);
router.post('/reservations/diviserReservation',verifierIdentifiants,  controller.diviserReservation);

  // Quarivago : retour de la banque (met à jour le statut, prévient Quarivago)
  router.post('/payment/:transactionId', controller.recevoirRetourBanque);

  // Admin seulement
  router.delete('/reservation/:id', verifierAdmin, controller.deleteReservation);

  return router;
}