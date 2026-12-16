import { eq } from 'drizzle-orm';
import { alias } from 'drizzle-orm/mysql-core';
import { bedRooms, bedType, reservation } from '../db/schema';
import { db } from '../db/connection';
import { BedRoom, UpdateBedRoomRequest } from '../types/bedroom';
import type { HotelRoomResponse } from '../types/bedroom';

const bed1 = alias(bedType, 'bed1');
const bed2 = alias(bedType, 'bed2');

export class BedRoomRepository {

  async findAll(): Promise<BedRoom[]> {
    const result = await db.select().from(bedRooms).
    orderBy(bedRooms.bedroomsNumber);
    return result.map(this.mapToBedRoom);
  }

  async findById(id: string): Promise<BedRoom | null> {
    const result = await db.select().from(bedRooms)
    .where(eq(bedRooms.id, id)).limit(1);
    return result.length > 0 ? this.mapToBedRoom(result[0]) : null;
  }

  async create(bedRoom: BedRoom): Promise<BedRoom> {
    await db.insert(bedRooms).values({
      id: bedRoom.id,
      bedroomsNumber: bedRoom.bedroomsNumber,
      roomTypeId: bedRoom.roomTypeId,
      description: bedRoom.description,
      nbMaxClients: bedRoom.nbMaxClients,
      sizeInMeterSquare: String(bedRoom.sizeInMeterSquare),
      nbBeds: bedRoom.nbBeds,
      bed1Id: bedRoom.bed1Id,
      bed2Id: bedRoom.bed2Id,
      price: String(bedRoom.price),
      nomHotel: bedRoom.nomHotel,
      created_At: bedRoom.createdAt,
      updated_At: bedRoom.updatedAt,
    });

    const result = await this.findById(bedRoom.id);
    if (!result) {
      throw new Error('Failed to create bed room');
    }
    return result;
  }

  async update(id: string, data: UpdateBedRoomRequest): Promise<BedRoom | null> {
    await db.update(bedRooms).set({
      bedroomsNumber: data.bedroomsNumber,
    }).where(eq(bedRooms.id, id));

    return this.findById(id);
  }

  async delete(id: string): Promise<void> {
    await db.delete(bedRooms).where(eq(bedRooms.id, id));
  }

async findHotelRooms(debut: Date, fin: Date): Promise<HotelRoomResponse[]> {
  if (isNaN(debut.getTime()) || isNaN(fin.getTime()) || fin <= debut) {
    throw new Error('DATES_INVALIDES');
  }

  const toutesLesChambres = await db
    .select({
      id: bedRooms.id,
      bedroomsNumber: bedRooms.bedroomsNumber,
      sizeInMeterSquare: bedRooms.sizeInMeterSquare,
      price: bedRooms.price,
      bedType1: bed1.description,
      bedType2: bed2.description,
    })
    .from(bedRooms)
    .innerJoin(bed1, eq(bedRooms.bed1Id, bed1.id))
    .leftJoin(bed2, eq(bedRooms.bed2Id, bed2.id));

  const reservations = await db.select().from(reservation);

  const chambresLibres = toutesLesChambres.filter((chambre) => {//j'ai utiliser l'ia ici pour le filtrage ds chambres disponible pour envoyer a quadrivago
    const reservee = reservations.some(
      (r) =>
        r.bedroomId === chambre.id &&
        r.status !== 'failed' &&
        r.beginingAt < fin &&
        r.endAt > debut,
    );
    return !reservee;
  });

  return chambresLibres.map((chambre) => ({
    noChamber: String(chambre.bedroomsNumber),
    size: chambre.sizeInMeterSquare,
    bedType1: chambre.bedType1,
    bedType2: chambre.bedType2 ?? undefined,
    price: +chambre.price * 0.85,
    dateAvailableStart: debut,
    dateAvailableEnd: fin,
  }));
}
async findAvailableRooms(debut: Date, fin: Date) {
  if (isNaN(debut.getTime()) || isNaN(fin.getTime()) || fin <= debut) {
    throw new Error('DATES_INVALIDES');//ici aussi
  }

  const chambres = await db
    .select({
      id: bedRooms.id,
      roomTypeId: bedRooms.roomTypeId,
      description: bedRooms.description,
      bedroomsNumber: bedRooms.bedroomsNumber,
      price: bedRooms.price,
    })
    .from(bedRooms);

  const reservations = await db.select().from(reservation);

  const idsReservees = new Set(
    reservations
      .filter((r) => r.status !== 'failed' && r.beginingAt < fin && r.endAt > debut)
      .map((r) => r.bedroomId),
  );

  return chambres
    .filter((chambre) => !idsReservees.has(chambre.id))
    .map((chambre) => ({
      id: chambre.id,
      roomTypeId: chambre.roomTypeId,
      description: chambre.description,
      bedroomsNumber: chambre.bedroomsNumber,
      price: Number(chambre.price),
    }));
}

  private mapToBedRoom(row: any): BedRoom {
    return {
      id: row.id,
      bedroomsNumber: row.bedroomsNumber,
      roomTypeId: row.roomTypeId,
      description: row.description,
      nbMaxClients: row.nbMaxClients,
      sizeInMeterSquare: Number(row.sizeInMeterSquare),
      nbBeds: row.nbBeds,
      bed1Id: row.bed1Id,
      bed2Id: row.bed2Id ?? null,
      price: Number(row.price),
      nomHotel: row.nomHotel,
      createdAt: row.created_At,
      updatedAt: row.updated_At,
    };
  }
}