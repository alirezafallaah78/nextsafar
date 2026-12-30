"use client";

import { useEffect, useState } from "react";
import {
  Upload,
  Search,
  FolderPlus,
  RefreshCw,
  Trash2,
  FolderInput,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Panel } from "@/components/dashboard/panel";
import { apiError } from "@/lib/tours-api";

import { MediaFolderTree } from "@/components/media/media-folder-tree";
import { MediaFileGrid } from "@/components/media/media-file-grid";

import {
  listMediaFolders,
  createMediaFolder,
  deleteMediaFolder,
  listMediaFiles,
  uploadMediaFile,
  deleteMediaFile,
  bulkDeleteMediaFiles,
  bulkMoveMediaFiles,
  type MediaFolder,
  type MediaFile,
} from "@/lib/media-api";

export default function MediaPage() {
  const { toast } = useToast();

  // State
  const [folders, setFolders] = useState<MediaFolder[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<MediaFolder | null>(null);
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  // Selection
  const [selectedFileIds, setSelectedFileIds] = useState<Set<string>>(new Set());

  // Search
  const [searchQuery, setSearchQuery] = useState("");

  // Dialogs
  const [showNewFolderDialog, setShowNewFolderDialog] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderParentId, setNewFolderParentId] = useState<string | undefined>();

  // File input
  const fileInputRef = useState<HTMLInputElement | null>(null);

  // Load data
  const loadFolders = async () => {
    try {
      const data = await listMediaFolders();
      setFolders(data);
    } catch (error) {
      toast({
        title: "خطا در بارگذاری پوشه‌ها",
        description: apiError(error),
        variant: "destructive",
      });
    }
  };

  const loadFiles = async () => {
    setLoading(true);
    try {
      const { data } = await listMediaFiles({
        folderId: selectedFolder ? selectedFolder.id : null,
        search: searchQuery || undefined,
      });
      setFiles(data);
    } catch (error) {
      toast({
        title: "خطا در بارگذاری فایل‌ها",
        description: apiError(error),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFolders();
  }, []);

  useEffect(() => {
    loadFiles();
  }, [selectedFolder, searchQuery]);

  // Handlers
  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;

    try {
      await createMediaFolder({
        name: newFolderName,
        parentId: newFolderParentId,
      });
      toast({ title: "پوشه ایجاد شد" });
      setShowNewFolderDialog(false);
      setNewFolderName("");
      setNewFolderParentId(undefined);
      loadFolders();
    } catch (error) {
      toast({
        title: "خطا در ایجاد پوشه",
        description: apiError(error),
        variant: "destructive",
      });
    }
  };

  const handleDeleteFolder = async (folder: MediaFolder) => {
    if (!confirm(`آیا از حذف پوشه "${folder.name}" مطمئن هستید؟`)) return;

    try {
      await deleteMediaFolder(folder.id);
      toast({ title: "پوشه حذف شد" });
      if (selectedFolder?.id === folder.id) {
        setSelectedFolder(null);
      }
      loadFolders();
    } catch (error) {
      toast({
        title: "خطا در حذف پوشه",
        description: apiError(error),
        variant: "destructive",
      });
    }
  };

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const filesList = event.target.files;
    if (!filesList || filesList.length === 0) return;

    setUploading(true);
    let successCount = 0;

    try {
      for (const file of Array.from(filesList)) {
        await uploadMediaFile(file, selectedFolder?.id);
        successCount++;
      }
      toast({ title: `${successCount} فایل آپلود شد` });
      loadFiles();
      loadFolders();
    } catch (error) {
      toast({
        title: "خطا در آپلود",
        description: apiError(error),
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      if (event.target) event.target.value = "";
    }
  };

  const handleDeleteFile = async (file: MediaFile) => {
    if (!confirm(`آیا از حذف "${file.name}" مطمئن هستید؟`)) return;

    try {
      await deleteMediaFile(file.id);
      toast({ title: "فایل حذف شد" });
      loadFiles();
      loadFolders();
    } catch (error) {
      toast({
        title: "خطا در حذف فایل",
        description: apiError(error),
        variant: "destructive",
      });
    }
  };

  const handleBulkDelete = async () => {
    if (selectedFileIds.size === 0) return;
    if (!confirm(`آیا از حذف ${selectedFileIds.size} فایل مطمئن هستید؟`)) return;

    try {
      await bulkDeleteMediaFiles(Array.from(selectedFileIds));
      toast({ title: "فایل‌ها حذف شدند" });
      setSelectedFileIds(new Set());
      loadFiles();
      loadFolders();
    } catch (error) {
      toast({
        title: "خطا در حذف فایل‌ها",
        description: apiError(error),
        variant: "destructive",
      });
    }
  };

  const handleCopyUrl = async (file: MediaFile) => {
    try {
      await navigator.clipboard.writeText(file.url);
      toast({ title: "لینک کپی شد" });
    } catch {
      toast({ title: "خطا در کپی", variant: "destructive" });
    }
  };

  const handleMove = async (file: MediaFile) => {
    toast({ title: "قابلیت جابجایی به زودی..." });
  };

  const handleSelectFile = (id: string, selected: boolean) => {
    const newSet = new Set(selectedFileIds);
    if (selected) {
      newSet.add(id);
    } else {
      newSet.delete(id);
    }
    setSelectedFileIds(newSet);
  };

  const handleSelectAll = (selected: boolean) => {
    if (selected) {
      setSelectedFileIds(new Set(files.map(f => f.id)));
    } else {
      setSelectedFileIds(new Set());
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">گالری رسانه</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            مدیریت تصاویر و فایل‌های تور، هتل و دسته‌بندی‌ها
          </p>
        </div>

        <div className="flex gap-2">
          {selectedFileIds.size > 0 && (
            <Button variant="destructive" onClick={handleBulkDelete}>
              <Trash2 className="ml-2 h-4 w-4" />
              حذف ({selectedFileIds.size})
            </Button>
          )}
          <Button
            onClick={() => {
              const input = document.createElement("input");
              input.type = "file";
              input.multiple = true;
              input.accept = "image/*";
              input.onchange = (e) => handleUpload(e as any);
              input.click();
            }}
            disabled={uploading}
          >
            <Upload className="ml-2 h-4 w-4" />
            {uploading ? "در حال آپلود..." : "آپلود فایل"}
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid gap-6 lg:grid-cols-4">
        {/* Sidebar - Folders */}
        <Panel title="پوشه‌ها" className="lg:col-span-1">
          <MediaFolderTree
            folders={folders}
            selectedFolder={selectedFolder}
            onSelectFolder={setSelectedFolder}
            onAddFolder={(parentId) => {
              setNewFolderParentId(parentId);
              setShowNewFolderDialog(true);
            }}
            onEditFolder={() => {}}
            onDeleteFolder={handleDeleteFolder}
          />
        </Panel>

        {/* Main - Files */}
        <Panel
          title={selectedFolder ? selectedFolder.name : "همه فایل‌ها"}
          className="lg:col-span-3"
          action={
            <div className="relative">
              <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="جستجو..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-64 pr-10"
              />
            </div>
          }
        >
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <RefreshCw className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <MediaFileGrid
              files={files}
              selectedIds={selectedFileIds}
              onSelectFile={handleSelectFile}
              onSelectAll={handleSelectAll}
              onPreview={() => {}}
              onDelete={handleDeleteFile}
              onCopyUrl={handleCopyUrl}
              onMove={handleMove}
            />
          )}
        </Panel>
      </div>

      {/* New Folder Dialog */}
      <Dialog open={showNewFolderDialog} onOpenChange={setShowNewFolderDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ایجاد پوشه جدید</DialogTitle>
            <DialogDescription>
              یک نام برای پوشه جدید وارد کنید
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>نام پوشه</Label>
              <Input
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="مثال: تصاویر تورهای اروپا"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNewFolderDialog(false)}>
              انصراف
            </Button>
            <Button onClick={handleCreateFolder} disabled={!newFolderName.trim()}>
              ایجاد
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
