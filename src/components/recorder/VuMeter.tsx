import React from 'react';

export interface VuMeterProps {
  peakL: number;
  peakR: number;
  height?: number;
}

export const VuMeter: React.FC<VuMeterProps> = ({ peakL, peakR, height = 12 }) => {
  const normL = Math.min(100, Math.max(0, peakL * 100));
  const normR = Math.min(100, Math.max(0, peakR * 100));

  const isClippingL = peakL > 0.95;
  const isClippingR = peakR > 0.95;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%' }}>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, color: 'var(--text-muted)' }}>
        <span style={{ width: 12, fontWeight: 700 }}>L</span>
        <div style={{
          flex: 1,
          height,
          backgroundColor: 'var(--waveform-bg)',
          borderRadius: 3,
          overflow: 'hidden',
          position: 'relative',
          border: '1px solid var(--border-subtle)'
        }}>
          <div
            style={{
              width: `${normL}%`,
              height: '100%',
              background: isClippingL
                ? 'linear-gradient(90deg, var(--success) 60%, var(--accent) 85%, var(--danger) 100%)'
                : 'linear-gradient(90deg, var(--success) 70%, var(--accent) 90%)'
            }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, color: 'var(--text-muted)' }}>
        <span style={{ width: 12, fontWeight: 700 }}>R</span>
        <div style={{
          flex: 1,
          height,
          backgroundColor: 'var(--waveform-bg)',
          borderRadius: 3,
          overflow: 'hidden',
          position: 'relative',
          border: '1px solid var(--border-subtle)'
        }}>
          <div
            style={{
              width: `${normR}%`,
              height: '100%',
              background: isClippingR
                ? 'linear-gradient(90deg, var(--success) 60%, var(--accent) 85%, var(--danger) 100%)'
                : 'linear-gradient(90deg, var(--success) 70%, var(--accent) 90%)'
            }}
          />
        </div>
      </div>
    </div>
  );
};
