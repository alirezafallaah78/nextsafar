"use client";

import { useState } from "react";
import { Copy, Trash2, MoreVertical, FolderInput, Eye } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { MediaFile } from "@/lib/media-api";

interface MediaFileGridProps {
  files: MediaFile[];
  selectedIds: Set<string>;
  onSelectFile: (id: string, selected: boolean) => void;
  onSelectAll: (selected: boolean) => void;
  onPreview: (file: MediaFile) => void;
  onDelete: (file: MediaFile) => void;
  onCopyUrl: (file: MediaFile) => void;
  onMove: (file: MediaFile) => void;
}

export function MediaFileGrid({
  files,
  selectedIds,
  onSelectFile,
  onSelectAll,
  onPreview,
  onDelete,
  onCopyUrl,
  onMove,
}: MediaFileGridProps) {
  const [previewFile, setPreviewFile] = useState<MediaFile | null>(null);

  if (files.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <FolderInput className="mb-4 h-12 w-12 text-muted-foreground/40" />
        <p className="text-sm text-muted-foreground">فایلی در این پوشه نیست</p>
        <p className="mt-1 text-xs text-muted-foreground">
          روی «آپلود فایل» کلیک کنید
        </p>
      </div>
    );
  }

  const allSelected = files.length > 0 && files.every(f => selectedIds.has(f.id));
  const someSelected = files.some(f => selectedIds.has(f.id));

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center gap-3 border-b border-border pb-3">
        <Checkbox
          checked={allSelected}
          onCheckedChange={(checked) => onSelectAll(!!checked)}
          ref={el => {
            if (el) (el as any).indeterminate = someSelected && !allSelected;
          }}
        />
        <span className="text-sm text-muted-foreground">
          {selectedIds.size > 0
            ? `${selectedIds.size} از ${files.length} انتخاب شده`
            : `${files.length} فایل`}
        </span>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {files.map((file) => {
          const isSelected = selectedIds.has(file.id);
          const isImage = file.mimeType.startsWith("image/");
          const sizeKb = Math.round(file.size / 1024);

          return (
            <div
              key={file.id}
              className={cn(
                "group relative overflow-hidden rounded-lg border bg-card transition",
                isSelected
                  ? "border-primary ring-2 ring-primary/20"
                  : "border-border hover:border-primary/50"
              )}
            >
              {/* Checkbox */}
              <div className="absolute right-2 top-2 z-10">
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={(checked) => onSelectFile(file.id, !!checked)}
                />
              </div>

              {/* Preview */}
              <button
                onClick={() => onPreview(file)}
                className="block w-full"
              >
                <div className="relative aspect-square overflow-hidden bg-muted/40">
                  {isImage ? (
                    <img
                      src={file.url}
                      alt={file.alt || file.name}
                      className="h-full w-full object-cover transition group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <FolderInput className="h-12 w-12 text-muted-foreground/40" />
                    </div>
                  )}

                  {/* Hover overlay */}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition group-hover:opacity-100">
                    <Eye className="h-8 w-8 text-white" />
                  </div>
                </div>
              </button>

              {/* Info */}
              <div className="p-2">
                <p className="truncate text-xs font-medium text-foreground" title={file.name}>
                  {file.name}
                </p>
                <div className="mt-1 flex items-center gap-1">
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                    {sizeKb} KB
                  </Badge>
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                    {file.mimeType.split("/")[1].toUpperCase()}
                  </Badge>
                </div>
              </div>

              {/* Actions */}
              <div className="absolute left-2 top-2 opacity-0 transition group-hover:opacity-100">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="secondary" size="icon" className="h-7 w-7">
                      <MoreVertical className="h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => onPreview(file)}>
                      <Eye className="ml-2 h-4 w-4" />
                      پیش‌نمایش
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onCopyUrl(file)}>
                      <Copy className="ml-2 h-4 w-4" />
                      کپی لینک
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onMove(file)}>
                      <FolderInput className="ml-2 h-4 w-4" />
                      جابجایی
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => onDelete(file)}
                      className="text-destructive"
                    >
                      <Trash2 className="ml-2 h-4 w-4" />
                      حذف
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          );
        })}
      </div>

      {/* Preview Dialog */}
      <Dialog open={!!previewFile} onOpenChange={() => setPreviewFile(null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{previewFile?.name}</DialogTitle>
          </DialogHeader>
          {previewFile && previewFile.mimeType.startsWith("image/") && (
            <div className="flex items-center justify-center">
              <img
                src={previewFile.url}
                alt={previewFile.alt || previewFile.name}
                className="max-h-[70vh] rounded-lg object-contain"
              />
            </div>
          )}
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">نوع:</span>
              <span>{previewFile?.mimeType}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">حجم:</span>
              <span>{previewFile && Math.round(previewFile.size / 1024)} KB</span>
            </div>
            {previewFile?.alt && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">متن جایگزین:</span>
                <span>{previewFile.alt}</span>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
