import { motion } from 'framer-motion'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { BrainCircuit, Code2, Gamepad2, Terminal } from 'lucide-react'
import PropTypes from 'prop-types'

import { motion as motionTokens, styles } from '../styles'
import { SectionWrapper } from '../hoc'
import { technologies, technologyGroups } from '../constants'
import { fadeIn, staggerContainer, textVariant } from '../utils/motion'
import { getOrbitalTrajectory, orbitalPeriods } from '../utils/orbits'
import { supportsThreeOrbit } from '../utils/deviceCapability'

const TechOrbit = lazy(() => import('./canvas/TechOrbit'))

const technologyByName = new Map(technologies.map((technology) => [technology.name, technology]))
const skillId = (groupTitle, skillName) => `${groupTitle}::${skillName}`
const groupIcons = {
  'Machine Learning & Data': BrainCircuit,
  'Web Applications': Code2,
  'Programming & Tooling': Terminal,
  'Interactive Systems': Gamepad2,
}

const groupId = (title) => `skill-group-${title.replace(/\s|&/g, '-').toLowerCase()}`

const OrbitHeading = ({ title }) => (
  <h4 id={groupId(title)} className='skill-map__group-title'>
    {title}
  </h4>
)

OrbitHeading.propTypes = {
  title: PropTypes.string.isRequired,
}

const CssStarCore = ({ title }) => {
  const GroupIcon = groupIcons[title] ?? BrainCircuit

  return (
    <div className='skill-map__core'>
      <div className='skill-map__star' aria-hidden='true'>
        <GroupIcon className='skill-map__star-icon' strokeWidth={1.6} />
      </div>
    </div>
  )
}

CssStarCore.propTypes = {
  title: PropTypes.string.isRequired,
}

const TechnologyNode = ({ skill, orbit, isActive, onActivate, onFocus, onDeactivate, onToggle }) => {
  const technology = technologyByName.get(skill.name)
  const pointerInteractionRef = useRef(false)

  if (!technology) return null

  const orbitStyle = {
    '--orbit-duration': `${orbitalPeriods[orbit.track]}s`,
    '--orbit-delay': `-${(orbitalPeriods[orbit.track] * orbit.phase / 100).toFixed(2)}s`,
    '--orbit-angle': `${(orbit.phase * 3.6).toFixed(3)}deg`,
    '--orbit-counter-angle': `-${(orbit.phase * 3.6).toFixed(3)}deg`,
  }

  return (
    <div className={`skill-orbit skill-orbit--${orbit.track} ${isActive ? 'is-paused' : ''}`} style={orbitStyle}>
      <span className='skill-orbit__trajectory' aria-hidden='true' />
      <div className='skill-orbit__carrier'>
        <button
          type='button'
          className={`skill-node skill-node--${skill.evidence} ${isActive ? 'is-active' : ''}`}
          aria-label={`${skill.name}, ${skill.evidence} project-backed focus`}
          aria-pressed={isActive}
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse') onActivate()
          }}
          onPointerLeave={(event) => {
            if (event.pointerType === 'mouse') onDeactivate()
          }}
          onPointerDown={() => { pointerInteractionRef.current = true }}
          onFocus={() => {
            if (!pointerInteractionRef.current) onFocus()
          }}
          onBlur={onDeactivate}
          onClick={() => {
            onToggle()
            pointerInteractionRef.current = false
          }}
        >
          <div className='skill-node__body'>
            <div className='skill-node__orb' title={`${skill.name}: ${skill.evidence} project-backed focus`}>
              <img src={technology.icon} alt='' aria-hidden='true' className='skill-node__icon' />
            </div>
            <span className='skill-node__label'>{skill.name}</span>
          </div>
        </button>
      </div>
    </div>
  )
}

TechnologyNode.propTypes = {
  skill: PropTypes.shape({
    name: PropTypes.string.isRequired,
    evidence: PropTypes.string.isRequired,
  }).isRequired,
  orbit: PropTypes.shape({
    track: PropTypes.string.isRequired,
    phase: PropTypes.number.isRequired,
  }).isRequired,
  isActive: PropTypes.bool.isRequired,
  onActivate: PropTypes.func.isRequired,
  onFocus: PropTypes.func.isRequired,
  onDeactivate: PropTypes.func.isRequired,
  onToggle: PropTypes.func.isRequired,
}

const PlanetControl = ({ skillName, isActive, onActivate, onDeactivate, onToggle }) => {
  const pointerInteractionRef = useRef(false)

  return (
    <button
      type='button'
      className={`skill-map__planet-button ${isActive ? 'is-active' : ''}`}
      aria-pressed={isActive}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') onActivate()
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') onDeactivate()
      }}
      onPointerDown={() => { pointerInteractionRef.current = true }}
      onFocus={() => {
        if (!pointerInteractionRef.current) onActivate()
      }}
      onBlur={onDeactivate}
      onClick={() => {
        onToggle()
        pointerInteractionRef.current = false
      }}
    >
      {skillName}
    </button>
  )
}

PlanetControl.propTypes = {
  skillName: PropTypes.string.isRequired,
  isActive: PropTypes.bool.isRequired,
  onActivate: PropTypes.func.isRequired,
  onDeactivate: PropTypes.func.isRequired,
  onToggle: PropTypes.func.isRequired,
}

// CSS orbit: used on weak devices and as the fallback while the 3D scene loads.
const CssOrbitContent = ({ group, activeSkill, activateSkill, toggleSkill, clearSkill }) => (
  <>
    <CssStarCore title={group.title} />
    {group.skills.map((skill, index) => (
      <TechnologyNode
        key={skill.name}
        skill={skill}
        orbit={getOrbitalTrajectory(group.skills.length, skill.orbit ?? index)}
        isActive={activeSkill === skillId(group.title, skill.name)}
        onActivate={() => activateSkill(skillId(group.title, skill.name))}
        onFocus={() => activateSkill(skillId(group.title, skill.name))}
        onDeactivate={() => clearSkill(skillId(group.title, skill.name))}
        onToggle={() => toggleSkill(skillId(group.title, skill.name))}
      />
    ))}
  </>
)

CssOrbitContent.propTypes = {
  group: PropTypes.shape({
    title: PropTypes.string.isRequired,
    skills: PropTypes.arrayOf(PropTypes.object).isRequired,
  }).isRequired,
  activeSkill: PropTypes.string,
  activateSkill: PropTypes.func.isRequired,
  toggleSkill: PropTypes.func.isRequired,
  clearSkill: PropTypes.func.isRequired,
}

const useOrbitVisibility = () => {
  const ref = useRef(null)
  const [hasEntered, setHasEntered] = useState(false)
  const [isInView, setIsInView] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return undefined

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting)
        if (entry.isIntersecting) setHasEntered(true)
      },
      { rootMargin: '150px 0px' }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return { ref, hasEntered, isInView }
}

const ThreeOrbitGroup = ({ group, activeSkill, activateSkill, toggleSkill, clearSkill }) => {
  const { ref, hasEntered, isInView } = useOrbitVisibility()
  const activeName = activeSkill?.startsWith(`${group.title}::`)
    ? activeSkill.slice(group.title.length + 2)
    : null
  const orbitSkills = group.skills
    .map((skill) => {
      const technology = technologyByName.get(skill.name)
      return technology ? { ...skill, icon: technology.icon } : null
    })
    .filter(Boolean)
  const GroupIcon = groupIcons[group.title] ?? BrainCircuit

  return (
    <div ref={ref} className={`skill-map__orbit skill-map__orbit--${group.skills.length} skill-map__orbit--three`}>
      <OrbitHeading title={group.title} />
      <Suspense
        fallback={<CssOrbitContent group={group} activeSkill={activeSkill} activateSkill={activateSkill} toggleSkill={toggleSkill} clearSkill={clearSkill} />}
      >
        {hasEntered && (
          <div className='skill-orbit-stage' aria-hidden='true'>
            <TechOrbit
              groupTitle={group.title}
              skills={orbitSkills}
              activeSkill={activeSkill}
              isRunning={isInView}
              onActivateSkill={activateSkill}
              onDeactivateSkill={clearSkill}
              onToggleSkill={toggleSkill}
            />
            <GroupIcon className='skill-orbit-star-icon' strokeWidth={1.8} />
          </div>
        )}
      </Suspense>
      {activeName && <p className='skill-orbit-caption' aria-hidden='true'>{activeName}</p>}
    </div>
  )
}

ThreeOrbitGroup.propTypes = {
  group: PropTypes.shape({
    title: PropTypes.string.isRequired,
    skills: PropTypes.arrayOf(PropTypes.object).isRequired,
  }).isRequired,
  activeSkill: PropTypes.string,
  activateSkill: PropTypes.func.isRequired,
  toggleSkill: PropTypes.func.isRequired,
  clearSkill: PropTypes.func.isRequired,
}

const TechComponent = () => {
  const [activeSkill, setActiveSkill] = useState(null)
  const [useThreeOrbit] = useState(() => supportsThreeOrbit())

  const activateSkill = (id) => setActiveSkill(id)
  const toggleSkill = (id) => setActiveSkill((currentSkill) => currentSkill === id ? null : id)
  const clearSkill = (id) => setActiveSkill((currentSkill) => currentSkill === id ? null : currentSkill)

  return (
    <>
      <motion.div variants={textVariant()}>
        <p className={styles.sectionSubText}>What I am comfortable with</p>
        <h2 className={styles.sectionHeadText}>Technologies.</h2>
      </motion.div>

      <motion.section
        className='skill-map mt-stack-2xl'
        aria-label='Technology groups'
        initial='hidden'
        whileInView='show'
        viewport={{ once: true, amount: 0.05 }}
        variants={staggerContainer(motionTokens.stagger, motionTokens.duration.fast)}
      >
        <div className='skill-map__field'>
          {technologyGroups.map((group) => (
            <motion.section
              key={group.title}
              className='skill-map__group'
              aria-labelledby={groupId(group.title)}
              variants={fadeIn('up', 0, motionTokens.duration.standard)}
            >
              {useThreeOrbit ? (
                <ThreeOrbitGroup
                  group={group}
                  activeSkill={activeSkill}
                  activateSkill={activateSkill}
                  toggleSkill={toggleSkill}
                  clearSkill={clearSkill}
                />
              ) : (
                <div className={`skill-map__orbit skill-map__orbit--${group.skills.length}`}>
                  <OrbitHeading title={group.title} />
                  <CssOrbitContent
                    group={group}
                    activeSkill={activeSkill}
                    activateSkill={activateSkill}
                    toggleSkill={toggleSkill}
                    clearSkill={clearSkill}
                  />
                </div>
              )}
              <div className='skill-map__planet-controls' role='group' aria-label={`${group.title} planets`}>
                {group.skills.map((skill) => {
                  const id = skillId(group.title, skill.name)
                  const isActive = activeSkill === id

                  return (
                    <PlanetControl
                      key={skill.name}
                      skillName={skill.name}
                      isActive={isActive}
                      onActivate={() => activateSkill(id)}
                      onDeactivate={() => clearSkill(id)}
                      onToggle={() => toggleSkill(id)}
                    />
                  )
                })}
              </div>
            </motion.section>
          ))}
        </div>
      </motion.section>
    </>
  )
}

const Tech = SectionWrapper(TechComponent, 'tech')

export default Tech
