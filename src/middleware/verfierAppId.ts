
import { Request, Response, NextFunction } from 'express';

export function verifierIdentifiants(req: Request, res: Response, next: NextFunction) {
  const appId = req.headers['quadrivago-app-id'];
  const clientId = req.headers['quadrivago-client-id'];

  if (appId !== process.env.APP_ID || clientId !== process.env.CLIENT_ID) {
    return res.status(401).json({ message: 'Identifiants invalides' });
  }

  next();
}

export function verifierIdentifiantBank(req: Request, res: Response, next: NextFunction) {
  const appIdBank = req.headers['bank-app-id'];
  const clientIdBank = req.headers['bank-client-id'];

  if (appIdBank !== process.env.HOTEL_APP_ID_POUR_BANQUE || clientIdBank !== process.env.HOTEL_CLIENT_ID_POUR_BANQUE) {
    return res.status(401).json({ message: 'Identifiants invalides' });
  }

  next();
}
