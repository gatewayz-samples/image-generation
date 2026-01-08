import { NextResponse } from 'next/server';

interface Model {
  id: string;
  name?: string;
  description?: string;
  pricing?: {
    prompt?: number;
    completion?: number;
    image?: number;
    request?: number;
  };
  context_length?: number;
  architecture?: {
    modality?: string;
    tokenizer?: string;
    instruct_type?: string;
  };
  top_provider?: {
    context_length?: number;
    max_completion_tokens?: number;
    is_moderated?: boolean;
  };
  per_request_limits?: {
    prompt_tokens?: number;
    completion_tokens?: number;
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const gateway = searchParams.get('gateway') || 'fal';

  try {
    const apiKey = process.env.GATEWAYZ_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key not configured' },
        { status: 500 }
      );
    }

    const response = await fetch(
      `https://api.gatewayz.ai/v1/models?gateway=${gateway}&limit=500`,
      {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error(`API request failed: ${response.statusText}`);
    }

    const data = await response.json();

    // Filter models that support image generation
    // These are models that have image pricing or are known image generation models
    const imageModels = data.data?.filter((model: Model) => {
      // Check if the model has image pricing (indicates it's an image generation model)
      const hasImagePricing = model.pricing?.image !== undefined;

      // Check if modality includes image generation
      const hasImageModality = model.architecture?.modality?.toLowerCase().includes('image');

      // Check if the model ID contains common image model identifiers
      const isImageModel =
        model.id?.includes('stable-diffusion') ||
        model.id?.includes('flux') ||
        model.id?.includes('sdxl') ||
        model.id?.includes('dall-e') ||
        model.id?.includes('imagen') ||
        model.id?.includes('midjourney') ||
        model.id?.includes('sd-') ||
        model.id?.includes('sd3') ||
        model.id?.includes('sd2') ||
        model.id?.includes('sd1');

      return hasImagePricing || hasImageModality || isImageModel;
    }) || [];

    return NextResponse.json({
      data: imageModels,
      total: imageModels.length,
      gateway: gateway
    });
  } catch (error) {
    console.error('Error fetching models:', error);
    return NextResponse.json(
      { error: 'Failed to fetch models' },
      { status: 500 }
    );
  }
}
