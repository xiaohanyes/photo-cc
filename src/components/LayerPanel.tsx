import { useState, useEffect, useCallback } from 'react';
import { useProjectStore } from '@/store/project';
import type { LayerItem, LayerGroup, LayerType } from '@/types/layer';
import { getAllLayerInfos } from '@/types/layer';
import type { FreePlacementItem } from '@/types/freePlacement';
import type { TextOverlay } from '@/types/text';


interface Props {
  selectedId: string | null;
  onSelect: (id: string, layerType: LayerType) => void;
}

export function LayerPanel({ selectedId, onSelect }: Props) {
  const project = useProjectStore((s) => s.project);
  const assets = useProjectStore((s) => s.project?.photoAssets ?? []);
  const groups = useProjectStore((s) => s.project?.groups ?? []);
  const toggleLayerVisibility = useProjectStore((s) => s.toggleLayerVisibility);
  const toggleLayerLock = useProjectStore((s) => s.toggleLayerLock);
  const updateLayerOpacity = useProjectStore((s) => s.updateLayerOpacity);
  const renameLayer = useProjectStore((s) => s.renameLayer);
  const moveLayerToGroup = useProjectStore((s) => s.moveLayerToGroup);
  const createGroup = useProjectStore((s) => s.createGroup);
  const deleteGroup = useProjectStore((s) => s.deleteGroup);
  const toggleGroupExpanded = useProjectStore((s) => s.toggleGroupExpanded);
  const toggleGroupVisibility = useProjectStore((s) => s.toggleGroupVisibility);
  const toggleGroupLock = useProjectStore((s) => s.toggleGroupLock);
  const reorderFreeItems = useProjectStore((s) => s.reorderFreeItems);
  const removeFreeItem = useProjectStore((s) => s.removeFreeItem);
  const removeTextOverlay = useProjectStore((s) => s.removeTextOverlay);
  const reorderGroups = useProjectStore((s) => s.reorderGroups);
  const updateGroupParent = useProjectStore((s) => s.updateGroupParent);
  const moveLayerOrGroup = useProjectStore((s) => s.moveLayerOrGroup);
  const beginTransaction = useProjectStore((s) => s.beginTransaction);
  const endTransaction = useProjectStore((s) => s.endTransaction);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showGroupAssignMenu, setShowGroupAssignMenu] = useState<string | null>(null);

  const [dropTarget, setDropTarget] = useState<{
    targetId: string;
    targetType: 'layer' | 'group';
    position: 'before' | 'inside' | 'after';
  } | null>(null);

  const [draggingItem, setDraggingItem] = useState<{
    id: string;
    type: 'layer' | 'group';
  } | null>(null);

  const hasDescendant = useCallback((group: LayerGroup, targetGroupId: string): boolean => {
    if (group.id === targetGroupId) return true;
    const childGroups = groups.filter((g) => g.groupId === group.id);
    for (const child of childGroups) {
      if (hasDescendant(child, targetGroupId)) return true;
    }
    return false;
  }, [groups]);

  const canDropIntoGroup = useCallback((sourceGroupId: string, targetGroupId: string): boolean => {
    const sourceGroup = groups.find((g) => g.id === sourceGroupId);
    if (!sourceGroup) return false;
    return !hasDescendant(sourceGroup, targetGroupId);
  }, [groups, hasDescendant]);

  const handleDragEnd = useCallback(() => {
    setDropTarget(null);
    setDraggingItem(null);
  }, []);

  useEffect(() => {
    if (selectedId && !selectedIds.includes(selectedId)) {
      setSelectedIds([selectedId]);
    }
  }, [selectedId]);

  const layers = project ? getAllLayerInfos(project) : [];

  // Get all children (groups + layers) at a level, sorted by zIndex descending
  // (top of panel = highest zIndex = front of canvas)
  const getChildren = useCallback((parentGroupId?: string): LayerItem[] => {
    const childGroups = groups.filter((g) => g.groupId === parentGroupId);
    const childLayers = layers.filter((l) => l.groupId === parentGroupId);
    return [...childGroups, ...childLayers].sort((a, b) => b.zIndex - a.zIndex);
  }, [groups, layers]);

  const selectedLayer = layers.find((l) => l.id === selectedIds[0]) || null;

  /**
   * 处理选择事件。单击单选、ctrl+单击 多选或反选
   */
  const handleSelect = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (e.ctrlKey || e.metaKey) {
      setSelectedIds((prev) =>
        prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
      );
    } else {
      setSelectedIds([id]);
      const layer = layers.find((l) => l.id === id);
      if (layer) {
        onSelect(id, layer.layerType);
      }
    }
  };

  const handleVisibilityClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (selectedIds.length > 0 && selectedIds.includes(id)) {
      //TODO 批量调整可见性以谁做基准？
      const firstLayer = layers.find((l) => l.id === selectedIds[0]);
      if (firstLayer) {
        const targetVisible = !firstLayer.visible;
        selectedIds.forEach((selectedId) => {
          const layer = layers.find((l) => l.id === selectedId);
          if (layer && layer.visible !== targetVisible) {
            toggleLayerVisibility(layer.id);
          }
        });
      }
    } else {
      toggleLayerVisibility(id);
    }
  };

  const handleLockClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (selectedIds.length > 0 && selectedIds.includes(id)) {
      const firstLayer = layers.find((l) => l.id === selectedIds[0]);
      if (firstLayer) {
        const targetLocked = !firstLayer.locked;
        selectedIds.forEach((selectedId) => {
          const layer = layers.find((l) => l.id === selectedId);
          if (layer && layer.locked !== targetLocked) {
            toggleLayerLock(layer.id);
          }
        });
      }
    } else {
      toggleLayerLock(id);
    }
  };

  const handleOpacityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    const opacity = parseFloat(e.target.value);
    if (selectedIds.length > 0) {
      selectedIds.forEach((selectedId) => {
        updateLayerOpacity(selectedId, opacity);
      });
    }
  };

  const handleNameDoubleClick = (e: React.MouseEvent, id: string, name: string) => {
    e.stopPropagation();
    setRenamingId(id);
    setRenameValue(name);
  };

  const handleRenameBlur = () => {
    if (renamingId && renameValue.trim()) {
      renameLayer(renamingId, renameValue.trim());
    }
    setRenamingId(null);
    setRenameValue('');
  };

  const handleRenameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleRenameBlur();
    } else if (e.key === 'Escape') {
      setRenamingId(null);
      setRenameValue('');
    }
  };

  const handleDelete = (e: React.MouseEvent, layer: LayerItem) => {
    e.stopPropagation();
    if (layer.layerType === 'photo') {
      removeFreeItem(layer.id);
    } else {
      removeTextOverlay(layer.id);
    }
    setSelectedIds((prev) => prev.filter((i) => i !== layer.id));
  };

  const handleGroupAssignClick = (e: React.MouseEvent, layerId: string) => {
    e.stopPropagation();
    setShowGroupAssignMenu(showGroupAssignMenu === layerId ? null : layerId);
  };

  const handleAddToGroup = (e: React.MouseEvent, layerId: string, groupId: string | undefined) => {
    e.stopPropagation();
    moveLayerToGroup(layerId, groupId || '');
    setShowGroupAssignMenu(null);
  };

  const handleCreateGroup = () => {
    if (newGroupName.trim()) {
      const newGroupId = createGroup(newGroupName.trim());
      if (selectedIds.length > 0) {
        selectedIds.forEach((id) => {
          moveLayerToGroup(id, newGroupId);
        });
      }
      setNewGroupName('');
      setShowCreateGroup(false);
    }
  };

  const handleDragStart = (e: React.DragEvent, id: string, itemType: 'layer' | 'group') => {
    e.dataTransfer.setData('application/json', JSON.stringify({ id, type: itemType }));
    e.dataTransfer.effectAllowed = 'move';
    setDraggingItem({ id, type: itemType });
  };

  const handleDragOver = (e: React.DragEvent, targetId: string, targetType: 'layer' | 'group') => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';

    if (!draggingItem) {
      setDropTarget(null);
      return;
    }

    const { id: sourceId, type: sourceType } = draggingItem;

    if (sourceId === targetId) {
      setDropTarget(null);
      return;
    }

    // Cycle prevention: a group cannot be dropped onto its own descendant
    if (sourceType === 'group') {
      if (targetType === 'group') {
        if (!canDropIntoGroup(sourceId, targetId)) {
          setDropTarget(null);
          return;
        }
      } else {
        // target is a layer — reject if the layer's group is a descendant of the source
        const targetLayer = layers.find((l) => l.id === targetId);
        if (targetLayer?.groupId && !canDropIntoGroup(sourceId, targetLayer.groupId)) {
          setDropTarget(null);
          return;
        }
      }
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const height = rect.height;
    const ratio = y / height;

    let position: 'before' | 'inside' | 'after' = 'before';

    if (targetType === 'group') {
      if (ratio < 1 / 3) {
        position = 'before';
      } else if (ratio < 2 / 3) {
        position = 'inside';
      } else {
        position = 'after';
      }
    } else {
      position = ratio < 0.5 ? 'before' : 'after';
    }

    setDropTarget({ targetId, targetType, position });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    try {
      if (!draggingItem || !dropTarget) {
        return;
      }

      const { id: sourceId, type: sourceType } = draggingItem;
      const { targetId, targetType, position } = dropTarget;

      if (sourceId === targetId) {
        return;
      }

      if (sourceType === 'group' && targetType === 'group' && position === 'inside') {
        if (!canDropIntoGroup(sourceId, targetId)) return;
      }

      moveLayerOrGroup(sourceId, sourceType, targetId, targetType, position);
    } catch (error) {
      console.error('Drop error:', error);
    } finally {
      setDropTarget(null);
      setDraggingItem(null);
    }
  };

  const renderLayerItem = (layer: LayerItem, depth: number = 0) => {
    const isSelected = selectedIds.includes(layer.id);
    const asset = layer.layerType === 'photo' ? assets.find((a) => a.id === (layer as FreePlacementItem)?.photoAssetId) : null;
    const isRenaming = renamingId === layer.id;
    const isAssignMenuOpen = showGroupAssignMenu === layer.id;
    const isDropTarget = dropTarget?.targetId === layer.id && dropTarget?.targetType === 'layer';
    const showHighlightBefore = isDropTarget && dropTarget.position === 'before';
    const showHighlightAfter = isDropTarget && dropTarget.position === 'after';

    return (
      <div key={layer.id}
          onDragStart={(e) => handleDragStart(e, layer.id, 'layer')}
          onDragOver={(e) => handleDragOver(e, layer.id, 'layer')}
          onDragEnd={handleDragEnd}
          onDrop={handleDrop}
          >
        {showHighlightBefore && <div className="layer-highlight-line" style={{ marginLeft: `${depth * 0.6}rem` }} />}
        <div
          className={`layer-item ${isSelected ? 'active' : ''} ${layer.locked ? 'locked' : ''}`}
          draggable={!isRenaming}
          onClick={(e) => handleSelect(e, layer.id)}
          style={{ paddingLeft: `${0.5 + depth * 0.6}rem` }}
        >
        <div className="layer-item-left">
          <div className="layer-checkbox">
            {isSelected && <div className="layer-checkbox-checked" />}
          </div>
          <button
            className={`layer-visibility ${layer.visible ? '' : 'hidden'}`}
            onClick={(e) => handleVisibilityClick(e, layer.id)}
            title={layer.visible ? '隐藏图层' : '显示图层'}
          >
            {layer.visible ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.5 18.5 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
                <path d="M12 12l4-4" />
              </svg>
            )}
          </button>
          <button
            className={`layer-lock ${layer.locked ? '' : 'unlocked'}`}
            onClick={(e) => handleLockClick(e, layer.id)}
            title={layer.locked ? '解锁图层' : '锁定图层'}
          >
            {layer.locked ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0110 0v4" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 019.9-1" />
                <path d="M12 15h.01" />
              </svg>
            )}
          </button>
        </div>

        <div className="layer-item-thumb">
          {layer.layerType === 'photo' && asset && (
            <img src={asset.dataUrl} alt="" className="layer-thumb" draggable={false} />
          )}
          {layer.layerType === 'text' && (
            <div className="layer-text-icon">
              {(layer as TextOverlay)?.type === 'label' ? '🏷' : '📝'}
            </div>
          )}
        </div>

        <div className="layer-item-info">
          {isRenaming ? (
            <input
              type="text"
              className="layer-rename-input"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onBlur={handleRenameBlur}
              onKeyDown={handleRenameKeyDown}
              autoFocus
            />
          ) : (
            <span className={`layer-name ${!layer.visible ? 'dimmed' : ''}`} onDoubleClick={(e) => handleNameDoubleClick(e, layer.id, layer.name)}>
              {layer.name || (layer.layerType === 'photo' ? '照片' : '文本')}
            </span>
          )}
        </div>

        <div className="layer-item-actions">
          <button
            className="layer-group-btn"
            onClick={(e) => handleGroupAssignClick(e, layer.id)}
            title="分配到分组"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 7v6h6" />
              <path d="M21 17a9 9 0 00-9-9 9 9 0 00-6 2.3L3 13" />
            </svg>
          </button>
          <button
            className="layer-delete-btn"
            onClick={(e) => handleDelete(e, layer)}
            title="删除图层"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            </svg>
          </button>
        </div>

        {isAssignMenuOpen && (
          <div className="layer-group-menu">
            <button className="layer-group-option" onClick={(e) => handleAddToGroup(e, layer.id, undefined)}>取消分组</button>
            {groups.map((group) => (
              <button
                key={group.id}
                className={`layer-group-option ${layer.groupId === group.id ? 'selected' : ''}`}
                onClick={(e) => handleAddToGroup(e, layer.id, group.id)}
              >
                {group.name}
              </button>
            ))}
          </div>
        )}
        </div>
        {showHighlightAfter && <div className="layer-highlight-line" style={{ marginLeft: `${depth * 0.6}rem` }} />}
      </div>
    );
  };

  const renderGroup = (group: LayerGroup, depth: number = 0) => {
    const children = getChildren(group.id);
    const isDropTarget = dropTarget?.targetId === group.id && dropTarget?.targetType === 'group';
    const showHighlightBefore = isDropTarget && dropTarget.position === 'before';
    const showHighlightAfter = isDropTarget && dropTarget.position === 'after';
    const showHighlightInside = isDropTarget && dropTarget.position === 'inside';

    return (
      <div key={group.id}
        className={`layer-group ${showHighlightInside ? 'highlight-inside' : ''}`}>
        {showHighlightBefore && <div className="layer-highlight-line" style={{ marginLeft: `${depth * 0.6}rem` }} />}
        <div
          className={`layer-group-header ${group.expanded ? 'expanded' : ''} ${showHighlightInside ? 'highlight-inside' : ''}`}
          onClick={() => toggleGroupExpanded(group.id)}
          draggable
          onDragStart={(e) => handleDragStart(e, group.id, 'group')}
          onDragOver={(e) => handleDragOver(e, group.id, 'group')}
          onDragEnd={handleDragEnd}
          onDrop={handleDrop}
          style={{ paddingLeft: `${0.5 + depth * 0.6}rem` }}
        >
          <button className="layer-group-expand" onClick={(e) => e.stopPropagation()}>
            {group.expanded ? (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 9l6 6 6-6" />
              </svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 18l6-6-6-6" />
              </svg>
            )}
          </button>
          <button
            className={`layer-group-visibility ${group.visible ? '' : 'hidden'}`}
            onClick={(e) => {
              e.stopPropagation();
              toggleGroupVisibility(group.id);
            }}
            title={group.visible ? '隐藏分组' : '显示分组'}
          >
            {group.visible ? (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.5 18.5 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
                <path d="M12 12l4-4" />
              </svg>
            )}
          </button>
          <button
            className={`layer-group-lock ${group.locked ? '' : 'unlocked'}`}
            onClick={(e) => {
              e.stopPropagation();
              toggleGroupLock(group.id);
            }}
            title={group.locked ? '解锁分组' : '锁定分组'}
          >
            {group.locked ? (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0110 0v4" />
              </svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 019.9-1" />
              </svg>
            )}
          </button>
          <span className="layer-group-name">{group.name}</span>
          <button
            className="layer-group-delete"
            onClick={(e) => {
              e.stopPropagation();
              deleteGroup(group.id);
            }}
            title="删除分组"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18" />
              <path d="M6 6l12 12" />
            </svg>
          </button>
        </div>
        {group.expanded && (
          <div className="layer-group-content">
            {children.map((child) =>
              child.layerType === 'group'
                ? renderGroup(child as LayerGroup, depth + 1)
                : renderLayerItem(child, depth + 1),
            )}
          </div>
        )}
        {showHighlightAfter && <div className="layer-highlight-line" style={{ marginLeft: `${depth * 0.6}rem` }} />}
      </div>
    );
  };

  const rootChildren = getChildren(undefined);

  return (
    <div className="layer-panel">
      <div className="layer-panel-header">
        <h3>图层</h3>
        <div className="layer-panel-actions">
          <button
            className="layer-add-group"
            onClick={() => {
              setNewGroupName('');
              setShowCreateGroup(!showCreateGroup);
            }}
            title="创建分组"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </div>
      </div>

      {showCreateGroup && (
        <div className="layer-add-group-form">
          <input
            type="text"
            className="layer-group-input"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            placeholder="输入分组名称"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreateGroup();
              if (e.key === 'Escape') setShowCreateGroup(false);
            }}
          />
          <button className="layer-group-create" onClick={handleCreateGroup}>创建</button>
          <button className="layer-group-cancel" onClick={() => setShowCreateGroup(false)}>取消</button>
        </div>
      )}

      {(selectedIds.length > 0) && (
        <div className="layer-toolbar">
          <div className="layer-toolbar-row">
            <span className="layer-toolbar-label">不透明度:</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={selectedLayer?.opacity ?? 1}
              onChange={handleOpacityChange}
              onPointerDown={() => beginTransaction()}
              onPointerUp={() => endTransaction()}
              className="layer-toolbar-opacity-slider"
            />
            <span className="layer-toolbar-value">{Math.round((selectedLayer?.opacity ?? 1) * 100)}%</span>
          </div>
          {selectedIds.length > 0 && (
            <div className="layer-toolbar-row">
              <span className="layer-toolbar-label">已选 {selectedIds.length} 个</span>
              <button
                className="layer-footer-btn"
                onClick={() => {
                  const firstLayer = layers.find((l) => l.id === selectedIds[0]);
                  if (firstLayer) {
                    const targetVisible = !firstLayer.visible;
                    selectedIds.forEach((id) => {
                      const layer = layers.find((l) => l.id === id);
                      if (layer && layer.visible !== targetVisible) {
                        toggleLayerVisibility(layer.id);
                      }
                    });
                  }
                }}
              >
                切换可见性
              </button>
              <button
                className="layer-footer-btn"
                onClick={() => {
                  const firstLayer = layers.find((l) => l.id === selectedIds[0]);
                  if (firstLayer) {
                    const targetLocked = !firstLayer.locked;
                    selectedIds.forEach((id) => {
                      const layer = layers.find((l) => l.id === id);
                      if (layer && layer.locked !== targetLocked) {
                        toggleLayerLock(layer.id);
                      }
                    });
                  }
                }}
              >
                切换锁定
              </button>
            </div>
          )}
        </div>
      )}

      <div
        className="layer-list"
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
        }}
        onDrop={handleDrop}
      >
        {layers.length === 0 ? (
          <div className="layer-empty">无图层</div>
        ) : (
          <>
            {rootChildren.map((child) =>
              child.layerType === 'group'
                ? renderGroup(child as LayerGroup)
                : renderLayerItem(child),
            )}
          </>
        )}
      </div>
    </div>
  );
}
