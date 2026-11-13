"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { loginApi, registerApi, getCurrentUserApi, UserProfile } from "@/lib/api/auth";

export interface User {
  firstName: string;
  lastName: string;
  email: string;
  fullName?: string;
  accessToken?: string;
}

interface AuthContextType {
  currentUser: User | null;
  register: (user: { firstName: string; lastName: string; email: string; password?: string }) => Promise<{ success: boolean; error?: string }>;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string; user?: User }>;
  logout: () => void;
  isReady: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ACCESS_TOKEN_KEY = "sidra_access_token";
const CURRENT_USER_KEY = "sidra_current_user";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isReady, setIsReady] = useState(false);

  // Sync state from localStorage on mount and verify with backend
  useEffect(() => {
    const syncUser = async () => {
      try {
        const storedUser = localStorage.getItem(CURRENT_USER_KEY);
        const storedToken = localStorage.getItem(ACCESS_TOKEN_KEY);

        if (storedUser) {
          const parsed = JSON.parse(storedUser);
          setCurrentUser(parsed);
        }

        // If we have token, silently verify / sync with backend
        if (storedToken) {
          const profileRes = await getCurrentUserApi(storedToken);
          if (profileRes.success && profileRes.data) {
            const names = profileRes.data.fullName.split(" ");
            const userObj: User = {
              firstName: names[0] || "User",
              lastName: names.slice(1).join(" ") || "",
              email: profileRes.data.email,
              fullName: profileRes.data.fullName,
              accessToken: storedToken,
            };
            setCurrentUser(userObj);
            localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(userObj));
          }
        }
      } catch (err) {
        console.error("Failed to load user session", err);
      } finally {
        setIsReady(true);
      }
    };

    syncUser();

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === CURRENT_USER_KEY || e.key === ACCESS_TOKEN_KEY) {
        syncUser();
      }
    };

    const handleCustomAuthChange = () => {
      syncUser();
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("sidra-auth-change", handleCustomAuthChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("sidra-auth-change", handleCustomAuthChange);
    };
  }, []);

  // 1. Real Register function
  const register = async (newUser: {
    firstName: string;
    lastName: string;
    email: string;
    password?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    try {
      const fullName = `${newUser.firstName.trim()} ${newUser.lastName.trim()}`.trim();
      const res = await registerApi({
        fullName,
        email: newUser.email.trim(),
        password: newUser.password,
      });

      if (!res.success) {
        return { success: false, error: res.error || "Failed to create account." };
      }

      return { success: true };
    } catch (err) {
      console.error("Failed to register user", err);
      return { success: false, error: "Unable to complete registration. Please try again." };
    }
  };

  // 2. Real Login function
  const login = async (
    email: string,
    password: string
  ): Promise<{ success: boolean; error?: string; user?: User }> => {
    try {
      const loginRes = await loginApi({
        email: email.trim(),
        password,
      });

      if (!loginRes.success || !loginRes.data?.accessToken) {
        return {
          success: false,
          error: loginRes.error || "Invalid email or password.",
        };
      }

      const token = loginRes.data.accessToken;
      localStorage.setItem(ACCESS_TOKEN_KEY, token);

      // Try to fetch current user profile with token
      let sessionUser: User = {
        firstName: email.split("@")[0] || "User",
        lastName: "",
        email: email.trim(),
        accessToken: token,
      };

      const profileRes = await getCurrentUserApi(token);
      if (profileRes.success && profileRes.data) {
        const names = profileRes.data.fullName.split(" ");
        sessionUser = {
          firstName: names[0] || sessionUser.firstName,
          lastName: names.slice(1).join(" ") || "",
          email: profileRes.data.email,
          fullName: profileRes.data.fullName,
          accessToken: token,
        };
      }

      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(sessionUser));
      setCurrentUser(sessionUser);
      window.dispatchEvent(new Event("sidra-auth-change"));

      return { success: true, user: sessionUser };
    } catch (err) {
      console.error("Failed to login", err);
      return { success: false, error: "An unexpected error occurred during sign in." };
    }
  };

  // 3. Logout function
  const logout = () => {
    try {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(CURRENT_USER_KEY);
      setCurrentUser(null);
      window.dispatchEvent(new Event("sidra-auth-change"));
    } catch (err) {
      console.error("Failed to logout", err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        register,
        login,
        logout,
        isReady,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
