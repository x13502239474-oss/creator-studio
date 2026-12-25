import React, { useState } from 'react';
import {
  Copy,
  FileArchive,
  FolderOpen,
  Grid3x3,
  ImagePlus,
  Layers,
  LayoutTemplate,
  Minimize2,
  Pencil,
  ShieldCheck,
  Sparkles,
  Stamp,
  Trash2,
  Upload,
} from 'lucide-react';
import type { EditorProject } from '../types/editor';
import { formatDateTime } from '../utils/id';

export type AppRoute =
  | 'home'
  | 'templates'
  | 'my-templates'
  | 'editor'
  | 'batch'
  | 'compress'
  | 'collage'
  | 'grid'
  | 'projects'
  | 'brand-kit';

interface HomePageProps {
  projects: EditorProject[];
  onNavigate: (route: AppRoute) => void;
  onQuickCreateBlank: () => void;
  onOpenProject: (project: EditorProject) => void;
  onRenameProject: (project: EditorProject, newName: string) => Promise<void>;
  onDuplicateProject: (project: EditorProject) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
  onDispatchDroppedFiles: (files: File[], target: 'editor' | 'batch' | 'compress' | 'collage' | 'grid') => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  projects,
  onNavigate,
  onQuickCreateBlank,
  onOpenProject,
  onRenameProject,
  onDuplicateProject,
  onDeleteProject,
  onDispatchDroppedFiles,
}) => {
  const [dragging, setDragging] = useState(false);
  const [stagedFiles, setStagedFiles] = useState<File[]>([]);

  const acceptFiles = (list: FileList | null) => {
    if (!list || !list.length) return;
    const imgs = Array.from(list).filter((f) => f.type.startsWith('image/'));
    if (imgs.length) setStagedFiles(imgs);
  };

  return (
    <div className="cs-page-scroll">
      <div className="cs-container" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        {/* Studio Masthead */}
        <section className="cs-panel" style={{ padding: '22px 24px', borderColor: 'var(--cs-primary-border)' }}>
          <div className="cs-row-wrap" style={{ justifyContent: 'space-between', marginBottom: 16 }}>
            <div>
              <div className="cs-row" style={{ gap: 8, marginBottom: 6 }}>
                <span className="cs-chip cs-chip-primary">Creator Studio PWA</span>
                <span className="cs-badge-ok">100% 本地处理 · 图片绝不上传</span>
              </div>
              <h1 style={{ margin: 0, fontSize: 26, fontWeight: 900, letterSpacing: -0.3 }}>
                自媒体视觉工坊
              </h1>
              <p style={{ margin: '6px 0 0', color: 'var(--cs-ink-secondary)', fontSize: 14 }}>
                本地处理，隐私安全，让每一次内容创作更高效。
              </p>
            </div>

            <div className="cs-row-wrap">
              <button className="cs-btn cs-btn-primary" onClick={() => onNavigate('templates')}>
                <LayoutTemplate size={16} /> 浏览 50 套封面模板
              </button>
              <button className="cs-btn" onClick={onQuickCreateBlank}>
                <Sparkles size={16} /> 空白画布创建
              </button>
            </div>
          </div>

          {/* Prominent Multi-Image Dropzone */}
          <label
            className={`cs-dropzone ${dragging ? 'dragging' : ''}`}
            style={{ display: 'block' }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              acceptFiles(e.dataTransfer.files);
            }}
          >
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              style={{ display: 'none' }}
              onChange={(e) => {
                acceptFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <div className="cs-quick-icon" style={{ width: 46, height: 46 }}>
                <Upload size={22} />
              </div>
              <div style={{ fontSize: 15, fontWeight: 800 }}>
                拖入图片，或点击从电脑 / 手机相册选择（支持一次多选）
              </div>
              <div className="cs-muted">
                支持 JPG、PNG、WebP · 单张适合做封面/九宫格切图，多张自动推荐批量水印、压缩与长图拼接
              </div>
            </div>
          </label>

          {/* Contextual Processing Actions after selecting images */}
          {stagedFiles.length > 0 && (
            <div
              className="cs-alert cs-alert-info"
              style={{ marginTop: 14, flexDirection: 'column', alignItems: 'stretch', gap: 10 }}
            >
              <div className="cs-row" style={{ justifyContent: 'space-between' }}>
                <strong>
                  已选择 {stagedFiles.length} 张本地图片
                  {stagedFiles.length === 1 ? `（${stagedFiles[0].name}）` : '，请选择处理入口：'}
                </strong>
                <button className="cs-btn cs-btn-ghost cs-btn-sm" onClick={() => setStagedFiles([])}>
                  取消选择
                </button>
              </div>
              <div className="cs-row-wrap">
                {stagedFiles.length === 1 ? (
                  <>
                    <button
                      className="cs-btn cs-btn-primary cs-btn-sm"
                      onClick={() => {
                        onDispatchDroppedFiles(stagedFiles, 'editor');
                        setStagedFiles([]);
                      }}
                    >
                      放入封面编辑器排版
                    </button>
                    <button
                      className="cs-btn cs-btn-sm"
                      onClick={() => {
                        onDispatchDroppedFiles(stagedFiles, 'grid');
                        setStagedFiles([]);
                      }}
                    >
                      切九宫格发朋友圈
                    </button>
                    <button
                      className="cs-btn cs-btn-sm"
                      onClick={() => {
                        onDispatchDroppedFiles(stagedFiles, 'batch');
                        setStagedFiles([]);
                      }}
                    >
                      加品牌水印 / 调色
                    </button>
                    <button
                      className="cs-btn cs-btn-sm"
                      onClick={() => {
                        onDispatchDroppedFiles(stagedFiles, 'compress');
                        setStagedFiles([]);
                      }}
                    >
                      指定体积压缩
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      className="cs-btn cs-btn-primary cs-btn-sm"
                      onClick={() => {
                        onDispatchDroppedFiles(stagedFiles, 'batch');
                        setStagedFiles([]);
                      }}
                    >
                      批量加品牌水印 / 改尺寸 / 调色 ({stagedFiles.length}张)
                    </button>
                    <button
                      className="cs-btn cs-btn-soft cs-btn-sm"
                      onClick={() => {
                        onDispatchDroppedFiles(stagedFiles, 'collage');
                        setStagedFiles([]);
                      }}
                    >
                      拼接高清长图 / 详情页 ({stagedFiles.length}张)
                    </button>
                    <button
                      className="cs-btn cs-btn-sm"
                      onClick={() => {
                        onDispatchDroppedFiles(stagedFiles, 'compress');
                        setStagedFiles([]);
                      }}
                    >
                      批量指定体积压缩 ({stagedFiles.length}张)
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </section>

        {/* 8 Core Feature Entries */}
        <section>
          <div className="cs-section-header">
            <h2 className="cs-section-title">核心创作与批量生产力入口</h2>
          </div>
          <div className="cs-quick-grid">
            <button className="cs-quick-card" onClick={onQuickCreateBlank}>
              <div className="cs-quick-icon"><ImagePlus size={20} /></div>
              <div style={{ fontWeight: 800, fontSize: 15 }}>快速创建封面</div>
              <div className="cs-muted">进入自由画布编辑器，支持多图层、中文字体与安全区辅助线</div>
            </button>

            <button className="cs-quick-card" onClick={() => onNavigate('templates')}>
              <div className="cs-quick-icon"><LayoutTemplate size={20} /></div>
              <div style={{ fontWeight: 800, fontSize: 15 }}>选择封面模板（50套）</div>
              <div className="cs-muted">大字报、对比图、清单干货、产品营销与个人IP，一键改字换图</div>
            </button>

            <button className="cs-quick-card" onClick={() => onNavigate('batch')}>
              <div className="cs-quick-icon"><Stamp size={20} /></div>
              <div style={{ fontWeight: 800, fontSize: 15 }}>批量图片处理</div>
              <div className="cs-muted">批量品牌水印、批量重命名、批量改尺寸、统一调色与格式转换</div>
            </button>

            <button className="cs-quick-card" onClick={() => onNavigate('collage')}>
              <div className="cs-quick-icon"><Layers size={20} /></div>
              <div style={{ fontWeight: 800, fontSize: 15 }}>智能长图与产品详情页</div>
              <div className="cs-muted">支持纵横长图拼接及门窗/家具/全屋定制专属详情页生成</div>
            </button>

            <button className="cs-quick-card" onClick={() => onNavigate('compress')}>
              <div className="cs-quick-icon"><Minimize2 size={20} /></div>
              <div style={{ fontWeight: 800, fontSize: 15 }}>指定体积压缩</div>
              <div className="cs-muted">精准控图 100KB~5MB，二分画质搜索 + 真实体积校验</div>
            </button>

            <button className="cs-quick-card" onClick={() => onNavigate('grid')}>
              <div className="cs-quick-icon"><Grid3x3 size={20} /></div>
              <div style={{ fontWeight: 800, fontSize: 15 }}>九宫格切图</div>
              <div className="cs-muted">3×3 / 2×2 / 4×4 自由切图，附朋友圈发布顺序与整体预览</div>
            </button>

            <button className="cs-quick-card" onClick={() => onNavigate('my-templates')}>
              <div className="cs-quick-icon"><FileArchive size={20} /></div>
              <div style={{ fontWeight: 800, fontSize: 15 }}>我的模板</div>
              <div className="cs-muted">管理个人沉淀的复用排版与收藏的高频封面模板</div>
            </button>

            <button className="cs-quick-card" onClick={() => onNavigate('brand-kit')}>
              <div className="cs-quick-icon"><ShieldCheck size={20} /></div>
              <div style={{ fontWeight: 800, fontSize: 15 }}>我的品牌素材库</div>
              <div className="cs-muted">保存多套品牌 Logo、主色、联系方式、二维码与水印预设</div>
            </button>
          </div>
        </section>

        {/* Recent Projects (IndexedDB) */}
        <section>
          <div className="cs-section-header">
            <h2 className="cs-section-title">
              <FolderOpen size={18} color="#1A6BFF" />
              最近编辑项目（本地 IndexedDB 保存）
            </h2>
            <button className="cs-btn cs-btn-sm" onClick={() => onNavigate('projects')}>
              管理全部项目与备份 ({projects.length})
            </button>
          </div>

          {projects.length === 0 ? (
            <div className="cs-panel" style={{ textAlign: 'center', padding: '32px 20px' }}>
              <div style={{ fontWeight: 700, marginBottom: 6 }}>还没有本地编辑项目</div>
              <div className="cs-muted" style={{ marginBottom: 12 }}>
                从 50 套原创模板中挑选一套开始创作，系统将自动保存在您的浏览器本地数据库中。
              </div>
              <button className="cs-btn cs-btn-primary" onClick={() => onNavigate('templates')}>
                挑选封面模板开始创作
              </button>
            </div>
          ) : (
            <div className="cs-template-grid">
              {projects.slice(0, 8).map((proj) => (
                <div key={proj.id} className="cs-template-card">
                  <div
                    className="cs-template-thumb-wrap"
                    style={{ cursor: 'pointer' }}
                    onClick={() => onOpenProject(proj)}
                  >
                    {proj.thumbnail ? (
                      <img src={proj.thumbnail} alt={proj.name} />
                    ) : (
                      <div className="cs-muted">
                        {proj.width} × {proj.height}
                      </div>
                    )}
                  </div>
                  <div className="cs-template-info">
                    <div style={{ fontWeight: 700, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {proj.name}
                    </div>
                    <div className="cs-muted">
                      {proj.width}×{proj.height} · {formatDateTime(proj.updatedAt)}
                    </div>
                    <div className="cs-row" style={{ gap: 4, marginTop: 4 }}>
                      <button
                        className="cs-btn cs-btn-primary cs-btn-sm"
                        style={{ flex: 1 }}
                        onClick={() => onOpenProject(proj)}
                      >
                        继续编辑
                      </button>
                      <button
                        className="cs-btn cs-btn-sm"
                        onClick={() => {
                          const next = window.prompt('请输入新的项目名称', proj.name);
                          if (next && next.trim()) onRenameProject(proj, next.trim());
                        }}
                        title="重命名"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        className="cs-btn cs-btn-sm"
                        onClick={() => onDuplicateProject(proj)}
                        title="复制项目"
                      >
                        <Copy size={13} />
                      </button>
                      <button
                        className="cs-btn cs-btn-danger cs-btn-sm"
                        onClick={() => {
                          if (window.confirm(`确定删除项目「${proj.name}」吗？`)) onDeleteProject(proj.id);
                        }}
                        title="删除项目"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
