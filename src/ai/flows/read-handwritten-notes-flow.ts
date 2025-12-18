
'use server';
/**
 * @fileOverview An AI flow to perform OCR on handwritten field book notes.
 *
 * - readHandwrittenNotes - A function that handles the OCR process.
 * - OcrInput - The input type for the readHandwrittenNotes function.
 * - OcrResult - The return type for the readHandwrittenNotes function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const OcrInputSchema = z.object({
  storagePath: z
    .string()
    .describe(
      "The full path to an image file in Firebase Storage (e.g., 'ocr-scans/your-image.jpg')."
    ),
});
export type OcrInput = z.infer<typeof OcrInputSchema>;

// This schema should align with the structure of FieldBookRow in types/forms.ts
const OcrRowSchema = z.object({
    sta1: z.string().optional().describe("The starting station number."),
    sta2: z.string().optional().describe("The ending station number."),
    length: z.string().optional().describe("The length in feet."),
    width: z.string().optional().describe("The width in feet."),
    sy: z.string().optional().describe("The area in square yards."),
    ticket: z.string().optional().describe("The ticket number."),
    tons: z.string().optional().describe("The tonnage amount."),
    lbs: z.string().optional().describe("The weight in pounds."),
    rate: z.string().optional().describe("The application rate in lbs/SY."),
    remarks: z.string().optional().describe("Any remarks or notes for the row."),
}).describe("A single row of data extracted from the field book.");


export const OcrResultSchema = z.object({
    rows: z.array(OcrRowSchema).describe("An array of all the data rows extracted from the image."),
});
export type OcrResult = z.infer<typeof OcrResultSchema>;


export async function readHandwrittenNotes(input: OcrInput): Promise<OcrResult> {
  return readHandwrittenNotesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'readHandwrittenNotesPrompt',
  input: {schema: OcrInputSchema},
  output: {schema: OcrResultSchema},
  prompt: `You are an expert at reading handwritten field notes from road construction projects.
Your task is to perform OCR on the provided image and extract the data into a structured JSON format.

The image contains a field book with columns like:
'STA 1', 'STA 2', 'Length', 'Width', 'SY', 'TICKET #', 'TONS', 'TOTAL TONS', 'LBS', 'RATE (lbs/SY)', 'REMARKS'.

Carefully read each row of the handwritten notes and extract the values for each column.
- If a cell is empty, omit the field or provide an empty string.
- Pay close attention to numbers, decimal points, and station notation (e.g., "100+50").
- The 'TOTAL TONS' column is a summary column and should be ignored for individual row extraction.
- LBS and RATE are often calculated, so focus on extracting the primary data points (stations, length, width, sy, ticket, tons, remarks).

Image of handwritten notes: {{media url=(firebase_storage_uri storagePath)}}

Respond with a JSON object that strictly follows the output schema, containing an array of the extracted rows.
`,
});

const readHandwrittenNotesFlow = ai.defineFlow(
  {
    name: 'readHandwrittenNotesFlow',
    inputSchema: OcrInputSchema,
    outputSchema: OcrResultSchema,
  },
  async (input: OcrInput) => {
    if (!input.storagePath) {
        throw new Error('Firebase Storage path is required.');
    }

    const {output} = await prompt(input);
    
    if (!output) {
        throw new Error('AI analysis did not return a valid output.');
    }
    return output;
  }
);
