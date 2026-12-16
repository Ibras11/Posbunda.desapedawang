"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { login } from "@/lib/auth";
import { LogIn, Eye, EyeOff } from "lucide-react";









export default function LoginPage() {
  const router = useRouter();
  const [u, setU] = useState("");      
  const [p, setP] = useState("");      
  const [showPassword, setShowPassword] = useState(false); 
  const [err, setErr] = useState("");  
  const [loading, setLoading] = useState(false); 

  return (
    <main className='flex min-h-screen items-center justify-center bg-slate-200 p-6'>
      <div className='w-full max-w-sm rounded-2xl bg-white p-4 shadow-md sm:p-6'>
        <div className='mb-8 flex flex-col items-center justify-center gap-2'>
          <Link href='/' className='flex flex-col items-center gap-2'>
            <Image
              src='/logo.png'
              alt='PosBunda'
              width={50}
              height={50}
              className='rounded-xl shadow-sm'
            />
            <span className='text-xl font-bold text-brand-700'>PosBunda</span>
          </Link>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setErr("");
            setLoading(true);
            try {
              const ok = await login(u, p);
              if (ok) router.push("/admin/dashboard");
              else setErr("Username atau password salah.");
            } catch {
              setErr("Terjadi kesalahan. Coba lagi.");
            } finally {
              setLoading(false);
            }
          }}
          className='bg-transparent'>
          <h2 className='text-2xl font-bold text-slate-900 text-center'>
            Masuk Admin
          </h2>
          <p className='mt-1 text-sm text-slate-500 text-center'>
            Gunakan akun admin posyandu Anda.
          </p>

          <div className='mt-6'>
            <label className='label'>Username</label>
            <input
              className='input'
              value={u}
              onChange={(e) => setU(e.target.value)}
            />
          </div>

          <div className='mt-4'>
            <label className='label'>Password</label>
            <div className='relative'>
              <input
                className='input pr-10'
                type={showPassword ? 'text' : 'password'}
                value={p}
                onChange={(e) => setP(e.target.value)}
              />
              <button
                type='button'
                aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((v) => !v)}
                className='absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600 focus:outline-none'>
                {showPassword ? (
                  <EyeOff className='h-5 w-5' />
                ) : (
                  <Eye className='h-5 w-5' />
                )}
              </button>
            </div>
          </div>

          {err && <p className='mt-3 text-sm text-red-600'>{err}</p>}

          <button
            className='btn-primary mt-6 w-full justify-center'
            disabled={loading}>
            {loading ? (
              "Memeriksa..."
            ) : (
              <>
                <LogIn className='h-4 w-4' /> Masuk
              </>
            )}
          </button>

          <p className='mt-6 text-center text-xs text-slate-500'>
            Masuk dengan akun{" "}
            <Link
              href='/login-petugas'
              className='text-brand-600 hover:underline'>
              Petugas Posyandu
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}