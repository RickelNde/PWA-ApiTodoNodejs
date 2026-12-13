import { NextFunction, Request, Response } from 'express';
import { ReservationService } from '../services/reservation.service';
import { CreateReservationRequest, UpdateReservationRequest } from '../types/reservation';
import { verifyToken } from '../types/jwt';
import { BankService } from '../services/bank.service';

const bankService = new BankService();
const reservationService = new ReservationService();

export class ReservationController {

  getAll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const reservations = await reservationService.getAllReservations();
      res.status(200).json(reservations);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request<{ id: string }>, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = req.params.id;
      const reservation = await reservationService.getReservationById(id);
      if (!reservation) {
        res.status(404).json({ message: 'Réservation introuvable.' });
        return;
      }
      res.status(200).json(reservation);
    } catch (error) {
      next(error);
    }
  };

   getByUserId = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = verifyToken(req.cookies.token);
      const reservation = await reservationService.getReservationByUserId(id);
      if (!reservation) {
        res.status(404).json({ message: 'Réservation introuvable.' });
        return;
      }
      res.status(200).json(reservation);
    } catch (error) {
      next(error);
    }
  };


  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const data: CreateReservationRequest = req.body;

  if (!data.userId || !data.bedroomId || !data.nbPersonnes || !data.beginingAt || !data.endAt) {
    res.status(400).json({ message: 'Champs obligatoires manquants.' });
    return;
  }

  try {
    const reservation = await reservationService.createReservation(data);
    res.status(201).json(reservation);
  } catch (error: any) {
    if (error.message === 'DATES_INVALIDES') {
      res.status(400).json({ message: 'Dates invalides : la fin doit être après le début.' });
      return;
    }
    if (error.message === 'TROP_DE_PERSONNES') {
      res.status(400).json({ message: 'Trop de personnes pour cette chambre.' });
      return;
    }
    if (error.message === 'CHAMBRE_INTROUVABLE') {
      res.status(404).json({ message: 'Chambre introuvable.' });
      return;
    }
    next(error);
  }
};
payer = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    console.log("Allo")
    const { id: userId } = verifyToken(req.cookies.token);
    const { id, senderEmail, senderPassword } = req.body;

    const reservation = await reservationService.payerReservation(id, userId, senderEmail, senderPassword);
    console.log("Allo")
    res.status(200).json(reservation);
  } catch (error) {
    next(error);
  }
};

  update = async (req: Request<{ id: string }>, res: Response, next: NextFunction): Promise<void> => {
    const data: UpdateReservationRequest = req.body;
    try {
      const id = req.params.id;
      const reservation = await reservationService.updateReservation(id, data);
      if (!reservation) {
        res.status(404).json({ message: 'Réservation introuvable.' });
        return;
      }
      res.status(200).json(reservation);
    } catch (error: any) {
      if (error.message === 'DATES_INVALIDES') {
        res.status(400).json({ message: 'Dates invalides : la fin doit être après le début.' });
        return;
      }
      if (error.message === 'TROP_DE_PERSONNES') {
        res.status(400).json({ message: 'Trop de personnes pour cette chambre.' });
        return;
      }
      if (error.message === 'CHAMBRE_INTROUVABLE') {
        res.status(404).json({ message: 'Chambre introuvable.' });
        return;
      }
      next(error);
    }
  };

  deleteReservation = async (req: Request<{ id: string }>, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = req.params.id;
      const deleted = await reservationService.deleteReservation(id);

      if (!deleted) {
        res.status(404).json({ message: 'Réservation introuvable.' });
        return;
      }
      res.status(204).send();
    } catch (error: any) {
      if (error.message === 'RESERVATION_DEJA_PAYEE') {
        res.status(409).json({ message: 'Cette réservation est déjà payée.' });
        return;
      }
      next(error);
    }
  };
createReservationByQuarivago = async (req: Request, res: Response): Promise<void> => {
  const { noChamber, nbPersonnes, beginingAt, endAt, senderEmail, senderPassword } = req.body;

  const bedroomId = await reservationService.getBedroomIdByNumero(noChamber);
  if (!bedroomId) {
    res.status(404).json({ message: 'Chambre introuvable.' });
    return;
  }

  try {
    const reservation = await reservationService.createReservation({
      userId: process.env.QUARIVAGO_USER_ID!,
      bedroomId,
      nbPersonnes,
      beginingAt,
      endAt,
    });
    const transactionId = await bankService.demanderPaiement(
      senderEmail,
      senderPassword,
      process.env.HOTEL_EMAIL!,
      reservation.totalPrice,
    );
    await reservationService.enregistrerTransaction(reservation.id, transactionId);
    res.status(200).json({ transactionId });
  }catch (error) {
  console.error('Erreur reservationByQuarivago :', error);
  res.status(502).json({ message: 'Réservation ou paiement impossible.' });
}
};


ConfirmationBank = async (req: Request, res: Response): Promise<void> => {
  const { transactionId } = req.body;

  const statut = await bankService.StatutTransaction(transactionId);
  await reservationService.confirmerTransaction(transactionId, statut === 'completed');
  res.status(200).json({ message: 'OK' });
};

diviserReservation = async (req: Request, res: Response): Promise<void> => {
  const { noChamber, nbPersonnes, begginingAt, endAt, email } = req.body;

  const debut = new Date(begginingAt);
  const fin = new Date(endAt);

  const bedroomId = await reservationService.getBedroomIdByNumero(String(noChamber));
  if (!bedroomId) {
    res.status(404).json({ message: 'Chambre introuvable.' });
    return;
  }

  const reservationAdmin = await reservationService.trouverReservationAdmin(bedroomId, debut, fin);
  if (!reservationAdmin) {
    res.status(409).json({ message: 'Aucune réservation ne couvre cette période.' });
    return;
  }

  const userIdClient = await reservationService.creerOuTrouverUser(email, '', '');

  const reservation = await reservationService.diviserReservation(
    reservationAdmin,
    debut,
    fin,
    userIdClient,
    Number(nbPersonnes),
  );

  res.status(201).json(reservation);
};
recevoirRetourBanque = async (req: Request<{ transactionId: string }>, res: Response): Promise<void> => {
  const { transactionId } = req.params;

  const statut = await bankService.StatutTransaction(transactionId);
  await reservationService.confirmerTransaction(transactionId, statut === 'completed');

  await fetch(`${process.env.QUARIVAGO_CALLBACK_URL}/payment/${transactionId}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-app-id': process.env.QUARIVAGO_APP_ID!,
      'x-client-id': process.env.QUARIVAGO_CLIENT_ID!,
    },
    body: JSON.stringify({ status: statut }),
  });

  res.status(200).send('OK');
};
}