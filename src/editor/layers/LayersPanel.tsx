import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Group,
  Image as ImageIcon,
  Lock,
  Shapes,
  Trash2,
  Type,
  Ungroup,
  Unlock,
  ChevronsUp,
  ChevronsDown,
} from 'lucide-react';
import type { CanvasLayer } from '../../types/editor';
import { uid } from '../../utils/id';

interface LayersPanelProps {
  layers: CanvasLayer[];
  selectedIds: string[];
  onSelectIds: (ids: string[]) => void;
  onUpdateLayers: (updater: (layers: CanvasLayer[]) => CanvasLayer[], recordHistory?: boolean) => void;
}

export const LayersPanel: React.FC<LayersPanelProps> = ({
  layers,
  selectedIds,
  onSelectIds,
  onUpdateLayers,
}) => {
  const [dragId, setDragId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);

  const sortedDesc = [...layers].sort((a, b) => b.zIndex - a.zIndex);

  const normalizeZ = (orderedDesc: CanvasLayer[]) => {
    const total = orderedDesc.length;
    return orderedDesc.map((l, idx) => ({ ...l, zIndex: total - idx }));
  };

  const moveLayerOrder = (id: string, mode: 'up' | 'down' | 'top' | 'bottom') => {
    onUpdateLayers((prev) => {
      const desc = [...prev].sort((a, b) => b.zIndex - a.zIndex);
      const idx = desc.findIndex((l) => l.id === id);
      if (idx < 0) return prev;
      const [item] = desc.splice(idx, 1);
      if (mode === 'top') desc.unshift(item);
      else if (mode === 'bottom') desc.push(item);
      else if (mode === 'up') desc.splice(Math.max(0, idx - 1), 0, item);
      else if (mode === 'down') desc.splice(Math.min(desc.length, idx + 1), 0, item);
      return normalizeZ(desc);
    }, true);
  };

  const handleDropOn = (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    onUpdateLayers((prev) => {
      const desc = [...prev].sort((a, b) => b.zIndex - a.zIndex);
      const fromIdx = desc.findIndex((l) => l.id === dragId);
      const toIdx = desc.findIndex((l) => l.id === targetId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      const [moved] = desc.splice(fromIdx, 1);
      desc.splice(toIdx, 0, moved);
      return normalizeZ(desc);
    }, true);
    setDragId(null);
  };

  const duplicateSelected = () => {
    if (!selectedIds.length) return;
    const newIds: string[] = [];
    onUpdateLayers((prev) => {
      const maxZ = prev.reduce((m, l) => Math.max(m, l.zIndex), 0);
      const copies: CanvasLayer[] = [];
      prev.forEach((l) => {
        if (selectedIds.includes(l.id)) {
          const clone: CanvasLayer = JSON.parse(JSON.stringify(l));
          clone.id = uid('layer');
          clone.name = `${l.name} 副本`;
          clone.x += 24;
          clone.y += 24;
          clone.zIndex = maxZ + copies.length + 1;
          clone.locked = false;
          newIds.push(clone.id);
          copies.push(clone);
        }
      });
      return [...prev, ...copies];
    }, true);
    setTimeout(() => onSelectIds(newIds), 0);
  };

  const deleteSelected = () => {
    if (!selectedIds.length) return;
    onUpdateLayers((prev) => prev.filter((l) => !selectedIds.includes(l.id)), true);
    onSelectIds([]);
  };

  const groupSelected = () => {
    if (selectedIds.length < 2) return;
    const gid = uid('grp');
    onUpdateLayers(
      (prev) => prev.map((l) => (selectedIds.includes(l.id) ? { ...l, groupId: gid } : l)),
      true,
    );
  };

  const ungroupSelected = () => {
    const selectedGroupIds = new Set(
      layers.filter((l) => selectedIds.includes(l.id) && l.groupId).map((l) => l.groupId!),
    );
    if (!selectedGroupIds.size) return;
    onUpdateLayers(
      (prev) =>
        prev.map((l) => (l.groupId && selectedGroupIds.has(l.groupId) ? { ...l, groupId: undefined } : l)),
      true,
    );
  };

  const hasGroup = layers.some((l) => selectedIds.includes(l.id) && l.groupId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Quick Layer Actions */}
      <div className="cs-row-wrap" style={{ gap: 4 }}>
        <button
          className="cs-btn cs-btn-sm"
          disabled={selectedIds.length !== 1}
          onClick={() => moveLayerOrder(selectedIds[0], 'top')}
          title="置顶图层"
        >
          <ChevronsUp size={14} /> 置顶
        </button>
        <button
          className="cs-btn cs-btn-sm"
          disabled={selectedIds.length !== 1}
          onClick={() => moveLayerOrder(selectedIds[0], 'up')}
          title="上移一层"
        >
          <ArrowUp size={14} />
        </button>
        <button
          className="cs-btn cs-btn-sm"
          disabled={selectedIds.length !== 1}
          onClick={() => moveLayerOrder(selectedIds[0], 'down')}
          title="下移一层"
        >
          <ArrowDown size={14} />
        </button>
        <button
          className="cs-btn cs-btn-sm"
          disabled={selectedIds.length !== 1}
          onClick={() => moveLayerOrder(selectedIds[0], 'bottom')}
          title="置底图层"
        >
          <ChevronsDown size={14} /> 置底
        </button>
      </div>

      <div className="cs-row-wrap" style={{ gap: 4 }}>
        <button
          className="cs-btn cs-btn-sm"
          disabled={selectedIds.length < 2}
          onClick={groupSelected}
          title="多选编组（按住 Shift 点击可多选）"
        >
          <Group size={13} /> 编组
        </button>
        <button
          className="cs-btn cs-btn-sm"
          disabled={!hasGroup}
          onClick={ungroupSelected}
          title="取消编组"
        >
          <Ungroup size={13} /> 拆组
        </button>
        <button
          className="cs-btn cs-btn-sm"
          disabled={!selectedIds.length}
          onClick={duplicateSelected}
          title="复制所选图层"
        >
          <Copy size={13} /> 复制
        </button>
        <button
          className="cs-btn cs-btn-danger cs-btn-sm"
          disabled={!selectedIds.length}
          onClick={deleteSelected}
          title="删除所选图层"
        >
          <Trash2 size={13} />
        </button>
      </div>

      <div className="cs-muted">提示：拖动图层可调整层级；按住 Shift 点击可多选编组；双击名称可重命名。</div>

      {/* Layer Stack List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        {sortedDesc.map((layer) => {
          const selected = selectedIds.includes(layer.id);
          return (
            <div
              key={layer.id}
              draggable
              onDragStart={() => setDragId(layer.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDropOn(layer.id)}
              onClick={(e) => {
                if (e.shiftKey) {
                  onSelectIds(
                    selected ? selectedIds.filter((i) => i !== layer.id) : [...selectedIds, layer.id],
                  );
                } else {
                  onSelectIds([layer.id]);
                }
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 8px',
                borderRadius: 8,
                border: selected ? '1.5px solid var(--cs-primary)' : '1px solid var(--cs-border)',
                background: selected ? 'var(--cs-primary-soft)' : 'var(--cs-surface)',
                opacity: layer.visible ? 1 : 0.55,
                cursor: 'pointer',
              }}
            >
              <span style={{ color: 'var(--cs-primary)', flexShrink: 0 }}>
                {layer.type === 'text' ? (
                  <Type size={14} />
                ) : layer.type === 'image' ? (
                  <ImageIcon size={14} />
                ) : (
                  <Shapes size={14} />
                )}
              </span>

              <div style={{ flex: 1, minWidth: 0 }}>
                {renamingId === layer.id ? (
                  <input
                    autoFocus
                    className="cs-input"
                    style={{ padding: '2px 6px', fontSize: 12 }}
                    value={layer.name}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => {
                      const val = e.target.value;
                      onUpdateLayers(
                        (prev) => prev.map((l) => (l.id === layer.id ? { ...l, name: val } : l)),
                        false,
                      );
                    }}
                    onBlur={() => setRenamingId(null)}
                    onKeyDown={(e) => e.key === 'Enter' && setRenamingId(null)}
                  />
                ) : (
                  <div
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      setRenamingId(layer.id);
                    }}
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {layer.name}
                    {layer.groupId && (
                      <span className="cs-chip" style={{ marginLeft: 5, fontSize: 10 }}>
                        组
                      </span>
                    )}
                  </div>
                )}
              </div>

              <button
                className="cs-btn cs-btn-ghost cs-btn-sm"
                style={{ padding: 4, minHeight: 24 }}
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdateLayers(
                    (prev) => prev.map((l) => (l.id === layer.id ? { ...l, visible: !l.visible } : l)),
                    true,
                  );
                }}
                title={layer.visible ? '隐藏图层' : '显示图层'}
              >
                {layer.visible ? <Eye size={13} /> : <EyeOff size={13} />}
              </button>

              <button
                className="cs-btn cs-btn-ghost cs-btn-sm"
                style={{ padding: 4, minHeight: 24 }}
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdateLayers(
                    (prev) => prev.map((l) => (l.id === layer.id ? { ...l, locked: !l.locked } : l)),
                    true,
                  );
                }}
                title={layer.locked ? '解锁图层' : '锁定图层'}
              >
                {layer.locked ? <Lock size={13} color="#DC2626" /> : <Unlock size={13} />}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
