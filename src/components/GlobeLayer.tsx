import React, { useEffect, useRef, useState, useMemo } from 'react';
import Globe, { GlobeMethods } from 'react-globe.gl';
import * as THREE from 'three';
import { Moment, MapGift, CollectedGift, ViewMode } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface GlobeLayerProps {
  moments: Moment[];
  gifts: MapGift[];
  collectedGifts: string[];
  onMomentClick: (moment: Moment) => void;
  onGiftClick: (gift: MapGift) => void;
  centerPos?: { lat: number, lng: number };
  isRotating: boolean;
  viewMode: ViewMode;
  selectedMoment: Moment | null;
  onZoomToCity?: (pos: { lat: number, lng: number }) => void;
}

export const GlobeLayer: React.FC<GlobeLayerProps> = React.memo(({ 
  moments, 
  gifts, 
  collectedGifts, 
  onMomentClick, 
  onGiftClick,
  centerPos, 
  isRotating,
  viewMode = 'standard',
  selectedMoment,
  onZoomToCity
}) => {
  const globeEl = useRef<GlobeMethods | undefined>(undefined);
  const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });
  const [clickArcs, setClickArcs] = useState<any[]>([]);

  // Constellation Logic: Arcs between points sharing tags
  const constellationArcs = useMemo(() => {
    if (!selectedMoment || !selectedMoment.tags || selectedMoment.tags.length === 0) return [];
    
    return moments
      .filter(m => 
        m.id !== selectedMoment.id && 
        m.tags && 
        m.tags.some(tag => selectedMoment.tags?.includes(tag))
      )
      .map(m => ({
        startLat: selectedMoment.lat,
        startLng: selectedMoment.lng,
        endLat: m.lat,
        endLng: m.lng,
        color: viewMode === 'ethereal' ? ['#d946ef', '#f472b6', 'transparent'] : ['#22d3ee', '#818cf8', 'transparent'],
        dashLength: 0.4,
        dashGap: 0.2,
        dashAnimateTime: 3000,
        isConstellation: true
      }));
  }, [selectedMoment, moments, viewMode]);

  const allArcs = useMemo(() => [...clickArcs, ...constellationArcs], [clickArcs, constellationArcs]);

  // Dimension Assets
  const GLOBE_TEXTURES = {
    standard: 'https://unpkg.com/three-globe/example/img/earth-night.jpg',
    ethereal: 'https://img.freepik.com/free-vector/watercolor-galaxy-background_23-2148897334.jpg' 
  };

  const BG_TEXTURES = {
    standard: 'https://unpkg.com/three-globe/example/img/night-sky.png',
    ethereal: 'https://img.freepik.com/premium-photo/abstract-nebula-outer-space-background_372999-5282.jpg'
  };

  // Textures cache
  const textureLoader = useMemo(() => new THREE.TextureLoader(), []);
  const textures = useMemo(() => {
    const map = new Map<string, THREE.Texture>();
    gifts.forEach(g => {
      if (!map.has(g.textureUrl)) {
        map.set(g.textureUrl, textureLoader.load(g.textureUrl));
      }
    });
    return map;
  }, [gifts, textureLoader]);

  const handleMomentClick = (moment: Moment) => {
    onMomentClick(moment);
    // ... animation logic ...
    const isPolar = Math.abs(moment.lat) > 65;
    const startLat = (Math.random() - 0.5) * 180;
    const startLng = (Math.random() - 0.5) * 360;
    const id = Math.random().toString(36).substr(2, 9);
    
    const newArc = {
      id,
      startLat,
      startLng,
      endLat: moment.lat,
      endLng: moment.lng,
      color: isPolar ? ['#fff', '#4ade80', '#22d3ee', 'transparent'] : ['#fff', '#22d3ee', '#818cf8', 'transparent'],
      dashGap: 0.5,
      dashLength: 0.2,
      dashAnimateTime: 1200
    };
    
    setClickArcs(prev => [...prev, newArc]);
    setTimeout(() => {
      setClickArcs(prev => prev.filter(arc => arc.id !== id));
    }, 1500);
  };

  useEffect(() => {
    const handleResize = () => setDimensions({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (globeEl.current) {
      const globe = globeEl.current;
      const scene = globe.scene();
      
      scene.children.forEach(child => {
        if (child instanceof THREE.AmbientLight) {
          child.intensity = 0.3;
        }
      });

      const sunLight = new THREE.DirectionalLight(0xffffff, 3);
      sunLight.position.set(2, 1, 2);
      sunLight.name = 'sunlight';
      
      const oldSun = scene.getObjectByName('sunlight');
      if (oldSun) scene.remove(oldSun);
      scene.add(sunLight);

      globe.controls().autoRotate = isRotating;
      globe.controls().autoRotateSpeed = 0.0007; 
      globe.controls().enableDamping = true;
      globe.controls().dampingFactor = 0.01;
      globe.pointOfView({ altitude: 2 });
    }
  }, [isRotating]);

  useEffect(() => {
    if (globeEl.current && centerPos) {
      globeEl.current.pointOfView({ ...centerPos, altitude: 1.8 }, 2000);
    }
  }, [centerPos]);

  // Animation for gifts
  useEffect(() => {
    let frameId: number;
    const animate = (time: number) => {
      if (globeEl.current) {
        const scene = globeEl.current.scene();
        
        // Find ALL meshes that belong to our gifts
        scene.traverse((obj: any) => {
          if (obj.userData?.gift) {
            const gift = obj.userData.gift;
            const i = gifts.findIndex(g => g.id === gift.id);
            
            // Subtle floating/bouncing
            const bounce = Math.sin(time / 500 + i) * 0.05;
            const altitude = 0.15 + bounce;
            
            // Update position manually in loop for smoothness
            const coords = globeEl.current?.getCoords(gift.lat, gift.lng, altitude);
            if (coords) {
              obj.position.set(coords.x, coords.y, coords.z);
            }
            
            // Rotation
            obj.rotation.y += 0.02;
            
            // Pulsing for special Shanghai gift
            if (gift.id === 'gift-shanghai' || viewMode === 'ethereal') {
              const baseScale = gift.id === 'gift-shanghai' ? 1.2 : 1.0;
              const s = baseScale + Math.sin(time / 200 + i) * 0.2;
              obj.scale.set(s, s, s);
            }
          }
        });
      }
      frameId = requestAnimationFrame(animate);
    };
    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [gifts, viewMode]);

  // Zoom tracking for Dimension Shift
  const checkZoom = () => {
    if (!globeEl.current) return;
    const { altitude } = globeEl.current.pointOfView();
    if (altitude < 0.25 && onZoomToCity && centerPos) {
      onZoomToCity(centerPos);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#05070A]">
      <Globe
        ref={globeEl}
        onZoom={checkZoom}
        width={dimensions.width}
        height={dimensions.height}
        globeImageUrl={GLOBE_TEXTURES[viewMode]}
        bumpImageUrl="https://unpkg.com/three-globe/example/img/earth-topology.png"
        backgroundImageUrl={BG_TEXTURES[viewMode]}
        
        atmosphereColor={viewMode === 'ethereal' ? '#d946ef' : viewMode === 'cyber' ? '#22d3ee' : '#fff8e1'}
        atmosphereAltitude={viewMode === 'cyber' ? 0.3 : 0.2}

        arcsData={allArcs}
        arcColor="color"
        arcDashLength="dashLength"
        arcDashGap="dashGap"
        arcDashAnimateTime="dashAnimateTime"
        arcStroke={0.5}

        customLayerData={gifts}
        customLat={(d: any) => d.lat}
        customLng={(d: any) => d.lng}
        customAltitude={0.15}
        customThreeObject={(d: any) => {
          const texture = textures.get(d.textureUrl);
          const isCollected = collectedGifts.includes(d.id);
          
          // Create material
          const material = new THREE.MeshBasicMaterial({ 
            map: texture || null, 
            transparent: true,
            opacity: isCollected ? 0.3 : 1,
            color: isCollected ? 0x666666 : 0xffffff,
            side: THREE.DoubleSide
          });
          
          const geometry = new THREE.PlaneGeometry(5, 5);
          const mesh = new THREE.Mesh(geometry, material);
          // Store a clean clone of the data to avoid circular references added by react-globe.gl
          const { __threeObjCustom, ...cleanData } = d;
          mesh.userData = { gift: cleanData };
          return mesh;
        }}
        customThreeObjectUpdate={(obj, d: any) => {
          const isCollected = collectedGifts.includes(d.id);
          const material = (obj as THREE.Mesh).material as THREE.MeshBasicMaterial;
          material.opacity = isCollected ? 0.3 : 1;
          material.color.set(isCollected ? 0x666666 : 0xffffff);
        }}
        onCustomLayerClick={(d: any) => {
          // Pass a clean copy of the data
          const { __threeObjCustom, ...cleanData } = d;
          onGiftClick(cleanData as MapGift);
        }}

        htmlElementsData={moments}
        htmlLat={(d: any) => d.lat}
        htmlLng={(d: any) => d.lng}
        htmlElement={(d: any) => {
          const el = document.createElement('div');
          el.style.pointerEvents = 'auto';
          const isHighlyGifted = d.giftCount > 5;
          const rotation = (Math.random() * 20 - 10).toFixed(0);
          
          el.innerHTML = `
            <div class="group cursor-pointer transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center" style="z-index: 10;">
              ${viewMode === 'ethereal' ? `
                <div class="absolute inset-0 bg-purple-500/20 blur-2xl rounded-full scale-150 animate-pulse"></div>
                <div class="absolute -inset-2 border border-purple-400/30 rounded-lg animate-spin-slow opacity-0 group-hover:opacity-100 transition-opacity"></div>
              ` : ''}
              <div class="relative w-14 h-14 rounded-lg border-2 ${viewMode === 'ethereal' ? 'border-pink-400 shadow-[0_0_20px_rgba(244,114,182,0.8)]' : isHighlyGifted ? 'border-purple-400 shadow-[0_0_20px_rgba(192,132,252,0.8)]' : 'border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.8)]'} overflow-hidden transition-all duration-500 group-hover:scale-150 group-hover:-translate-y-6 group-hover:z-50 bg-black" style="transform: rotate(${rotation}deg)">
                ${d.mediaType === 'video' ? 
                  `<video src="${d.mediaUrl}" class="w-full h-full object-cover" muted autoplay loop playsinline></video>` : 
                  `<img src="${d.mediaUrl}" class="w-full h-full object-cover" onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=200&q=80'" />`
                }
              </div>
              <div class="mt-4 px-3 py-1 bg-black/90 backdrop-blur-md rounded-lg border border-white/10 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0 shadow-2xl">
                <div class="flex flex-col items-center">
                  <span class="text-white text-[10px] font-bold tracking-tight">${d.userName}</span>
                  <div class="flex items-center gap-1.5 mt-0.5 opacity-60">
                    <div class="w-1 h-1 bg-cyan-400 rounded-full"></div>
                    <span class="text-cyan-400 text-[8px] font-mono whitespace-nowrap lowercase tracking-widest">${d.city || 'earth_coords'}</span>
                  </div>
                </div>
              </div>
            </div>
          `;
          el.onclick = (e) => {
            e.stopPropagation();
            handleMomentClick(d as Moment);
          };
          return el;
        }}
      />
    </div>
  );
});
