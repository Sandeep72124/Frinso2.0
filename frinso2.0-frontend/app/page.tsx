'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setLoading(true);
    setError('');

    try {
      const res = await fetch('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        throw new Error('Invalid email or password');
      }

      const data = await res.json();

      // ✅ Store user info in localStorage
      if (data.userId) {
        localStorage.setItem('userId', data.userId.toString());
      }
      if (data.role) {
        localStorage.setItem('userRole', data.role);
      }
      if (data.user) {
        localStorage.setItem('userId', data.user.id.toString());
        localStorage.setItem('userName', data.user.name);
        localStorage.setItem('userEmail', data.user.email);
      }

      // Redirect to overview
      window.location.href = '/home/overview';
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center
      bg-cover bg-center bg-no-repeat relative"
      style={{ backgroundImage: "url('/login-bg.png')" }}
    >
      {/* Overlay */}
      <div className="absolute inset-0 bg-black/30"></div>

      {/* LOGIN CARD */}
      <div
        className="relative z-10 h-[390px] w-[330px] rounded-2xl p-6 shadow-2xl
        bg-gradient-to-b from-sky-300 to-emerald-300"
      >
        {/* LOGO */}
        <div className="flex justify-center mb-8 mt-6">
          <img
            src="/frinso-logo.svg"
            alt="Frinso Logo"
            className="h-14 w-auto"
          />
        </div>

        {/* EMAIL */}
        <div className="mb-4 relative">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-full
            text-sm bg-white text-gray-700
            focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />
          <span className="absolute left-3 top-2.5 text-gray-400 text-sm">
            👤
          </span>
        </div>

        {/* PASSWORD */}
        <div className="mb-4 relative">
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter') handleLogin();
            }}
            className="w-full pl-10 pr-4 py-2 rounded-full
            text-sm bg-white text-gray-700
            focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />
          <span className="absolute left-3 top-2.5 text-gray-400 text-sm">
            🔒
          </span>
        </div>

        {/* ERROR */}
        {error && (
          <p className="text-xs text-red-600 text-center mb-2">
            {error}
          </p>
        )}

        {/* LOGIN BUTTON */}
        <button
          onClick={handleLogin}
          disabled={loading}
          className="w-full py-2 rounded-full text-white font-medium
          bg-gradient-to-r from-green-400 to-emerald-500
          hover:from-green-500 hover:to-emerald-600 transition
          disabled:opacity-60"
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>

        {/* FORGOT PASSWORD */}
        <div className="text-center mt-3">
          <Link
            href="/forgot-password"
            className="text-xs text-white hover:underline"
          >
            Forgot Password?
          </Link>
        </div>
      </div>
    </div>
  );
}