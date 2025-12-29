import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';
import {defineFirebaseStorageUriHelper} from './firebase-storage-uri-helper';

export const ai = genkit({
  plugins: [googleAI()],
  model: 'googleai/gemini-1.5-flash',
  customHelpers: {
    ...defineFirebaseStorageUriHelper({
      // The bucket name for your Firebase project
      // Update this if you use a different bucket
      bucket: 'roadlink-2400-p8blo.appspot.com',
    }),
  },
});
