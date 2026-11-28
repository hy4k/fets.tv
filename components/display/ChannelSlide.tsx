import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { QrCode } from "@/components/display/QrCode";
import { basePath } from "@/lib/base-path";
import { AD_MAX_SECONDS, adSound, fieldOf, qrTarget, shortLink, tickerRun, type TvSlide } from "@/lib/tv-channel";

const noSubscribe = () => () => {};

/** Where this page is served from, so a QR code can count its scans here. Null on the server. */
function useScanBase(): string | null {
  return useSyncExternalStore(
    noSubscribe,
    () => `${window.location.origin}${basePath}`,
    () => null,
  );
}

/**
 * One designed slide of the TV Channel. Staff fill in a few words; the layout,
 * type, motion and the centre's metal come from here, so every slide looks as
 * finished as the rest of the board. Sizes follow the slide's own box, so the
 * same slide reads from the back of the hall and as a thumbnail in the console.
 */
export function ChannelSlide({ slide, tone }: { slide: TvSlide; tone: [string, string] }) {
  const f = (key: string) => fieldOf(slide, key);
  const link = slide.link;
  // The code goes in the QR; the link it lands on is what people read under it.
  const qr = qrTarget(slide, useScanBase());

  return (
    <div className="@container relative h-full w-full overflow-hidden rounded-[22px] border border-white/[0.08] bg-[#0d0d11] [container-type:size]">
      <Backdrop tone={tone} />
      {slide.kind === "promo" && <Promo f={f} link={link} qr={qr} tone={tone} />}
      {slide.kind === "spotlight" && <Spotlight f={f} link={link} qr={qr} photo={slide.media_kind === "image" ? (slide.media_url ?? null) : null} />}
      {slide.kind === "batch" && <Batch f={f} link={link} qr={qr} tone={tone} />}
      {slide.kind === "partners" && <Partners f={f} tone={tone} />}
      {slide.kind === "tip" && <Tip f={f} tone={tone} />}
      {slide.kind === "poster" && <Poster slide={slide} caption={f("caption")} link={link} qr={qr} />}
      {/* On the TV an ad plays full screen (AdBreak); here, in the console, it shows like a poster. */}
      {slide.kind === "ad" && <Poster slide={slide} caption="" link={link} qr={qr} />}
      {slide.kind === "ticker" && <TickerPreview text={f("text")} tone={tone} />}
      {slide.kind !== "poster" && slide.kind !== "ad" && slide.kind !== "ticker" && slide.kind !== "spotlight" && <Brand tone={tone} />}
    </div>
  );
}

/** The light behind every slide: two slow glows in the centre's metal. */
function Backdrop({ tone }: { tone: [string, string] }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div
        className="absolute -top-[30%] -left-[15%] h-[90%] w-[70%] animate-drift rounded-full opacity-40 blur-[60px] motion-reduce:animate-none"
        style={{ background: `radial-gradient(circle, ${tone[1]}, transparent 65%)` }}
      />
      <div
        className="absolute -right-[20%] -bottom-[35%] h-[90%] w-[70%] animate-drift rounded-full opacity-25 blur-[70px] [animation-delay:-7s] motion-reduce:animate-none"
        style={{ background: `radial-gradient(circle, ${tone[0]}, transparent 65%)` }}
      />
      {/* A fine grid, barely there, so the dark never looks empty. */}
      <div
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
          backgroundSize: "5cqw 5cqw",
          maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
        }}
      />
    </div>
  );
}

function Brand({ tone }: { tone: [string, string] }) {
  return (
    <div className="absolute bottom-[4cqh] left-[4.5cqw] flex items-center gap-[1cqw] opacity-80">
      <LogoMark size={48} tone={tone} className="h-[min(3cqw,5.5cqh)] w-[min(3cqw,5.5cqh)] text-fg" />
      <span className="font-mono text-[min(1.3cqw,2.4cqh)] tracking-[0.18em] text-fg-muted uppercase">
        Forun Testing &amp; Educational Services
      </span>
    </div>
  );
}

/** Each line arrives a moment after the one before it. */
function Rise({ i, className = "", style, children }: { i: number; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <span
      className={`block animate-rise motion-reduce:animate-none ${className}`}
      style={{ ...style, animationDelay: `${150 + i * 160}ms` }}
    >
      {children}
    </span>
  );
}

const metal = (tone: [string, string]): CSSProperties => ({
  backgroundImage: `linear-gradient(100deg, #fbf6ec, ${tone[0]} 45%, ${tone[1]})`,
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
});

/** The QR code on a white card, with what it does and where it goes. */
function QrCard({
  link,
  qr,
  cta,
  tone,
  size = "min(27cqw,56cqh)",
}: {
  link: string;
  qr: string;
  cta?: string;
  tone: [string, string];
  size?: string;
}) {
  return (
    <div className="flex shrink-0 animate-rise flex-col items-center gap-[2cqh] [animation-delay:500ms] motion-reduce:animate-none">
      <div
        className="rounded-[8%] bg-white p-[3%] shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)]"
        style={{ width: size, boxShadow: `0 0 0 0.5cqw color-mix(in oklab, ${tone[0]} 55%, transparent), 0 30px 80px -30px rgba(0,0,0,0.9)` }}
      >
        <QrCode value={qr} className="block h-auto w-full" />
      </div>
      {cta && (
        <span className="max-w-[32cqw] text-center text-[min(2.1cqw,4cqh)] leading-tight font-semibold text-fg">{cta}</span>
      )}
      <span className="font-mono text-[min(1.7cqw,3.2cqh)] tracking-[0.04em]" style={{ color: tone[0] }}>
        {shortLink(link)}
      </span>
    </div>
  );
}

type Field = (key: string) => string;

function Promo({ f, link, qr, tone }: { f: Field; link: string | null; qr: string | null; tone: [string, string] }) {
  return (
    <div className="relative flex h-full items-center gap-[5cqw] px-[6cqw] pt-[5cqh] pb-[12cqh]">
      <div className="flex min-w-0 flex-1 flex-col gap-[3cqh]">
        {f("eyebrow") && (
          <Rise i={0}>
            <span
              className="inline-block rounded-full border px-[1.8cqw] py-[0.9cqh] text-[min(1.6cqw,3cqh)] font-bold tracking-[0.28em] uppercase"
              style={{ borderColor: tone[0], color: tone[0], background: `color-mix(in oklab, ${tone[0]} 12%, transparent)` }}
            >
              {f("eyebrow")}
            </span>
          </Rise>
        )}
        <Rise i={1} className="font-serif text-[min(7.4cqw,15cqh)] leading-[0.98]" style={metal(tone)}>
          {f("title")}
        </Rise>
        {f("when") && (
          <Rise i={2} className="flex items-center gap-[1.2cqw] text-[min(3cqw,5.6cqh)] leading-tight text-fg/90">
            <span aria-hidden className="inline-block h-[min(1cqw,2cqh)] w-[min(1cqw,2cqh)] rotate-45" style={{ background: tone[0] }} />
            {f("when")}
          </Rise>
        )}
        {f("price") && (
          <Rise i={3} className="flex items-baseline gap-[1.2cqw]">
            <span className="text-[min(1.6cqw,3cqh)] font-bold tracking-[0.24em] text-fg-muted uppercase">Fee</span>
            <span className="font-serif text-[min(6.4cqw,12cqh)] leading-none" style={metal(tone)}>
              {f("price")}
            </span>
          </Rise>
        )}
        {!link && f("cta") && (
          <Rise i={4} className="text-[min(2.4cqw,4.4cqh)] font-semibold text-fg">
            {f("cta")}
          </Rise>
        )}
      </div>
      {link && qr && <QrCard link={link} qr={qr} cta={f("cta")} tone={tone} />}
    </div>
  );
}

/* The 3D spotlight's own colours: magenta into indigo, whatever the centre's metal. */
const SPOT = {
  magenta: "#f24bff",
  pink: "#ff3d9a",
  red: "#ff2d55",
  blue: "#3b3dff",
  yellow: "#ffd52e",
  cyan: "#2fd4ff",
};

/** A glossy 3D capsule: one arm of the X. */
function Capsule({ angle, from, to, delay }: { angle: number; from: string; to: string; delay: string }) {
  return (
    <span
      aria-hidden
      className="absolute top-1/2 left-1/2 h-[66cqh] w-[11.5cqw] animate-bob rounded-full motion-reduce:animate-none"
      style={{
        transform: `translate(-50%, -50%) rotate(${angle}deg)`,
        background: `linear-gradient(180deg, ${from}, ${to})`,
        boxShadow: [
          "inset 0.9cqw 1.4cqh 1.6cqw rgba(255,255,255,0.45)",
          "inset -1.2cqw -2cqh 2.4cqw rgba(40,0,60,0.35)",
          `0 0 5cqw color-mix(in oklab, ${from} 45%, transparent)`,
        ].join(", "),
        animationDelay: delay,
      }}
    />
  );
}

/** An outlined ring or a dot, floating. */
function Bubble({ x, y, size, ring, color = "white", delay = "0s" }: { x: string; y: string; size: string; ring?: boolean; color?: string; delay?: string }) {
  return (
    <span
      aria-hidden
      className="absolute animate-bob rounded-full motion-reduce:animate-none"
      style={{
        left: x,
        top: y,
        width: size,
        height: size,
        border: ring ? `max(2px, 0.32cqw) solid ${color}` : undefined,
        background: ring ? "transparent" : color,
        boxShadow: ring ? `0 0 1.6cqw color-mix(in oklab, ${color} 40%, transparent)` : `0 0 1.2cqw ${color}`,
        animationDelay: delay,
      }}
    />
  );
}

/**
 * The 3D spotlight: a glowing screen hanging in a magenta-to-indigo sky, tilted
 * and turning slowly, with a glossy X in its middle and the slide's photo
 * stepping out over its top edge. The words sit on the screen like a website's
 * first page, so it reads as the start of something to book.
 */
function Spotlight({ f, link, qr, photo }: { f: Field; link: string | null; qr: string | null; photo: string | null }) {
  const tags = f("tags")
    .split(/·|,|\n/)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 3);
  const chip = [SPOT.magenta, SPOT.blue, SPOT.yellow];
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ background: `linear-gradient(135deg, ${SPOT.magenta} 0%, #a63fe6 30%, #5b35cf 62%, #2b2a8f 100%)` }}
    >
      {/* Soft light pooling in the sky behind the screen. */}
      <div
        aria-hidden
        className="absolute -top-[25%] -left-[10%] h-[80%] w-[55%] animate-drift rounded-full opacity-60 blur-[60px] motion-reduce:animate-none"
        style={{ background: "radial-gradient(circle, #ff7bff, transparent 65%)" }}
      />
      <div
        aria-hidden
        className="absolute -right-[15%] -bottom-[30%] h-[85%] w-[60%] animate-drift rounded-full opacity-50 blur-[70px] [animation-delay:-8s] motion-reduce:animate-none"
        style={{ background: "radial-gradient(circle, #2b6bff, transparent 65%)" }}
      />

      <div className="absolute inset-0 [perspective:140cqw]">
        <div className="absolute inset-x-[6cqw] top-[10cqh] bottom-[8cqh] animate-sway [transform-style:preserve-3d] motion-reduce:animate-none">
          {/* The screen itself. */}
          <div
            className="absolute inset-0 overflow-hidden rounded-[2cqw] border border-white/10"
            style={{
              background: "radial-gradient(ellipse at 55% 50%, #3646cf 0%, #2a2f9c 42%, #1b1c5e 100%)",
              boxShadow: "0 7cqh 9cqh -2cqh rgba(25,8,70,0.75), 0 2cqh 3cqh -1cqh rgba(25,8,70,0.5)",
            }}
          >
            {/* Top bar, like a website. */}
            <div className="absolute inset-x-0 top-0 flex h-[9cqh] items-center justify-between pr-[1.4cqw] pl-[2.2cqw]">
              <span className="flex items-center gap-[0.8cqw]">
                <LogoMark size={40} tone={[SPOT.yellow, SPOT.magenta]} className="h-[4.2cqh] w-[4.2cqh] text-white" />
                <span className="flex flex-col leading-none">
                  <span className="text-[min(1.5cqw,3cqh)] font-extrabold tracking-[0.04em] text-white italic">
                    FETS<span style={{ color: SPOT.magenta }}>.online</span>
                  </span>
                  <span className="mt-[0.4cqh] text-[min(0.75cqw,1.5cqh)] text-white/60">Your test centre</span>
                </span>
              </span>
              <span className="flex h-full items-center gap-[2.4cqw] text-[min(1cqw,2cqh)] font-semibold text-white/85">
                <span>Exams</span>
                <span className="relative flex h-full items-center px-[0.6cqw]">
                  <span aria-hidden className="absolute inset-x-0 top-0 h-[70%] rounded-b-[0.4cqw]" style={{ background: SPOT.cyan, opacity: 0.55 }} />
                  <span className="relative">Mock tests</span>
                </span>
                <span>Centres</span>
                <span>Book</span>
                <span
                  aria-hidden
                  className="grid h-[5cqh] w-[5cqh] grid-cols-2 place-content-center gap-[0.5cqh] rounded-[0.6cqw] p-[1.2cqh]"
                  style={{ background: SPOT.magenta }}
                >
                  {[0, 1, 2, 3].map((i) => (
                    <span key={i} className="h-[0.7cqh] w-[0.7cqh] rounded-full bg-white" />
                  ))}
                </span>
              </span>
            </div>

            {/* The glossy X, and its shadow on the floor of the screen. */}
            <div className="absolute top-[52%] left-[47%] h-0 w-0">
              <span
                aria-hidden
                className="absolute top-[30cqh] left-0 h-[5cqh] w-[34cqw] -translate-x-1/2 rounded-[50%] bg-black/40 blur-[18px]"
              />
              <Capsule angle={-38} from={SPOT.magenta} to={SPOT.blue} delay="0s" />
              <Capsule angle={38} from={SPOT.pink} to={SPOT.red} delay="-3s" />
            </div>

            {/* Words on the left, like the first page of a site. */}
            <div className="absolute top-[30%] left-[4cqw] flex w-[24cqw] flex-col gap-[2.2cqh]">
              <Rise i={0} className="text-[min(2.8cqw,5.6cqh)] leading-none font-semibold text-white">
                {f("eyebrow")}
              </Rise>
              {f("body") && (
                <Rise i={1} className="text-[min(1.15cqw,2.3cqh)] leading-snug text-white/70">
                  {f("body")}
                </Rise>
              )}
              {f("cta") && (
                <Rise i={2}>
                  <span className="inline-block rounded-[0.5cqw] bg-white px-[1.4cqw] py-[1cqh] text-[min(1.1cqw,2.2cqh)] font-bold text-[#24206b] shadow-[0_1cqh_2cqh_-1cqh_rgba(0,0,0,0.6)]">
                    {f("cta")}
                  </span>
                </Rise>
              )}
            </div>

            {/* Exams as three bright chips, bottom left. */}
            {tags.length > 0 && (
              <div className="absolute bottom-[5cqh] left-[4cqw] flex gap-[0.6cqw]">
                {tags.map((t, i) => (
                  <span
                    key={`${i}-${t}`}
                    className="animate-rise rounded-[0.4cqw] px-[1cqw] py-[1cqh] font-mono text-[min(1cqw,2cqh)] font-bold tracking-[0.08em] uppercase motion-reduce:animate-none"
                    style={{
                      background: chip[i],
                      color: i === 2 ? "#1d1a52" : "white",
                      animationDelay: `${700 + i * 140}ms`,
                    }}
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}

            {/* The tall word down the right side. */}
            {f("side") && (
              <div className="absolute top-1/2 right-[2.2cqw] flex -translate-y-1/2 items-center">
                <span className="text-[min(5.2cqw,10cqh)] leading-none font-black tracking-[0.04em] text-white uppercase [writing-mode:vertical-rl] rotate-180">
                  {f("side")}
                </span>
              </div>
            )}
            <span
              aria-hidden
              className="absolute right-[6cqw] bottom-[5cqh] left-[40cqw] h-[0.5cqh] rounded-full"
              style={{ background: `linear-gradient(90deg, transparent, ${SPOT.magenta})` }}
            />

            {/* Floating rings and dots. */}
            <Bubble x="26cqw" y="22cqh" size="2.4cqw" ring delay="-1s" />
            <Bubble x="60cqw" y="17cqh" size="4cqw" ring delay="-2.5s" />
            <Bubble x="78cqw" y="20cqh" size="1.6cqw" ring color={SPOT.pink} delay="-4s" />
            <Bubble x="34cqw" y="62cqh" size="1.3cqw" ring color={SPOT.yellow} delay="-0.5s" />
            <Bubble x="79.2cqw" y="21.2cqh" size="0.6cqw" color={SPOT.pink} delay="-4s" />
            <Bubble x="68cqw" y="58cqh" size="0.7cqw" color="white" delay="-2s" />
          </div>

          {/* The photo steps out over the screen's top edge; without one, the word stands alone. */}
          {photo && (
            <div className="pointer-events-none absolute top-[-7cqh] bottom-[9cqh] left-[47%] -translate-x-1/2 [transform:translateZ(4cqw)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo}
                alt=""
                className="h-full w-auto max-w-[30cqw] animate-pop object-contain object-bottom [animation-delay:350ms] motion-reduce:animate-none"
                style={{ filter: "drop-shadow(0 3cqh 3cqh rgba(20,6,60,0.55))" }}
              />
            </div>
          )}

          {/* The big word over the X. */}
          <div className="pointer-events-none absolute top-[50%] left-[47%] flex -translate-x-1/2 flex-col items-center [transform:translateZ(6cqw)]">
            <Rise
              i={3}
              className="text-center text-[min(6.2cqw,12cqh)] leading-none font-extrabold whitespace-nowrap text-white/90"
              style={{ textShadow: "0 0.6cqh 2.4cqh rgba(60,0,80,0.45)" }}
            >
              {f("word")}
            </Rise>
            {f("sub") && (
              <Rise i={4} className="mt-[1cqh] text-[min(1.6cqw,3.2cqh)] font-semibold text-white/75">
                {f("sub")}
              </Rise>
            )}
          </div>

          {/* Scan to book, or a play button, to the right of the X. */}
          <div className="absolute top-[40%] right-[10cqw] [transform:translateZ(3cqw)]">
            {link && qr ? (
              <div className="flex animate-rise flex-col items-center gap-[1.2cqh] [animation-delay:600ms] motion-reduce:animate-none">
                <span
                  className="w-[min(13cqw,26cqh)] rounded-[1cqw] bg-white p-[0.7cqw]"
                  style={{ boxShadow: `0 0 0 0.4cqw ${SPOT.magenta}, 0 2cqh 4cqh -1cqh rgba(20,6,60,0.7)` }}
                >
                  <QrCode value={qr} className="block h-auto w-full" />
                </span>
                <span className="font-mono text-[min(1.1cqw,2.2cqh)] font-semibold text-white">{shortLink(link)}</span>
              </div>
            ) : (
              <span className="flex items-center gap-[1cqw] text-[min(1.1cqw,2.2cqh)] font-semibold text-white/85">
                Let&apos;s start
                <span className="flex h-[min(4.4cqw,8.8cqh)] w-[min(4.4cqw,8.8cqh)] items-center justify-center rounded-full bg-white shadow-[0_0_3cqw_rgba(255,255,255,0.5)]">
                  <span aria-hidden className="ml-[0.3cqw] h-0 w-0 border-y-[min(0.8cqw,1.6cqh)] border-l-[min(1.3cqw,2.6cqh)] border-y-transparent" style={{ borderLeftColor: SPOT.magenta }} />
                </span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Batch({ f, link, qr, tone }: { f: Field; link: string | null; qr: string | null; tone: [string, string] }) {
  return (
    <div className="relative flex h-full items-center gap-[5cqw] px-[6cqw] pt-[5cqh] pb-[12cqh]">
      <div className="flex min-w-0 flex-1 flex-col gap-[3.4cqh]">
        <Rise i={0} className="text-[min(1.6cqw,3cqh)] font-bold tracking-[0.28em] text-fg-muted uppercase">
          New batch
        </Rise>
        <Rise i={1} className="font-serif text-[min(7.4cqw,15cqh)] leading-[0.98]" style={metal(tone)}>
          {f("title")}
        </Rise>
        <Rise i={2} className="flex flex-wrap items-center gap-[1.6cqw]">
          {f("starts") && (
            <span
              className="rounded-[1.4cqw] px-[2cqw] py-[1.4cqh] text-[min(2.8cqw,5.4cqh)] font-bold text-[#141009]"
              style={{ background: `linear-gradient(135deg, ${tone[0]}, ${tone[1]})` }}
            >
              {f("starts")}
            </span>
          )}
          {f("seats") && (
            <span className="flex items-center gap-[1cqw] rounded-[1.4cqw] border border-rust/60 bg-rust/15 px-[2cqw] py-[1.4cqh] text-[min(2.6cqw,5cqh)] font-bold text-fg">
              <span className="h-[min(1.1cqw,2cqh)] w-[min(1.1cqw,2cqh)] animate-pulse-dot rounded-full bg-rust motion-reduce:animate-none" />
              {f("seats")}
            </span>
          )}
        </Rise>
        {f("note") && (
          <Rise i={3} className="max-w-[60cqw] text-[min(2.5cqw,4.6cqh)] leading-snug text-fg-muted">
            {f("note")}
          </Rise>
        )}
      </div>
      {link && qr && <QrCard link={link} qr={qr} cta="Scan to know more" tone={tone} size="min(23cqw,48cqh)" />}
    </div>
  );
}

function Partners({ f, tone }: { f: Field; tone: [string, string] }) {
  const names = f("names")
    .split(/\n|,/)
    .map((n) => n.trim())
    .filter(Boolean)
    .slice(0, 9);
  const cols = names.length <= 4 ? 2 : 3;
  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-[5cqh] px-[6cqw] pt-[4cqh] pb-[12cqh]">
      <Rise i={0} className="text-center font-serif text-[min(4.6cqw,9cqh)] leading-tight" style={metal(tone)}>
        {f("heading")}
      </Rise>
      <div className="grid w-full gap-[1.6cqw]" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {names.map((name, i) => (
          <span
            key={`${i}-${name}`}
            className="relative flex animate-rise items-center justify-center overflow-hidden rounded-[1.6cqw] border border-white/12 bg-white/[0.05] px-[1.5cqw] py-[3.4cqh] backdrop-blur-sm motion-reduce:animate-none"
            style={{ animationDelay: `${300 + i * 120}ms` }}
          >
            <span className="truncate text-[min(3cqw,6cqh)] font-semibold tracking-[0.06em] text-fg">{name}</span>
            <span
              aria-hidden
              className="absolute inset-y-0 left-0 w-[40%] animate-sheen motion-reduce:hidden"
              style={{
                background: `linear-gradient(90deg, transparent, color-mix(in oklab, ${tone[0]} 30%, transparent), transparent)`,
                animationDelay: `${i * 0.35}s`,
              }}
            />
          </span>
        ))}
      </div>
    </div>
  );
}

function Tip({ f, tone }: { f: Field; tone: [string, string] }) {
  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-[3cqh] px-[9cqw] pb-[10cqh] text-center">
      <Rise i={0} className="-mb-[9cqh] font-serif text-[min(16cqw,30cqh)] leading-none" style={metal(tone)}>
        “
      </Rise>
      <Rise i={1} className="max-w-[24ch] font-serif text-[min(6.2cqw,12cqh)] leading-[1.08] whitespace-pre-line text-fg">
        {f("text")}
      </Rise>
      {f("label") && (
        <Rise i={2} className="flex items-center gap-[1.4cqw] text-[min(1.7cqw,3.2cqh)] font-bold tracking-[0.28em] uppercase" style={{ color: tone[0] }}>
          <span className="h-px w-[5cqw]" style={{ background: tone[0] }} />
          {f("label")}
          <span className="h-px w-[5cqw]" style={{ background: tone[0] }} />
        </Rise>
      )}
    </div>
  );
}

function Poster({ slide, caption, link, qr }: { slide: TvSlide; caption: string; link: string | null; qr: string | null }) {
  const url = slide.media_url ?? null;
  return (
    <div className="absolute inset-0">
      {url && slide.media_kind === "image" && (
        <>
          {/* The same picture, blurred, fills whatever the poster's shape leaves. */}
          <div
            aria-hidden
            className="absolute inset-0 scale-110 bg-cover bg-center opacity-50 blur-[40px]"
            style={{ backgroundImage: `url("${url}")` }}
          />
          {/* A signed link from a private bucket; next/image cannot optimise it. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="" className="absolute inset-0 h-full w-full object-contain" />
        </>
      )}
      {url && slide.media_kind === "video" && (
        <video src={url} autoPlay muted loop playsInline className="absolute inset-0 h-full w-full bg-black object-contain" />
      )}
      {!url && (
        <div className="absolute inset-0 flex items-center justify-center text-[min(2cqw,4cqh)] text-fg-faint">
          {slide.kind === "ad" ? "Choose a video" : "Choose an image or a video"}
        </div>
      )}
      {(caption || link) && (
        <div className="absolute inset-x-0 bottom-0 flex items-end gap-[3cqw] bg-[linear-gradient(0deg,rgba(0,0,0,0.85),transparent)] px-[4cqw] pt-[10cqh] pb-[4cqh]">
          <span className="min-w-0 flex-1 font-serif text-[min(4cqw,8cqh)] leading-tight text-white">{caption}</span>
          {link && qr && (
            <span className="flex shrink-0 flex-col items-center gap-[1cqh]">
              <span className="w-[min(14cqw,28cqh)] rounded-[8%] bg-white p-[3%]">
                <QrCode value={qr} className="block h-auto w-full" />
              </span>
              <span className="font-mono text-[min(1.4cqw,2.6cqh)] text-white/85">{shortLink(link)}</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/** How tall the ticker strip stands, for whatever must leave room for it. */
export const TICKER_HEIGHT = "clamp(20px, 8cqh, 96px)";

/**
 * The ticker: the centre's lines scrolling along the bottom of the TV, like a
 * news channel's. Two copies run side by side and move one copy's width, so
 * the loop never shows a seam.
 */
export function TickerStrip({ lines, tone }: { lines: string[]; tone: [string, string] }) {
  const { lines: run, seconds } = tickerRun(lines);
  const copy = (hidden: boolean) => (
    <span aria-hidden={hidden || undefined} className="flex shrink-0 items-center pl-[2.4cqw]">
      {run.map((line, i) => (
        <span key={i} className="flex shrink-0 items-center">
          <span className="whitespace-nowrap">{line}</span>
          <span aria-hidden className="mx-[2.4cqw] h-[1.1cqh] w-[1.1cqh] shrink-0 rotate-45" style={{ background: tone[0] }} />
        </span>
      ))}
    </span>
  );
  return (
    <div style={{ height: TICKER_HEIGHT }} className="flex w-full items-stretch overflow-hidden border-t border-white/10 bg-[#09090c]">
      <span
        className="flex shrink-0 items-center px-[1.8cqw] font-mono text-[clamp(7px,2.2cqh,26px)] font-extrabold tracking-[0.2em] text-[#191309] uppercase"
        style={{ background: `linear-gradient(135deg, ${tone[0]}, ${tone[1]})` }}
      >
        Updates
      </span>
      <div className="relative min-w-0 flex-1 overflow-hidden">
        {/* Keyed on the words, so new lines start a fresh pass rather than jump. */}
        <div
          key={run.join("\n")}
          className="absolute inset-y-0 left-0 flex w-max animate-ticker items-center text-[clamp(9px,4cqh,44px)] font-semibold text-fg motion-reduce:animate-none"
          style={{ animationDuration: `${seconds}s` }}
        >
          {copy(false)}
          {copy(true)}
        </div>
      </div>
    </div>
  );
}

/** A ticker line in the console: the strip as it runs along the bottom of the TV. */
function TickerPreview({ text, tone }: { text: string; tone: [string, string] }) {
  return (
    <>
      <div className="absolute inset-x-0 top-0 bottom-[8cqh] flex items-center justify-center px-[6cqw] text-center text-[min(2.4cqw,4.4cqh)] text-fg-faint">
        Scrolls along the bottom of the TV while nobody is being called
      </div>
      <div className="absolute inset-x-0 bottom-0">
        <TickerStrip lines={[text || "Write the line"]} tone={tone} />
      </div>
    </>
  );
}

/**
 * A video ad on the hall TV: the whole screen, start to finish, and then the
 * loop moves on. A call cuts in at once: the ad pauses out of sight and carries
 * on from the same moment afterwards. A file that will not play, or stops
 * moving, gives way rather than leave a black screen.
 */
export function AdBreak({
  slide,
  paused,
  sound,
  clock,
  onDone,
  style,
}: {
  slide: TvSlide;
  /** A call is on: hold still, out of sight. */
  paused: boolean;
  /** Whether this screen may play sound at all; the ad's own setting decides after that. */
  sound: boolean;
  clock: string;
  onDone: () => void;
  style?: CSSProperties;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const done = useRef(onDone);
  // Once only: a broken file can fail to load and then refuse to play, and the loop must move on just once.
  const over = useRef(false);
  const finish = () => {
    if (over.current) return;
    over.current = true;
    done.current();
  };
  // The TV's state re-signs file links whenever it changes; the link this turn
  // started with keeps the video from starting over halfway through.
  const [src] = useState(slide.media_url ?? undefined);
  const qr = qrTarget(slide, useScanBase());
  const withSound = sound && adSound(slide);

  useEffect(() => {
    done.current = onDone;
  });

  // Play, or hold still under a call. With sound only where the browser allows it.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (paused) {
      v.pause();
      return;
    }
    v.muted = !withSound;
    v.play().catch(() => {
      v.muted = true;
      v.play().catch(finish);
    });
  }, [paused, withSound]);

  // Thirty seconds without moving, or past the limit, and the ad gives way.
  useEffect(() => {
    if (paused) return;
    let last = -1;
    let still = 0;
    const watch = window.setInterval(() => {
      const v = video.current;
      if (!v) return;
      if (v.currentTime >= AD_MAX_SECONDS) return finish();
      still = v.currentTime === last ? still + 1 : 0;
      last = v.currentTime;
      if (still >= 6) finish();
    }, 5000);
    return () => window.clearInterval(watch);
  }, [paused]);

  return (
    <section
      aria-label="Video ad"
      style={style}
      className={`absolute inset-x-0 top-0 z-10 overflow-hidden bg-black [container-type:size] ${paused ? "hidden" : ""}`}
    >
      <video
        ref={video}
        src={src}
        playsInline
        preload="auto"
        onEnded={finish}
        onError={finish}
        className="absolute inset-0 h-full w-full object-contain"
      />
      <span className="absolute top-[3cqh] left-[2.5cqw] rounded-full bg-black/60 px-[1.6cqw] py-[0.8cqh] text-[clamp(8px,2.6cqh,28px)] font-semibold text-white/90">
        Your name comes up here when it is your turn
      </span>
      <span className="absolute top-[3cqh] right-[2.5cqw] rounded-full bg-black/60 px-[1.6cqw] py-[0.8cqh] font-mono text-[clamp(8px,2.8cqh,30px)] font-semibold text-white/90 tabular-nums">
        {clock}
      </span>
      {slide.link && qr && (
        <span className="absolute right-[2.5cqw] bottom-[4cqh] flex flex-col items-center gap-[1cqh] rounded-[1.2cqw] bg-black/60 p-[1cqw]">
          <span className="w-[min(12cqw,22cqh)] rounded-[8%] bg-white p-[3%]">
            <QrCode value={qr} className="block h-auto w-full" />
          </span>
          <span className="font-mono text-[clamp(7px,2cqh,22px)] text-white/85">{shortLink(slide.link)}</span>
        </span>
      )}
    </section>
  );
}
