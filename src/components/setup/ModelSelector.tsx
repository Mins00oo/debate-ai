'use client';

import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SUPPORTED_MODELS, getModelsGroupedByProvider } from '@/lib/models';
import type { Panelist } from '@/types/debate';

interface ModelSelectorProps {
  panelists: Panelist[];
  onChange: (panelists: Panelist[]) => void;
}

const PANELIST_PRESETS = [
  { nickname: '패널 A', color: '#8B5CF6', avatar: '🟣', bgClass: 'bg-violet-100 border-violet-300' },
  { nickname: '패널 B', color: '#10B981', avatar: '🟢', bgClass: 'bg-emerald-100 border-emerald-300' },
  { nickname: '패널 C', color: '#3B82F6', avatar: '🔵', bgClass: 'bg-blue-100 border-blue-300' },
];

function createPanelist(modelId: string, index: number): Panelist {
  const model = SUPPORTED_MODELS.find((m) => m.id === modelId);
  const preset = PANELIST_PRESETS[index] ?? PANELIST_PRESETS[0];
  return {
    id: `panelist-${index}`,
    name: `${preset.nickname} (${model?.name ?? 'Unknown'})`,
    provider: model?.provider ?? 'anthropic',
    model: modelId,
    color: preset.color,
    avatar: preset.avatar,
  };
}

export function ModelSelector({ panelists, onChange }: ModelSelectorProps) {
  const grouped = getModelsGroupedByProvider();

  const handleModelChange = (index: number, modelId: string) => {
    const updated = [...panelists];
    updated[index] = createPanelist(modelId, index);
    onChange(updated);
  };

  const addPanelist = () => {
    if (panelists.length >= 3) return;
    const usedModels = new Set(panelists.map((p) => p.model));
    const available = SUPPORTED_MODELS.find((m) => !usedModels.has(m.id));
    if (!available) return;
    onChange([...panelists, createPanelist(available.id, panelists.length)]);
  };

  const removePanelist = (index: number) => {
    if (panelists.length <= 2) return;
    const updated = panelists.filter((_, i) => i !== index);
    // 인덱스 재정렬
    onChange(updated.map((p, i) => {
      const preset = PANELIST_PRESETS[i];
      const model = SUPPORTED_MODELS.find((m) => m.id === p.model);
      return { ...p, id: `panelist-${i}`, name: `${preset.nickname} (${model?.name ?? 'Unknown'})`, color: preset.color, avatar: preset.avatar };
    }));
  };

  return (
    <div className="space-y-3">
      <label className="text-base font-semibold flex items-center gap-2">
        <span className="text-xl">🤖</span>
        참가자 설정
        <span className="text-xs font-normal text-muted-foreground">({panelists.length}/3)</span>
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {panelists.map((panelist, index) => (
          <div
            key={panelist.id}
            className={`relative rounded-xl border-2 p-4 space-y-2 ${PANELIST_PRESETS[index]?.bgClass ?? ''}`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">
                {PANELIST_PRESETS[index]?.avatar} {PANELIST_PRESETS[index]?.nickname}
              </span>
              {panelists.length > 2 && (
                <button
                  type="button"
                  onClick={() => removePanelist(index)}
                  className="text-xs text-muted-foreground hover:text-destructive transition-colors"
                >
                  ✕ 제거
                </button>
              )}
            </div>
            <Select value={panelist.model} onValueChange={(v) => { if (v) handleModelChange(index, v); }}>
              <SelectTrigger className="bg-white w-full">
                <span className="flex flex-1 text-left truncate">{panelist.name}</span>
              </SelectTrigger>
              <SelectContent>
                {Object.entries(grouped).map(([provider, models]) => (
                  <SelectGroup key={provider}>
                    <SelectLabel>{provider}</SelectLabel>
                    {models.map((model) => (
                      <SelectItem key={model.id} value={model.id}>
                        {model.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}

        {panelists.length < 3 && (
          <button
            type="button"
            onClick={addPanelist}
            className="rounded-xl border-2 border-dashed border-muted-foreground/20 p-4 flex items-center justify-center gap-2 text-muted-foreground hover:border-muted-foreground/40 hover:text-foreground transition-all cursor-pointer min-h-[100px]"
          >
            <span className="text-2xl">+</span>
            <span className="text-sm">패널리스트 추가</span>
          </button>
        )}
      </div>
    </div>
  );
}

export { createPanelist };
