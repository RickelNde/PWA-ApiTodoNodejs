 # creation d'un session avant les tests avec un agent supertest
Ce document explique comment les tests gardent une session pour un utilisateur et un administrateur, et comment les hooks `before` et `after` fonctionnent
 ##  Agent supertest Pour Stocker le cookie de session avec le before et After
un agent supertest agis comme un stokage de cookie de session  il garde les cookies d'une requête à l'autre.
 
 ` import { describe, it, before } from 'node:test'; `

  `import { app } from '../src/server';`

  //au debut des tests
   
   `const maxim = request.agent(app);//user`

   `const mathis = request.agent(app);//admin`


 Sans agent, il faut faire la connexion et envoyer le cookie soi-même, à chaque fois. C'est le même travail que fait  l'agent, mais à la main avec une function pour recuperer le cookie a chaque fois.

exemple

 async function loginMathis() {

  const login = await request(app)

    .post('/api/auth/login')

    .send({ email: 'mathis@gmail.com', passeWord: 'CestPourMathis' })

    .expect(200);

  return login.headers['set-cookie'];
}


 `before` s'exécute **une seule fois**, avant le premier test du fichier. Il prépare l'état des deux comptes: il connecte `maxim` et `mathis`, pour que leurs cookies soient prêts quand les tests démarrent.

Si l'une des connexions échoue, le hook échoue et aucun test ne s'exécute.  sans session valide, les tests authentifiés seraient echouent.

exemple d'utilisation de l'agent et avec le hook before

const maxim = request.agent(app);//user

const mathis = request.agent(app);//admin

*Quand maxim ou mathis se connecte, le serveur répond avec Set-Cookie: token=, et l'agent garde ce cookie. Ensuite, toute requête faite avec maxim renvoie ce cookie automatiquement. C'est pour ça que maxim est reconnu comme utilisateur et mathis comme admin, sans qu'on écrive le cookie nulle part a la main*

before(
    
    async () => {
    
  await maxim
    .post('/api/auth/login')

    .send({ email: 'maxim@gmail.com', passeWord: 'Patate123456!' })

    .expect(200);

  await mathis
    .post('/api/auth/login')

    .send({ email: 'mathis@gmail.com', passeWord: 'CestPourMathis' })

    .expect(200);
});

*le du before rôle est de connecter les deux agents pour que les tests démarrent avec les sessions prêtes.*

describe('GET /api/bedroom/:id', () => {
  it('retourne 404 si la chambre est introuvable', async () => {
    await maxim.get(`/api/bedroom/${idInconnu}`)
    .expect(404);
  });
});

*L'agent ajoute automatiquement le cookie token que le serveur lui a donné au before.*
*Le serveur lit ce cookie, reconnaît Maxim, et traite la requête comme celle d'un utilisateur connecté.*

**liens utils**
https://chatgpt.com/share/6b0ca1fc-c628-83e9-998f-bfcc5bfb8f5c
https://github.com/forwardemail/supertest/issues/46