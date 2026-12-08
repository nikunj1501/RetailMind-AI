import { ImageOff } from 'lucide-react';
import { cn } from '../../utils/utils';

function productImageSrc(product) {
  if (!product) return '';
  if (Array.isArray(product.images) && product.images.length > 0) return product.images[0];
  return product.imageUrl || '';
}

export default function ProductImage({ product, src, className, iconClassName, alt }) {
  const url = src ?? productImageSrc(product);

  if (!url) {
    return (
      <div className={cn('flex items-center justify-center bg-muted border border-border shrink-0', className)}>
        <ImageOff className={cn('w-4 h-4 text-muted-foreground', iconClassName)} />
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt || product?.title || product?.name || 'Product'}
      className={cn('object-cover', className)}
    />
  );
}
