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

// 5. Forgot Password API (POST /api/v1/auth/forgot-password)
export async function forgotPasswordApi(
  email: string
): Promise<AuthResult<{ message?: string; channel?: string; expiresInSeconds?: number }> & { rateLimited?: boolean }> {
  try {
    const res = await fetch(`${USER_API}/api/v1/auth/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim() }),
    });

    const data = await res.json().catch(() => ({}));

    if (res.status === 429) {
      return {
        success: false,
        rateLimited: true,
        error: data.message || "Too many requests. Please wait a minute before trying again.",
      };
    }

    if (!res.ok) {
      return {
        success: false,
        error: data.message || data.error || "Could not send password reset code. Please check your email.",
      };
    }

    return { success: true, data };
  } catch (err) {
    console.error("forgotPasswordApi error:", err);
    return { success: false, error: "Network error. Please check your connection." };
  }
}

// 6. Verify Email OTP API (POST /api/v1/auth/otp/verify)
export async function verifyEmailOtpApi(
  email: string,
  otp: string
): Promise<AuthResult<{ verified?: boolean; message?: string }> & { expired?: boolean; rateLimited?: boolean }> {
  try {
    const res = await fetch(`${USER_API}/api/v1/auth/otp/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim(), otp, code: otp }),
    });

    const data = await res.json().catch(() => ({}));

    if (res.status === 429) {
      return { success: false, rateLimited: true, error: data.message || "Too many attempts. Please wait." };
    }

    if (!res.ok || data.verified === false) {
      const msg = (data.message || data.error || "Invalid verification code.").toString();
      return {
        success: false,
        expired: msg.toLowerCase().includes("expired"),
        error: msg,
      };
    }

    return { success: true, data };
  } catch (err) {
    console.error("verifyEmailOtpApi error:", err);
    return { success: false, error: "Network error. Please check your connection." };
  }
}

// 7. Verify Password Reset OTP API (POST /api/v1/auth/verify-otp)
export async function verifyResetOtpApi(
  email: string,
  otp: string
): Promise<AuthResult<{ valid?: boolean; resetToken?: string; message?: string }> & { expired?: boolean; rateLimited?: boolean }> {
  try {
    const res = await fetch(`${USER_API}/api/v1/auth/verify-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim(), otp, code: otp }),
    });

    const data = await res.json().catch(() => ({}));

    if (res.status === 429) {
      return { success: false, rateLimited: true, error: data.message || "Too many attempts. Please wait." };
    }

    if (!res.ok || data.valid === false) {
      const msg = (data.message || data.error || "Invalid or expired reset code.").toString();
      return {
        success: false,
        expired: msg.toLowerCase().includes("expired"),
        error: msg,
      };
    }

    return { success: true, data };
  } catch (err) {
    console.error("verifyResetOtpApi error:", err);
    return { success: false, error: "Network error. Please check your connection." };
  }
}

// 8. Reset Password API (POST /api/v1/auth/reset-password)
export async function resetPasswordApi(payload: {
  email?: string;
  resetToken: string;
  newPassword: string;
}): Promise<AuthResult<{ message?: string; passwordUpdated?: boolean }>> {
  try {
    const res = await fetch(`${USER_API}/api/v1/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: payload.email?.trim(),
        resetToken: payload.resetToken,
        token: payload.resetToken,
        newPassword: payload.newPassword,
      }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        success: false,
        error: data.message || data.error || "Could not reset password. Your reset link may have expired.",
      };
    }

    return { success: true, data };
  } catch (err) {
    console.error("resetPasswordApi error:", err);
    return { success: false, error: "Network error. Please check your connection." };
  }
}
