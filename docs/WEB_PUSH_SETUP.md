# Web Push setup

This enables push notifications for the mobile website/PWA. Native Capacitor
Android push uses Firebase Cloud Messaging; see
[`FCM_SETUP.md`](./FCM_SETUP.md) for that separate setup.

## Configure Supabase

Run [`20261214133000_web_push.sql`](../supabase/migrations/20261214133000_web_push.sql)
in the Supabase SQL Editor. It creates the per-user push subscription table and
adds delivery tracking for notifications.

## Configure environment variables

Generate one VAPID key pair with:

```sh
npx web-push generate-vapid-keys
```

Keep the private key secret. Set these variables locally and in the production
deployment environment:

```text
NEXT_PUBLIC_WEB_PUSH_VAPID_PUBLIC_KEY=<generated public key>
WEB_PUSH_VAPID_PRIVATE_KEY=<generated private key>
WEB_PUSH_VAPID_SUBJECT=mailto:<address you control>
SUPABASE_SERVICE_ROLE_KEY=<Supabase service-role key>
CRON_SECRET=<long random secret>
```

For example, generate a cron secret locally with `openssl rand -base64 32`.
Never commit private keys, the service-role key, or the cron secret.
The service-role key is also used by the account-deletion flow in Settings.

## Enable on a phone

Deploy over HTTPS, sign in, open **Notifications**, select **Enable on this
device**, and allow notifications in the browser prompt. On iPhone or iPad,
install Story OS to the Home Screen before enabling notifications. Push
notification titles and message previews are delivered through the browser's
push service.

The configured Vercel Cron runs at 18:00 UTC daily so notification conditions
are checked even when Story OS is closed. Visiting the app can also generate
notifications. The current schedule is daily; change the cron schedule only if
the deployment plan supports a more frequent interval.
