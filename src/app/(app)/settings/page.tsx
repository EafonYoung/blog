"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EyeIcon, EyeOffIcon, CheckCircle2Icon, XCircleIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";

interface ProviderPreset {
  value: string;
  label: string;
  baseUrl: string;
  model: string;
}

const PROVIDERS: ProviderPreset[] = [
  { value: "deepseek", label: "DeepSeek", baseUrl: "https://api.deepseek.com/v1", model: "deepseek-chat" },
  { value: "qwen", label: "通义千问", baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1", model: "qwen-plus" },
  { value: "kimi", label: "Kimi", baseUrl: "https://api.moonshot.cn/v1", model: "moonshot-v1-8k" },
  { value: "doubao", label: "豆包", baseUrl: "https://ark.cn-beijing.volces.com/api/v3", model: "doubao-pro-32k" },
  { value: "minimax", label: "MiniMax", baseUrl: "https://api.minimax.chat/v1", model: "abab6.5s-chat" },
  { value: "glm", label: "GLM (智谱清言)", baseUrl: "https://open.bigmodel.cn/api/paas/v4", model: "glm-4-flash" },
];

export default function SettingsPage() {
  const [provider, setProvider] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [model, setModel] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const [heroTitle, setHeroTitle] = useState("");
  const [heroSubtitle, setHeroSubtitle] = useState("");
  const [savingPortal, setSavingPortal] = useState(false);

  // 加载已有配置
  useEffect(() => {
    Promise.all([
      fetch("/api/ai-settings").then((res) => res.json()),
      fetch("/api/site-config").then((res) => res.json()),
    ])
      .then(([aiData, siteData]) => {
        if (aiData.configured) {
          setProvider(aiData.provider);
          setBaseUrl(aiData.baseUrl);
          setModel(aiData.model);
        }
        if (siteData.config) {
          setHeroTitle(siteData.config["hero.title"] ?? "");
          setHeroSubtitle(siteData.config["hero.subtitle"] ?? "");
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // 切换提供商时自动填充默认值
  const handleProviderChange = (value: string | null) => {
    if (!value) return;
    setProvider(value);
    const preset = PROVIDERS.find((p) => p.value === value);
    if (preset) {
      setBaseUrl(preset.baseUrl);
      setModel(preset.model);
    }
  };

  // 保存配置
  const handleSave = async () => {
    if (!provider || !apiKey || !baseUrl || !model) {
      toast.error("请填写所有字段");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/ai-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, apiKey, baseUrl, model }),
      });
      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error || "保存失败");
        return;
      }
      toast.success("AI 配置已保存");
      setTestResult(null);
    } catch {
      toast.error("保存失败，请检查网络");
    } finally {
      setSaving(false);
    }
  };

  // 测试连通性
  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/ai-settings/test", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setTestResult({ success: true, message: "连接成功，API 配置正确" });
      } else {
        setTestResult({ success: false, message: data.error || "连接失败" });
      }
    } catch {
      setTestResult({ success: false, message: "网络错误" });
    } finally {
      setTesting(false);
    }
  };

  // 保存门户配置
  const handleSavePortal = async () => {
    if (!heroTitle.trim() || !heroSubtitle.trim()) {
      toast.error("请填写首页标题和副标题");
      return;
    }
    setSavingPortal(true);
    try {
      const res = await fetch("/api/site-config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          config: {
            "hero.title": heroTitle.trim(),
            "hero.subtitle": heroSubtitle.trim(),
          },
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error || "保存失败");
        return;
      }
      toast.success("门户配置已保存");
    } catch {
      toast.error("保存失败，请检查网络");
    } finally {
      setSavingPortal(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground text-sm">加载中...</div>
      </div>
    );
  }

  const providerLabel = PROVIDERS.find((p) => p.value === provider)?.label || provider;

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">设置</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">门户站点（www.eafon.net）</CardTitle>
          <CardDescription>
            配置个人门户首页展示的 Hero 文案，保存后将在 www 站点生效
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">首页标题</Label>
            <Input
              value={heroTitle}
              onChange={(e) => setHeroTitle(e.target.value)}
              placeholder="Eafon"
            />
          </div>

          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">首页副标题</Label>
            <Input
              value={heroSubtitle}
              onChange={(e) => setHeroSubtitle(e.target.value)}
              placeholder="技术笔记与开发实践"
            />
          </div>

          <div className="pt-2">
            <Button onClick={handleSavePortal} disabled={savingPortal}>
              {savingPortal && <Loader2Icon className="h-4 w-4 mr-2 animate-spin" />}
              保存门户配置
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">AI 智能格式化</CardTitle>
          <CardDescription>
            配置大模型 API，用于将杂乱文本自动整理为结构化 Markdown 文档
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* 提供商选择 */}
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">模型提供商</Label>
            <Select value={provider} onValueChange={handleProviderChange}>
              <SelectTrigger className="w-full">
                <SelectValue>{provider ? providerLabel : "请选择提供商"}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {PROVIDERS.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Base URL */}
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">API Base URL</Label>
            <Input
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://api.example.com/v1"
            />
          </div>

          {/* 模型名称 */}
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">模型名称</Label>
            <Input
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="model-name"
            />
          </div>

          {/* API Key */}
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">API Key</Label>
            <div className="relative">
              <Input
                type={showApiKey ? "text" : "password"}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-..."
                className="pr-9"
              />
              <button
                type="button"
                onClick={() => setShowApiKey(!showApiKey)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showApiKey ? (
                  <EyeOffIcon className="h-4 w-4" />
                ) : (
                  <EyeIcon className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* 测试结果 */}
          {testResult && (
            <div
              className={`flex items-center gap-2 rounded-lg p-3 text-sm ${
                testResult.success
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"
                  : "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400"
              }`}
            >
              {testResult.success ? (
                <CheckCircle2Icon className="h-4 w-4 shrink-0" />
              ) : (
                <XCircleIcon className="h-4 w-4 shrink-0" />
              )}
              {testResult.message}
            </div>
          )}

          {/* 操作按钮 */}
          <div className="flex items-center gap-3 pt-2">
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2Icon className="h-4 w-4 mr-2 animate-spin" />}
              保存配置
            </Button>
            <Button
              variant="outline"
              onClick={handleTest}
              disabled={testing || !provider}
            >
              {testing && <Loader2Icon className="h-4 w-4 mr-2 animate-spin" />}
              测试连通性
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
