import { useEffect, useRef } from 'react';

// ============================================================================
// 3D PORTAL CANVAS CHO FINAL CTA (CHUYỂN ĐỘNG 3D ĐỒNG BỘ VỚI HERO)
// ============================================================================

export function Portal3DCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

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

    const resize = () => {
      const parent = wrapRef.current;
      if (!parent) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth || 360;
      height = parent.clientHeight || 340;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    let obs: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && wrapRef.current) {
      obs = new ResizeObserver(() => resize());
      obs.observe(wrapRef.current);
    }
    window.addEventListener('resize', resize);

    // Đỉnh của khối lập phương & bát diện lồng nhau
    const cubeVerts: [number, number, number][] = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]
    ];
    const cubeEdges: [number, number][] = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7]
    ];

    const octVerts: [number, number, number][] = [
      [0, -0.78, 0], [0.72, 0, 0], [0, 0, 0.72],
      [-0.72, 0, 0], [0, 0, -0.72], [0, 0.78, 0]
    ];
    const octEdges: [number, number][] = [
      [0, 1], [0, 2], [0, 3], [0, 4],
      [5, 1], [5, 2], [5, 3], [5, 4],
      [1, 2], [2, 3], [3, 4], [4, 1]
    ];

    let t = 0;

    const project = (
      vx: number,
      vy: number,
      vz: number,
      cx: number,
      cy: number,
      r: number,
      ry: number,
      rx: number,
    ) => {
      const cy1 = Math.cos(ry);
      const sy1 = Math.sin(ry);
      const x1 = vx * cy1 - vz * sy1;
      const z1 = vz * cy1 + vx * sy1;

      const cx1 = Math.cos(rx);
      const sx1 = Math.sin(rx);
      const y2 = vy * cx1 - z1 * sx1;
      const z2 = z1 * cx1 + vy * sx1;

      const fov = 4.0;
      const scale = fov / (fov + z2);
      return { x: cx + x1 * r * scale, y: cy + y2 * r * scale, z: z2, scale };
    };

    const draw = () => {
      if (!reducedMotion) t += 0.008;
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const R = Math.min(width, height) * 0.34;

      // Vầng sáng nền dịu
      const glow = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.45);
      glow.addColorStop(0, 'rgba(78, 136, 217, 0.18)');
      glow.addColorStop(0.6, 'rgba(169, 201, 245, 0.08)');
      glow.addColorStop(1, 'rgba(247, 249, 252, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // Quỹ đạo ngoài xoay chậm
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.3);
      ctx.strokeStyle = 'rgba(78, 136, 217, 0.35)';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, R * 1.18, 0, Math.PI * 2);
      ctx.stroke();

      // 4 điểm neo trên quỹ đạo
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2;
        ctx.fillStyle = i % 2 === 0 ? '#4e88d9' : '#172b4d';
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * R * 1.18, Math.sin(ang) * R * 1.18, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Vòng nghiêng 3D
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.4 + Math.sin(t * 0.5) * 0.1);
      ctx.strokeStyle = 'rgba(23, 43, 77, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, R * 1.28, R * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Khối lập phương ngoài xoay 3D
      const pCube = cubeVerts.map(([vx, vy, vz]) =>
        project(vx * 0.62, vy * 0.62, vz * 0.62, cx, cy, R, t * 0.65, 0.45 + Math.sin(t * 0.5) * 0.18)
      );
      ctx.strokeStyle = 'rgba(23, 43, 77, 0.28)';
      ctx.lineWidth = 1.2;
      cubeEdges.forEach(([a, b]) => {
        ctx.beginPath();
        ctx.moveTo(pCube[a].x, pCube[a].y);
        ctx.lineTo(pCube[b].x, pCube[b].y);
        ctx.stroke();
      });
      pCube.forEach((p) => {
        ctx.fillStyle = p.z < 0 ? '#4e88d9' : '#a9c9f5';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.2 * p.scale, 0, Math.PI * 2);
        ctx.fill();
      });

      // Lõi bát diện xanh bên trong xoay ngược chiều
      const pOct = octVerts.map(([vx, vy, vz]) =>
        project(vx * 0.58, vy * 0.58, vz * 0.58, cx, cy, R, -t * 1.05, 0.35)
      );
      ctx.strokeStyle = '#4e88d9';
      ctx.lineWidth = 1.6;
      octEdges.forEach(([a, b]) => {
        ctx.beginPath();
        ctx.moveTo(pOct[a].x, pOct[a].y);
        ctx.lineTo(pOct[b].x, pOct[b].y);
        ctx.stroke();
      });

      // Điểm sáng tâm
      ctx.fillStyle = '#172b4d';
      ctx.beginPath();
      ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animId);
      if (obs) obs.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div ref={wrapRef} className="relative h-[280px] w-full select-none sm:h-[320px] md:h-[340px]">
      <canvas ref={canvasRef} className="block h-full w-full" aria-label="Cổng tri thức 3D" />
    </div>
  );
}
