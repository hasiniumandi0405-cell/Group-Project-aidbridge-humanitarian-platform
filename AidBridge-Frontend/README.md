# AidBridge Frontend

A React + Vite project created from the supplied AidBridge frontend source.

## Requirements
- Node.js 20.19+ (or a current supported Node.js LTS)
- Visual Studio Code

## Run in Visual Studio Code
1. Extract this ZIP file.
2. Open the extracted `AidBridge-Frontend` folder in Visual Studio Code.
3. Open **Terminal → New Terminal**.
4. Run:

   ```bash
   npm install
   npm run dev
   ```

5. Open the local URL printed by Vite (usually http://localhost:5173).

## Production build

```bash
npm run build
npm run preview
```

## API configuration
The frontend defaults to `http://localhost:5000/api`. To change it, copy `.env.example` to `.env` and edit `VITE_API_BASE_URL`.

## Important notes
- The supplied UI uses demonstration/mock data and a simulated client-side sign-in. It is not production authentication.
- Tailwind CSS is loaded from its CDN in `index.html`, so an internet connection is needed for the Tailwind utility styling.
- The frontend alone does not include the ASP.NET Core backend or database.
