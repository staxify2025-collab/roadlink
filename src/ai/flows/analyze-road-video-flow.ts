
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

const DefectDetectionSchema = z.object({
  timestamp: z
    .string()
    .describe(
      'The timestamp in the video where the defect is observed (e.g., "0:05.2").'
    ),
  type: z
    .enum(['Pothole', 'Crack', 'Edge Deterioration', 'Good Pavement'])
    .describe('The type of pavement condition detected.'),
  description: z
    .string()
    .describe('A brief, one-sentence description of the observed defect.'),
  severity: z
    .enum(['Low', 'Medium', 'High', 'Critical'])
    .describe('The assessed severity of the defect.'),
});

export const AnalyzeRoadVideoOutputSchema = z.object({
  overallCondition: z
    .enum(['Good', 'Fair', 'Poor'])
    .describe(
      'An overall assessment of the road condition based on the entire video.'
    ),
  defects: z
    .array(DefectDetectionSchema)
    .describe('A list of all defects detected in the video.'),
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
      model: googleAI.model('veo-2.0-generate-001'),
      prompt: `You are an expert pavement inspection engineer. Analyze the provided dashcam video of a road.
Your task is to identify and list all observable pavement defects.

For each defect, provide:
1.  **Timestamp:** The exact time in the video when the defect is most visible.
2.  **Type:** Classify the defect as 'Pothole', 'Crack', 'Edge Deterioration', or 'Good Pavement'.
3.  **Description:** A concise, one-sentence summary of the defect.
4.  **Severity:** Rate the severity as 'Low', 'Medium', 'High', or 'Critical'.

After analyzing the entire video, provide an 'overallCondition' of 'Good', 'Fair', or 'Poor'.

Video for analysis: {{media url=videoUrl}}

Respond with a JSON object that strictly follows the output schema.`,
      input: {
        videoUrl: input.videoUrl,
      },
      output: {
        schema: AnalyzeRoadVideoOutputSchema,
        format: 'json',
      },
      config: {
        durationSeconds: 59, // Set a realistic processing duration
      },
    });

    operation = genkitResponse.operation;

    if (!operation) {
      throw new Error('Expected the model to return an operation for video processing.');
    }

    // Poll for completion
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 10000)); // wait 10 seconds
      operation = await ai.checkOperation(operation);
    }

    if (operation.error) {
      throw new Error(
        'Video processing failed: ' + operation.error.message
      );
    }

    const output = operation.output?.message?.content[0]?.data;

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
