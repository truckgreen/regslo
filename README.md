<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/0ee5d87f-6537-4f75-be2c-7b0b46b6b66b

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Datos y despliegue

En el primer arranque, el servidor restaura `seed/wrapped.json` en `SHARED_DATA_DIR`. La marca de restauración se guarda junto a los datos para que los siguientes reinicios no vuelvan a reemplazar los cambios. En Render, `SHARED_DATA_DIR` apunta al disco persistente montado en `/var/data`.
