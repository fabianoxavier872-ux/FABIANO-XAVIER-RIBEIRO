import { useState } from 'react';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth } from '../firebase';
import { CheckSquare, LogIn, ShieldCheck, Tag, Users } from 'lucide-react';
import { motion } from 'motion/react';

export default function LoginScreen() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      // Force account selection to make switching accounts easy for multi-user testing
      provider.setCustomParameters({
        prompt: 'select_account'
      });
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.error('Google Auth Error:', err);
      setError('Houve um erro ao entrar com o Google. Certifique-se de permitir pop-ups.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-4 sm:p-6 md:p-8 font-sans">
      {/* Header */}
      <div className="max-w-7xl mx-auto w-full flex items-center justify-between py-4">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-indigo-600 rounded-xl text-white shadow-md shadow-indigo-100">
            <CheckSquare className="w-6 h-6" />
          </div>
          <span className="font-display font-bold text-xl text-slate-950 tracking-tight">
            TaskElegance
          </span>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 font-medium">
          <ShieldCheck className="w-4 h-4 text-emerald-500 animate-pulse" />
          Ambiente Seguro & Sincronizado
        </div>
      </div>

      {/* Hero Section */}
      <div className="max-w-7xl mx-auto w-full flex-1 flex flex-col lg:flex-row items-center justify-center gap-12 lg:gap-20 py-12">
        <motion.div 
          className="max-w-xl text-center lg:text-left flex flex-col gap-6"
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <span className="text-xs font-semibold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-full w-fit mx-auto lg:mx-0">
            Gerenciador Sincronizado
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight">
            Suas tarefas, simplificadas com <span className="text-indigo-600 relative inline-block">segurança absoluta</span>.
          </h1>
          <p className="text-slate-600 sm:text-lg leading-relaxed">
            Uma plataforma de gerenciamento inteligente pensada para múltiplos usuários. Organize tudo por categorias personalizadas, prioridades e datas de entrega em uma interface fluida.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left my-2">
            <div className="flex items-start gap-3 p-3 bg-white rounded-xl border border-slate-100 shadow-sm">
              <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                <Users className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 text-sm">Multiusuário Real</h3>
                <p className="text-xs text-slate-500">Dados privados e isolados para cada conta conectada.</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 bg-white rounded-xl border border-slate-100 shadow-sm">
              <div className="p-2 bg-pink-50 rounded-lg text-pink-600">
                <Tag className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 text-sm">Categorias Coloridas</h3>
                <p className="text-xs text-slate-500">Filtre e categorize tarefas dinamicamente.</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Auth Card */}
        <motion.div 
          className="w-full max-w-md bg-white rounded-2xl border border-slate-100 shadow-xl shadow-slate-100 p-8 flex flex-col gap-6 relative overflow-hidden"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          id="login-card"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full blur-3xl -z-10 translate-x-12 -translate-y-12"></div>
          
          <div className="flex flex-col gap-2">
            <h2 className="font-display text-2xl font-bold text-slate-900">Comece Agora</h2>
            <p className="text-sm text-slate-500">
              Faça login de forma rápida e segura usando sua conta Google para salvar e sincronizar seu progresso.
            </p>
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs leading-relaxed">
              {error}
            </div>
          )}

          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-75 disabled:cursor-not-allowed hover:cursor-pointer text-white font-medium py-3.5 px-5 rounded-xl transition duration-200 shadow-lg shadow-indigo-100 font-sans"
            id="btn-login-google"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <>
                {/* SVG Google icon */}
                <svg className="w-5 h-5 fill-current text-white" viewBox="0 0 24 24">
                  <path d="M12.24 10.285V13.4h6.887c-.275 1.56-1.602 4.585-6.887 4.585-4.57 0-8.293-3.785-8.293-8.45s3.722-8.45 8.293-8.45c2.6 0 4.34 1.077 5.33 2.031l2.45-2.355C18.665.65 15.695 0 12.24 0c-6.627 0-12 5.373-12 12s5.373 12 12 12c6.915 0 11.51-4.86 11.51-11.715 0-.785-.084-1.385-.186-2h-11.324z" />
                </svg>
                <span>Entrar com o Google</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-4 py-1">
            <div className="flex-1 h-px bg-slate-100"></div>
            <span className="text-xs text-slate-400 uppercase tracking-widest font-mono">Multiusuário</span>
            <div className="flex-1 h-px bg-slate-100"></div>
          </div>

          <div className="text-xs text-slate-400 text-center leading-relaxed">
            Seus dados são inteiramente privados. Ao fazer login, você garante um espaço de trabalho único sustentado por regras seguras do Firebase Firestore.
          </div>
        </motion.div>
      </div>

      {/* Footer */}
      <div className="max-w-7xl mx-auto w-full text-center text-xs text-slate-400 py-6 border-t border-slate-100">
        TaskElegance {new Date().getFullYear()} • Plataforma Multiusuário de Alta Performance.
      </div>
    </div>
  );
}
