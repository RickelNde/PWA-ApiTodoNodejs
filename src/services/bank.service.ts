export class BankService {

 async demanderPaiement(
  senderEmail: string,
  senderPassword: string,
  recipientEmail: string,
  montant: number,
): Promise<string> {
  const response = await fetch(`${process.env.BANK_API_URL}/transaction/payment`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      clientID: process.env.BANK_CLIENT_ID!,
      appSecret: process.env.BANK_APP_SECRET!,
    },
    body: JSON.stringify({
      senderEmail,
      senderPassword,
      recipientEmail,
      amount: montant.toFixed(2),
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    console.error('Réponse banque :', response.status, detail);
    throw new Error(`Banque ${response.status}`);
  }

  const transactionId: any = await response.json();
return transactionId;
}
async StatutTransaction(transactionId: string): Promise<string> {
  const response = await fetch(`${process.env.BANK_API_URL}/transaction/${transactionId}`, {
    method: 'GET',
    headers: {
      clientID: process.env.BANK_CLIENT_ID!,
      appSecret: process.env.BANK_APP_SECRET!,
    },
  });

  if (!response.ok) {
    throw new Error(`Banque ${response.status}`);
  }

  const data: any = await response.json();
  return data.status;
}
//  async demanderPaiementQuarivago(montant: number, quarivagoAppId: string, quarivagoClientId: string, senderEmail: string,
//   senderPassword: string,
//   recipientEmail: string,): Promise<string> {
//   const response = await fetch(`${process.env.BANK_API_URL}/transaction/payment`, {
//     method: 'POST',
//     headers: {
//       'Content-Type': 'application/json',
//       'app-id-quadrivago': quarivagoAppId,
//       'client-id-quadrivago': quarivagoClientId,
//       'app-id-hotel': process.env.BANK_APP_ID!,
//       'client-id-hotel': process.env.BANK_CLIENT_ID!,
//     },
//     body: JSON.stringify({
//       senderEmail,
//       senderPassword,
//       recipientEmail,
//       amount: montant.toFixed(2),
//     }),
//   });

//   if (!response.ok) {
//     throw new Error(`Banque ${response.status}`);
//   }

//   const data: any = await response.json();
//   return data.transactionId;
// }


}

