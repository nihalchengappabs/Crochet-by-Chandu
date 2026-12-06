-- Add the sky-blue headband, red hair ties, and crochet octopus keychains.

insert into public.products (slug, name, category, description, image_url, secondary_image_url, is_active, sort_order)
values
  ('blue-open-stitch-tie-headband', 'Sky Blue Open-Stitch Tie Headband', 'hair', 'A sky-blue crochet headband with an airy open-stitch pattern, solid ends, and long tie cords. Handmade with care.', '/images/products/blue-open-stitch-tie-headband-worn.png', '/images/products/blue-open-stitch-tie-headband-flatlay.png', true, 110),
  ('red-crochet-hair-ties', 'Red Crochet Hair Ties', 'hair', 'A pair of red crochet hair ties with a small petal-like bow detail. A bright handmade accent for ponytails and braids.', '/images/products/red-crochet-hair-ties.jpg', '/images/products/red-crochet-hair-ties-styled.png', true, 120),
  ('octopus-keychains', 'Colourful Crochet Octopus Keychains', 'keychains', 'Three tiny crochet octopus companions in blue, yellow, and pink, each finished with a key ring. Ask about colour options.', '/images/products/octopus-keychains.jpg', '/images/products/octopus-keychains-styled.png', true, 130)
on conflict (slug) do update set
  name = excluded.name,
  category = excluded.category,
  description = excluded.description,
  image_url = excluded.image_url,
  secondary_image_url = excluded.secondary_image_url,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order;
