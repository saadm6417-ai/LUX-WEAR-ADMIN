-- SCHEDULE TEMPLATE: only run after storing secrets in Supabase Vault:
-- followers_sync_url (Edge Function URL)
-- followers_sync_secret (the x-sync-secret header value)
-- Enable pg_cron and pg_net extensions if not already enabled.
-- This job polls every 5 minutes. Ensure platform API permissions/tokens are valid.
select cron.unschedule('luxwear-followers-sync-5min')
where exists(select 1 from cron.job where jobname='luxwear-followers-sync-5min');
select cron.schedule(
  'luxwear-followers-sync-5min',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name='followers_sync_url' limit 1),
    headers := jsonb_build_object(
      'Content-Type','application/json',
      'x-sync-secret',(select decrypted_secret from vault.decrypted_secrets where name='followers_sync_secret' limit 1)
    ),
    body := '{}'::jsonb
  );
  $$
);
