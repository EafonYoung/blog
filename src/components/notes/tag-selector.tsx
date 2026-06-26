"use client";

import { useState, useRef, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { XIcon, PlusIcon } from "lucide-react";

interface Tag {
  id: string;
  name: string;
}

interface TagSelectorProps {
  selectedTags: string[];
  allTags: Tag[];
  onTagsChange: (tags: string[]) => void;
}

export function TagSelector({
  selectedTags,
  allTags,
  onTagsChange,
}: TagSelectorProps) {
  const [inputValue, setInputValue] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // 过滤可选标签
  const filteredTags = allTags.filter(
    (t) =>
      !selectedTags.includes(t.name) &&
      t.name.toLowerCase().includes(inputValue.toLowerCase())
  );

  // 点击外部关闭下拉
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const addTag = (tagName: string) => {
    const trimmed = tagName.trim();
    if (trimmed && !selectedTags.includes(trimmed)) {
      onTagsChange([...selectedTags, trimmed]);
    }
    setInputValue("");
    setShowDropdown(false);
  };

  const removeTag = (tagName: string) => {
    onTagsChange(selectedTags.filter((t) => t !== tagName));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && inputValue.trim()) {
      e.preventDefault();
      addTag(inputValue);
    }
    if (e.key === "Backspace" && !inputValue && selectedTags.length > 0) {
      removeTag(selectedTags[selectedTags.length - 1]);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="flex flex-wrap items-center gap-1.5 p-2 border border-border rounded-md min-h-[36px] bg-background">
        {selectedTags.map((tagName) => (
          <Badge
            key={tagName}
            variant="secondary"
            className="gap-1 pr-1 text-xs"
          >
            {tagName}
            <button
              onClick={() => removeTag(tagName)}
              className="rounded-full hover:bg-muted-foreground/20 p-0.5"
            >
              <XIcon className="h-2.5 w-2.5" />
            </button>
          </Badge>
        ))}
        <input
          ref={inputRef}
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            setShowDropdown(true);
          }}
          onFocus={() => setShowDropdown(true)}
          onKeyDown={handleKeyDown}
          placeholder={selectedTags.length === 0 ? "添加标签..." : ""}
          className="flex-1 min-w-[80px] text-xs bg-transparent outline-none placeholder:text-muted-foreground"
        />
      </div>

      {/* 下拉建议 */}
      {showDropdown && (inputValue || filteredTags.length > 0) && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-popover border border-border rounded-md shadow-md max-h-40 overflow-auto">
          {filteredTags.map((tag) => (
            <button
              key={tag.id}
              onClick={() => addTag(tag.name)}
              className="w-full text-left px-3 py-1.5 text-xs hover:bg-accent transition-colors"
            >
              {tag.name}
            </button>
          ))}
          {inputValue.trim() &&
            !allTags.some((t) => t.name === inputValue.trim()) && (
              <button
                onClick={() => addTag(inputValue)}
                className="w-full text-left px-3 py-1.5 text-xs hover:bg-accent transition-colors text-primary flex items-center gap-1"
              >
                <PlusIcon className="h-3 w-3" />
                创建 &ldquo;{inputValue.trim()}&rdquo;
              </button>
            )}
        </div>
      )}
    </div>
  );
}
