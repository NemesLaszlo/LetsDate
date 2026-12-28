import { defineConfig } from '@hey-api/openapi-ts';

/**
 * `npm run api` writes the client from the description of the API, which the backend keeps in its folder. Its functions only
 * make the request. `Server` in src/app/api/server sends it, so that Angular can cancel it when a page asks for something else.
 */
export default defineConfig({
  input: '../Backend/openapi.json',
  output: 'src/app/api/generated',
  plugins: [
    '@hey-api/client-angular',
    '@hey-api/typescript',
    { name: '@angular/common', httpRequests: true, httpResources: false },
  ],
});
