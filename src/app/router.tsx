import { createBrowserRouter } from 'react-router-dom'
import { AppShell } from '@/components/AppShell'
import { RequireAdmin, RequireAuth, RequireModerator } from '@/components/guards'
import { LandingPage } from '@/pages/LandingPage'
import { BrowsePage } from '@/pages/BrowsePage'
import { PostDetailPage } from '@/pages/PostDetailPage'
import { CreatePostPage } from '@/pages/CreatePostPage'
import { EditPostPage } from '@/pages/EditPostPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { MyResponsesPage } from '@/pages/MyResponsesPage'
import { OwnerResponsesPage } from '@/pages/OwnerResponsesPage'
import { ModerationPage } from '@/pages/ModerationPage'
import { AdminCustodyPage } from '@/pages/AdminCustodyPage'
import { LoginPage } from '@/pages/auth/LoginPage'
import { RegisterPage } from '@/pages/auth/RegisterPage'
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage'
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage'
import { PrivacyPage, RulesPage } from '@/pages/StaticPages'
import { NotFoundPage } from '@/pages/NotFoundPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'browse', element: <BrowsePage /> },
      { path: 'posts/:postId', element: <PostDetailPage /> },
      {
        path: 'posts/new',
        element: (
          <RequireAuth>
            <CreatePostPage />
          </RequireAuth>
        ),
      },
      {
        path: 'posts/:postId/edit',
        element: (
          <RequireAuth>
            <EditPostPage />
          </RequireAuth>
        ),
      },
      {
        path: 'dashboard',
        element: (
          <RequireAuth>
            <DashboardPage />
          </RequireAuth>
        ),
      },
      {
        path: 'dashboard/responses',
        element: (
          <RequireAuth>
            <MyResponsesPage />
          </RequireAuth>
        ),
      },
      {
        path: 'dashboard/posts/:postId/responses',
        element: (
          <RequireAuth>
            <OwnerResponsesPage />
          </RequireAuth>
        ),
      },
      {
        path: 'moderation',
        element: (
          <RequireModerator>
            <ModerationPage />
          </RequireModerator>
        ),
      },
      {
        path: 'admin',
        element: (
          <RequireAdmin>
            <AdminCustodyPage />
          </RequireAdmin>
        ),
      },
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      { path: 'forgot-password', element: <ForgotPasswordPage /> },
      { path: 'reset-password', element: <ResetPasswordPage /> },
      { path: 'privasi', element: <PrivacyPage /> },
      { path: 'aturan', element: <RulesPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])