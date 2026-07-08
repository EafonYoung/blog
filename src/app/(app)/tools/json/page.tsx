"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Copy, Check, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function JsonFormatterPage() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [indent, setIndent] = useState("2");
  const [copied, setCopied] = useState(false);

  const format = useCallback(() => {
    try {
      setError("");
      const parsed = JSON.parse(input);
      const indentValue = indent === "tab" ? "\t" : Number(indent);
      setOutput(JSON.stringify(parsed, null, indentValue));
    } catch (e) {
      setError((e as Error).message);
      setOutput("");
    }
  }, [input, indent]);

  const compress = useCallback(() => {
    try {
      setError("");
      const parsed = JSON.parse(input);
      setOutput(JSON.stringify(parsed));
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
        <h1 className="text-2xl font-bold">JSON 格式化</h1>
      </div>

      <div className="flex flex-wrap items-end gap-3 mb-4">
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">缩进</Label>
          <Select value={indent} onValueChange={(value) => value && setIndent(value)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2">2 空格</SelectItem>
              <SelectItem value="4">4 空格</SelectItem>
              <SelectItem value="tab">Tab</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={format}>格式化</Button>
        <Button variant="outline" onClick={compress}>
          压缩
        </Button>
        {output && (
          <Button variant="ghost" size="icon" onClick={copyOutput} title="复制结果">
            {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
          </Button>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          解析错误: {error}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">输入</Label>
          <Textarea
            className="min-h-[400px] font-mono text-sm resize-none"
            placeholder="在此粘贴 JSON 文本..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">输出</Label>
          <Textarea
            className="min-h-[400px] font-mono text-sm resize-none"
            placeholder="格式化结果将显示在这里..."
            value={output}
            readOnly
          />
        </div>
      </div>
    </div>
  );
}
