# Firebase push setup for Android

The native Capacitor Android app uses Firebase Cloud Messaging (FCM). Browser
and PWA notifications continue to use the separate VAPID/Supabase flow in
[`WEB_PUSH_SETUP.md`](./WEB_PUSH_SETUP.md).

## Firebase Console

1. Register the Android app with package name `app.vercel.storyyos`.
2. Download `google-services.json` into `android/app/google-services.json`.
3. In **Project settings → Cloud Messaging**, leave Firebase Cloud Messaging
   API (V1) enabled. Do not use a legacy server key.
4. In **Project settings → Service accounts**, generate a private key for the
   backend sender. Store it as the server-only `FIREBASE_SERVICE_ACCOUNT_JSON`
   environment variable locally and in the production deployment environment.
   Never put this service-account JSON in the Android app or commit it.

The regular `google-services.json` app configuration and the backend service
account private key are different files; only the former belongs under
`android/app`.

## Apply the database migration

Run [`20261215180000_fcm_push.sql`](../supabase/migrations/20261215180000_fcm_push.sql)
in the Supabase SQL Editor. It creates the user-owned Firebase installation
table and per-notification FCM delivery tracking.

## Build and enable on Android

The messaging plugin is compatible with Capacitor 9. The app manifest enables
Firebase Installation IDs and disables automatic registration until the user
opts in. Sync and build the Android project after configuration:

```sh
npx cap sync android
npx cap open android
```

Install the app on an Android device or emulator with Google Play services,
sign in, open **Notifications**, and choose **Enable on this device**. Android
13 and later will ask for notification permission.

## Server delivery

The backend sends FCM HTTP v1 messages using the service account JSON. The
sender targets Firebase Installation IDs and sends both notification content
and a Story OS link. FCM credentials are read only by server-side code.

The Vercel Cron endpoint requires the existing `CRON_SECRET`,
`SUPABASE_SERVICE_ROLE_KEY`, and Supabase URL settings. Notification refreshes
can also trigger delivery while Story OS is open.
