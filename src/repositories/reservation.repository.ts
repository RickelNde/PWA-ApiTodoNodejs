import { eq } from 'drizzle-orm';
import { bedRooms, reservation } from '../db/schema';
import { db } from '../db/connection';
import { Reservation, UpdateReservationRequest } from '../types/reservation';

export class ReservationRepository {

  async findAll(): Promise<Reservation[]> {
    const result = await db.select().from(reservation);
    return result.map(this.mapToReservation);
  }

  async findById(id: string): Promise<Reservation | null> {
    const result = await db.select().from(reservation).where(eq(reservation.id, id)).limit(1);
    return result.length > 0 ? this.mapToReservation(result[0]) : null;
  }
  async findByTransactionId(transactionId: string) {
  const result = await db
    .select()
    .from(reservation)
    .where(eq(reservation.transactionId, transactionId))
    .limit(1);
  return result.length > 0 ? this.mapToReservation(result[0]) : null;
}
async trouverReservationAdmin(bedroomId: string, debut: Date, fin: Date) {
  const deLaChambre = await db
    .select()
    .from(reservation)
    .where(eq(reservation.bedroomId, bedroomId));

  const reservationAdmin = deLaChambre.map(this.mapToReservation).find(
    (r) => r.beginingAt <= debut && r.endAt >= fin,//j'ai utiliser l'ia pour filter cette requete ici
  );
  return reservationAdmin ?? null;
}

  async create(data: {
    id: string;
    userId: string;
    bedroomId: string;
    nbPersonnes: number;
    beginingAt: Date;
    endAt: Date;
    totalPrice:number;
  }): Promise<Reservation> {
    await db.insert(reservation).values({ ...data, totalPrice: data.totalPrice.toFixed(2),status: 'pending' });

    const result = await this.findById(data.id);
    if (!result) {
      throw new Error('Erreur de creation');
    }
    return result;
  }

  async update(id: string, data: UpdateReservationRequest & {
    beginingAt?: Date;
    endAt?: Date;
  }): Promise<Reservation | null> {
    await db.update(reservation).set(data).where(eq(reservation.id, id));
    return this.findById(id);
  }

  async delete(id: string): Promise<void> {
    await db.delete(reservation).where(eq(reservation.id, id));
  }

  async updateTransaction(id: string, transactionId: string, status: string): Promise<Reservation | null> {
    await db.update(reservation).set({ transactionId, status }).where(eq(reservation.id, id));
    return this.findById(id);
  }
 async findByUserId(userId: string) {
  return await db
    .select({
      id: reservation.id,
      beginingAt: reservation.beginingAt,
      endAt: reservation.endAt,
      nbPersonnes: reservation.nbPersonnes,
      status: reservation.status,
      noChambre: bedRooms.bedroomsNumber,
      price: bedRooms.price,
      totalPrice: reservation.totalPrice,
      transactionId: reservation.transactionId,
    })
    .from(reservation)
    .innerJoin(bedRooms, eq(reservation.bedroomId, bedRooms.id))
    .where(eq(reservation.userId, userId));
}
  async findBedroomIdByNumber(numero: string) {
  const result = await db.select().from(bedRooms);
  const chambre = result.find((c) => c.bedroomsNumber === Number(numero));//find parcourt la liste et renvoie le premier élément qui respecte la condition

  return chambre?.id;
  }

  async updateStatus(id: string, status: string): Promise<Reservation | null> {
  await db.update(reservation).set({ status }).where(eq(reservation.id, id));
  return this.findById(id);
}

  
  private mapToReservation(row: typeof reservation.$inferSelect): Reservation {
    return {
      id: row.id,
      beginingAt: row.beginingAt,
      endAt: row.endAt,
      userId: row.userId,
      bedroomId: row.bedroomId,
      nbPersonnes: row.nbPersonnes,
      transactionId: row.transactionId,
      status: row.status,
      totalPrice: Number(row.totalPrice),
      createdAt: row.created_At,
      updatedAt: row.updated_At,
    };
  }
}