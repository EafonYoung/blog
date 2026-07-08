"use client";

import { useState, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Copy, Check, ArrowLeft } from "lucide-react";
import Link from "next/link";
import md5 from "js-md5";

// js-md5 的默认导出可能是对象，需要取 md5 函数
const md5Hash = typeof md5 === "function" ? md5 : (md5 as unknown as { md5: (msg: string) => string }).md5;

interface HashResults {
  md5: string;
  sha1: string;
  sha256: string;
  sha512: string;
}

async function computeHash(algorithm: string, text: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hashBuffer = await crypto.subtle.digest(algorithm, data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={handleCopy}>
      {copied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
    </Button>
  );
}

export default function HashBase64Page() {
  const [input, setInput] = useState("");
  const [hashes, setHashes] = useState<HashResults>({ md5: "", sha1: "", sha256: "", sha512: "" });

  // Base64 section
  const [b64Input, setB64Input] = useState("");
  const [b64Output, setB64Output] = useState("");
  const [b64Error, setB64Error] = useState("");

  useEffect(() => {
    if (!input) {
      setHashes({ md5: "", sha1: "", sha256: "", sha512: "" });
      return;
    }
    const timer = setTimeout(async () => {
      const [sha1, sha256, sha512] = await Promise.all([
        computeHash("SHA-1", input),
        computeHash("SHA-256", input),
        computeHash("SHA-512", input),
      ]);
      setHashes({
        md5: md5Hash(input),
        sha1,
        sha256,
        sha512,
      });
    }, 200);
    return () => clearTimeout(timer);
  }, [input]);

  const base64Encode = useCallback(() => {
    try {
      setB64Error("");
      setB64Output(btoa(unescape(encodeURIComponent(b64Input))));
    } catch (e) {
      setB64Error((e as Error).message);
    }
  }, [b64Input]);

  const base64Decode = useCallback(() => {
    try {
      setB64Error("");
      setB64Output(decodeURIComponent(escape(atob(b64Input))));
    } catch (e) {
      setB64Error((e as Error).message);
      setB64Output("");
    }
  }, [b64Input]);

  const hashItems = [
    { label: "MD5", value: hashes.md5 },
    { label: "SHA-1", value: hashes.sha1 },
    { label: "SHA-256", value: hashes.sha256 },
    { label: "SHA-512", value: hashes.sha512 },
  ];

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/tools">
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <h1 className="text-2xl font-bold">哈希 & Base64</h1>
      </div>

      {/* Hash Section */}
      <div className="mb-8">
        <h2 className="text-lg font-semibold mb-3">哈希计算</h2>
        <Textarea
          className="min-h-[100px] font-mono text-sm resize-none mb-4"
          placeholder="输入文本，实时计算哈希值..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <div className="space-y-2">
          {hashItems.map((item) => (
            <div key={item.label} className="flex items-center gap-2">
              <Label className="w-16 text-xs text-muted-foreground shrink-0">{item.label}</Label>
              <Input
                className="font-mono text-sm"
                value={item.value}
                readOnly
              />
              <CopyButton text={item.value} />
            </div>
          ))}
        </div>
      </div>

      <Separator className="my-6" />

      {/* Base64 Section */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Base64 编码 / 解码</h2>
        <div className="flex gap-3 mb-4">
          <Button size="sm" onClick={base64Encode}>编码</Button>
          <Button size="sm" variant="outline" onClick={base64Decode}>解码</Button>
        </div>

        {b64Error && (
          <div className="mb-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            错误: {b64Error}
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">输入</Label>
            <Textarea
              className="min-h-[200px] font-mono text-sm resize-none"
              placeholder="输入文本..."
              value={b64Input}
              onChange={(e) => setB64Input(e.target.value)}
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">输出</Label>
            <Textarea
              className="min-h-[200px] font-mono text-sm resize-none"
              placeholder="转换结果..."
              value={b64Output}
              readOnly
            />
          </div>
        </div>
      </div>
    </div>
  );
}
