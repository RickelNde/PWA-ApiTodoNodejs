export class BankService {

  async demanderPaiement(email: string, passWord: string, amount: number): Promise<any> {
    const response = await fetch(`${process.env.BANK_API_URL}/transaction/payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'app-id': process.env.BANK_APP_ID!,
        'client-id': process.env.BANK_CLIENT_ID!,
      },
      body: JSON.stringify({
        user_bank: email,
        mdp_bank: passWord,
        amount,
      }),
    });

    if (!response.ok) {
      throw new Error('erreur');
    }

     return response.json();
   
  }
}