'use server';
/**
 * @fileOverview An AI flow to analyze video reports of road inspections.
 *
 * - analyzeVideoReport - A function that handles the video analysis process.
 * - AnalyzeVideoReportInput - The input type for the analyzeVideoReport function.
 * - AnalyzeVideoReportOutput - The return type for the analyzeVideoReport function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeVideoReportInputSchema = z.object({
  videoUrl: z.string().describe("The URL of the video file to analyze."),
});
export type AnalyzeVideoReportInput = z.infer<typeof AnalyzeVideoReportInputSchema>;

const AnalyzeVideoReportOutputSchema = z.object({
  transcription: z.string().describe("A full transcription of all audible narration in the video."),
  visual_findings: z.string().describe("A summary of the visual defects and points of interest identified in the video frames, formatted as a bulleted list."),
  severity_rating: z.enum(["Low", "Medium", "High", "Critical", "Unknown"]).describe("An overall severity rating based on the combined audio and visual analysis."),
  recommended_action: z.string().describe("A concise recommendation for the next steps, such as 'Schedule immediate repair', 'Monitor during next inspection cycle', or 'No action needed'."),
});
export type AnalyzeVideoReportOutput = z.infer<typeof AnalyzeVideoReportOutputSchema>;

export async function analyzeVideoReport(input: AnalyzeVideoReportInput): Promise<AnalyzeVideoReportOutput> {
  return analyzeVideoReportFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeVideoReportPrompt',
  input: {schema: AnalyzeVideoReportInputSchema},
  output: {schema: AnalyzeVideoReportOutputSchema},
  prompt: `You are a civil engineer assistant specializing in infrastructure inspection.
Analyze the provided video file which contains an inspector's verbal notes and visual survey of a road or bridge.

Your tasks are:
1.  **Transcribe:** Accurately transcribe the inspector's audio narration from the video.
2.  **Identify Visuals:** Watch the video and list the key visual defects or points of interest shown (e.g., "spalling on the abutment," "loose guardrail post," "alligator cracking in lane 2").
3.  **Assess Severity:** Based on the combination of verbal comments and visual evidence, provide an overall severity rating: 'Low', 'Medium', 'High', or 'Critical'. Use 'Unknown' if not enough information is available.
4.  **Recommend Action:** Suggest a clear, concise next step.

Video for analysis: {{media url=videoUrl}}

Respond with a JSON object matching the output schema.
`,
});

const analyzeVideoReportFlow = ai.defineFlow(
  {
    name: 'analyzeVideoReportFlow',
    inputSchema: AnalyzeVideoReportInputSchema,
    outputSchema: AnalyzeVideoReportOutputSchema,
  },
  async (input: AnalyzeVideoReportInput) => {
    const {output} = await prompt(input);
    
    if (!output) {
        throw new Error('AI analysis did not return a valid output.');
    }
    return output;
  }
);
