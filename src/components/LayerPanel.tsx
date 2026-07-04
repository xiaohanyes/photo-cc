import { useProjectStore } from '@/store/project';

interface Props {
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function LayerPanel({ selectedId, onSelect }: Props) {
  const items = useProjectStore((s) => s.project?.freePlacementItems ?? []);
  const assets = useProjectStore((s) => s.project?.photoAssets ?? []);
  const reorderFreeItems = useProjectStore((s) => s.reorderFreeItems);

  const sorted = items.slice().sort((a, b) => b.zIndex - a.zIndex); // top first

  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const sourceId = e.dataTransfer.getData('text/plain');
    if (!sourceId || sourceId === targetId) return;
    const newOrder = sorted.map((i) => i.id);
    const from = newOrder.indexOf(sourceId);
    const to = newOrder.indexOf(targetId);
    if (from < 0 || to < 0) return;
    newOrder.splice(from, 1);
    newOrder.splice(to, 0, sourceId);
    // newOrder is top→bottom; zIndex assignment: top = highest
    const ordered = newOrder.reverse();
    reorderFreeItems(ordered);
  };

  return (
    <div className="layer-panel">
      <div className="layer-panel-header">
        <h3>图层</h3>
      </div>
      <div className="layer-list">
        {sorted.length === 0 && (
          <div className="layer-empty">无照片</div>
        )}
        {sorted.map((item) => {
          const asset = assets.find((a) => a.id === item.photoAssetId);
          return (
            <div
              key={item.id}
              className={`layer-item ${selectedId === item.id ? 'active' : ''}`}
              draggable
              onDragStart={(e) => handleDragStart(e, item.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handleDrop(e, item.id)}
              onClick={() => onSelect(item.id)}
            >
              {asset && <img src={asset.dataUrl} alt="" className="layer-thumb" />}
              <span className="layer-name">{asset?.fileName ?? '未知'}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
