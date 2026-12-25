import React, { useEffect, useRef, useState } from 'react';
import { RotateCw, ZoomIn, ZoomOut, Maximize2, Hand, MousePointer2 } from 'lucide-react';
import type { CanvasLayer, EditorProject, SafeAreaSpec, TextLayer } from '../../types/editor';
import { renderSceneToCanvas } from './renderEngine';
import { clamp } from '../../utils/id';

interface SnapGuide {
  axis: 'x' | 'y';
  pos: number;
}

interface CanvasWorkspaceProps {
  project: EditorProject;
  selectedIds: string[];
  onSelectIds: (ids: string[]) => void;
  onUpdateLayers: (updater: (layers: CanvasLayer[]) => CanvasLayer[], recordHistory?: boolean) => void;
  onCommitCheckpoint: () => void;
  showGrid: boolean;
  showSafeArea: boolean;
  safeArea?: SafeAreaSpec;
  snapEnabled: boolean;
}

type HandleDir = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

export const CanvasWorkspace: React.FC<CanvasWorkspaceProps> = ({
  project,
  selectedIds,
  onSelectIds,
  onUpdateLayers,
  onCommitCheckpoint,
  showGrid,
  showSafeArea,
  safeArea,
  snapEnabled,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [zoom, setZoom] = useState(0.45);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [panMode, setPanMode] = useState(false);
  const [guides, setGuides] = useState<SnapGuide[]>([]);
  const [inlineEditId, setInlineEditId] = useState<string | null>(null);

  const interactionRef = useRef<{
    kind: 'none' | 'drag' | 'resize' | 'rotate' | 'pan' | 'pinch';
    startClientX: number;
    startClientY: number;
    startPanX: number;
    startPanY: number;
    handle?: HandleDir;
    layerId?: string;
    initialLayers: Map<string, { x: number; y: number; width: number; height: number; rotation: number }>;
    centerScreenX?: number;
    centerScreenY?: number;
    startAngle?: number;
    pinchStartDist?: number;
    pinchStartZoom?: number;
    moved: boolean;
  }>({
    kind: 'none',
    startClientX: 0,
    startClientY: 0,
    startPanX: 0,
    startPanY: 0,
    initialLayers: new Map(),
    moved: false,
  });

  // Fit canvas to viewport cleanly
  const fitToScreen = () => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const pad = rect.width < 600 ? 28 : 72;
    const availW = Math.max(160, rect.width - pad);
    const availH = Math.max(160, rect.height - pad - 44);
    const nextZoom = clamp(Math.min(availW / project.width, availH / project.height), 0.12, 1.5);
    setZoom(Number(nextZoom.toFixed(3)));
    setPan({ x: 0, y: 0 });
  };

  useEffect(() => {
    fitToScreen();
    const onResize = () => fitToScreen();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.width, project.height]);

  // Render scene to real Canvas whenever project changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    // Use capped preview resolution for smooth editing while keeping crisp detail
    const previewScale = project.width > 1600 ? 0.75 : 1;
    renderSceneToCanvas(canvas, project, {
      scale: previewScale,
      showGrid,
      showSafeArea,
      safeArea,
      isExport: false,
    }).catch(() => {
      if (!cancelled) {
        // non-fatal
      }
    });
    return () => {
      cancelled = true;
    };
  }, [project, showGrid, showSafeArea, safeArea]);

  // Hit-test topmost visible layer at logical (lx, ly)
  const hitTestLayer = (lx: number, ly: number): CanvasLayer | null => {
    const sorted = [...project.layers]
      .filter((l) => l.visible)
      .sort((a, b) => b.zIndex - a.zIndex);
    for (const layer of sorted) {
      const cx = layer.x + layer.width / 2;
      const cy = layer.y + layer.height / 2;
      const rad = ((-layer.rotation || 0) * Math.PI) / 180;
      const dx = lx - cx;
      const dy = ly - cy;
      const rx = dx * Math.cos(rad) - dy * Math.sin(rad) + layer.width / 2;
      const ry = dx * Math.sin(rad) + dy * Math.cos(rad) + layer.height / 2;
      if (rx >= 0 && rx <= layer.width && ry >= 0 && ry <= layer.height) {
        return layer;
      }
    }
    return null;
  };

  const clientToLogical = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * project.width,
      y: ((clientY - rect.top) / rect.height) * project.height,
    };
  };

  const startDragSelected = (
    clientX: number,
    clientY: number,
    targetIds: string[],
  ) => {
    const init = new Map<string, { x: number; y: number; width: number; height: number; rotation: number }>();
    for (const l of project.layers) {
      if (targetIds.includes(l.id) && !l.locked) {
        init.set(l.id, { x: l.x, y: l.y, width: l.width, height: l.height, rotation: l.rotation });
      }
    }
    if (init.size === 0) return;
    interactionRef.current = {
      kind: 'drag',
      startClientX: clientX,
      startClientY: clientY,
      startPanX: pan.x,
      startPanY: pan.y,
      initialLayers: init,
      moved: false,
    };
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (inlineEditId) return;
    if (e.button === 1 || panMode) {
      e.currentTarget.setPointerCapture(e.pointerId);
      interactionRef.current = {
        kind: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPanX: pan.x,
        startPanY: pan.y,
        initialLayers: new Map(),
        moved: false,
      };
      return;
    }

    const pt = clientToLogical(e.clientX, e.clientY);
    const hit = hitTestLayer(pt.x, pt.y);
    if (!hit) {
      onSelectIds([]);
      return;
    }

    // Expand selection to whole group if layer belongs to a group
    const groupMembers = hit.groupId
      ? project.layers.filter((l) => l.groupId === hit.groupId).map((l) => l.id)
      : [hit.id];

    let nextSelected: string[];
    if (e.shiftKey) {
      const exists = selectedIds.includes(hit.id);
      nextSelected = exists
        ? selectedIds.filter((id) => !groupMembers.includes(id))
        : Array.from(new Set([...selectedIds, ...groupMembers]));
    } else if (selectedIds.includes(hit.id)) {
      nextSelected = selectedIds;
    } else {
      nextSelected = groupMembers;
    }

    onSelectIds(nextSelected);
    if (!hit.locked) {
      e.currentTarget.setPointerCapture(e.pointerId);
      startDragSelected(e.clientX, e.clientY, nextSelected);
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const pt = clientToLogical(e.clientX, e.clientY);
    const hit = hitTestLayer(pt.x, pt.y);
    if (hit && hit.type === 'text' && !hit.locked) {
      onSelectIds([hit.id]);
      setInlineEditId(hit.id);
    }
  };

  const handleHandlePointerDown = (
    e: React.PointerEvent,
    layer: CanvasLayer,
    handle: HandleDir,
  ) => {
    e.stopPropagation();
    if (layer.locked) return;
    stageRef.current?.setPointerCapture(e.pointerId);
    const init = new Map();
    init.set(layer.id, {
      x: layer.x,
      y: layer.y,
      width: layer.width,
      height: layer.height,
      rotation: layer.rotation,
    });
    interactionRef.current = {
      kind: 'resize',
      handle,
      layerId: layer.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
      initialLayers: init,
      moved: false,
    };
  };

  const handleRotatePointerDown = (e: React.PointerEvent, layer: CanvasLayer) => {
    e.stopPropagation();
    if (layer.locked) return;
    stageRef.current?.setPointerCapture(e.pointerId);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = rect.left + ((layer.x + layer.width / 2) / project.width) * rect.width;
    const cy = rect.top + ((layer.y + layer.height / 2) / project.height) * rect.height;
    const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
    const init = new Map();
    init.set(layer.id, {
      x: layer.x,
      y: layer.y,
      width: layer.width,
      height: layer.height,
      rotation: layer.rotation,
    });
    interactionRef.current = {
      kind: 'rotate',
      layerId: layer.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
      centerScreenX: cx,
      centerScreenY: cy,
      startAngle,
      initialLayers: init,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const inter = interactionRef.current;
    if (inter.kind === 'none') return;

    const dxScreen = e.clientX - inter.startClientX;
    const dyScreen = e.clientY - inter.startClientY;

    if (!inter.moved && Math.hypot(dxScreen, dyScreen) > 2) {
      inter.moved = true;
      if (inter.kind === 'drag' || inter.kind === 'resize' || inter.kind === 'rotate') {
        onCommitCheckpoint();
      }
    }
    if (!inter.moved) return;

    if (inter.kind === 'pan') {
      setPan({ x: inter.startPanX + dxScreen, y: inter.startPanY + dyScreen });
      return;
    }

    const dx = dxScreen / zoom;
    const dy = dyScreen / zoom;

    if (inter.kind === 'drag') {
      let snapDx = dx;
      let snapDy = dy;
      const activeGuides: SnapGuide[] = [];

      if (snapEnabled && inter.initialLayers.size === 1) {
        const [firstId, base] = Array.from(inter.initialLayers.entries())[0];
        const threshold = Math.max(8, 10 / zoom);
        const candX = base.x + dx;
        const candY = base.y + dy;
        const candCx = candX + base.width / 2;
        const candCy = candY + base.height / 2;
        const candR = candX + base.width;
        const candB = candY + base.height;

        const targetsX = [0, project.width / 2, project.width];
        const targetsY = [0, project.height / 2, project.height];
        for (const other of project.layers) {
          if (other.id === firstId || !other.visible) continue;
          targetsX.push(other.x, other.x + other.width / 2, other.x + other.width);
          targetsY.push(other.y, other.y + other.height / 2, other.y + other.height);
        }

        for (const tx of targetsX) {
          if (Math.abs(candCx - tx) < threshold) {
            snapDx = tx - base.width / 2 - base.x;
            activeGuides.push({ axis: 'x', pos: tx });
            break;
          }
          if (Math.abs(candX - tx) < threshold) {
            snapDx = tx - base.x;
            activeGuides.push({ axis: 'x', pos: tx });
            break;
          }
          if (Math.abs(candR - tx) < threshold) {
            snapDx = tx - base.width - base.x;
            activeGuides.push({ axis: 'x', pos: tx });
            break;
          }
        }

        for (const ty of targetsY) {
          if (Math.abs(candCy - ty) < threshold) {
            snapDy = ty - base.height / 2 - base.y;
            activeGuides.push({ axis: 'y', pos: ty });
            break;
          }
          if (Math.abs(candY - ty) < threshold) {
            snapDy = ty - base.y;
            activeGuides.push({ axis: 'y', pos: ty });
            break;
          }
          if (Math.abs(candB - ty) < threshold) {
            snapDy = ty - base.height - base.y;
            activeGuides.push({ axis: 'y', pos: ty });
            break;
          }
        }
      }

      setGuides(activeGuides);
      onUpdateLayers(
        (layers) =>
          layers.map((l) => {
            const base = inter.initialLayers.get(l.id);
            if (!base) return l;
            return {
              ...l,
              x: Math.round(base.x + snapDx),
              y: Math.round(base.y + snapDy),
            };
          }),
        false,
      );
      return;
    }

    if (inter.kind === 'resize' && inter.layerId && inter.handle) {
      const base = inter.initialLayers.get(inter.layerId);
      if (!base) return;
      const h = inter.handle;
      let nx = base.x;
      let ny = base.y;
      let nw = base.width;
      let nh = base.height;

      if (h.includes('e')) nw = Math.max(24, base.width + dx);
      if (h.includes('s')) nh = Math.max(24, base.height + dy);
      if (h.includes('w')) {
        nw = Math.max(24, base.width - dx);
        nx = base.x + (base.width - nw);
      }
      if (h.includes('n')) {
        nh = Math.max(24, base.height - dy);
        ny = base.y + (base.height - nh);
      }

      onUpdateLayers(
        (layers) =>
          layers.map((l) => {
            if (l.id !== inter.layerId) return l;
            if (
              l.type === 'image' &&
              l.style.lockAspectRatio &&
              (h === 'nw' || h === 'ne' || h === 'se' || h === 'sw')
            ) {
              const aspect = base.width / Math.max(1, base.height);
              nh = Math.max(24, Math.round(nw / aspect));
              if (h.includes('n')) ny = base.y + (base.height - nh);
            }
            return {
              ...l,
              x: Math.round(nx),
              y: Math.round(ny),
              width: Math.round(nw),
              height: Math.round(nh),
            };
          }),
        false,
      );
      return;
    }

    if (inter.kind === 'rotate' && inter.layerId && inter.centerScreenX !== undefined && inter.centerScreenY !== undefined) {
      const base = inter.initialLayers.get(inter.layerId);
      if (!base) return;
      const angle = Math.atan2(e.clientY - inter.centerScreenY, e.clientX - inter.centerScreenX);
      let deg = base.rotation + ((angle - (inter.startAngle || 0)) * 180) / Math.PI;
      // Snap to 15-degree increments when Shift held
      if (e.shiftKey) deg = Math.round(deg / 15) * 15;
      onUpdateLayers(
        (layers) =>
          layers.map((l) => (l.id === inter.layerId ? { ...l, rotation: Math.round(deg) } : l)),
        false,
      );
    }
  };

  const handlePointerUp = () => {
    interactionRef.current.kind = 'none';
    setGuides([]);
  };

  // Two-finger pinch zoom on touch devices
  const touchDistRef = useRef<number | null>(null);
  const touchZoomRef = useRef<number>(zoom);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      touchDistRef.current = Math.hypot(dx, dy);
      touchZoomRef.current = zoom;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && touchDistRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / touchDistRef.current;
      setZoom(clamp(Number((touchZoomRef.current * ratio).toFixed(3)), 0.12, 2.5));
    }
  };

  const handleTouchEnd = () => {
    touchDistRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 1.08 : 0.92;
      setZoom((z) => clamp(Number((z * delta).toFixed(3)), 0.12, 2.5));
    }
  };

  const selectedLayers = project.layers.filter((l) => selectedIds.includes(l.id) && l.visible);
  const singleSelected = selectedLayers.length === 1 ? selectedLayers[0] : null;
  const inlineLayer = inlineEditId
    ? (project.layers.find((l) => l.id === inlineEditId && l.type === 'text') as TextLayer | undefined)
    : undefined;

  const displayW = Math.round(project.width * zoom);
  const displayH = Math.round(project.height * zoom);

  return (
    <div
      ref={stageRef}
      className="cs-editor-stage"
      style={{ cursor: panMode ? 'grab' : 'default' }}
      onPointerDown={handleStagePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDoubleClick={handleDoubleClick}
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="cs-canvas-container"
        style={{
          width: displayW,
          height: displayH,
          transform: `translate(${pan.x}px, ${pan.y}px)`,
        }}
      >
        <canvas
          ref={canvasRef}
          style={{ width: '100%', height: '100%', display: 'block' }}
        />

        {/* Snap Alignment Guides */}
        <div className="cs-selection-overlay">
          {guides.map((g, idx) =>
            g.axis === 'x' ? (
              <div
                key={`gx_${idx}`}
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: `${(g.pos / project.width) * 100}%`,
                  width: 1,
                  background: '#1A6BFF',
                }}
              />
            ) : (
              <div
                key={`gy_${idx}`}
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: `${(g.pos / project.height) * 100}%`,
                  height: 1,
                  background: '#1A6BFF',
                }}
              />
            ),
          )}

          {/* Selection bounding boxes */}
          {selectedLayers.map((layer) => {
            const left = layer.x * zoom;
            const top = layer.y * zoom;
            const w = layer.width * zoom;
            const h = layer.height * zoom;
            const isSingle = singleSelected?.id === layer.id;

            return (
              <div
                key={layer.id}
                style={{
                  position: 'absolute',
                  left,
                  top,
                  width: w,
                  height: h,
                  transform: `rotate(${layer.rotation || 0}deg)`,
                  border: layer.locked ? '1.5px dashed #94A3B8' : '2px solid #1A6BFF',
                  boxSizing: 'border-box',
                }}
              >
                {isSingle && !layer.locked && (
                  <>
                    {(
                      [
                        { dir: 'nw', x: -6, y: -6, cur: 'nwse-resize' },
                        { dir: 'n', x: w / 2 - 6, y: -6, cur: 'ns-resize' },
                        { dir: 'ne', x: w - 6, y: -6, cur: 'nesw-resize' },
                        { dir: 'e', x: w - 6, y: h / 2 - 6, cur: 'ew-resize' },
                        { dir: 'se', x: w - 6, y: h - 6, cur: 'nwse-resize' },
                        { dir: 's', x: w / 2 - 6, y: h - 6, cur: 'ns-resize' },
                        { dir: 'sw', x: -6, y: h - 6, cur: 'nesw-resize' },
                        { dir: 'w', x: -6, y: h / 2 - 6, cur: 'ew-resize' },
                      ] as Array<{ dir: HandleDir; x: number; y: number; cur: string }>
                    ).map((pt) => (
                      <div
                        key={pt.dir}
                        className="cs-handle"
                        style={{ left: pt.x, top: pt.y, cursor: pt.cur }}
                        onPointerDown={(e) => handleHandlePointerDown(e, layer, pt.dir)}
                      />
                    ))}

                    {/* Rotation handle */}
                    <div
                      className="cs-rotate-handle"
                      style={{ left: w / 2 - 11, top: -32 }}
                      title="拖动旋转（按住 Shift 按 15° 对齐）"
                      onPointerDown={(e) => handleRotatePointerDown(e, layer)}
                    >
                      <RotateCw size={12} />
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Double-click inline text editor */}
        {inlineLayer && (
          <textarea
            autoFocus
            value={inlineLayer.content}
            onPointerDown={(e) => e.stopPropagation()}
            onChange={(e) => {
              const val = e.target.value;
              onUpdateLayers(
                (layers) =>
                  layers.map((l) => (l.id === inlineLayer.id && l.type === 'text' ? { ...l, content: val } : l)),
                false,
              );
            }}
            onBlur={() => {
              onCommitCheckpoint();
              setInlineEditId(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setInlineEditId(null);
              }
            }}
            style={{
              position: 'absolute',
              left: inlineLayer.x * zoom,
              top: inlineLayer.y * zoom,
              width: Math.max(120, inlineLayer.width * zoom),
              height: Math.max(60, inlineLayer.height * zoom),
              fontSize: Math.max(14, inlineLayer.style.fontSize * zoom),
              fontWeight: inlineLayer.style.fontWeight,
              color: inlineLayer.style.color,
              background: 'rgba(255, 255, 255, 0.94)',
              border: '2px solid #1A6BFF',
              borderRadius: 6,
              padding: 6,
              outline: 'none',
              zIndex: 50,
              resize: 'none',
            }}
          />
        )}
      </div>

      {/* Floating Zoom & Pan Bar */}
      <div className="cs-stage-floating-bar" onPointerDown={(e) => e.stopPropagation()}>
        <button
          className={`cs-btn cs-btn-sm ${!panMode ? 'cs-btn-soft' : 'cs-btn-ghost'}`}
          onClick={() => setPanMode(false)}
          title="选择与拖动元素"
        >
          <MousePointer2 size={14} />
        </button>
        <button
          className={`cs-btn cs-btn-sm ${panMode ? 'cs-btn-soft' : 'cs-btn-ghost'}`}
          onClick={() => setPanMode(true)}
          title="拖动画布视图"
        >
          <Hand size={14} />
        </button>
        <span style={{ width: 1, height: 18, background: 'var(--cs-border)', margin: '0 2px' }} />
        <button
          className="cs-btn cs-btn-ghost cs-btn-sm"
          onClick={() => setZoom((z) => clamp(Number((z - 0.1).toFixed(2)), 0.12, 2.5))}
          title="缩小画布"
        >
          <ZoomOut size={14} />
        </button>
        <span style={{ minWidth: 44, textAlign: 'center', fontSize: 12, fontWeight: 700 }}>
          {Math.round(zoom * 100)}%
        </span>
        <button
          className="cs-btn cs-btn-ghost cs-btn-sm"
          onClick={() => setZoom((z) => clamp(Number((z + 0.1).toFixed(2)), 0.12, 2.5))}
          title="放大画布"
        >
          <ZoomIn size={14} />
        </button>
        <button className="cs-btn cs-btn-ghost cs-btn-sm" onClick={fitToScreen} title="适应屏幕">
          <Maximize2 size={13} /> 适应
        </button>
        <button
          className="cs-btn cs-btn-ghost cs-btn-sm"
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          title="100% 原始逻辑像素查看"
        >
          100%
        </button>
      </div>
    </div>
  );
};
