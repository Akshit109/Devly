import {
  Code2,
  Compass,
  Flame,
  Globe2,
  GraduationCap,
  Heart,
  MapPin,
  ShieldCheck,
  Sparkles,
  Terminal,
  Users,
  Zap,
} from "lucide-react";

import { Link } from "react-router-dom";

export default function Landing() {
  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white selection:bg-[#BDFF00] selection:text-black">
      {/* Ambient background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[600px] w-[600px] rounded-full bg-[#BDFF00]/5 blur-[150px]" />

        <div className="absolute -right-40 top-1/3 h-[650px] w-[650px] rounded-full bg-white/5 blur-[160px]" />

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
      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between border-b border-white/10 px-6 py-5 lg:px-8">
        <Link to="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#BDFF00] bg-[#BDFF00] text-black shadow-[0_0_20px_rgba(189,255,0,0.25)]">
            <Code2 className="h-5 w-5" />
          </div>

          <span className="text-2xl font-black italic uppercase tracking-tighter">
            DEV<span className="text-[#BDFF00]">LY</span>
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="rounded-xl border border-white/10 bg-zinc-900 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            Log In
          </Link>

          <Link
            to="/signup"
            className="rounded-xl border border-[#BDFF00] bg-[#BDFF00] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-black shadow-[0_0_20px_rgba(189,255,0,0.25)] transition hover:scale-[1.02]"
          >
            Sign Up
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-6 lg:px-8">
        {/* HERO */}
        <section className="grid items-center gap-14 pb-24 pt-14 lg:grid-cols-12 lg:pt-20">
          {/* Left */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#BDFF00]/40 bg-[#BDFF00]/10 px-4 py-1.5 text-xs font-black uppercase tracking-wider text-[#BDFF00]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Swipe. Match. Build.</span>
            </div>

            <h1 className="mt-6 text-5xl font-black italic uppercase leading-[0.9] tracking-[-0.06em] sm:text-7xl lg:text-8xl">
              FIND YOUR
              <br />
              PEOPLE.
              <br />
              <span className="text-[#BDFF00]">BUILD YOUR THING.</span>
            </h1>

            <p className="mt-7 max-w-2xl text-base font-semibold leading-relaxed text-white/55 sm:text-lg">
              The matchmaking platform for developers, designers, students,
              founders and builders. Find people based on tech stacks,
              interests, goals and proximity — then build something together.
            </p>

            {/* CTA */}
            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                to="/signup"
                className="group flex items-center gap-2.5 rounded-2xl border border-[#BDFF00] bg-[#BDFF00] px-8 py-4 text-xs font-black uppercase tracking-wider text-black shadow-[0_0_30px_rgba(189,255,0,0.35)] transition hover:scale-[1.02]"
              >
                <span>Get Started — It's Free</span>
                <Zap className="h-4 w-4 transition-transform group-hover:rotate-12" />
              </Link>

              <Link
                to="/login"
                className="flex items-center gap-2 rounded-2xl border border-white/15 bg-zinc-900 px-7 py-4 text-xs font-black uppercase tracking-wider text-white transition hover:bg-white/10"
              >
                I Have an Account
              </Link>
            </div>

            {/* Discovery modes */}
            <div className="mt-12">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/35">
                Discover teammates your way
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <DiscoveryMode
                  icon={MapPin}
                  title="Nearby"
                  description="5km — 100km"
                />

                <DiscoveryMode
                  icon={Compass}
                  title="City"
                  description="Find local hubs"
                />

                <DiscoveryMode
                  icon={Globe2}
                  title="Global"
                  description="Worldwide"
                />

                <DiscoveryMode
                  icon={GraduationCap}
                  title="Batchmates"
                  description="Campus peers"
                />
              </div>
            </div>
          </div>

          {/* RIGHT — SWIPE CARD */}
          <div className="relative lg:col-span-5">
            <div className="absolute inset-0 rounded-[2rem] bg-[#BDFF00]/10 blur-3xl" />

            <div className="relative mx-auto max-w-sm">
              <div className="overflow-hidden rounded-[2rem] border border-white/15 bg-zinc-950 shadow-2xl shadow-black">
                {/* Image */}
                <div className="relative h-72 overflow-hidden bg-zinc-900">
                  <img
                    src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=700&auto=format&fit=crop&q=80"
                    alt="Developer profile"
                    className="h-full w-full object-cover"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-black/40" />

                  <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                    <span className="flex items-center gap-1 rounded-full border border-white/10 bg-black/70 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider backdrop-blur-md">
                      <MapPin className="h-3 w-3 text-[#BDFF00]" />
                      Bengaluru · 8 km
                    </span>

                    <span className="rounded-full border border-[#BDFF00] bg-[#BDFF00] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-black">
                      Co-founder
                    </span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-2xl font-black italic uppercase tracking-tighter">
                        Priya,{" "}
                        <span className="text-white/45">22</span>
                      </h2>

                      <p className="mt-1 text-xs font-black uppercase tracking-wider text-[#BDFF00]">
                        AI/ML Engineer
                      </p>
                    </div>

                    <span className="rounded-lg border border-white/10 bg-zinc-900 px-2 py-1 text-[9px] font-black uppercase tracking-wider text-white/50">
                      IIIT Bangalore
                    </span>
                  </div>

                  <p className="mt-3 text-xs font-medium leading-relaxed text-white/65">
                    Building AI tools and looking for a frontend partner to
                    launch something useful.
                  </p>

                  {/* Tech stack */}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {["Python", "PyTorch", "FastAPI", "PostgreSQL", "AWS"].map(
                      (tech) => (
                        <span
                          key={tech}
                          className="rounded-lg border border-[#BDFF00]/30 bg-[#BDFF00]/10 px-2 py-1 text-[9px] font-black uppercase tracking-wider text-[#BDFF00]"
                        >
                          {tech}
                        </span>
                      )
                    )}
                  </div>

                  {/* Project */}
                  <div className="mt-4 rounded-2xl border border-white/10 bg-black/50 p-3">
                    <p className="text-[9px] font-black uppercase tracking-[0.15em] text-[#BDFF00]">
                      Featured Project
                    </p>

                    <p className="mt-1 text-xs font-black uppercase">
                      DiffSynth Studio
                    </p>

                    <p className="mt-1 text-[11px] leading-relaxed text-white/50">
                      Creative AI tooling built for rapid prototyping.
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="mt-5 flex items-center justify-center gap-5">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-zinc-900 text-lg font-black text-white/40">
                      ✕
                    </div>

                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#BDFF00] bg-[#BDFF00] text-black shadow-[0_0_25px_rgba(189,255,0,0.35)]">
                      <Heart className="h-6 w-6 fill-black" />
                    </div>

                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-zinc-900 text-lg font-black text-white/40">
                      ↶
                    </div>
                  </div>
                </div>
              </div>

              {/* Match notification */}
              <div className="absolute -bottom-5 -left-4 flex items-center gap-3 rounded-2xl border border-[#BDFF00]/50 bg-zinc-950 px-4 py-3 shadow-2xl backdrop-blur-md">
                <span className="text-xl">⚡</span>

                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-[#BDFF00]">
                    Mutual Match
                  </p>

                  <p className="text-[10px] font-medium text-white/45">
                    Full profile unlocked
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section className="border-t border-white/10 py-20">
          <div className="text-center">
            <h2 className="text-3xl font-black italic uppercase tracking-tighter sm:text-4xl">
              WHY BUILDERS LOVE{" "}
              <span className="text-[#BDFF00]">DEVLY</span>
            </h2>

            <p className="mx-auto mt-3 max-w-xl text-xs font-bold uppercase tracking-wider text-white/35">
              Designed around how developers, students and founders actually
              collaborate.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={Terminal}
              title="Tech-First Matching"
              description="Match based on programming languages, frameworks, APIs, technologies and what you actually want to learn."
            />

            <FeatureCard
              icon={ShieldCheck}
              title="Private Until You Match"
              description="Your complete profile and external links stay protected until both people choose to connect."
            />

            <FeatureCard
              icon={Flame}
              title="20 Likes Every Day"
              description="A focused daily limit keeps discovery intentional instead of turning collaboration into endless swiping."
            />

            <FeatureCard
              icon={Users}
              title="Built For Collaboration"
              description="Find hackathon teammates, project partners, coding partners, co-founders and learning partners."
            />

            <FeatureCard
              icon={MapPin}
              title="Nearby Or Global"
              description="Discover people around you, search a city, find your batchmates or open your search worldwide."
            />

            <FeatureCard
              icon={Zap}
              title="Swipe. Match. Ship."
              description="Like someone, get a mutual match and start a direct conversation with your new collaborator."
            />
          </div>
        </section>

        {/* CTA */}
        <section className="border-t border-white/10 py-28 text-center">
          <h2 className="text-4xl font-black italic uppercase leading-none tracking-tighter sm:text-6xl">
            YOUR NEXT
            <br />
            <span className="text-[#BDFF00]">COLLABORATOR</span>
            <br />
            IS OUT THERE.
          </h2>

          <p className="mx-auto mt-6 max-w-xl text-sm font-medium leading-6 text-white/45">
            Stop searching random Discord servers and group chats. Find people
            who actually want to build the same kind of things you do.
          </p>

          <Link
            to="/signup"
            className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-[#BDFF00] px-8 py-4 text-xs font-black uppercase tracking-wider text-black shadow-[0_0_30px_rgba(189,255,0,0.3)] transition hover:scale-[1.02]"
          >
            Join Devly
            <Zap className="h-4 w-4" />
          </Link>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-7 text-xs font-bold uppercase tracking-wider text-white/25 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <span>© 2026 Devly</span>
          <span>Built for builders.</span>
        </div>
      </footer>
    </div>
  );
}

/* -------------------------------- */
/* Discovery Mode                   */
/* -------------------------------- */

function DiscoveryMode({ icon: Icon, title, description }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-zinc-950 p-4 transition hover:border-[#BDFF00]/30 hover:bg-zinc-900">
      <Icon className="h-4 w-4 text-[#BDFF00]" />

      <p className="mt-2 text-xs font-black uppercase tracking-wider">
        {title}
      </p>

      <p className="mt-1 text-[11px] font-medium text-white/35">
        {description}
      </p>
    </div>
  );
}

/* -------------------------------- */
/* Feature Card                     */
/* -------------------------------- */

function FeatureCard({ icon: Icon, title, description }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-zinc-950 p-6 transition hover:-translate-y-1 hover:border-[#BDFF00]/30">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#BDFF00]/30 bg-[#BDFF00]/10 text-[#BDFF00]">
        <Icon className="h-5 w-5" />
      </div>

      <h3 className="mt-5 text-sm font-black uppercase tracking-wider">
        {title}
      </h3>

      <p className="mt-2 text-xs font-medium leading-relaxed text-white/50">
        {description}
      </p>
    </div>
  );
}