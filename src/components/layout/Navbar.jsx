import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import logo from "../../assets/images/logo2.webp";

export default function Navbar() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/10 bg-black/70 backdrop-blur-xl">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-6 lg:px-8">
        <Link to="/" className="flex items-center">
          <img
            src={logo}
            alt="Devly"
            className="h-10 w-auto object-contain"
          />
        </Link>

        <nav className="hidden items-center gap-8 text-sm text-white/60 md:flex">
          <a href="#how-it-works" className="transition hover:text-white">
            How it works
          </a>

          <a href="#why-devly" className="transition hover:text-white">
            Why Devly
          </a>
        </nav>

        <Link
          to="/login"
          className="group flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium transition hover:bg-white hover:text-black"
        >
          Get Started
          <ArrowRight
            size={15}
            className="transition-transform group-hover:translate-x-0.5"
          />
        </Link>
      </div>
    </header>
  );
}