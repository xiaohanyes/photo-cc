import { useState } from 'react';
import { useProjectStore } from '@/store/project';
import { useT, tn, type MsgKey } from '@/i18n';
import { SOLID_COLORS, LINEAR_GRADIENTS, MESH_GRADIENTS } from '@/data/backgrounds';

// 六 tab：智能（M3）/ 弥散渐变 / 线性渐变 / 纯色 / 图案（07 票）/ 自定义（07 票）
type BgTab = 'smart' | 'mesh' | 'linear' | 'solid' | 'pattern' | 'custom';

const TABS: { id: BgTab; labelKey: MsgKey }[] = [
  { id: 'smart', labelKey: 'bgTabSmart' },
  { id: 'mesh', labelKey: 'bgTabMesh' },
  { id: 'linear', labelKey: 'bgTabLinear' },
  { id: 'solid', labelKey: 'solidColor' },
  { id: 'pattern', labelKey: 'bgTabPattern' },
  { id: 'custom', labelKey: 'custom' },
];

const PLACEHOLDER_TABS: BgTab[] = ['smart', 'pattern', 'custom'];

interface Props {
  open: boolean;
  onClose: () => void;
}

export function BackgroundEditor({ open, onClose }: Props) {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const setCustomBackground = useProjectStore((s) => s.setCustomBackground);
  const [tab, setTab] = useState<BgTab>('mesh');
  const [colorValue, setColorValue] = useState('#ffffff');

  if (!open || !project) return null;

  const isCustom = project.customBackground !== null;
  const current = project.customBackground;

  const handleReset = () => {
    setCustomBackground(null);
  };

  const gradients = tab === 'mesh' ? MESH_GRADIENTS : tab === 'linear' ? LINEAR_GRADIENTS : null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{t('editBackground')}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div className="bg-tabs">
            {TABS.map(({ id, labelKey }) => (
              <button
                key={id}
                className={tab === id ? 'active' : ''}
                onClick={() => setTab(id)}
              >
                {t(labelKey)}
              </button>
            ))}
          </div>

          {PLACEHOLDER_TABS.includes(tab) && (
            <div className="bg-placeholder">{t('comingSoon')}</div>
          )}

          {gradients && (
            <div className="bg-card-grid">
              {gradients.map((g) => (
                <button
                  key={g.name}
                  className={`bg-card${current === g.value ? ' active' : ''}`}
                  onClick={() => setCustomBackground(g.value)}
                  title={tn(g.name)}
                >
                  <span className="bg-card-swatch" style={{ background: g.value }} />
                  <span className="bg-card-name">{tn(g.name)}</span>
                </button>
              ))}
            </div>
          )}

          {tab === 'solid' && (
            <>
              <div className="bg-swatch-grid">
                {SOLID_COLORS.map((c) => (
                  <button
                    key={c}
                    className={`bg-swatch${current === c ? ' active' : ''}`}
                    style={{ background: c }}
                    onClick={() => setCustomBackground(c)}
                    title={c}
                  />
                ))}
              </div>
              <div className="bg-color-section">
                <input
                  type="color"
                  value={colorValue}
                  onChange={(e) => setColorValue(e.target.value)}
                />
                <span className="bg-color-value">{colorValue}</span>
                <button className="btn" onClick={() => setCustomBackground(colorValue)}>
                  {t('apply')}
                </button>
              </div>
            </>
          )}

          {isCustom && (
            <button className="btn btn-secondary" onClick={handleReset}>
              {t('resetBackground')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
