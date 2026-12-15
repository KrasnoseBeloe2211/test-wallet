-- This is an empty migration.

SELECT setval(
  pg_get_serial_sequence('public.transactions', 'id'),
  COALESCE(MAX(id), 0),
  true
) FROM public.transactions