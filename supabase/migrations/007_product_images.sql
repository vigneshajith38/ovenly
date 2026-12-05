-- Migration 007: Add support for multiple product images
ALTER TABLE products
ADD COLUMN IF NOT EXISTS images JSONB DEFAULT '[]'::jsonb;

COMMENT ON COLUMN products.images IS 'Ordered list of product image URLs (first image matches image_path cover image)';
