import React, { useRef, useState, useEffect, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

// ─── PARTICLE NETWORK (Hero) ───────────────────────────────────────────────
function ParticleNetwork({ scrollProgress, mouse }) {
  const group = useRef();
  const targetRot = useRef({ x: 0, y: 0 });
  const nodeCount = 80;

  const { positions, connections } = useMemo(() => {
    const positions = Array.from({ length: nodeCount }, () => [
      (Math.random() - 0.5) * 14,
      (Math.random() - 0.5) * 14,
      (Math.random() - 0.5) * 5,
    ]);
    const connections = [];
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        const dx = positions[i][0] - positions[j][0];
        const dy = positions[i][1] - positions[j][1];
        const dz = positions[i][2] - positions[j][2];
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < 3.5) connections.push([i, j]);
      }
    }
    return { positions, connections };
  }, []);

  const lineGeometry = useMemo(() => {
    const points = [];
    connections.forEach(([i, j]) => {
      points.push(new THREE.Vector3(...positions[i]));
      points.push(new THREE.Vector3(...positions[j]));
    });
    return new THREE.BufferGeometry().setFromPoints(points);
  }, [connections, positions]);

  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.getElapsedTime();

    // Smooth cursor follow
    targetRot.current.x = mouse.current.y * 0.5;
    targetRot.current.y = mouse.current.x * 0.5;
    group.current.rotation.x += (targetRot.current.x - group.current.rotation.x) * 0.04;
    group.current.rotation.y += (targetRot.current.y + t * 0.05 - group.current.rotation.y) * 0.04;

    const s = (1 - scrollProgress * 0.25) * 1.3;
    group.current.scale.set(s, s, s);
    group.current.position.z = scrollProgress * 3;
  });

  return (
    <group ref={group}>
      <lineSegments geometry={lineGeometry}>
        <lineBasicMaterial color="#FFC200" transparent opacity={0.09} />
      </lineSegments>
      {positions.map((pos, i) => (
        <mesh key={i} position={pos}>
          <sphereGeometry args={[i % 12 === 0 ? 0.07 : 0.03, 8, 8]} />
          <meshStandardMaterial color="#FFC200" emissive="#FFC200" emissiveIntensity={i % 12 === 0 ? 1.5 : 0.6} metalness={1} roughness={0} />
        </mesh>
      ))}
      <mesh>
        <sphereGeometry args={[0.15, 32, 32]} />
        <meshStandardMaterial color="#FFC200" emissive="#FFC200" emissiveIntensity={3} metalness={1} roughness={0} />
      </mesh>
    </group>
  );
}

// ─── AMBIENT BACKGROUND NETWORK ─────────────────────────────────────────────
function AmbientNetwork() {
  const group = useRef();

  const { positions, connections } = useMemo(() => {
    const positions = Array.from({ length: 50 }, () => [
      (Math.random() - 0.5) * 18,
      (Math.random() - 0.5) * 18,
      (Math.random() - 0.5) * 4,
    ]);
    const connections = [];
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        const dx = positions[i][0] - positions[j][0];
        const dy = positions[i][1] - positions[j][1];
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 4) connections.push([i, j]);
      }
    }
    return { positions, connections };
  }, []);

  const lineGeometry = useMemo(() => {
    const points = [];
    connections.forEach(([i, j]) => {
      points.push(new THREE.Vector3(...positions[i]));
      points.push(new THREE.Vector3(...positions[j]));
    });
    return new THREE.BufferGeometry().setFromPoints(points);
  }, [connections, positions]);

  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.getElapsedTime();
    group.current.rotation.y = t * 0.018;
    group.current.rotation.x = Math.sin(t * 0.012) * 0.06;
  });

  return (
    <group ref={group}>
      <lineSegments geometry={lineGeometry}>
        <lineBasicMaterial color="#FFC200" transparent opacity={0.04} />
      </lineSegments>
      {positions.map((pos, i) => (
        <mesh key={i} position={pos}>
          <sphereGeometry args={[0.025, 6, 6]} />
          <meshStandardMaterial color="#FFC200" emissive="#FFC200" emissiveIntensity={0.4} transparent opacity={0.3} />
        </mesh>
      ))}
    </group>
  );
}

// ─── HACKATHON IMAGE CARD (HTML) ─────────────────────────────────────────────
function HackathonImg({ src, size }) {
  const [hovered, setHovered] = React.useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        overflow: "hidden",
        border: hovered ? "1px solid rgba(255,194,0,0.5)" : "1px solid rgba(255,194,0,0.08)",
        transition: "all 0.5s ease",
        cursor: "pointer",
        height: size === "large" ? "420px" : "200px",
        boxShadow: hovered ? "0 0 30px rgba(255,194,0,0.08)" : "none",
      }}
    >
      <img
        src={src}
        alt=""
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          filter: hovered ? "grayscale(0%) brightness(1)" : "grayscale(100%) brightness(0.6)",
          transform: hovered ? "scale(1.04)" : "scale(1)",
          transition: "all 0.6s ease",
        }}
      />
    </div>
  );
}

// ─── HACKATHON PANEL ────────────────────────────────────────────────────────
function HackathonPanel({ position, image, rotation = [0, 0, 0], delay = 0 }) {
  const texture = useTexture(image);
  const mesh = useRef();
  const [hovered, setHovered] = useState(false);
  const progress = useRef(0);
  const startZ = position[2] - 15;

  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const t = clock.getElapsedTime();

    // Soft landing animation with delay - slower and smoother
    const elapsed = Math.max(0, t - delay);
    progress.current = Math.min(1, elapsed * 0.25);
    const eased = 1 - Math.pow(1 - progress.current, 4);

    mesh.current.position.z = startZ + (position[2] - startZ) * eased;
    mesh.current.position.x = position[0];
    mesh.current.position.y = position[1] + Math.sin(t * 0.4 + delay) * 0.04;
    mesh.current.material.opacity = eased * 0.95;
  });

  return (
    <mesh
      ref={mesh}
      position={[position[0], position[1], startZ]}
      rotation={rotation}
      onPointerEnter={() => { setHovered(true); document.body.style.cursor = "pointer"; }}
      onPointerLeave={() => { setHovered(false); document.body.style.cursor = "default"; }}
    >
      <boxGeometry args={[3.2, 2.1, 0.07]} />
      <meshStandardMaterial
        map={texture}
        metalness={hovered ? 0.6 : 0.2}
        roughness={hovered ? 0.15 : 0.45}
        color={hovered ? "#ffffff" : "#888888"}
        emissive={hovered ? "#FFC200" : "#000000"}
        emissiveIntensity={hovered ? 0.12 : 0}
        transparent
        opacity={0}
      />
    </mesh>
  );
}

// ─── WIREFRAME SPHERE (About) ────────────────────────────────────────────────
function AboutSphere() {
  const mesh = useRef();
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    mesh.current.rotation.y = clock.getElapsedTime() * 0.1;
    mesh.current.rotation.x = clock.getElapsedTime() * 0.05;
  });
  return (
    <mesh ref={mesh}>
      <icosahedronGeometry args={[2, 2]} />
      <meshStandardMaterial color="#FFC200" wireframe transparent opacity={0.18} metalness={1} roughness={0.1} />
    </mesh>
  );
}

// ─── CONTACT RING ────────────────────────────────────────────────────────────
function ContactRing() {
  const ring1 = useRef();
  const ring2 = useRef();
  const ring3 = useRef();
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ring1.current) ring1.current.rotation.z = t * 0.07;
    if (ring2.current) ring2.current.rotation.z = -t * 0.05;
    if (ring3.current) ring3.current.rotation.y = t * 0.04;
  });
  return (
    <group>
      <mesh ref={ring1}>
        <torusGeometry args={[2.2, 0.008, 8, 120]} />
        <meshStandardMaterial color="#FFC200" emissive="#FFC200" emissiveIntensity={0.5} metalness={1} roughness={0} />
      </mesh>
      <mesh ref={ring2}>
        <torusGeometry args={[2.4, 0.004, 8, 120]} />
        <meshStandardMaterial color="#FFC200" emissive="#FFC200" emissiveIntensity={0.2} metalness={1} roughness={0} transparent opacity={0.4} />
      </mesh>
      <mesh ref={ring3} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.2, 0.004, 8, 120]} />
        <meshStandardMaterial color="#FFC200" emissive="#FFC200" emissiveIntensity={0.2} metalness={1} roughness={0} transparent opacity={0.3} />
      </mesh>
    </group>
  );
}

// ─── SCENE MANAGER ───────────────────────────────────────────────────────────
function Scene({ scrollProgress, activeSection, mouse }) {
  return (
    <>
      <ambientLight intensity={0.08} />
      <directionalLight position={[6, 8, 6]} intensity={2} color="#ffffff" />
      <pointLight position={[-6, 4, 6]} intensity={3} color="#FFC200" />
      <pointLight position={[6, -4, 3]} intensity={1.5} color="#ffffff" />
      <pointLight position={[0, 0, 8]} intensity={1} color="#FFC200" />

      {activeSection === "hero" && <ParticleNetwork scrollProgress={scrollProgress} mouse={mouse} />}
      {activeSection === "projects" && <AmbientNetwork />}
            {activeSection === "hackathons" && (
        <group>
          <ambientLight intensity={0.25} />
          <HackathonPanel position={[-4, 1.2, -2]} image="/PortfolioM/hackathons/win1.jpeg" rotation={[0, 0.3, 0]} delay={0.5} />
          <HackathonPanel position={[4, 1.2, -2]} image="/PortfolioM/hackathons/win2.jpeg" rotation={[0, -0.3, 0]} delay={1.2} />
          <HackathonPanel position={[0, -1.5, -3]} image="/PortfolioM/hackathons/win3.jpg" rotation={[0.1, 0, 0]} delay={1.9} />
          <HackathonPanel position={[-4, -1.5, -4]} image="/PortfolioM/hackathons/certificate1.jpeg" rotation={[0, 0.35, 0]} delay={2.6} />
          <HackathonPanel position={[4, -1.5, -4]} image="/PortfolioM/hackathons/certificate2.jpg" rotation={[0, -0.35, 0]} delay={3.3} />
        </group>
      )}
      {activeSection === "about" && <><AmbientNetwork /><AboutSphere /></>}
      {activeSection === "contact" && <><AmbientNetwork /><ContactRing /></>}
    </>
  );
}

// ─── PROJECTS DATA ───────────────────────────────────────────────────────────
const projects = [
  { name: "CredoPay", tag: "Solidity · React · X402", year: "2025", desc: "CredoPay is a full-stack Web3 payment platform that transforms complex cryptocurrency transactions into simple, UPI-like experiences. Built with modularity and scalability in mind, it bridges traditional payments and decentralized finance." },
  { name: "HueSAR", tag: "CUDA · PyTorch · CNN", year: "2025", desc: "HueSAR is a cutting-edge deep learning solution that breathes life into greyscale Synthetic Aperture Radar (SAR) images by transforming them into colorized representations. SAR images, captured by high-altitude geosynchronous satellites, are invaluable for studying geographical changes over time. However, their greyscale nature limits visual interpretation and analysis." },
  { name: "SatsPay", tag: "Tailwind · Zustand · Supabase", year: "2025", desc: "SatsPay is a production-ready Bitcoin wallet interface that combines Bitcoin transactions, Lightning Network payments, and automated payment (x402) capabilities into a seamless user experience. Built with modern web technologies, it provides secure wallet management with support for 12+ popular Bitcoin wallets." },
  { name: "MagnifyDX", tag: "Matplotlib · NumPy · OpenCV", year: "2025", desc: "MagnifyDX is an AI-powered medical image enhancement system that upscales and enhances medical scans including MRI, X-Ray, and CT scans. By leveraging advanced deep learning upscaling frameworks, MagnifyDX enables healthcare providers and patients to access high-quality diagnostic images at a fraction of the traditional cost." },
  { name: "Smart Query Processor", tag: "FastAPI · Accuracy 94% · NLTK", year: "2024", desc: "The Health Insurance Smart Query Processor is an intelligent document analysis system that revolutionizes how users interact with their health insurance policies. By leveraging advanced NLP models, the application automatically parses insurance documents, extracts key clauses, and validates user queries against policy terms in real-time." },
];

const skills = ["Solidity", "React", "PyTorch", "CUDA", "Tailwind", "Zustand", "FastAPI", "NumPy", "OpenCV", "NLTK", "CNN", "X402"];

const contactLinks = [
  { label: "GitHub", value: "github.com/Dhruvvv109", href: "https://github.com/Dhruvvv109" },
  { label: "LinkedIn", value: "linkedin.com/in/dhruv-parihar", href: "https://www.linkedin.com/in/dhruv-parihar-176847309" },
  { label: "Email", value: "dhruvforwork10@gmail.com", href: "mailto:dhruvforwork10@gmail.com" },
  { label: "CONTACT NO.", value: "9461092229", href: "tel:9461092229" },
];

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSection, setActiveSection] = useState("hero");
  const [showNav, setShowNav] = useState(false);
  const [activeProject, setActiveProject] = useState(null);
  const containerRef = useRef();
  const mouse = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e) => {
      mouse.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.current.y = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const sectionRefs = {
    hero: useRef(),
    projects: useRef(),
    hackathons: useRef(),
    about: useRef(),
    contact: useRef(),
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const scrollTop = container.scrollTop;
      const scrollHeight = container.scrollHeight - container.clientHeight;
      const pct = scrollTop / scrollHeight;
      setScrollProgress(pct);
      setShowNav(scrollTop > 80);

      // Detect active section
      const sections = ["hero", "projects", "hackathons", "about", "contact"];
      for (let i = sections.length - 1; i >= 0; i--) {
        const ref = sectionRefs[sections[i]].current;
        if (ref && ref.offsetTop <= scrollTop + window.innerHeight * 0.4) {
          setActiveSection(sections[i]);
          break;
        }
      }
    };

    container.addEventListener("scroll", handleScroll);
    return () => container.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollTo = (section) => {
    const ref = sectionRefs[section].current;
    if (ref) ref.scrollIntoView({ behavior: "smooth" });
  };

  const gold = "#FFC200";
  const font = "'Courier New', monospace";

  return (
    <div style={{ background: "#000", height: "100vh", overflow: "hidden", position: "relative", fontFamily: font }}>

      {/* ── PERSISTENT CANVAS ── */}
      <div style={{ position: "fixed", inset: 0, zIndex: 0 }}>
        <Canvas camera={{ position: [0, 0, 9], fov: 55 }}>
          <Scene scrollProgress={scrollProgress} activeSection={activeSection} mouse={mouse} />
        </Canvas>
      </div>

      {/* ── NAVBAR ── */}
      <nav style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
        display: "flex", justifyContent: "space-between", alignItems: "center",
        padding: "1.8rem 3rem",
        opacity: showNav ? 1 : 0,
        transform: showNav ? "translateY(0)" : "translateY(-100%)",
        transition: "opacity 0.7s ease, transform 0.7s ease",
        background: "linear-gradient(to bottom, rgba(0,0,0,0.7) 0%, transparent 100%)",
        backdropFilter: "blur(2px)",
      }}>
        <span style={{ color: gold, fontSize: "0.9rem", letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 500 }}>Dhruv Parihar</span>
        <div style={{ display: "flex", gap: "2.5rem" }}>
          {["projects", "hackathons", "about", "contact"].map(s => (
            <button key={s} onClick={() => scrollTo(s)}
              style={{ background: "none", border: "none", color: "rgba(255,255,255,0.6)", fontSize: "0.85rem", letterSpacing: "0.2em", textTransform: "uppercase", cursor: "pointer", transition: "color 0.3s", fontWeight: 400 }}
              onMouseEnter={e => e.target.style.color = gold}
              onMouseLeave={e => e.target.style.color = "rgba(255,255,255,0.6)"}
            >{s}</button>
          ))}
        </div>
      </nav>

      {/* ── SCROLLABLE CONTENT ── */}
      <div ref={containerRef} style={{ position: "relative", zIndex: 10, height: "100vh", overflowY: "scroll" }}>

        {/* ════ HERO SECTION ════ */}
        <section ref={sectionRefs.hero} style={{ height: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none", position: "relative" }}>
          <p style={{ color: gold, fontSize: "0.95rem", letterSpacing: "0.4em", textTransform: "uppercase", marginBottom: "1.2rem", opacity: 0.95, fontWeight: 500 }}>Web3 Architect</p>
          <h1 style={{ color: "#fff", fontSize: "clamp(2.5rem, 7vw, 6rem)", fontWeight: 100, letterSpacing: "0.3em", textTransform: "uppercase", margin: 0, textShadow: `0 0 80px rgba(255,194,0,0.15)` }}>
            Dhruv Parihar
          </h1>
          <div style={{ width: "60px", height: "1px", background: gold, margin: "2rem auto", opacity: 0.5 }} />
          <p style={{ color: "rgba(255,255,255,0.5)", fontSize: "0.95rem", letterSpacing: "0.25em", textTransform: "uppercase", textAlign: "center", lineHeight: 2.2, fontWeight: 300 }}>
            Intelligent Systems × Decentralized Networks
          </p>
          <div style={{ position: "absolute", bottom: "3rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem" }}>
            <div style={{ width: "1px", height: "40px", background: `linear-gradient(to bottom, transparent, ${gold})`, opacity: 0.4, animation: "lineDown 2s ease-in-out infinite" }} />
          </div>
        </section>

        {/* ════ PROJECTS SECTION ════ */}
        <section ref={sectionRefs.projects} style={{ minHeight: "100vh", display: "flex", alignItems: "center", padding: "8rem 0" }}>
          <div style={{ maxWidth: "820px", margin: "0 auto", padding: "0 3rem", width: "100%" }}>
            <p style={{ color: gold, fontSize: "0.85rem", letterSpacing: "0.4em", textTransform: "uppercase", marginBottom: "0.8rem", fontWeight: 500 }}>02</p>
            <h2 style={{ color: "#fff", fontSize: "clamp(2rem, 4vw, 3.5rem)", fontWeight: 100, letterSpacing: "0.2em", textTransform: "uppercase", margin: "0 0 4rem" }}>Ventures</h2>
            {projects.map((p, i) => (
              <div key={i} onClick={() => setActiveProject(activeProject === i ? null : i)}
                style={{ padding: "1.8rem 0", borderBottom: "1px solid rgba(255,194,0,0.08)", cursor: "pointer", transition: "padding-left 0.3s" }}
                onMouseEnter={e => e.currentTarget.style.paddingLeft = "1rem"}
                onMouseLeave={e => e.currentTarget.style.paddingLeft = "0"}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <p style={{ color: gold, fontSize: "0.75rem", letterSpacing: "0.25em", textTransform: "uppercase", margin: "0 0 0.5rem", opacity: 0.9, fontWeight: 500 }}>{p.tag}</p>
                    <h3 style={{ color: "#fff", fontSize: "clamp(1.1rem, 2.2vw, 1.8rem)", fontWeight: 300, letterSpacing: "0.12em", textTransform: "uppercase", margin: 0 }}>{p.name}</h3>
                  </div>
                  <span style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.85rem", letterSpacing: "0.15em", fontWeight: 400 }}>{p.year}</span>
                </div>
                {activeProject === i && (
                  <p style={{ color: "rgba(255,255,255,0.6)", fontSize: "1rem", lineHeight: 1.8, marginTop: "1rem", fontWeight: 300, maxWidth: "580px" }}>{p.desc}</p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ════ HACKATHONS SECTION ════ */}
        <section ref={sectionRefs.hackathons} style={{ minHeight: "100vh", padding: "8rem 0" }}>
          <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "0 3rem" }}>
            <p style={{ color: gold, fontSize: "0.85rem", letterSpacing: "0.4em", textTransform: "uppercase", marginBottom: "0.8rem", fontWeight: 500 }}>03</p>
            <h2 style={{ color: "#fff", fontSize: "clamp(2rem, 4vw, 3.5rem)", fontWeight: 100, letterSpacing: "0.2em", textTransform: "uppercase", margin: "0 0 5rem" }}>Win Stack</h2>

            {/* ARYA VERSE Block */}
            <div style={{ marginBottom: "6rem" }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: "1.5rem", marginBottom: "2.5rem" }}>
                <h3 style={{ color: "#fff", fontSize: "clamp(1.5rem, 3vw, 2.5rem)", fontWeight: 300, letterSpacing: "0.15em", textTransform: "uppercase", margin: 0 }}>ARYA VERSE</h3>
                <span style={{ color: gold, fontSize: "0.8rem", letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 500 }}>Winner · 2025</span>
              </div>
              <HackathonImg src="/PortfolioM/hackathons/win1.jpeg" size="large" />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginTop: "1rem" }}>
                <HackathonImg src="/PortfolioM/hackathons/win2.jpeg" size="small" />
                <HackathonImg src="/PortfolioM/hackathons/certificate1.jpeg" size="small" />
              </div>
              <p style={{ color: "rgba(255,255,255,0.6)", fontSize: "1rem", lineHeight: 1.8, fontWeight: 300, maxWidth: "600px", marginTop: "1.8rem" }}>
                Winner • Hack Arya Verse 2025 Secured 1st place (₹15,000 prize) in a 24-hour hackathon hosted by Arya College of Engineering & IT, Kukas, Jaipur.
              </p>
            </div>

            <div style={{ width: "100%", height: "1px", background: "linear-gradient(to right, #FFC200, transparent)", opacity: 0.15, marginBottom: "6rem" }} />

            {/* Innovate-A-Thon 3.0 Block */}
            <div style={{ marginBottom: "4rem" }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: "1.5rem", marginBottom: "2.5rem" }}>
                <h3 style={{ color: "#fff", fontSize: "clamp(1.5rem, 3vw, 2.5rem)", fontWeight: 300, letterSpacing: "0.15em", textTransform: "uppercase", margin: 0 }}>Innovate-A-Thon 3.0</h3>
                <span style={{ color: gold, fontSize: "0.8rem", letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 500 }}>2nd Runner-Up · 2025</span>
              </div>
              <HackathonImg src="/PortfolioM/hackathons/win3.jpg" size="large" />
              <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "1rem", marginTop: "1rem" }}>
                <HackathonImg src="/PortfolioM/hackathons/certificate2.jpg" size="small" />
              </div>
              <p style={{ color: "rgba(255,255,255,0.6)", fontSize: "1rem", lineHeight: 1.8, fontWeight: 300, maxWidth: "600px", marginTop: "1.8rem" }}>
                Secured 2nd Runner-Up in East India's premier Coinbase-sponsored Web3 hackathon, hosted by Entrepreneurship Development Cell, BIT Mesra, Ranchi (29–31 August 2025). From 350+ initial participants, our team ranked #1 in Round 1 and advanced to the final 40 teams.
              </p>
            </div>
          </div>
        </section>

        {/* ════ ABOUT SECTION ════ */}
        <section ref={sectionRefs.about} style={{ minHeight: "100vh", display: "flex", alignItems: "center", padding: "8rem 0" }}>
          <div style={{ maxWidth: "820px", margin: "0 auto", padding: "0 3rem", width: "100%" }}>
            <p style={{ color: gold, fontSize: "0.85rem", letterSpacing: "0.4em", textTransform: "uppercase", marginBottom: "0.8rem", fontWeight: 500 }}>04</p>
            <h2 style={{ color: "#fff", fontSize: "clamp(2rem, 4vw, 3.5rem)", fontWeight: 100, letterSpacing: "0.2em", textTransform: "uppercase", margin: "0 0 4rem" }}>The Kernel</h2>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4rem" }}>
              <div>
                <p style={{ color: "rgba(255,255,255,0.7)", fontSize: "1.05rem", lineHeight: 1.9, fontWeight: 300, marginBottom: "1.5rem" }}>
                  I'm a builder at the intersection of blockchain and artificial intelligence. My work focuses on creating payment systems that feel intuitive, AI models that solve real-world problems, and interfaces that make complex technology accessible to everyone.
                </p>
                <p style={{ color: "rgba(255,255,255,0.5)", fontSize: "1rem", lineHeight: 1.9, fontWeight: 300 }}>
                  Currently studying Computer Science at Government Engineering College, Ajmer while shipping production-ready applications. I believe in learning by building, and every project teaches me something new about what's possible when you combine curiosity with code. A lifelong football enthusiast, I bring the same passion, resilience, and team spirit from the pitch into every line of code I write.
                </p>
              </div>
              <div>
                <p style={{ color: gold, fontSize: "0.8rem", letterSpacing: "0.3em", textTransform: "uppercase", marginBottom: "1.5rem", fontWeight: 500 }}>Stack</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem" }}>
                  {skills.map(s => (
                    <span key={s} style={{ color: "rgba(255,255,255,0.5)", fontSize: "0.8rem", letterSpacing: "0.15em", textTransform: "uppercase", padding: "0.5rem 0.9rem", border: "1px solid rgba(255,194,0,0.2)", transition: "all 0.3s", cursor: "default", fontWeight: 400 }}
                      onMouseEnter={e => { e.target.style.color = gold; e.target.style.borderColor = gold; }}
                      onMouseLeave={e => { e.target.style.color = "rgba(255,255,255,0.5)"; e.target.style.borderColor = "rgba(255,194,0,0.2)"; }}
                    >{s}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── CONTACT PHOTO — ghost image inside 3D ring ── */}
        <div style={{
          position: "fixed",
          top: "50%", left: "50%",
          transform: "translate(-50%, -50%)",
          width: "520px", height: "520px",
          borderRadius: "50%",
          overflow: "hidden",
          zIndex: 1,
          pointerEvents: "none",
          opacity: activeSection === "contact" ? 0.45 : 0,
          transition: "opacity 1.4s ease",
        }}>
          <img src="/PortfolioM/dhruv.jpeg" alt="" style={{
            width: "100%", height: "100%",
            objectFit: "cover",
            objectPosition: "top center",
            filter: "grayscale(80%) brightness(0.7)",
          }} />
        </div>

        {/* ════ CONTACT SECTION ════ */}
        <section ref={sectionRefs.contact} style={{ minHeight: "100vh", display: "flex", alignItems: "center", padding: "8rem 0" }}>
          <div style={{ maxWidth: "820px", margin: "0 auto", padding: "0 3rem", width: "100%" }}>
            <p style={{ color: gold, fontSize: "0.85rem", letterSpacing: "0.4em", textTransform: "uppercase", marginBottom: "0.8rem", fontWeight: 500 }}>05</p>
            <h2 style={{ color: "#fff", fontSize: "clamp(2.5rem, 5vw, 4.5rem)", fontWeight: 100, letterSpacing: "0.2em", textTransform: "uppercase", margin: "0 0 0.5rem" }}>Let's Build</h2>
            <h2 style={{ color: gold, fontSize: "clamp(2.5rem, 5vw, 4.5rem)", fontWeight: 100, letterSpacing: "0.2em", textTransform: "uppercase", margin: "0 0 4rem" }}>Secure Systems.</h2>

            <div style={{ width: "60px", height: "1px", background: gold, marginBottom: "3rem", opacity: 0.5 }} />

            {contactLinks.map((l, i) => (
              <a key={i} href={l.href} target="_blank" rel="noreferrer"
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "2rem 0", borderBottom: "1px solid rgba(255,194,0,0.15)", textDecoration: "none", transition: "padding-left 0.4s, border-color 0.4s" }}
                onMouseEnter={e => { e.currentTarget.style.paddingLeft = "0.8rem"; e.currentTarget.style.borderColor = "rgba(255,194,0,0.4)"; }}
                onMouseLeave={e => { e.currentTarget.style.paddingLeft = "0"; e.currentTarget.style.borderColor = "rgba(255,194,0,0.15)"; }}
              >
                <span style={{ color: gold, fontSize: "0.95rem", letterSpacing: "0.25em", textTransform: "uppercase", fontWeight: 600 }}>{l.label}</span>
                <span style={{ color: "rgba(255,255,255,0.7)", fontSize: "1rem", letterSpacing: "0.08em", fontWeight: 400 }}>{l.value}</span>
              </a>
            ))}

            <p style={{ color: "rgba(255,255,255,0.25)", fontSize: "0.75rem", letterSpacing: "0.2em", textAlign: "center", marginTop: "5rem", textTransform: "uppercase", fontWeight: 300 }}>
              Dhruv Parihar · Web3 Architect · {new Date().getFullYear()}
            </p>
          </div>
        </section>

      </div>

      {/* ── SECTION INDICATOR ── */}
      <div style={{ position: "fixed", right: "2rem", top: "50%", transform: "translateY(-50%)", zIndex: 100, display: "flex", flexDirection: "column", gap: "0.6rem" }}>
        {["hero", "projects", "hackathons", "about", "contact"].map(s => (
          <button key={s} onClick={() => scrollTo(s)}
            style={{ width: "4px", height: activeSection === s ? "24px" : "4px", background: activeSection === s ? gold : "rgba(255,255,255,0.2)", border: "none", borderRadius: "2px", cursor: "pointer", transition: "all 0.4s ease", padding: 0 }}
          />
        ))}
      </div>

      <style>{`
        @keyframes spinRing { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes lineDown {
          0%, 100% { opacity: 0.2; transform: scaleY(0.8); }
          50% { opacity: 0.6; transform: scaleY(1); }
        }
        *::-webkit-scrollbar { display: none; }
        * { box-sizing: border-box; }
      `}</style>
    </div>
  );
}
