import { Code2, Terminal, Zap } from "lucide-react";
import { Link } from "react-router-dom";

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0A0A0A] text-white">
      {/* Ambient glow */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-[#BDFF00]/5 blur-[140px]" />

        <div className="absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-[#BDFF00]/5 blur-[140px]" />

        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />
      </div>

      {/* Navbar */}
      <header className="relative z-10 border-b border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#BDFF00] bg-[#BDFF00] text-black shadow-[0_0_20px_rgba(189,255,0,0.25)]">
              <Code2 className="h-5 w-5" />
            </div>

            <span className="text-2xl font-black italic uppercase tracking-tighter">
              DEV<span className="text-[#BDFF00]">LY</span>
            </span>
          </Link>

          <Link
            to="/"
            className="text-xs font-black uppercase tracking-wider text-white/40 transition hover:text-white"
          >
            Back to home
          </Link>
        </div>
      </header>

      {/* Main */}
      <main className="relative z-10 flex min-h-[calc(100vh-81px)] items-center justify-center px-6 py-12">
        <div className="grid w-full max-w-5xl items-center gap-12 lg:grid-cols-2">
          {/* Left information */}
          <div className="hidden lg:block">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#BDFF00]/40 bg-[#BDFF00]/10 px-4 py-1.5 text-[10px] font-black uppercase tracking-wider text-[#BDFF00]">
              <Zap className="h-3.5 w-3.5" />
              Built for builders
            </div>

            <h1 className="mt-6 text-6xl font-black italic uppercase leading-[0.9] tracking-[-0.06em]">
              FIND
              <br />
              YOUR
              <br />
              <span className="text-[#BDFF00]">PEOPLE.</span>
            </h1>

            <p className="mt-6 max-w-md text-sm font-medium leading-6 text-white/45">
              Connect with developers, designers, founders and students who
              actually want to build.
            </p>

            <div className="mt-10 flex items-center gap-3 text-white/25">
              <Terminal size={18} />
              <span className="text-[10px] font-black uppercase tracking-[0.2em]">
                Swipe · Match · Build
              </span>
            </div>
          </div>

          {/* Form */}
          <div>
            <div className="mb-7">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#BDFF00]">
                {title}
              </p>

              <h2 className="mt-2 text-3xl font-black italic uppercase tracking-tighter sm:text-4xl">
                {subtitle}
              </h2>
            </div>

            {children}
          </div>
        </div>
      </main>
    </div>
  );
}