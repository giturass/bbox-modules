import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileWarning,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import { validateBbmd } from '../../shared/bbmd';
import { copyToClipboard, downloadTextFile } from '../lib/utils';
import { useI18n } from '../i18n';
import { toast } from '../components/ToastHost';
import { Badge, Button, Container } from '../components/Ui';

const OFFICIAL_EXAMPLE = `{
  "format": "b-box-module",
  "version": 1,
  "name": "B-box native example",
  "description": "Test domains only. Enable HTTP rewriting and scripts separately in the profile.",
  "dns": {
    "rules": [
      {
        "domain": "local.example.test",
        "query_type": "A",
        "action": "predefined",
        "answer": ["local.example.test. 60 IN A 192.0.2.10"]
      }
    ]
  },
  "route": {
    "rule_set": [
      {
        "type": "inline",
        "tag": "bbox-example-blocked",
        "rules": [{"domain_suffix": "blocked.example.test"}]
      }
    ],
    "rules": [
      {"rule_set": "bbox-example-blocked", "action": "reject"}
    ]
  },
  "http_rewrite": {
    "map_local": [
      {
        "name": "Local JSON response",
        "pattern": "^http://api\\\\.example\\\\.test/mock$",
        "status": 200,
        "headers": [{"name": "Content-Type", "value": "application/json"}],
        "resource": "mock"
      }
    ],
    "resources": {
      "mock": {"data_type": "text", "data": "{\\"ok\\":true}"}
    }
  },
  "scripts": {
    "generic": [
      {
        "name": "example-panel",
        "source": "$done({title:'B-box',content:'Native module task completed',style:'info'});",
        "timeout_ms": 5000
      }
    ]
  },
  "panels": [
    {
      "name": "Example",
      "title": "B-box",
      "content": "Run the local service and enable scripts to refresh.",
      "style": "info",
      "script": "example-panel"
    }
  ]
}`;

const SURGE_SAMPLE = `#!name=Legacy Surge Module
#!desc=Surge INI modules are rejected by B-box
[Rule]
DOMAIN-SUFFIX,ads.example.com,REJECT
[MITM]
hostname = %APPEND% api.example.com`;

export function ValidatorPage() {
  const { t } = useI18n();
  const [input, setInput] = useState(OFFICIAL_EXAMPLE);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.title = `${t('模块校验器')} · B-box Modules`;
  }, [t]);

  const result = useMemo(() => validateBbmd(input), [input]);

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setInput(await file.text());
  };

  const formattedJson = result.document ? JSON.stringify(result.document, null, 2) + '\n' : '';

  return (
    <Container size="wide" className="py-8 sm:py-10">
      <div className="mb-6">
        <span className="eyebrow">.bbmd v1 Schema</span>
        <h1 className="mt-2 text-[1.75rem] font-semibold tracking-[-0.024em] sm:text-[2.2rem]">
          {t('模块校验器')}
        </h1>
        <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted sm:text-[14.5px]">
          {t('粘贴或上传任意模块文本，按 B-box 核心 ui_modules.go 规则实时校验是否为合法的 .bbmd v1 JSON。')}
        </p>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => setInput(OFFICIAL_EXAMPLE)}>
          <ShieldCheck className="size-3.5 text-ok" />
          {t('加载官方示例')}
        </Button>
        <Button variant="outline" size="sm" onClick={() => setInput(SURGE_SAMPLE)}>
          <FileWarning className="size-3.5 text-warn" />
          {t('测试拒绝Surge')}
        </Button>
        <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
          <Upload className="size-3.5" />
          {t('上传文件')}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept=".bbmd,.json,.sgmodule,text/plain,application/json"
          onChange={onUpload}
          className="hidden"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Editor */}
        <div className="lg:col-span-7">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            spellCheck={false}
            rows={22}
            placeholder='{"format": "b-box-module", "version": 1, ...}'
            className="code-well w-full rounded-[var(--radius-lg)] border border-line bg-inset p-4 text-fg focus:border-accent focus:outline-none"
          />
        </div>

        {/* Inspection result */}
        <div className="space-y-4 lg:col-span-5">
          <div
            className={`rounded-[var(--radius-lg)] border p-5 ${
              result.valid
                ? 'border-[var(--line-ok-26)] bg-[var(--tint-ok-14)]'
                : 'border-[var(--line-danger-35)] bg-[var(--tint-danger-08)]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {result.valid ? (
                <CheckCircle2 className="size-5 shrink-0 text-ok" />
              ) : (
                <XCircle className="size-5 shrink-0 text-danger" />
              )}
              <div>
                <p className="text-[14.5px] font-semibold text-fg">
                  {result.valid ? t('校验通过') : t('校验未通过')}
                </p>
                {result.name && <p className="text-[12px] text-muted">{result.name}</p>}
              </div>
            </div>

            {result.errors.length > 0 && (
              <ul className="mt-3 space-y-1.5 font-mono text-[11.5px] text-danger">
                {result.errors.map((err, idx) => (
                  <li key={idx}>• {err}</li>
                ))}
              </ul>
            )}

            {result.valid && (
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={async () => {
                    const ok = await copyToClipboard(formattedJson);
                    toast.show(ok ? t('已复制') : t('复制失败'), undefined, ok ? 'success' : 'danger');
                  }}
                >
                  <Copy className="size-3.5" />
                  复制格式化 JSON
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    const fname = (result.name || 'module')
                      .toLowerCase()
                      .replace(/[^a-z0-9_-]+/g, '-')
                      .replace(/^-|-$/g, '');
                    downloadTextFile(`${fname || 'module'}.bbmd`, formattedJson);
                  }}
                >
                  <Download className="size-3.5" />
                  {t('下载 .bbmd')}
                </Button>
              </div>
            )}
          </div>

          {result.warnings.length > 0 && (
            <div className="space-y-1.5 rounded-[var(--radius-md)] border border-[var(--line-warn-35)] bg-[var(--tint-warn-08)] p-4 text-[12px] text-warn">
              {result.warnings.map((w, i) => (
                <p key={i} className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                  <span>{w}</span>
                </p>
              ))}
            </div>
          )}

          {result.valid && (
            <div className="rounded-[var(--radius-lg)] border border-line bg-raised p-5">
              <h2 className="text-[13.5px] font-semibold text-fg">
                {t('技术清单')} ({result.totalEntries})
              </h2>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {result.sections.map((sec) => (
                  <Badge key={sec.key} tone="neutral" mono>
                    {t(sec.label)}: {sec.items.length}
                  </Badge>
                ))}
                {result.counts.resources > 0 && (
                  <Badge tone="outline" mono>
                    resources: {result.counts.resources}
                  </Badge>
                )}
              </div>
              {result.description && (
                <p className="mt-3 text-[12.5px] leading-relaxed text-muted">
                  {result.description}
                </p>
              )}
            </div>
          )}

          <div className="rounded-[var(--radius-lg)] border border-line bg-raised/60 p-4 text-[12px] text-faint">
            <p className="font-medium text-muted">Serverless API 校验接口：</p>
            <code className="mt-1 block font-mono text-[11px] text-accent-soft">
              POST /api/validate
            </code>
          </div>
        </div>
      </div>
    </Container>
  );
}
