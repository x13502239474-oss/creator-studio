import React from 'react';
import {
  AlertTriangle,
  Copy,
  Download,
  FileArchive,
  FolderOpen,
  HardDriveDownload,
  HardDriveUpload,
  Pencil,
  Trash2,
  Upload,
} from 'lucide-react';
import type { EditorProject } from '../types/editor';
import { exportAllLocalData, importAllLocalData, type FullBackupPayload } from '../storage/db';
import { downloadBlob, exportProjectAsZip, importProjectFromFile } from '../utils/file';
import { formatDateTime } from '../utils/id';

interface ProjectsPageProps {
  projects: EditorProject[];
  onOpenProject: (project: EditorProject) => void;
  onSaveProject: (project: EditorProject) => Promise<void>;
  onRenameProject: (project: EditorProject, newName: string) => Promise<void>;
  onDuplicateProject: (project: EditorProject) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
  onReloadAll: () => Promise<void>;
  onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

export const ProjectsPage: React.FC<ProjectsPageProps> = ({
  projects,
  onOpenProject,
  onSaveProject,
  onRenameProject,
  onDuplicateProject,
  onDeleteProject,
  onReloadAll,
  onNotify,
}) => {
  const handleExportProjectZip = async (proj: EditorProject) => {
    try {
      const zip = await exportProjectAsZip(proj);
      downloadBlob(zip, `${proj.name}_可编辑工程包.zip`);
      onNotify(`已导出「${proj.name}」完整可编辑工程包（含图层与素材）`, 'success');
    } catch {
      onNotify('工程包导出失败', 'error');
    }
  };

  const handleImportProject = async (file: File) => {
    try {
      const imported = await importProjectFromFile(file);
      await onSaveProject(imported);
      onNotify(`已成功导入可编辑项目「${imported.name}」`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '项目导入失败', 'error');
    }
  };

  const handleFullBackup = async () => {
    try {
      const payload = await exportAllLocalData();
      const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      const dateStr = new Date().toISOString().slice(0, 10);
      downloadBlob(blob, `自媒体视觉工坊_全量备份_${dateStr}.json`);
      onNotify('全量本地数据备份已导出（含全部项目、品牌方案、自定义模板与水印预设）', 'success');
    } catch {
      onNotify('全量备份导出失败', 'error');
    }
  };

  const handleFullRestore = async (file: File) => {
    try {
      const payload = JSON.parse(await file.text()) as FullBackupPayload;
      const stats = await importAllLocalData(payload);
      await onReloadAll();
      onNotify(
        `恢复成功：导入 ${stats.projects} 个项目、${stats.brands} 个品牌方案、${stats.watermarkPresets} 个水印预设、${stats.customTemplates} 个模板`,
        'success',
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '恢复备份失败', 'error');
    }
  };

  return (
    <div className="cs-page-scroll">
      <div className="cs-container" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="cs-section-header">
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 8 }}>
              <FolderOpen size={20} color="#1A6BFF" />
              本地项目管理与备份中心
            </h1>
            <div className="cs-muted" style={{ marginTop: 4 }}>
              每个项目均保存完整可编辑图层、字体与素材数据，导出 ZIP 工程包后可在任意设备重新导入继续编辑。
            </div>
          </div>

          <div className="cs-row-wrap">
            <label className="cs-btn cs-btn-primary">
              <Upload size={15} /> 导入项目包 (.zip / .json)
              <input
                type="file"
                accept=".zip,.json"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImportProject(f);
                  e.target.value = '';
                }}
              />
            </label>
            <button className="cs-btn cs-btn-soft" onClick={handleFullBackup}>
              <HardDriveDownload size={15} /> 备份全部本地数据
            </button>
            <label className="cs-btn">
              <HardDriveUpload size={15} /> 从备份恢复
              <input
                type="file"
                accept=".json"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFullRestore(f);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>

        {/* Important Data Safety Notice */}
        <div className="cs-alert cs-alert-warn">
          <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>本地存储安全提醒：</strong>
            为了保护您的图片与品牌隐私，本项目不上传任何数据到云端服务器，所有项目保存在当前浏览器的 IndexedDB 中。
            若您清理浏览器缓存、卸载浏览器或手机系统自动回收存储空间，本地数据可能丢失。建议重要项目定期点击上方
            <strong>「导出工程包」或「备份全部本地数据」</strong> 留存副本。
          </div>
        </div>

        {projects.length === 0 ? (
          <div className="cs-panel" style={{ textAlign: 'center', padding: '44px 20px' }}>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>暂无本地保存的封面项目</div>
            <div className="cs-muted">在封面模板中心新建作品，或点击右上角导入已有的 .zip 项目工程包。</div>
          </div>
        ) : (
          <div className="cs-template-grid">
            {projects.map((proj) => (
              <div key={proj.id} className="cs-template-card">
                <div
                  className="cs-template-thumb-wrap"
                  style={{ cursor: 'pointer' }}
                  onClick={() => onOpenProject(proj)}
                >
                  {proj.thumbnail ? (
                    <img src={proj.thumbnail} alt={proj.name} />
                  ) : (
                    <div className="cs-muted">{proj.width}×{proj.height}</div>
                  )}
                </div>
                <div className="cs-template-info">
                  <div style={{ fontWeight: 700, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {proj.name}
                  </div>
                  <div className="cs-muted">
                    {proj.width}×{proj.height} · {proj.layers.length} 图层 · {formatDateTime(proj.updatedAt)}
                  </div>
                  <div className="cs-row" style={{ gap: 4, marginTop: 6 }}>
                    <button className="cs-btn cs-btn-primary cs-btn-sm" style={{ flex: 1 }} onClick={() => onOpenProject(proj)}>
                      继续编辑
                    </button>
                    <button
                      className="cs-btn cs-btn-sm"
                      onClick={() => handleExportProjectZip(proj)}
                      title="导出可编辑 ZIP 工程包"
                    >
                      <FileArchive size={13} />
                    </button>
                    <button
                      className="cs-btn cs-btn-sm"
                      onClick={() => {
                        const next = window.prompt('请输入新项目名称', proj.name);
                        if (next && next.trim()) onRenameProject(proj, next.trim());
                      }}
                      title="重命名"
                    >
                      <Pencil size={13} />
                    </button>
                    <button className="cs-btn cs-btn-sm" onClick={() => onDuplicateProject(proj)} title="复制">
                      <Copy size={13} />
                    </button>
                    <button
                      className="cs-btn cs-btn-danger cs-btn-sm"
                      onClick={() => {
                        if (window.confirm(`确定删除项目「${proj.name}」吗？`)) onDeleteProject(proj.id);
                      }}
                      title="删除"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
