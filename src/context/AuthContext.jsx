/* eslint-disable react-refresh/only-export-components */

import { createContext, useContext, useState } from "react";
import apiClient from "../api/apiClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem("token_v2"));
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("user_v2");
    return raw ? JSON.parse(raw) : null;
  });

  const saveSession = (nextToken, nextUser) => {
    localStorage.setItem("token_v2", nextToken);
    localStorage.setItem("user_v2", JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  };

  const clearSession = () => {
    localStorage.removeItem("token_v2");
    localStorage.removeItem("user_v2");
    setToken(null);
    setUser(null);
  };

  const login = async (credentials) => {
    const response = await apiClient.post("/auth/login", credentials);
    saveSession(response.data.token, response.data.user);
    return response.data.user;
  };

  const register = async (payload) => {
    const response = await apiClient.post("/auth/register", payload);
    saveSession(response.data.token, response.data.user);
    return response.data.user;
  };

  const logout = () => {
    clearSession();
  };

  const value = {
    user,
    token,
    isAuthenticated: Boolean(token),
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth debe usarse dentro de AuthProvider");
  }
  return context;
}
