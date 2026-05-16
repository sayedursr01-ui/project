'use server';
/**
 * @fileOverview A flow to fetch and analyze link metadata for previews.
 *
 * - getLinkMetadata - A function that fetches and extracts title, description, and image from a URL.
 * - LinkMetadataInput - The input type for the getLinkMetadata function.
 * - LinkMetadataOutput - The return type for the getLinkMetadata function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const LinkMetadataInputSchema = z.object({
  url: z.string().url().describe('The URL to fetch metadata for.'),
});
export type LinkMetadataInput = z.infer<typeof LinkMetadataInputSchema>;

const LinkMetadataOutputSchema = z.object({
  title: z.string().optional().describe('The title of the webpage.'),
  description: z.string().optional().describe('A short description of the webpage.'),
  image: z.string().optional().describe('A URL to a representative image of the webpage.'),
  url: z.string().describe('The original URL.'),
});
export type LinkMetadataOutput = z.infer<typeof LinkMetadataOutputSchema>;

export async function getLinkMetadata(input: LinkMetadataInput): Promise<LinkMetadataOutput> {
  return getLinkMetadataFlow(input);
}

const extractMetadataPrompt = ai.definePrompt({
  name: 'extractMetadataPrompt',
  input: { schema: z.object({ html: z.string(), url: z.string() }) },
  output: { schema: LinkMetadataOutputSchema },
  prompt: `You are a web metadata extractor. Given the following HTML content from the URL "{{url}}", extract the page title, meta description, and the most relevant representative image URL (og:image or similar).
  
  HTML:
  {{{html}}}`,
});

const getLinkMetadataFlow = ai.defineFlow(
  {
    name: 'getLinkMetadataFlow',
    inputSchema: LinkMetadataInputSchema,
    outputSchema: LinkMetadataOutputSchema,
  },
  async (input) => {
    try {
      const response = await fetch(input.url);
      const html = await response.text();
      
      // We pass a truncated version of the HTML to the LLM to stay within token limits
      const truncatedHtml = html.substring(0, 10000); 

      const { output } = await extractMetadataPrompt({ html: truncatedHtml, url: input.url });
      
      return {
        ...output!,
        url: input.url,
      };
    } catch (error) {
      console.error('Failed to fetch link metadata:', error);
      return {
        url: input.url,
      };
    }
  }
);
