"use client";

import { useState } from "react";
import { Folder, FolderOpen, ChevronRight, ChevronDown, Plus, MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { MediaFolder } from "@/lib/media-api";

interface FolderNodeProps {
  folder: MediaFolder;
  level: number;
  selectedId: string | null;
  onSelect: (folder: MediaFolder | null) => void;
  onAddSubfolder: (parentId: string) => void;
  onEdit: (folder: MediaFolder) => void;
  onDelete: (folder: MediaFolder) => void;
}

function FolderNode({
  folder,
  level,
  selectedId,
  onSelect,
  onAddSubfolder,
  onEdit,
  onDelete,
}: FolderNodeProps) {
  const [expanded, setExpanded] = useState(false);
  const hasChildren = folder.children && folder.children.length > 0;
  const isSelected = selectedId === folder.id;

  return (
    <div>
      <div
        className={cn(
          "group flex items-center gap-1 rounded-md px-2 py-1.5 text-sm transition hover:bg-accent/50",
          isSelected && "bg-primary/10 text-primary"
        )}
        style={{ paddingRight: `${level * 16 + 8}px` }}
      >
        {hasChildren ? (
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex-shrink-0 text-muted-foreground hover:text-foreground"
          >
            {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </button>
        ) : (
          <span className="w-4 flex-shrink-0" />
        )}

        <button
          onClick={() => onSelect(folder)}
          className="flex flex-1 items-center gap-2 text-right"
        >
          {expanded ? (
            <FolderOpen className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
          ) : (
            <Folder className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
          )}
          <span className="flex-1 truncate">{folder.name}</span>
          {folder._count && (
            <span className="text-xs text-muted-foreground">
              {folder._count.files}
            </span>
          )}
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 opacity-0 group-hover:opacity-100"
            >
              <MoreVertical className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onAddSubfolder(folder.id)}>
              <Plus className="ml-2 h-4 w-4" />
              افزودن زیرپوشه
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onEdit(folder)}>
              ویرایش
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onDelete(folder)}
              className="text-destructive"
            >
              حذف
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {expanded && hasChildren && (
        <div>
          {folder.children!.map((child) => (
            <FolderNode
              key={child.id}
              folder={child}
              level={level + 1}
              selectedId={selectedId}
              onSelect={onSelect}
              onAddSubfolder={onAddSubfolder}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface MediaFolderTreeProps {
  folders: MediaFolder[];
  selectedFolder: MediaFolder | null;
  onSelectFolder: (folder: MediaFolder | null) => void;
  onAddFolder: (parentId?: string) => void;
  onEditFolder: (folder: MediaFolder) => void;
  onDeleteFolder: (folder: MediaFolder) => void;
}

export function MediaFolderTree({
  folders,
  selectedFolder,
  onSelectFolder,
  onAddFolder,
  onEditFolder,
  onDeleteFolder,
}: MediaFolderTreeProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-2">
        <h3 className="text-sm font-semibold">پوشه‌ها</h3>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={() => onAddFolder()}
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      <div className="space-y-0.5">
        <button
          onClick={() => onSelectFolder(null)}
          className={cn(
            "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm transition hover:bg-accent/50",
            !selectedFolder && "bg-primary/10 text-primary"
          )}
        >
          <Folder className="h-4 w-4" />
          <span>همه فایل‌ها</span>
        </button>

        {folders.map((folder) => (
          <FolderNode
            key={folder.id}
            folder={folder}
            level={0}
            selectedId={selectedFolder?.id || null}
            onSelect={onSelectFolder}
            onAddSubfolder={(parentId) => onAddFolder(parentId)}
            onEdit={onEditFolder}
            onDelete={onDeleteFolder}
          />
        ))}
      </div>
    </div>
  );
}
