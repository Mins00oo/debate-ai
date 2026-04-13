'use client';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { TURN_LENGTH_PRESETS } from '@/lib/models';
import type { TurnLengthPreset } from '@/types/debate';

interface TurnSettingsProps {
  rounds: number;
  turnLength: TurnLengthPreset;
  onRoundsChange: (rounds: number) => void;
  onTurnLengthChange: (preset: TurnLengthPreset) => void;
}

export function TurnSettings({ rounds, turnLength, onRoundsChange, onTurnLengthChange }: TurnSettingsProps) {
  return (
    <div className="space-y-3">
      <label className="text-base font-semibold flex items-center gap-2">
        <span className="text-xl">⚙️</span>
        토론 규칙
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label className="text-sm text-muted-foreground">라운드 수</Label>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={0}
              max={20}
              value={rounds}
              onChange={(e) => onRoundsChange(parseInt(e.target.value) || 0)}
              className="w-20 text-center"
            />
            <span className="text-xs text-muted-foreground">
              {rounds === 0 ? '♾️ 무제한' : `${rounds}라운드`}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-sm text-muted-foreground">발언 길이</Label>
          <Select value={turnLength} onValueChange={(v) => { if (v) onTurnLengthChange(v as TurnLengthPreset); }}>
            <SelectTrigger className="w-full">
              <span className="flex flex-1 text-left">{TURN_LENGTH_PRESETS[turnLength].label}</span>
            </SelectTrigger>
            <SelectContent>
              {Object.entries(TURN_LENGTH_PRESETS).map(([key, preset]) => (
                <SelectItem key={key} value={key}>
                  {preset.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
