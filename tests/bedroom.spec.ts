import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../src/server';

const idInconnu = '00000000-0000-4000-8000-000000000000';

const maxim = request.agent(app);//user
const mathis = request.agent(app);//admin

before(async () => {
  await maxim
    .post('/api/auth/login')
    .send({ email: 'maxim@gmail.com', passeWord: 'Patate123456!' })
    .expect(200);

  await mathis
    .post('/api/auth/login')
    .send({ email: 'mathis@gmail.com', passeWord: 'CestPourMathis' })
    .expect(200);
});


describe('GET /api/bedrooms', () => {
  it('retourne 200 et une liste sans connexion', async () => {
    const response = await request(app).get('/api/bedrooms').expect(200);
    assert.ok(Array.isArray(response.body));
  });
});

describe('GET /api/bedroom/:id', () => {
  it('retourne 404 si la chambre est introuvable', async () => {
    await maxim.get(`/api/bedroom/${idInconnu}`)
    .expect(404);
  });
});

describe('POST /api/bedroom', () => {
  it('retourne 403 pour un user (réservé aux admins)', async () => {
    await maxim.post('/api/bedroom')
    .send({ bedroomsNumber: 101 }).expect(403);
  });

  it('retourne 400 si des champs obligatoires manquent (admin)', async () => {
    await mathis.post('/api/bedroom')
    .send({ bedroomsNumber: 101 }).expect(400);
  });
});

describe('PATCH /api/bedroom/:id', () => {
  it('retourne 403 pour un user (réservé aux admins)', async () => {
    await maxim.patch(`/api/bedroom/${idInconnu}`).
    send({ bedroomsNumber: 150 }).expect(403);
  });

  it('retourne 404 si la chambre est introuvable (admin)', async () => {
    await mathis.patch(`/api/bedroom/${idInconnu}`)
    .send({ bedroomsNumber: 150 }).expect(404);
  });
});
describe('GET /api/hotel_infos', () => {
  const APP_ID = process.env.APP_ID;
  const CLIENT_ID = process.env.CLIENT_ID;

  if (!APP_ID || !CLIENT_ID) {
  throw new Error('APP_ID ou CLIENT_ID sont absents');
}

  it('retourne 200 et une liste avec les bons identifiants', async () => {
    const response = await request(app)
      .get('/api/hotel_infos')
      .set('Trivago-App-Id', APP_ID)
      .set('Trivago-Client-Id', CLIENT_ID)
      .expect(200);

    assert.ok(Array.isArray(response.body));
  });
  it('retourne 401 avec les mauvais identifiants', async () => {
    await request(app)
      .get('/api/hotel_infos')
      .set('Trivago-App-Id', 'Patate0000')
      .set('Trivago-Client-Id', 'Patate122345')
      .expect(401);
  });
});