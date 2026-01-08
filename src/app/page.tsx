'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2 } from 'lucide-react';
import Image from 'next/image';

interface GeneratedImage {
  model: string;
  modelName: string;
  url: string;
  loading: boolean;
  error?: string;
  timestamp?: number;
}

interface Model {
  id: string;
  name?: string;
  description?: string;
  pricing?: {
    image?: number;
  };
}

const DEFAULT_MODELS = [
  { id: 'fal-ai/flux/dev', name: 'FLUX Dev', provider: 'fal' },
  { id: 'fal-ai/flux-pro', name: 'FLUX Pro', provider: 'fal' },
  { id: 'fal-ai/stable-diffusion-v35-large', name: 'Stable Diffusion 3.5 Large', provider: 'fal' },
  { id: 'fal-ai/fast-sdxl', name: 'Fast SDXL', provider: 'fal' },
];

export default function Home() {
  const [prompt, setPrompt] = useState('');
  const [selectedModels, setSelectedModels] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [images, setImages] = useState<GeneratedImage[]>([]);
  const [availableModels, setAvailableModels] = useState<Array<{ id: string; name: string; provider: string }>>([]);
  const [isLoadingModels, setIsLoadingModels] = useState(true);
  const [modelError, setModelError] = useState<string | null>(null);
  const [selectedGateway, setSelectedGateway] = useState('fal');

  useEffect(() => {
    fetchModels();
  }, [selectedGateway]);

  const fetchModels = async () => {
    setIsLoadingModels(true);
    setModelError(null);

    try {
      const response = await fetch(`/api/models?gateway=${selectedGateway}`);

      if (!response.ok) {
        throw new Error('Failed to fetch models');
      }

      const data = await response.json();

      if (data.data && Array.isArray(data.data)) {
        const formattedModels = data.data.map((model: Model) => ({
          id: model.id,
          name: model.name || model.id,
          provider: selectedGateway,
        }));

        setAvailableModels(formattedModels.length > 0 ? formattedModels : DEFAULT_MODELS);
      } else {
        setAvailableModels(DEFAULT_MODELS);
      }
    } catch (error) {
      console.error('Error fetching models:', error);
      setModelError('Failed to load models. Using default models.');
      setAvailableModels(DEFAULT_MODELS);
    } finally {
      setIsLoadingModels(false);
    }
  };

  const toggleModel = (modelId: string) => {
    setSelectedModels(prev => {
      if (prev.includes(modelId)) {
        return prev.filter(id => id !== modelId);
      } else {
        if (prev.length >= 4) {
          return prev;
        }
        return [...prev, modelId];
      }
    });
  };

  const generateImages = async () => {
    if (!prompt.trim() || selectedModels.length === 0) {
      return;
    }

    setIsGenerating(true);

    // Initialize images array with loading states
    const initialImages: GeneratedImage[] = selectedModels.map(modelId => {
      const model = availableModels.find(m => m.id === modelId);
      return {
        model: modelId,
        modelName: model?.name || modelId,
        url: '',
        loading: true,
      };
    });

    setImages(initialImages);

    // Generate images in parallel
    const promises = selectedModels.map(async (modelId, index) => {
      const model = availableModels.find(m => m.id === modelId);

      try {
        const response = await fetch('/api/generate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            prompt,
            model: modelId,
            provider: model?.provider || selectedGateway,
            size: '1024x1024',
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to generate image');
        }

        const data = await response.json();

        setImages(prev => {
          const newImages = [...prev];
          newImages[index] = {
            ...newImages[index],
            url: data.data[0].url,
            loading: false,
            timestamp: Date.now(),
          };
          return newImages;
        });
      } catch (error) {
        console.error(`Error generating image for ${modelId}:`, error);
        setImages(prev => {
          const newImages = [...prev];
          newImages[index] = {
            ...newImages[index],
            loading: false,
            error: 'Failed to generate image',
          };
          return newImages;
        });
      }
    });

    await Promise.all(promises);
    setIsGenerating(false);
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="text-lg font-semibold text-gray-900">
              Image Model Comparison
            </div>
            <div className="text-sm text-gray-500">
              {selectedModels.length}/4 models selected
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Hero Section */}
        <div className="max-w-3xl mx-auto text-center mb-16">
          <h1 className="text-5xl font-bold text-gray-900 mb-4 leading-tight">
            Compare AI Image Models
          </h1>
<p className="text-lg text-gray-600 leading-relaxed">
            Generate images with up to 4 different models simultaneously and compare quality side-by-side
          </p>
        </div>

        {/* Input Section */}
        <div className="max-w-4xl mx-auto mb-16">
          <div className="bg-white border border-gray-200 rounded-lg p-8">
            {/* Prompt Input */}
            <div className="mb-8">
              <label htmlFor="prompt" className="block text-sm font-medium text-gray-900 mb-2">
                Image Prompt
              </label>
              <Textarea
                id="prompt"
                placeholder="Describe the image you want to generate..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={4}
                className="w-full resize-none text-base border-gray-300 focus:border-blue-500 focus:ring-blue-500"
              />
              <p className="text-sm text-gray-500 mt-2">
                Example: "A serene mountain landscape at sunset with dramatic clouds"
              </p>
            </div>

            {/* Gateway Selection */}
            <div className="mb-8">
              <label className="block text-sm font-medium text-gray-900 mb-3">
                Select Gateway
              </label>
              <div className="flex flex-wrap gap-2">
                {['fal', 'deepinfra', 'portkey', 'together', 'huggingface'].map((gateway) => (
                  <button
                    key={gateway}
                    onClick={() => {
                      setSelectedGateway(gateway);
                      setSelectedModels([]);
                    }}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                      selectedGateway === gateway
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {gateway}
                  </button>
                ))}
              </div>
            </div>

            {/* Model Selection */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <label className="block text-sm font-medium text-gray-900">
                  Select Models ({availableModels.length} available)
                </label>
                {isLoadingModels && (
                  <div className="flex items-center text-sm text-gray-500">
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Loading models...
                  </div>
                )}
              </div>

              {modelError && (
                <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                  <p className="text-sm text-yellow-800">{modelError}</p>
                </div>
              )}

              {isLoadingModels ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-20 bg-gray-100 rounded-md animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
                  {availableModels.map((model) => (
                    <div
                      key={model.id}
                      className={`flex items-start space-x-3 p-4 rounded-md border transition-colors cursor-pointer ${
                        selectedModels.includes(model.id)
                          ? 'border-blue-600 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300 bg-white'
                      } ${selectedModels.length >= 4 && !selectedModels.includes(model.id) ? 'opacity-40 cursor-not-allowed' : ''}`}
                      onClick={() => toggleModel(model.id)}
                    >
                      <Checkbox
                        id={model.id}
                        checked={selectedModels.includes(model.id)}
                        onCheckedChange={() => toggleModel(model.id)}
                        disabled={selectedModels.length >= 4 && !selectedModels.includes(model.id)}
                        className="mt-0.5"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-gray-900 break-words">{model.name}</div>
                        <div className="text-xs text-gray-500 mt-0.5 break-all">
                          {model.id}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Generate Button */}
            <Button
              onClick={generateImages}
              disabled={!prompt.trim() || selectedModels.length === 0 || isGenerating}
              className="w-full h-12 text-base font-medium bg-gray-900 hover:bg-gray-800 text-white disabled:bg-gray-300 disabled:text-gray-500"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating images...
                </>
              ) : (
                'Generate Images'
              )}
            </Button>
          </div>
        </div>

        {/* Results Grid */}
        {images.length > 0 && (
          <div className="max-w-6xl mx-auto">
            <h2 className="text-2xl font-semibold text-gray-900 mb-8">Results</h2>
            <div className={`grid gap-8 ${
              images.length === 1 ? 'grid-cols-1 max-w-2xl' :
              images.length === 2 ?'grid-cols-1 md:grid-cols-2' :
              'grid-cols-1 md:grid-cols-2'
            }`}>
              {images.map((image, index) => (
                <div key={index} className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                  {/* Card Header */}
                  <div className="px-6 py-4 border-b border-gray-200">
                    <h3 className="text-base font-semibold text-gray-900">{image.modelName}</h3>
                    <p className="text-sm text-gray-500 mt-0.5 break-all">{image.model}</p>
                  </div>

                  {/* Image Container */}
                  <div className="p-6">
                    <div className="aspect-square bg-gray-50 rounded-md overflow-hidden relative border border-gray-200">
                      {image.loading ? (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="text-center">
                            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3 text-gray-400" />
                            <p className="text-sm text-gray-500">Generating...</p>
                          </div>
                        </div>
                      ) : image.error ? (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="text-center p-6">
                            <p className="text-sm text-red-600">{image.error}</p>
                          </div>
                        </div>
                      ) : image.url ? (
                        <Image
                          src={image.url}
                          alt={`Generated by ${image.modelName}`}
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      ) : null}
                    </div>

{/* View Full Size Link */}
                    {image.url && !image.loading && (
                      <div className="mt-4">
                        <a
                          href={image.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-blue-600 hover:text-blue-700 hover:underline"
                        >
                          View full size →
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {images.length === 0 && !isGenerating && (
          <div className="max-w-2xl mx-auto text-center py-16">
            <div className="w-16 h-16 mx-auto mb-6 rounded-lg bg-gray-100 flex items-center justify-center">
              <svg
                className="w-8 h-8 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No images generated yet</h3>
            <p className="text-gray-600">
              Enter a prompt and select models above to start comparing image quality
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
