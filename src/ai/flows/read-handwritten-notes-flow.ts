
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
  storagePaths: z
    .array(z.string())
    .describe(
      "An array of full paths to image files in Firebase Storage (e.g., ['ocr-scans/left.jpg', 'ocr-scans/right.jpg'])."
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
Your task is to perform OCR on the provided images and extract the data into a structured JSON format.

Crucially, **the physical field book often spans two pages (left and right) for a single continuous row of data.**
Depending on how the user took pictures, consecutive images might represent "Left Page" then "Right Page", or a single wide image could represent the entire spread. Usually, columns like 'STA 1', 'STA 2', 'Length', 'Width', 'SY' are on the LEFT page, while 'TICKET #', 'TONS', 'LBS', 'RATE', and 'REMARKS' are on the RIGHT page.

Your job is to read across these images chronologically and piece them together into complete rows. Combine left-side data with matching right-side data based on visual row alignment and chronological sequence.

Carefully extract the values for each column.
- If a cell is empty, omit the field or provide an empty string.
- Pay close attention to numbers, decimal points, and station notation (e.g., "100+50").
- The 'TOTAL TONS' column is a summary column and should be ignored for individual row extraction.
- LBS and RATE are often calculated, so focus on extracting the primary data points (stations, length, width, sy, ticket, tons, remarks).

Images mapping to the field book (provided in sequential order): 
{{#each storagePaths}}
Image: {{media url=(firebase_storage_uri this)}}
{{/each}}

Respond with a JSON object that strictly follows the output schema, containing an array of the extracted continuous rows.`,
});

const readHandwrittenNotesFlow = ai.defineFlow(
  {
    name: 'readHandwrittenNotesFlow',
    inputSchema: OcrInputSchema,
    outputSchema: OcrResultSchema,
  },
  async (input: OcrInput) => {
    if (!input.storagePaths || input.storagePaths.length === 0) {
        throw new Error('Firebase Storage paths are required.');
    }

    const {output} = await prompt(input);
    
    if (!output) {
        throw new Error('AI analysis did not return a valid output.');
    }
    return output;
  }
);
