import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n';
import { Container } from '../components/Ui';

export function HelpPage({ privacy = false }: { privacy?: boolean }) {
  const { t } = useI18n();

  useEffect(() => {
    document.title = `${t(privacy ? '隐私说明' : '使用说明')} · B-box Modules`;
  }, [privacy, t]);

  return (
    <Container size="narrow" className="py-8 sm:py-12">
      <span className="eyebrow">{t(privacy ? '隐私说明' : '使用说明')}</span>
      <h1 className="mt-2 text-[1.75rem] font-semibold tracking-[-0.024em] sm:text-[2.2rem]">
        {privacy ? '隐私与部署说明' : 'B-box .bbmd 模块使用说明'}
      </h1>

      {privacy ? (
        <div className="mt-6 space-y-6 text-[13.5px] leading-relaxed text-muted">
          <section className="rounded-[var(--radius-lg)] border border-line bg-raised p-5">
            <h2 className="text-[15px] font-semibold text-fg">保存在浏览器的数据</h2>
            <p className="mt-2">
              收藏列表（<code>bbox-modules:favorites:v1</code>）、语言（
              <code>bbox-modules:lang:v1</code>）与主题偏好（<code>bbox-modules:theme:v1</code>
              ）仅保存在当前浏览器本地，不会上传到任何服务器，也不会做跨设备追踪。
            </p>
          </section>
          <section className="rounded-[var(--radius-lg)] border border-line bg-raised p-5">
            <h2 className="text-[15px] font-semibold text-fg">Serverless 托管与接口</h2>
            <p className="mt-2">
              本站为纯静态前端 + 无状态 Serverless 函数（支持 Vercel、Cloudflare Pages、Netlify
              部署），无数据库、无账号体系、无第三方广告脚本。调用{' '}
              <code>/api/collection.bbmd</code> 与 <code>/api/validate</code> 均为无状态即时计算。
            </p>
          </section>
        </div>
      ) : (
        <div className="mt-6 space-y-6 text-[13.5px] leading-relaxed text-muted">
          <section className="rounded-[var(--radius-lg)] border border-line bg-raised p-5">
            <h2 className="text-[15px] font-semibold text-fg">1. 如何导入 .bbmd 模块到 B-box</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5">
              <li>
                在 <Link to="/discover" className="text-accent-soft hover:underline">发现模块</Link>{' '}
                找到目标模块，点击「复制导入链接」（形如 <code>https://your-domain/raw/xxx.bbmd</code>）。
              </li>
              <li>
                打开 B-box，依次进入 <strong>配置文件 → 修改 → 脚本 → 模块 → + → 通过 URL 导入</strong>，粘贴链接即可（B-box 原生支持空格或换行分隔多个 URL 批量导入）。
              </li>
              <li>
                也可点击「下载 .bbmd」保存到本机，在 B-box 模块页选择 <strong>文件导入</strong>。
              </li>
            </ol>
          </section>

          <section className="rounded-[var(--radius-lg)] border border-line bg-raised p-5">
            <h2 className="text-[15px] font-semibold text-fg">2. B-box .bbmd 规范摘要（v1）</h2>
            <p className="mt-2">
              B-box 模块必须是 UTF-8 JSON，且根对象包含 <code>"format": "b-box-module"</code> 与{' '}
              <code>"version": 1</code>。不允许未知字段、重复键或 Surge <code>.sgmodule</code>{' '}
              文本。
            </p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full border-collapse text-left text-[12px]">
                <thead>
                  <tr className="border-b border-line text-faint">
                    <th className="py-2 pr-4 font-medium">字段</th>
                    <th className="py-2 font-medium">合并方式与说明</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  <tr>
                    <td className="py-2 pr-4 font-mono text-fg">dns.servers / dns.rules</td>
                    <td className="py-2">DNS 服务器追加、DNS 规则前插</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-mono text-fg">route.rule_set / route.rules</td>
                    <td className="py-2">仅支持 inline 与 remote 规则集（不支持 local path / initial_path）</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-mono text-fg">mitm.hosts</td>
                    <td className="py-2">主机模式追加到基础列表；不自动打开 MITM 总开关</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-mono text-fg">http_rewrite</td>
                    <td className="py-2">url_rewrite / header_rewrite / body_rewrite / map_local / map_remote + 隔离 resources</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-mono text-fg">scripts</td>
                    <td className="py-2">http / stream 前插，cron / event / generic 追加；含脚本的新模块默认关闭</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-4 font-mono text-fg">panels</td>
                    <td className="py-2">绑定本模块唯一同名 generic 脚本，style 支持 good / info / alert / error</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-[var(--radius-lg)] border border-line bg-raised p-5">
            <h2 className="text-[15px] font-semibold text-fg">3. Serverless 合并合集与 Vercel 部署</h2>
            <p className="mt-2">
              项目内置 <code>vercel.json</code> 与 <code>api/</code> Serverless 函数。在 Vercel 导入仓库后，自动执行{' '}
              <code>npm run build</code>（构建并严格校验全部 <code>.bbmd</code> 索引），并暴露：
            </p>
            <ul className="mt-2 space-y-1 font-mono text-[12px] text-accent-soft">
              <li>GET /raw/&lt;slug&gt;.bbmd</li>
              <li>GET /api/collection.bbmd?ids=slug1,slug2</li>
              <li>POST /api/validate</li>
              <li>GET /api/health</li>
            </ul>
          </section>
        </div>
      )}
    </Container>
  );
}
