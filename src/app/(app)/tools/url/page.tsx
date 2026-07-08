"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Copy, Check, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function UrlEncoderPage() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const encode = useCallback(() => {
    try {
      setError("");
      setOutput(encodeURIComponent(input));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [input]);

  const decode = useCallback(() => {
    try {
      setError("");
      setOutput(decodeURIComponent(input));
    } catch (e) {
      setError((e as Error).message);
      setOutput("");
    }
  }, [input]);

  const copyOutput = useCallback(async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [output]);

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/tools">
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <h1 className="text-2xl font-bold">URL 编码 / 解码</h1>
      </div>

      <div className="flex flex-wrap items-end gap-3 mb-4">
        <Button onClick={encode}>Encode</Button>
        <Button variant="outline" onClick={decode}>
          Decode
        </Button>
        {output && (
          <Button variant="ghost" size="icon" onClick={copyOutput} title="复制结果">
            {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
          </Button>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          错误: {error}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">输入</Label>
          <Textarea
            className="min-h-[300px] font-mono text-sm resize-none"
            placeholder="在此输入文本..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">输出</Label>
          <Textarea
            className="min-h-[300px] font-mono text-sm resize-none"
            placeholder="转换结果将显示在这里..."
            value={output}
            readOnly
          />
        </div>
      </div>
    </div>
  );
}
