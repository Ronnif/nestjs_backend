import * as admin from 'firebase-admin';
import * as serviceAccount from '../config/serviceAccountKey.json';

export const FCMProvider = {
  provide: 'FCM',
  useFactory: async () => {
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
      });
    }
    return admin;
  },
};