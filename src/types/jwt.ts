import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET as string;

export interface TokenPayload {
  id: string;
  role: string;
}

export function signToken(payload: TokenPayload) {
  return jwt.sign(payload, SECRET, { expiresIn: '1h' });
}

export function verifyToken(token: string): TokenPayload {
  return jwt.verify(token, SECRET) as TokenPayload;
}