'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const res = await fetch('http://localhost:3000/api/auth/forgot-password', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'include',
  body: JSON.stringify({ email }),
})


      if (!res.ok) {
        throw new Error('Unable to send reset link');
      }

      setMessage('Reset link sent to your email address');
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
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

      {/* CARD */}
      <div className="relative z-10 w-full max-w-md p-8 rounded-2xl shadow-2xl bg-white">
        <h1 className="text-2xl font-bold mb-3 text-center">
          Reset Password
        </h1>

        <p className="text-sm text-gray-500 mb-6 text-center">
          Enter your registered email to receive reset instructions.
        </p>

        {/* EMAIL INPUT */}
        <input
          type="email"
          placeholder="you@frinso.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border border-gray-300 px-4 py-2 rounded-lg mb-4
          focus:outline-none focus:ring-2 focus:ring-emerald-400"
        />

        {/* SUCCESS */}
        {message && (
          <p className="text-sm text-green-600 text-center mb-3">
            {message}
          </p>
        )}

        {/* ERROR */}
        {error && (
          <p className="text-sm text-red-600 text-center mb-3">
            {error}
          </p>
        )}

        {/* BUTTON */}
        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full py-2 rounded-lg text-white font-semibold
          bg-gradient-to-r from-green-400 to-emerald-500
          hover:from-green-500 hover:to-emerald-600 transition
          disabled:opacity-60"
        >
          {loading ? 'Sending...' : 'Send Reset Link'}
        </button>

        {/* BACK TO LOGIN */}
        <div className="text-center mt-4">
          <Link
            href="/"
            className="text-sm text-emerald-600 hover:underline"
          >
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
