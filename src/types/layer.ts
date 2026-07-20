import type { FreePlacementItem } from './freePlacement';
import type { Project } from './project';
import type { TextOverlay } from './text';


export type LayerType = 'photo' | 'text' | 'group';

/**
 * layer item.
 */
export interface LayerItem {
  id: string;
  layerType: LayerType;
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number;
  zIndex: number;
  groupId?: string;
}

export interface LayerGroup extends LayerItem {
  expanded: boolean;
  //parentGroupId?: string;
}

// export interface LayerInfo extends LayerItem {
//   item?: FreePlacementItem;
//   overlay?: TextOverlay;
// }

export interface LayerUpdate {
  name?: string;
  visible?: boolean;
  locked?: boolean;
  opacity?: number;
  zIndex?: number;
  groupId?: string;
}

export function getLayerInfo(
  project: Project,
  id: string,
): LayerItem | null {
  const photoItem = project.freePlacementItems.find((item) => item.id === id);
  if (photoItem) {
    return photoItem;
  }
  // if (photoItem) {
  //   return {
  //     id: photoItem.id,
  //     type: 'photo',
  //     name: photoItem.name || '',
  //     visible: photoItem.visible,
  //     locked: photoItem.locked,
  //     opacity: photoItem.opacity,
  //     zIndex: photoItem.zIndex,
  //     groupId: photoItem.groupId,
  //     item: photoItem,
  //   };
  // }

  const textOverlay = project.textOverlays.find((overlay) => overlay.id === id);
  if (textOverlay) {
    return textOverlay;
    // return {
    //   id: textOverlay.id,
    //   type: 'text',
    //   name: textOverlay.name || '',
    //   visible: textOverlay.visible,
    //   locked: textOverlay.locked,
    //   opacity: textOverlay.opacity,
    //   zIndex: project.freePlacementItems.length + project.textOverlays.indexOf(textOverlay),
    //   groupId: textOverlay.groupId,
    //   overlay: textOverlay,
    // };
  }

  return null;
}

export function getAllLayerInfos(project: Project): LayerItem[] {
  const layerItems: LayerItem[] = [];

  project.freePlacementItems.forEach((item) => {
    // layerItems.push({
    //   id: item.id,
    //   type: 'photo',
    //   name: item.name || '',
    //   visible: item.visible,
    //   locked: item.locked,
    //   opacity: item.opacity,
    //   zIndex: item.zIndex,
    //   groupId: item.groupId,
    //   item,
    // });
    layerItems.push(item);
  });

  project.textOverlays.forEach((overlay) => {
    layerItems.push(overlay);
    // layerItems.push({
    //   id: overlay.id,
    //   type: 'text',
    //   name: overlay.name || '',
    //   visible: overlay.visible,
    //   locked: overlay.locked,
    //   opacity: overlay.opacity,
    //   zIndex: project.freePlacementItems.length + project.textOverlays.indexOf(overlay),
    //   groupId: overlay.groupId,
    //   overlay,
    // });
  });

  return layerItems.sort((a, b) => b.zIndex - a.zIndex);
}

/**
 * Walk the layer tree from root and return renderable items (photos + text)
 * in back-to-front order (ascending zIndex within each level).
 * Skips children of hidden groups.
 */
export function getRenderOrder(project: Project): (FreePlacementItem | TextOverlay)[] {
  const result: (FreePlacementItem | TextOverlay)[] = [];

  const getChildren = (parentId: string | undefined) =>
    [
      ...project.groups.filter((g) => g.groupId === parentId),
      ...project.freePlacementItems.filter((l) => l.groupId === parentId),
      ...project.textOverlays.filter((l) => l.groupId === parentId),
    ].sort((a, b) => a.zIndex - b.zIndex); // ascending = back to front

  function walk(parentId: string | undefined) {
    for (const child of getChildren(parentId)) {
      if (child.layerType === 'group') {
        const group = project.groups.find((g) => g.id === child.id);
        // Skip hidden groups entirely — their children don't render
        if (group?.visible) {
          walk(child.id);
        }
      } else {
        result.push(child as FreePlacementItem | TextOverlay);
      }
    }
  }

  walk(undefined);
  return result;
}