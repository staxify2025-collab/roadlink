
'use server';
/**
 * @fileOverview An AI flow to analyze an image of a pavement defect.
 *
 * - analyzeDefect - A function that handles the defect analysis process.
 * - AnalyzeDefectInput - The input type for the analyzeDefect function.
 * - AnalyzeDefectOutput - The return type for the analyzeDefect function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeDefectInputSchema = z.object({
  storagePath: z
    .string()
    .describe(
      "The full path to an image file in Firebase Storage (e.g., 'patrol-defects/your-image.jpg')."
    ),
});
export type AnalyzeDefectInput = z.infer<typeof AnalyzeDefectInputSchema>;

const AnalyzeDefectOutputSchema = z.object({
  defect_type: z.string().describe("The specific type of pavement defect identified (e.g., 'Alligator Cracking', 'Pothole', 'Transverse Crack')."),
  severity: z.enum(["Low", "Medium", "High", "Critical"]).describe("The severity level of the identified defect."),
  description: z.string().describe("A brief, one-sentence description of the visual evidence for the defect."),
  condition_score: z.number().min(0).max(100).describe("An overall condition score for the pavement shown, from 0 (failed) to 100 (excellent)."),
});
export type AnalyzeDefectOutput = z.infer<typeof AnalyzeDefectOutputSchema>;

export async function analyzeDefect(input: AnalyzeDefectInput): Promise<AnalyzeDefectOutput> {
  return analyzeDefectFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeDefectPrompt',
  input: {schema: AnalyzeDefectInputSchema},
  output: {schema: AnalyzeDefectOutputSchema},
  prompt: `You are a certified pavement inspection engineer.
Analyze the provided image of a road surface and identify the primary defect.

Your tasks are:
1.  **Identify Defect Type:** Name the specific type of pavement defect.
2.  **Assess Severity:** Rate the severity as Low, Medium, High, or Critical.
3.  **Describe Evidence:** Write a single, concise sentence describing the visual evidence.
4.  **Score Condition:** Provide an overall pavement condition score from 0 (failed) to 100 (excellent) based on the image.

Image for analysis: {{media url=(firebase_storage_uri storagePath)}}

Respond with a JSON object that strictly follows the output schema.
`,
});

const analyzeDefectFlow = ai.defineFlow(
  {
    name: 'analyzeDefectFlow',
    inputSchema: AnalyzeDefectInputSchema,
    outputSchema: AnalyzeDefectOutputSchema,
  },
  async (input: AnalyzeDefectInput) => {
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
