-- Add the six sample products currently shown in the Crochet by Chandu shop.
-- This can be run once after the initial schema migration.

insert into public.products (slug, name, category, description, image_url, sort_order)
values
  ('colourful-headbands', 'Colourful crochet headbands', 'hair', 'Pick a shade that feels like you.', '/images/headbands-collage.png', 1),
  ('bow-hair-ties', 'Bow hair ties', 'hair', 'A little pop of handmade colour.', '/images/image.png', 2),
  ('character-keychains', 'Character keychains', 'keychains', 'Tiny companions for your keys or bag.', '/images/keychains-and-hair-ties.png', 3),
  ('flower-headband', 'Flower detail headband', 'hair', 'Made in colours you love.', '/images/black-flower-headband.png', 4),
  ('custom-colour-headband', 'Your favourite colour', 'hair', 'Ask Chandu about a custom shade.', '/images/red-green-headbands.png', 5),
  ('one-of-a-kind', 'Something a little different', 'other', 'Ask about other crochet ideas.', '/images/blue-crochet-favourites.png', 6)
on conflict (slug) do nothing;
