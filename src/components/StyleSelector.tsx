import { useProjectStore } from '@/store/project';
import { useT, tn } from '@/i18n';
import type { StyleTheme } from '@/types';

interface Props {
  selectedId: string;
  onSelect: (id: string) => void;
}

export function StyleSelector({ selectedId, onSelect }: Props) {
  const t = useT();
  const styles = useProjectStore((s) => s.styles);

  return (
    <div className="style-selector">
      <h3>{t('chooseStyle')}</h3>
      <div className="style-grid">
        {styles.map((style) => (
          <button
            key={style.id}
            className={`style-item ${selectedId === style.id ? 'active' : ''}`}
            onClick={() => onSelect(style.id)}
            style={styleItemBackground(style)}
          >
            <span className="style-name" style={{ color: style.colorScheme.primary }}>
              {tn(style.name)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function styleItemBackground(style: StyleTheme): React.CSSProperties {
  if (style.background.type === 'gradient') {
    return { background: style.background.value, borderColor: style.colorScheme.accent };
  }
  return {
    background: style.background.value,
    borderColor: style.slotBorder.width > 0 ? style.slotBorder.color : style.colorScheme.accent,
  };
}
