
'use server';
/**
 * @fileOverview An AI flow to analyze images of road defects.
 *
 * - analyzeDefect - A function that handles the road defect image analysis process.
 * - AnalyzeDefectInput - The input type for the analyzeDefect function.
 * - AnalyzeDefectOutput - The return type for the analyzeDefect function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeDefectInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of a potential road defect, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type AnalyzeDefectInput = z.infer<typeof AnalyzeDefectInputSchema>;

const AnalyzeDefectOutputSchema = z.object({
  isRoadSurface: z.boolean().describe("True if the image appears to be primarily of a road pavement surface, false otherwise."),
  defect_type: z.enum(["Alligator Cracking", "Pothole", "Rutting", "Bleeding", "Raveling", "Longitudinal Cracking", "Transverse Cracking", "No Defect"]).describe("The single most prominent pavement defect type observed. If no defect, classify as 'No Defect'."),
  severity: z.enum(["Low", "Medium", "High", "None"]).describe("The severity level of the identified defect. 'None' if no defect is present."),
  overall_score: z.number().int().min(0).max(100).describe("An overall condition score from 0 (very poor) to 100 (excellent), based on the presence and severity of defects. A pristine road is 100."),
  description: z.string().describe("A detailed description of the image content, focusing on road surface conditions and potential defects."),
});
export type AnalyzeDefectOutput = z.infer<typeof AnalyzeDefectOutputSchema>;

export async function analyzeDefect(input: AnalyzeDefectInput): Promise<AnalyzeDefectOutput> {
  return analyzeDefectFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeDefectPrompt',
  input: {schema: AnalyzeDefectInputSchema},
  output: {schema: AnalyzeDefectOutputSchema},
  prompt: `You are a road construction and pavement inspection expert AI.
Analyze the provided image.

Your tasks are:
1. Determine if the image primarily shows a road pavement surface. Set 'isRoadSurface' accordingly.
2. Identify the single most prominent pavement defect. Choose from: "Alligator Cracking", "Pothole", "Rutting", "Bleeding", "Raveling", "Longitudinal Cracking", "Transverse Cracking". If no clear defect is visible, use "No Defect".
3. Assess the severity of the identified defect as "Low", "Medium", or "High". If no defect, use "None".
4. Provide an overall condition score from 0 (very poor) to 100 (excellent). A brand new, flawless road is 100. A road with a severe pothole might be 20. A road with minor cracking might be 85.
5. Write a concise description of what you see, justifying your analysis.

Image: {{media url=photoDataUri}}

Respond with a JSON object matching the output schema.
`,
});

const analyzeDefectFlow = ai.defineFlow(
  {
    name: 'analyzeDefectFlow',
    inputSchema: AnalyzeDefectInputSchema,
    outputSchema: AnalyzeDefectOutputSchema,
  },
  async (input: AnalyzeDefectInput) => {
    // Basic validation or pre-processing could happen here if needed
    if (!input.photoDataUri.startsWith('data:image/')) {
        throw new Error('Invalid image data URI. Must be an image.');
    }

    const {output} = await prompt(input);
    
    if (!output) {
        throw new Error('AI analysis did not return a valid output.');
    }
    return output;
  }
);
