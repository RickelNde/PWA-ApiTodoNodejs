import { NextFunction, Request, Response } from 'express';
import { BedRoomService } from '../services/bedroom.service';
import { CreateBedRoomRequest, UpdateBedRoomRequest } from '../types/bedroom';

const bedRoomService = new BedRoomService();

export class BedRoomController {

  getAll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const bedRooms = await bedRoomService.getAllBedRooms();
      res.status(200).json(bedRooms);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request<{ id: string }>, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = req.params.id;
      const bedRoom = await bedRoomService.getBedRoomById(id);
      if (!bedRoom) {
        res.status(404).json({ message: 'Chambre introuvable.' });
        return;
      }
      res.status(200).json(bedRoom);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const data :CreateBedRoomRequest =req.body ;
    if (
      data.bedroomsNumber === undefined || !data.roomTypeId || !data.description ||
      data.nbMaxClients === undefined || data.sizeInMeterSquare === undefined ||
      data.nbBeds === undefined || !data.bed1Id || data.price === undefined || !data.nomHotel
    ) {
      res.status(400).json({ message: 'Champs obligatoires manquants.' });
      return;
    }

    if (data.nbBeds === 1) {
      data.bed2Id = null;
    }
    if (data.nbBeds === 2 && !data.bed2Id) {
      res.status(400).json({ message: 'bed2Id est requis pour 2 lits.' });
      return;
    }

    try {
      const bedRoom = await bedRoomService.createBedRoom(data);
      res.status(201).json(bedRoom);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request<{ id: string }>, res: Response, next: NextFunction): Promise<void> => {
    const data : UpdateBedRoomRequest=req.body ;
  
    try {
      const id = req.params.id;
      const bedRoom = await bedRoomService.updateBedRoom(id, data);
      if (!bedRoom) {
        res.status(404).json({ message: 'Chambre introuvable.' });
        return;
      }
      res.status(200).json(bedRoom);
    } catch (error) {
      next(error);
    }
  };

  delete = async (req: Request<{ id: string }>, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = req.params.id;
      const bedRoom = await bedRoomService.deleteBedRoom(id);
      if (!bedRoom) {
        res.status(404).json({ message: 'Chambre introuvable.' });
        return;
      }
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };

  async getHotelRooms(req: Request, res: Response) {
    try {
      const { debut, fin } = req.query;
      const chambres = await bedRoomService.getHotelRooms(String(debut), String(fin));
      res.status(200).json(chambres);
    } catch (error) {
      res.status(500).json({ message: 'Erreur lors de la récupération des chambres' });
    }
  }

   getAvailableRooms = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { debut, fin } = req.query;
    if (!debut || !fin) {
      res.status(400).json({ message: 'debut et fin sont requis.' });
      return;
    }
    const rooms = await bedRoomService.getAvailableRooms(String(debut), String(fin));
    res.status(200).json(rooms);
  } catch (error) {
    next(error);
  }
};
}
 