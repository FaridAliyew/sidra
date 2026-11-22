const USER_API = process.env.NEXT_PUBLIC_USER_API_URL || "https://user-api.sidra.gold";

export interface RegisterPayload {
  fullName: string;
  email: string;
  password?: string;
}

export interface LoginPayload {
  email: string;
  password?: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken?: string;
}

export interface UserProfile {
  id?: number;
  fullName: string;
  email: string;
  role?: string;
}

export interface AuthResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

// 1. Register API
export async function registerApi(payload: RegisterPayload): Promise<AuthResult<unknown>> {
  try {
    const res = await fetch(`${USER_API}/api/v1/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      let errorMsg = "Registration failed. Please try again.";
      try {
        const errJson = await res.json();
        errorMsg = errJson.message || errJson.error || errorMsg;
      } catch {}
      return { success: false, error: errorMsg };
    }

    const data = await res.json().catch(() => ({}));
    return { success: true, data };
  } catch (err) {
    console.error("registerApi error:", err);
    return { success: false, error: "Network error. Please check your connection." };
  }
}

// 2. Login API
export async function loginApi(payload: LoginPayload): Promise<AuthResult<TokenResponse>> {
  try {
    const res = await fetch(`${USER_API}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      let errorMsg = "Invalid email or password.";
      try {
        const errJson = await res.json();
        errorMsg = errJson.message || errJson.error || errorMsg;
      } catch {}
      return { success: false, error: errorMsg };
    }

    const data: TokenResponse = await res.json();
    return { success: true, data };
  } catch (err) {
    console.error("loginApi error:", err);
    return { success: false, error: "Network error. Please check your connection." };
  }
}

// 3. Current User API
export async function getCurrentUserApi(accessToken: string): Promise<AuthResult<UserProfile>> {
  try {
    const res = await fetch(`${USER_API}/api/v1/user/current`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!res.ok) {
      return { success: false, error: "Failed to fetch user profile" };
    }

    const data = await res.json();
    return {
      success: true,
      data: {
        id: data.id || data.userId,
        fullName: data.fullName || data.name || "User",
        email: data.email,
        role: data.role,
      },
    };
  } catch (err) {
    console.error("getCurrentUserApi error:", err);
    return { success: false, error: "Network error" };
  }
}

// 4. Send OTP API
export async function sendOtpApi(email: string): Promise<AuthResult<{ message: string; channel?: string; expiresInSeconds?: number }>> {
  try {
    const res = await fetch(`${USER_API}/api/v1/auth/otp/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim() }),
    });

    if (!res.ok) {
      let errorMsg = "Failed to send verification code. Please try again.";
      try {
        const errJson = await res.json();
        errorMsg = errJson.message || errJson.error || errorMsg;
      } catch {}
      return { success: false, error: errorMsg };
    }

    const data = await res.json();
    return { success: true, data };
  } catch (err) {
    console.error("sendOtpApi error:", err);
    return { success: false, error: "Network error. Please check your connection." };
  }
}
