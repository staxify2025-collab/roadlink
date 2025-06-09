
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
  description: z.string().describe("A detailed description of the image content, focusing on road surface conditions and potential defects."),
  potentialDefects: z.array(z.string()).describe("A list of up to three suggested common pavement defect types observed in the image (e.g., 'Alligator Cracking', 'Pothole', 'Rutting', 'Bleeding', 'Raveling'). Empty if no clear defects or if not a road surface."),
  isRoadSurface: z.boolean().describe("True if the image appears to be primarily of a road pavement surface, false otherwise.")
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
2. If it is a road surface, describe what you see in detail, focusing on any visible anomalies, potential defects, or areas of concern.
3. Based on your visual analysis, list up to three common pavement defect types you observe. Examples: "Alligator Cracking", "Pothole", "Rutting", "Bleeding", "Raveling", "Longitudinal Cracking", "Transverse Cracking".
4. If the image is not clear, does not appear to be a road surface, or shows no defects, reflect this in your description and leave 'potentialDefects' empty or state "No specific defects identified".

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

    