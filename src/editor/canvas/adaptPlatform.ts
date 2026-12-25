import type { EditorProject, CanvasLayer, PlatformPreset } from '../../types/editor';
import { uid, clamp } from '../../utils/id';

/**
 * Smart multi-platform adaptation:
 * Reflows elements proportionally without stretching or distorting aspect ratios.
 * - Full-bleed background images/shapes cover the new canvas cleanly.
 * - Foreground elements scale uniformly by min(scaleX, scaleY) and anchor relative to canvas proportions.
 * - Text boxes adapt width and enable autoShrink so Chinese headlines wrap naturally.
 */
export function adaptProjectToPlatform(
  source: EditorProject,
  target: PlatformPreset,
): EditorProject {
  const srcW = source.width;
  const srcH = source.height;
  const dstW = target.width;
  const dstH = target.height;

  const scaleX = dstW / srcW;
  const scaleY = dstH / srcH;
  const uniformScale = Math.min(scaleX, scaleY);

  // Content safe offset for centered proportional composition
  const offsetX = (dstW - srcW * uniformScale) / 2;
  const offsetY = (dstH - srcH * uniformScale) / 2;

  const adaptedLayers: CanvasLayer[] = source.layers.map((layer) => {
    const copy: CanvasLayer = JSON.parse(JSON.stringify(layer));
    copy.id = uid('layer');

    const coversFullWidth = layer.x <= srcW * 0.04 && layer.width >= srcW * 0.92;
    const coversFullHeight = layer.y <= srcH * 0.04 && layer.height >= srcH * 0.92;

    if (coversFullWidth && coversFullHeight) {
      // Full-bleed background layer: cover new canvas
      copy.x = 0;
      copy.y = 0;
      copy.width = dstW;
      copy.height = dstH;
      if (copy.type === 'image') {
        copy.style.fitMode = 'cover';
      }
      return copy;
    }

    if (coversFullWidth && layer.type === 'shape') {
      // Full-width banner / bar / header / footer
      copy.x = 0;
      copy.width = dstW;
      copy.height = Math.max(8, Math.round(layer.height * uniformScale));
      const relCenterY = (layer.y + layer.height / 2) / srcH;
      copy.y = Math.round(relCenterY * dstH - copy.height / 2);
      return copy;
    }

    if (coversFullHeight && layer.type === 'shape') {
      // Full-height side stripe / split panel
      copy.y = 0;
      copy.height = dstH;
      copy.width = Math.max(8, Math.round(layer.width * uniformScale));
      const relCenterX = (layer.x + layer.width / 2) / srcW;
      copy.x = Math.round(relCenterX * dstW - copy.width / 2);
      return copy;
    }

    // Standard foreground layer: preserve aspect ratio, map position smoothly
    const newW = Math.round(layer.width * uniformScale);
    const newH = Math.round(layer.height * uniformScale);

    // Blend between uniform centered frame and proportional anchor
    const propX = (layer.x + layer.width / 2) * scaleX - newW / 2;
    const centeredX = offsetX + layer.x * uniformScale;
    const propY = (layer.y + layer.height / 2) * scaleY - newH / 2;
    const centeredY = offsetY + layer.y * uniformScale;

    copy.x = Math.round(clamp(centeredX * 0.55 + propX * 0.45, 16, Math.max(16, dstW - newW - 16)));
    copy.y = Math.round(clamp(centeredY * 0.45 + propY * 0.55, 16, Math.max(16, dstH - newH - 16)));
    copy.width = Math.min(newW, dstW - 32);
    copy.height = Math.min(newH, dstH - 32);

    if (copy.type === 'text') {
      copy.style.fontSize = Math.max(18, Math.round(copy.style.fontSize * uniformScale));
      copy.style.autoShrink = true;
      // Allow wider text box when adapting to landscape format
      if (dstW > dstH && srcW <= srcH && copy.role === 'mainTitle') {
        copy.width = Math.min(Math.round(dstW * 0.82), Math.max(copy.width, Math.round(dstW * 0.65)));
        copy.x = Math.round((dstW - copy.width) / 2);
      }
    }

    if (copy.type === 'image') {
      copy.style.fitMode = 'cover';
    }

    return copy;
  });

  return {
    ...JSON.parse(JSON.stringify(source)),
    id: uid('proj'),
    name: `${source.name} (${target.platform} ${target.ratioLabel})`,
    width: dstW,
    height: dstH,
    platformId: target.id,
    layers: adaptedLayers,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    background: {
      ...source.background,
      imageFit: 'cover',
    },
  };
}
