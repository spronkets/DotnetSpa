# DotnetSpa

Four frontend implementations of the same customer dashboard, backed by one ASP.NET Core Web API. Compare the frameworks and their code, not differences in the feature set or design.

| Client  | Local dashboard                                   | Implementation                                                             |
| ------- | ------------------------------------------------- | -------------------------------------------------------------------------- |
| Angular | [localhost:4200](http://localhost:4200/dashboard) | Standalone components, signals, typed HTTP requests, and RxJS cancellation |
| React   | [localhost:5173](http://localhost:5173/dashboard) | React Router, hooks, and controlled forms                                  |
| Svelte  | [localhost:5174](http://localhost:5174/dashboard) | SvelteKit routes, Svelte 5 runes, and native bindings                      |
| Vue 3   | [localhost:5175](http://localhost:5175/dashboard) | Vue Router, Composition API, and template bindings                         |

All four redirect `/` to `/dashboard` and share the customer/order API contract, responsive stylesheet, edit and delete behavior, and loading, empty, retry, and not-found states. Vue's [Vuex dashboard](http://localhost:5175/vuex-dashboard) remains a separate example and is not included in the comparison.

## Run locally

Use Node.js 24 and the .NET SDK required by [the API project](./DotnetSpa.WebApi/DotnetSpa.WebApi.csproj). From the repository root, install the locked dependencies:

```powershell
npm ci
Get-ChildItem -Directory DotnetSpa.*Client | ForEach-Object {
    npm --prefix $_.FullName ci
    if ($LASTEXITCODE -ne 0) { throw "Install failed: $($_.Name)" }
}
npx playwright install chromium
```

If the API is not already running, start it:

```powershell
dotnet dev-certs https --trust
dotnet run --project .\DotnetSpa.WebApi --launch-profile https
```

Check `https://localhost:44314/api/ping` for `Pong!`. Then run `npm run dev` in each client directory in separate terminals and open the dashboard links above. The clients contact the API directly over HTTPS. To use a different API origin, serve the client HTML with `<meta name="api-origin" content="https://your-api-origin">` and allow the client origin in the API's CORS settings.

If the browser still reports an expired certificate after a restart on Windows, check that Kestrel is not configured to use an old development PFX. For a local launch using a trusted `localhost` certificate in the current user's store, set these in the API terminal before starting it:

```powershell
$env:Kestrel__Certificates__Default__Subject = 'localhost'
$env:Kestrel__Certificates__Default__Store = 'My'
$env:Kestrel__Certificates__Default__Location = 'CurrentUser'
dotnet run --project .\DotnetSpa.WebApi --launch-profile https
```

The API stores customers and orders in memory; restarting it resets the sample data.

## Fair comparison checks

Run these commands from the root:

```powershell
npm run lint    # One TypeScript baseline, plus framework-specific rules
npm run check   # Each framework's native type checker
npm run build   # All four production builds
npm test        # The same Playwright cases against each client
```

Formatting uses the root Prettier configuration and Svelte plugin for every client.
ESLint's conflicting formatting rules are disabled consistently; correctness and
framework-specific rules remain enabled.
Run `npm run format` from the root or any client directory. Prettier and its
Svelte plugin are installed at the root so manually invoked formatting tools
can resolve them from every client.

Playwright starts missing dev servers automatically. The default tests intercept API calls to exercise failure, retry, update, and delete behavior without altering real data. To verify the running API and capture desktop and mobile screenshots in `test-results`, run the read-only live cases:

```powershell
$env:DOTNETSPA_LIVE = '1'
npm run test:live
```

Each client also exposes `npm run lint`, `npm run check`, `npm test`, and `npm run build` in its own directory. Angular's additional native unit test is available through `npm run test:unit` in the Angular directory.

## Docker

The repository includes [Docker examples](./docker-compose.yml). Use the local workflow above for the four-client comparison.
