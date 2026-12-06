-- Add Chandu's second product collection: crochet keychains and hair ties.
-- This migration adds these products without changing the existing headbands.

insert into public.products (slug, name, category, description, image_url, secondary_image_url, is_active, sort_order)
values
  ('character-keychain-trio', 'Colourful Character Keychains', 'keychains', 'A cheerful trio of tiny crochet character keychains in yellow, blue, and pink. Ask Chandu about colour options.', '/images/products/character-keychain-trio.jpg', '/images/products/character-keychain-trio-styled.png', true, 60),
  ('black-bow-hair-tie', 'Black Crochet Bow Hair Tie', 'hair', 'A soft black crochet bow attached to a hair elastic. A simple handmade accent for everyday hairstyles.', '/images/products/black-bow-hair-tie.jpg', '/images/products/black-bow-hair-tie-styled.png', true, 70),
  ('cherry-hair-tie', 'Cherry Crochet Hair Tie', 'hair', 'A playful crochet cherry detail with dark leaves on a hair elastic. Ask about colour or design variations.', '/images/products/cherry-hair-tie.jpg', '/images/products/cherry-hair-tie-styled.png', true, 80),
  ('crochet-bat-keychain', 'Black Crochet Bat Keychain', 'keychains', 'A little black crocheted bat finished as a keychain. Ask Chandu about custom colours or other small character ideas.', '/images/products/crochet-bat-keychain.jpg', '/images/products/crochet-bat-keychain-styled.png', true, 90),
  ('red-bow-hair-ties', 'Red Crochet Bow Hair Ties', 'hair', 'A pair of red crochet bows attached to hair elastics. A bright handmade pop of colour for ponytails or braids.', '/images/products/red-bow-hair-ties.jpg', '/images/products/red-bow-hair-ties-styled.png', true, 100)
on conflict (slug) do update set
  name = excluded.name,
  category = excluded.category,
  description = excluded.description,
  image_url = excluded.image_url,
  secondary_image_url = excluded.secondary_image_url,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order;
