import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  NavLink,
  Outlet,
  Scripts,
  ScrollRestoration,
} from 'react-router';
import type { ReactNode } from 'react';
import '../../frontend/comparison.css';

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>DotnetSpa - React</title>
        <Meta />
        <Links />
      </head>
      <body>
        <header className="site-header">
          <nav aria-label="Main">
            <Link className="site-brand" to="/">
              DotnetSpa
            </Link>
            <NavLink to="/dashboard">Dashboard</NavLink>
          </nav>
        </header>
        <main className="site-main">{children}</main>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: { error: unknown }) {
  return (
    <>
      <h1>
        {isRouteErrorResponse(error) && error.status === 404
          ? 'Page not found'
          : 'Unexpected error'}
      </h1>
      <Link to="/dashboard">Back to dashboard</Link>
    </>
  );
}
