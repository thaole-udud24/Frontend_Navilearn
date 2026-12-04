import { useEffect, useRef } from 'react';
import { HERO_NODES } from '../landingData';

interface GeometricCanvas3DProps {
  activeNodeId: string;
  onSelectNode: (id: string) => void;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface ProjectedNode {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  radius: number;
}

function rotatePoint(p: Vec3, rx: number, ry: number): Vec3 {
  // Rotate around Y then X
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x1 = p.x * cosY + p.z * sinY;
  const z1 = -p.x * sinY + p.z * cosY;

  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y2 = p.y * cosX - z1 * sinX;
  const z2 = p.y * sinX + z1 * cosX;

  return { x: x1, y: y2, z: z2 };
}

function project(p: Vec3, cx: number, cy: number, fov: number) {
  const scale = fov / (fov + p.z);
  return {
    x: cx + p.x * scale,
    y: cy + p.y * scale,
    scale,
    z: p.z,
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * Soft Geometric 3D Knowledge Universe rendered on HTML5 Canvas.
 * Combines 3D sphere, dual tilted torus orbits, floating rounded cube, cylinder,
 * curved bezier connectors and interactive clickable knowledge nodes.
 */
export function GeometricCanvas3D({ activeNodeId, onSelectNode }: GeometricCanvas3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ tx: 0, ty: 0, cx: 0, cy: 0 });
  const projectedRef = useRef<ProjectedNode[]>([]);
  const activeIdRef = useRef(activeNodeId);
  activeIdRef.current = activeNodeId;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let rafId = 0;
    let width = 0;
    let height = 0;
    const startTime = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // 5 orbital nodes arranged in 3D space around the central core
    const baseNodeOffsets = HERO_NODES.map((n, i) => {
      const angle = (i / HERO_NODES.length) * Math.PI * 2 - Math.PI / 2;
      const tilt = i % 2 === 0 ? 0.34 : -0.32;
      return {
        id: n.id,
        label: n.label,
        baseAngle: angle,
        radius: 158,
        tilt,
      };
    });

    const render = (now: number) => {
      const elapsed = reducedMotion ? 0 : (now - startTime) * 0.001;
      const p = pointerRef.current;
      p.cx += (p.tx - p.cx) * 0.06;
      p.cy += (p.ty - p.cy) * 0.06;

      ctx.clearRect(0, 0, width, height);
      if (width < 20 || height < 20) {
        if (!reducedMotion) rafId = requestAnimationFrame(render);
        return;
      }

      const cx = width * 0.5;
      const cy = height * 0.5;
      const scaleUnit = Math.min(width, height) / 440;
      const fov = 560 * scaleUnit;

      // Soft ambient halo behind geometry
      const halo = ctx.createRadialGradient(cx, cy, 12 * scaleUnit, cx, cy, 210 * scaleUnit);
      halo.addColorStop(0, 'rgba(78, 136, 217, 0.22)');
      halo.addColorStop(0.55, 'rgba(234, 242, 255, 0.72)');
      halo.addColorStop(1, 'rgba(244, 248, 255, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, 210 * scaleUnit, 0, Math.PI * 2);
      ctx.fill();

      // Subtle architectural arch frame behind the core
      ctx.save();
      ctx.strokeStyle = 'rgba(78, 136, 217, 0.16)';
      ctx.lineWidth = 1.25;
      const archW = 284 * scaleUnit;
      const archH = 330 * scaleUnit;
      ctx.beginPath();
      ctx.arc(cx, cy - 28 * scaleUnit, archW * 0.5, Math.PI, 0);
      ctx.lineTo(cx + archW * 0.5, cy + archH * 0.36);
      ctx.lineTo(cx - archW * 0.5, cy + archH * 0.36);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      const rotX = 0.44 + p.cy * 0.24;
      const rotY = elapsed * 0.22 + p.cx * 0.32;

      // Helper to draw a 3D torus / orbital ring
      const drawOrbitRing = (
        rx: number,
        ry: number,
        ringRadius: number,
        color: string,
        lineWidth: number,
        dashed = false,
      ) => {
        const steps = 72;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        if (dashed) ctx.setLineDash([5, 6]);
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const theta = (i / steps) * Math.PI * 2;
          const pt = rotatePoint(
            {
              x: Math.cos(theta) * ringRadius * scaleUnit,
              y: 0,
              z: Math.sin(theta) * ringRadius * scaleUnit,
            },
            rx,
            ry,
          );
          const pr = project(pt, cx, cy, fov);
          if (i === 0) ctx.moveTo(pr.x, pr.y);
          else ctx.lineTo(pr.x, pr.y);
        }
        ctx.stroke();
        ctx.restore();
      };

      // Dual intersecting torus rings
      drawOrbitRing(rotX + 0.48, rotY * 0.85, 168, 'rgba(78, 136, 217, 0.30)', 1.8, false);
      drawOrbitRing(rotX - 0.62, -rotY * 0.72 + 1.1, 138, 'rgba(23, 43, 77, 0.16)', 1.3, true);

      // Compute 3D positions of the 5 knowledge nodes
      const computedNodes: ProjectedNode[] = baseNodeOffsets.map((n, idx) => {
        const angle = n.baseAngle + elapsed * 0.24 + p.cx * 0.22;
        const floatY = Math.sin(elapsed * 1.3 + idx * 1.4) * 10;
        const raw: Vec3 = {
          x: Math.cos(angle) * n.radius * scaleUnit,
          y: (Math.sin(angle) * 84 * n.tilt + floatY) * scaleUnit,
          z: Math.sin(angle) * n.radius * scaleUnit,
        };
        const rotated = rotatePoint(raw, rotX * 0.55, p.cx * 0.18);
        const pr = project(rotated, cx, cy, fov);
        return {
          id: n.id,
          label: n.label,
          x: pr.x,
          y: pr.y,
          z: pr.z,
          radius: 21 * pr.scale * scaleUnit,
        };
      });

      // Floating Rounded Cube (top-left) & Cylinder (bottom-right) in soft geometric style
      const cubeFloat = Math.sin(elapsed * 1.1) * 8 * scaleUnit;
      const cubeX = cx - 148 * scaleUnit + p.cx * 18;
      const cubeY = cy - 118 * scaleUnit + cubeFloat + p.cy * 14;
      const cubeSize = 36 * scaleUnit;
      ctx.save();
      ctx.translate(cubeX, cubeY);
      ctx.rotate(Math.sin(elapsed * 0.5) * 0.14 - 0.18);
      const cubeGrad = ctx.createLinearGradient(-cubeSize / 2, -cubeSize / 2, cubeSize / 2, cubeSize / 2);
      cubeGrad.addColorStop(0, '#ffffff');
      cubeGrad.addColorStop(1, '#dcebff');
      ctx.fillStyle = cubeGrad;
      ctx.strokeStyle = 'rgba(78, 136, 217, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.shadowColor = 'rgba(23, 43, 77, 0.12)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 6;
      drawRoundedRect(ctx, -cubeSize / 2, -cubeSize / 2, cubeSize, cubeSize, 10 * scaleUnit);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Floating Soft Cylinder (bottom-right)
      const cylFloat = Math.cos(elapsed * 1.05) * 9 * scaleUnit;
      const cylX = cx + 152 * scaleUnit - p.cx * 16;
      const cylY = cy + 106 * scaleUnit + cylFloat - p.cy * 12;
      const cylW = 40 * scaleUnit;
      const cylH = 44 * scaleUnit;
      ctx.save();
      ctx.translate(cylX, cylY);
      ctx.rotate(0.18 + Math.cos(elapsed * 0.6) * 0.08);
      const cylGrad = ctx.createLinearGradient(-cylW / 2, 0, cylW / 2, 0);
      cylGrad.addColorStop(0, '#eaf2ff');
      cylGrad.addColorStop(0.5, '#ffffff');
      cylGrad.addColorStop(1, '#c9defb');
      ctx.fillStyle = cylGrad;
      ctx.strokeStyle = 'rgba(78, 136, 217, 0.35)';
      ctx.lineWidth = 1.3;
      drawRoundedRect(ctx, -cylW / 2, -cylH / 2, cylW, cylH, 12 * scaleUnit);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -cylH / 2 + 7 * scaleUnit, cylW / 2, 6 * scaleUnit, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Sort back-to-front by Z so nodes behind the central sphere render behind it
      const sortedNodes = [...computedNodes].sort((a, b) => b.z - a.z);
      const backNodes = sortedNodes.filter((n) => n.z >= 0);
      const frontNodes = sortedNodes.filter((n) => n.z < 0);

      const drawConnectorAndNode = (node: ProjectedNode) => {
        const isActive = node.id === activeIdRef.current;

        // Curved connector from center to node
        ctx.save();
        ctx.beginPath();
        const midX = (cx + node.x) * 0.5 + (node.y - cy) * 0.14;
        const midY = (cy + node.y) * 0.5 - (node.x - cx) * 0.14;
        ctx.moveTo(cx, cy);
        ctx.quadraticCurveTo(midX, midY, node.x, node.y);
        ctx.strokeStyle = isActive ? 'rgba(78, 136, 217, 0.72)' : 'rgba(78, 136, 217, 0.24)';
        ctx.lineWidth = isActive ? 2 : 1.1;
        ctx.stroke();
        ctx.restore();

        // Node pill / sphere
        ctx.save();
        ctx.shadowColor = isActive ? 'rgba(78, 136, 217, 0.38)' : 'rgba(23, 43, 77, 0.14)';
        ctx.shadowBlur = isActive ? 20 : 12;
        ctx.shadowOffsetY = 4;

        const r = isActive ? node.radius * 1.14 : node.radius;
        const grad = ctx.createRadialGradient(node.x - r * 0.3, node.y - r * 0.3, r * 0.1, node.x, node.y, r);
        if (isActive) {
          grad.addColorStop(0, '#7ab0f4');
          grad.addColorStop(1, '#4e88d9');
        } else {
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(1, '#eaf2ff');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.lineWidth = isActive ? 2 : 1.25;
        ctx.strokeStyle = isActive ? '#172b4d' : 'rgba(78, 136, 217, 0.45)';
        ctx.stroke();
        ctx.restore();

        // Node label pill below sphere
        ctx.save();
        ctx.font = `${isActive ? '600' : '500'} ${Math.max(11, Math.round(12 * scaleUnit))}px Inter, sans-serif`;
        const textWidth = ctx.measureText(node.label).width;
        const padX = 10 * scaleUnit;
        const boxW = textWidth + padX * 2;
        const boxH = 24 * scaleUnit;
        const boxX = node.x - boxW / 2;
        const boxY = node.y + r + 8 * scaleUnit;

        ctx.fillStyle = isActive ? '#172b4d' : 'rgba(255, 255, 255, 0.94)';
        ctx.strokeStyle = isActive ? '#172b4d' : 'rgba(78, 136, 217, 0.28)';
        ctx.lineWidth = 1;
        drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 999);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isActive ? '#ffffff' : '#172b4d';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(node.label, node.x, boxY + boxH / 2 + 0.5);
        ctx.restore();
      };

      backNodes.forEach(drawConnectorAndNode);

      // Central 3D Knowledge Core Sphere
      const coreR = 54 * scaleUnit;
      ctx.save();
      ctx.shadowColor = 'rgba(78, 136, 217, 0.35)';
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 10;
      const coreGrad = ctx.createRadialGradient(
        cx - coreR * 0.35,
        cy - coreR * 0.35,
        coreR * 0.12,
        cx,
        cy,
        coreR,
      );
      coreGrad.addColorStop(0, '#ffffff');
      coreGrad.addColorStop(0.38, '#8fb8f5');
      coreGrad.addColorStop(0.82, '#4e88d9');
      coreGrad.addColorStop(1, '#172b4d');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Equatorial latitude ring on central sphere
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, coreR * 0.98, coreR * 0.32, -0.25 + p.cx * 0.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${Math.round(13 * scaleUnit)}px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('NaviLearn', cx, cy);
      ctx.restore();

      frontNodes.forEach(drawConnectorAndNode);
      projectedRef.current = computedNodes;

      if (!reducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    pointerRef.current.tx = nx;
    pointerRef.current.ty = ny;
  };

  const handlePointerLeave = () => {
    pointerRef.current.tx = 0;
    pointerRef.current.ty = 0;
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const hit = projectedRef.current.find((n) => Math.hypot(n.x - x, n.y - y) <= n.radius + 18);
    if (hit) {
      onSelectNode(hit.id);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleClick}
      aria-label="Mô hình không gian tri thức 3D tương tác của NaviLearn"
      className="h-[340px] w-full cursor-pointer touch-pan-y sm:h-[420px] lg:h-[470px]"
    />
  );
}
