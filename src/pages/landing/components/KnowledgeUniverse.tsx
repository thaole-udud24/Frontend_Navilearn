import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';

// ============================================================================
// ABSTRACT 3D KNOWLEDGE UNIVERSE (HERO CANVAS + SEMANTIC NODES)
// ============================================================================

export function KnowledgeUniverse({
  activeConcept,
  onSelectConcept,
}: {
  activeConcept: string;
  onSelectConcept: (id: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);

  const semanticNodes = [
    { id: 'goals', code: '01', label: 'MỤC TIÊU', sub: 'Mục tiêu ôn thi', x: '4%', y: '14%' },
    { id: 'journey', code: '02', label: 'LỘ TRÌNH', sub: 'Lộ trình & Tiên quyết', x: '62%', y: '10%' },
    { id: 'learning', code: '03', label: 'HỌC TẬP', sub: 'Học cấu trúc', x: '2%', y: '74%' },
    { id: 'mastery', code: '04', label: 'LÀM CHỦ', sub: 'Bằng chứng làm chủ', x: '60%', y: '77%' }
  ];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    // 42 node trên mặt cầu Fibonacci đại diện cho hệ sinh thái tri thức
    const nodes: { x: number; y: number; z: number; isMajor: boolean; radius: number; phase: number }[] = [];
    const count = 42;
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const rAtY = Math.sqrt(1 - y * y);
      const theta = golden * i;
      nodes.push({
        x: Math.cos(theta) * rAtY,
        y,
        z: Math.sin(theta) * rAtY,
        isMajor: i % 7 === 0,
        radius: i % 7 === 0 ? 4.8 : 2.3,
        phase: i * 0.45
      });
    }

    // 4 vệ tinh hình học đại diện 4 cấp: Subject -> Chapter -> Topic -> Concept
    const satellites = [
      { orbitR: 1.38, speed: 0.28, angle: 0.4, yAmp: 0.25, size: 9 },
      { orbitR: 1.48, speed: -0.22, angle: 2.1, yAmp: -0.3, size: 8 },
      { orbitR: 1.32, speed: 0.24, angle: 3.7, yAmp: 0.32, size: 7 },
      { orbitR: 1.44, speed: -0.26, angle: 5.2, yAmp: -0.22, size: 8 }
    ];

    const resize = () => {
      const parent = containerRef.current;
      if (!parent) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth || 520;
      height = parent.clientHeight || 480;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    let resizeObs: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      resizeObs = new ResizeObserver(() => resize());
      resizeObs.observe(containerRef.current);
    }
    window.addEventListener('resize', resize);

    let time = 0;

    const project3D = (
      px: number,
      py: number,
      pz: number,
      cx: number,
      cy: number,
      baseRadius: number,
      rotY: number,
      rotX: number,
    ) => {
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const x1 = px * cosY - pz * sinY;
      const z1 = pz * cosY + px * sinY;

      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);
      const y2 = py * cosX - z1 * sinX;
      const z2 = z1 * cosX + py * sinX;

      const fov = 3.2;
      const scale = fov / (fov + z2);
      return {
        sx: cx + x1 * baseRadius * scale,
        sy: cy + y2 * baseRadius * scale,
        z: z2,
        scale
      };
    };

    const render = () => {
      if (!reducedMotion) {
        time += 0.0075;
      }

      mouseRef.current.x += (mouseRef.current.targetX - mouseRef.current.x) * 0.06;
      mouseRef.current.y += (mouseRef.current.targetY - mouseRef.current.y) * 0.06;

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const baseRadius = Math.min(width, height) * 0.31;

      const rotY = time * 0.55 + mouseRef.current.x * 0.55;
      const rotX = 0.24 + Math.sin(time * 0.4) * 0.08 + mouseRef.current.y * 0.35;

      // 1. Quầng ánh sáng không gian xanh dịu
      const atm = ctx.createRadialGradient(cx, cy, baseRadius * 0.05, cx, cy, baseRadius * 1.7);
      atm.addColorStop(0, 'rgba(143, 184, 245, 0.26)');
      atm.addColorStop(0.45, 'rgba(78, 136, 217, 0.13)');
      atm.addColorStop(0.75, 'rgba(169, 201, 245, 0.07)');
      atm.addColorStop(1, 'rgba(247, 249, 252, 0)');
      ctx.fillStyle = atm;
      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius * 1.7, 0, Math.PI * 2);
      ctx.fill();

      // 2. Các quỹ đạo nghiêng (Orbits)
      const orbits = [
        { rx: baseRadius * 1.38, ry: baseRadius * 0.42, tilt: -0.34, dash: [] as number[] },
        { rx: baseRadius * 1.52, ry: baseRadius * 0.48, tilt: 0.42, dash: [3, 7] },
        { rx: baseRadius * 1.22, ry: baseRadius * 0.34, tilt: 1.05, dash: [2, 6] }
      ];

      orbits.forEach((orb) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(orb.tilt + mouseRef.current.x * 0.08);
        ctx.strokeStyle = 'rgba(78, 136, 217, 0.18)';
        ctx.lineWidth = 1;
        ctx.setLineDash(orb.dash);
        ctx.beginPath();
        ctx.ellipse(0, 0, orb.rx, orb.ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      // 3. Lõi bát diện tri thức ở tâm (Octahedron Core), với quầng sáng mềm phía sau
      const coreVerts: [number, number, number][] = [
        [0, -0.36, 0],
        [0.32, 0, 0],
        [0, 0, 0.32],
        [-0.32, 0, 0],
        [0, 0, -0.32],
        [0, 0.36, 0]
      ];
      const coreEdges: [number, number][] = [
        [0, 1], [0, 2], [0, 3], [0, 4],
        [5, 1], [5, 2], [5, 3], [5, 4],
        [1, 2], [2, 3], [3, 4], [4, 1]
      ];
      const projCore = coreVerts.map(([vx, vy, vz]) =>
        project3D(vx, vy, vz, cx, cy, baseRadius, -rotY * 1.4, rotX * 1.2)
      );

      const coreGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseRadius * 0.46);
      coreGlow.addColorStop(0, 'rgba(78, 136, 217, 0.22)');
      coreGlow.addColorStop(1, 'rgba(78, 136, 217, 0)');
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius * 0.46, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(78, 136, 217, 0.55)';
      ctx.lineWidth = 1.3;
      ctx.lineJoin = 'round';
      coreEdges.forEach(([a, b]) => {
        ctx.beginPath();
        ctx.moveTo(projCore[a].sx, projCore[a].sy);
        ctx.lineTo(projCore[b].sx, projCore[b].sy);
        ctx.stroke();
      });

      // 4. Chiếu 42 node tri thức trên mặt cầu
      const projected = nodes.map((n, idx) => {
        const floatOffset = Math.sin(time * 2.2 + n.phase) * 0.03;
        const p = project3D(
          n.x * (1 + floatOffset),
          n.y * (1 + floatOffset),
          n.z * (1 + floatOffset),
          cx,
          cy,
          baseRadius,
          rotY,
          rotX
        );
        return { ...p, isMajor: n.isMajor, radius: n.radius, idx };
      });

      // Vẽ đường liên kết giữa các node lân cận
      for (let i = 0; i < projected.length; i++) {
        for (let j = i + 1; j < projected.length; j++) {
          const a = projected[i];
          const b = projected[j];
          const dist = Math.hypot(a.sx - b.sx, a.sy - b.sy);
          const limit = baseRadius * 0.56;
          if (dist < limit) {
            const frontness = (a.z + b.z) * 0.5 < 0 ? 0.34 : 0.11;
            const alpha = (1 - dist / limit) * frontness;
            ctx.strokeStyle = `rgba(78, 136, 217, ${alpha.toFixed(3)})`;
            ctx.lineWidth = (a.z + b.z) * 0.5 < 0 ? 1 : 0.6;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
        }
      }

      // Vẽ các node theo độ sâu z
      const isDarkTheme =
        document.documentElement.getAttribute('data-theme') === 'dark' ||
        document.documentElement.classList.contains('dark');
      projected
        .sort((a, b) => b.z - a.z)
        .forEach((p) => {
          const isFront = p.z < 0;
          const r = p.radius * p.scale;

          if (p.isMajor && isFront) {
            ctx.fillStyle = isDarkTheme ? 'rgba(112, 169, 238, 0.24)' : 'rgba(78, 136, 217, 0.18)';
            ctx.beginPath();
            ctx.arc(p.sx, p.sy, r * 2.4, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.fillStyle = p.isMajor
            ? isFront
              ? isDarkTheme
                ? '#70a9ee'
                : '#4e88d9'
              : '#a9c9f5'
            : isFront
              ? isDarkTheme
                ? '#dbeafe'
                : '#172b4d'
              : isDarkTheme
                ? 'rgba(148, 184, 240, 0.35)'
                : 'rgba(23, 43, 77, 0.25)';

          ctx.beginPath();
          ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
          ctx.fill();

          if (p.isMajor && isFront) {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(p.sx, p.sy, r * 0.38, 0, Math.PI * 2);
            ctx.fill();
          }
        });

      // 5. Vẽ 4 khối hình học vệ tinh
      satellites.forEach((sat, idx) => {
        const a = sat.angle + time * sat.speed;
        const sx3 = Math.cos(a) * sat.orbitR;
        const sz3 = Math.sin(a) * sat.orbitR;
        const sy3 = Math.sin(a * 1.5 + idx) * sat.yAmp;
        const p = project3D(sx3, sy3, sz3, cx, cy, baseRadius, rotY * 0.4, rotX);
        const s = sat.size * p.scale;

        ctx.save();
        ctx.translate(p.sx, p.sy);
        ctx.rotate(time * 0.8 + idx);
        ctx.fillStyle = p.z < 0 ? '#ffffff' : '#eaf2ff';
        ctx.strokeStyle = p.z < 0 ? '#4e88d9' : '#a9c9f5';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      if (resizeObs) resizeObs.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handleMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    mouseRef.current.targetX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouseRef.current.targetY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
  };

  const handleMouseLeave = () => {
    mouseRef.current.targetX = 0;
    mouseRef.current.targetY = 0;
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative h-[320px] w-full select-none sm:h-[360px] md:h-[380px] lg:h-[420px]"
    >
      <div className="pointer-events-none absolute left-2 top-1 flex items-center gap-2 text-[11px] font-medium uppercase tracking-widest text-[var(--text-muted)]">
        <span>Vũ trụ tri thức</span>
      </div>

      <canvas ref={canvasRef} className="block h-full w-full" aria-label="Mô hình 3D trừu tượng về vũ trụ tri thức" />

      {semanticNodes.map((node) => {
        const isSelected = activeConcept === node.id || hoveredNode === node.id;
        return (
          <button
            key={node.id}
            type="button"
            onMouseEnter={() => setHoveredNode(node.id)}
            onMouseLeave={() => setHoveredNode(null)}
            onClick={() => onSelectConcept && onSelectConcept(node.id)}
            style={{ left: node.x, top: node.y }}
            className={`group absolute z-10 flex items-center gap-2.5 rounded-xl border bg-[var(--surface-card)]/85 px-3 py-2 text-left shadow-sm backdrop-blur-md transition-all duration-300 ${
              isSelected
                ? '-translate-y-0.5 border-[var(--border-hover)] bg-[var(--surface-card-hover)]/95 shadow-lg shadow-[#4e88d9]/15 hover:-translate-y-1 hover:shadow-xl hover:shadow-[#4e88d9]/30'
                : 'border-[var(--border-primary)] hover:border-[var(--border-hover)] hover:bg-[var(--surface-card-hover)]/90 hover:shadow-md'
            }`}
          >
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold transition-colors ${
                isSelected
                  ? 'bg-[#4e88d9] text-white'
                  : 'bg-[var(--bg-tertiary)] text-[var(--accent-primary)] group-hover:bg-[#4e88d9] group-hover:text-white'
              }`}
            >
              {node.code}
            </span>
            <div className="hidden sm:block">
              <div className="nl-heading text-xs font-bold tracking-wider text-[var(--text-primary)]">{node.label}</div>
              <div className="text-[11px] text-[var(--text-secondary)]">{node.sub}</div>
            </div>
            <div className="sm:hidden">
              <div className="nl-heading text-[11px] font-bold text-[var(--text-primary)]">{node.label}</div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
