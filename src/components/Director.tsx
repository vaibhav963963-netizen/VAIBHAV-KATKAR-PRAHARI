import { useState } from 'react';
import { replayLanding } from '@/components/StageHost';
import { setSound, soundSupported } from '@/lib/sound';
import { setStage, useStage } from '@/lib/stageStore';

/** Two quiet controls: see him land again, and sound. */
export function Director() {
  const { stage, phase, sound } = useStage(), [sorry, setSorry] = useState(false);
  if (phase === 'off') return null;
  const toggle = async () => { const ok = soundSupported() && (await setSound(!sound)); if (ok) setStage({ sound: !sound }); else { setSorry(true); setTimeout(() => setSorry(false), 3000); } };
  return (
    <div className="director" role="group" aria-label="Prahari, the guardian">
      <button type="button" disabled={!stage} onClick={replayLanding}>Replay the landing</button>
      <button type="button" aria-pressed={sound} onClick={toggle}>{sorry ? 'Sound is unavailable' : sound ? 'Sound on' : 'Sound off'}</button>
    </div>
  );
}
