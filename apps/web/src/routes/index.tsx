import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  redirect,
} from '@tanstack/react-router'
import { DashboardPage } from '@/pages/dashboard'
import { ChannelsPage } from '@/pages/channels'
import { ChannelDetailsPage } from '@/pages/channel-details'
import { CollectionsPage } from '@/pages/collections'
import { MetricsPage } from '@/pages/metrics'
import { ComparePage } from '@/pages/compare'
import { ThemesPage } from '@/pages/themes'
import { ThemeDetailsPage } from '@/pages/theme-details'
import { ProvidersPage } from '@/pages/providers'
import { ProviderDetailsPage } from '@/pages/provider-details'
import { LoginPage } from '@/pages/login'
import { UsersPage } from '@/pages/users'
import { GuidePage } from '@/pages/guide'

// Helper to check authentication
function isAuthenticated() {
  return !!localStorage.getItem('token')
}

// Root route
const rootRoute = createRootRoute({
  component: Outlet,
})

// Login route (public)
const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  component: LoginPage,
})

// Dashboard route (protected)
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: DashboardPage,
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({ to: '/login' })
    }
  },
})

// Channels routes (protected)
const channelsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/channels',
  component: ChannelsPage,
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({ to: '/login' })
    }
  },
})

const channelDetailsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/channels/$channelId',
  component: ChannelDetailsPage,
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({ to: '/login' })
    }
  },
})

// Recent collections route (protected); filters live in the search params
const collectionsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/collections',
  component: CollectionsPage,
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({ to: '/login' })
    }
  },
})

// Metrics route (protected)
const metricsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/metrics',
  component: MetricsPage,
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({ to: '/login' })
    }
  },
  validateSearch: (search: Record<string, unknown>) => {
    return {
      channelId: (search.channelId as string) || undefined,
    }
  },
})

// The old placeholder page for pages management now points to the channel list
const pagesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/pages',
  beforeLoad: () => {
    throw redirect({ to: '/channels' })
  },
})

// Compare route (protected)
const compareRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/compare',
  component: ComparePage,
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({ to: '/login' })
    }
  },
})

// Themes routes (protected)
const themesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/themes',
  component: ThemesPage,
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({ to: '/login' })
    }
  },
})

const themeDetailsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/themes/$theme',
  component: ThemeDetailsPage,
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({ to: '/login' })
    }
  },
})

// Providers route (protected)
const providersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/providers',
  component: ProvidersPage,
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({ to: '/login' })
    }
  },
})

const providerDetailsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/providers/$providerId',
  component: ProviderDetailsPage,
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({ to: '/login' })
    }
  },
})

// Users route (protected)
const usersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/users',
  component: UsersPage,
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({ to: '/login' })
    }
  },
})

// Guide route (protected)
const guideRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/guide',
  component: GuidePage,
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({ to: '/login' })
    }
  },
})

// Create route tree
const routeTree = rootRoute.addChildren([
  loginRoute,
  indexRoute,
  channelsRoute,
  channelDetailsRoute,
  collectionsRoute,
  pagesRoute,
  metricsRoute,
  compareRoute,
  themesRoute,
  themeDetailsRoute,
  providersRoute,
  providerDetailsRoute,
  usersRoute,
  guideRoute,
])

// Create router
export const router = createRouter({ routeTree })

// Register router for type safety
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
