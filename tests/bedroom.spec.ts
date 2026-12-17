import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../src/server';

const idInconnu = '00000000-0000-4000-8000-000000000000';

const { USER_EMAIL, USER_PASSWORD, ADMIN_EMAIL, ADMIN_PASSWORD, APP_ID, CLIENT_ID } = process.env;
if (!USER_EMAIL || !USER_PASSWORD || !ADMIN_EMAIL || !ADMIN_PASSWORD || !APP_ID || !CLIENT_ID) {
  throw new Error('Identifiants de test absents du fichier .env');
}
const Reservation = {
  noChamber: '999999',
  nbPersonnes: 2,
  beginingAt: '2027-01-10',
  endAt: '2027-01-12',
  senderEmail: 'test@example.com',
  senderPassword: 'test',
};

const maxim = request.agent(app);//user
const mathis = request.agent(app);//admin

before(async () => {
  await maxim
    .post('/api/auth/login')
    .send({ email: USER_EMAIL, passeWord: USER_PASSWORD })
    .expect(200);

  await mathis
    .post('/api/auth/login')
    .send({ email: ADMIN_EMAIL, passeWord: ADMIN_PASSWORD })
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
  it('retourne 200 et une liste avec les bons identifiants', async () => {
    const response = await request(app)
      .get('/api/hotel_infos?debut=2027-01-10&fin=2027-01-12')
     .set('Quadrivago-App-Id', APP_ID)
    .set('Quadrivago-Client-Id', CLIENT_ID)
      .expect(200);

    assert.ok(Array.isArray(response.body));
  });
  it('retourne 401 avec les mauvais identifiants', async () => {
    await request(app)
      .get('/api/hotel_infos')
      .set('Quadrivago-App-Id', 'Patate0000')
      .set('Quadrivago-Client-Id', 'Patate122345')
      .expect(401);
  });

});
describe('POST /api/reservationByQuarivago', () => {
  it('retourne 401 sans identifiants', async () => {
    await request(app)
      .post('/api/reservationByQuarivago')
      .send(Reservation)
      .expect(401);
  });

  it('retourne 404 si le numéro de chambre est inconnu', async () => {
    await request(app)
      .post('/api/reservationByQuarivago')
      .set('Quadrivago-App-Id', APP_ID)
      .set('Quadrivago-Client-Id', CLIENT_ID)
      .send(Reservation)
      .expect(404);
  });
});

describe('POST /api/reservations/diviserReservation', () => {
  it('retourne 401 sans identifiants', async () => {
    await request(app)
      .post('/api/reservations/diviserReservation')
      .send({})
      .expect(401);
  });
});

describe('POST /api/bank/callback', () => {
  it('retourne 401 sans identifiants de la banque', async () => {
    await request(app)
      .post('/api/bank/callback')
      .send({})
      .expect(401);
  });
});