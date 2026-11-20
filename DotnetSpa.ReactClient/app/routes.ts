import { type RouteConfig, index, route } from '@react-router/dev/routes';

const routes = [
  index('routes/index.ts'),
  route('dashboard', 'routes/dashboard.tsx'),
] satisfies RouteConfig;

export default routes;
