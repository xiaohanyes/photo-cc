import { useRef, useCallback, useState, useEffect } from 'react';
import { useProjectStore } from '@/store/project';
import type { ProjectMode } from '@/types';

export function PhotoPanel({
  mode,
  onAddToCanvas,
}: {
  mode: ProjectMode;
  onAddToCanvas?: (assetId: string) => void;
}) {
  const photoAssets = useProjectStore((s) => s.project?.photoAssets ?? []);
  const freeItems = useProjectStore((s) => s.project?.freePlacementItems ?? []);
  const slots = useProjectStore((s) => s.project?.slots ?? []);
  const addPhotoAsset = useProjectStore((s) => s.addPhotoAsset);
  const deletePhotoAsset = useProjectStore((s) => s.deletePhotoAsset);
  const scatterAllPhotos = useProjectStore((s) => s.scatterAllPhotos);
  const hasPhotos = photoAssets.length > 0;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Collect IDs of photos currently in use on the canvas
  const usedIds = new Set<string>();
  for (const item of freeItems) usedIds.add(item.photoAssetId);
  for (const s of slots) { if (s.photoAssetId) usedIds.add(s.photoAssetId); }

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files) return;
      for (const file of files) {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const id = crypto.randomUUID();
            addPhotoAsset({
              id,
              dataUrl: reader.result as string,
              width: img.width,
              height: img.height,
              fileName: file.name,
              fileSize: file.size,
            });
          };
          img.src = reader.result as string;
        };
        reader.readAsDataURL(file);
      }
    },
    [addPhotoAsset],
  );

  const handleUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      handleFiles(e.target.files);
      e.target.value = '';
    },
    [handleFiles],
  );

  const handleDragStart = useCallback(
    (e: React.DragEvent, assetId: string) => {
      e.dataTransfer.setData('text/plain', assetId);
      e.dataTransfer.effectAllowed = 'copy';
    },
    [],
  );

  const handleWindowDrop = useCallback(
    (e: DragEvent) => {
      // Only handle file drops (assetId drops are handled by canvas slots)
      if (e.dataTransfer?.types.includes('Files')) {
        e.preventDefault();
        setDragOver(false);
        handleFiles(e.dataTransfer.files);
      }
    },
    [handleFiles],
  );

  const handleWindowDragOver = useCallback((e: DragEvent) => {
    if (e.dataTransfer?.types.includes('Files')) {
      e.preventDefault();
      setDragOver(true);
    }
  }, []);

  const handleWindowDragLeave = useCallback((e: DragEvent) => {
    if (e.relatedTarget === null) setDragOver(false);
  }, []);

  // Attach window listeners (mounted once)
  useEffect(() => {
    window.addEventListener('drop', handleWindowDrop);
    window.addEventListener('dragover', handleWindowDragOver);
    window.addEventListener('dragleave', handleWindowDragLeave);
    return () => {
      window.removeEventListener('drop', handleWindowDrop);
      window.removeEventListener('dragover', handleWindowDragOver);
      window.removeEventListener('dragleave', handleWindowDragLeave);
    };
  }, [handleWindowDrop, handleWindowDragOver, handleWindowDragLeave]);

  return (
    <div className="photo-panel">
      <h3>照片素材</h3>
      <button className="upload-btn" onClick={() => fileInputRef.current?.click()}>
        上传照片
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleUpload}
        hidden
      />
      {hasPhotos && mode === 'free' &&  (
        <button className="scatter-btn" onClick={scatterAllPhotos} title="把所有照片散落到画布">
          一键散落
        </button>
      )}
      <div className="photo-list">
        {photoAssets.map((asset) => {
          const inUse = usedIds.has(asset.id);
          return (
          <div
            key={asset.id}
            className="photo-thumb"
            draggable
            onDragStart={(e) => handleDragStart(e, asset.id)}
            onClick={() => onAddToCanvas?.(asset.id)}
            onMouseEnter={() => setHoveredId(asset.id)}
            onMouseLeave={() => setHoveredId(null)}
            title={inUse ? '已在画布中使用' : '拖到画布或点击添加到中心'}
          >
            <img src={asset.dataUrl} alt={asset.fileName} draggable={false} />
            {!inUse && hoveredId === asset.id && (
              <button
                className="photo-delete-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  deletePhotoAsset(asset.id);
                  setHoveredId(null);
                }}
                title="删除照片"
              >
                &times;
              </button>
            )}
          </div>
          );
        })}
      </div>
      {dragOver && <div className="drop-overlay">拖入文件以上传</div>}
    </div>
  );
}
