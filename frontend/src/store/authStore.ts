import { useSyncExternalStore } from "react";

export type AuthUser = {
  id: number;
  email: string;
  username: string;
};

export type AuthSession = {
  accessToken: string;
  user: AuthUser;
};

type AuthState = {
  accessToken: string | null;
  user: AuthUser | null;
};

const STORAGE_KEY = "fragments_auth";

function readStoredState(): AuthState {
  if (typeof window === "undefined") {
    return {
      accessToken: null,
      user: null,
    };
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);

  if (!raw) {
    return {
      accessToken: null,
      user: null,
    };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<AuthState>;

    const hasValidUser =
      parsed.user &&
      typeof parsed.user === "object" &&
      typeof parsed.user.id === "number" &&
      typeof parsed.user.email === "string" &&
      typeof parsed.user.username === "string";

    return {
      accessToken:
        typeof parsed.accessToken === "string" ? parsed.accessToken : null,
      user: hasValidUser ? parsed.user : null,
    };
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return {
      accessToken: null,
      user: null,
    };
  }
}

let state: AuthState = readStoredState();
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): AuthState {
  return state;
}

function persist(nextState: AuthState) {
  if (typeof window === "undefined") return;

  if (nextState.accessToken && nextState.user) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  } else {
    window.localStorage.removeItem(STORAGE_KEY);
  }
}

function setState(nextState: AuthState) {
  state = nextState;
  persist(nextState);
  emit();
}

export function useAuthStore() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  return {
    accessToken: snapshot.accessToken,
    user: snapshot.user,
    setSession: (session: AuthSession) => {
      setState({
        accessToken: session.accessToken,
        user: session.user,
      });
    },
    clearSession: () => {
      setState({
        accessToken: null,
        user: null,
      });
    },
  };
}

export const authStore = {
  getAccessToken(): string | null {
    return state.accessToken;
  },

  getUser(): AuthUser | null {
    return state.user;
  },

  setSession(session: AuthSession) {
    setState({
      accessToken: session.accessToken,
      user: session.user,
    });
  },

  clearSession() {
    setState({
      accessToken: null,
      user: null,
    });
  },
};
