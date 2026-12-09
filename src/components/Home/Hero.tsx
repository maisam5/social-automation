"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRightIcon } from "lucide-react";

interface Particle {
  id: number;
  left: string;
  top: string;
  size: number;
  color: string;
  duration: number;
  delay: number;
  driftX: number;
  driftY: number;
}

const PARTICLES: Particle[] = [
  { id: 1, left: "7%", top: "22%", size: 6, color: "#FF5A5F", duration: 5.2, delay: 0.1, driftX: 22, driftY: -26 },
  { id: 2, left: "14%", top: "68%", size: 5, color: "#FFB400", duration: 6.0, delay: 0.8, driftX: -18, driftY: -30 },
  { id: 3, left: "22%", top: "32%", size: 4, color: "#2D2A32", duration: 4.8, delay: 0.4, driftX: 20, driftY: -22 },
  { id: 4, left: "29%", top: "80%", size: 6, color: "#FF5A5F", duration: 6.6, delay: 1.2, driftX: -16, driftY: -28 },
  { id: 5, left: "42%", top: "14%", size: 5, color: "#FFB400", duration: 5.5, delay: 0.6, driftX: 18, driftY: -20 },
  { id: 6, left: "60%", top: "84%", size: 4.5, color: "#2D2A32", duration: 6.2, delay: 1.4, driftX: -20, driftY: -24 },
  { id: 7, left: "70%", top: "20%", size: 6.5, color: "#FF5A5F", duration: 5.8, delay: 0.3, driftX: 16, driftY: -30 },
  { id: 8, left: "78%", top: "60%", size: 5, color: "#FFB400", duration: 4.9, delay: 1.0, driftX: -22, driftY: -22 },
  { id: 9, left: "86%", top: "28%", size: 7, color: "#FF5A5F", duration: 6.8, delay: 0.5, driftX: 18, driftY: -26 },
  { id: 10, left: "92%", top: "74%", size: 5, color: "#2D2A32", duration: 5.6, delay: 1.1, driftX: -16, driftY: -25 },
  { id: 11, left: "18%", top: "12%", size: 4.5, color: "#FFB400", duration: 5.9, delay: 1.7, driftX: 14, driftY: -18 },
  { id: 12, left: "83%", top: "12%", size: 4.5, color: "#2D2A32", duration: 5.1, delay: 0.2, driftX: -18, driftY: -22 },
];

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-[#FFF8F3] min-h-[calc(100vh-4.5rem)] flex items-center justify-center py-10 sm:py-14 lg:py-16 border-b border-[#F3EAE3]">
      {/* Subtle Radial Dot Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(rgba(45, 42, 50, 0.14) 1px, transparent 1px)",
          backgroundSize: "26px 26px",
          maskImage:
            "radial-gradient(ellipse 75% 70% at 50% 45%, #000 35%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 75% 70% at 50% 45%, #000 35%, transparent 100%)",
        }}
      />

      {/* Primary Sweeping Diagonal Sunlit Beam */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0.65, x: -90 }}
        animate={{
          opacity: [0.6, 0.95, 0.6],
          x: [-90, 70, -90],
        }}
        transition={{
          duration: 8.5,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="pointer-events-none absolute -top-36 -left-32 w-[68%] h-[185%] -rotate-24 origin-top-left"
        style={{
          background:
            "linear-gradient(105deg, rgba(255,90,95,0.24) 0%, rgba(255,180,0,0.22) 44%, rgba(255,248,243,0) 78%)",
          filter: "blur(28px)",
        }}
      />

      {/* Fast Crisp Light-Sweep Shimmer Beam */}
      <motion.div
        aria-hidden="true"
        initial={{ x: "-40%", opacity: 0 }}
        animate={{
          x: ["-40%", "140%"],
          opacity: [0, 0.75, 0.75, 0],
        }}
        transition={{
          duration: 6.5,
          repeat: Infinity,
          repeatDelay: 1.5,
          ease: "easeInOut",
        }}
        className="pointer-events-none absolute -top-32 left-0 w-[26%] h-[180%] -rotate-24 origin-top-left"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(255,180,0,0.22) 45%, rgba(255,90,95,0.22) 55%, transparent 100%)",
          filter: "blur(18px)",
        }}
      />

      {/* Animated SVG Motion Arcs + Glowing Comet Pulses */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 560"
        fill="none"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        <defs>
          <linearGradient id="hero-arc-coral" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFB400" stopOpacity="0" />
            <stop offset="50%" stopColor="#FF5A5F" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#FFB400" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="hero-arc-amber" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FF5A5F" stopOpacity="0" />
            <stop offset="50%" stopColor="#FFB400" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#FF5A5F" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Faint guide rails */}
        <path
          d="M -60 110 Q 420 20, 760 190 T 1500 130"
          stroke="#EFE4DC"
          strokeWidth="1.25"
        />
        <path
          d="M -60 440 Q 460 520, 820 380 T 1500 430"
          stroke="#EFE4DC"
          strokeWidth="1.25"
        />

        {/* Animated glowing pulse 1 */}
        <motion.path
          d="M -60 110 Q 420 20, 760 190 T 1500 130"
          stroke="url(#hero-arc-coral)"
          strokeWidth="2.5"
          strokeLinecap="round"
          initial={{ pathLength: 0.16, pathOffset: 0 }}
          animate={{ pathOffset: [0, 1] }}
          transition={{ duration: 4.6, repeat: Infinity, ease: "linear" }}
        />

        {/* Animated glowing pulse 2 */}
        <motion.path
          d="M -60 440 Q 460 520, 820 380 T 1500 430"
          stroke="url(#hero-arc-amber)"
          strokeWidth="2.5"
          strokeLinecap="round"
          initial={{ pathLength: 0.18, pathOffset: 1 }}
          animate={{ pathOffset: [1, 0] }}
          transition={{ duration: 5.4, repeat: Infinity, ease: "linear" }}
        />
      </svg>

      {/* Subtle Textured Film Grain */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.04] mix-blend-multiply"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      {/* Clearly Visible Floating Motes */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {PARTICLES.map((p) => (
          <motion.span
            key={p.id}
            className="absolute rounded-full"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
              boxShadow: `0 0 12px ${p.color}66`,
            }}
            initial={{ opacity: 0.25, x: 0, y: 0, scale: 0.85 }}
            animate={{
              opacity: [0.25, 0.85, 0.25],
              x: [0, p.driftX, 0],
              y: [0, p.driftY, 0],
              scale: [0.85, 1.35, 0.85],
            }}
            transition={{
              duration: p.duration,
              delay: p.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>

      {/* Centered Editorial Content — Framed Immediately Below Navbar */}
      <div className="relative z-10 max-w-5xl mx-auto px-5 sm:px-8 text-center -mt-4">
        {/* Monospace Kicker */}
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: EASE_OUT }}
          className="font-mono text-xs sm:text-[13px] tracking-[0.22em] uppercase mb-5"
        >
          <span className="font-semibold text-[#2D2A32]">
            SOCIAL AUTOMATION
          </span>{" "}
          <span className="text-[#635E6B]/85">FOR CREATORS</span>{" "}
          <span className="font-semibold text-[#2D2A32]">AND</span>{" "}
          <span className="text-[#635E6B]/85">TEAMS</span>
        </motion.p>

        {/* Crisp 2-Line Display Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: EASE_OUT }}
          className="font-heading font-extrabold text-4xl sm:text-5xl lg:text-[60px] leading-[1.12] tracking-tight text-[#2D2A32]"
        >
          Creators{" "}
          <span className="italic text-[#FF5A5F] inline-block">can</span>{" "}
          post.
          <br />
          Scheduler decides when it{" "}
          <span className="italic text-[#FF5A5F] relative inline-block">
            should.
            <motion.span
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.75, delay: 0.55, ease: EASE_OUT }}
              className="absolute left-0 -bottom-1 h-[3px] w-full origin-left rounded-full bg-gradient-to-r from-[#FF5A5F] via-[#FFB400] to-[#FF5A5F]"
            />
          </span>
        </motion.h1>

        {/* Italic Editorial Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.22, ease: EASE_OUT }}
          className="mt-6 text-base sm:text-xl italic font-medium text-[#635E6B] max-w-2xl mx-auto leading-relaxed"
        >
          One studio to draft, schedule, and publish across every social channel.
        </motion.p>

        {/* Centered CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.32, ease: EASE_OUT }}
          className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5"
        >
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 bg-[#FF5A5F] hover:bg-[#E0484D] text-white font-bold text-[15px] px-8 py-3.5 rounded-full shadow-[0_10px_28px_rgba(255,90,95,0.28)] hover:shadow-[0_14px_34px_rgba(255,90,95,0.36)] transition-all hover:-translate-y-0.5 w-full sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A5F] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFF8F3]"
          >
            Start Free Workspace
            <ArrowRightIcon className="size-4" />
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 bg-[#FFFFFF]/95 hover:bg-[#FFFFFF] text-[#2D2A32] font-bold text-[15px] px-8 py-3.5 rounded-full border border-[#EFE4DC] shadow-[0_6px_20px_rgba(45,42,50,0.05)] transition-all hover:-translate-y-0.5 w-full sm:w-auto"
          >
            Open Live Studio
          </Link>
        </motion.div>

        {/* Monospace Meta Footer */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.75, delay: 0.45 }}
          className="mt-7 font-mono text-[11px] tracking-wider uppercase text-[#635E6B]/80"
        >
          No credit card required · X · LinkedIn · Instagram · Facebook
        </motion.p>
      </div>
    </section>
  );
}
