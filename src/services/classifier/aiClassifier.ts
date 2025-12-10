import axios from 'axios';
import { config } from '../../config/index.js';
import type { ClassificationResult } from '../../types/index.js';

export interface AIClassificationRequest {
    filename: string;
    fileType: string;
    extension: string;
    textContent?: string;
    metadata?: Record<string, any>;
}

/**
 * Classify file using OpenRouter API (Kwaipilot: KAT-Coder-Pro V1)
 */
export async function classifyWithAI(request: AIClassificationRequest): Promise<ClassificationResult | null> {
    if (!config.classification.enableAI || !config.openRouter.apiKey) {
        console.log('⚠ AI classification disabled or API key missing');
        return null;
    }

    try {
        const prompt = buildClassificationPrompt(request);

        const response = await axios.post(
            `${config.openRouter.baseUrl}/chat/completions`,
            {
                model: config.openRouter.model,
                messages: [
                    {
                        role: 'system',
                        content: 'You are an expert file classification assistant. Analyze files and provide structured classification data in JSON format.'
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.3,
                max_tokens: 1000,
            },
            {
                headers: {
                    'Authorization': `Bearer ${config.openRouter.apiKey}`,
                    'Content-Type': 'application/json',
                    'HTTP-Referer': 'https://smart-file-organizer.local',
                    'X-Title': 'Smart File Organizer',
                },
            }
        );

        const aiResponse = response.data.choices[0]?.message?.content;
        if (!aiResponse) {
            throw new Error('No response from AI');
        }

        // Parse JSON response
        const result = parseAIResponse(aiResponse);

        console.log(`✓ AI classified: ${request.filename} → ${result.category} (${(result.confidence * 100).toFixed(0)}%)`);

        return result;
    } catch (error: any) {
        console.error('AI classification error:', error.response?.data || error.message);
        return null;
    }
}

/**
 * Build classification prompt
 */
function buildClassificationPrompt(request: AIClassificationRequest): string {
    let prompt = `Classify this file and provide structured information:

Filename: ${request.filename}
File Type: ${request.fileType}
Extension: ${request.extension}
`;

    if (request.textContent) {
        prompt += `\nContent Preview:\n${request.textContent.slice(0, 2000)}\n`;
    }

    prompt += `
Please analyze and provide a JSON response with:
{
  "fileType": "document|image|video|audio|spreadsheet|presentation|code|archive|other",
  "category": "specific category like invoice, resume, receipt, contract, photo, screenshot, meme, notes, report, etc.",
  "confidence": 0.0-1.0,
  "summary": "brief 1-2 sentence summary",
  "tags": ["relevant", "tags"],
  "entities": {
    "people": ["names found"],
    "organizations": ["companies found"],
    "dates": ["dates found"],
    "locations": ["locations found"],
    "amounts": ["monetary amounts found"]
  }
}

Be specific with the category. Examples:
- Financial documents: invoice, receipt, bank_statement, tax_document
- Work documents: resume, cover_letter, contract, agreement, proposal
- Personal: photo, screenshot, note, recipe, todo_list
- Media: meme, wallpaper, music, video_clip

Respond ONLY with valid JSON, no additional text.`;

    return prompt;
}

/**
 * Parse AI response into ClassificationResult
 */
function parseAIResponse(response: string): ClassificationResult {
    try {
        // Extract JSON from response (in case there's extra text)
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('No JSON found in response');
        }

        const parsed = JSON.parse(jsonMatch[0]);

        return {
            fileType: parsed.fileType || 'other',
            category: parsed.category || 'uncategorized',
            confidence: Math.min(Math.max(parsed.confidence || 0.5, 0), 1),
            summary: parsed.summary,
            tags: Array.isArray(parsed.tags) ? parsed.tags : [],
            entities: parsed.entities || {},
        };
    } catch (error) {
        console.error('Error parsing AI response:', error);

        // Return fallback result
        return {
            fileType: 'other',
            category: 'uncategorized',
            confidence: 0.3,
            tags: [],
        };
    }
}

/**
 * Batch classify multiple files
 */
export async function batchClassify(requests: AIClassificationRequest[]): Promise<(ClassificationResult | null)[]> {
    const results: (ClassificationResult | null)[] = [];

    // Process in batches to avoid rate limiting
    const batchSize = 5;
    for (let i = 0; i < requests.length; i += batchSize) {
        const batch = requests.slice(i, i + batchSize);
        const batchResults = await Promise.all(
            batch.map(req => classifyWithAI(req))
        );
        results.push(...batchResults);

        // Small delay between batches
        if (i + batchSize < requests.length) {
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
    }

    return results;
}
