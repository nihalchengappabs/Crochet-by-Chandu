-- Replace the sample catalogue with Chandu's five headbands and add support for a second product photo.
alter table public.products
  add column if not exists secondary_image_url text;

-- Keep old records for reference, but remove them from the customer-facing catalogue.
update public.products
set is_active = false
where is_active = true;

insert into public.products (slug, name, category, description, image_url, secondary_image_url, is_active, sort_order)
values
  ('black-open-stitch-tie-headband', 'Black Open-Stitch Tie Headband', 'hair', 'A black crocheted headband with an airy open-stitch pattern and tie ends. Ask about fit and custom colours.', '/images/products/black-open-stitch-tie-headband.jpg', '/images/products/black-open-stitch-tie-headband-worn.png', true, 10),
  ('black-textured-crochet-headband', 'Black Textured Crochet Headband', 'hair', 'A softly textured black crochet headband with a wider curved shape. Handmade with care; ask about a comfortable fit.', '/images/products/black-textured-crochet-headband.jpg', '/images/products/black-textured-crochet-headband-worn.png', true, 20),
  ('red-open-stitch-tie-headband', 'Red Open-Stitch Tie Headband', 'hair', 'A bright red crocheted headband with an open stitch and tie ends. Ask Chandu about other colour options.', '/images/products/red-open-stitch-tie-headband.jpg', '/images/products/red-open-stitch-tie-headband-worn.png', true, 30),
  ('black-narrow-crochet-headband', 'Black Narrow Crochet Headband', 'hair', 'A simple black yarn headband with a narrower handmade shape. Share your preferred fit when you enquire.', '/images/products/black-narrow-crochet-headband.jpg', '/images/products/black-narrow-crochet-headband-worn.png', true, 40),
  ('black-grid-stitch-headband', 'Black Grid-Stitch Headband', 'hair', 'A black crochet headband featuring an open-grid stitch section. Ask about sizing and custom colours.', '/images/products/black-grid-stitch-headband.jpg', '/images/products/black-grid-stitch-headband-worn.png', true, 50)
on conflict (slug) do update set
  name = excluded.name,
  category = excluded.category,
  description = excluded.description,
  image_url = excluded.image_url,
  secondary_image_url = excluded.secondary_image_url,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order;