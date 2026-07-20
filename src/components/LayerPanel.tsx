import { useProjectStore } from '@/store/project';
import { useT } from '@/i18n';

/** port 03: layer kinds shown in the panel — maps back to App's Selection kinds. */
export type LayerKind = 'photo' | 'text';

interface Props {
  selectedId: string | null;
  onSelect: (id: string, kind: LayerKind) => void;
}

/**
 * port 03: unified layer panel — photos (FreePlacementItem) and text overlays
 * share one zIndex-sorted list; drag to reorder across kinds, click to select
 * (two-way sync with canvas selection via App state).
 */
export function LayerPanel({ selectedId, onSelect }: Props) {
  const t = useT();
  const items = useProjectStore((s) => s.project?.freePlacementItems ?? []);
  const overlays = useProjectStore((s) => s.project?.textOverlays ?? []);
  const assets = useProjectStore((s) => s.project?.photoAssets ?? []);
  const reorderLayers = useProjectStore((s) => s.reorderLayers);

  type Row = { id: string; kind: LayerKind; zIndex: number; name: string; thumbUrl?: string };
  const rows: Row[] = [
    ...items.map((item): Row => {
      const asset = assets.find((a) => a.id === item.photoAssetId);
      return {
        id: item.id,
        kind: 'photo',
        zIndex: item.zIndex,
        name: asset?.fileName ?? t('unknown'),
        thumbUrl: asset?.dataUrl,
      };
    }),
    ...overlays.map((o): Row => ({
      id: o.id,
      kind: 'text',
      zIndex: o.zIndex,
      name: o.content.trim() || t('textLayer'),
    })),
  ].sort((a, b) => b.zIndex - a.zIndex); // top first

  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const sourceId = e.dataTransfer.getData('text/plain');
    if (!sourceId || sourceId === targetId) return;
    const newOrder = rows.map((r) => r.id);
    const from = newOrder.indexOf(sourceId);
    const to = newOrder.indexOf(targetId);
    if (from < 0 || to < 0) return;
    newOrder.splice(from, 1);
    newOrder.splice(to, 0, sourceId);
    // newOrder is top→bottom; reorderLayers wants bottom→top (zIndex ascending)
    reorderLayers(newOrder.reverse());
  };

  return (
    <div className="layer-panel">
      <div className="layer-panel-header">
        <h3>{t('layers')}</h3>
      </div>
      <div className="layer-list">
        {rows.length === 0 && (
          <div className="layer-empty">{t('layersEmpty')}</div>
        )}
        {rows.map((row) => (
          <div
            key={row.id}
            className={`layer-item ${selectedId === row.id ? 'active' : ''}`}
            draggable
            onDragStart={(e) => handleDragStart(e, row.id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => handleDrop(e, row.id)}
            onClick={() => onSelect(row.id, row.kind)}
          >
            {row.kind === 'photo' ? (
              row.thumbUrl && <img src={row.thumbUrl} alt="" className="layer-thumb" />
            ) : (
              <span className="layer-text-icon" aria-hidden>T</span>
            )}
            <span className="layer-name">{row.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
