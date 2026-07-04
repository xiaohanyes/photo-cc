import { useProjectStore } from '@/store/project';
import type { Layout as LayoutType, GridSlot, FreeformSlot } from '@/types';

interface Props {
  selectedStyleId: string;
}

export function LayoutSelector({ selectedStyleId }: Props) {
  const layouts = useProjectStore((s) => s.layouts);
  const init = useProjectStore((s) => s.init);

  const handleSelect = (layoutId: string) => {
    init(layoutId, selectedStyleId);
  };

  return (
    <div className="layout-selector">
      <h3>选择布局</h3>
      <div className="layout-grid">
        {layouts.map((layout) => (
          <button
            key={layout.id}
            className="layout-item"
            onClick={() => handleSelect(layout.id)}
            title={`${layout.name} (${layout.slotCount}图)`}
          >
            <LayoutThumbnail layout={layout} />
            <span className="layout-name">{layout.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function LayoutThumbnail({ layout }: { layout: LayoutType }) {
  const w = 80;
  const h = layout.aspectRatio[1] > layout.aspectRatio[0]
    ? 80
    : Math.round(80 * layout.aspectRatio[1] / layout.aspectRatio[0]);

  if (layout.type === 'grid') {
    return (
      <svg className="layout-thumb" viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
        {layout.slots.map((s) => {
          const gs = s as GridSlot;
          const cellW = w / layout.cols;
          const cellH = h / layout.rows;
          return (
            <rect
              key={gs.id}
              x={gs.col * cellW + 2}
              y={gs.row * cellH + 2}
              width={gs.colSpan * cellW - 4}
              height={gs.rowSpan * cellH - 4}
              rx={2}
              fill="#d0d5dd"
            />
          );
        })}
      </svg>
    );
  }

  return (
    <svg className="layout-thumb" viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
      {layout.slots.map((s) => {
        const fs = s as FreeformSlot;
        return (
          <rect
            key={fs.id}
            x={fs.x * w / 100 + 1}
            y={fs.y * h / 100 + 1}
            width={fs.width * w / 100 - 2}
            height={fs.height * h / 100 - 2}
            rx={2}
            fill="#d0d5dd"
          />
        );
      })}
    </svg>
  );
}
