
'use server';
/**
 * @fileOverview An AI flow to analyze a video of a road for pavement defects.
 *
 * - analyzeRoadVideo - A function that handles the road condition analysis process.
 * - AnalyzeRoadVideoInput - The input type for the analyzeRoadVideo function.
 * - AnalyzeRoadVideoOutput - The return type for the analyzeRoadVideo function.
 */
import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { googleAI } from '@genkit-ai/googleai';

export const AnalyzeRoadVideoInputSchema = z.object({
  videoUrl: z
    .string()
    .describe('A URL to a video file, expected to be in Firebase Storage.'),
});
export type AnalyzeRoadVideoInput = z.infer<typeof AnalyzeRoadVideoInputSchema>;

const DistressSchema = z.object({
    type: z.enum(["Alligator Cracking", "Longitudinal Cracking", "Pothole", "Rutting", "Other"]).describe("The type of distress identified."),
    severity: z.enum(["Low", "Medium", "High"]).describe("The severity of the distress."),
    estimated_square_footage: z.number().describe("The estimated square footage of the affected area."),
});

export const AnalyzeRoadVideoOutputSchema = z.object({
    distresses: z.array(DistressSchema).describe("A list of all distresses identified in the video."),
});
export type AnalyzeRoadVideoOutput = z.infer<
  typeof AnalyzeRoadVideoOutputSchema
>;

export async function analyzeRoadVideo(
  input: AnalyzeRoadVideoInput
): Promise<AnalyzeRoadVideoOutput> {
  let operation: any;
  try {
    const genkitResponse = await ai.generate({
      model: googleAI.model('gemini-1.5-flash'), // Using a cost-efficient and fast model
      prompt: `You are a professional civil engineer specializing in pavement management.
Analyze this video of a road surface. Identify any distresses (alligator cracking, longitudinal cracking, potholes, or rutting).

For each distress, provide:
1.  Type
2.  Severity (Low, Medium, High)
3.  Estimated square footage

Video for analysis: {{media url=videoUrl}}

Output the final result strictly in JSON format.`,
      input: {
        videoUrl: input.videoUrl,
      },
      output: {
        schema: AnalyzeRoadVideoOutputSchema,
        format: 'json',
      },
    });
    
    const output = genkitResponse.output();

    if (!output) {
      throw new Error('AI analysis did not return a valid output.');
    }

    return output as AnalyzeRoadVideoOutput;

  } catch (error) {
    console.error('Error in analyzeRoadVideo flow:', error);
    // Include operation details in the error if available
    if (operation) {
      console.error('Last known operation state:', operation);
    }
    throw error; // Re-throw the error to be caught by the caller
  }
}
