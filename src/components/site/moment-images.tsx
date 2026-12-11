"use client";

import {
  Lightbox,
  LightboxClose,
  LightboxContent,
  LightboxCounter,
  LightboxFooter,
  LightboxHeader,
  LightboxItem,
  LightboxMedia,
  LightboxNext,
  LightboxPrevious,
  LightboxSlide,
  LightboxSlides,
  LightboxTrigger,
  LightboxZoom,
  LightboxZoomIn,
  LightboxZoomOut,
} from "@/components/lightbox";
import { cn } from "@/lib/utils";

/** 说说图片：按数量自动选择列数，点击从缩略图放大进入灯箱（可滑动、缩放、下拉关闭） */
export function MomentImages({ images }: { images: string[] }) {
  const visible = images.slice(0, 9);
  const count = visible.length;
  if (count === 0) return null;

  const columns =
    count === 1 ? "grid-cols-1 max-w-sm" : count === 2 || count === 4 ? "grid-cols-2" : "grid-cols-3";

  return (
    <Lightbox>
      <div className={cn("mt-3 grid gap-2", columns)}>
        {visible.map((src, index) => (
          <LightboxTrigger
            key={`${src}-${index}`}
            itemId={`${index}`}
            className={cn(
              "overflow-hidden rounded-md border bg-muted",
              count === 1 ? "aspect-[4/3]" : "aspect-square",
            )}
          >
            {({ imageRef }) => (
              // 图片来自站长上传，域名不固定
              // eslint-disable-next-line @next/next/no-img-element
              <img
                ref={imageRef}
                src={src}
                alt=""
                loading="lazy"
                className="size-full object-cover"
              />
            )}
          </LightboxTrigger>
        ))}
      </div>

      <LightboxContent aria-label="图片预览">
        <LightboxSlides aria-label="图片" aria-roledescription="carousel">
          {visible.map((src, index) => (
            <LightboxSlide key={`${src}-${index}`}>
              <LightboxItem
                itemId={`${index}`}
                index={index}
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${count}`}
              >
                <LightboxZoom>
                  <LightboxMedia>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt=""
                      draggable={false}
                      className="max-h-full max-w-full object-contain"
                    />
                  </LightboxMedia>
                </LightboxZoom>
              </LightboxItem>
            </LightboxSlide>
          ))}
        </LightboxSlides>

        <LightboxHeader>
          <LightboxZoomOut />
          <LightboxZoomIn />
          <LightboxClose />
        </LightboxHeader>

        <LightboxFooter>
          <LightboxCounter />
        </LightboxFooter>

        <LightboxPrevious />
        <LightboxNext />
      </LightboxContent>
    </Lightbox>
  );
}
