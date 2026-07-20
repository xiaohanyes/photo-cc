import { useRef, useCallback, useState, useEffect } from 'react';
import { useProjectStore } from '@/store/project';
import { useT } from '@/i18n';

export function PhotoPanel({
  onAddToCanvas,
}: {
  onAddToCanvas?: (assetId: string) => void;
}) {
  const t = useT();
  const photoAssets = useProjectStore((s) => s.project?.photoAssets ?? []);
  const scene = useProjectStore((s) => s.project?.scene ?? 'collage');
  const addPhotoAsset = useProjectStore((s) => s.addPhotoAsset);
  const scatterAllPhotos = useProjectStore((s) => s.scatterAllPhotos);
  const hasPhotos = photoAssets.length > 0;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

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
      <h3>{t('photoAssets')}</h3>
      <button className="upload-btn" onClick={() => fileInputRef.current?.click()}>
        {t('uploadPhotos')}
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleUpload}
        hidden
      />
      {hasPhotos && scene === 'collage' && (
        <button className="scatter-btn" onClick={scatterAllPhotos} title={t('scatterAllTip')}>
          {t('scatterAll')}
        </button>
      )}
      <div className="photo-list">
        {photoAssets.map((asset) => (
          <div
            key={asset.id}
            className="photo-thumb"
            draggable
            onDragStart={(e) => handleDragStart(e, asset.id)}
            onClick={() => onAddToCanvas?.(asset.id)}
            title={t('photoThumbTip')}
          >
            <img src={asset.dataUrl} alt={asset.fileName} draggable={false} />
          </div>
        ))}
      </div>
      {dragOver && <div className="drop-overlay">{t('dropToUpload')}</div>}
    </div>
  );
}
