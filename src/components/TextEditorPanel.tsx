import { useProjectStore } from '@/store/project';
import { useT, tn } from '@/i18n';
import type { TextOverlay, TextStyle } from '@/types';

const FONT_FAMILIES = [
  'PingFang SC, Microsoft YaHei, sans-serif',
  'SimSun, serif',
  'KaiTi, serif',
  'Georgia, serif',
  'Helvetica Neue, Arial, sans-serif',
  // 免费商用中文手写体（Google Fonts 加载）
  'ZCOOL KuaiLe, sans-serif',      // 站酷快乐体 — 可爱卡通
  'ZCOOL XiaoWei, serif',          // 站酷小薇 — 文艺细瘦
  'Ma Shan Zheng, cursive',        // 马善政 — 毛笔楷书
  'Long Cang, cursive',             // 龙藏 — 行书手写
  'Liu Jian Mao Cao, cursive',     // 刘建毛草 — 草书
];

const FONT_LABELS: Record<string, string> = {
  'PingFang SC, Microsoft YaHei, sans-serif': '苹方',
  'SimSun, serif': '宋体',
  'KaiTi, serif': '楷体',
  'Georgia, serif': 'Georgia',
  'Helvetica Neue, Arial, sans-serif': 'Helvetica',
  'ZCOOL KuaiLe, sans-serif': '快乐体',
  'ZCOOL XiaoWei, serif': '小薇',
  'Ma Shan Zheng, cursive': '马善政',
  'Long Cang, cursive': '龙藏',
  'Liu Jian Mao Cao, cursive': '毛草',
};

interface Props {
  overlayId: string | null;
  onClose: () => void;
}

export function TextEditorPanel({ overlayId, onClose }: Props) {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const updateTextOverlay = useProjectStore((s) => s.updateTextOverlay);
  const removeTextOverlay = useProjectStore((s) => s.removeTextOverlay);

  const overlay = project?.textOverlays.find((o) => o.id === overlayId) ?? null;

  if (!overlay) return null;

  const s = overlay.style;

  const handleChange = (patch: Partial<TextOverlay>) => {
    updateTextOverlay(overlay.id, patch);
  };

  const handleStyleChange = (patch: Partial<TextStyle>) => {
    updateTextOverlay(overlay.id, { style: patch } as Partial<TextOverlay>);
  };

  return (
    <div className="text-editor-panel">
      <div className="text-editor-panel-header">
        <h3>{t('textProps')}</h3>
        <button className="panel-close" onClick={onClose}>×</button>
      </div>
      <div className="text-editor-panel-body">
        <textarea
          className="text-content-input"
          value={overlay.content}
          onChange={(e) => handleChange({ content: e.target.value })}
          rows={3}
        />

        <div className="panel-field">
          <label>{t('font')}</label>
          <select value={s.fontFamily} onChange={(e) => handleStyleChange({ fontFamily: e.target.value })}>
            {FONT_FAMILIES.map((f) => (
              <option key={f} value={f}>{FONT_LABELS[f] ? tn(FONT_LABELS[f]) : f.split(',')[0]}</option>
            ))}
          </select>
        </div>

        <div className="panel-row-3">
          <div className="panel-field">
            <label>{t('fontSize')}</label>
            <input type="number" min={8} max={200} value={s.fontSize}
              onChange={(e) => handleStyleChange({ fontSize: Number(e.target.value) })} />
          </div>
          <div className="panel-field">
            <label>{t('fontWeight')}</label>
            <select value={s.fontWeight} onChange={(e) => handleStyleChange({ fontWeight: Number(e.target.value) })}>
              <option value={400}>{t('weightRegular')}</option>
              <option value={700}>{t('weightBold')}</option>
              <option value={900}>{t('weightBlack')}</option>
            </select>
          </div>
          <div className="panel-field">
            <label>{t('align')}</label>
            <select value={s.textAlign}
              onChange={(e) => handleStyleChange({ textAlign: e.target.value as TextStyle['textAlign'] })}>
              <option value="left">{t('alignLeft')}</option>
              <option value="center">{t('alignCenter')}</option>
              <option value="right">{t('alignRight')}</option>
            </select>
          </div>
        </div>

        <div className="panel-field">
          <label>{t('textColor')}</label>
          <input type="color" value={s.color} onChange={(e) => handleStyleChange({ color: e.target.value })} />
        </div>

        <div className="panel-row-2">
          <div className="panel-field">
            <label>{t('strokeColor')}</label>
            <input type="color" value={s.strokeColor} onChange={(e) => handleStyleChange({ strokeColor: e.target.value })} />
          </div>
          <div className="panel-field">
            <label>{t('strokeWidth')}</label>
            <input type="number" min={0} max={10} value={s.strokeWidth}
              onChange={(e) => handleStyleChange({ strokeWidth: Number(e.target.value) })} />
          </div>
        </div>

        <div className="panel-field">
          <label>{t('bgColor')}</label>
          <input type="color" value={s.backgroundColor === 'transparent' ? '#ffffff' : s.backgroundColor}
            onChange={(e) => handleStyleChange({ backgroundColor: e.target.value })} />
          <button className="btn-link" onClick={() => handleStyleChange({ backgroundColor: 'transparent' })}>
            {t('clearBackground')}
          </button>
        </div>

        <div className="panel-field">
          <label>{t('artPresets')}</label>
          <div className="art-presets">
            {ART_PRESETS.map((p) => (
              <button key={p.id} className="art-preset-btn" onClick={() => handleStyleChange(p.style)} title={tn(p.name)}>
                {tn(p.label)}
              </button>
            ))}
          </div>
        </div>

        <div className="panel-field">
          <label>{t('textShadow')}</label>
          <div className="panel-row-2">
            <input type="color"
              value={s.shadow ? normalizeColor(s.shadow.color) : '#000000'}
              onChange={(e) => handleStyleChange({ shadow: { offsetX: 0, offsetY: 2, blur: 4, spread: 0, color: e.target.value } })}
            />
            <button className="btn-link" onClick={() => handleStyleChange({ shadow: null })}>{t('clear')}</button>
          </div>
          {s.shadow && (
            <div className="panel-row-3">
              <div className="panel-field">
                <label>X</label>
                <input type="number" value={s.shadow.offsetX}
                  onChange={(e) => handleStyleChange({ shadow: { ...s.shadow!, offsetX: Number(e.target.value) } })} />
              </div>
              <div className="panel-field">
                <label>Y</label>
                <input type="number" value={s.shadow.offsetY}
                  onChange={(e) => handleStyleChange({ shadow: { ...s.shadow!, offsetY: Number(e.target.value) } })} />
              </div>
              <div className="panel-field">
                <label>{t('blur')}</label>
                <input type="number" min={0} value={s.shadow.blur}
                  onChange={(e) => handleStyleChange({ shadow: { ...s.shadow!, blur: Number(e.target.value) } })} />
              </div>
            </div>
          )}
        </div>

        <button className="btn btn-danger" onClick={() => { removeTextOverlay(overlay.id); onClose(); }}>
          {t('deleteText')}
        </button>
      </div>
    </div>
  );
}

interface ArtPreset {
  id: string;
  name: string;
  label: string;
  style: Partial<TextStyle>;
}

const ART_PRESETS: ArtPreset[] = [
  {
    id: 'neon',
    name: '霓虹发光',
    label: '霓虹',
    style: {
      color: '#ffffff',
      strokeColor: 'transparent',
      strokeWidth: 0,
      shadow: { offsetX: 0, offsetY: 0, blur: 12, spread: 2, color: '#00ffff' },
      backgroundColor: 'transparent',
    },
  },
  {
    id: 'retro-shadow',
    name: '复古阴影',
    label: '复古',
    style: {
      color: '#ffeb3b',
      strokeColor: '#d32f2f',
      strokeWidth: 2,
      shadow: { offsetX: 4, offsetY: 4, blur: 0, spread: 0, color: '#5d4037' },
      backgroundColor: 'transparent',
    },
  },
  {
    id: 'stroke-3d',
    name: '立体描边',
    label: '立体',
    style: {
      color: '#ffffff',
      strokeColor: '#000000',
      strokeWidth: 3,
      shadow: { offsetX: 3, offsetY: 3, blur: 0, spread: 0, color: '#000000' },
      backgroundColor: 'transparent',
    },
  },
  {
    id: 'fire',
    name: '火焰字',
    label: '火焰',
    style: {
      color: '#ffeb3b',
      strokeColor: '#d84315',
      strokeWidth: 1,
      shadow: { offsetX: 0, offsetY: 0, blur: 20, spread: 3, color: '#ff5722' },
      backgroundColor: 'transparent',
    },
  },
  {
    id: 'ice',
    name: '冰晶字',
    label: '冰晶',
    style: {
      color: '#e3f2fd',
      strokeColor: '#0277bd',
      strokeWidth: 1,
      shadow: { offsetX: 0, offsetY: 0, blur: 16, spread: 2, color: '#4fc3f7' },
      backgroundColor: 'transparent',
    },
  },
  {
    id: 'bold-black',
    name: '粗黑标题',
    label: '粗黑',
    style: {
      color: '#ffffff',
      strokeColor: '#000000',
      strokeWidth: 4,
      shadow: { offsetX: 0, offsetY: 4, blur: 8, spread: 0, color: 'rgba(0,0,0,0.3)' },
      backgroundColor: 'transparent',
      fontWeight: 900,
    },
  },
];

function normalizeColor(c: string): string {
  if (c.startsWith('#')) return c;
  return '#000000';
}
