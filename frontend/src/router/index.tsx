import {
  createBrowserRouter,
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";
import LoginPage from "../pages/LoginPage";
import RegisterPage from "../pages/RegisterPage";
import AccountPage from "../pages/AccountPage";
import FindAccountPage from "../pages/FindAccountPage";
import LibraryPage from "../pages/LibraryPage";
import UploadPage from "../pages/UploadPage";
import VideoDetailPage from "../pages/VideoDetailPage";
import SearchPage from "../pages/SearchPage";
import CalendarPage from "../pages/CalendarPage";
import TagPage from "../pages/TagPage";
import FriendsPage from "../pages/FriendsPage";
import CommunityPage from "../pages/CommunityPage";
import FriendsFeedPage from "../pages/FriendsFeedPage";
import NotificationsPage from "../pages/NotificationsPage";
import { useAuthStore } from "../store/authStore";

function ProtectedLayout() {
  const { accessToken } = useAuthStore();
  const location = useLocation();

  if (!accessToken) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}

function PublicOnlyLayout() {
  const { accessToken } = useAuthStore();

  if (accessToken) {
    return <Navigate to="/library" replace />;
  }

  return <Outlet />;
}

export const router = createBrowserRouter([
  {
    element: <PublicOnlyLayout />,
    children: [
      {
        path: "/",
        element: <LoginPage />,
      },
      {
        path: "/login",
        element: <LoginPage />,
      },
      {
        path: "/register",
        element: <RegisterPage />,
      },
      {
        path: "/find-account",
        element: <FindAccountPage />,
      },
    ],
  },
  {
    element: <ProtectedLayout />,
    children: [
      {
        path: "/library",
        element: <LibraryPage />,
      },
      {
        path: "/upload",
        element: <UploadPage />,
      },
      {
        path: "/video/:id",
        element: <VideoDetailPage />,
      },
      {
        path: "/search",
        element: <SearchPage />,
      },
      {
        path: "/calendar",
        element: <CalendarPage />,
      },
      {
        path: "/tags",
        element: <TagPage />,
      },
      {
        path: "/friends",
        element: <FriendsPage />,
      },
      {
        path: "/friends-feed",
        element: <FriendsFeedPage />,
      },
      {
        path: "/community",
        element: <CommunityPage />,
      },
      {
        path: "/notifications",
        element: <NotificationsPage />,
      },
      {
        path: "/account",
        element: <AccountPage />,
      },
    ],
  },
  {
    path: "*",
    element: <Navigate to="/login" replace />,
  },
]);
