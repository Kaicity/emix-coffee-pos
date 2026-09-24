-- Migration: 20260923000000_update_size_names.sql
-- Description: Normalize product size names to standard S (Nhỏ), M (Vừa), L (Lớn)

UPDATE product_sizes
SET name = 'Size S (Nhỏ)'
WHERE name ILIKE '%size s%' OR (name ILIKE '%(vừa)%' AND name NOT ILIKE '%size m%');

UPDATE product_sizes
SET name = 'Size M (Vừa)'
WHERE name ILIKE '%size m%' OR (name ILIKE '%(lớn)%' AND name NOT ILIKE '%size l%');

UPDATE product_sizes
SET name = 'Size L (Lớn)'
WHERE name ILIKE '%size l%' OR name ILIKE '%(đại)%';
