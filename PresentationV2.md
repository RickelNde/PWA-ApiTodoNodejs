# Création d'une session avant les tests avec un agent Supertest

Ce document explique comment les tests conservent une session pour un utilisateur et un administrateur, et comment les hooks `before` et `after` fonctionnent.

## Agent Supertest pour stocker le cookie de session et rôle du `before` et `after`

Un agent Supertest agit comme un stockage de cookies de session. Il conserve les cookies d'une requête à l'autre.

```javascript
import { describe, it, before } from 'node:test';
import { app } from '../src/server';
```

### Au début des tests

```javascript
const maxim = request.agent(app); // user
const mathis = request.agent(app); // admin
```

Sans agent, il faut effectuer la connexion et envoyer le cookie soi-même à chaque fois. C'est le même travail que fait l'agent, mais manuellement, avec une fonction pour récupérer le cookie à chaque fois.

### Exemple sans agent

```javascript
async function loginMathis() {
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: 'mathis@gmail.com', passeWord: 'CestPour********' })
    .expect(200);

  return login.headers['set-cookie'];
}
```

### Le rôle du hook `before`

`before` s'exécute **une seule fois**, avant le premier test du fichier. Il prépare l'état des deux comptes : il connecte `maxim` et `mathis`, pour que leurs cookies soient prêts quand les tests démarrent.

Si l'une des connexions échoue, le hook échoue et aucun test ne s'exécute. Sans session valide, les tests authentifiés échoueraient.

### Exemple d'utilisation des agents avec le hook `before`

```javascript
const maxim = request.agent(app); // user
const mathis = request.agent(app); // admin
```

Quand maxim ou mathis se connecte, le serveur répond avec `Set-Cookie: token=`, et l'agent conserve ce cookie.

Ensuite, toute requête effectuée avec maxim renvoie automatiquement ce cookie. C'est pour cette raison que maxim est reconnu comme utilisateur et mathis comme administrateur, sans qu'on ait besoin d'écrire le cookie quelque part à la main.

```javascript
before(
  async () => {

    await maxim
      .post('/api/auth/login')
      .send({ email: 'maxim@gmail.com', passeWord: 'Patate******!' })
      .expect(200);

    await mathis
      .post('/api/auth/login')
      .send({ email: 'mathis@gmail.com', passeWord: 'CestPour******' })
      .expect(200);

  }
);
```

**Le rôle du hook `before` est de connecter les deux agents pour que les tests démarrent avec les sessions prêtes.**

### Exemple d'utilisation dans un test

```javascript
describe('GET /api/bedroom/:id', () => {
  it('retourne 404 si la chambre est introuvable', async () => {
    await maxim.get(`/api/bedroom/${idInconnu}`)
      .expect(404);
  });
});
```

**L'agent ajoute automatiquement le cookie `token` que le serveur lui a donné dans le hook `before`.**

Le serveur lit ce cookie, reconnaît Maxim et traite la requête comme celle d'un utilisateur connecté.

### le hook after

Le hook `after` sert en général à nettoyer après les tests, ou à faire une action une fois que les tests sont finis. Par exemple, supprimer une chambre après qu'une réservation a été annulée

Il s'exécute une seule fois, à la fin du dernier test. Si on veut nettoyer les données ou fermer des connexions après **chaque** test, on peut utiliser `afterEach`.

**liens utiles**
 
https://chatgpt.com/share/6b0ca1fc-c628-83e9-998f-bfcc5bfb8f5c

https://github.com/forwardemail/supertest/issues/46