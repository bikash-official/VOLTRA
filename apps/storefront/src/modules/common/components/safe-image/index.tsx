"use client"

import { buildUnsplashSrcSet, optimizeUnsplashUrl } from "@/lib/util/home-media"
import Image, { type ImageProps } from "next/image"
import type { ReactNode } from "react"
import { useState } from "react"

export interface SafeImageProps extends Omit<ImageProps, "onError"> {
  fallback?: ReactNode
  onLoadError?: () => void
}

/**
 * Resilient Next.js Image wrapper that emits responsive srcset variants for
 * remote photography under unoptimized mode and never leaves broken image icons.
 */
export default function SafeImage({
  fallback,
  onLoadError,
  alt,
  src,
  fill,
  sizes,
  priority,
  loading,
  fetchPriority,
  className,
  style,
  width,
  height,
  draggable,
  ...rest
}: SafeImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const srcKey = typeof src === "string" ? src : ""

  if (!src || (srcKey && failedSrc === srcKey)) {
    return (
      <>
        {fallback ?? (
          <div
            role="img"
            aria-label={alt}
            className="flex h-full w-full items-center justify-center bg-gradient-to-br from-corewave-navy to-corewave-slate text-xs font-mono text-corewave-cyan/80 p-3 text-center"
          >
            {alt}
          </div>
        )}
      </>
    )
  }

  const responsiveSrcSet = srcKey
    ? buildUnsplashSrcSet(srcKey, [
        { width: 360, quality: 50 },
        { width: 480, quality: 60 },
        { width: 640, quality: 66 },
      ])
    : undefined
  if (responsiveSrcSet) {
    const mobileSrc = optimizeUnsplashUrl(srcKey, 360, 50)
    const resolvedSrc = optimizeUnsplashUrl(srcKey, priority ? 480 : 380, 60)
    const fillStyle = fill
      ? {
          position: "absolute" as const,
          height: "100%",
          width: "100%",
          inset: "0px",
          ...style,
        }
      : style

    return (
      <picture className={fill ? "contents" : undefined}>
        <source media="(max-width: 639px)" srcSet={mobileSrc} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={resolvedSrc}
          srcSet={responsiveSrcSet}
          sizes={sizes || "(max-width: 767px) 360px, 33vw"}
          alt={alt}
          width={width}
          height={height}
          loading={priority ? "eager" : loading ?? "lazy"}
          decoding={priority ? "sync" : "async"}
          fetchPriority={fetchPriority ?? (priority ? "high" : "low")}
          draggable={draggable}
          className={className}
          style={fillStyle}
          onError={() => {
            setFailedSrc(srcKey)
            onLoadError?.()
          }}
        />
      </picture>
    )
  }

  return (
    <Image
      {...rest}
      src={src}
      alt={alt}
      fill={fill}
      sizes={sizes}
      priority={priority}
      loading={priority ? "eager" : loading ?? "lazy"}
      fetchPriority={fetchPriority}
      width={width}
      height={height}
      draggable={draggable}
      className={className}
      style={style}
      onError={() => {
        setFailedSrc(srcKey || "failed")
        onLoadError?.()
      }}
    />
  )
}
