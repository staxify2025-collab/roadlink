import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';
import {defineFirebaseStorageUriHelper} from './firebase-storage-uri-helper';

export const ai = genkit({
  plugins: [googleAI()],
  model: 'googleai/gemini-1.5-flash',
});
