/* eslint-disable react/no-unknown-property */
import PropTypes from 'prop-types'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useCursor, useTexture } from '@react-three/drei'
import * as THREE from 'three'

import { getOrbitalTrajectory, orbitalPeriods, orbitalRadii, skillNodeSizes } from '../../utils/orbits'

// Size of the scene viewport in world units along the smaller canvas side.
const WORLD_SPAN = 46
const TWO_PI = Math.PI * 2
const STAR_RADIUS = 2.95
// Small tilt gives the rings depth while keeping the earlier near-circular look.
const ORBIT_TILT = 0.62
const ORBIT_COS = Math.cos(ORBIT_TILT)
const ORBIT_SIN = Math.sin(ORBIT_TILT)

const toOrbitPosition = (angle, radius) => {
  const zPlane = Math.sin(angle) * radius
  return [
    Math.cos(angle) * radius,
    -zPlane * ORBIT_SIN,
    zPlane * ORBIT_COS,
  ]
}

const CameraRig = () => {
  const { camera, size } = useThree()

  useLayoutEffect(() => {
    camera.zoom = Math.min(size.width, size.height) / WORLD_SPAN
    camera.position.set(0, 0, 24)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
  }, [camera, size.width, size.height])

  return null
}

const createGlowTexture = () => {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  gradient.addColorStop(0, 'rgba(255, 253, 237, 0.92)')
  gradient.addColorStop(0.22, 'rgba(255, 220, 127, 0.58)')
  gradient.addColorStop(0.52, 'rgba(238, 166, 53, 0.2)')
  gradient.addColorStop(1, 'rgba(238, 166, 53, 0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 256, 256)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

let softGlowTexture = null

const getSoftGlowTexture = () => {
  if (softGlowTexture) return softGlowTexture

  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  gradient.addColorStop(0, 'rgba(240, 246, 243, 0.95)')
  gradient.addColorStop(0.48, 'rgba(232, 240, 236, 0.55)')
  gradient.addColorStop(0.72, 'rgba(224, 233, 229, 0.2)')
  gradient.addColorStop(1, 'rgba(224, 233, 229, 0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 256, 256)

  softGlowTexture = new THREE.CanvasTexture(canvas)
  softGlowTexture.colorSpace = THREE.SRGBColorSpace
  return softGlowTexture
}

const StarCore = () => {
  const glow = useMemo(() => createGlowTexture(), [])

  return (
    <group>
      <sprite position={[0, 0, -0.5]} scale={[17, 17, 1]}>
        <spriteMaterial
          map={glow}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <mesh>
        <sphereGeometry args={[STAR_RADIUS, 48, 48]} />
        <meshStandardMaterial
          color='#ffdc7f'
          emissive='#d98b1f'
          emissiveIntensity={0.75}
          roughness={0.38}
          metalness={0.05}
        />
      </mesh>
      {/* Thin halo around the star edge */}
      <mesh scale={1.08}>
        <sphereGeometry args={[STAR_RADIUS, 40, 40]} />
        <meshBasicMaterial
          color='#ffdc7f'
          transparent
          opacity={0.28}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}

const OrbitRing = ({ radius }) => {
  const positions = useMemo(() => {
    const dashCount = 72
    const dashFill = 0.56
    const array = new Float32Array(dashCount * 2 * 3)

    for (let i = 0; i < dashCount; i += 1) {
      const start = (i / dashCount) * TWO_PI
      const end = start + (TWO_PI / dashCount) * dashFill
      const offset = i * 6

      const [x1, y1, z1] = toOrbitPosition(start, radius)
      const [x2, y2, z2] = toOrbitPosition(end, radius)

      array[offset] = x1
      array[offset + 1] = y1
      array[offset + 2] = z1
      array[offset + 3] = x2
      array[offset + 4] = y2
      array[offset + 5] = z2
    }

    return array
  }, [radius])

  return (
    <lineSegments>
      <bufferGeometry>
        <bufferAttribute
          attach='attributes-position'
          array={positions}
          count={positions.length / 3}
          itemSize={3}
        />
      </bufferGeometry>
      <lineBasicMaterial color='#6ff7d4' transparent opacity={0.58} depthWrite={false} />
    </lineSegments>
  )
}

OrbitRing.propTypes = {
  radius: PropTypes.number.isRequired,
}

const OrbitNode = ({ skill, trajectory, isActive, isPaused, onActivate, onDeactivate, onToggle }) => {
  const groupRef = useRef(null)
  const radius = orbitalRadii[trajectory.track]
  const period = orbitalPeriods[trajectory.track]
  const initialAngle = (trajectory.phase / 100) * TWO_PI
  const angleRef = useRef(initialAngle)
  const scaleRef = useRef(isActive ? 1.12 : 1)
  const size = skillNodeSizes[skill.evidence] ?? skillNodeSizes.working
  const orbRadius = size / 2

  const texture = useTexture(skill.icon, (loadedTexture) => {
    loadedTexture.colorSpace = THREE.SRGBColorSpace
    loadedTexture.anisotropy = 4
  })

  useFrame((_, delta) => {
    if (!isPaused) angleRef.current += (delta * TWO_PI) / period
    const node = groupRef.current
    if (!node) return

    const [x, y, z] = toOrbitPosition(angleRef.current, radius)
    node.position.set(x, y, z)

    const targetScale = isActive ? 1.12 : 1
    scaleRef.current += (targetScale - scaleRef.current) * Math.min(1, delta * 10)
    node.scale.setScalar(scaleRef.current)
  })

  return (
    <group
      ref={groupRef}
      position={toOrbitPosition(initialAngle, radius)}
      scale={isActive ? 1.12 : 1}
      onPointerOver={(event) => {
        event.stopPropagation()
        onActivate()
      }}
      onPointerOut={onDeactivate}
      onClick={(event) => {
        event.stopPropagation()
        onToggle()
      }}
    >
      {/* Invisible hit sphere so small icons are easy to hover and click */}
      <mesh>
        <sphereGeometry args={[orbRadius + 1, 20, 20]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Blurred white glow behind the planet edge */}
      <sprite position={[0, 0, -0.2]} scale={[size * 1.6, size * 1.6, 1]}>
        <spriteMaterial
          map={getSoftGlowTexture()}
          transparent
          opacity={isActive ? 0.28 : 0.14}
          depthWrite={false}
        />
      </sprite>

      {/* 3D planet sphere */}
      <mesh>
        <sphereGeometry args={[orbRadius, 40, 40]} />
        <meshStandardMaterial
          color={isActive ? '#edf2ef' : '#d5ddd9'}
          roughness={0.7}
          metalness={0.05}
          emissive='#9aa6a0'
          emissiveIntensity={0.3}
          transparent
          opacity={isActive ? 0.55 : 0.38}
        />
      </mesh>

      {/* Soft halo around the planet edge */}
      <mesh scale={1.045}>
        <sphereGeometry args={[orbRadius, 32, 32]} />
        <meshBasicMaterial
          color={isActive ? '#ffdc7f' : '#f2f7f4'}
          transparent
          opacity={isActive ? 0.26 : 0.11}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Technology icon facing the camera on the front of the sphere */}
      <mesh position={[0, 0, orbRadius + 0.08]}>
        <planeGeometry args={[size * 0.52, size * 0.52]} />
        <meshBasicMaterial
          map={texture}
          transparent
          alphaTest={0.01}
          toneMapped={false}
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}

OrbitNode.propTypes = {
  skill: PropTypes.shape({
    name: PropTypes.string.isRequired,
    icon: PropTypes.string.isRequired,
    evidence: PropTypes.string.isRequired,
  }).isRequired,
  trajectory: PropTypes.shape({
    track: PropTypes.string.isRequired,
    phase: PropTypes.number.isRequired,
  }).isRequired,
  isActive: PropTypes.bool.isRequired,
  isPaused: PropTypes.bool.isRequired,
  onActivate: PropTypes.func.isRequired,
  onDeactivate: PropTypes.func.isRequired,
  onToggle: PropTypes.func.isRequired,
}

const OrbitScene = ({
  groupTitle,
  skills,
  activeSkill,
  onActivateSkill,
  onDeactivateSkill,
  onToggleSkill,
}) => {
  const [hovered, setHovered] = useState(false)
  useCursor(hovered)

  const trajectories = useMemo(
    () => skills.map((skill, index) => getOrbitalTrajectory(skills.length, skill.orbit ?? index)),
    [skills]
  )
  const tracks = useMemo(
    () => [...new Set(trajectories.map((trajectory) => trajectory.track))],
    [trajectories]
  )

  const activeIndex = skills.findIndex((skill) => `${groupTitle}::${skill.name}` === activeSkill)
  const pausedTrack = activeIndex >= 0 ? trajectories[activeIndex]?.track : null

  return (
    <>
      <ambientLight intensity={0.9} />
      <directionalLight position={[6, 8, 12]} intensity={2.1} color='#fff8e8' />
      <directionalLight position={[-7, -5, 7]} intensity={0.7} color='#9ee8d6' />
      <pointLight position={[0, 0, 0]} intensity={40} distance={42} decay={2} color='#ffdc7f' />

      <StarCore />
      {tracks.map((track) => (
        <OrbitRing key={track} radius={orbitalRadii[track]} />
      ))}
      {skills.map((skill, index) => {
        const id = `${groupTitle}::${skill.name}`
        const trajectory = trajectories[index]

        return (
          <OrbitNode
            key={skill.name}
            skill={skill}
            trajectory={trajectory}
            isActive={activeSkill === id}
            isPaused={trajectory.track === pausedTrack}
            onActivate={() => {
              setHovered(true)
              onActivateSkill(id)
            }}
            onDeactivate={() => {
              setHovered(false)
              onDeactivateSkill(id)
            }}
            onToggle={() => onToggleSkill(id)}
          />
        )
      })}
    </>
  )
}

OrbitScene.propTypes = {
  groupTitle: PropTypes.string.isRequired,
  skills: PropTypes.arrayOf(
    PropTypes.shape({
      name: PropTypes.string.isRequired,
      icon: PropTypes.string.isRequired,
      evidence: PropTypes.string.isRequired,
      orbit: PropTypes.number,
    })
  ).isRequired,
  activeSkill: PropTypes.string,
  onActivateSkill: PropTypes.func.isRequired,
  onDeactivateSkill: PropTypes.func.isRequired,
  onToggleSkill: PropTypes.func.isRequired,
}

const TechOrbit = ({
  groupTitle,
  skills,
  activeSkill,
  isRunning,
  onActivateSkill,
  onDeactivateSkill,
  onToggleSkill,
}) => (
  <Canvas
    orthographic
    frameloop={isRunning ? 'always' : 'never'}
    dpr={[1, 1.75]}
    gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
    camera={{ position: [0, 0, 24], zoom: 8, near: 0.1, far: 100 }}
    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
  >
    <CameraRig />
    <OrbitScene
      groupTitle={groupTitle}
      skills={skills}
      activeSkill={activeSkill}
      onActivateSkill={onActivateSkill}
      onDeactivateSkill={onDeactivateSkill}
      onToggleSkill={onToggleSkill}
    />
  </Canvas>
)

TechOrbit.propTypes = {
  groupTitle: PropTypes.string.isRequired,
  skills: PropTypes.arrayOf(
    PropTypes.shape({
      name: PropTypes.string.isRequired,
      icon: PropTypes.string.isRequired,
      evidence: PropTypes.string.isRequired,
      orbit: PropTypes.number,
    })
  ).isRequired,
  activeSkill: PropTypes.string,
  isRunning: PropTypes.bool.isRequired,
  onActivateSkill: PropTypes.func.isRequired,
  onDeactivateSkill: PropTypes.func.isRequired,
  onToggleSkill: PropTypes.func.isRequired,
}

export default TechOrbit
