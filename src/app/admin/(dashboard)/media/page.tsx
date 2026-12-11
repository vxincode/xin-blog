import type { Metadata } from "next";
import { MediaLibrary } from "@/components/admin/media-library";
import { PageHeader } from "@/components/admin/page-header";

export const metadata: Metadata = {
  title: "媒体库",
};

export default function AdminMediaPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="媒体库"
        description="统一管理上传的图片：本地磁盘或对象存储（MinIO / S3 兼容）。"
      />
      <MediaLibrary />
    </div>
  );
}
