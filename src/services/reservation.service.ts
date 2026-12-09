import { v4 as uuidv4 } from 'uuid';
import { ReservationRepository } from '../repositories/reservation.repository';
import { BedRoomService } from './bedroom.service';
import { CreateReservationRequest, Reservation, UpdateReservationRequest } from '../types/reservation';
import { BankService } from './bank.service';
import { UserRepository } from '../repositories/user.repository';


const reservationRepository = new ReservationRepository();
const userRepository = new UserRepository();
const bedRoomService = new BedRoomService();
const bankService = new BankService();


export class ReservationService {

  async getAllReservations() {
    return reservationRepository.findAll();
  }

  async getReservationById(id: string) {
    return reservationRepository.findById(id);
  }

  async getBedroomIdByNumero(numero: string) {
  return reservationRepository.findBedroomIdByNumber(numero);
}

async payerReservation(id: string, userId: string, senderEmail: string, senderPassword: string) {
    console.log("Allo")
  const reservation = await reservationRepository.findById(id);
  if (!reservation) {
    throw new Error('RESERVATION_INTROUVABLE');
  }
  if (reservation.userId !== userId) {
    throw new Error('NON_AUTORISE');
  }

  const transactionId = await bankService.demanderPaiement(
    senderEmail,
    senderPassword,
    process.env.HOTEL_EMAIL!,
    reservation.totalPrice,
  );
  console.log(transactionId)
  return reservationRepository.updateTransaction(id, transactionId, 'pending');
}
async confirmerTransaction(transactionId: string, reussi: boolean) {
  const reservation = await reservationRepository.findByTransactionId(transactionId);
  if (!reservation) {
    throw new Error('TRANSACTION_INTROUVABLE');
  }

  const status = reussi ? 'completed' : 'failed';
  return reservationRepository.updateTransaction(reservation.id, transactionId, status);
}

  async createReservation(data: CreateReservationRequest) {
    const debut = new Date(data.beginingAt);
    const fin = new Date(data.endAt);

    if (fin <= debut) {
      throw new Error('DATES_INVALIDES');
    }

    const chambre = await bedRoomService.getBedRoomById(data.bedroomId);
    if (!chambre) {
      throw new Error('CHAMBRE_INTROUVABLE');
    }


    if (data.nbPersonnes > chambre.nbMaxClients) {
      throw new Error('TROP_DE_PERSONNES');
    }
    const reservations = await reservationRepository.findAll();

   for (const r of reservations) {
  if (r.bedroomId === data.bedroomId && r.beginingAt < fin && r.endAt > debut) {
    throw new Error('CHAMBRE_INDISPONIBLE');
  }
}
const jours = (fin.getTime() - debut.getTime()) / (1000 * 60 * 60 * 24);
const estQuarivago = data.userId === process.env.QUARIVAGO_USER_ID;
const prix = Number(chambre.price) * jours * (estQuarivago ? 0.85 : 1);
    return reservationRepository.create({
      id: uuidv4(),
      userId: data.userId,
      bedroomId: data.bedroomId,
      nbPersonnes: data.nbPersonnes,
      totalPrice:prix,
      beginingAt: debut,
      endAt: fin,
    });
  }
 async enregistrerTransaction(id: string, transactionId: string) {
  return reservationRepository.updateTransaction(id, transactionId, 'pending');
}
  async updateReservation(id: string, data: UpdateReservationRequest) {
    const existante = await reservationRepository.findById(id);
    if (!existante) {
      throw new Error('RESERVATION_INTROUVABLE');
    }

    if (existante.status === 'approved') {
      throw new Error('RESERVATION_DEJA_PAYEE');
    }

let bedroomId = existante.bedroomId;
if (data.bedroomId) {
  bedroomId = data.bedroomId;
}

let nbPersonnes = existante.nbPersonnes;
if (data.nbPersonnes) {
  nbPersonnes = data.nbPersonnes;
}

let debut = existante.beginingAt;
if (data.beginingAt) {
  debut = new Date(data.beginingAt);
}

let fin = existante.endAt;
if (data.endAt) {
  fin = new Date(data.endAt);
}

    if (fin <= debut) {
      throw new Error('DATES_INVALIDES');
    }

    const chambre = await bedRoomService.getBedRoomById(bedroomId);
    if (!chambre) {
      throw new Error('CHAMBRE_INTROUVABLE');
    }

    if (nbPersonnes > chambre.nbMaxClients) {
      throw new Error('TROP_DE_PERSONNES');
    }
 
    return reservationRepository.update(id, {
      bedroomId,
      nbPersonnes,
      beginingAt: debut,
      endAt: fin,
    });
  }

 async deleteReservation(id: string): Promise<Reservation | null> {
  const existant = await this.getReservationById(id);
  if (!existant) {
    return null;
  }

  if (existant.status === 'approved') {
    throw new Error('RESERVATION_DEJA_PAYEE');
  }

  await reservationRepository.delete(id);
  return existant;
}
 async getReservationByUserId(id: string) {
    return reservationRepository.findByUserId(id);
  }

  async creerOuTrouverUser(email: string, firstName: string, lastName: string): Promise<string> {
  const existant = await userRepository.findByEmail(email);
  if (existant) {
    return existant.id;
  }

  const nouveau = await userRepository.create({
    id: uuidv4(),
    email,
    firstName,
    lastName,
    passWord: '',
    roleId: 'user',
    created_At: new Date(),
    updated_At: new Date(),
  });
  return nouveau.id;
}
async diviserReservation(
  idBlocage: string,
  debutClient: Date,
  finClient: Date,
  userIdClient: string,
  bedroomId: string,
  nbPersonnes: number,
) {
  if (finClient <= debutClient) {
    throw new Error('DATES_INVALIDES');
  }

  const blocage = await reservationRepository.findById(idBlocage);
  if (!blocage) {
    throw new Error('RESERVATION_INTROUVABLE');
  }

  if (debutClient < blocage.beginingAt || finClient > blocage.endAt) {
    throw new Error('CLIENT_HORS_BLOCAGE');
  }

  await reservationRepository.delete(idBlocage);
  

  if (blocage.beginingAt < debutClient) {
    await reservationRepository.create({
      id: uuidv4(),
      userId: blocage.userId,
      bedroomId: blocage.bedroomId,
      nbPersonnes: blocage.nbPersonnes,
      totalPrice: 0,
      beginingAt: blocage.beginingAt,
      endAt: debutClient,
    });
  }

  if (finClient < blocage.endAt) {
    await reservationRepository.create({
      id: uuidv4(),
      userId: blocage.userId,
      bedroomId: blocage.bedroomId,
      nbPersonnes: blocage.nbPersonnes,
      totalPrice: 0,
      beginingAt: finClient,
      endAt: blocage.endAt,
    });
  }

  return reservationRepository.create({
    id: uuidv4(),
    userId: userIdClient,
    bedroomId,
    nbPersonnes,
    totalPrice: 0,
    beginingAt: debutClient,
    endAt: finClient,
  });
}
}