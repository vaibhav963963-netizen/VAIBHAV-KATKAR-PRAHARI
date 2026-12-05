import { useState } from 'react';
import { replayLanding } from '@/components/StageHost';
import { setSound, soundSupported } from '@/lib/sound';
import { setStage, useStage } from '@/lib/stageStore';

function Sound() {
  const { sound } = useStage(), [sorry, setSorry] = useState(false);
  const toggle = async () => { const ok = soundSupported() && (await setSound(!sound)); if (ok) setStage({ sound: !sound }); else { setSorry(true); setTimeout(() => setSorry(false), 3000); } };
  return <button type="button" aria-pressed={sound} onClick={toggle}>{sorry ? 'Sound is unavailable' : sound ? 'Sound on' : 'Sound off'}</button>;
}

/** Two quiet controls: see him land again, and sound. */
export function Director() {
  const { stage, phase } = useStage();
  if (phase === 'off') return null;
  return (
    <div className="director" role="group" aria-label="Prahari, the guardian">
      <button type="button" disabled={!stage} onClick={replayLanding}>Replay the landing</button>
      <Sound />
    </div>
  );
}

/** The same sound switch, within reach while the laser works in Skills and Works. */
export const SceneSound = () => (useStage().phase === 'off' ? null : <div className="director scene-sound"><Sound /></div>);
