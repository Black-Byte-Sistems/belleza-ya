-- Optional studio product photography URL / sanitized image data URI for storefront items
ALTER TABLE catalog_items
  ADD COLUMN IF NOT EXISTS image_url TEXT;
