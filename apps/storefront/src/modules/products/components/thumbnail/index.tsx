import PlaceholderImage from "@/modules/common/icons/placeholder-image"
import SafeImage from "@/modules/common/components/safe-image"
import { HttpTypes } from "@medusajs/types"
import { clx } from "@medusajs/ui"
import type { StaticImageData } from "next/image"
import React from "react"

export type ThumbnailImageSource = Pick<HttpTypes.StoreProductImage, "url"> | {
  url?: string | null
}

type ThumbnailProps = {
  thumbnail?: string | StaticImageData | null
  images?: ThumbnailImageSource[] | null
  size?: "small" | "medium" | "large" | "full" | "square"
  isFeatured?: boolean
  className?: string
  type?: "preview" | "full"
  alt?: string
  "data-testid"?: string
}

const Thumbnail: React.FC<ThumbnailProps> = ({
  thumbnail,
  images,
  size = "small",
  isFeatured,
  className,
  "data-testid": dataTestid,
  type,
  alt = "",
}) => {
  const initialImage: string | StaticImageData | undefined =
    thumbnail || images?.[0]?.url || undefined

  return (
    <div
      className={clx("relative w-full overflow-hidden", className, {
        "aspect-[11/14]": isFeatured,
        "aspect-[9/16]": !isFeatured && size !== "square",
        "aspect-[1/1]": size === "square",
        "w-[180px]": size === "small",
        "w-[290px]": size === "medium",
        "w-[440px]": size === "large",
        "w-full": size === "full",
      })}
      data-testid={dataTestid}
    >
      <ImageOrPlaceholder
        image={initialImage}
        size={size}
        type={type}
        alt={alt}
      />
    </div>
  )
}

const ImageOrPlaceholder = ({
  image,
  size,
  type,
  alt,
}: Pick<ThumbnailProps, "size" | "type" | "alt"> & {
  image?: string | StaticImageData
}) => {
  const placeholder = (
    <div className="w-full h-full absolute inset-0 flex items-center justify-center">
      <PlaceholderImage size={size === "small" ? 16 : 24} />
    </div>
  )

  return image ? (
    <SafeImage
      src={image}
      alt={alt || "Product thumbnail"}
      className={clx("absolute inset-0 object-contain", {
        "p-4": type === "full",
        "p-2": type === "preview",
      })}
      draggable={false}
      quality={50}
      sizes="(max-width: 576px) 280px, (max-width: 768px) 360px, (max-width: 992px) 480px, 800px"
      fill
      fallback={placeholder}
    />
  ) : (
    placeholder
  )
}

export default Thumbnail
