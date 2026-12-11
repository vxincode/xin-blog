"use client";

import { Loader2, Search, Upload } from "lucide-react";
import {
  MEDIA_ACCEPT,
  MediaDropZone,
  MediaGrid,
  MediaPager,
  useMediaList,
  useMediaUpload,
  type MediaItem,
} from "@/components/admin/media-library";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type { MediaItem };

/**
 * 选图弹窗：自包含的媒体库视图，支持搜索、分页与上传。
 * 点选一张图片后回调 onSelect 并关闭弹窗。
 */
export function MediaPicker({
  open,
  onOpenChange,
  onSelect,
  title = "选择图片",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (media: MediaItem) => void;
  title?: string;
}) {
  const list = useMediaList({ enabled: open });
  const { uploading, inputRef, uploadFiles } = useMediaUpload(list.refresh);

  function handleSelect(item: MediaItem) {
    onSelect(item);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>点击一张图片即可选中，也可以直接上传新图片。</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-56">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                value={list.query}
                onChange={(event) => list.setQuery(event.target.value)}
                placeholder="搜索文件名或存储键"
                aria-label="搜索文件名或存储键"
                className="pl-8"
              />
            </div>

            <Select
              value={list.storage}
              onValueChange={(value) => {
                list.setStorage(value as "all" | "local" | "s3");
                list.setPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-36" aria-label="存储位置">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部位置</SelectItem>
                <SelectItem value="local">本地磁盘</SelectItem>
                <SelectItem value="s3">对象存储</SelectItem>
              </SelectContent>
            </Select>

            <div className="ml-auto">
              <input
                ref={inputRef}
                type="file"
                accept={MEDIA_ACCEPT}
                multiple
                className="hidden"
                onChange={(event) => void uploadFiles(Array.from(event.target.files ?? []))}
              />
              <Button
                variant="outline"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <Upload aria-hidden="true" />
                )}
                上传
              </Button>
            </div>
          </div>

          <MediaDropZone onFiles={(files) => void uploadFiles(files)} className="p-2">
            <MediaGrid
              items={list.items}
              loading={list.loading}
              selectable
              onSelect={handleSelect}
              emptyText="没有找到符合条件的图片"
            />
          </MediaDropZone>

          <MediaPager
            page={list.pagination.page}
            totalPages={list.pagination.totalPages}
            total={list.pagination.total}
            onChange={list.setPage}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
