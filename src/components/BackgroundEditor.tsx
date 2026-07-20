import { useState } from 'react';
import { useProjectStore } from '@/store/project';
import { useT, tn } from '@/i18n';

interface GradientPreset {
  name: string;
  value: string;
}

// 纯 CSS 渐变预设，无需外部资源，截图时 modern-screenshot 能完整捕获
const GRADIENT_PRESETS: GradientPreset[] = [
  { name: '日落', value: 'linear-gradient(135deg, #ff9a9e 0%, #fad0c4 50%, #ffecd2 100%)' },
  { name: '海洋', value: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
  { name: '森林', value: 'linear-gradient(135deg, #d4fc79 0%, #96e6a1 100%)' },
  { name: '薰衣草', value: 'linear-gradient(135deg, #c2e9fb 0%, #a1c4fd 100%)' },
  { name: '蜜桃', value: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)' },
  { name: '薄荷', value: 'linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)' },
  { name: '玫瑰金', value: 'linear-gradient(135deg, #ee9ca7 0%, #ffdde1 100%)' },
  { name: '深紫', value: 'linear-gradient(135deg, #2af598 0%, #009efd 100%)' },
  { name: '暖阳', value: 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)' },
  { name: '星辰', value: 'linear-gradient(135deg, #1e3c72 0%, #2a5298 50%, #7367f0 100%)' },
  { name: '奶茶', value: 'linear-gradient(135deg, #e6d7c7 0%, #d4b5a0 50%, #b8956a 100%)' },
  { name: '极光', value: 'linear-gradient(135deg, #00c6ff 0%, #0072ff 50%, #ad00ff 100%)' },
];

interface Props {
  open: boolean;
  onClose: () => void;
}

export function BackgroundEditor({ open, onClose }: Props) {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const setCustomBackground = useProjectStore((s) => s.setCustomBackground);
  const [tab, setTab] = useState<'color' | 'image'>('color');
  const [colorValue, setColorValue] = useState('#ffffff');

  if (!open || !project) return null;

  const isCustom = project.customBackground !== null;

  const handleColorApply = () => {
    setCustomBackground(colorValue);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCustomBackground(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleReset = () => {
    setCustomBackground(null);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{t('editBackground')}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div className="bg-tabs">
            <button className={tab === 'color' ? 'active' : ''} onClick={() => setTab('color')}>{t('solidColor')}</button>
            <button className={tab === 'image' ? 'active' : ''} onClick={() => setTab('image')}>{t('image')}</button>
          </div>
          {tab === 'color' && (
            <div className="bg-color-section">
              <input
                type="color"
                value={colorValue}
                onChange={(e) => setColorValue(e.target.value)}
              />
              <span className="bg-color-value">{colorValue}</span>
              <button className="btn" onClick={handleColorApply}>{t('apply')}</button>
            </div>
          )}
          {tab === 'color' && (
            <div className="bg-gradient-section">
              <label className="bg-section-label">{t('gradientPresets')}</label>
              <div className="gradient-presets">
                {GRADIENT_PRESETS.map((g) => (
                  <button
                    key={g.name}
                    className="gradient-preset"
                    style={{ background: g.value }}
                    onClick={() => setCustomBackground(g.value)}
                    title={tn(g.name)}
                  />
                ))}
              </div>
            </div>
          )}
          {tab === 'image' && (
            <div className="bg-image-section">
              <label className="btn upload-label">
                {t('uploadBgImage')}
                <input type="file" accept="image/*" onChange={handleImageUpload} hidden />
              </label>
            </div>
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
